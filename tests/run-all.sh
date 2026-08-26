#!/usr/bin/env bash
# Runs every test suite. The browser suites need a local server, which this
# starts and stops for you.
#
#   ./tests/run-all.sh
#
# Node suites need no dependencies. The browser suites need Playwright
# (npm install playwright); they are skipped with a notice if it is missing.

set -uo pipefail
cd "$(dirname "$0")/.."

PORT="${SAT_PORT:-8123}"
fail=0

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
run "expression eval" node tests/expr.test.mjs
run "grading/scoring" node tests/grading.test.mjs
run "bank structure"  node tests/bank.test.mjs
run "math answer keys" python3 tools/verify_math.py
run "bank validation"  python3 tools/build_bank.py --report --strict

if node -e "require.resolve('playwright')" >/dev/null 2>&1; then
  server=""
  if curl -sf -o /dev/null "http://localhost:$PORT/" 2>/dev/null; then
    echo
    echo "Reusing the server already listening on port $PORT."
  else
    python3 serve.py "$PORT" >/dev/null 2>&1 &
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
