/**
 * "What do I know?": sorting answers into what you know, what is shaky and
 * what you don't know yet, from the answer and how well you say you knew it.
 *
 * `response.knew` is 1 to 5, 'guess' (just guessed) or 'none' (don't know
 * this at all, which leaves the answer blank).
 *
 * Kept free of DOM and database code so Node tests can import it.
 */

import { lessonsForQuestion } from './taught.js';

export const KNEW_SCALE = [1, 2, 3, 4, 5];

export const hasAnswer = (r) => Boolean(r) && r.value !== null && r.value !== undefined && r.value !== '';

/** Answered, or given up on: "I don't know this at all" is a miss, not a blank. */
export const isAttempted = (r) => hasAnswer(r) || r?.knew === 'none';

/** Whether you are finished with a question: said how well you knew it. */
export const isRated = (r) => Boolean(r) && (r.knew === 'none' || (hasAnswer(r) && Boolean(r.knew)));

/** 'know', 'shaky', 'dont' or 'skipped'. */
export function verdict(r) {
  if (r?.knew === 'none') return 'dont';
  if (!hasAnswer(r)) return 'skipped';
  if (!r.correct || r.knew === 'guess') return 'dont';
  return r.knew >= 4 ? 'know' : 'shaky';
}

/** Wrong, though you were sure: the most useful kind of miss to look at. */
export const wasSure = (r) => hasAnswer(r) && !r.correct && r.knew >= 4;

/** Entries ({ response }) by verdict; misses you were sure about come first. */
export function sortEntries(entries) {
  const groups = { know: [], shaky: [], dont: [], skipped: [] };
  for (const e of entries) groups[verdict(e.response)].push(e);
  groups.dont.sort((a, b) => wasSure(b.response) - wasSure(a.response));
  return groups;
}

/**
 * The response as the review scheduler should see it: "don't know" is a miss
 * rather than a blank, and right without really knowing it is unsure.
 */
export function reviewOutcome(r) {
  if (!r?.knew) return r;
  if (r.knew === 'none') return { ...r, value: 'none', correct: false };
  return r.knew === 'guess' || r.knew <= 2 ? { ...r, flagged: true } : r;
}

/**
 * What your tests say about each lesson, from every answer you have given:
 *   verdicts  Map of lesson id to 'know', 'shaky' or 'dont' (latest test wins)
 *   passed    ids of the lessons you know without being taught, plus a skill's
 *             basics once you know at least half of its types that were asked
 *   ts        when the latest test was finished, or 0
 *
 * One right answer is thin proof, so missing the same type later, in any quiz,
 * turns "know" or "shaky" into "don't know".
 */
export function checkResults(attempts, lessons) {
  const verdicts = new Map();
  let ts = 0;
  const inOrder = attempts
    .filter((a) => a.answered !== false && a.mode !== 'lesson')
    .sort((a, b) => (a.ts || 0) - (b.ts || 0));
  for (const a of inOrder) {
    const test = a.mode === 'check';
    if (test) ts = a.ts || 0;
    if (!test && a.correct) continue;
    for (const id of lessonsForQuestion({ id: a.questionId })) {
      if (test) verdicts.set(id, verdict({ value: true, correct: a.correct, knew: a.knew }));
      else if (verdicts.has(id)) verdicts.set(id, 'dont');
    }
  }
  const passed = new Set([...verdicts].filter(([, v]) => v === 'know').map(([id]) => id));
  for (const basics of lessons.filter((l) => l.kind === 'basics')) {
    const asked = lessons.filter((l) => l.skill === basics.skill && l.kind !== 'basics' && verdicts.has(l.id));
    if (asked.length && asked.filter((l) => passed.has(l.id)).length * 2 >= asked.length) passed.add(basics.id);
  }
  return { verdicts, passed, ts };
}

/**
 * One question of each type: the first in `pool` that needs that lesson and no
 * other. `missing` lists the types the pool has no such question for.
 */
export function pickCheckQuestions(types, pool) {
  const first = new Map();
  for (const q of pool) {
    const need = lessonsForQuestion(q);
    if (need.length === 1 && !first.has(need[0])) first.set(need[0], q);
  }
  return {
    picked: types.filter((t) => first.has(t.id)).map((t) => first.get(t.id)),
    missing: types.filter((t) => !first.has(t.id)),
  };
}
