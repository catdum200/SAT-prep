/**
 * Spaced-repetition scheduler tests. Run with: node tests/srs.test.mjs
 * Only the pure FSRS functions are exercised; nothing touches IndexedDB.
 */
import {
  W, GRADE, retrievability, intervalForStability, initDifficulty, initStability,
  nextDifficulty, recallStability, forgetStability, intervalDays, schedule,
  previewIntervals, formatInterval, gradeFromOutcome,
} from '../js/srs.js';
import * as srs from '../js/srs.js';

let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('FAIL:', msg); } };
const near = (a, b, tol, msg) => ok(Math.abs(a - b) <= tol, `${msg} (got ${a}, want ${b} ± ${tol})`);
const eq = (a, b, msg) => ok(a === b, `${msg} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`);

const DAY = 86_400_000;
const NOW = new Date(2026, 10, 30, 15, 0, 0).getTime(); // 3 pm local, 30 Nov 2026

/* ---------- model formulas ---------- */
near(retrievability(10, 10), 0.9, 1e-9, 'R is 0.9 after S days');
near(retrievability(0, 5), 1, 1e-12, 'R is 1 immediately after review');
ok(retrievability(30, 10) < retrievability(10, 10), 'R decays with time');
near(intervalForStability(10), 10, 1e-9, 'interval equals S at 90% retention');
ok(intervalForStability(10, 0.8) > intervalForStability(10, 0.95), 'lower retention target gives longer interval');

eq(initStability(GRADE.again), W[0], 'S0 for Again');
eq(initStability(GRADE.good), W[2], 'S0 for Good');
near(initDifficulty(GRADE.good), W[4], 1e-12, 'D0 for Good is w4');
near(initDifficulty(GRADE.again), W[4] + 2 * W[5], 1e-12, 'D0 for Again');
ok(initDifficulty(GRADE.easy) < initDifficulty(GRADE.hard), 'Easy starts easier than Hard');

let d = 5;
for (let i = 0; i < 50; i++) d = nextDifficulty(d, GRADE.again);
ok(d <= 10 && d > 9, `difficulty clamps at 10 after repeated lapses (got ${d})`);
d = 5;
for (let i = 0; i < 50; i++) d = nextDifficulty(d, GRADE.easy);
ok(d >= 1 && d < 2, `difficulty clamps at 1 after repeated Easy (got ${d})`);

ok(recallStability(5, 10, 0.9, GRADE.good) > 10, 'successful recall grows stability');
ok(recallStability(5, 10, 0.9, GRADE.easy) > recallStability(5, 10, 0.9, GRADE.good), 'Easy grows S more than Good');
ok(recallStability(5, 10, 0.9, GRADE.hard) < recallStability(5, 10, 0.9, GRADE.good), 'Hard grows S less than Good');
ok(recallStability(5, 10, 0.7, GRADE.good) > recallStability(5, 10, 0.95, GRADE.good),
  'recalling a half-forgotten item grows S more (desirable difficulty)');
ok(forgetStability(5, 10, 0.9) < 10, 'a lapse shrinks stability');
ok(forgetStability(5, 0.3, 0.9) <= 0.3, 'post-lapse stability never exceeds the old one');

/* ---------- intervals and the test-date cap ---------- */
eq(intervalDays(0.2, { now: NOW }), 1, 'minimum interval is one day');
eq(intervalDays(3.7145, { now: NOW }), 4, 'Good on a new card is about 4 days');
eq(intervalDays(5000, { now: NOW }), 365, 'interval capped at a year');
eq(intervalDays(60, { now: NOW, testDate: NOW + 10 * DAY }), 5, 'test in 10 days caps intervals at 5');
eq(intervalDays(3, { now: NOW, testDate: NOW + 10 * DAY }), 3, 'short intervals are left alone by the cap');
eq(intervalDays(60, { now: NOW, testDate: NOW + 3 * DAY }), 1, 'test in 3 days caps at 1');
eq(intervalDays(60, { now: NOW, testDate: NOW - DAY }), 60, 'a past test date is ignored');

/* ---------- schedule() ---------- */
const fresh = { id: 'c:x', kind: 'card', ref: 'x', reps: 0, lapses: 0 };

const good = schedule(fresh, GRADE.good, { now: NOW });
eq(good.reps, 1, 'reps counts the first review');
eq(good.lapses, 0, 'first-time Again is not a lapse');
eq(good.ivl, 4, 'new card + Good -> 4 days');
eq(new Date(good.due).getHours(), 0, 'due at local midnight');
eq(Math.round((good.due - new Date(2026, 10, 30).getTime()) / DAY), 4, 'due four calendar days out');
eq(fresh.reps, 0, 'schedule() does not mutate its input');

const easy = schedule(fresh, GRADE.easy, { now: NOW });
eq(easy.ivl, 14, 'new card + Easy -> 14 days');
const hard = schedule(fresh, GRADE.hard, { now: NOW });
eq(hard.ivl, 1, 'new card + Hard -> 1 day');

const again = schedule(fresh, GRADE.again, { now: NOW, againDelayMs: 10 * 60_000 });
eq(again.due, NOW + 10 * 60_000, 'Again with a 10-minute delay');
const againQ = schedule(fresh, GRADE.again, { now: NOW });
eq(againQ.due, NOW + DAY, 'Again defaults to tomorrow');

// Review on time with Good: interval grows well past the first.
const second = schedule(good, GRADE.good, { now: good.due + 12 * 3_600_000 });
ok(second.ivl > good.ivl * 2, `second Good review grows the interval (got ${second.ivl})`);
eq(second.reps, 2, 'reps increments');

