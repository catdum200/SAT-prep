/**
 * Question bank: loading, seeding into IndexedDB, and selection.
 *
 * Selection is blueprint-driven — a module is assembled by allocating slots to
 * domains in the published operational proportions, then filling each domain's
 * slots against a difficulty mix. That is what makes weak-area tracking
 * meaningful: a practice module has roughly the domain shape of a real one.
 */

import * as db from './db.js';
import {
  DOMAINS, SECTIONS, DIFFICULTY_RANK, MODULE1_MIX, MODULE2_MIX,
  SPR_TARGET_SHARE, RW_MODULE_PLANS, RW_SKILL_GROUPS,
} from './framework.js';
import { shuffle, makeRng, groupBy } from './util.js';

const BANK_URL = 'data/questions.json';

let cache = null;

/* ------------------------------------------------------------------ seed */

/**
 * Loads `data/questions.json` and writes it into IndexedDB if the stored bank
 * is missing or older. Returns a short report for the boot screen.
 */
let early = null;

/** Starts the download while the page is still opening its storage. */
export function prefetchBank() {
  // no-cache: ask whether it changed, and reuse the browser's copy if not.
  early = fetch(BANK_URL, { cache: 'no-cache' });
  early.catch(() => {}); // seedBank reports it
}

export async function seedBank({ force = false } = {}) {
  const storedVersion = await db.getMeta('bankVersion', 0);
  const storedCount = await db.questionCount();

  let payload;
  let tag = null;
  try {
    const response = await (early || fetch(BANK_URL, { cache: 'no-cache' }));
    early = null;
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    tag = response.headers.get('ETag');
    // The very file already stored: skip reading 1.5 MB of JSON again.
    if (!force && tag && storedCount > 0 && tag === await db.getMeta('bankTag', null)) {
      return { seeded: false, count: storedCount, version: storedVersion };
    }
    payload = await response.json();
  } catch (error) {
    if (storedCount > 0) {
      // Bank is already in IndexedDB; a missing file is not fatal.
      return { seeded: false, count: storedCount, version: storedVersion, offline: true };
    }
    throw new Error(
      `Could not load the question bank from ${BANK_URL}. ` +
      `Serve the folder over http:// (see README) rather than opening index.html directly. (${error.message})`,
    );
  }

  const questions = Array.isArray(payload) ? payload : payload.questions;
  const version = Array.isArray(payload) ? 1 : (payload.version || 1);

  if (!Array.isArray(questions) || !questions.length) {
    throw new Error('The question bank file is empty or malformed.');
  }

  if (!force && storedCount > 0 && storedVersion >= version) {
    await db.setMeta('bankTag', tag);
    return { seeded: false, count: storedCount, version: storedVersion };
  }

  const normalized = questions.map(normalizeQuestion).filter(Boolean);
  await db.replaceQuestions(normalized);
  await db.setMeta('bankVersion', version);
  await db.setMeta('bankSeededAt', Date.now());
  await db.setMeta('bankTag', tag);
  cache = null;

  return { seeded: true, count: normalized.length, version };
}

/** Fills in defaults and drops anything structurally unusable. */
function normalizeQuestion(raw) {
  if (!raw || !raw.id || !raw.section) return null;

  const q = {
    id: String(raw.id),
    section: raw.section,
    domain: raw.domain,
    skill: raw.skill || '',
    difficulty: raw.difficulty || 'medium',
    format: raw.format || (raw.choices ? 'mc' : 'spr'),
    prompt: raw.prompt || '',
    explanation: raw.explanation || '',
  };

  if (raw.stimulus) q.stimulus = raw.stimulus;
  if (raw.stimulusNote) q.stimulusNote = raw.stimulusNote;
  if (raw.table) q.table = raw.table;
  if (raw.figure) q.figure = raw.figure;
  if (raw.distractorNotes) q.distractorNotes = raw.distractorNotes;
  if (raw.answerNote) q.answerNote = raw.answerNote;
  if (raw.context) q.context = raw.context;
  if (raw.blankToken) q.blankToken = raw.blankToken;

  if (q.format === 'mc') {
    if (!Array.isArray(raw.choices) || raw.choices.length !== 4) return null;
    if (!Number.isInteger(raw.answer) || raw.answer < 0 || raw.answer > 3) return null;
    q.choices = raw.choices.map(String);
    q.answer = raw.answer;
  } else {
    const accepted = Array.isArray(raw.acceptedAnswers) ? raw.acceptedAnswers.map(String) : [];
    if (!accepted.length && raw.answerValue === undefined) return null;
    q.acceptedAnswers = accepted;
    q.answerValue = raw.answerValue;
  }

  return q;
}

/* ------------------------------------------------------------------ read */

export async function allQuestions() {
  if (!cache) cache = await db.allQuestions();
  return cache;
}

export function invalidateCache() {
  cache = null;
}

export async function getQuestion(id) {
  return db.getQuestion(id);
}

export async function getQuestions(ids) {
  const rows = await db.getQuestions(ids);
  return rows.filter(Boolean);
}

