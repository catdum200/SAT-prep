/**
 * Spaced repetition — FSRS-4.5 with the published default weights.
 *
 * Four kinds of item share one schedule (IndexedDB store `srs`):
 *   question  — a bank question you missed (or flagged); comes back to re-solve
 *   skill     — a generated-math skill you missed; comes back as a fresh variant
 *               of the kind of question you missed (`template`)
 *   card      — a flashcard from data/flashcards.json
 *   lesson    — a lesson you learned; comes back as one question on it
 *
 * Retrievability  R(t, S) = (1 + 19/81 · t/S)^-0.5
 * Next interval   I = (81/19) · S · (r^-2 − 1), with desired retention r = 0.9
 * If a test date is set, intervals are capped so every item comes back at
 * least once more before test day (spacing should shrink as the exam nears).
 *
 * The pure scheduling functions take no I/O so tests/srs.test.mjs can check
 * them in Node.
 */

import * as db from './db.js';
import { splitHeld } from './taught.js';

export const W = [
  0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474,
  0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755,
];

export const DESIRED_RETENTION = 0.9;
export const GRADE = { again: 1, hard: 2, good: 3, easy: 4 };
export const GRADE_NAMES = { 1: 'Again', 2: 'Hard', 3: 'Good', 4: 'Easy' };
export const NEW_CARDS_PER_DAY = 15;
/** Lesson checks offered in a day; the rest wait, so Review stays short. */
export const LESSON_CHECKS_PER_DAY = 6;
/** Lessons learned before they were scheduled join the rotation this many a day. */
export const OLD_LESSONS_PER_DAY = 4;
/** Days of memory a lesson starts with: checks at about 1, 4, 14 and 47 days. */
const LESSON_STABILITY = 1;

const DAY = 86_400_000;
const FACTOR = 19 / 81;
const DECAY = -0.5;
const MAX_INTERVAL_DAYS = 365;
/** Seconds per question on the real test; slower than 1.5x this counts as "Hard". */
const PAR_MS = { rw: 71_000, math: 95_000 };

/* ------------------------------------------------------------ pure model */

const clampD = (d) => Math.min(10, Math.max(1, d));

export function retrievability(elapsedDays, stability) {
  if (!stability) return 0;
  return Math.pow(1 + FACTOR * Math.max(0, elapsedDays) / stability, DECAY);
}

export function intervalForStability(stability, r = DESIRED_RETENTION) {
  return (stability / FACTOR) * (Math.pow(r, 1 / DECAY) - 1);
}

export function initDifficulty(grade) {
  return clampD(W[4] - (grade - 3) * W[5]);
}

export function initStability(grade) {
  return Math.max(W[grade - 1], 0.1);
}

export function nextDifficulty(d, grade) {
  const d1 = d - W[6] * (grade - 3);
  return clampD(W[7] * initDifficulty(GRADE.good) + (1 - W[7]) * d1);
}

export function recallStability(d, s, r, grade) {
  const hard = grade === GRADE.hard ? W[15] : 1;
  const easy = grade === GRADE.easy ? W[16] : 1;
  return s * (Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * hard * easy + 1);
}

export function forgetStability(d, s, r) {
  const sf = W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r));
  return Math.min(s, sf);
}

