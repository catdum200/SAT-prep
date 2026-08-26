export const meta = {
  name: 'sat-bank-slice',
  description: 'Generate and/or adversarially verify one slice of the digital-SAT question bank',
  whenToUse: 'Pass args {ids:[bucketId...], stages:"both"|"verify"} to build part of data/buckets.',
  phases: [
    { title: 'Generate', detail: 'write one bucket file per section x domain x difficulty' },
    { title: 'Verify', detail: 'independent re-solve and repair of each bucket' },
  ],
}

const REPO = '/home/user/SAT-prep'

const RW = [
  {
    slug: 'cs', name: 'Craft and Structure',
    skills: 'Words in Context; Text Structure and Purpose; Cross-Text Connections',
    guidance: `Spread the 10 items across the three skills (roughly 4 Words in Context, 3 Text Structure and Purpose, 3 Cross-Text Connections).
- Words in Context: a short original passage with a blank, stem "Which choice completes the text with the most logical and precise word or phrase?" All four choices must be real words of similar register; only one fits the logical constraint the passage sets up.
- Text Structure and Purpose: stem asks for the function of an underlined sentence, or the overall structure of the text.
- Cross-Text Connections: TWO short original passages (label them "Text 1" and "Text 2" inside the stimulus) presenting related but differing views; stem asks how the author of Text 2 would respond to a claim in Text 1.`,
  },
  {
    slug: 'ii', name: 'Information and Ideas',
    skills: 'Central Ideas and Details; Command of Evidence (Textual); Command of Evidence (Quantitative); Inferences',
    guidance: `Spread the 10 items across the four skills (roughly 3 Central Ideas and Details, 2 Command of Evidence (Textual), 2 Command of Evidence (Quantitative), 3 Inferences).
- Command of Evidence (Quantitative) items MUST include a "table" block (caption, headers, rows) with realistic invented data, and the credited choice must be the only one both accurately describing the data AND supporting the stated claim. Distractors should include at least one that misreads the table and one that reads the table correctly but does not support the claim.
- Inferences: passage ends with a blank; stem "Which choice most logically completes the text?" The inference must be forced by the passage, not merely plausible.
- Command of Evidence (Textual): a researcher/hypothesis setup, stem asks which finding would most strongly support or weaken the hypothesis.`,
  },
  {
    slug: 'sec', name: 'Standard English Conventions',
    skills: 'Boundaries; Form, Structure, and Sense',
    guidance: `Roughly 5 Boundaries and 5 Form, Structure, and Sense.
- Boundaries: sentence boundaries, comma splices, semicolons/colons, supplementary elements set off by paired punctuation. Stem is always "Which choice completes the text so that it conforms to the conventions of Standard English?"
- Form, Structure, and Sense: subject-verb agreement (often with an intervening phrase), pronoun-antecedent agreement, verb tense/aspect logic, possessive vs plural, modifier placement, parallel structure.
The four choices must differ ONLY in the tested feature. Every distractor must be a genuine, nameable error - never a choice that is also grammatical. For each distractor, distractorNotes must name the specific error (e.g. "comma splice: joins two independent clauses with only a comma").`,
  },
  {
    slug: 'eoi', name: 'Expression of Ideas',
    skills: 'Rhetorical Synthesis; Transitions',
    guidance: `Roughly 5 Rhetorical Synthesis and 5 Transitions.
- Rhetorical Synthesis: the stimulus is a bulleted list of research notes (write them as lines beginning with "- " inside the stimulus string), then "The student wants to <specific rhetorical goal>. Which choice most effectively uses relevant information from the notes to accomplish this goal?" Every choice must be factually consistent with the notes; only one accomplishes the stated goal. This is the single most important constraint - distractors that are factually wrong make the item trivial.
- Transitions: a short passage with a blank at the start of a sentence; choices are transition words/phrases (e.g. "However,", "Therefore,", "For example,", "Similarly,"). The logical relation between the two surrounding sentences must be unambiguous. Never let two choices express the same relation.`,
  },
]