/** Counts by section, domain, difficulty, and format — drives the filter UI. */
export async function bankStats() {
  const questions = await allQuestions();

  const stats = {
    total: questions.length,
    bySection: {},
    byDomain: {},
    byDifficulty: { easy: 0, medium: 0, hard: 0 },
    byFormat: { mc: 0, spr: 0 },
    byDomainDifficulty: {},
    sprShareOfMath: 0,
  };

  for (const q of questions) {
    stats.bySection[q.section] = (stats.bySection[q.section] || 0) + 1;
    stats.byDomain[q.domain] = (stats.byDomain[q.domain] || 0) + 1;
    if (stats.byDifficulty[q.difficulty] !== undefined) stats.byDifficulty[q.difficulty] += 1;
    if (stats.byFormat[q.format] !== undefined) stats.byFormat[q.format] += 1;

    const key = `${q.domain}|${q.difficulty}`;
    stats.byDomainDifficulty[key] = (stats.byDomainDifficulty[key] || 0) + 1;
  }

  const mathTotal = stats.bySection.math || 0;
  const mathSpr = questions.filter((q) => q.section === 'math' && q.format === 'spr').length;
  stats.sprShareOfMath = mathTotal ? mathSpr / mathTotal : 0;

  return stats;
}

/* ------------------------------------------------------------- selection */

/**
 * Filtered pool for untimed topic practice.
 * `filters` = { sections: [], domains: [], skills: [], difficulties: [],
 *               formats: [], contexts: [] }   (contexts: e.g. ['science'])
 */
export async function selectByFilter(filters = {}, { limit = null, seed } = {}) {
  const questions = await allQuestions();
  const { sections, domains, skills, difficulties, formats, contexts } = filters;

  const pool = questions.filter((q) => {
    if (sections && sections.length && !sections.includes(q.section)) return false;
    if (domains && domains.length && !domains.includes(q.domain)) return false;
    if (difficulties && difficulties.length && !difficulties.includes(q.difficulty)) return false;
    if (formats && formats.length && !formats.includes(q.format)) return false;
    if (skills && skills.length && !skills.includes(q.skill)) return false;
    if (contexts && contexts.length && !contexts.includes(q.context)) return false;
    return true;
  });

  const rng = seed === undefined ? Math.random : makeRng(seed);
  const shuffled = shuffle(pool, rng);
  return limit ? shuffled.slice(0, limit) : shuffled;
}

/**
 * Largest-remainder allocation of `total` slots across weighted domains, so the
 * parts always sum exactly to `total` (naive rounding does not).
 */
function allocate(total, weights) {
  const raw = weights.map((w) => w * total);
  const floors = raw.map(Math.floor);
  let remaining = total - floors.reduce((a, b) => a + b, 0);

  const order = raw
    .map((value, index) => ({ index, frac: value - Math.floor(value) }))
    .sort((a, b) => b.frac - a.frac);

  const out = [...floors];
  let i = 0;
  while (remaining > 0 && order.length) {
    out[order[i % order.length].index] += 1;
    remaining -= 1;
    i += 1;
  }
  return out;
}

/** When each question was last answered: question id -> timestamp. */
async function lastAnswered() {
  const last = new Map();
  try {
    for (const a of await db.allAttempts()) {
      if (a.answered === false) continue;
      last.set(a.questionId, Math.max(last.get(a.questionId) || 0, a.ts || 1));
    }
  } catch {
    // No history to read: treat every question as new.
  }
  return last;
}

/** How many questions of each skill a domain contributes: { skill: count }. */
function skillSlots(section, domain, count, excluded, plan, rng) {
  if (plan) return new Map(domain.skills.map((skill) => [skill, plan[skill] || 0]));

  // Math: as even as possible, counting what an earlier module already used.
  const before = new Map(domain.skills.map((k) => [k, excluded.filter((q) => q.skill === k).length]));
  const slots = new Map(domain.skills.map((k) => [k, 0]));
  for (let i = 0; i < count; i += 1) {
    const [next] = shuffle(domain.skills, rng)
      .sort((x, y) => (before.get(x) + slots.get(x)) - (before.get(y) + slots.get(y)));
    slots.set(next, slots.get(next) + 1);
  }
  return slots;
}

/**
 * Assembles one module to blueprint.
 *
 * Each slot has a skill and a difficulty. It is filled by the question of that
 * skill nearest that difficulty, preferring one you have never answered, then
 * the one you answered longest ago.
 *
 * @param {'rw'|'math'} section
 * @param {object} opts
 *   `mix` — difficulty mix (defaults to the Module 1 mix)
 *   `count` — question count (defaults to the official per-module count)
 *   `exclude` — Set of ids already used elsewhere in this test
 *   `rng` — seeded generator so a module rebuilds identically
 */
