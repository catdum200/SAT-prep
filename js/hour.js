/**
 * The daily hour: one routine the Today page walks you through.
 *
 *   Review (10 min)   due lesson checks, missed questions and flashcards,
 *                     always first
 *   then three slots, picked from where you are in the course:
 *
 *   A new skill (a unit day): its basics lessons (15 min each) and its first
 *   SAT lesson (10 min), taught together so the basics are used at once.
 *   With room left, 25 minutes of practice on what you have been taught in
 *   that section, today's skill included.
 *
 *   A skill you know (a regular day): its next SAT lesson (10 min), a skill
 *   quiz on it (15 min), and a mixed quiz on taught skills in the other
 *   section (25 min).
 *
 * Nothing is quizzed before it is taught, and quizzes are matched to your
 * level in each skill: mostly easy on a new skill, mostly hard near Mastered.
 * Once a section is mostly taught, about once a week the slots become a timed
 * module, so pacing gets practised too.
 *
 * The plan is picked once a day and saved. Without that, finishing the skill
 * quiz would change your skill levels and the plan would switch skills halfway
 * through the hour.
 *
 * Once the hour is done you can start another the same day: the next lessons
 * in the course, set out the same way, never a timed module. The next day's
 * plan starts from the lessons learned by then, so it picks up wherever the
 * extra hours stopped.
 *
 * The plan-picking functions are pure so they can be tested without a browser.
 */

import * as db from './db.js';
import { ALL_SKILLS, SCORED_MODES } from './framework.js';
import { lastReviewed } from './srs.js';
import { rankSkills, mixedQuizSkills, sectionSummary } from './mastery.js';

export const MINUTES = { review: 10, learn: 10, basics: 15, skill: 15, mixed: 25, timed: 50 };
export const SKILL_QUIZ_SIZE = 8;
export const MIXED_QUIZ_SIZE = 12;
/**
 * Review items that fill the 10 minutes, about 24 seconds each; anything still
 * due waits for tomorrow. The weights come from timing real reviews: a word
 * (a definition and four questions) takes about 45 seconds, a re-solved
 * question with its explanation about the same, a lesson check about 20.
 */
export const REVIEW_ENOUGH = 25;
export const WORD_WEIGHT = 2;
export const RESOLVE_WEIGHT = 2;
/** Items in a set you choose to start after the 10 minutes are up. */
export const EXTRA_SET = 10;
/** Share of a flashcard set planned up front; the rest is for repeats of misses. */
const PLANNED_SHARE = 0.8;
const WORD_DECK = 'Words in context';
/** A pacing day comes when timed practice is this many days old... */
export const PACING_EVERY_DAYS = 7;
/** ...and only after this many finished hours, so day one is not a timed test... */
export const PACING_AFTER_HOURS = 3;
/** ...and only in a section where this share of the skills has been taught. */
export const PACING_TAUGHT_SHARE = 0.75;
/** Focus skills from this many earlier plans are skipped, so the hour rotates. */
const RECENT_FOCUS = 2;
/**
 * Lessons in one day's hour at most: a skill's basics and its first SAT lesson.
 * Three, except the very first Math unit, which also has "Desmos from zero".
 */
const MAX_LESSONS = 4;
/** With fewer things than this in the day, a mixed quiz fits as well. */
const FULL_DAY = 3;

const DAY = 86_400_000;
const DIFF_RANK = { easy: 0, medium: 1, hard: 2 };
const PLAN_KEY = 'hourPlan';
const DAYS_KEY = 'hourDays';

/* ------------------------------------------------------------ day keys */

export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function startOfDay(ts = Date.now()) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** The key `n` calendar days after `key` (negative goes back). */
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n).getTime());
}

/* ------------------------------------------------------------ the plan */

/** The lesson difficulty that fits a skill level (0 Not started ... 4 Mastered). */
export function difficultyForLevel(level) {
  if (level <= 1) return 'easy';
  if (level === 2) return 'medium';
  return 'hard';
}

/**
 * Picks a lesson for one skill: one you have not learned yet, closest to your
 * level, in teaching order. Once all are learned, the closest one again (Math
 * lessons have fresh numbers every time; Reading and Writing ones serve
 * questions you have not answered first).
 */
