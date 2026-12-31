#!/usr/bin/env bash
# Runs every test suite. The browser suites need a local server, which this
# starts and stops for you.
#
#   ./tests/run-all.sh
#
# Node suites need no dependencies. The browser suites need Playwright
# (npm install playwright); they are skipped with a notice if it is missing.
#
# Every server the tests start uses --local-progress, so nothing here touches
# the progress serve.py keeps on this computer (~/.sat-prep/progress.sqlite3).

set -uo pipefail
cd "$(dirname "$0")/.."

PORT="${SAT_PORT:-8123}"
fail=0

# Windows installs usually only have `python`; elsewhere it may be `python3`.
PY=python3
if python -c "import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)" >/dev/null 2>&1; then PY=python; fi

run() {
  local name="$1"; shift
  echo
  echo "── $name ────────────────────────────────────────────"
  if "$@"; then
    echo "   PASS"
  else
    echo "   FAIL"
    fail=1
  fi
}

run "syntax"          node tests/syntax.test.mjs
run "static files"    node tests/static.test.mjs
run "expression eval" node tests/expr.test.mjs
run "grading/scoring" node tests/grading.test.mjs
run "bank structure"  node tests/bank.test.mjs
run "spaced repetition" node tests/srs.test.mjs
run "what is taught"   node tests/taught.test.mjs
run "what do I know"   node tests/check.test.mjs
run "daily hour"      node tests/hour.test.mjs
run "lessons"         node tests/lessons.test.mjs
run "basics lessons"  node tests/basics.test.mjs
run "Desmos first"    node tests/desmos.test.mjs
[ -f tests/gen.test.mjs ] && run "math generators" node tests/gen.test.mjs
run "math answer keys" "$PY" tools/verify_math.py
run "bank validation"  "$PY" tools/build_bank.py --report --strict
run "tutor check + server" "$PY" tests/tutor_server.test.py
run "shared progress store" "$PY" tests/progress_store.test.py

if node -e "require.resolve('playwright')" >/dev/null 2>&1; then
  server=""
  if curl -sf -o /dev/null "http://localhost:$PORT/" 2>/dev/null; then
    # The browser suites reset progress. Never run them against a server that
    # keeps real, shared progress.
    info=$(curl -s -X POST -H "Content-Type: application/json" -H "Origin: http://localhost:$PORT"       -d '{"op":"info"}' "http://localhost:$PORT/api/progress" 2>/dev/null)
    if printf '%s' "$info" | grep -q '"shared": *true'; then
      echo
      echo "The server on port $PORT keeps shared progress, and the browser tests would wipe it."
      echo "Stop it, or restart it with: $PY serve.py $PORT --local-progress"
      exit 1
    fi
    echo
    echo "Reusing the server already listening on port $PORT."
  else
    "$PY" serve.py "$PORT" --local-progress >/dev/null 2>&1 &
    server=$!
    trap '[ -n "$server" ] && kill $server 2>/dev/null' EXIT
    # Wait for the server rather than sleeping a fixed amount.
    for _ in $(seq 1 40); do
      curl -sf -o /dev/null "http://localhost:$PORT/" && break
      sleep 0.25
    done
  fi

  export SAT_BASE="http://localhost:$PORT"
  run "browser: smoke"    node tests/smoke.test.mjs
  run "browser: math"     node tests/math.test.mjs
  run "browser: adaptive" node tests/adaptive.test.mjs
  run "browser: daily hour" node tests/daily.test.mjs
  run "browser: lesson checks" node tests/recheck.test.mjs
  run "browser: taught quizzes" node tests/taughtquiz.test.mjs
  run "browser: what do I know" node tests/knowcheck.test.mjs
  run "browser: words + scenes" node tests/vocab.test.mjs
  run "browser: phone"    node tests/phone.test.mjs
  # Starts its own servers with a throwaway progress file.
  run "browser: shared progress" env SAT_PY="$PY" node tests/shared.test.mjs
  # Starts its own fake-mode server: no key needed, nothing sent to Anthropic.
  run "browser: tutor"    env SAT_PY="$PY" node tests/tutor.test.mjs
else
  echo
  echo "── browser suites ───────────────────────────────────"
  echo "   SKIPPED — Playwright not installed (npm install playwright)"
fi

echo
if [ "$fail" -eq 0 ]; then
  echo "All suites passed."
else
  echo "Some suites failed."
fi
exit "$fail"