const MATH = [
  {
    slug: 'alg', name: 'Algebra',
    skills: 'Linear equations in one variable; Linear equations in two variables; Linear functions; Systems of two linear equations in two variables; Linear inequalities in one or two variables',
    guidance: `Spread across all five skills. Include: solving for a variable, interpreting slope/intercept in a real-world linear model, writing a system from a word problem, systems with no solution / infinitely many solutions (a classic hard-tier item), and inequality constraint problems.`,
  },
  {
    slug: 'adv', name: 'Advanced Math',
    skills: 'Equivalent expressions; Nonlinear equations in one variable and systems of equations in two variables; Nonlinear functions',
    guidance: `Spread across all three skills. Include: factoring and expanding, rational expressions, radical equations (watch for extraneous solutions), exponential growth/decay models, quadratic vertex/zeros/discriminant reasoning, polynomial function behavior, and function composition/transformation.`,
  },
  {
    slug: 'psda', name: 'Problem-Solving and Data Analysis',
    skills: 'Ratios, rates, proportional relationships, and units; Percentages; One-variable data: distributions and measures of center and spread; Two-variable data: models and scatterplots; Probability and conditional probability; Inference from sample statistics and margin of error; Evaluating statistical claims: observational studies and experiments',
    guidance: `Spread across the skills. Include: unit conversion with rates, percent increase/decrease and successive percent change, mean/median/range comparisons and the effect of adding a value, reading a two-way frequency table for conditional probability (use the "table" field), margin of error interpretation, and at least one item on what conclusion a study design does or does not support. Items using a table MUST include the "table" block.`,
  },
  {
    slug: 'geo', name: 'Geometry and Trigonometry',
    skills: 'Area and volume; Lines, angles, and triangles; Right triangles and trigonometry; Circles',
    guidance: `Spread across all four skills. Include: composite area/volume and scaling effects, similar triangles and angle relationships with parallel lines, special right triangles and the Pythagorean theorem, sine/cosine/tangent including the complementary-angle identity sin(x) = cos(90 - x), arc length and sector area in both degrees and radians, and the equation of a circle (completing the square is a good hard-tier item). Prefer stating a configuration precisely in words; add a "figure" block only when words genuinely cannot disambiguate it.`,
  },
]

const DIFFS = [
  { key: 'easy', desc: 'One or two direct steps. Familiar phrasing, small friendly numbers, the method is obvious from the stem. A well-prepared student answers in under 45 seconds.' },
  { key: 'medium', desc: 'Two to four steps, or one step that must first be translated out of a word problem. Some interpretation required, but the path is discoverable.' },
  { key: 'hard', desc: 'Multi-step, or requires an insight rather than a procedure. Abstract or symbolic parameters instead of numbers, a constraint that must be recognized, or a structural observation that collapses the work. Hard should NOT mean "same problem with uglier arithmetic".' },
]

const ALL = []
let mi = 0
for (const d of RW) for (const diff of DIFFS) {
  ALL.push({ id: `rw-${d.slug}-${diff.key}`, section: 'rw', dom: d, diff, n: 10, spr: 0 })
}
for (const d of MATH) for (const diff of DIFFS) {
  ALL.push({ id: `math-${d.slug}-${diff.key}`, section: 'math', dom: d, diff, n: 10, spr: (mi % 2 === 0 ? 3 : 2) })
  mi++
}

const REGISTRY = new Map(ALL.map((b) => [b.id, b]))

const requestedIds = (args && args.ids) || ALL.map((b) => b.id)
const stages = (args && args.stages) || 'both'
const buckets = requestedIds.map((id) => REGISTRY.get(id)).filter(Boolean)

if (!buckets.length) {
  log('No matching buckets for the requested ids.')
  return { error: 'no buckets', requested: requestedIds }
}

const commonRules = `
HARD RULES (violating any of these makes the item unusable):
1. ORIGINAL ITEMS ONLY. Never reproduce, closely paraphrase, or reconstruct from memory any real College Board / SAT / PSAT question, passage, or answer set. Everything you write is fresh. Real items are copyrighted.
2. Exactly ONE defensible answer per item. Before you finalize an item, argue against your own key: could a careful student defend a different choice? If yes, fix the item.
3. Every item needs a full "explanation" that stands on its own, shown whether the student was right or wrong.
4. No external assets, no images, no URLs. Text plus declarative figure/table blocks only.
5. Vary the contexts. Do not write ten items with the same surface story, the same names, or the same numbers-with-one-digit-changed. Draw on varied subject matter (science, history, art, economics, everyday situations) and varied names and settings.
6. Write math with $...$ inline delimiters, e.g. "If $3x + 7 = 22$, what is the value of $x$?". Use LaTeX inside the delimiters. Outside them, plain text.
7. Keep every $ delimiter balanced. An odd number of $ in any field fails validation.
`

function bucketPath(b) {
  return `${REPO}/data/buckets/${b.id}.json`
}