export function pickLesson(lessons, level, solved = new Set()) {
  if (!lessons.length) return null;
  const target = DIFF_RANK[difficultyForLevel(level)];
  const byFit = (list) => list
    .map((l, i) => ({ l, i, gap: Math.abs((DIFF_RANK[l.difficulty] ?? 0) - target) }))
    .sort((a, b) => a.gap - b.gap || a.i - b.i)[0]?.l || null;
  return byFit(lessons.filter((l) => !solved.has(l.id))) || byFit(lessons);
}

/* ----------------------------------------------------------- the course */

const sectionOf = (lesson) => lesson.section || ALL_SKILLS.find((s) => s.skill === lesson.skill)?.section || 'math';
const sectionOfSkill = (skill) => ALL_SKILLS.find((s) => s.skill === skill)?.section || null;
/** Basics lessons (js/basics) teach what a skill's SAT lessons take for granted. */
const isBasics = (lesson) => lesson?.kind === 'basics';

/**
 * A skill's first unit: its basics lessons and its first SAT lesson. The hour
 * teaches a unit together, so the basics are put to use the same day.
 */
export function unitLessons(lessons, skill) {
  const own = lessons.filter((l) => l.skill === skill);
  const firstSat = own.find((l) => !isBasics(l));
  return own.filter((l) => isBasics(l) || l === firstSat);
}

/**
 * Skills you have been taught: one of their SAT lessons learned, or Familiar
 * or better from practice. Quizzes and new flashcards stick to these, so
 * nothing is tested before it is taught.
 */
export function taughtSkills({ lessons = [], solved = new Set(), stats = new Map() } = {}) {
  const out = new Set();
  for (const l of lessons) if (!isBasics(l) && solved.has(l.id)) out.add(l.skill);
  for (const s of stats.values()) if (s.level >= 2) out.add(s.skill);
  return out;
}

/** Your "What do I know?" results (check.js, checkResults) before any test. */
const NO_CHECK = { verdicts: new Map(), passed: new Set(), ts: 0 };

/** Lessons left for last because you know them already, while others are open. */
function setAside(lessons, solved, { passed }) {
  return lessons.some((l) => !solved.has(l.id) && !passed.has(l.id)) ? passed : new Set();
}

/** How much you need an SAT lesson: 0 missed, 1 not checked, 2 shaky. */
const ownNeed = (l, { verdicts }) => ({ dont: 0, shaky: 2 })[verdicts.get(l.id)] ?? 1;

/**
 * A skill's first unit (unitLessons), but after a test the SAT lesson that
 * goes with the basics is the one you need most, not simply the first.
 */
function unitToTeach(lessons, skill, solved, results) {
  const unit = unitLessons(lessons, skill);
  if (!results.verdicts.size) return unit;
  const sat = lessons.filter((l) => l.skill === skill && !isBasics(l));
  const best = sat.find((l) => solved.has(l.id))
    || sat.filter((l) => !results.passed.has(l.id)).sort((a, b) => ownNeed(a, results) - ownNeed(b, results))[0];
  return [...unit.filter(isBasics), ...(best ? [best] : [])];
}

/**
 * The course is every lesson in both sections: for each skill, its basics
 * (the idea from scratch, for someone who knows only arithmetic), then its
 * SAT lessons. A lesson counts as learned once you pass it. This picks the
 * next one to teach, so that day by day all of them get taught:
 *
 *   1. A unit you have started (some of a skill's basics and first SAT lesson
 *      learned, not all) is finished first.
 *   2. Otherwise the section that is further behind, as a share of its
 *      lessons, so both finish together.
 *      A section's opening lesson ("Desmos from zero" in Math) goes first.
 *   3. In it, each skill offers its next unlearned lesson in course order,
 *      skipping the skills taught on the last two days when there is a choice.
 *   4. A lesson is ready if it is a basics lesson, the skill's first SAT
 *      lesson, or no harder than your level in that skill suits. Ready
 *      lessons come first; among them, skills with the fewest SAT lessons
 *      learned (so every skill gets its first unit before any gets a second
 *      lesson); new skills in course order, since each builds on the ones
 *      before; then the highest-value weakest skill. Without a ready one, the
 *      easiest of the rest.
 *
 * With `check`, your "What do I know?" results come before all of this but 1:
 * types you missed are taught first, then ones not checked, then shaky ones,
 * and what you know waits until the rest is learned.
 *
 * Returns null once every lesson is learned.
 *   lessons      every lesson in course order [{ id, skill, section?, difficulty, kind? }]
 *   solved       ids of learned lessons
 *   stats        Map of skill stats (mastery.skillStats)
 *   recentFocus  skills taught on the last few days, newest first
 */
