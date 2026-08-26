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

Geometry items that need a picture use a declarative `figure` block rendered to
inline SVG by `js/figure.js` — no image files, no external assets.

```json
"figure": {
  "type": "triangle" | "circle" | "rect" | "coordplot" | "lines",
  ...type-specific fields
}
```

If an item can be stated unambiguously in words, prefer words over a figure.

## Hard rules

1. **Original items only.** Never reproduce, paraphrase closely, or reconstruct a
   real College Board question or passage. Everything is written fresh.
2. Exactly one defensible answer per item.
3. `explanation` is shown whether the student was right or wrong.
4. No external assets, no network. Text and declarative figures only.
