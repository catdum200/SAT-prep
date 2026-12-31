/**
 * "What do I know?": how an answer plus how well you say you knew it becomes
 * know / shaky / don't know, and what that means for levels and review.
 *
 * Run with: node tests/check.test.mjs
 */
import { verdict, isRated, reviewOutcome, sortEntries, pickCheckQuestions } from '../js/check.js';
import { skillStats } from '../js/mastery.js';
import { weakLessons, questionTypes, lessonsForQuestion, lessonTemplates } from '../js/taught.js';
import { readFileSync } from 'node:fs';
import { ALL_SKILLS } from '../js/framework.js';

let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('FAIL:', msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`);
const r = (correct, knew, value = 1) => ({ value, correct, knew });

/* ---------- verdicts ---------- */
for (const n of [4, 5]) eq(verdict(r(true, n)), 'know', `right and rated ${n}`);
for (const n of [1, 2, 3]) eq(verdict(r(true, n)), 'shaky', `right but rated ${n}`);
for (const n of [1, 2, 3, 4, 5]) eq(verdict(r(false, n)), 'dont', `wrong, rated ${n}`);
eq(verdict(r(true, 'guess')), 'dont', 'a lucky guess is not knowing it');
eq(verdict(r(false, 'guess')), 'dont', 'nor is an unlucky one');
eq(verdict(r(false, 'none', null)), 'dont', "I don't know this at all");
eq(verdict(null), 'skipped', 'never opened');
eq(verdict(r(false, null, null)), 'skipped', 'opened but left');
eq(verdict(r(false, null, '')), 'skipped', 'a typed answer deleted again');
eq(verdict(r(true, null)), 'shaky', 'right, but never rated');
eq(verdict(r(false, null)), 'dont', 'wrong, never rated');
eq(verdict(r(false, null, 0)), 'dont', 'choice A is an answer');

/* ---------- finished with a question ---------- */
ok(isRated(r(true, 3)) && isRated(r(true, 'guess')) && isRated(r(false, 'none', null)), 'rated');
ok(!isRated(r(true, null)) && !isRated(null) && !isRated(r(false, 4, null)), 'not rated: no rating, nothing, or a rating with no answer');

/* ---------- groups ---------- */
{
  const e = (id, response) => ({ id, response });
  const g = sortEntries([e('a', r(false, 1)), e('b', r(false, 5)), e('c', r(true, 5)), e('d', r(true, 2)), e('f', null), e('h', r(false, 'none', null))]);
  eq(g.know.map((x) => x.id), ['c'], 'know');
  eq(g.shaky.map((x) => x.id), ['d'], 'shaky');
  eq(g.dont.map((x) => x.id), ['b', 'a', 'h'], "don't know, with the one you were sure of first");
  eq(g.skipped.map((x) => x.id), ['f'], 'not checked');
}

/* ---------- review ---------- */
ok(reviewOutcome(r(true, 5)).correct && !reviewOutcome(r(true, 5)).flagged, 'known: nothing to schedule');
for (const k of [1, 2, 'guess']) ok(reviewOutcome(r(true, k)).flagged, `right but ${k}: scheduled as unsure`);
{
  const none = reviewOutcome(r(false, 'none', null));
  ok(!none.correct && none.value !== null, "don't know: scheduled as a miss, not skipped as a blank");
  const plain = { value: 2, correct: true, timeMs: 5 };
  ok(reviewOutcome(plain) === plain, 'other quizzes are untouched');
}

/* ---------- levels and extra practice ---------- */
{
  const skill = ALL_SKILLS[0].skill;
  const a = (o) => ({ skill, questionId: 'math-alg-easy-001', difficulty: 'medium', mode: 'check', answered: true, ts: 1, ...o });
  eq(skillStats([a({ correct: true }), a({ correct: false })]).get(skill).attempts, 0,
    'levels leave the test out: most of a skill right must not make the types you missed count as taught');
  const known = new Set(['b-lin1-solving']);
  const run = (guessed) => weakLessons([a({ correct: false, ts: 1 }), a({ correct: true, guessed, ts: 2 }), a({ correct: true, guessed, ts: 3 })], known);
  eq(run(false), [], 'two right in a row end the extra practice');
  eq(run(true), ['b-lin1-solving'], 'two lucky guesses do not');
}

/* ---------- picking ---------- */
{
  const types = questionTypes();
  eq([types.filter((t) => t.section === 'rw').length, types.filter((t) => t.section === 'math').length], [31, 80], 'every SAT lesson is a type');
  const bank = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8')).questions;
  const { picked, missing } = pickCheckQuestions(types, bank);
  ok(picked.every((q) => lessonsForQuestion(q).length === 1), 'a question that needs two lessons says little about either');
  eq(new Set(picked.map((q) => lessonsForQuestion(q)[0])).size, picked.length, 'one of each type, none twice');
  eq(picked.length + missing.length, types.length, 'every type is picked or reported');
  eq(missing.filter((t) => !lessonTemplates(t.id).length), [], 'a type the bank lacks can be generated');
  const first = bank.filter((q) => lessonsForQuestion(q).join() === lessonsForQuestion(picked[0]).join())[0];
  eq(picked[0].id, first.id, 'the first in the pool wins, so its order decides');
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