export function nextLesson({ lessons = [], solved = new Set(), stats = new Map(), recentFocus = [], check = null } = {}) {
  const results = check || NO_CHECK;
  const done = new Set([...solved, ...setAside(lessons, solved, results)]);
  const open = lessons.filter((l) => !done.has(l.id));
  if (!open.length) return null;

  // Basics count as needed as the neediest lesson after them.
  const needOf = (l) => (isBasics(l)
    ? Math.min(...open.filter((x) => x.skill === l.skill && !isBasics(x)).map((x) => ownNeed(x, results)), 2)
    : ownNeed(l, results));

  const order = rankSkills(stats).map((s) => s.skill);
  const rankOf = (skill) => { const i = order.indexOf(skill); return i < 0 ? order.length : i; };
  const share = (section) => {
    const all = lessons.filter((l) => sectionOf(l) === section);
    return all.filter((l) => done.has(l.id)).length / all.length;
  };
  const onlyShaky = (section) => Number(open.filter((l) => sectionOf(l) === section).every((l) => needOf(l) === 2));
  const bestRank = (section) => Math.min(...open.filter((l) => sectionOf(l) === section).map((l) => rankOf(l.skill)));
  const sections = [...new Set(open.map(sectionOf))]
    .sort((a, b) => onlyShaky(a) - onlyShaky(b) || share(a) - share(b) || bestRank(a) - bestRank(b));

  for (const section of sections) {
    for (const skill of new Set(lessons.filter((l) => sectionOf(l) === section).map((l) => l.skill))) {
      const unit = unitToTeach(lessons, skill, solved, results);
      const rest = unit.filter((l) => !done.has(l.id));
      if (rest.length && unit.some((l) => solved.has(l.id))) return rest[0];
    }
  }

  // "Desmos from zero" comes before any other Math: the rest is taught with it.
  const opener = open.find((l) => l.opensSection && sectionOf(l) === sections[0]);
  if (opener) return opener;

  const skip = new Set(recentFocus.slice(0, RECENT_FOCUS));
  const candidates = (section, avoidRecent) => {
    const firstOpen = new Map();
    for (const l of open) {
      if (sectionOf(l) !== section || (avoidRecent && skip.has(l.skill))) continue;
      const have = firstOpen.get(l.skill);
      if (!have || (!isBasics(have) && needOf(l) < needOf(have))) firstOpen.set(l.skill, l);
    }
    return [...firstOpen.values()];
  };

  let pool = [];
  for (const section of sections) {
    pool = candidates(section, true);
    if (pool.length) break;
  }
  if (!pool.length) pool = candidates(sections[0], false);

  const firstSat = (skill) => lessons.find((x) => x.skill === skill && !isBasics(x) && (solved.has(x.id) || !done.has(x.id)));
  const ready = (l) => {
    const level = stats.get(l.skill)?.level ?? 0;
    return isBasics(l) || firstSat(l.skill) === l
      || (DIFF_RANK[l.difficulty] ?? 0) <= DIFF_RANK[difficultyForLevel(level)];
  };
  const learnedIn = (skill) => lessons.filter((x) => x.skill === skill && !isBasics(x) && done.has(x.id)).length;
  const posOf = (skill) => lessons.findIndex((x) => x.skill === skill);
  return pool
    .map((l) => ({
      l,
      need: needOf(l),
      ready: ready(l),
      learned: learnedIn(l.skill),
      pos: posOf(l.skill),
      diff: DIFF_RANK[l.difficulty] ?? 0,
      rank: rankOf(l.skill),
    }))
    .sort((a, b) => (a.need - b.need)
      || (b.ready - a.ready)
      || (a.ready ? a.learned - b.learned : a.diff - b.diff)
      || (a.ready && a.learned === 0 ? a.pos - b.pos : 0)
      || a.rank - b.rank
      || a.diff - b.diff)[0].l;
}

/** Skills with an SAT lesson you know from "What do I know?". */
export function skillsPassed(lessons, { passed }) {
  return new Set(lessons.filter((l) => !isBasics(l) && passed.has(l.id)).map((l) => l.skill));
}

