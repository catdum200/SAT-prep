/**
 * "What do I know?": sorting answers into what you know, what is shaky and
 * what you don't know yet, from the answer and how well you say you knew it.
 *
 * `response.knew` is 1 to 5, 'guess' (just guessed) or 'none' (don't know
 * this at all, which leaves the answer blank).
 *
 * Kept free of DOM and database code so Node tests can import it.
 */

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

/** The first question for each skill in `pool`, Reading and Writing before Math. */
export function pickCheckQuestions(pool, shuffle) {
  const first = new Map();
  for (const q of pool) if (!first.has(q.skill)) first.set(q.skill, q);
  const picked = [...first.values()];
  return ['rw', 'math'].flatMap((section) => shuffle(picked.filter((q) => q.section === section)));
}
