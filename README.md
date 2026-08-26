# Digital SAT Prep

A locally-hosted, fully offline digital SAT practice app. Original questions,
timed modules, real between-module adaptive routing, a working calculator, and
progress tracking — all in the browser, with no backend and no network calls of
any kind after the page loads.

## Running it

The app needs an `http://` origin. Browsers block ES modules over `file://`
(CORS) and treat `file://` as an opaque origin, which makes IndexedDB
unreliable. A zero-dependency server is included:

```
python3 serve.py
```

Then open <http://localhost:8000>. Pass a port as an argument if 8000 is taken.

Any static server works — `npx serve`, `php -S localhost:8000`, whatever you
already have. Nothing is installed and nothing is fetched.

### Verifying it really is offline

Load the page once, then turn off networking (or use DevTools → Network →
Offline) and use it. Every mode works: the bank lives in IndexedDB after the
first load, and there are no CDN fonts, no analytics, and no AI APIs. The
browser smoke test asserts this — it fails the run if the page makes any request
to a host other than the local server.

## What is in it

### Question bank

Original questions written to College Board's published content framework, laid
out by section → domain → difficulty. Real questions are copyrighted and none
are reproduced here.

240 original questions — 10 per domain per difficulty tier, evenly across all
eight domains and all three tiers, with Math at exactly 25% grid-in. Every
bucket was written by one author and then independently re-solved and repaired
by a second pass that answered each item cold before looking at the key.

Answer-key positions are near-uniform in both sections (R&W 24/27/28/22, Math
23/27/23/27), so guessing a fixed letter gains nothing. `build_bank.py` reports
this on every build and `bank.test.mjs` fails if either section skews past 10
points.

| | Domains | Format |
|---|---|---|
| Reading & Writing | Craft and Structure · Information and Ideas · Standard English Conventions · Expression of Ideas | 100% multiple choice, 4 options |
| Math | Algebra · Advanced Math · Problem-Solving and Data Analysis · Geometry and Trigonometry | ~75% multiple choice, ~25% student-produced response (grid-in) |

Domain weightings come from College Board's *Digital SAT Suite of Assessments
Specifications Overview* rather than from guesswork; the transcribed tables are
in [`docs/FRAMEWORK.md`](docs/FRAMEWORK.md). Distribution is not even across the
four domains in either section — Algebra and Advanced Math are ~35% each of
Math, while Geometry and Trigonometry is ~15%.

Every question carries a full explanation shown whether you were right or
wrong: a worked solution for Math, and for R&W why the credited response is
right plus what specific misreading each distractor is baiting.

### Math answer keys are verified by running code, not by assertion

A wrong answer key is the most damaging bug this app could ship. Every Math item
carries a `verify` block containing Python that **re-derives** the answer from
the quantities in the stem. `tools/verify_math.py` runs each one under sympy and
checks that:

1. the code executes and produces a `result`;
2. `result` matches the declared value;
3. the credited choice actually equals that value — this is what catches a
   mis-keyed answer index;
4. no *other* choice equals it, so the distractors are genuinely distinct;
5. grid-in accepted answers all evaluate to the stated value and obey the
   Bluebook entry rules;
6. the verify code computes something rather than restating the key —
   `result = 5` is rejected as circular.

Anything that fails is quarantined out of the shipped bank rather than shipped
with a warning.

```
python3 tools/verify_math.py      # check every Math answer key
python3 tools/build_bank.py       # validate + assemble data/questions.json
```

### Practice modes

1. **Untimed by topic** — filter by section, domain, difficulty, and format.
   Full explanation immediately after each answer.
2. **Timed single module** — R&W 32 min / 27 questions, Math 35 min / 22
   questions, at the real question mix.
3. **Full practice test** — R&W Module 1 → Module 2 → 10-minute break → Math
   Module 1 → Module 2. 98 questions, 2 h 14 min.
4. **Adaptive test** — models the real mechanism: **multistage adaptive between
   modules, not per question.** Module 1 is the same mixed-difficulty form for
   everyone; overall Module 1 performance routes you to a harder or easier
   Module 2. Nothing re-adapts mid-module.

### Scoring

Estimated section scores (200–800) and a combined total (400–1600), labelled as
estimates everywhere they appear. College Board does not publish the equating
tables that convert raw to scaled scores, and they differ from form to form, so
this can only approximate the real scale — it is not presented as
official-equivalent.

What the scoring *does* model faithfully is the adaptive design: the Module 2
route bounds the outcome. Routed to the easier second module, you cannot reach
the top of the scale no matter how many questions you get right. That is a real
property of the test, not a curve artefact.

### Calculator — it is real and it works

The Math section allows a calculator throughout. The real test embeds Desmos.
Desmos's API terms do not permit redistributing or self-hosting their bundle as
a local asset, and this app makes no network calls, so **the calculator here is
an original implementation** rather than a vendored Desmos.

It is genuinely usable in-app, not just described in the strategy guide: open it
with the **Calculator** button on any math question or press `Alt+C`. It has

- a scientific keypad with trig (DEG/RAD), logs, roots, powers, factorial,
  combinations/permutations, and a decimal-to-fraction converter;