/** About one day in seven is a pacing day, which has no lesson. */
const LESSON_DAYS_PER_WEEK = 6;

/**
 * How far through the course you are.
 *   testDate   midnight of test day, or null
 *   now        the first day still to count (tomorrow once today's lesson is done)
 *   stats      Map of skill stats, to count Mastered skills (optional)
 * Returns counts overall and per section, the lessons left, the days of
 * lessons left (a unit, a skill's basics and first SAT lesson, is one day;
 * any other lesson is one day), the day you would finish at the hour's pace
 * (allowing for pacing days), and, with a test date, how many days' worth a
 * day it takes to finish a week before the test, so the last week is left
 * for review and full tests.
 */
export function courseProgress({ lessons = [], solved = new Set(), testDate = null, now = Date.now(), stats = null } = {}) {
  const count = (list) => ({ total: list.length, learned: list.filter((l) => solved.has(l.id)).length });
  const all = count(lessons);
  const left = all.total - all.learned;

  const inUnit = new Set();
  for (const skill of new Set(lessons.map((l) => l.skill))) {
    for (const l of unitLessons(lessons, skill)) inUnit.add(l.id);
  }
  const open = lessons.filter((l) => !solved.has(l.id));
  const lessonDays = new Set(open.filter((l) => inUnit.has(l.id)).map((l) => l.skill)).size
    + open.filter((l) => !inUnit.has(l.id)).length;

  const today = dayKey(now);
  const calendarDays = lessonDays + Math.floor((lessonDays - 1) / LESSON_DAYS_PER_WEEK);
  const out = {
    ...all,
    left,
    lessonDays,
    rw: count(lessons.filter((l) => sectionOf(l) === 'rw')),
    math: count(lessons.filter((l) => sectionOf(l) === 'math')),
    finishDay: lessonDays ? addDays(today, calendarDays - 1) : null,
    perDay: null,
    daysToTest: null,
    mastered: stats ? [...stats.values()].filter((s) => s.level >= 4).length : null,
    skills: stats ? stats.size : null,
  };
  if (testDate && lessonDays) {
    const daysToTest = Math.round((startOfDay(testDate) - startOfDay(now)) / DAY);
    out.daysToTest = daysToTest;
    const studyDays = daysToTest > 7 ? daysToTest - 7 : daysToTest;
    if (daysToTest > 0) out.perDay = lessonDays / Math.max(1, (studyDays * LESSON_DAYS_PER_WEEK) / 7);
  }
  return out;
}

/**
 * Builds a day's plan.
 *   stats         Map of skill stats (mastery.skillStats)
 *   recentFocus   focus skills of the last few plans, newest first
 *   lessons       every lesson in both sections, in course order
 *   lessonsFor    skill -> its lessons (defaults to filtering `lessons`)
 *   solved        ids of learned lessons
 *   hoursDone     finished hours before today
 *   daysSinceTimed  whole days since the last timed module or test, or null
 *   check         your "What do I know?" results (check.js, checkResults), or null
 *
 * Today's first lesson is the course's next one (nextLesson), and its skill
 * is the focus. Once the course is done, the focus goes back to the weakest
 * skill and the lesson is a refresher on it. `slots` lists what follows
 * review, each { step, kind, minutes, ... }:
 *   kind 'lesson'  { id, title, difficulty, basics }
 *   kind 'method'  { id (the skill's slug), title }
 *   kind 'skill'   { skill, section, size }: a skill quiz
 *   kind 'mixed'   { section, skills, size }: an interleaved quiz
 */
