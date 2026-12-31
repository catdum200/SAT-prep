/**
 * Desmos comes first in Math: wherever the calculator can solve a kind of
 * question, its lesson and its steps teach that way, and the by-hand method
 * is the backup.
 *
 * Run with: node tests/desmos.test.mjs
 */
import { readFileSync } from 'node:fs';
import { GENERATORS, generate } from '../js/gen/index.js';
import { isKnownCommand } from '../js/mathtext.js';
import { mainSteps } from '../js/steps.js';
import { DESMOS_LESSONS, DESMOS_BASICS, desmosTipFor } from '../js/desmos-lessons.js';
import { BANK_TIPS, NOTHING_TO_TYPE, TYPE_TIP_FITS } from '../js/desmos-bank.js';
import { lessonsForQuestion } from '../js/taught.js';
import { BASICS } from '../js/basics/index.js';
import { courseLessons } from '../js/views/learn.js';
import { choosePlan, planSlots } from '../js/hour.js';
import { skillStats } from '../js/mastery.js';

let pass = 0;
const failures = [];
const check = (name, fn) => {
  try { fn(); pass += 1; console.log('  ok   ' + name); }
  catch (e) { failures.push(`${name}: ${e.message}`); console.log('  FAIL ' + name + ' :: ' + e.message); }
};
const none = (list, what) => { if (list.length) throw new Error(`${what}: ${list.slice(0, 8).join(', ')}${list.length > 8 ? ` and ${list.length - 8} more` : ''}`); };
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const samples = (id) => SEEDS.map((seed) => generate({ templateId: id, seed }));

/** Questions about what a study shows: there is nothing to type. */
const READING_TYPES = ['psda-moe-interpret', 'psda-claims-study-design', 'psda-claims-generalize'];

/** Types that come down to one linear equation, which the ~ line solves outright. */
const SOLVER_TYPES = [
  'alg-lin1-value-of-expression', 'alg-lin1-fractions', 'alg-lin1-fee-plus-rate', 'alg-lin2-standard-form',
  'psda-ratio-proportion', 'psda-pct-original-price', 'psda-pct-reverse-chain', 'psda-stats-mean-new-value',
  'geo-volume-cylinder', 'geo-volume-displacement', 'geo-lines-parallel-angles', 'geo-similar-triangles-side',
  'geo-triangle-exterior-angle', 'geo-isosceles-vertex-angle', 'geo-trig-cofunction',
];

function badMath(text) {
  const parts = String(text).split('$');
  if (parts.length % 2 === 0) return 'unbalanced $';
  for (let i = 1; i < parts.length; i += 2) {
    if ((parts[i].match(/\{/g) || []).length !== (parts[i].match(/\}/g) || []).length) return `braces in ${parts[i]}`;
    for (const m of parts[i].matchAll(/\\([A-Za-z]+)/g)) if (!isKnownCommand(m[1])) return `\\${m[1]}`;
  }
  return parts.some((p, i) => i % 2 === 0 && /\\[A-Za-z]/.test(p)) ? 'command outside $...$' : null;
}

console.log('\n== Desmos first ==');

check('every kind of Math question but the three reading ones has Desmos steps', () => {
  none(GENERATORS.filter((g) => !READING_TYPES.includes(g.id) && samples(g.id).some((q) => !q.steps.desmos.length)).map((g) => g.id), 'no Desmos steps');
  none(READING_TYPES.filter((id) => samples(id).some((q) => q.steps.desmos.length)), 'should have none');
});

check('every lesson Desmos can do has its own Desmos idea and trap', () => {
  const lessons = GENERATORS.filter((g) => !g.lesson.sameAs).map((g) => g.id);
  const want = lessons.filter((id) => !READING_TYPES.includes(id));
  none(want.filter((id) => !DESMOS_LESSONS[id]), 'missing');
  none(Object.keys(DESMOS_LESSONS).filter((id) => !want.includes(id)), 'not a Desmos lesson');
  none(want.filter((id) => (DESMOS_LESSONS[id].idea || '').length < 80 || (DESMOS_LESSONS[id].trap || '').length < 40), 'too short');
  none(want.filter((id) => DESMOS_LESSONS[id].idea.length > 520), 'idea too long to read at a glance');
  none(want.map((id) => [id, badMath(DESMOS_LESSONS[id].idea) || badMath(DESMOS_LESSONS[id].trap)]).filter(([, b]) => b).map(([id, b]) => `${id} ${b}`), 'math');
});

check('one-equation types let the ~ line do the algebra', () => {
  none(SOLVER_TYPES.filter((id) => !samples(id).every((q) => q.steps.desmos.join(' ').includes('\\sim'))), 'no ~ line');
  none(SOLVER_TYPES.filter((id) => !/~|sim/.test(DESMOS_LESSONS[id].idea)), 'idea does not mention it');
});

check('the main steps are the Desmos ones and end with the answer', () => {
  for (const g of GENERATORS) {
    for (const q of samples(g.id)) {
      const main = mainSteps(q, true);
      const reading = READING_TYPES.includes(g.id);
      assert(main.desmos === !reading, `${g.id}: wrong main method`);
      if (reading) { assert(main.steps === q.steps.hand, `${g.id}: by hand expected`); continue; }
      assert(main.steps.length === q.steps.desmos.length + 1, `${g.id}: no answer line`);
      const last = main.steps.at(-1);
      const want = q.format === 'mc' ? q.choices[q.answer] : String(q.acceptedAnswers[0]);
      assert(last.startsWith('Answer: ') && last.includes(want), `${g.id}: last line is "${last}"`);
      if (q.format === 'mc') assert(last.includes(`choice ${'ABCD'[q.answer]}`), `${g.id}: no letter`);
    }
  }
});