function genPrompt(b) {
  const isMath = b.section === 'math'
  const mcCount = b.n - b.spr
  return `You are writing original practice questions for an offline digital-SAT prep app.

FIRST: read ${REPO}/docs/QUESTION_SCHEMA.md and ${REPO}/docs/FRAMEWORK.md. They define the exact JSON schema and the official College Board content framework. Follow the schema exactly.

YOUR BUCKET
- Section: ${isMath ? 'Math' : 'Reading and Writing'}
- Domain: ${b.dom.name}
- Skills in this domain: ${b.dom.skills}
- Difficulty tier: ${b.diff.key.toUpperCase()}
- Write exactly ${b.n} questions.
${isMath ? `- Format mix: exactly ${mcCount} multiple-choice (format "mc") and exactly ${b.spr} student-produced response (format "spr").` : '- All items are multiple choice with exactly 4 choices.'}
- ids: "${b.id}-001" through "${b.id}-010". Zero-padded to 3 digits.

DIFFICULTY CALIBRATION FOR THIS TIER
${b.diff.desc}

DOMAIN GUIDANCE
${b.dom.guidance}
${commonRules}
${isMath ? `
MATH-SPECIFIC REQUIREMENTS

Every math item MUST carry a "verify" block that lets a script check the answer key by RUNNING CODE:

  "verify": {
    "code": "x = symbols('x')\\nresult = solve(Eq(3*x + 7, 22), x)[0]",
    "expect": "5",
    "choiceValues": ["3", "5", "7", "15"]
  }

Rules for the verify block - these are the whole point, so get them right:
- "code" is self-contained Python. \`from sympy import *\` is already executed for you, so you may use symbols/solve/Eq/Rational/sqrt/pi/simplify directly. It MUST assign a variable named "result".
- "code" must RE-DERIVE the answer from the quantities stated in the stem. Writing "result = 5" when 5 is the answer is worthless and IS AUTOMATICALLY REJECTED as circular. Set up the equation/geometry/probability from the stem and let sympy solve it.
- "expect" is a sympy-parseable string for the credited value.
- "choiceValues" (MC only) is a 4-element array giving a sympy-parseable rendering of each choice, in the SAME ORDER as "choices". For a choice like "$y = 2x + 3$" use "2*x + 3". For "$(3, -1)$" use "(3, -1)". If a choice is genuinely prose and cannot be parsed, use null - but this should be rare.
- The checker asserts result == expect, expect == choiceValues[answer], and that expect matches NO OTHER choice. So your distractors must be numerically distinct from the answer, and your "answer" index must be right.
- SPR items: no "choices". Provide "answerValue" (number), "acceptedAnswers" (every literal string a student could type that is credited, e.g. ["7/2","3.5"]), and the verify block with "expect" equal to the answer. SPR answers must fit Bluebook entry rules: at most 5 characters (6 if negative), no mixed numbers, no percent sign, no commas. Keep SPR answers non-negative unless the item is explicitly about signed values.
- "explanation" must show the WORKED SOLUTION step by step, not just assert the final value.
- "distractorNotes" for MC: name the specific error that lands a student on each wrong choice (sign slip, used diameter for radius, forgot to halve, solved for the wrong variable...).

BEFORE YOU FINISH, run the project's own checker on your file and fix everything it reports:
  python3 ${REPO}/tools/verify_math.py ${bucketPath(b)}
Iterate until it reports 0 failed. This is not optional - a bucket that fails the checker is thrown away.
` : `
READING AND WRITING SPECIFIC REQUIREMENTS
- "stimulus" is an ORIGINAL passage you write, 25-150 words, in the register of digital-SAT source texts (a science finding, a literary excerpt, a historical argument, an arts profile).
- If you use a "stimulusNote", it must describe a fictional or generically-described source ("The following text is adapted from a 2021 article about urban ecology"). Never attribute to a real published work or a real named author.
- "distractorNotes" is REQUIRED: four entries, one per choice, in choice order. For the credited choice, say why it is right; for each of the other three, name the specific reading error that makes it attractive and why it fails.
- The three wrong choices must each be wrong for a DIFFERENT reason. Three variations of "too extreme" is a weak item.
`}
OUTPUT
Write a JSON file to ${bucketPath(b)} containing a JSON array of exactly ${b.n} question objects. Pretty-print with 2-space indentation. Validate it parses:
  python3 -c "import json;d=json.load(open('${bucketPath(b)}'));print(len(d))"
and fix it until that prints ${b.n}.

Then return ONLY the structured summary.`
}

const GEN_SCHEMA = {
  type: 'object',
  properties: {
    bucket: { type: 'string' },
    count: { type: 'integer' },
    sprCount: { type: 'integer' },
    verifierPassed: { type: 'boolean', description: 'math only: tools/verify_math.py reported 0 failures' },
    notes: { type: 'string' },
  },
  required: ['bucket', 'count'],
  additionalProperties: false,
}

const VERIFY_SCHEMA = {
  type: 'object',
  properties: {
    bucket: { type: 'string' },
    checked: { type: 'integer' },
    corrected: { type: 'integer' },
    finalCount: { type: 'integer' },
    verifierPassed: { type: 'boolean' },
    issues: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          problem: { type: 'string' },
          action: { type: 'string' },
        },
        required: ['id', 'problem', 'action'],
        additionalProperties: false,
      },
    },
  },
  required: ['bucket', 'checked', 'finalCount', 'issues'],
  additionalProperties: false,
}

function verifyPrompt(b) {
  const isMath = b.section === 'math'
  const path = bucketPath(b)
  return `You are the independent verifier for one bucket of an original digital-SAT question bank. Another author wrote these items. Your job is to find and FIX errors. Assume the author made mistakes - your value is entirely in what you catch.