export function choosePlan({
  day, stats, recentFocus = [], lessons = [], lessonsFor = null, solved = new Set(),
  hoursDone = 0, daysSinceTimed = null, check = null,
}) {
  const results = check || NO_CHECK;
  const aside = setAside(lessons, solved, results);
  const recent = recentFocus.slice(0, RECENT_FOCUS);
  const forSkill = lessonsFor || ((skill) => lessons.filter((l) => l.skill === skill));
  const taken = new Set(solved);
  const slots = [];
  let lessonCount = 0;
  const lessonStep = () => {
    lessonCount += 1;
    return lessonCount === 1 ? 'learn' : `learn${lessonCount}`;
  };
  const addLesson = (l) => {
    taken.add(l.id);
    slots.push({
      step: lessonStep(),
      kind: 'lesson',
      id: l.id,
      title: l.title,
      difficulty: l.difficulty || null,
      basics: isBasics(l),
      minutes: l.minutes || (isBasics(l) ? MINUTES.basics : MINUTES.learn),
    });
  };
  const addQuiz = (skill, section, step) => slots.push({
    step,
    kind: 'skill',
    skill,
    section,
    size: step === 'skill' ? SKILL_QUIZ_SIZE : MIXED_QUIZ_SIZE,
    minutes: MINUTES[step],
  });

  // Today's lesson. A basics lesson brings the rest of its unit along.
  let focus;
  const next = nextLesson({ lessons, solved, stats, recentFocus: recent, check });
  if (next) {
    focus = { skill: next.skill, section: sectionOf(next) };
    addLesson(next);
    if (isBasics(next)) {
      for (const l of unitToTeach(lessons, next.skill, taken, results)) {
        if (!taken.has(l.id) && !aside.has(l.id) && lessonCount < MAX_LESSONS) addLesson(l);
      }
    }
  } else {
    const ranked = rankSkills(stats, { exclude: recent });
    const top = ranked[0] || rankSkills(stats)[0] || [...stats.values()][0] || ALL_SKILLS[0];
    focus = { skill: top.skill, section: top.section };
    const lesson = pickLesson(forSkill(focus.skill).filter((l) => !isBasics(l)), stats.get(focus.skill)?.level ?? 0, solved);
    if (lesson) {
      addLesson(lesson);
    } else {
      const meta = ALL_SKILLS.find((s) => s.skill === focus.skill);
      slots.push({ step: lessonStep(), kind: 'method', id: meta?.slug || '', title: `How to answer ${focus.skill}`, minutes: MINUTES.learn });
    }
  }

  // Practice on today's skill, once it is taught (after an SAT lesson, not basics alone).
  const taught = taughtSkills({ lessons, solved: new Set([...taken, ...results.passed]), stats });
  const focusTaught = !next || taught.has(focus.skill);
  if (slots.length === 1 && focusTaught) addQuiz(focus.skill, focus.section, 'skill');

  // The last slot, 25 minutes, when there is room.
  if (slots.length < FULL_DAY) {
    const other = focus.section === 'math' ? 'rw' : 'math';
    const taughtIn = (section) => [...taught].filter((s) => sectionOfSkill(s) === section);
    const quizzed = slots.some((s) => s.kind === 'skill' && s.skill === focus.skill);
    const addMixed = (section) => {
      const allowed = new Set(taughtIn(section));
      const picked = mixedQuizSkills(stats, { section, count: 4, allowed, keep: skillsPassed(lessons, results) });
      slots.push({
        step: 'mixed',
        kind: 'mixed',
        section,
        skills: picked.length >= 2 ? picked : [...allowed].slice(0, 4),
        size: MIXED_QUIZ_SIZE,
        minutes: MINUTES.mixed,
      });
    };
    // Today's skill gets practised first; after that, mixing with the other section.
    const otherOne = () => addQuiz(taughtIn(other)[0], other, 'mixed');
    const options = quizzed
      ? [
        [taughtIn(other).length >= 2, () => addMixed(other)],
        // One skill alone would get the same quiz day after day; mix this section instead.
        [taughtIn(focus.section).length >= 2, () => addMixed(focus.section)],
        [taughtIn(other).length === 1, otherOne],
      ]
      : [
        [focusTaught && taughtIn(focus.section).length >= 2, () => addMixed(focus.section)],
        [focusTaught, () => addQuiz(focus.skill, focus.section, 'mixed')],
        [taughtIn(other).length >= 2, () => addMixed(other)],
        [taughtIn(other).length === 1, otherOne],
      ];
    const choice = options.find(([when]) => when);
    if (choice) {
      choice[1]();
    } else {
      // Nothing taught to practise yet: the next lesson instead.
      const more = nextLesson({ lessons, solved: taken, stats, recentFocus: [focus.skill, ...recent], check });
      if (more) addLesson(more);
    }
  }

  let pacing = null;
  const pacingDue = daysSinceTimed === null || daysSinceTimed >= PACING_EVERY_DAYS;
  if (hoursDone >= PACING_AFTER_HOURS && pacingDue) {
    // A timed module only tests a section once most of it has been taught.
    const known = taughtSkills({ lessons, solved, stats });
    const ready = ['rw', 'math'].filter((section) => {
      const skills = ALL_SKILLS.filter((s) => s.section === section);
      return skills.filter((s) => known.has(s.skill)).length >= PACING_TAUGHT_SHARE * skills.length;
    });
    if (ready.length === 1) {
      pacing = { section: ready[0] };
    } else if (ready.length === 2) {
      const rw = sectionSummary(stats, 'rw').meanLevel;
      const math = sectionSummary(stats, 'math').meanLevel;
      pacing = { section: rw === math ? focus.section : (rw < math ? 'rw' : 'math') };
    }
  }

  return {
    day,
    focus,
    learn: slots[0],
    slots,
    pacing,
    // Today's lessons are here because the test showed you need them.
    fromTest: slots.some((s) => results.verdicts.get(s.id) === 'dont'),
    checkTs: results.ts,
    learned: {},
    learnedAt: null,
    recentFocus: recentFocus.slice(0, RECENT_FOCUS),
  };
}

