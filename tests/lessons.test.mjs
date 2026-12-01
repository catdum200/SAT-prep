/**
 * Lesson tests: the course the daily hour works through.
 *
 * Reading and Writing lessons own bank questions, so the links between them
 * are checked here: every R&W question in exactly one lesson, each lesson's
 * questions on its own skill, and enough of them (an easy one first) for the
 * worked example and the practice. Math lessons come from the generators and
 * are covered by tests/gen.test.mjs; here they only have to fit the course.
 *
 * Run with: node tests/lessons.test.mjs
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { RW_LESSONS, rwLessonFor } from '../js/rw-lessons.js';
import { ALL_SKILLS, DOMAINS } from '../js/framework.js';
import { courseLessons } from '../js/views/learn.js';
import { BASICS } from '../js/basics/index.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const questions = JSON.parse(readFileSync(path.join(ROOT, 'data', 'questions.json'), 'utf8')).questions;
const byId = new Map(questions.map((q) => [q.id, q]));
const rwQuestions = questions.filter((q) => q.section === 'rw');

let pass = 0;
const failures = [];
const check = (name, fn) => {
  try { fn(); pass += 1; console.log('  ok   ' + name); }
  catch (e) { failures.push(`${name}: ${e.message}`); console.log('  FAIL ' + name + ' :: ' + e.message); }
};
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const DIFF = { easy: 0, medium: 1, hard: 2 };
const sample = (list) => list.slice(0, 5).join(', ') + (list.length > 5 ? `, … (${list.length})` : '');

check('every lesson id is unique and starts with rw-', () => {
  const ids = RW_LESSONS.map((l) => l.id);
  assert(new Set(ids).size === ids.length, 'duplicate lesson id');
  const bad = ids.filter((id) => !id.startsWith('rw-'));
  assert(!bad.length, `ids without rw-: ${sample(bad)}`);
});

check('every lesson has a title, idea, method steps and a trap', () => {
  const bad = RW_LESSONS.filter((l) => !l.title || !l.idea || !l.trap || !Array.isArray(l.steps) || l.steps.length < 2);
  assert(!bad.length, `incomplete: ${sample(bad.map((l) => l.id))}`);
});

check('right/wrong sentence examples are well formed', () => {
  const bad = RW_LESSONS.filter((l) => l.examples && !l.examples.every((x) => typeof x.ok === 'boolean' && x.text));
  assert(!bad.length, `bad examples: ${sample(bad.map((l) => l.id))}`);
});

check('every lesson is on a real R&W skill, with section and domain set', () => {
  const rwSkills = new Map(ALL_SKILLS.filter((s) => s.section === 'rw').map((s) => [s.skill, s]));
  const bad = RW_LESSONS.filter((l) => !rwSkills.has(l.skill) || l.section !== 'rw'
    || !DOMAINS.rw.some((d) => d.name === l.domain && d.skills.includes(l.skill)));
  assert(!bad.length, `bad skill/domain: ${sample(bad.map((l) => l.id))}`);
});

check('every R&W skill has at least one lesson', () => {
  const missing = ALL_SKILLS.filter((s) => s.section === 'rw' && !RW_LESSONS.some((l) => l.skill === s.skill));
  assert(!missing.length, `no lesson: ${sample(missing.map((s) => s.skill))}`);
});

check('every lesson question exists and is an R&W question on the lesson\'s skill', () => {
  const bad = [];
  for (const l of RW_LESSONS) {
    for (const id of l.questions) {
      const q = byId.get(id);
      if (!q) bad.push(`${l.id}: ${id} missing`);
      else if (q.section !== 'rw' || q.skill !== l.skill) bad.push(`${l.id}: ${id} is ${q.skill}`);
    }
  }
  assert(!bad.length, sample(bad));
});

check('every R&W bank question belongs to exactly one lesson', () => {
  const owners = new Map();
  for (const l of RW_LESSONS) for (const id of l.questions) owners.set(id, [...(owners.get(id) || []), l.id]);
  const orphans = rwQuestions.filter((q) => !owners.has(q.id)).map((q) => q.id);
  const shared = [...owners].filter(([, ls]) => ls.length > 1).map(([id, ls]) => `${id} (${ls.join(', ')})`);
  assert(!orphans.length, `in no lesson — add each to the lesson it tests in js/rw-lessons.js: ${sample(orphans)}`);
  assert(!shared.length, `in more than one lesson: ${sample(shared)}`);
});

check('rwLessonFor finds the owning lesson', () => {
  const l = RW_LESSONS[3];
  assert(rwLessonFor(l.questions[0])?.id === l.id, 'wrong lesson');
  assert(rwLessonFor('no-such-id') == null, 'unknown id should give nothing');
});

check('each lesson has 5+ questions, an easy one first, easiest to hardest', () => {
  const few = RW_LESSONS.filter((l) => l.questions.length < 5).map((l) => `${l.id} (${l.questions.length})`);
  const noEasy = RW_LESSONS.filter((l) => byId.get(l.questions[0])?.difficulty !== 'easy').map((l) => l.id);
  const unsorted = RW_LESSONS.filter((l) => l.questions.some((id, i) => i
    && DIFF[byId.get(id).difficulty] < DIFF[byId.get(l.questions[i - 1]).difficulty])).map((l) => l.id);
  assert(!few.length, `fewer than 5: ${sample(few)}`);
  assert(!noEasy.length, `first question not easy: ${sample(noEasy)}`);
  assert(!unsorted.length, `not easiest first: ${sample(unsorted)}`);
});

check('the worked example can go choice by choice (4 choices, a note on each)', () => {
  const bad = RW_LESSONS.flatMap((l) => l.questions.map((id) => byId.get(id)))
    .filter((q) => q.choices.length !== 4 || !Array.isArray(q.distractorNotes) || q.distractorNotes.length !== 4
      || q.distractorNotes.some((n) => !String(n || '').trim()));
  assert(!bad.length, `missing notes: ${sample(bad.map((q) => q.id))}`);
});

check('within a skill, lessons go from easy to hard', () => {
  const bad = [];
  for (const s of new Set(RW_LESSONS.map((l) => l.skill))) {
    const ls = RW_LESSONS.filter((l) => l.skill === s);
    if (ls.some((l, i) => i && DIFF[l.difficulty] < DIFF[ls[i - 1].difficulty])) bad.push(s);
  }
  assert(!bad.length, `out of order: ${sample(bad)}`);
});

check('the course has every lesson from both sections once', () => {
  const course = courseLessons();
  assert(new Set(course.map((l) => l.id)).size === course.length, 'duplicate id across sections');
  const sat = course.filter((l) => l.kind !== 'basics');
  assert(sat.filter((l) => l.section === 'rw').length === RW_LESSONS.length, 'R&W lessons missing from the course');
  assert(course.length - sat.length === BASICS.length, 'basics lessons missing from the course');
  const mathSkills = new Set(ALL_SKILLS.filter((s) => s.section === 'math').map((s) => s.skill));
  const mathLessons = sat.filter((l) => l.section === 'math');
  assert(mathLessons.length >= mathSkills.size, 'fewer Math lessons than Math skills');
  const untaught = [...mathSkills].filter((s) => !mathLessons.some((l) => l.skill === s));
  assert(!untaught.length, `Math skills with no lesson: ${sample(untaught)}`);
});

console.log(`\nlessons: ${pass} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
