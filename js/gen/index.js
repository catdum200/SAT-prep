/**
 * Procedurally generated Math practice.
 *
 *   GENERATORS            every template: { id, section, domain, skill, difficulty, format, make(rng) }
 *   skillsWithGenerators  skills that have at least one template
 *   generate(opts)        one question, deterministic for a given seed
 *   generateSet(opts)     an array of varied questions without repeated prompts
 *   regenerate(id)        rebuilds the question with id "gen-<templateId>-<seed>"
 *
 * Questions use the normalized bank shape (see docs/QUESTION_SCHEMA.md), plus
 * `generated`, `templateId`, and a raw `_params` bag so a test (or a curious
 * reader) can recompute the answer independently. Unknown fields are ignored
 * by the UI.
 */

import { makeRng } from '../util.js';
import { Reject, setKeySlot } from './core.js';
import { ALGEBRA } from './algebra.js';
import { ADVANCED } from './advanced.js';
import { DATA } from './data.js';
import { GEOMETRY } from './geometry.js';

const DOMAINS = [
  ['Algebra', ALGEBRA],
  ['Advanced Math', ADVANCED],
  ['Problem-Solving and Data Analysis', DATA],
  ['Geometry and Trigonometry', GEOMETRY],
];

/** The 19 skill names, exactly as the bank and framework.js spell them. */
export const MATH_SKILLS = [
  'Linear equations in 1 variable',
  'Linear equations in 2 variables',
  'Linear functions',
  'Systems of two linear equations in two variables',
  'Linear inequalities in 1 or 2 variables',
  'Equivalent expressions',
  'Nonlinear equations in one variable and systems of equations in two variables',
  'Nonlinear functions',
  'Ratios, rates, proportional relationships, and units',
  'Percentages',
  'One-variable data: distributions and measures of center and spread',
  'Two-variable data: models and scatterplots',
  'Probability and conditional probability',
  'Inference from sample statistics and margin of error',
  'Evaluating statistical claims: observational studies and experiments',
  'Area and volume',
  'Lines, angles, and triangles',
  'Right triangles and trigonometry',
  'Circles',
];

/** Older spellings that may still be stored in a student's saved data. */
const ALIASES = {
  'linear equations in one variable': 'Linear equations in 1 variable',
  'linear equations in two variables': 'Linear equations in 2 variables',
  'linear inequalities in one or two variables': 'Linear inequalities in 1 or 2 variables',
  'nonlinear equations in 1 variable and systems of equations in 2 variables': 'Nonlinear equations in one variable and systems of equations in two variables',
};

const SKILL_BY_KEY = new Map(MATH_SKILLS.map((s) => [s.toLowerCase(), s]));

export function resolveSkill(name) {
  if (!name) return null;
  const key = String(name).trim().toLowerCase();
  return SKILL_BY_KEY.get(key) || ALIASES[key] || null;
}

const DIFFICULTIES = ['easy', 'medium', 'hard'];

/* ------------------------------------------------------------- registry */

const TEMPLATES = []; // raw templates (with check) for tests
const BY_ID = new Map();
const MAX_ATTEMPTS = 80;
// Draws that may be rejected only because the key cannot take the chosen slot.
const SLOT_ATTEMPTS = 50;

function build(tpl, domain, seed) {
  const rng = makeRng(seed);
  // Where the key goes among sorted numeric choices: picked once per seed from
  // its own stream, so A, B, C and D are equally likely for every template.
  const slot = Math.floor(makeRng((seed ^ 0x5bd1e995) >>> 0)() * 4);
  try {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      setKeySlot(attempt < SLOT_ATTEMPTS ? slot : null);
      let out;
      try {
        out = tpl.make(rng);
      } catch (e) {
        if (e instanceof Reject) continue;
        throw e;
      }
      return finish(tpl, domain, seed, out);
    }
  } finally {
    setKeySlot(null);
  }
  throw new Error(`generator ${tpl.id} found no valid draw for seed ${seed}`);
}

function finish(tpl, domain, seed, out) {
  const { _sortedNumeric, _slots, ...rest } = out;
  const q = {
    id: `gen-${tpl.id}-${seed}`,
    section: 'math',
    domain,
    skill: tpl.skill,
    difficulty: tpl.difficulty,
    format: tpl.format,
    ...rest,
    generated: true,
    templateId: tpl.id,
  };
  return q;
}

export const GENERATORS = [];

for (const [domain, list] of DOMAINS) {
  for (const tpl of list) {
    if (!MATH_SKILLS.includes(tpl.skill)) throw new Error(`template ${tpl.id}: unknown skill "${tpl.skill}"`);
    if (!DIFFICULTIES.includes(tpl.difficulty)) throw new Error(`template ${tpl.id}: bad difficulty`);
    if (BY_ID.has(tpl.id)) throw new Error(`duplicate template id ${tpl.id}`);
    TEMPLATES.push({ ...tpl, domain });
    BY_ID.set(tpl.id, { tpl, domain });
    GENERATORS.push({
      id: tpl.id,
      section: 'math',
      domain,
      skill: tpl.skill,
      difficulty: tpl.difficulty,
      format: tpl.format,
      lesson: tpl.lesson || null,
      make: (rng) => tpl.make(rng),
    });
  }
}