/**
 * A plan's slots. Plans saved before slots existed had a fixed Learn,
 * Practise on the focus skill, and Mixed quiz (`mix`).
 */
const isLessonSlot = (slot) => slot.kind === 'lesson' || slot.kind === 'method';

export function planSlots(plan) {
  if (Array.isArray(plan.slots)) return plan.slots;
  const out = [];
  if (plan.learn) out.push({ ...plan.learn, step: 'learn', minutes: MINUTES.learn });
  if (plan.focus) {
    out.push({ step: 'skill', kind: 'skill', skill: plan.focus.skill, section: plan.focus.section, size: SKILL_QUIZ_SIZE, minutes: MINUTES.skill });
  }
  if (plan.mix) {
    out.push({ step: 'mixed', kind: 'mixed', section: plan.mix.section, skills: plan.mix.skills || [], size: MIXED_QUIZ_SIZE, minutes: MINUTES.mixed });
  }
  return out;
}

/** The steps of a plan, in order, as ids. */
export function stepIds(plan) {
  return plan.pacing ? ['review', 'timed'] : ['review', ...planSlots(plan).map((s) => s.step)];
}

/** Minutes a step takes. */
export function stepMinutes(plan, id) {
  return planSlots(plan).find((s) => s.step === id)?.minutes ?? MINUTES[id] ?? 0;
}

/**
 * Which steps are done today, keyed by step id.
 *   sessions   finished practice sessions
 *   srsItems   every spaced-repetition item
 *   review     { due, newLeft }: what the review page would still offer
 */
export function stepStatus(plan, { today = startOfDay(), sessions = [], srsItems = [], review = { due: 0, newLeft: 0 } } = {}) {
  const todays = sessions.filter((s) => (s.finishedAt || 0) >= today);
  // Another hour on the same day counts its own lessons and quizzes, not the
  // earlier hour's. Review counts the whole day.
  const since = Math.max(today, plan.startedAt || 0);
  const thisHour = todays.filter((s) => (s.finishedAt || 0) >= since);

  const cardsToday = srsItems.filter((i) => i.kind === 'card' && (i.last || 0) >= today).length;
  const reSolvedToday = todays.filter((s) => s.mode === 'review')
    .reduce((n, s) => n + Object.keys(s.responses || {}).length, 0);
  const lessonsToday = srsItems.filter((i) => i.kind === 'lesson' && lastReviewed(i) >= today).length;
  const reviewedToday = cardsToday + reSolvedToday + lessonsToday;

  const sessionSection = (s) => s.stages?.find((st) => st.questionIds?.length)?.section || null;
  const learnedToday = (slot) => {
    const at = plan.learned?.[slot.id] || (slot.step === 'learn' ? plan.learnedAt : null);
    return Boolean(at && at >= since);
  };
  const done = (slot) => {
    if (slot.kind === 'skill') return thisHour.some((s) => s.mode === 'skill' && (s.config?.skills || []).includes(slot.skill));
    if (slot.kind === 'mixed') return thisHour.some((s) => s.mode === 'mixed' && sessionSection(s) === slot.section);
    return learnedToday(slot);
  };

  const out = {
    review: !review.due && !review.newLeft ? true : reviewSpent({ srsItems, sessions, today }) >= REVIEW_ENOUGH,
    reviewedToday,
    timed: todays.some((s) => SCORED_MODES.has(s.mode)),
  };
  for (const slot of planSlots(plan)) out[slot.step] = done(slot);
  return out;
}

