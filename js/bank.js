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
  SPR_TARGET_SHARE, domainOrderIndex,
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

/**
 * Draws `n` questions from `pool` following `mix` (difficulty → share).
 *
 * When a difficulty tier runs dry it borrows from the nearest available tier
 * rather than returning a short module — a thin bucket should degrade the mix,
 * not break the mode.
 */
function drawWithMix(pool, n, mix, rng, used) {
  const byDifficulty = groupBy(pool.filter((q) => !used.has(q.id)), (q) => q.difficulty);
  for (const [key, list] of byDifficulty) byDifficulty.set(key, shuffle(list, rng));

  const tiers = ['easy', 'medium', 'hard'];
  const wanted = allocate(n, tiers.map((t) => mix[t] || 0));

  const picked = [];

  tiers.forEach((tier, i) => {
    const list = byDifficulty.get(tier) || [];
    for (let k = 0; k < wanted[i] && list.length; k += 1) {
      const q = list.shift();
      picked.push(q);
      used.add(q.id);
    }
  });

  // Backfill from whatever is left, nearest difficulty first.
  if (picked.length < n) {
    const shortfall = n - picked.length;
    const leftovers = tiers
      .flatMap((t) => byDifficulty.get(t) || [])
      .filter((q) => !used.has(q.id));
    for (const q of shuffle(leftovers, rng).slice(0, shortfall)) {
      picked.push(q);
      used.add(q.id);
    }
  }

  return picked;
}

/**
 * Assembles one module to blueprint.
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
  const questions = await allQuestions();
  const sectionPool = questions.filter((q) => q.section === section);
  const domains = DOMAINS[section];

  const slots = allocate(count, domains.map((d) => d.weight));
  const used = new Set(exclude);
  const picked = [];

  domains.forEach((domain, i) => {
    const pool = sectionPool.filter((q) => q.domain === domain.name);
    picked.push(...drawWithMix(pool, slots[i], mix, rng, used));
  });

  // If some domain was too thin, top up from the rest of the section.
  if (picked.length < count) {
    const rest = sectionPool.filter((q) => !used.has(q.id));
    for (const q of shuffle(rest, rng).slice(0, count - picked.length)) {
      picked.push(q);
      used.add(q.id);
    }
  }

  if (section === 'math') balanceSprShare(picked, sectionPool, used, rng);

  return orderModule(section, picked);
}

/**
 * Nudges the module toward the ~25% student-produced-response share of a real
 * Math module by swapping same-domain, same-difficulty items where possible.
 */
function balanceSprShare(picked, sectionPool, used, rng) {
  const target = Math.round(picked.length * SPR_TARGET_SHARE);
  let current = picked.filter((q) => q.format === 'spr').length;
  if (current === target) return;

  const swapIn = (fromFormat, toFormat) => {
    // Try every candidate, not just the first: a given domain/difficulty pair
    // may have no counterpart in the other format, and giving up on the first
    // miss would leave the module short of the target share.
    const candidates = shuffle(
      picked.map((q, i) => ({ q, i })).filter(({ q }) => q.format === fromFormat),
      rng,
    );

    for (const { q: current, i } of candidates) {
      const replacement = shuffle(
        sectionPool.filter((c) => c.format === toFormat
          && !used.has(c.id)
          && c.domain === current.domain
          && c.difficulty === current.difficulty),
        rng,
      )[0];

      if (replacement) {
        used.delete(current.id);
        used.add(replacement.id);
        picked[i] = replacement;
        return true;
      }
    }
    return false;
  };

  let guard = 0;
  while (current < target && guard < 40) {
    if (!swapIn('mc', 'spr')) break;
    current += 1;
    guard += 1;
  }
  while (current > target && guard < 40) {
    if (!swapIn('spr', 'mc')) break;
    current -= 1;
    guard += 1;
  }
}

/**
 * Orders a module the way the real test does.
 *
 * Reading and Writing groups by domain — Craft and Structure, then Information
 * and Ideas, then Standard English Conventions, then Expression of Ideas — and
 * runs easiest to hardest inside each group. Math is not domain-grouped, so it
 * just runs roughly easiest to hardest.
 */
function orderModule(section, questions) {
  if (section === 'rw') {
    return [...questions].sort((a, b) => {
      const domainDelta = domainOrderIndex('rw', a.domain) - domainOrderIndex('rw', b.domain);
      if (domainDelta !== 0) return domainDelta;
      return (DIFFICULTY_RANK[a.difficulty] || 2) - (DIFFICULTY_RANK[b.difficulty] || 2);
    });
  }
  return [...questions].sort(
    (a, b) => (DIFFICULTY_RANK[a.difficulty] || 2) - (DIFFICULTY_RANK[b.difficulty] || 2),
  );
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
