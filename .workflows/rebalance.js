export const meta = {
  name: 'sat-rebalance-keys',
  description: 'Flatten the answer-position distribution of Math multiple-choice items without changing any credited answer',
  phases: [{ title: 'Rebalance', detail: 'one agent per Math domain' }],
}

const REPO = '/home/user/SAT-prep'

const GROUPS = [
  { domain: 'Algebra', slug: 'alg', buckets: ['math-alg-easy', 'math-alg-medium', 'math-alg-hard'] },
  { domain: 'Advanced Math', slug: 'adv', buckets: ['math-adv-easy', 'math-adv-medium', 'math-adv-hard'] },
  { domain: 'Problem-Solving and Data Analysis', slug: 'psda', buckets: ['math-psda-easy', 'math-psda-medium', 'math-psda-hard'] },
  { domain: 'Geometry and Trigonometry', slug: 'geo', buckets: ['math-geo-easy', 'math-geo-medium', 'math-geo-hard'] },
]

const SCHEMA = {
  type: 'object',
  properties: {
    domain: { type: 'string' },
    itemsChanged: { type: 'integer' },
    before: { type: 'string', description: 'answer-position counts before, e.g. "A=5 B=5 C=10 D=2"' },
    after: { type: 'string' },
    verifierPassed: { type: 'boolean' },
    notes: { type: 'string' },
  },
  required: ['domain', 'itemsChanged', 'before', 'after', 'verifierPassed'],
  additionalProperties: false,
}

function prompt(g) {
  const paths = g.buckets.map((b) => `${REPO}/data/buckets/${b}.json`).join('\n  ')
  return `The Math half of this question bank has a lopsided answer-key distribution. Across all Math multiple-choice items the credited answer sits at C 36% of the time and at D only 14%. A test-wise student who guesses C would beat chance, which is a real flaw. Your job is to flatten it for one domain.

YOUR FILES
  ${paths}

THE ONE RULE THAT MATTERS MOST
**Never change a credited answer's value, and never change a stem.** The mathematics of every item stays exactly as it is. You are only allowed to change:
  - the VALUES of the three distractors,
  - the ORDER of the four choices (and therefore the "answer" index),
  - the matching "distractorNotes" and "verify.choiceValues" entries,
  - any sentence in "explanation" that refers to a specific wrong choice by letter.

WHY THE SKEW EXISTS
Numeric answer choices on the SAT are conventionally listed in increasing order, so the credited answer's position is decided by how many distractors fall below it. The bank skews to C because authors mostly built distractors from "forgot a step" errors, which undershoot. The fix is to add distractors that OVERSHOOT — errors that produce a value larger than the correct one.

WHAT TO DO
1. Read each file. For every multiple-choice item, note where the credited answer currently sits.
2. Count the current distribution across your three buckets and write it down.
3. Pick items to move so the distribution across your ~22 multiple-choice items comes out close to even (roughly 5/6/5/6 across A/B/C/D). Prefer moving items that currently sit at C.
4. To move an item from C to D, replace one *below-the-answer* distractor with a plausible *above-the-answer* one, then re-sort the four choices into increasing order and update "answer" to the new index of the credited value. To move to A, do the reverse.
5. **Every new distractor must correspond to a specific, nameable student error** — a sign slip, using the diameter for the radius, forgetting to halve, adding instead of multiplying, solving for the wrong variable, skipping the final conversion. Write that error into the matching distractorNotes entry. A distractor that is just "the answer plus 3" is worse than the skew you are fixing; if you cannot name a real misstep that produces an overshoot for a given item, leave that item alone and move a different one.
6. Keep numeric choices in increasing order — that is the real test's convention and this bank follows it. For non-numeric choices (expressions, ordered pairs, prose) keep whatever ordering the item already uses.
7. Keep the four choices mutually distinct in value.
8. Keep "distractorNotes" index-aligned with "choices": after re-sorting, the notes must be re-sorted the same way, and the credited index must be the one whose note says the choice is correct.
9. Keep "verify.choiceValues" index-aligned too. Do not touch "verify.code" or "verify.expect" — the credited value is not changing, so they must stay valid.

VERIFY YOUR WORK
After editing, run:
  python3 ${REPO}/tools/verify_math.py ${g.buckets.map((b) => `${REPO}/data/buckets/${b}.json`).join(' ')}
It checks that verify.code still re-derives the credited value, that the value equals choiceValues[answer], and that no other choice equals it. Iterate until it reports 0 failed. Then confirm each file still parses with exactly 10 items:
  python3 -c "import json,glob;[print(f, len(json.load(open(f)))) for f in glob.glob('${REPO}/data/buckets/math-${g.slug}-*.json')]"

Report the before and after distributions and how many items you changed.`
}

phase('Rebalance')
log(`Rebalancing answer positions across ${GROUPS.length} Math domains`)

const results = await parallel(GROUPS.map((g) => () =>
  agent(prompt(g), { label: `rebalance:${g.slug}`, phase: 'Rebalance', schema: SCHEMA })))

const ok = results.filter(Boolean)
log(`Rebalanced ${ok.length}/${GROUPS.length} domains, ${ok.reduce((s, r) => s + r.itemsChanged, 0)} items changed`)
return { domains: ok }