export const cardWeight = (deck) => (deck === WORD_DECK ? WORD_WEIGHT : 1);

/** Review done today, in items of about 24 seconds. Repeats of a missed card count too. */
export function reviewSpent({ srsItems = [], sessions = [], today = startOfDay() } = {}) {
  let spent = 0;
  for (const item of srsItems) {
    if (item.kind === 'lesson') {
      if (lastReviewed(item) >= today) spent += 1;
    } else if (item.kind === 'card' && (item.last || 0) >= today) {
      const runs = (item.history || []).filter((h) => h.t >= today).length;
      spent += cardWeight(item.deck) * Math.max(1, runs);
    }
  }
  for (const s of sessions) {
    if (s.mode === 'review' && (s.finishedAt || 0) >= today) spent += RESOLVE_WEIGHT * Object.keys(s.responses || {}).length;
  }
  return spent;
}

/**
 * The next flashcard set: as many of `cards`, in order, as fit in what is left
 * of today's 10 minutes with room for repeats. Once the time is used up it is a
 * short extra set. The set should end when `budget` items have been done.
 */
export function nextCardSet(cards, spent) {
  const budget = spent < REVIEW_ENOUGH ? REVIEW_ENOUGH - spent : EXTRA_SET;
  const set = [];
  let planned = 0;
  for (const card of cards) {
    planned += cardWeight(card.deck);
    if (set.length && planned > budget * PLANNED_SHARE) break;
    set.push(card);
  }
  return { cards: set, budget };
}

/** Minutes of the hour still ahead. */
export function minutesLeft(plan, status) {
  return stepIds(plan).filter((id) => !status[id]).reduce((n, id) => n + stepMinutes(plan, id), 0);
}

/**
 * Days in a row with a finished hour, counting back from today. A streak is
 * still alive if yesterday was done and today is not finished yet.
 */
export function streak(days, today = dayKey()) {
  const done = new Set(days);
  let start = done.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (done.has(start)) {
    count += 1;
    start = addDays(start, -1);
  }
  return count;
}

/** Monday to Sunday of the week holding `today`, each marked done or not. */
export function weekStrip(days, today = dayKey()) {
  const done = new Set(days);
  const [y, m, d] = today.split('-').map(Number);
  const back = (new Date(y, m - 1, d).getDay() + 6) % 7;
  const monday = addDays(today, -back);
  return Array.from({ length: 7 }, (_, i) => {
    const key = addDays(monday, i);
    return { key, done: done.has(key), isToday: key === today, isFuture: key > today };
  });
}

/** Ids of the lessons `plan` has ticked off. */
function lessonsWorked(plan) {
  return planSlots(plan)
    .filter((s) => isLessonSlot(s) && (plan.learned?.[s.id] || (s.step === 'learn' && plan.learnedAt)))
    .map((s) => s.id);
}

/**
 * The recent skills for the plan that follows `prev`, newest first. A plan
 * whose lessons were never worked through doesn't count, so whatever comes
 * next starts with the lesson it left rather than steering around its skill.
 *   solved   ids of learned lessons
 */
export function recentFocusAfter(prev, solved = new Set()) {
  if (!prev) return [];
  const before = prev.recentFocus || [];
  const worked = lessonsWorked(prev).length > 0
    || planSlots(prev).some((s) => s.kind === 'lesson' && solved.has(s.id));
  return worked && prev.focus ? [prev.focus.skill, ...before] : before;
}

/**
 * Another hour on the same day as `prev`: the next lessons in the course and
 * practice on them, set out like any other day, numbered after `prev`. The
 * lessons `prev` ticked off count as taken even if a try-one was missed, so
 * it doesn't open with the lesson just done. Never a pacing day.
 *   inputs   what choosePlan takes (lessons, solved, stats, lessonsFor), and
 *            now, when the hour starts
 */