- a graphing panel taking up to four functions, with pan, zoom, square-window,
  and a trace readout that snaps to the nearest curve;
- an expression parser that handles implicit multiplication (`2x`, `3(x+1)`),
  `sqrt16`, `|x|`, and `y = 2x + 3` form.

Expressions are *parsed*, never `eval`'d. A Math reference sheet matching the
one on the real test is at `Alt+R`.

### Bluebook-style test tools

Mark for review with an end-of-module review screen, a strikethrough tool on
answer choices, a question navigator showing answered/flagged state, and a
hideable countdown timer.

### Progress tracking

Per-domain accuracy, accuracy over a rolling window, median time per question,
automatically flagged weak domains, and score history across attempts. All local
in IndexedDB — not localStorage, whose ~5–10 MB per-origin limit a real bank
plus practice history blows straight past. Exportable as JSON.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `A` `B` `C` `D` | Select that choice |
| `Shift` + letter | Cross out that choice |
| `←` `→` | Previous / next question |
| `M` | Mark for review |
| `Alt+C` | Calculator (Math only) |
| `Alt+R` | Reference sheet (Math only) |

## Layout

```
index.html            shell
css/styles.css        all styling; no external fonts
js/
  app.js              bootstrap + hash router
  db.js               IndexedDB
  bank.js             loading, seeding, blueprint-weighted module assembly
  framework.js        official blueprint constants
  session.js          session state machine, grading
  scoring.js          raw → estimated scaled score
  adaptive.js         between-module routing
  expr.js             expression parser/evaluator (no eval)
  calculator.js       scientific + graphing calculator
  mathtext.js         LaTeX subset → MathML, with an HTML fallback
  figure.js           declarative figures → inline SVG (unused by the current
                      bank, which states every geometry configuration in words)
  reference.js        Math reference sheet
  timer.js            countdown that survives tab throttling
  views/              home · practice · question · results · progress · guide
data/
  questions.json      the shipped bank
  buckets/            per-domain-per-difficulty source files
  quarantine.json     items rejected by validation, with reasons
tools/
  verify_math.py      programmatic answer-key verification
  build_bank.py       validate + assemble the bank
tests/
  run-all.sh          runs every suite
  syntax.test.mjs     every module parses as ESM
  grading.test.mjs    grading, scaling, routing
  expr.test.mjs       expression evaluator
  bank.test.mjs       bank structure, format mix, answer-key balance
  smoke.test.mjs      full browser walkthrough + offline assertion
  math.test.mjs       math rendering, calculator, grid-in, timing
  adaptive.test.mjs   routing, stage order, module composition
docs/
  FRAMEWORK.md        transcribed College Board blueprint tables
  QUESTION_SCHEMA.md  question format contract
```

## Tests

```
./tests/run-all.sh
```

That runs everything and starts a server for the browser suites (reusing one
already on the port). Individually:

```
node tests/syntax.test.mjs      # every module parses as an ES module
node tests/expr.test.mjs        # expression evaluator
node tests/grading.test.mjs     # grading, scaling, adaptive routing
node tests/bank.test.mjs        # bank structure, format mix, key balance
python3 tools/verify_math.py    # every Math answer key
python3 tools/build_bank.py --report --strict   # full validation, writes nothing

python3 serve.py 8123 &         # the browser suites need a server
node tests/smoke.test.mjs       # full walkthrough + offline assertion
node tests/math.test.mjs        # math rendering, calculator, grid-in, timing
node tests/adaptive.test.mjs    # routing, stage order, module composition
```

The browser suites need Playwright (`npm install playwright`); they use
whatever Chromium is already installed rather than downloading one.

**Current state: 240 questions, 0 rejected, 120/120 Math answer keys verified
programmatically, 362 assertions passing across nine suites.**

## Adding questions

The bank is deliberately built to grow. Each `data/buckets/*.json` file holds
one section x domain x difficulty slice, so an expansion pass is additive: write
more items into an existing bucket, or add a new bucket file, and rebuild.

Write a JSON array to `data/buckets/<section>-<domain>-<difficulty>.json`
following [`docs/QUESTION_SCHEMA.md`](docs/QUESTION_SCHEMA.md), then:

```
python3 tools/build_bank.py
```

Validation runs on every build: schema conformance, unique ids, no duplicate
choice text, no near-duplicate items, balanced `$` math delimiters in every
rendered field, R&W stimulus length, answer-position balance, and the full Math
verification pass. Rejected items land in `data/quarantine.json` with reasons
instead of silently shipping.

`.workflows/` holds the scripts used to author and audit the current bank —
`bank.js` writes and then independently re-verifies a slice of buckets,
`rebalance.js` flattens answer-key positions. They document how the bank was
produced and are the starting point for the next expansion pass; the app itself
does not read them.

## What this app does not claim

- **Scores are estimates.** The real equating tables are not public.
- **The adaptive routing threshold is an approximation.** College Board does not
  publish it. This app routes at 65% correct on Module 1, within the commonly
  cited 60–70% range, and says so on screen.
- **No real College Board questions appear here.** Every item is original.
