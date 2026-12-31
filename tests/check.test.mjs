/**
 * "What do I know?": how an answer plus how well you say you knew it becomes
 * know / shaky / don't know, and what that means for levels and review.
 *
 * Run with: node tests/check.test.mjs
 */
import { checkResults, verdict, isRated, reviewOutcome, sortEntries, pickCheckQuestions } from '../js/check.js';
import { skillStats, mixedQuizSkills } from '../js/mastery.js';
import { knownLessons, weakLessons, questionTypes, lessonsForQuestion, lessonTemplates } from '../js/taught.js';
import { readFileSync } from 'node:fs';
import { ALL_SKILLS } from '../js/framework.js';
import { choosePlan, nextLesson, planSlots } from '../js/hour.js';
import { courseLessons } from '../js/views/learn.js';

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

/* ---------- what the results do to lessons and quizzes ---------- */
{
  const course = courseLessons();
  const sat = course.filter((l) => l.kind !== 'basics');
  const bank = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8')).questions;
  const { picked } = pickCheckQuestions(questionTypes(), bank);
  const qOf = new Map(picked.map((q) => [lessonsForQuestion(q)[0], q.id]));
  for (const t of questionTypes()) if (!qOf.has(t.id)) qOf.set(t.id, `gen-${t.id}-1`);
  const SAY = { know: [true, 5], shaky: [true, 2], dont: [false, 'none'], guess: [true, 'guess'] };
  const test = (say, ts = 10) => Object.entries(say).map(([id, v]) => ({
    questionId: qOf.get(id), mode: 'check', answered: v !== 'skip', correct: SAY[v]?.[0] ?? false, knew: SAY[v]?.[1], guessed: v === 'guess', ts,
  }));
  const res = (say, more = []) => checkResults([...test(say), ...more], course);
  const all = (v, section = null) => Object.fromEntries(sat.filter((l) => !section || l.section === section).map((l) => [l.id, v]));
  const LIN = sat.filter((l) => l.skill === 'Linear equations in 1 variable').map((l) => l.id);
  const linBasics = course.filter((l) => l.kind === 'basics' && l.skill === 'Linear equations in 1 variable').map((l) => l.id);
  const stats = skillStats([]);
  const none = new Set();

  /* reading the results */
  const some = res({ [LIN[0]]: 'know', [LIN[1]]: 'shaky', [LIN[2]]: 'guess', [LIN[3]]: 'skip' });
  eq([some.verdicts.get(LIN[0]), some.verdicts.get(LIN[1]), some.verdicts.get(LIN[2]), some.verdicts.has(LIN[3])], ['know', 'shaky', 'dont', false], 'one verdict per type');
  eq([...some.passed], [LIN[0]], 'only what you know is passed, and one type of three does not cover the basics');
  ok(linBasics.length && linBasics.every((id) => res({ [LIN[0]]: 'know', [LIN[1]]: 'dont' }).passed.has(id)), 'knowing half a skill covers its basics');
  const slip = { questionId: qOf.get(LIN[0]), mode: 'mixed', answered: true, correct: false, ts: 20 };
  eq(res({ [LIN[0]]: 'know' }, [slip]).verdicts.get(LIN[0]), 'dont', 'missing it later means you do not know it after all');
  eq(res({ [LIN[0]]: 'know' }, [{ ...slip, ts: 5 }]).verdicts.get(LIN[0]), 'know', 'a miss from before the test does not');
  eq(checkResults([...test({ [LIN[0]]: 'dont' }, 10), ...test({ [LIN[0]]: 'know' }, 30)], course).verdicts.get(LIN[0]), 'know', 'the latest test wins');
  eq([checkResults([], course).ts, checkResults([], course).passed.size], [0, 0], 'no test, no results');

  /* what quizzes may ask */
  const known = (check, extra = {}) => knownLessons({ lessons: course, solved: none, stats, check, ...extra });
  ok(known(some).has(LIN[0]) && !known(some).has(LIN[1]) && !known(some).has(LIN[2]), 'quizzes may ask what you know, not what was shaky or missed');
  ok(!known(some).has(linBasics[0]), 'nor basics you have not shown');
  const familiar = new Map(stats).set('Linear equations in 1 variable', { ...stats.get('Linear equations in 1 variable'), level: 2 });
  ok(!known(some, { stats: familiar }).has(LIN[3]), 'doing well on the types you know does not bring in the rest');
  ok(!known(res({ [LIN[2]]: 'dont' }), { stats: familiar }).has(LIN[2]), 'nor does a level reached before, for a type you missed');
  eq(weakLessons(test({ [LIN[0]]: 'shaky', [LIN[1]]: 'know', [LIN[2]]: 'dont' }), new Set(LIN)), [LIN[2], LIN[0]], 'taught but missed or shaky gets extra practice, misses first');

  /* what gets taught */
  const next = (check, o = {}) => nextLesson({ lessons: course, solved: none, stats, check, ...o });
  eq(next(checkResults([], course)).id, nextLesson({ lessons: course, solved: none, stats }).id, 'no test: the course as before');
  const pick = sat.filter((l) => l.section === 'math').at(-1).id;
  eq(next(res({ ...all('know'), [pick]: 'dont' })).id, pick, 'the one type you do not know is next, even a late one');
  ok(next(res(all('know'))), 'knowing everything still leaves lessons to do');
  eq(next(res({ ...all('know'), [pick]: 'shaky' })).id, pick, 'shaky comes before known');
  eq(next(res({ ...all('know'), [LIN[1]]: 'shaky', [pick]: 'dont' })).id, pick, 'missed comes before shaky');
  eq(next(res({ ...all('shaky', 'rw'), ...all('know', 'math'), [pick]: 'dont' })).id, pick, 'across sections too');
  ok(next(res(all('shaky', 'math'))).section === 'rw', 'a section you have not checked is not left behind');
  {
    // Day by day, every miss is taught before anything shaky or known, and all of it in the end.
    const verdictOf = (i) => ['dont', 'shaky', 'know'][i % 3];
    const say = Object.fromEntries(sat.map((l, i) => [l.id, verdictOf(i)]));
    const check = res(say);
    const solved = new Set(); const order = []; let recentFocus = [];
    for (let day = 0; day < 400 && solved.size < course.length; day += 1) {
      const p = choosePlan({ day: '2026-12-30', stats, lessons: course, solved, recentFocus, check });
      const ls = planSlots(p).filter((s) => s.kind === 'lesson');
      ls.forEach((s) => { solved.add(s.id); if (!s.basics) order.push(say[s.id]); });
      recentFocus = [p.focus.skill, ...p.recentFocus];
    }
    eq(solved.size, course.length, 'every lesson is taught in the end');
    const n = order.filter((v) => v === 'dont').length;
    const early = order.slice(0, n).filter((v) => v === 'dont').length;
    ok(early >= 0.8 * n, `most of the first lessons are ones you missed (${early} of ${n})`);
    ok(order.slice(0, order.indexOf('know')).filter((v) => v !== 'know').length === order.filter((v) => v !== 'know').length, 'known lessons wait until the rest are done');
  }
  {
    const p = choosePlan({ day: '2026-12-30', stats, lessons: course, solved: none, check: res({ ...all('know'), [pick]: 'dont' }) });
    const quiz = planSlots(p).filter((s) => s.kind === 'skill' || s.kind === 'mixed');
    ok(p.fromTest && quiz.length === 2, 'the hour says why, and has practice as well as the lesson');
  }

  /* a mixed quiz keeps a place for a skill you know */
  const names = ALL_SKILLS.filter((s) => s.section === 'math').map((s) => s.skill);
  const base = mixedQuizSkills(stats, { section: 'math', allowed: new Set(names) });
  const other = names.find((n) => !base.includes(n));
  const kept = mixedQuizSkills(stats, { section: 'math', allowed: new Set(names), keep: new Set([other]) });
  ok(kept.includes(other) && kept.length === base.length, 'a skill you know gets one place of four');
  eq(mixedQuizSkills(stats, { section: 'math', allowed: new Set(names), keep: new Set([base[0]]) }), base, 'no change when one is in already');
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
