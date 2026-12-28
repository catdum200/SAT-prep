/**
 * What counts as taught, question by question: the table linking Math bank
 * questions to lessons, which lessons you know, which need more practice,
 * and which missed questions wait for their lesson.
 *
 * Run with: node tests/taught.test.mjs
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  MATH_QUESTION_LESSONS, lessonsForQuestion, knownLessons, isTaught, weakLessons, knownTemplates, splitHeld,
} from '../js/taught.js';
import { courseLessons } from '../js/views/learn.js';
import { GENERATORS } from '../js/gen/index.js';

let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('FAIL:', msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`);

const ROOT = path.resolve(import.meta.dirname, '..');
const bank = JSON.parse(readFileSync(path.join(ROOT, 'data', 'questions.json'), 'utf8')).questions;
const q = (id) => bank.find((x) => x.id === id);
const lessons = courseLessons();
const byId = new Map(lessons.map((l) => [l.id, l]));
const math = bank.filter((x) => x.section === 'math');

/* ---------- the table ---------- */
eq(math.filter((x) => !MATH_QUESTION_LESSONS[x.id]).map((x) => x.id), [], 'every Math question is in the table');
eq(Object.keys(MATH_QUESTION_LESSONS).filter((id) => !math.some((x) => x.id === id)), [], 'and nothing else is');
eq(bank.filter((x) => !lessonsForQuestion(x).length || lessonsForQuestion(x).some((id) => !byId.has(id))).map((x) => x.id), [],
  'every question needs at least one lesson, all real');
eq(bank.filter((x) => !lessonsForQuestion(x).some((id) => byId.get(id)?.domain === x.domain)).map((x) => x.id), [],
  'and one from its own domain');
eq(GENERATORS.filter((g) => {
  const need = lessonsForQuestion({ id: `gen-${g.id}-5`, section: 'math', skill: g.skill, templateId: g.id, generated: true });
  return need.length !== 1 || byId.get(need[0])?.skill !== g.skill;
}).map((g) => g.id), [], 'every generated question belongs to one lesson of its skill, twins included');
{
  const all = knownLessons({ lessons, solved: new Set(lessons.map((l) => l.id)) });
  eq(bank.filter((x) => !isTaught(x, all)).map((x) => x.id), [], 'with the whole course learned, nothing is held back');
}

/* ---------- what you know ---------- */
const LIN = 'Linear equations in 1 variable';
const known = (ids, stats) => knownLessons({ lessons, solved: new Set(ids), stats });
const level = (skill, n) => new Map([[skill, { skill, level: n }]]);
eq([...known([])], [], 'nothing learned, nothing known');
ok(known(['alg-lin1-fractions']).has('b-lin1-solving'), 'an SAT lesson brings the basics it builds on');
ok(!known(['alg-lin1-fractions']).has('alg-lin1-no-solution'), 'but not its neighbours');
ok(known([], level(LIN, 2)).has('alg-lin1-no-solution'), 'Familiar with no lesson learned: you tested out of the skill');
ok(!known(['alg-lin1-fractions'], level(LIN, 4)).has('alg-lin1-no-solution'), 'once lessons there are learned, only those count, however well you do');
{
  // The user's own case: four Math lessons learned, then a quiz full of things not taught.
  const k = known(['b-lin1-expressions', 'b-lin1-solving', 'alg-lin1-value-of-expression', 'b-ratio-basics', 'psda-ratio-proportion',
    'psda-ratio-density-units', 'b-pct-basics', 'psda-pct-original-price']);
  for (const id of ['math-alg-hard-011', 'math-psda-hard-010', 'math-psda-easy-002', 'math-psda-hard-001', 'math-alg-hard-001']) {
    ok(!isTaught(q(id), k), `${id} is not taught yet`);
  }
  for (const id of ['math-alg-easy-001', 'math-psda-easy-008', 'math-psda-easy-003']) ok(isTaught(q(id), k), `${id} is taught`);
  eq([...knownTemplates(k)].sort(), ['alg-lin1-value-of-expression', 'psda-pct-original-price', 'psda-ratio-density-units', 'psda-ratio-proportion'],
    'fresh questions come from the learned lessons only');
}
ok(knownTemplates(known(['psda-prob-two-way-table'])).has('psda-prob-two-way-table-grid-in'), "a lesson's grid-in twin comes with it");

/* ---------- more practice on taught misses ---------- */
const at = (questionId, correct, ts, more = {}) => ({ questionId, correct, ts, answered: true, section: 'math', skill: q(questionId)?.skill, ...more });
const k2 = known(['alg-lin1-fractions', 'psda-pct-change', 'rw-cid-main']);
eq(weakLessons([at('math-alg-medium-001', false, 1)], k2), ['alg-lin1-fractions'], 'a miss on a taught lesson asks for more practice');
eq(weakLessons([at('math-alg-hard-011', false, 1)], k2), [], 'a miss on one not taught does not');
eq(weakLessons([at('math-alg-medium-001', false, 1), at('gen-alg-lin1-fractions-7', true, 2)], k2), ['alg-lin1-fractions'], 'one right since is not enough');
eq(weakLessons([at('math-alg-medium-001', false, 1), at('gen-alg-lin1-fractions-7', true, 2), at('gen-alg-lin1-fractions-8', true, 3)], k2), [], 'two in a row are');
eq(weakLessons([at('math-alg-medium-001', false, 1, { answered: false })], k2), [], 'a blank is not a miss');
eq(weakLessons([at('math-alg-medium-001', false, 1), at('math-psda-easy-002', false, 2)], k2), ['psda-pct-change', 'alg-lin1-fractions'], 'the latest miss comes first');

/* ---------- held misses ---------- */
const TODAY = new Date(2026, 11, 28, 15).getTime();
const YDAY = TODAY - 86_400_000;
const missed = (id) => ({ id: `q:${id}`, kind: 'question', ref: id, section: q(id).section, skill: q(id).skill, due: TODAY - 1 });
const items = [missed('math-alg-medium-001'), missed('math-alg-hard-011'), { id: 'c:x', kind: 'card', ref: 'x' }];
const held = (list, k, now = TODAY) => splitHeld(list, k, now).held.map((i) => i.ref);
eq(held(items, k2), ['math-alg-hard-011'], 'only the miss on an untaught lesson is held; cards never are');
eq(splitHeld(items, k2, TODAY).ready.length, 2, 'the rest are ready');
{
  const k = known(['alg-lin1-infinitely-many']);
  const lesson = (created) => ({ id: 'l:alg-lin1-infinitely-many', kind: 'lesson', ref: 'alg-lin1-infinitely-many', created });
  eq(held([missed('math-alg-hard-011'), lesson(TODAY - 1000)], k), ['math-alg-hard-011'], 'still held on the day its lesson is learned');
  eq(held([missed('math-alg-hard-011'), lesson(YDAY)], k), [], 'back the next day');
}
const gen = (template) => ({ id: `s:${LIN}`, kind: 'skill', ref: LIN, section: 'math', skill: LIN, ...(template ? { template } : {}) });
eq(held([gen('alg-lin1-no-solution')], k2), [LIN], 'a missed generated question waits for its lesson too');
eq(held([gen('alg-lin1-fractions')], k2), [], 'or comes back if it is taught');
eq(held([gen()], k2), [], 'an old item with no lesson noted comes back if the skill has a known one');
eq(held([gen()], known(['psda-pct-change'])), [LIN], 'and waits if it has none');

console.log(`\ntaught: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