/** Local midnight `days` days after `now` — an item is due for that whole day. */
function dayStart(now, days) {
  const d = new Date(now + days * DAY);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Interval in whole days for a stability, after the test-date cap.
 * Exported so the review screen can preview each button's interval.
 */
export function intervalDays(stability, { now = Date.now(), testDate = null } = {}) {
  return capForTest(rawIntervalDays(stability), { now, testDate });
}

function rawIntervalDays(stability) {
  return Math.min(MAX_INTERVAL_DAYS, Math.max(1, Math.round(intervalForStability(stability))));
}

/** Keeps at least two reviews before test day: no interval past half the days left. */
function capForTest(days, { now, testDate }) {
  if (testDate && testDate > now) {
    const daysLeft = (testDate - now) / DAY;
    if (daysLeft > 2) return Math.min(days, Math.max(1, Math.floor(daysLeft / 2)));
  }
  return days;
}

/** Stability and difficulty after `grade`, before any interval is chosen. */
function nextMemory(item, grade, now) {
  if (!item.reps) return { S: initStability(grade), D: initDifficulty(grade) };
  const elapsed = Math.max(0, (now - (item.last || now)) / DAY);
  const r = retrievability(elapsed, item.S);
  return {
    D: nextDifficulty(item.D, grade),
    S: grade === GRADE.again ? forgetStability(item.D, item.S, r) : recallStability(item.D, item.S, r, grade),
  };
}

/**
 * Intervals for Hard, Good and Easy, kept in that order with a day between
 * them (as the FSRS reference scheduler does). Without this, a card seen
 * again the same day gets the same interval for all three buttons.
 */
function passIntervals(item, now) {
  const raw = {};
  for (const g of [GRADE.hard, GRADE.good, GRADE.easy]) raw[g] = rawIntervalDays(nextMemory(item, g, now).S);
  const hard = Math.min(raw[GRADE.hard], raw[GRADE.good]);
  const good = Math.min(MAX_INTERVAL_DAYS, Math.max(raw[GRADE.good], hard + 1));
  const easy = Math.min(MAX_INTERVAL_DAYS, Math.max(raw[GRADE.easy], good + 1));
  return { [GRADE.hard]: hard, [GRADE.good]: good, [GRADE.easy]: easy };
}

/**
 * Returns the item after a review with `grade` (1–4). Does not mutate.
 * `againDelayMs` sets how soon a lapse returns (minutes for flashcards, which
 * are re-shown in the same sitting; a day for questions, which you just saw
 * the explanation for).
 */
export function schedule(item, grade, { now = Date.now(), testDate = null, againDelayMs = DAY } = {}) {
  const next = { ...item };
  const isNew = !item.reps;
  Object.assign(next, nextMemory(item, grade, now));

  next.reps = (item.reps || 0) + 1;
  next.lapses = (item.lapses || 0) + (grade === GRADE.again && !isNew ? 1 : 0);
  next.last = now;
  next.lastGrade = grade;
  next.history = [...(item.history || []), { t: now, g: grade }].slice(-12);

  if (grade === GRADE.again) {
    next.due = now + againDelayMs;
    next.ivl = againDelayMs / DAY;
  } else {
    const days = capForTest(passIntervals(item, now)[grade], { now, testDate });
    next.due = dayStart(now, days);
    next.ivl = days;
  }
  return next;
}

/** What each grade would do to this item: { 1: days, 2: days, ... }. */
export function previewIntervals(item, opts = {}) {
  const out = {};
  for (const g of [1, 2, 3, 4]) {
    const n = schedule(item, g, opts);
    out[g] = g === 1 ? null : n.ivl;
  }
  return out;
}

export function formatInterval(days) {
  if (days === null || days === undefined) return 'now';
  if (days < 1) return 'today';
  if (days === 1) return '1 day';
  if (days < 31) return `${days} days`;
  const months = Math.round(days / 30);
  return months <= 1 ? '1 month' : `${months} months`;
}

/** Grade for an answered question: wrong = Again; right but slow or unsure = Hard; else Good. */
export function gradeFromOutcome({ correct, timeMs = 0, flagged = false, section = 'rw' }) {
  if (!correct) return GRADE.again;
  if (flagged || timeMs > (PAR_MS[section] || PAR_MS.rw) * 1.5) return GRADE.hard;
  return GRADE.good;
}

/* -------------------------------------------------------------- storage */

export async function getTestDate() {
  return db.getMeta('testDate', null);
}

export async function setTestDate(ms) {
  return db.setMeta('testDate', ms || null);
}

async function opts(extra = {}) {
  return { now: Date.now(), testDate: await getTestDate(), ...extra };
}

function baseItem(kind, ref, fields = {}) {
  return {
    id: `${kind[0]}:${ref}`,
    kind,
    ref,
    reps: 0,
    lapses: 0,
    created: Date.now(),
    ...fields,
  };
}

/**
 * Feeds one answered question into the schedule.
 * - Already scheduled: graded and rescheduled.
 * - New and missed (or flagged): starts being scheduled.
 * - New and confidently right: left alone, so review time goes to what you miss.
 * Generated questions are scheduled by skill: a fresh variant comes back.
 */
export async function noteQuestionOutcome(question, response) {
  if (!question || !response) return null;
  const answered = response.value !== null && response.value !== undefined && response.value !== '';
  if (!answered) return null;

  const grade = gradeFromOutcome({
    correct: Boolean(response.correct),
    timeMs: response.timeMs || 0,
    flagged: Boolean(response.flagged),
    section: question.section,
  });

  const kind = question.generated ? 'skill' : 'question';
  const ref = question.generated ? question.skill : question.id;
  const id = `${kind[0]}:${ref}`;
  const existing = await db.srsGet(id);

  if (!existing && grade === GRADE.good) return null;

  const item = existing || baseItem(kind, ref, {
    section: question.section,
    domain: question.domain,
    skill: question.skill,
    difficulty: question.difficulty,
  });
  const next = schedule(item, grade, await opts());
  if (question.generated && question.templateId && (!existing || grade === GRADE.again)) next.template = question.templateId;
  await db.srsPut(next);
  return next;
}

/** Applies a review grade to an item and saves it. */
export async function gradeItem(item, grade) {
  const now = Date.now();
  // A missed lesson waits for the next morning rather than a full 24 hours.
  const againDelayMs = item.kind === 'card' ? 10 * 60_000 : item.kind === 'lesson' ? dayStart(now, 1) - now : DAY;
  const next = schedule(item, grade, await opts({ now, againDelayMs }));
  await db.srsPut(next);
  return next;
}

export async function previewFor(item) {
  const againDelayMs = item.kind === 'card' ? 10 * 60_000 : DAY;
  return previewIntervals(item, await opts({ againDelayMs }));
}

export function newCardItem(card) {
  return baseItem('card', card.id, {
    section: card.section,
    domain: card.domain,
    skill: card.skill,
    deck: card.deck,
  });
}

/**
 * How many items to offer now. With `known` (ids of the lessons you have been
 * taught), a missed question whose lesson is not known yet waits (taught.js).
 */
export async function dueCount(now = Date.now(), known = null) {
  const all = await db.srsAll();
  const items = known ? splitHeld(all, known, now).ready : all;
  return items.filter((i) => i.kind !== 'lesson' && i.due <= now).length + dueLessons(items, now).length;
}

/* --------------------------------------------------------- lesson checks */

/** A lesson just learned, with its first check `days` days from now. */
export function newLessonItem(lesson, { now = Date.now(), days = 1 } = {}) {
  return baseItem('lesson', lesson.id, {
    section: lesson.section,
    domain: lesson.domain,
    skill: lesson.skill,
    difficulty: lesson.difficulty,
    created: now,
    // Learning it was the first repetition.
    reps: 1,
    S: LESSON_STABILITY,
    D: initDifficulty(GRADE.good),
    last: now,
    due: dayStart(now, days),
    ivl: days,
  });
}

/** Whether you missed this lesson's last check. */
export const needsRefresh = (item) => item.kind === 'lesson' && item.lastGrade === GRADE.again;

/** When an item was last reviewed; learning a lesson is not a review of it. */
export const lastReviewed = (item) => (item.kind === 'lesson' ? item.history?.at(-1)?.t || 0 : item.last || 0);

/**
 * The lesson checks to offer now: ones that need a refresh first, then the
 * longest overdue, up to what is left of the day's limit.
 */
export function dueLessons(items, now = Date.now()) {
  const lessons = items.filter((i) => i.kind === 'lesson');
  const doneToday = lessons.filter((i) => lastReviewed(i) >= dayStart(now, 0)).length;
  return lessons
    .filter((i) => i.due <= now)
    .sort((a, b) => Number(needsRefresh(b)) - Number(needsRefresh(a)) || a.due - b.due)
    .slice(0, Math.max(0, LESSON_CHECKS_PER_DAY - doneToday));
}

/** New items for learned lessons that have none yet, a few on each coming day. */
export function lessonsToEnroll(learned, items, { now = Date.now() } = {}) {
  const have = new Set(items.map((i) => i.id));
  return learned
    .filter((l) => !have.has(`l:${l.id}`))
    .map((l, i) => newLessonItem(l, { now, days: 1 + Math.floor(i / OLD_LESSONS_PER_DAY) }));
}

/** Puts learned lessons that are not scheduled yet into the rotation. */
export async function enrollLessons(learned) {
  for (const item of lessonsToEnroll(learned, await db.srsAll())) await db.srsPut(item);
}

/* ------------------------------------------------------- flashcard deck */

let deckCache = null;

export async function loadDeck() {
  if (deckCache) return deckCache;
  try {
    const res = await fetch('data/flashcards.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    // Cards are studied as four-choice questions, so one without its choices is left out.
    deckCache = (Array.isArray(data.cards) ? data.cards : [])
      .filter((c) => typeof c.right === 'string' && Array.isArray(c.wrong) && c.wrong.length === 3);
  } catch (error) {
    console.warn('Flashcards unavailable:', error);
    deckCache = [];
  }
  return deckCache;
}

function todayKey(now = Date.now()) {
  const d = new Date(now);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export async function newCardsIntroducedToday() {
  const log = await db.getMeta('newCardsLog', null);
  return log && log.day === todayKey() ? log.count : 0;
}

export async function noteNewCardIntroduced() {
  const count = await newCardsIntroducedToday();
  await db.setMeta('newCardsLog', { day: todayKey(), count: count + 1 });
}

/** Vocabulary words, in the deck of that name, are useful before any lesson. */
export const VOCAB_DECK = 'Words in context';

/**
 * Whether a card is ready for you: with `allowed` (a Set of skills you have
 * been taught), only cards on those skills, plus vocabulary and cards that
 * belong to no skill. A card about trig ratios means nothing before the trig
 * lesson.
 */
export function taughtCard(card, allowed = null) {
  return !allowed || !card.skill || card.deck === VOCAB_DECK || allowed.has(card.skill);
}

/**
 * Cards never studied, in teaching order: decks interleaved round-robin so a
 * sitting mixes grammar, math facts and vocabulary instead of blocking them.
 * `deck` restricts to one deck; `skills` puts cards for those skills first;
 * `allowed` keeps only cards you are ready for (taughtCard).
 */
export async function unseenCards({ deck = null, skills = [], allowed = null } = {}) {
  const [cards, items] = await Promise.all([loadDeck(), db.srsAll()]);
  const seen = new Set(items.filter((i) => i.kind === 'card').map((i) => i.ref));
  const pool = cards.filter((c) => !seen.has(c.id) && (!deck || c.deck === deck) && taughtCard(c, allowed));

  const byDeck = new Map();
  for (const c of pool) {
    if (!byDeck.has(c.deck)) byDeck.set(c.deck, []);
    byDeck.get(c.deck).push(c);
  }
  const ordered = [];
  const queues = [...byDeck.values()];
  while (queues.some((q) => q.length)) {
    for (const q of queues) if (q.length) ordered.push(q.shift());
  }
  if (skills.length) {
    const wanted = new Set(skills);
    ordered.sort((a, b) => Number(wanted.has(b.skill)) - Number(wanted.has(a.skill)));
  }
  return ordered;
}

/* ---------------------------------------------------------------- stats */

/** Counts for the pages. `known` works as in dueCount; `held` counts the misses that wait. */
export async function stats(now = Date.now(), known = null) {
  const [items, cards] = await Promise.all([db.srsAll(), loadDeck()]);
  const out = {
    total: items.length,
    due: 0,
    dueByKind: { question: 0, skill: 0, card: 0, lesson: 0 },
    cardsLearned: 0,
    cardsTotal: cards.length,
    questionsScheduled: 0,
    held: 0,
    meanRetrievability: null,
    dueNextWeek: 0,
  };
  let rSum = 0;
  let rN = 0;
  const lessons = new Set(dueLessons(items, now));
  const held = new Set(known ? splitHeld(items, known, now).held : []);
  out.held = held.size;
  for (const item of items) {
    if (item.kind === 'card') out.cardsLearned += 1;
    else if (item.kind !== 'lesson') out.questionsScheduled += 1;
    if (held.has(item)) {
      // Not offered until its lesson is learned.
    } else if (item.kind === 'lesson' ? lessons.has(item) : item.due <= now) {
      out.due += 1;
      out.dueByKind[item.kind] = (out.dueByKind[item.kind] || 0) + 1;
    } else if (item.due > now && item.due <= now + 7 * DAY) {
      out.dueNextWeek += 1;
    }
    if (item.reps && item.S) {
      rSum += retrievability((now - item.last) / DAY, item.S);
      rN += 1;
    }
  }
  out.meanRetrievability = rN ? rSum / rN : null;
  return out;
}
