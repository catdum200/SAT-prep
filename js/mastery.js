/**
 * Per-skill mastery, in the spirit of Khan Academy's skill levels.
 *
 *   0 Not started
 *   1 Attempted   — at least one answer
 *   2 Familiar    — 4+ answers, 60%+ recent accuracy
 *   3 Proficient  — 8+ answers, 75%+ recent accuracy, 2+ medium/hard right
 *   4 Mastered    — 12+ answers, 85%+ recent accuracy, 3+ hard right
 *
 * "Recent" is the last 12 answers for the skill, so a skill can drop a level
 * after a bad run, the way it would on the real test. Blank answers in timed
 * modules are left out: running out of time says little about the skill.
 *
 * DOM-free so tests can run it in Node.
 */

import { ALL_SKILLS } from './framework.js';

export const LEVELS = ['Not started', 'Attempted', 'Familiar', 'Proficient', 'Mastered'];
const RECENT = 12;
const DAY = 86_400_000;

const RULES = [
  null,
  { n: 1, acc: 0, mid: 0, hard: 0 },
  { n: 4, acc: 0.6, mid: 0, hard: 0 },
  { n: 8, acc: 0.75, mid: 2, hard: 0 },
  { n: 12, acc: 0.85, mid: 0, hard: 3 },
];

/**
 * Summary per skill name: counts, accuracy, level, and what the next level needs.
 * Answers given on a lesson page (mode 'lesson') are left out: the method was
 * on screen, so they say little about what you can do on your own. "What do I
 * know?" (mode 'check') is left out too: it asks one question of each type, and
 * getting most of a skill right must not count the types you missed as taught.
 */
export function skillStats(attempts) {
  const bySkill = new Map(ALL_SKILLS.map((s) => [s.skill, []]));
  for (const a of attempts) {
    if (a.answered === false || a.mode === 'lesson' || a.mode === 'check') continue;
    if (!bySkill.has(a.skill)) continue;
    bySkill.get(a.skill).push(a);
  }

  const out = new Map();
  for (const meta of ALL_SKILLS) {
    const list = bySkill.get(meta.skill).sort((a, b) => a.ts - b.ts);
    const recent = list.slice(-RECENT);
    const correct = list.filter((a) => a.correct).length;
    const recentCorrect = recent.filter((a) => a.correct).length;
    const stat = {
      ...meta,
      attempts: list.length,
      correct,
      accuracy: list.length ? correct / list.length : null,
      recentAccuracy: recent.length ? recentCorrect / recent.length : null,
      midHardCorrect: list.filter((a) => a.correct && a.difficulty !== 'easy').length,
      hardCorrect: list.filter((a) => a.correct && a.difficulty === 'hard').length,
      lastTs: list.length ? list[list.length - 1].ts : null,
      science: list.filter((a) => a.context === 'science'),
    };
    stat.level = levelFor(stat);
    stat.needs = needsFor(stat);
    out.set(meta.skill, stat);
  }
  return out;
}

export function levelFor(stat) {
  let level = 0;
  for (let l = 1; l < RULES.length; l++) {
    const r = RULES[l];
    if (stat.attempts >= r.n
      && (stat.recentAccuracy ?? 0) >= r.acc
      && stat.midHardCorrect >= r.mid
      && stat.hardCorrect >= r.hard) {
      level = l;
    } else {
      break;
    }
  }
  return level;
}

/** Plain-language list of what is still missing for the next level. */
export function needsFor(stat) {
  if (stat.level >= 4) return [];
  const r = RULES[stat.level + 1];
  const needs = [];
  if (stat.attempts < r.n) {
    const more = r.n - stat.attempts;
    needs.push(`${more} more ${more === 1 ? 'answer' : 'answers'}`);
  }
  if (r.acc && (stat.recentAccuracy ?? 0) < r.acc) needs.push(`${Math.round(r.acc * 100)}% accuracy on your last ${RECENT}`);
  if (stat.midHardCorrect < r.mid) needs.push(`${r.mid - stat.midHardCorrect} more medium or hard right`);
  if (stat.hardCorrect < r.hard) needs.push(`${r.hard - stat.hardCorrect} more hard right`);
  return needs;
}

