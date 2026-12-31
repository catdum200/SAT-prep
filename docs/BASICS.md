# Basics lessons

The course (js/views/learn.js `courseLessons()`) teaches every kind of SAT
question, but its SAT lessons assume the ideas underneath: what a variable is,
what sine means, what a clause is. Basics lessons teach those ideas first, to a
student who knows **arithmetic and nothing else on the test**: whole numbers,
fractions, decimals, negative numbers, order of operations, and reading plain
English. No algebra, no geometry beyond "a square has four equal sides", no
statistics, no grammar terms.

Each skill has one or two basics lessons; the first Math skill also has "Desmos
from zero", which the rest of the Math course leans on. In the course they come right before
that skill's first SAT lesson, and the daily hour teaches them together as a
unit. Skills are met in the order in `UNIT_ORDER` (js/basics/index.js), so a
lesson may build on skills earlier in that order, but recap anything it uses
from them in a sentence.

A basics lesson ends with a four-question check. Three right marks it learned.

Math is taught with Desmos first. A new Math basics lesson also needs an entry in
`DESMOS_BASICS` (js/desmos-lessons.js), a short part shown above the rest that
says how to do the same thing in Desmos. `tests/desmos.test.mjs` checks for it.

## Where they live

| File | Skills |
| --- | --- |
| `js/basics/math-algebra.js` | Algebra (5 skills) |
| `js/basics/math-advanced.js` | Advanced Math (3) |
| `js/basics/math-data.js` | Problem-Solving and Data Analysis (7) |
| `js/basics/math-geometry.js` | Geometry and Trigonometry (4) |
| `js/basics/rw-conventions.js` | Boundaries, Form, Structure, and Sense, Transitions, Rhetorical Synthesis |
| `js/basics/rw-reading.js` | the seven reading skills |

Each file is an ES module: `export default [ lesson, lesson, ... ];`, plain data,
LF line endings. A skill's basics appear in the order they are taught.

## Format

```js
{
  id: 'b-lin1-expressions',        // b-<skill code>-<topic>, lowercase, unique
  kind: 'basics',
  section: 'math',                 // 'math' or 'rw', must match the skill
  domain: 'Algebra',               // exact domain name (js/framework.js)
  skill: 'Linear equations in 1 variable',   // exact skill name
  title: 'Letters that stand for numbers',   // sentence case, at most 70 characters
  idea: 'What you will be able to do after this lesson, in one or two sentences.',
  sections: [                      // 2 to 6, each a short heading and paragraphs
    {
      heading: 'A variable is a number in disguise',
      body: ['Paragraph.', 'Paragraph.'],
      list: ['optional bullet', 'optional bullet'],   // optional, shown after body
      figure: { type: 'geom', alt: '...', ... },      // optional, see below
    },
  ],
  terms: [                         // 2 to 10 words to know
    { term: 'variable', meaning: 'A letter that stands for a number.' },
  ],
  examples: [ ... ],               // 1 to 4, see below
  check: [ ... ],                  // exactly 4, see below
}
```

**Worked examples.** Either kind, in either section:

- Worked problem: `{ problem, steps: [1 to 7 strings], answer, passage?, figure? }`.
  The steps are revealed one at a time, then the answer. A Reading and Writing
  example puts its short text in `passage` and asks about it in `problem`.
- Right or wrong sentence (Reading and Writing only): `{ ok: true | false, text, note }`.
  Shown as a pair or more: a correct sentence and a broken one, with why.

**Check questions.** `{ prompt, choices: [4 strings], answer: 0-3, why, passage?, figure? }`.

- One clear right answer; the other three are real mistakes a beginner makes.
- They test this lesson, at the level it teaches. No tricks, no outside facts.
- Choices are **shuffled on screen**: never refer to a choice by letter, and no
  "all of the above".
- `why` says why the answer is right and what the most tempting wrong choice
  got wrong, in one to three sentences. It is shown after the student answers.
- Spread the `answer` index over 0 to 3 across the file.

## Writing

- Second person, plain words, short sentences. Define every term the first
  time you use it, in the text and in `terms`.
- Teach the idea, then show it on numbers or a sentence, then the usual mistake.
- Sections together run about 250 to 650 words. One idea per section.
- Every statement must be true and every number must check. Where the SAT has
  a convention (the reference sheet, "most logical and precise", grid-in
  rules), say it the way the test does.
- End where the skill's first SAT lesson begins: everything that lesson assumes
  must be taught here or in an earlier unit.

## Math in text

Math goes between `$...$` and uses only what js/mathtext.js draws: `\frac`,
`\sqrt`, `^`, `_`, `\text`, `\left( \right)`, `\pi`, `\theta`, `\sin \cos \tan`,
`\le \ge \ne \approx`, `\times \div \cdot \pm`, `\angle \triangle \degree`,
`^\circ`, Greek letters. In a JS string every backslash is doubled: `'$\\frac{1}{2}$'`.

- A dollar amount is `\\$` (for example `'\\$12'`), never a bare `$`.
- A percent sign is a plain `%`, never `\%`.
- Degrees: `$30^\\circ$`.
- Plain numbers in prose need no `$`: "add 5 to both sides".

## Figures

Sections, examples and check questions can carry a `figure`, drawn by
js/figure.js (types `geom`, `graph`, `solid`, `bars`, `dotplot`,
`numberline`; fields in docs/QUESTION_SCHEMA.md "Figures" and the comment above
each builder). Use one where a picture teaches: a labeled right triangle, a
point on a coordinate plane, a number line. Every figure needs `alt`, one
sentence. Draw to scale from the lesson's numbers.

## Checking

`node tests/basics.test.mjs js/basics/<file>.js` checks one file: shape, length,
math that renders, figures that build, and well-formed check questions.
`node tests/basics.test.mjs` checks them all and their place in the course.