export async function buildModule(section, {
  mix = MODULE1_MIX,
  count = SECTIONS[section].questionsPerModule,
  exclude = new Set(),
  rng = Math.random,
} = {}) {
  const sectionPool = (await allQuestions()).filter((q) => q.section === section);
  const seen = await lastAnswered();
  const domains = DOMAINS[section];
  const excluded = sectionPool.filter((q) => exclude.has(q.id));

  let plan = null;
  if (section === 'rw' && count === SECTIONS.rw.questionsPerModule) {
    // The second module gets whichever plan the first did not.
    const hadCrossText = excluded.some((q) => q.skill === 'Cross-Text Connections');
    if (excluded.length) plan = hadCrossText ? RW_MODULE_PLANS.b : RW_MODULE_PLANS.a;
    else plan = rng() < 0.5 ? RW_MODULE_PLANS.a : RW_MODULE_PLANS.b;
  }

  const perDomain = plan
    ? domains.map((d) => d.skills.reduce((n, skill) => n + (plan[skill] || 0), 0))
    : allocate(count, domains.map((d) => d.weight));

  const used = new Set(exclude);
  const picked = [];
  const take = (q) => { picked.push(q); used.add(q.id); };
  const tiers = ['easy', 'medium', 'hard'];

  domains.forEach((domain, i) => {
    const skills = [...skillSlots(section, domain, perDomain[i], excluded, plan, rng)]
      .flatMap(([skill, n]) => Array(n).fill(skill));
    const difficulties = shuffle(
      allocate(perDomain[i], tiers.map((t) => mix[t] || 0)).flatMap((n, t) => Array(n).fill(tiers[t])),
      rng,
    );
    skills.forEach((skill, k) => {
      const want = DIFFICULTY_RANK[difficulties[k]];
      const [best] = shuffle(sectionPool.filter((q) => q.skill === skill && !used.has(q.id)), rng)
        .sort((x, y) => Math.abs(DIFFICULTY_RANK[x.difficulty] - want) - Math.abs(DIFFICULTY_RANK[y.difficulty] - want)
          || (seen.get(x.id) || 0) - (seen.get(y.id) || 0));
      if (best) take(best);
    });
  });

  // If some skill was too thin, top up from the rest of the section.
  if (picked.length < count) {
    const rest = shuffle(sectionPool.filter((q) => !used.has(q.id)), rng);
    rest.slice(0, count - picked.length).forEach(take);
  }

  if (section === 'math') balanceSprShare(picked, sectionPool, used, rng, seen);

  return orderModule(section, picked);
}

/**
 * Nudges the module toward the ~25% student-produced-response share of a real
 * Math module by swapping same-skill, same-difficulty items where possible.
 */
function balanceSprShare(picked, sectionPool, used, rng, seen) {
  const target = Math.round(picked.length * SPR_TARGET_SHARE);
  let current = picked.filter((q) => q.format === 'spr').length;

  const swapIn = (fromFormat, toFormat) => {
    // Rank every possible swap: some skills have no counterpart in the other
    // format, and one you have not answered beats one you have.
    const swaps = [];
    picked.forEach((q, i) => {
      if (q.format !== fromFormat) return;
      for (const c of sectionPool) {
        if (c.format === toFormat && !used.has(c.id) && c.skill === q.skill && c.difficulty === q.difficulty) {
          swaps.push({ i, c });
        }
      }
    });
    const [best] = shuffle(swaps, rng).sort((x, y) => (seen.get(x.c.id) || 0) - (seen.get(y.c.id) || 0));
    if (!best) return false;
    used.delete(picked[best.i].id);
    used.add(best.c.id);
    picked[best.i] = best.c;
    return true;
  };

  while (current < target && swapIn('mc', 'spr')) current += 1;
  while (current > target && swapIn('spr', 'mc')) current -= 1;
}

const RW_GROUP_INDEX = new Map(RW_SKILL_GROUPS.flatMap((skills, i) => skills.map((skill) => [skill, i])));

/**
 * Orders a module the way the real test does.
 *
 * Reading and Writing groups similar question types together, in a fixed order,
 * easiest to hardest inside each group. Math is not grouped, so it just runs
 * roughly easiest to hardest.
 */
function orderModule(section, questions) {
  const rank = (q) => DIFFICULTY_RANK[q.difficulty] || 2;
  const group = (q) => (section === 'rw' ? RW_GROUP_INDEX.get(q.skill) ?? RW_SKILL_GROUPS.length : 0);
  return [...questions].sort((a, b) => group(a) - group(b) || rank(a) - rank(b));
}

/** Module 2 for the given route. See framework.js for how the mixes are set. */
export async function buildModule2(section, route, { exclude = new Set(), rng = Math.random } = {}) {
  return buildModule(section, { mix: MODULE2_MIX[route] || MODULE2_MIX.lower, exclude, rng });
}

/**
 * Whether the bank can supply a given mode without repeating questions.
 * Used to disable modes rather than let them fail halfway through.
 */
export async function capacityReport() {
  const stats = await bankStats();
  const report = {};

  for (const section of ['rw', 'math']) {
    const perModule = SECTIONS[section].questionsPerModule;
    report[section] = {
      total: stats.bySection[section] || 0,
      needForModule: perModule,
      needForSection: perModule * 2,
      canModule: (stats.bySection[section] || 0) >= perModule,
      canSection: (stats.bySection[section] || 0) >= perModule * 2,
    };
  }

  report.canFullTest = report.rw.canSection && report.math.canSection;
  return report;
}