/**
 * Ranks skills for "what to study next": the skill's weight on the test times
 * how far it is from mastered, plus a bonus for skills you have not touched in
 * a while (spacing applies to skills, not just cards).
 */
export function rankSkills(stats, { now = Date.now(), section = null, exclude = [] } = {}) {
  const skip = new Set(exclude);
  return [...stats.values()]
    .filter((s) => !skip.has(s.skill) && (!section || s.section === section))
    .map((s) => {
      const gap = 4 - s.level;
      const idleDays = s.lastTs ? (now - s.lastTs) / DAY : 14;
      const staleness = s.level > 0 ? Math.min(idleDays, 14) / 14 : 0;
      return { ...s, priority: s.weight * gap + 0.05 * staleness * (s.level < 4 ? 1 : 0.5) };
    })
    .sort((a, b) => b.priority - a.priority);
}

export function recommendNext(stats, opts = {}) {
  return rankSkills(stats, opts)[0] || null;
}

/**
 * Three or four skills for an interleaved quiz: the weakest skills you have
 * started in one section, topped up with the next unstarted ones. `allowed`
 * (a Set of skill names) limits the quiz to skills you have been taught. One
 * place goes to a skill from `keep`, the ones you know something of from "What
 * do I know?", least recently practised first, so what you know stays fresh.
 */
export function mixedQuizSkills(stats, { section, count = 4, allowed = null, keep = new Set() } = {}) {
  const ok = (s) => !allowed || allowed.has(s.skill);
  const pool = [...stats.values()].filter((s) => s.section === section && ok(s));
  const started = pool.filter((s) => s.level > 0 && s.level < 4)
    .sort((a, b) => a.level - b.level || (a.recentAccuracy ?? 0) - (b.recentAccuracy ?? 0));
  const picked = started.slice(0, count);
  if (picked.length < count) {
    const rest = rankSkills(stats, { section, exclude: picked.map((s) => s.skill) }).filter(ok);
    picked.push(...rest.slice(0, count - picked.length));
  }
  if (picked.length > 1 && !picked.some((s) => keep.has(s.skill))) {
    const warm = pool.filter((s) => keep.has(s.skill)).sort((a, b) => (a.lastTs || 0) - (b.lastTs || 0))[0];
    if (warm) picked.splice(Math.min(picked.length, count - 1), 1, warm);
  }
  return picked.map((s) => s.skill);
}

/**
 * Share of easy, medium and hard questions that suits a skill level. A new
 * skill is mostly easy so the first quiz builds confidence; each level moves
 * the mix up, and near Mastered most questions are hard, since Mastered
 * needs hard ones right (RULES).
 */
const DIFFICULTY_MIX = [
  [0.75, 0.25, 0],
  [0.5, 0.5, 0],
  [0.25, 0.5, 0.25],
  [0, 0.5, 0.5],
  [0, 0.25, 0.75],
];

/** How many easy, medium and hard questions an `n`-question quiz at `level` gets. */
export function difficultyMix(level, n) {
  const shares = DIFFICULTY_MIX[Math.max(0, Math.min(4, Math.round(level) || 0))];
  const raw = shares.map((f) => f * n);
  const counts = raw.map(Math.floor);
  // Largest remainder, so the counts add up to n.
  const order = raw.map((r, i) => ({ i, rest: r - Math.floor(r) })).sort((a, b) => b.rest - a.rest || b.i - a.i);
  for (let k = 0; counts.reduce((a, b) => a + b, 0) < n; k++) counts[order[k % 3].i] += 1;
  return { easy: counts[0], medium: counts[1], hard: counts[2] };
}

/** Section-level summary: mean level and counts per level. */
export function sectionSummary(stats, section) {
  const list = [...stats.values()].filter((s) => s.section === section);
  const counts = [0, 0, 0, 0, 0];
  for (const s of list) counts[s.level] += 1;
  return {
    skills: list.length,
    counts,
    mastered: counts[4],
    meanLevel: list.reduce((n, s) => n + s.level, 0) / (list.length || 1),
  };
}
