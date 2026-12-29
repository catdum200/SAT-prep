/**
 * Daily hour tests. Run with: node tests/hour.test.mjs
 * Only the pure plan functions are exercised; nothing touches IndexedDB.
 */
import {
  MINUTES, SKILL_QUIZ_SIZE, MIXED_QUIZ_SIZE, REVIEW_ENOUGH, PACING_AFTER_HOURS, PACING_EVERY_DAYS,
  PACING_TAUGHT_SHARE, dayKey, addDays, difficultyForLevel, pickLesson, choosePlan, planSlots, stepIds,
  stepMinutes, stepStatus, minutesLeft, streak, weekStrip, daysSinceTimed, nextLesson, courseProgress,
  unitLessons, taughtSkills, anotherHour, recentFocusAfter, reviewSpent, nextCardSet, EXTRA_SET,
} from '../js/hour.js';
import { skillStats, rankSkills } from '../js/mastery.js';
import { ALL_SKILLS } from '../js/framework.js';
import { courseLessons } from '../js/views/learn.js';

let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('FAIL:', msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`);

const DAY = 86_400_000;
const NOW = new Date(2026, 10, 30, 15, 0, 0).getTime(); // Monday 30 Nov 2026, 3 pm local
const TODAY = new Date(2026, 10, 30).getTime();
const KEY = dayKey(NOW);
const sectionOf = (skill) => ALL_SKILLS.find((s) => s.skill === skill)?.section;
const isBasics = (l) => l.kind === 'basics';
const planMinutes = (p) => stepIds(p).reduce((n, id) => n + stepMinutes(p, id), 0);

/* ---------- the hour adds up ---------- */
eq(MINUTES.review + MINUTES.learn + MINUTES.skill + MINUTES.mixed, 60, 'a regular hour is 60 minutes');
ok(MINUTES.review + 2 * MINUTES.basics + MINUTES.learn <= 60, 'a unit day (two basics and an SAT lesson) fits in the hour');
ok(MINUTES.review + MINUTES.basics + MINUTES.learn + MINUTES.mixed <= 60, 'a unit day with practice fits in the hour');
ok(MINUTES.review + MINUTES.timed <= 60, 'a pacing day fits in the hour');
ok(SKILL_QUIZ_SIZE >= 5 && MIXED_QUIZ_SIZE >= 10, 'the quizzes are at least the usual size');

/* ---------- day keys ---------- */
eq(KEY, '2026-11-30', 'day key is local and zero-padded');
eq(addDays(KEY, 1), '2026-12-01', 'adding a day crosses the month');
eq(addDays('2026-03-01', -1), '2026-02-28', 'going back crosses the month');
eq(addDays('2027-01-01', -1), '2026-12-31', 'going back crosses the year');

/* ---------- lessons ---------- */
eq(difficultyForLevel(0), 'easy', 'not started -> easy lesson');
eq(difficultyForLevel(2), 'medium', 'familiar -> medium lesson');
eq(difficultyForLevel(4), 'hard', 'mastered -> hard lesson');
const lessons = [
  { id: 'e1', difficulty: 'easy' }, { id: 'm1', difficulty: 'medium' },
  { id: 'e2', difficulty: 'easy' }, { id: 'h1', difficulty: 'hard' },
];
eq(pickLesson(lessons, 0).id, 'e1', 'first easy lesson for a new skill');
eq(pickLesson(lessons, 0, new Set(['e1'])).id, 'e2', 'skips a solved lesson');
eq(pickLesson(lessons, 0, new Set(['e1', 'e2'])).id, 'm1', 'moves up once the easy ones are solved');
eq(pickLesson(lessons, 3).id, 'h1', 'proficient gets the hard lesson');
eq(pickLesson(lessons, 3, new Set(['e1', 'm1', 'e2', 'h1'])).id, 'h1', 'all solved: repeats the closest one');
eq(pickLesson([], 2), null, 'no lessons -> null');

/* ---------- units and taught skills ---------- */
const A = 'Words in Context', B = 'Inferences';
const unitMini = [
  { id: 'ba', kind: 'basics', section: 'rw', skill: A, title: 'A basics' },
  { id: 'a1', section: 'rw', skill: A, difficulty: 'easy', title: 'A1' },
  { id: 'a2', section: 'rw', skill: A, difficulty: 'easy', title: 'A2' },
  { id: 'bb1', kind: 'basics', section: 'rw', skill: B, title: 'B basics 1' },
  { id: 'bb2', kind: 'basics', section: 'rw', skill: B, title: 'B basics 2' },
  { id: 'b1', section: 'rw', skill: B, difficulty: 'easy', title: 'B1' },
];
const empty = skillStats([]);
eq(unitLessons(unitMini, A).map((l) => l.id), ['ba', 'a1'], 'a unit is the skill’s basics and its first SAT lesson');
eq(unitLessons(unitMini, B).map((l) => l.id), ['bb1', 'bb2', 'b1'], 'two basics lessons and the SAT lesson');
eq(nextLesson({ lessons: unitMini, stats: empty }).id, 'ba', 'a new skill starts with its basics');
eq(nextLesson({ lessons: unitMini, solved: new Set(['ba']), stats: empty }).id, 'a1', 'a started unit is finished first');
eq(nextLesson({ lessons: unitMini, solved: new Set(['ba']), stats: empty, recentFocus: [A] }).id, 'a1', 'even when its skill was taught yesterday');
eq(nextLesson({ lessons: unitMini, solved: new Set(['ba', 'a1']), stats: empty }).id, 'bb1', 'every skill gets its first unit before any gets a second lesson');
eq(nextLesson({ lessons: unitMini, solved: new Set(['a1']), stats: empty }).id, 'ba', 'an SAT lesson learned before the basics existed brings its basics back');

eq([...taughtSkills({ lessons: unitMini, solved: new Set(['ba']) })], [], 'basics alone do not count as taught');
eq([...taughtSkills({ lessons: unitMini, solved: new Set(['ba', 'a1']) })], [A], 'an SAT lesson learned counts as taught');
const mkAttempts = (skill, n, correct, difficulty = 'hard') => Array.from({ length: n }, (_, i) => ({
  skill, section: sectionOf(skill), correct, difficulty, ts: NOW - (n - i) * 1000,
}));
const familiarB = skillStats(mkAttempts(B, 5, true, 'medium'));
eq(familiarB.get(B).level, 2, '(five medium right is Familiar)');
eq([...taughtSkills({ lessons: unitMini, stats: familiarB })], [B], 'Familiar or better from practice counts as taught');

// Ready gating: a harder lesson waits until the skill's level calls for it.
{
  const mini = [
    { id: 'a1', section: 'rw', skill: A, difficulty: 'easy' },
    { id: 'a2', section: 'rw', skill: A, difficulty: 'hard' },
    { id: 'b1', section: 'rw', skill: B, difficulty: 'easy' },
  ];
  eq(nextLesson({ lessons: mini, solved: new Set(['a1']), stats: empty }).id, 'b1', 'an easy first lesson beats a hard one the skill is not ready for');
  eq(nextLesson({ lessons: mini, solved: new Set(['a1', 'b1']), stats: empty }).id, 'a2', 'the hard one still comes once nothing else is left');
  eq(nextLesson({ lessons: mini, solved: new Set(['a1']), stats: empty, recentFocus: [B] }).id, 'a2', 'a skill taught yesterday waits if another is open');
  eq(nextLesson({ lessons: mini, solved: new Set(['a1', 'b1']), stats: empty, recentFocus: [A] }).id, 'a2', 'but not when it is the only one left');
  eq(nextLesson({ lessons: mini, solved: new Set(['a1', 'a2', 'b1']), stats: empty }), null, 'all learned -> null');
}

/* ---------- choosing a plan ---------- */
{
  const p = choosePlan({ day: KEY, stats: empty, lessons: unitMini });
  eq(p.day, KEY, 'plan is stamped with the day');
  eq(p.focus, { skill: A, section: 'rw' }, 'the focus is the skill of the course’s next lesson');
  eq(p.slots.map((s) => [s.step, s.kind, s.id || s.skill]), [['learn', 'lesson', 'ba'], ['learn2', 'lesson', 'a1'], ['mixed', 'skill', A]],
    'a unit day: the basics, the SAT lesson, then practice on the skill just taught');
  eq(p.slots.map((s) => s.minutes), [MINUTES.basics, MINUTES.learn, MINUTES.mixed], 'each slot carries its minutes');
  eq(p.slots[2].size, MIXED_QUIZ_SIZE, 'the last slot’s quiz is the long one');
  eq(p.learn, p.slots[0], 'plan.learn is the first slot');
  eq([p.pacing, p.learnedAt, p.learned], [null, null, {}], 'nothing learned or timed yet');

  const two = choosePlan({ day: KEY, stats: empty, lessons: unitMini, solved: new Set(['ba', 'a1']) });
  eq(two.slots.map((s) => s.id || s.skill), ['bb1', 'bb2', 'b1'], 'a three-lesson unit fills the day');
  eq(planMinutes(two), MINUTES.review + 2 * MINUTES.basics + MINUTES.learn, 'and takes 50 minutes');

  const regular = choosePlan({ day: KEY, stats: empty, lessons: unitMini, solved: new Set(['ba', 'a1', 'bb1', 'bb2', 'b1']) });
  eq(regular.slots.map((s) => [s.step, s.kind]), [['learn', 'lesson'], ['skill', 'skill'], ['mixed', 'mixed']], 'a regular day: lesson, skill quiz, mixed quiz');
  eq([regular.slots[1].skill, regular.slots[1].size], [A, SKILL_QUIZ_SIZE], 'the skill quiz is on the lesson’s skill');
  eq(regular.slots[2].section, 'rw', 'with nothing taught in Math, the mixed quiz stays in this section');
  eq([...regular.slots[2].skills].sort(), [A, B].sort(), 'and covers only taught skills');
  eq(planMinutes(regular), 60, 'a regular day is 60 minutes');
}

// With every lesson learned, the hour turns to the weakest skills.
const lessonsFor = (skill) => (skill.startsWith('Linear') || skill.includes('Nonlinear') || skill.includes('Equivalent')
  ? [{ id: `L-${skill}`, title: skill, difficulty: 'easy' }] : []);
const plan = choosePlan({ day: KEY, stats: empty, lessonsFor });
eq(plan.focus.skill, rankSkills(empty)[0].skill, 'course done: focus is the top-ranked skill');
const p2 = choosePlan({ day: addDays(KEY, 1), stats: empty, lessonsFor, recentFocus: [plan.focus.skill] });
ok(p2.focus.skill !== plan.focus.skill, 'yesterday’s focus skill is skipped');
const p3 = choosePlan({ day: addDays(KEY, 2), stats: empty, lessonsFor, recentFocus: [p2.focus.skill, plan.focus.skill] });
ok(![plan.focus.skill, p2.focus.skill].includes(p3.focus.skill), 'the last two focus skills are skipped');
eq(p3.recentFocus, [p2.focus.skill, plan.focus.skill], 'plan remembers recent focus skills');
eq(choosePlan({ day: KEY, stats: empty, lessonsFor, recentFocus: ['a', 'b', 'c'] }).recentFocus.length, 2, 'only two recent focus skills are kept');

const mathOnly = new Map([...empty].filter(([, s]) => s.section === 'math'));
const mPlan = choosePlan({ day: KEY, stats: mathOnly, lessonsFor: () => [{ id: 'x', title: 'X', difficulty: 'medium' }] });
eq(mPlan.slots[0], { step: 'learn', kind: 'lesson', id: 'x', title: 'X', difficulty: 'medium', basics: false, minutes: MINUTES.learn }, 'a refresher lesson on the focus skill');
eq(mPlan.slots[1].kind, 'skill', 'then a quiz on it');
const rwOnly = new Map([...empty].filter(([, s]) => s.section === 'rw'));
const rPlan = choosePlan({ day: KEY, stats: rwOnly, lessonsFor });
eq(rPlan.slots[0].kind, 'method', 'a skill without lessons falls back to the method page');
eq(rPlan.slots[0].id, ALL_SKILLS.find((s) => s.skill === rPlan.focus.skill).slug, 'method page is the skill slug');

/* ---------- old saved plans ---------- */
{
  const old = {
    day: KEY, focus: { skill: 'Boundaries', section: 'rw' },
    learn: { kind: 'lesson', id: 'rw-bnd-join', title: 'Join', difficulty: 'easy' },
    mix: { section: 'math', skills: ['Linear functions', 'Percentages'] },
    pacing: null, learnedAt: null, recentFocus: [],
  };
  eq(planSlots(old).map((s) => [s.step, s.kind]), [['learn', 'lesson'], ['skill', 'skill'], ['mixed', 'mixed']], 'a plan saved before slots reads as learn, skill, mixed');
  eq(stepIds(old), ['review', 'learn', 'skill', 'mixed'], 'with the same four steps');
  eq(minutesLeft(old, {}), 60, 'and the same 60 minutes');
  eq(stepStatus({ ...old, learnedAt: TODAY + 10 }, { today: TODAY }).learn, true, 'its learnedAt still ticks Learn');
  eq(stepStatus(old, { today: TODAY, sessions: [{ mode: 'mixed', finishedAt: TODAY + 1, stages: [{ section: 'math', questionIds: ['a'] }] }] }).mixed, true, 'its mixed quiz still counts');
}

/* ---------- the course ---------- */
const course = courseLessons();
const rwCount = course.filter((l) => l.section === 'rw').length;
ok(rwCount >= 30 && course.length - rwCount >= 30, `both sections have lessons (${rwCount} R&W, ${course.length - rwCount} Math)`);
ok(course.every((l) => l.section && l.skill && l.title), 'every lesson has a section, skill and title');
ok(course.every((l) => isBasics(l) || l.difficulty), 'every SAT lesson has a difficulty');
eq(new Set(course.map((l) => l.id)).size, course.length, 'lesson ids are unique across both sections');
ok(ALL_SKILLS.every((s) => course.some((l) => l.skill === s.skill && isBasics(l))), 'every skill starts with basics');
ok(ALL_SKILLS.every((s) => {
  const own = course.filter((l) => l.skill === s.skill);
  const firstSat = own.findIndex((l) => !isBasics(l));
  return firstSat < 0 || own.slice(firstSat).every((l) => !isBasics(l));
}), 'in each skill the basics come before the SAT lessons');

const first = nextLesson({ lessons: course, stats: empty });
ok(isBasics(first), 'day one starts with a basics lesson');
eq(course.find((l) => l.skill === first.skill).id, first.id, 'the first lesson of its skill');

// The plan follows the course.
{
  const p = choosePlan({ day: KEY, stats: empty, lessons: course });
  eq(p.slots[0].id, first.id, 'the first slot is the course’s next lesson');
  eq(p.focus.skill, first.skill, 'its skill is the focus');
  ok(p.slots.filter((s) => s.kind === 'lesson').map((s) => s.id).join() === unitLessons(course, first.skill).map((l) => l.id).slice(0, 3).join(),
    'day one teaches the first skill’s whole unit');
  const allDone = choosePlan({ day: KEY, stats: empty, lessons: course, solved: new Set(course.map((l) => l.id)) });
  eq(allDone.slots.map((s) => s.kind), ['lesson', 'skill', 'mixed'], 'course done: refresher lesson, skill quiz, mixed quiz');
  ok(!allDone.slots[0].basics, 'the refresher is an SAT lesson');
  eq(allDone.slots[2].section, allDone.focus.section === 'math' ? 'rw' : 'math', 'the mixed quiz is in the other section');
  eq(allDone.slots[2].skills.length, 4, 'across four skills');
}

// A beginner day after day, nothing practised beyond what the hour gives
// (levels stay at 0, so only lessons make a skill taught). Every lesson gets
// taught; nothing is quizzed before it is taught; a unit is never left half
// done overnight; every day fits the hour; pacing days come once a section
// is mostly taught.
let oneHourDays = 0;
{
  const solved = new Set();
  let recent = [];
  let prevSkill = null;
  let lastTimed = null;
  const bad = { repeat: 0, untaughtQuiz: 0, basicsAfter: 0, halfUnit: 0, sameSkill: 0, secondsTooSoon: 0, minutes: 0, pacingEarly: 0 };
  let lessonDaysUsed = 0;
  let pacingDays = 0;
  let worstGap = 0;
  const startDays = courseProgress({ lessons: course }).lessonDays;
  let day = 0;
  for (; day < 400 && solved.size < course.length; day += 1) {
    const p = choosePlan({
      day: addDays(KEY, day), stats: empty, lessons: course, solved, recentFocus: recent,
      hoursDone: day, daysSinceTimed: lastTimed === null ? null : day - lastTimed,
    });
    const mins = planMinutes(p);
    if (mins > 60 || mins < 45) bad.minutes += 1;
    if (p.pacing) {
      const taught = taughtSkills({ lessons: course, solved });
      const skills = ALL_SKILLS.filter((s) => s.section === p.pacing.section);
      if (skills.filter((s) => taught.has(s.skill)).length < PACING_TAUGHT_SHARE * skills.length) bad.pacingEarly += 1;
      pacingDays += 1;
      lastTimed = day;
      recent = recentFocusAfter(p, solved);
      continue;
    }
    lessonDaysUsed += 1;
    const todays = p.slots.filter((s) => s.kind === 'lesson');
    for (const s of todays) {
      if (solved.has(s.id)) bad.repeat += 1;
      const l = course.find((x) => x.id === s.id);
      if (!isBasics(l)) {
        const basics = course.filter((x) => x.skill === l.skill && isBasics(x));
        if (!basics.every((b) => solved.has(b.id) || todays.some((t) => t.id === b.id))) bad.basicsAfter += 1;
        // A skill's second SAT lesson only once every skill in its section has its first.
        const satIn = (skill) => course.filter((x) => x.skill === skill && !isBasics(x) && solved.has(x.id)).length;
        if (satIn(l.skill) === 1) {
          const skills = new Set(course.filter((x) => x.section === l.section).map((x) => x.skill));
          if ([...skills].some((sk) => satIn(sk) === 0)) bad.secondsTooSoon += 1;
        }
      }
      solved.add(s.id);
    }
    const taught = taughtSkills({ lessons: course, solved });
    for (const s of p.slots) {
      if (s.kind === 'skill' && !taught.has(s.skill)) bad.untaughtQuiz += 1;
      if (s.kind === 'mixed' && !s.skills.every((k) => taught.has(k))) bad.untaughtQuiz += 1;
    }
    for (const skill of new Set(course.map((l) => l.skill))) {
      const unit = unitLessons(course, skill);
      const n = unit.filter((l) => solved.has(l.id)).length;
      if (n && n < unit.length) bad.halfUnit += 1;
    }
    if (p.focus.skill === prevSkill) bad.sameSkill += 1;
    prevSkill = p.focus.skill;
    recent = recentFocusAfter(p, solved);
    const share = (sec) => course.filter((l) => l.section === sec && solved.has(l.id)).length / course.filter((l) => l.section === sec).length;
    worstGap = Math.max(worstGap, Math.abs(share('rw') - share('math')));
  }
  eq(solved.size, course.length, `every lesson gets taught (${day} days)`);
  eq(bad.repeat, 0, 'no lesson is taught twice');
  eq(bad.basicsAfter, 0, 'a skill’s basics always come before its SAT lessons');
  eq(bad.untaughtQuiz, 0, 'nothing is quizzed before it is taught');
  eq(bad.halfUnit, 0, 'a unit is never left half done overnight');
  eq(bad.sameSkill, 0, 'never the same skill two days running');
  eq(bad.secondsTooSoon, 0, 'every skill gets its first unit before any gets a second SAT lesson');
  eq(bad.minutes, 0, 'every day is 45 to 60 minutes');
  eq(bad.pacingEarly, 0, 'a timed module only tests a section that is mostly taught');
  ok(lessonDaysUsed <= startDays, `lesson days used (${lessonDaysUsed}) are no more than the course’s lesson days (${startDays})`);
  ok(pacingDays > 0 && pacingDays <= Math.ceil(day / PACING_EVERY_DAYS), `about one pacing day a week once taught (${pacingDays} in ${day} days)`);
  ok(worstGap < 0.15, `the sections stay within 15% of each other (worst ${worstGap.toFixed(3)})`);
  oneHourDays = day;
}

// The same beginner doing two hours every day: the second hour carries on
// through the course under the same rules, and the course takes far fewer days.
{
  const solved = new Set();
  let recent = [];
  let lastTimed = null;
  const bad = { repeat: 0, untaughtQuiz: 0, basicsAfter: 0, halfUnit: 0, sameSkill: 0, minutes: 0, extraPacing: 0, number: 0 };
  let day = 0;
  for (; day < 400 && solved.size < course.length; day += 1) {
    let p = choosePlan({
      day: addDays(KEY, day), stats: empty, lessons: course, solved, recentFocus: recent,
      hoursDone: day, daysSinceTimed: lastTimed === null ? null : day - lastTimed,
    });
    for (let h = 1; h <= 2; h += 1) {
      if (h === 2) {
        const first = p;
        p = anotherHour(first, { lessons: course, solved, stats: empty, now: TODAY + h });
        if (p.pacing) bad.extraPacing += 1;
        if (p.number !== 2 || p.day !== first.day) bad.number += 1;
        if (!first.pacing && solved.size < course.length && p.focus.skill === first.focus.skill) bad.sameSkill += 1;
      }
      const mins = planMinutes(p);
      if (mins > 60 || mins < 45) bad.minutes += 1;
      if (p.pacing) {
        lastTimed = day;
        continue;
      }
      const todays = p.slots.filter((s) => s.kind === 'lesson');
      for (const s of todays) {
        if (solved.has(s.id)) bad.repeat += 1;
        const l = course.find((x) => x.id === s.id);
        if (!isBasics(l) && !course.filter((x) => x.skill === l.skill && isBasics(x))
          .every((b) => solved.has(b.id) || todays.some((t) => t.id === b.id))) bad.basicsAfter += 1;
      }
      for (const s of todays) solved.add(s.id);
      p = { ...p, learned: Object.fromEntries(todays.map((s) => [s.id, TODAY + h])) };
      const taught = taughtSkills({ lessons: course, solved });
      for (const s of p.slots) {
        if (s.kind === 'skill' && !taught.has(s.skill)) bad.untaughtQuiz += 1;
        if (s.kind === 'mixed' && !s.skills.every((k) => taught.has(k))) bad.untaughtQuiz += 1;
      }
    }
    for (const skill of new Set(course.map((l) => l.skill))) {
      const unit = unitLessons(course, skill);
      const n = unit.filter((l) => solved.has(l.id)).length;
      if (n && n < unit.length) bad.halfUnit += 1;
    }
    recent = recentFocusAfter(p, solved);
  }
  eq(solved.size, course.length, `two hours a day: every lesson gets taught (${day} days)`);
  eq([bad.repeat, bad.basicsAfter, bad.untaughtQuiz], [0, 0, 0], 'two hours a day: no repeats, basics first, nothing quizzed before it is taught');
  eq(bad.halfUnit, 0, 'two hours a day: a unit is never left half done overnight');
  eq(bad.sameSkill, 0, 'the second hour is on a different skill from the first');
  eq(bad.minutes, 0, 'every extra hour is 45 to 60 minutes too');
  eq([bad.extraPacing, bad.number], [0, 0], 'the second hour is never a pacing day, and is hour 2 of the same day');
  ok(day <= Math.ceil(oneHourDays * 0.6), `two hours a day finishes the course in ${day} days, against ${oneHourDays} at one`);
}

/* ---------- course progress ---------- */
{
  const ten = Array.from({ length: 10 }, (_, i) => ({ id: `c${i}`, skill: `s${i}`, section: i < 4 ? 'rw' : 'math' }));
  const solved3 = new Set(['c0', 'c4', 'c5']);
  const p = courseProgress({ lessons: ten, solved: solved3, now: NOW });
  eq([p.total, p.learned, p.left, p.lessonDays], [10, 3, 7, 7], 'counts learned, left and days of lessons');
  eq([p.rw, p.math], [{ total: 4, learned: 1 }, { total: 6, learned: 2 }], 'counts each section');
  eq(p.finishDay, addDays(KEY, 7), 'seven lesson days take eight days with a pacing day among them');
  eq(courseProgress({ lessons: ten, solved: new Set(['c0', 'c1', 'c2', 'c3']), now: NOW }).finishDay, addDays(KEY, 5), 'six lesson days fit in six days');
  eq([p.perDay, p.mastered], [null, null], 'no test date, no pace; no stats, no mastered count');

  eq(courseProgress({ lessons: unitMini }).lessonDays, 3, 'a unit is one day: two units and one more lesson take three');
  eq(courseProgress({ lessons: unitMini, solved: new Set(['bb1']) }).lessonDays, 3, 'a started unit still takes a day');
  const strong = skillStats(mkAttempts(A, 12, true));
  eq([courseProgress({ lessons: unitMini, stats: strong }).mastered, courseProgress({ lessons: unitMini, stats: strong }).skills], [1, 30], 'counts Mastered skills');

  const relaxed = courseProgress({ lessons: ten, solved: solved3, now: NOW, testDate: TODAY + 30 * DAY });
  eq(relaxed.daysToTest, 30, 'days to the test');
  ok(relaxed.perDay > 0 && relaxed.perDay < 1, 'plenty of time: under one lesson day a day');
  const many = Array.from({ length: 40 }, (_, i) => ({ id: `d${i}`, skill: `t${i}`, section: 'math' }));
  ok(courseProgress({ lessons: many, now: NOW, testDate: TODAY + 10 * DAY }).perDay > 1, 'a close test needs more than one a day');
  ok(courseProgress({ lessons: many, now: NOW, testDate: TODAY + 3 * DAY }).perDay > 1, 'inside the last week, every day counts');
  eq(courseProgress({ lessons: many, now: NOW, testDate: TODAY - DAY }).perDay, null, 'a past test date gives no pace');
  const done = courseProgress({ lessons: ten, solved: new Set(ten.map((l) => l.id)), now: NOW, testDate: TODAY + 30 * DAY });
  eq([done.left, done.lessonDays, done.finishDay, done.perDay], [0, 0, null, null], 'all learned: nothing left');
}

/* ---------- pacing days ---------- */
const strongRw = skillStats(ALL_SKILLS.filter((s) => s.section === 'rw').flatMap((s) => mkAttempts(s.skill, 12, true)));
eq(choosePlan({ day: KEY, stats: empty, hoursDone: 9 }).pacing, null, 'no pacing before a section is taught');
eq(choosePlan({ day: KEY, stats: strongRw, hoursDone: PACING_AFTER_HOURS - 1 }).pacing, null, 'no pacing before enough hours');
eq(choosePlan({ day: KEY, stats: strongRw, hoursDone: PACING_AFTER_HOURS }).pacing, { section: 'rw' }, 'pacing in the taught section once enough hours and never timed');
ok(choosePlan({ day: KEY, stats: strongRw, hoursDone: 9, daysSinceTimed: PACING_EVERY_DAYS }).pacing, 'pacing a week after timed practice');
eq(choosePlan({ day: KEY, stats: strongRw, hoursDone: 9, daysSinceTimed: PACING_EVERY_DAYS - 1 }).pacing, null, 'no pacing within a week of timed practice');
{
  const rwSat = course.filter((l) => l.section === 'rw' && !isBasics(l)).map((l) => l.id);
  eq(choosePlan({ day: KEY, stats: empty, lessons: course, solved: new Set(rwSat), hoursDone: 5 }).pacing, { section: 'rw' }, 'learned lessons make a section ready too');
  const familiarMath = skillStats([
    ...ALL_SKILLS.filter((s) => s.section === 'rw').flatMap((s) => mkAttempts(s.skill, 12, true)),
    ...ALL_SKILLS.filter((s) => s.section === 'math').flatMap((s) => mkAttempts(s.skill, 5, true, 'medium')),
  ]);
  eq(choosePlan({ day: KEY, stats: familiarMath, hoursDone: 5 }).pacing, { section: 'math' }, 'with both taught, the weaker section gets the timed module');
}

/* ---------- steps and status ---------- */
const slotted = {
  day: KEY, focus: { skill: B, section: 'rw' }, pacing: null, learned: {}, learnedAt: null,
  slots: [
    { step: 'learn', kind: 'lesson', id: 'bb1', basics: true, minutes: MINUTES.basics },
    { step: 'learn2', kind: 'lesson', id: 'b1', basics: false, minutes: MINUTES.learn },
    { step: 'mixed', kind: 'mixed', section: 'math', skills: ['Linear functions', 'Percentages'], size: MIXED_QUIZ_SIZE, minutes: MINUTES.mixed },
  ],
};
eq(stepIds(slotted), ['review', 'learn', 'learn2', 'mixed'], 'steps follow the slots');
eq(stepIds({ ...slotted, pacing: { section: 'rw' } }), ['review', 'timed'], 'a pacing day has two');
eq([stepMinutes(slotted, 'learn'), stepMinutes(slotted, 'learn2'), stepMinutes(slotted, 'review')], [MINUTES.basics, MINUTES.learn, MINUTES.review], 'minutes per step');

const none = stepStatus(slotted, { today: TODAY, review: { due: 5, newLeft: 15 } });
eq([none.review, none.learn, none.learn2, none.mixed, none.timed], [false, false, false, false, false], 'nothing done yet');
eq(minutesLeft(slotted, none), 60, 'all 60 minutes ahead');
const halfway = stepStatus({ ...slotted, learned: { b1: TODAY + 10 } }, { today: TODAY });
eq([halfway.learn, halfway.learn2], [false, true], 'each lesson ticks its own step');
eq(stepStatus({ ...slotted, learned: { bb1: TODAY - 10 } }, { today: TODAY }).learn, false, 'learning yesterday does not count');
eq(minutesLeft(slotted, { review: true, learn: true, learn2: true, mixed: false }), MINUTES.mixed, 'minutes left counts only open steps');
eq(minutesLeft({ ...slotted, pacing: { section: 'rw' } }, { review: true, timed: false }), MINUTES.timed, 'pacing day minutes');

eq(stepStatus(slotted, { today: TODAY, review: { due: 0, newLeft: 0 } }).review, true, 'review is done when nothing is due');
const cards = Array.from({ length: REVIEW_ENOUGH }, (_, i) => ({ kind: 'card', last: TODAY + 1000 + i }));
eq(stepStatus(slotted, { today: TODAY, srsItems: cards, review: { due: 80, newLeft: 0 } }).review, true, `review is done after ${REVIEW_ENOUGH} items even with a backlog`);
const words = (n) => Array.from({ length: n }, (_, i) => ({ kind: 'card', deck: 'Words in context', last: TODAY + 1000 + i }));
const reviewDone = (srsItems) => stepStatus(slotted, { today: TODAY, srsItems, review: { due: 80, newLeft: 0 } }).review;
eq([reviewDone(words(Math.ceil(REVIEW_ENOUGH / 2))), reviewDone(words(Math.ceil(REVIEW_ENOUGH / 2) - 1))], [true, false], 'a vocabulary word (four questions) counts as two items');
const oldCards = cards.map((c) => ({ ...c, last: TODAY - 1000 }));
eq(stepStatus(slotted, { today: TODAY, srsItems: oldCards, review: { due: 80, newLeft: 0 } }).review, false, 'yesterday’s reviews do not count');
const reSolve = [{ mode: 'review', finishedAt: TODAY + 5000, responses: Object.fromEntries(Array.from({ length: REVIEW_ENOUGH }, (_, i) => [`q${i}`, {}])) }];
eq(stepStatus(slotted, { today: TODAY, sessions: reSolve, review: { due: 80, newLeft: 0 } }).review, true, 're-solved questions count toward review');

const checks = (n, t) => Array.from({ length: n }, () => ({ kind: 'lesson', last: TODAY + 1, history: t ? [{ t, g: 3 }] : [] }));
eq([reviewDone(checks(REVIEW_ENOUGH, TODAY + 1000)), reviewDone(checks(REVIEW_ENOUGH - 1, TODAY + 1000))], [true, false], 'a lesson check counts as one review item');
eq(reviewDone(checks(REVIEW_ENOUGH, null)), false, 'learning a lesson today is not reviewing it');

// Review stops at its 10 minutes, so everything that takes time has to count.
const runs = (deck, ...at) => ({ kind: 'card', deck, last: at.at(-1), history: at.map((t) => ({ t, g: 1 })) });
const spent = (srsItems, sessions = []) => reviewSpent({ today: TODAY, srsItems, sessions });
eq(spent([runs('Words in context', TODAY + 1, TODAY + 2, TODAY + 3)]), 6, 'every repeat of a missed word counts');
eq(spent([runs('Words in context', TODAY - DAY, TODAY + 2)]), 2, 'runs from earlier days do not');
eq(spent([runs('Test-day strategy', TODAY + 1)]), 1, 'any other card counts as one');
eq(spent([], [{ mode: 'review', finishedAt: TODAY + 5, responses: { a: {}, b: {} } }]), 4, 're-solving a question counts as two');
const pile = (deck, n) => Array.from({ length: n }, (_, i) => ({ id: `${deck}${i}`, deck }));
const wordPile = pile('Words in context', 40);
eq(nextCardSet(wordPile, 0).cards.length, 10, 'a full set is ten words, which leaves time for repeats');
eq(nextCardSet(wordPile, 0).budget, REVIEW_ENOUGH, 'and may use the whole ten minutes');
eq(nextCardSet(wordPile, 15).cards.map((c) => c.id), wordPile.slice(0, 4).map((c) => c.id), 'work done earlier today shrinks it, first cards first');
eq([nextCardSet(wordPile, REVIEW_ENOUGH + 9).budget, nextCardSet(wordPile, REVIEW_ENOUGH + 9).cards.length], [EXTRA_SET, 4], 'after the ten minutes, a short extra set');
eq(nextCardSet(wordPile, REVIEW_ENOUGH - 1).cards.length, 1, 'never an empty set');
eq(nextCardSet(pile('Test-day strategy', 5), 0).cards.length, 5, 'a short pile is taken whole');

const mixedSession = (section) => ({ mode: 'mixed', finishedAt: TODAY + 1, stages: [{ section, questionIds: ['a'] }] });
eq(stepStatus(slotted, { today: TODAY, sessions: [mixedSession('math')] }).mixed, true, 'mixed quiz in the planned section counts');
eq(stepStatus(slotted, { today: TODAY, sessions: [mixedSession('rw')] }).mixed, false, 'mixed quiz in the other section does not');
eq(stepStatus(slotted, { today: TODAY, sessions: [{ mode: 'module', finishedAt: TODAY + 1 }] }).timed, true, 'a timed module counts for pacing day');

const quizPlan = { ...slotted, slots: [slotted.slots[1], { step: 'skill', kind: 'skill', skill: B, section: 'rw', size: SKILL_QUIZ_SIZE, minutes: MINUTES.skill }] };
const skillSession = (skill, finishedAt) => ({ mode: 'skill', finishedAt, config: { skills: [skill] }, stages: [] });
eq(stepStatus(quizPlan, { today: TODAY, sessions: [skillSession(B, TODAY + 1)] }).skill, true, 'a skill quiz on the slot’s skill counts');
eq(stepStatus(quizPlan, { today: TODAY, sessions: [skillSession('Something else', TODAY + 1)] }).skill, false, 'a quiz on another skill does not');
eq(stepStatus(quizPlan, { today: TODAY, sessions: [skillSession(B, TODAY - 1)] }).skill, false, 'yesterday’s quiz does not');

/* ---------- another hour the same day ---------- */
{
  const STARTED = TODAY + 5000;
  const later = { ...quizPlan, startedAt: STARTED };
  eq(stepStatus(later, { today: TODAY, sessions: [skillSession(B, TODAY + 1)] }).skill, false, 'another hour: a quiz from the earlier hour does not count');
  eq(stepStatus(later, { today: TODAY, sessions: [skillSession(B, STARTED + 1)] }).skill, true, 'its own quiz does');
  eq(stepStatus({ ...slotted, startedAt: STARTED }, { today: TODAY, sessions: [mixedSession('math')] }).mixed, false, 'nor does an earlier mixed quiz');
  eq(stepStatus({ ...slotted, startedAt: STARTED }, { today: TODAY, srsItems: cards, review: { due: 80, newLeft: 0 } }).review, true, 'review done earlier in the day still counts');

  const hour1 = choosePlan({ day: KEY, stats: empty, lessons: course });
  const ids1 = hour1.slots.filter((s) => s.kind === 'lesson').map((s) => s.id);
  const worked1 = { ...hour1, learned: Object.fromEntries(ids1.map((id) => [id, NOW - 1000])) };
  const solved1 = new Set(ids1);
  const hour2 = anotherHour(worked1, { lessons: course, solved: solved1, stats: empty, now: NOW });
  eq([hour2.number, hour2.startedAt, hour2.day], [2, NOW, KEY], 'another hour is numbered, timed and on the same day');
  eq(hour2.slots[0].id, nextLesson({ lessons: course, solved: solved1, stats: empty, recentFocus: [hour1.focus.skill] }).id,
    'it opens with the course’s next lesson');
  ok(!hour2.slots.some((s) => ids1.includes(s.id)), 'and repeats nothing from the first hour');
  eq(hour2.recentFocus, [hour1.focus.skill], 'the first hour counts as recent');
  eq(anotherHour(hour2, { lessons: course, solved: solved1, stats: empty, now: NOW }).number, 3, 'and a third after that');
  // A try-one answered wrong ticks the lesson without learning it.
  ok(!anotherHour(worked1, { lessons: course, stats: empty, now: NOW }).slots.some((s) => ids1.includes(s.id)),
    'a lesson worked through but missed is not reopened the same day');

  const rwSat = new Set(course.filter((l) => l.section === 'rw' && !isBasics(l)).map((l) => l.id));
  const pacingDay = choosePlan({ day: KEY, stats: empty, lessons: course, solved: rwSat, hoursDone: 5 });
  ok(pacingDay.pacing, 'setup: a pacing day');
  const afterPacing = anotherHour(pacingDay, { lessons: course, solved: rwSat, stats: empty, now: NOW });
  eq(afterPacing.pacing, null, 'another hour is never a pacing day');
  eq(afterPacing.slots[0].id, pacingDay.slots[0].id, 'after a pacing day it teaches the lesson the pacing day held back');

  eq(recentFocusAfter(null), [], 'nothing before: nothing recent');
  eq(recentFocusAfter(worked1), [hour1.focus.skill], 'a plan whose lessons were worked through counts as recent');
  eq(recentFocusAfter({ ...hour1, recentFocus: ['X'] }), ['X'], 'an untouched plan does not');
  eq(recentFocusAfter({ ...hour1, recentFocus: ['X'] }, new Set([ids1[0]])), [hour1.focus.skill, 'X'], 'a lesson learned outside the hour counts');

  // Tomorrow carries on from wherever the extra hour stopped.
  const tomorrow = (prev, solved) => choosePlan({
    day: addDays(KEY, 1), stats: empty, lessons: course, solved, recentFocus: recentFocusAfter(prev, solved), hoursDone: 1,
  });
  eq(tomorrow(hour2, solved1).slots[0].id, hour2.slots[0].id, 'an extra hour left untouched: tomorrow opens with its lesson');
  const ids2 = hour2.slots.filter((s) => s.kind === 'lesson').map((s) => s.id);
  ok(ids2.length > 1, 'setup: the second hour has more than one lesson');
  const part = new Set([...solved1, ids2[0]]);
  eq(tomorrow({ ...hour2, learned: { [ids2[0]]: NOW + 1000 } }, part).slots[0].id, ids2[1],
    'an extra hour left partway: tomorrow opens with the next lesson it had');
}

/* ---------- streaks and the week ---------- */
eq(streak([], KEY), 0, 'no days, no streak');
eq(streak([KEY], KEY), 1, 'today alone is one');
eq(streak([addDays(KEY, -2), addDays(KEY, -1)], KEY), 2, 'streak survives until today is over');
eq(streak([addDays(KEY, -3), addDays(KEY, -1), KEY], KEY), 2, 'a missed day breaks the streak');
eq(streak([addDays(KEY, -2)], KEY), 0, 'a gap yesterday ends it');

const week = weekStrip([addDays(KEY, -1), KEY], KEY);
eq(week.length, 7, 'seven days');
eq(week[0].key, KEY, '30 Nov 2026 is a Monday, so the week starts today');
eq(week.map((d) => d.done), [true, false, false, false, false, false, false], 'only this week’s days are marked');
eq(week.filter((d) => d.isFuture).length, 6, 'the rest of the week is still to come');
const sunday = weekStrip([], '2026-12-06');
eq([sunday[0].key, sunday[6].key, sunday[6].isToday], ['2026-11-30', '2026-12-06', true], 'Sunday ends the week');

/* ---------- timed practice ---------- */
eq(daysSinceTimed([], NOW), null, 'never timed -> null');
eq(daysSinceTimed([{ mode: 'module', finishedAt: NOW - 3 * DAY }], NOW), 3, 'three days since a module');
eq(daysSinceTimed([{ mode: 'skill', finishedAt: NOW - DAY }], NOW), null, 'untimed quizzes do not count');

console.log(`hour: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