check('with Desmos methods off, the main steps are the by-hand ones', () => {
  const [q] = samples('alg-lin1-fractions');
  const main = mainSteps(q, false);
  assert(main.steps === q.steps.hand && main.desmos === false, 'not by hand');
});

check('Math basics have a Desmos part', () => {
  const math = BASICS.filter((l) => l.section === 'math').map((l) => l.id);
  // Study design is reading; "Desmos from zero" is all Desmos already.
  none(math.filter((id) => !DESMOS_BASICS[id] && !['b-claims-studies', 'b-lin1-desmos'].includes(id)), 'missing');
  none(Object.keys(DESMOS_BASICS).filter((id) => !math.includes(id)), 'unknown lesson');
  for (const [id, part] of Object.entries(DESMOS_BASICS)) {
    assert(Array.isArray(part.body) && part.body.length >= 1, `${id}: body`);
    for (const t of [...part.body, ...(part.list || [])]) assert(!badMath(t), `${id}: ${badMath(t)}`);
  }
});

check('Math opens with the Desmos lesson', () => {
  const math = courseLessons().filter((l) => l.section === 'math');
  assert(math[0].id === 'b-lin1-desmos', `opens with ${math[0].id}`);
});

check('someone already part way through the first skill gets the Desmos lesson next', () => {
  const solved = new Set(['b-lin1-expressions', 'b-lin1-solving', 'alg-lin1-value-of-expression']);
  const plan = choosePlan({ day: '2026-12-30', stats: skillStats([]), lessons: courseLessons().filter((l) => l.section === 'math'), solved });
  const first = planSlots(plan).find((s) => s.kind === 'lesson');
  assert(first?.id === 'b-lin1-desmos', `next is ${first?.id}`);
});

check('after a test, Math still starts with the Desmos lesson', () => {
  // Every first-skill type known, everything else missed: other skills need teaching more.
  const lessons = courseLessons().filter((l) => l.section === 'math');
  const sat = lessons.filter((l) => l.kind !== 'basics');
  const verdicts = new Map(sat.map((l) => [l.id, l.skill === 'Linear equations in 1 variable' ? 'know' : 'dont']));
  const results = { verdicts, passed: new Set([...verdicts].filter(([, v]) => v === 'know').map(([id]) => id)), ts: 1 };
  const plan = choosePlan({ day: '2026-12-30', stats: skillStats([]), lessons, check: results });
  const first = planSlots(plan).find((s) => s.kind === 'lesson');
  assert(first?.id === 'b-lin1-desmos', `opens with ${first?.id}`);
});

// A tip for a whole type can be wrong for one question of that type, so each
// bank question's tip was read against the question: see js/desmos-bank.js.
const BANK = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));
const bankMath = (BANK.questions || BANK).filter((q) => q.section === 'math');

check('a bank question gets its own Desmos tip, or its type\'s when that was checked to fit', () => {
  const own = desmosTipFor({ id: 'math-alg-easy-006', section: 'math' }, ['alg-sys-solve-elimination']);
  assert(own?.idea === BANK_TIPS['math-alg-easy-006'] && !own.lesson, 'no tip of its own');
  const type = desmosTipFor({ id: 'math-alg-medium-007', section: 'math' }, ['alg-sys-solve-substitution']);
  assert(type?.lesson === 'alg-sys-solve-substitution' && type.idea === DESMOS_LESSONS['alg-sys-solve-substitution'].idea, 'no type tip');
  assert(!desmosTipFor({ id: 'math-new-one', section: 'math' }, ['alg-sys-solve-elimination']), 'an unchecked question got a tip');
  assert(!desmosTipFor({ id: 'rw-1', section: 'rw' }, ['rw-bnd-join']), 'Reading and Writing got a tip');
});

check('every Math question in the bank has a checked Desmos tip, unless there is nothing to type', () => {
  for (const q of bankMath) {
    const marks = [TYPE_TIP_FITS.has(q.id), Boolean(BANK_TIPS[q.id]), NOTHING_TO_TYPE.has(q.id)].filter(Boolean).length;
    assert(marks === 1, `${q.id} is marked ${marks} times`);
    assert(Boolean(desmosTipFor(q, lessonsForQuestion(q))) !== NOTHING_TO_TYPE.has(q.id), `${q.id} shows the wrong thing`);
  }
});

check('bank tips name real questions and their math is well formed', () => {
  const known = new Set(bankMath.map((q) => q.id));
  for (const id of [...TYPE_TIP_FITS, ...NOTHING_TO_TYPE, ...Object.keys(BANK_TIPS)]) assert(known.has(id), `${id} is not in the bank`);
  for (const [id, t] of Object.entries(BANK_TIPS)) assert(!badMath(t), `${id}: ${badMath(t)}`);
});

check('a test with one number says what to do when two choices match', () => {
  assert(/two choices/i.test(DESMOS_LESSONS['adv-equiv-exponent-rules'].idea), 'no advice for a tie');
});

check('the remainder lesson covers both kinds of question it asks', () => {
  const { idea } = DESMOS_LESSONS['adv-equiv-remainder-factor'];
  assert(/remainder/i.test(idea) && /slider for \$k\$/.test(idea), 'covers only one');
});

check('a scatterplot question does not name a count its plot does not show', () => {
  for (const q of samples('psda-scatter-interpret')) {
    const said = q.prompt.match(/\b(\d+) (students|rides|trees)/);
    const drawn = String(q.figure?.alt || '').match(/(\d+) data points/);
    if (said && drawn) assert(said[1] === drawn[1], `${said[0]}, but ${drawn[0]}`);
  }
});

console.log(`\ndesmos: ${pass} passed, ${failures.length} failed`);
if (failures.length) { for (const f of failures) console.log('  - ' + f); process.exit(1); }
