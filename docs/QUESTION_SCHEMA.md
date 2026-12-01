# Question bank schema

One JSON object per question. `data/questions.json` is `{"version": n, "questions": [ ... ]}`.

## Common fields

| Field | Type | Notes |
|---|---|---|
| `id` | string | `<sec>-<domainSlug>-<diff>-<nnn>`, e.g. `math-alg-hard-004`. Globally unique. |
| `section` | `"rw"` \| `"math"` | |
| `domain` | string | Exact official domain name (see FRAMEWORK.md). |
| `skill` | string | Exact skill/knowledge testing point from FRAMEWORK.md. |
| `difficulty` | `"easy"` \| `"medium"` \| `"hard"` | |
| `format` | `"mc"` \| `"spr"` | `spr` is Math-only. |
| `prompt` | string | The question stem. Plain text; `$...$` delimits inline math. |
| `explanation` | string | Full worked reasoning. Math: the derivation, not just the answer. |

## Multiple choice (`format: "mc"`)

| Field | Type | Notes |
|---|---|---|
| `choices` | string[4] | Exactly 4. Order as displayed A–D. |
| `answer` | 0–3 | Index of the credited response. |
| `distractorNotes` | string[4] | One per choice. For the credited index, why it is right; for the others, the specific misstep that produces it. Required for R&W, strongly preferred for Math. |

## Student-produced response (`format: "spr"`, Math only)

No `choices`. The real test accepts any equivalent entry, so:

| Field | Type | Notes |
|---|---|---|
| `answerValue` | number | Canonical numeric value. |
| `acceptedAnswers` | string[] | Every literal string a student could type that is credited, e.g. `["7/2","3.5"]`. Must include the decimal and, where exact, the fraction. |
| `answerNote` | string? | e.g. "Either 3/2 or 7 is credited" for multi-solution items. |

SPR constraints mirroring Bluebook: answer must fit 5 characters (6 if negative),
must not be a mixed number, no percent sign, no comma. Values are non-negative
unless the item explicitly permits negatives.

## Reading & Writing extras

| Field | Type | Notes |
|---|---|---|
| `stimulus` | string | The passage. **Original prose only.** 25–150 words, matching digital SAT length. |
| `stimulusNote` | string? | Italic attribution/context line, e.g. "The following text is adapted from a 2019 study." Must describe fictional or generically-described sources — do not attribute to real published works. |
| `table` | object? | For Command of Evidence (Quantitative): `{caption, headers: string[], rows: string[][]}`. |
| `blankToken` | string? | For SEC/Transitions items, the token in `stimulus` marking the blank (default `______`). |

## Math extras — programmatic verification

Every Math question **must** carry a `verify` block so the answer key can be
checked by running code rather than trusting the generator.

```json
"verify": {
  "code": "from sympy import *\nx = symbols('x')\nsol = solve(Eq(3*x + 7, 22), x)\nresult = sol[0]",
  "expect": "5"
}
```

- `code` — self-contained Python. May import from `sympy`. Must assign `result`.
  It must **re-derive the answer from the quantities in the stem**, not restate
  the key. Do not write `result = 5` when 5 is the answer.
- `expect` — sympy-parseable string for the credited value. For SPR this equals
  `answerValue`.
- `choiceValues` — MC only; `string[4]`, each a sympy-parseable rendering of the
  corresponding choice (e.g. choice `"y = 2x + 3"` → `"2*x + 3"`). Use `null`
  for a choice that genuinely cannot be parsed (rare; prose choices).

`tools/verify_math.py` runs every `code` block and asserts:
1. `result` is defined and equals `expect`;
2. for MC, `expect` equals `choiceValues[answer]`;
3. for MC, `expect` matches **no other** choice (distractors are genuinely distinct);
4. for SPR, every string in `acceptedAnswers` parses to `answerValue`, and the
   value satisfies Bluebook entry constraints.

Any question failing these is quarantined out of the shipped bank.

## Figures

A Math item that the real test would show with a diagram carries a `figure`
object. `js/figure.js` draws it as inline SVG: no image files, works offline,
follows the light and dark themes. The question view shows it in the left pane.

```json
"figure": {
  "type": "geom",
  "alt": "Right triangle PQR with the right angle at R; hypotenuse PQ is labeled 14 and angle P is labeled 30 degrees.",
  "points": { "R": [0, 0], "P": [12.124, 0], "Q": [0, 7] },
  "polygons": [["P", "Q", "R"]],
  "segments": [{ "from": "P", "to": "Q", "label": "14" }],
  "angles": [{ "at": "R", "from": "P", "to": "Q", "right": true },
             { "at": "P", "from": "Q", "to": "R", "label": "30°" }]
}
```

Every figure needs a string `type` and a string `alt`. Any type also takes
`width`, `maxHeight`, `caption` and `notToScale`. The full field list for each
type is in the comment above its builder in `js/figure.js`.

| `type` | Draws | Main fields |
| --- | --- | --- |
| `geom` | Plane geometry: named points in math units (y up), auto-fitted to the canvas | `points`, `polygons`, `segments`, `lines`, `rays`, `circles`, `arcs`, `angles`, `dots`, `texts` |
| `graph` | A coordinate plane | `x`/`y` (`min`, `max`, `step`, `title`), `curves`, `lines`, `shade`, `points`, `scatter` |
| `solid` | Cylinder, cone, sphere, box or pyramid | `shape`, `dims`, `labels` |
| `bars` | Bar chart or histogram | `categories`, `values`, `x`, `y` |
| `dotplot` | Dot plot | `min`, `max`, `step`, `values` |
| `numberline` | Number line | `min`, `max`, `step`, `marks`, `segments`, `rays` |

Rules:

1. **Only where the test would show one.** Use figures for named-point geometry,
   scatterplots and graphs the text says are shown. Don't add them to word
   problems or to "the graph of y = ..." items that never show the graph.
2. **Drawn to scale.** Compute the coordinates from the item's numbers so lengths
   and angles agree with the text. Use `notToScale: true` (it prints the SAT's
   note) only when a to-scale drawing can't be made, or when it would give the
   answer away. If neither works, leave the figure out.
3. **Never print the answer.** Labels show the givens and point names, never the
   keyed value.
4. **Match the text exactly.** Use the same point names and the same given numbers.
   The prompt still states every given; the figure shows them but doesn't replace
   them, so the item still works from the words alone.
5. **`alt` is one sentence.** It says what is drawn and never gives the answer.

`tools/build_bank.py` rejects a figure that isn't an object, has an unknown
`type`, or has no `alt`. `tests/bank.test.mjs` runs every figure through
`validateFigure`, which uses the real builder. That catches bad numbers, unknown
point names, labels off the canvas and overlapping labels. The test also checks
that the figure is plain JSON and that no printed label equals the keyed answer.

## Hard rules

1. **Original items only.** Never reproduce, paraphrase closely, or reconstruct a
   real College Board question or passage. Everything is written fresh.
2. Exactly one defensible answer per item.
3. `explanation` is shown whether the student was right or wrong.
4. No external assets, no network. Text and declarative figures only.