Read ${REPO}/docs/QUESTION_SCHEMA.md first, then read ${path}.

Bucket: ${b.section} / ${b.dom.name} / ${b.diff.key} (expect ${b.n} items).

METHOD - follow it literally, item by item:
1. Read ONLY the stem and the choices. Cover the key. Solve or answer the item yourself, from scratch.
2. THEN look at the stated answer. If yours differs, one of you is wrong - work it out and fix whatever is actually broken.
3. Check the explanation actually derives the credited answer and contains no wrong steps${isMath ? ' (a correct final answer reached by a wrong derivation is still a defect - fix the derivation)' : ''}.
4. Check that no second choice is defensible. If two choices can both be argued, rewrite the distractor.
${isMath ? `5. Run the project checker and fix everything it reports:
     python3 ${REPO}/tools/verify_math.py ${path}
   Iterate until it prints 0 failed. It checks that verify.code executes and re-derives the answer, that the credited choice actually equals the computed value, that no other choice does, and that grid-in answers obey the Bluebook entry rules. If verify.code merely restates the answer, REWRITE it so it genuinely derives from the stem's quantities.
6. For SPR items also confirm there is no second valid solution a student might legitimately enter that is missing from acceptedAnswers.
7. Confirm the format mix is exactly ${b.n - b.spr} mc and ${b.spr} spr.` : `5. Check distractorNotes exists with exactly 4 entries in choice order, and that the three wrong choices fail for three DIFFERENT reasons.
6. Check the stimulus is 25-150 words of original prose and that stimulusNote (if present) does not attribute to a real published work or real author.
7. For Rhetorical Synthesis items, confirm every choice is factually consistent with the notes and only the goal-fit distinguishes them. For Transitions items, confirm no two choices express the same logical relation.`}
8. Check difficulty is honestly calibrated to "${b.diff.key}": ${b.diff.desc}
9. Check ids are unique and follow "${b.id}-NNN", and that every $ math delimiter is balanced.
10. Check the items are varied - if several share a near-identical template, rewrite the duplicates into genuinely different items.

Also scan for any item that looks like it may be a reproduction of a real College Board item rather than an original. If you suspect one, replace it with a fresh original of the same skill and difficulty.

FIXING
Edit ${path} in place. Keep exactly ${b.n} items - if an item is unsalvageable, REPLACE it with a new original one of the same skill and difficulty (and verify your replacement to the same standard). Do not shrink the bucket.

Finish by confirming the file still parses and still has ${b.n} items:
  python3 -c "import json;d=json.load(open('${path}'));print(len(d))"

Return the structured report. Be specific in "issues" - "fixed answer key on item 004: stated C, correct value 12 is choice B" is useful; "fixed some errors" is not.`
}

log(`${stages === 'verify' ? 'Verifying' : 'Building'} ${buckets.length} bucket(s): ${buckets.map((b) => b.id).join(', ')}`)

let results

if (stages === 'verify') {
  phase('Verify')
  results = await parallel(buckets.map((b) => () =>
    agent(verifyPrompt(b), { label: `verify:${b.id}`, phase: 'Verify', schema: VERIFY_SCHEMA })))
} else {
  phase('Generate')
  results = await pipeline(
    buckets,
    (b) => agent(genPrompt(b), { label: `gen:${b.id}`, phase: 'Generate', schema: GEN_SCHEMA }),
    (_genResult, b) => agent(verifyPrompt(b), { label: `verify:${b.id}`, phase: 'Verify', schema: VERIFY_SCHEMA }),
  )
}

const ok = results.filter(Boolean)
const totalIssues = ok.reduce((s, r) => s + (r.issues ? r.issues.length : 0), 0)
const totalFinal = ok.reduce((s, r) => s + (r.finalCount || r.count || 0), 0)
log(`Done: ${ok.length}/${buckets.length} buckets, ${totalFinal} questions, ${totalIssues} issues fixed`)

return {
  requested: buckets.map((b) => b.id),
  completed: ok.length,
  totalQuestions: totalFinal,
  totalIssuesFixed: totalIssues,
  reports: ok,
}