/** Raw templates including their independent `check` functions (used by tests). */
export const TEMPLATE_CHECKS = new Map(TEMPLATES.map((t) => [t.id, t.check]));

export function skillsWithGenerators() {
  const have = new Set(GENERATORS.map((g) => g.skill));
  return MATH_SKILLS.filter((s) => have.has(s));
}

/* ------------------------------------------------------------- helpers */

function toSeed(seed) {
  if (seed === undefined || seed === null) return Math.floor(Math.random() * 0x7fffffff);
  if (typeof seed === 'number' && Number.isFinite(seed)) return Math.abs(Math.trunc(seed)) >>> 0;
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function candidates(skillNames, difficulty, templates = null) {
  const set = new Set(skillNames);
  const bySkill = GENERATORS.filter((g) => set.has(g.skill) && (!templates || templates.has(g.id)));
  if (!difficulty) return bySkill;
  const exact = bySkill.filter((g) => g.difficulty === difficulty);
  return exact.length ? exact : bySkill;
}

function pickIndex(rng, n) {
  return Math.floor(rng() * n);
}

/* -------------------------------------------------------------- public */

/**
 * One question. With templateId the template is used as is; otherwise one is
 * chosen from the skill (and difficulty, falling back to any difficulty when
 * the skill has none at that level). Returns null when nothing matches.
 */
export function generate({ skill, difficulty, templateId, seed } = {}) {
  const s = toSeed(seed);
  let entry = null;
  if (templateId) {
    entry = BY_ID.get(templateId);
    if (!entry) throw new Error(`unknown template ${templateId}`);
  } else {
    const names = skill ? [resolveSkill(skill)].filter(Boolean) : skillsWithGenerators();
    const pool = candidates(names, difficulty);
    if (!pool.length) return null;
    const pickRng = makeRng((s ^ 0x9e3779b9) >>> 0);
    entry = BY_ID.get(pool[pickIndex(pickRng, pool.length)].id);
  }
  return build(entry.tpl, entry.domain, s);
}

/** Rebuilds a question from its id ("gen-<templateId>-<seed>"), or null. */
export function regenerate(id) {
  const mt = /^gen-(.+)-(\d+)$/.exec(String(id || ''));
  if (!mt || !BY_ID.has(mt[1])) return null;
  return generate({ templateId: mt[1], seed: Number(mt[2]) });
}

/**
 * A set of `count` questions. `skills` (or the single `skill`) limits the
 * topics; an empty or missing list means every skill with a generator, and a
 * null difficulty means a mix. `templates` (ids) limits it to those kinds of
 * question. Templates rotate so consecutive questions differ, and no two
 * questions share a prompt.
 */
/**
 * What makes two generated questions "the same" for a practice set: the
 * prompt plus any table or figure, since some templates (read a graph, read a
 * scatterplot) share one prompt and differ only in the picture.
 */
export function questionSig(q) {
  return `${q.prompt}|${q.table ? JSON.stringify(q.table.rows) : ''}|${q.figure ? JSON.stringify(q.figure) : ''}`;
}

export function generateSet({ skill, skills, difficulty, templates = null, count = 10, seed } = {}) {
  const base = toSeed(seed);
  const rng = makeRng(base);
  let names = [];
  if (Array.isArray(skills) && skills.length) names = skills;
  else if (skill) names = [skill];
  names = names.map(resolveSkill).filter(Boolean);
  if (!names.length && (skill || (Array.isArray(skills) && skills.length))) return [];
  if (!names.length) names = skillsWithGenerators();

  const pool = candidates(names, difficulty, templates && new Set(templates));
  if (!pool.length) return [];

  // Group by skill, shuffle within each group, then rotate through the skills.
  const groups = new Map();
  for (const g of pool) {
    if (!groups.has(g.skill)) groups.set(g.skill, []);
    groups.get(g.skill).push(g);
  }
  const shuffled = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = pickIndex(rng, i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const order = shuffled([...groups.keys()]);
  const queues = new Map(order.map((k) => [k, shuffled(groups.get(k))]));
  const cursor = new Map(order.map((k) => [k, 0]));

  const out = [];
  const seen = new Set();
  const limit = Math.max(1, Math.min(200, Math.trunc(count) || 0));
  let skillTurn = 0;
  for (let tries = 0; out.length < limit && tries < limit * 25; tries += 1) {
    const key = order[skillTurn % order.length];
    skillTurn += 1;
    const queue = queues.get(key);
    const g = queue[cursor.get(key) % queue.length];
    cursor.set(key, cursor.get(key) + 1);
    const qSeed = Math.floor(rng() * 0x7fffffff);
    const q = generate({ templateId: g.id, seed: qSeed });
    const sig = questionSig(q);
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push(q);
  }
  return out;
}