export function anotherHour(prev, { solved = new Set(), now = Date.now(), ...inputs } = {}) {
  const taken = new Set([...solved, ...lessonsWorked(prev)]);
  const plan = choosePlan({
    ...inputs,
    solved: taken,
    day: prev.day,
    recentFocus: recentFocusAfter(prev, taken),
    hoursDone: 0,
    daysSinceTimed: null,
  });
  return { ...plan, number: (prev.number || 1) + 1, startedAt: now };
}

/* ------------------------------------------------------------- storage */

/** Whole days since the newest finished timed module or test, or null. */
export function daysSinceTimed(sessions, now = Date.now()) {
  const last = sessions.filter((s) => SCORED_MODES.has(s.mode))
    .reduce((t, s) => Math.max(t, s.finishedAt || 0), 0);
  return last ? Math.floor((startOfDay(now) - startOfDay(last)) / DAY) : null;
}

/**
 * Today's plan: the saved one if it was made today, otherwise a new one built
 * from `inputs` (everything choosePlan takes except day and recentFocus).
 * Finishing a "What do I know?" test rebuilds today's lessons around it, unless
 * one is done already; then it counts from the next hour.
 */
export async function todaysPlan(inputs) {
  const today = dayKey();
  const saved = await db.getMeta(PLAN_KEY, null);
  if (saved && saved.day === today) {
    const newTest = (inputs.check?.ts || 0) > (saved.checkTs || 0);
    if (!newTest || saved.pacing || lessonsWorked(saved).length) return saved;
    const { number, startedAt, pacingSkipped } = saved;
    const rebuilt = {
      ...choosePlan({ ...inputs, day: today, recentFocus: saved.recentFocus || [] }),
      pacing: null,
      ...(number ? { number, startedAt } : {}),
      ...(pacingSkipped ? { pacingSkipped } : {}),
    };
    await db.setMeta(PLAN_KEY, rebuilt);
    return rebuilt;
  }
  const days = await finishedDays();
  const plan = choosePlan({
    ...inputs,
    day: today,
    recentFocus: recentFocusAfter(saved, inputs.solved),
    hoursDone: days.filter((k) => k < today).length,
  });
  await db.setMeta(PLAN_KEY, plan);
  return plan;
}

/**
 * Starts another hour today, after the current one is done, and returns its
 * plan. Takes what todaysPlan takes. Tomorrow's plan is built afresh from the
 * lessons learned by then, so it carries on from wherever this hour stops.
 */
export async function startAnotherHour(inputs) {
  const saved = await db.getMeta(PLAN_KEY, null);
  if (!saved || saved.day !== dayKey()) return todaysPlan(inputs);
  const plan = anotherHour(saved, inputs);
  await db.setMeta(PLAN_KEY, plan);
  return plan;
}

/** Swaps today's pacing day for the regular hour. */
export async function skipPacing() {
  const plan = await db.getMeta(PLAN_KEY, null);
  if (!plan || plan.day !== dayKey()) return;
  await db.setMeta(PLAN_KEY, { ...plan, pacing: null, pacingSkipped: true });
}

/**
 * Called when a lesson or method page is worked through. Ticks its step if it
 * is one of today's, and returns whether it was.
 */
export async function noteLearned(id) {
  const plan = await db.getMeta(PLAN_KEY, null);
  if (!plan || plan.day !== dayKey()) return false;
  const slot = planSlots(plan).find((s) => isLessonSlot(s) && s.id === id);
  if (!slot) return false;
  if (!plan.learned?.[id]) {
    const at = Date.now();
    const update = { ...plan, learned: { ...(plan.learned || {}), [id]: at } };
    if (slot.step === 'learn' && !plan.learnedAt) update.learnedAt = at;
    await db.setMeta(PLAN_KEY, update);
  }
  return true;
}

/** Whether `id` is one of today's lessons (to offer a way back to the hour). */
export async function isTodaysLearn(id) {
  const plan = await db.getMeta(PLAN_KEY, null);
  return Boolean(plan && plan.day === dayKey() && planSlots(plan).some((s) => isLessonSlot(s) && s.id === id));
}

/** Days (keys) with a finished hour. */
export async function finishedDays() {
  const days = await db.getMeta(DAYS_KEY, []);
  return Array.isArray(days) ? days : [];
}

export async function markDayFinished(key = dayKey()) {
  const days = await finishedDays();
  if (days.includes(key)) return days;
  const next = [...days, key].sort().slice(-400);
  await db.setMeta(DAYS_KEY, next);
  return next;
}