// Lapse on a mature card.
const lapsed = schedule(second, GRADE.again, { now: second.due });
eq(lapsed.lapses, 1, 'Again on a reviewed card is a lapse');
ok(lapsed.S < second.S, 'lapse lowers stability');
ok(lapsed.D > second.D, 'lapse raises difficulty');

// History is bounded.
let item = fresh;
let t = NOW;
for (let i = 0; i < 20; i++) { item = schedule(item, GRADE.good, { now: t }); t = item.due + 1; }
eq(item.history.length, 12, 'history keeps the last 12 reviews');
ok(item.ivl <= 365, 'twenty Goods stay within the one-year cap');

/* ---------- previews ---------- */
const pv = previewIntervals(good, { now: good.due });
eq(pv[1], null, 'Again preview is "now"');
ok(pv[2] <= pv[3] && pv[3] <= pv[4], `previews are ordered Hard <= Good <= Easy (${pv[2]}, ${pv[3]}, ${pv[4]})`);
const pvSameDay = previewIntervals(good, { now: good.last + 60_000 });
ok(pvSameDay[2] < pvSameDay[3] && pvSameDay[3] < pvSameDay[4], `same-day re-review still gives distinct intervals (${pvSameDay[2]}, ${pvSameDay[3]}, ${pvSameDay[4]})`);
const pvCapped = previewIntervals(good, { now: good.due, testDate: good.due + 6 * DAY });
ok(pvCapped[4] <= 3, 'previews respect the test-date cap');

eq(formatInterval(null), 'now', 'format now');
eq(formatInterval(1), '1 day', 'format 1 day');
eq(formatInterval(12), '12 days', 'format days');
eq(formatInterval(60), '2 months', 'format months');

/* ---------- auto-grading answered questions ---------- */
eq(gradeFromOutcome({ correct: false }), GRADE.again, 'wrong -> Again');
eq(gradeFromOutcome({ correct: true, timeMs: 40_000, section: 'rw' }), GRADE.good, 'right and quick -> Good');
eq(gradeFromOutcome({ correct: true, timeMs: 200_000, section: 'rw' }), GRADE.hard, 'right but slow -> Hard');
eq(gradeFromOutcome({ correct: true, timeMs: 130_000, section: 'math' }), GRADE.good, 'math has a longer par');
eq(gradeFromOutcome({ correct: true, timeMs: 10_000, flagged: true }), GRADE.hard, 'flagged -> Hard');

/* ---------- lesson re-checks ---------- */
if (!srs.newLessonItem) ok(false, 'lesson re-checks exist');
else {
  const { newLessonItem, dueLessons, needsRefresh, lessonsToEnroll, LESSON_CHECKS_PER_DAY, OLD_LESSONS_PER_DAY } = srs;
  const lesson = { id: 'L1', section: 'math', domain: 'Algebra', skill: 'Linear functions', difficulty: 'easy' };
  const midnight = (n) => new Date(2026, 10, 30 + n).getTime();

  const first = newLessonItem(lesson, { now: NOW });
  eq(first.id, 'l:L1', 'a lesson has its own kind of id');
  eq(first.due, midnight(1), 'the first check is the day after the lesson');
  eq(dueLessons([first], NOW).length, 0, 'not the same day');
  eq(dueLessons([first], midnight(1)).length, 1, 'but the next');
  const gaps = [];
  let it = first;
  for (let i = 0; i < 4; i++) { it = schedule(it, GRADE.good, { now: it.due }); gaps.push(it.ivl); }
  ok(gaps[0] >= 2 && gaps[0] <= 5, `the second check is a few days later (got ${gaps[0]})`);
  ok(gaps.every((g, i) => !i || g > gaps[i - 1]), `gaps keep growing (got ${gaps})`);

  const missed = schedule(first, GRADE.again, { now: midnight(1) + 1000, againDelayMs: DAY });
  eq([needsRefresh(first), needsRefresh(missed)].join(), 'false,true', 'a missed check marks the lesson for a refresh');
  eq(needsRefresh(schedule(missed, GRADE.good, { now: midnight(2) + 1000 })), false, 'a right answer clears it');
  eq(needsRefresh({ kind: 'card', lastGrade: GRADE.again }), false, 'flashcards are never marked');

  const many = Array.from({ length: 20 }, (_, i) => ({ ...newLessonItem({ ...lesson, id: `m${i}` }, { now: NOW - 9 * DAY }), due: NOW - (20 - i) * 1000 }));
  many[19].lastGrade = GRADE.again;
  const offered = dueLessons(many, NOW);
  eq(offered.length, LESSON_CHECKS_PER_DAY, 'a backlog is offered a day at a time');
  eq(offered[0].ref, 'm19', 'lessons that need a refresh come first');
  eq(offered[1].ref, 'm0', 'then the longest overdue');
  const oneDone = [{ ...many[0], ...schedule(many[0], GRADE.good, { now: NOW - 1000 }) }, ...many.slice(1)];
  eq(dueLessons(oneDone, NOW).length, LESSON_CHECKS_PER_DAY - 1, 'checks done today use up the daily limit');

  const learned = Array.from({ length: 10 }, (_, i) => ({ ...lesson, id: `o${i}` }));
  const added = lessonsToEnroll(learned, [{ id: 'l:o0' }], { now: NOW });
  eq(added.length, 9, 'lessons learned earlier are added once');
  eq(added.filter((i) => i.due === midnight(1)).length, OLD_LESSONS_PER_DAY, 'spread over the coming days');
  eq(Math.max(...added.map((i) => i.due)), midnight(Math.ceil(9 / OLD_LESSONS_PER_DAY)), 'with the last ones latest');
}

console.log(`srs: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
