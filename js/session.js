/**
 * Practice session engine.
 *
 * A session is a list of stages. Untimed topic practice has one stage; a full
 * test has six (two R&W modules, a break, two Math modules, plus routing steps
 * in adaptive mode). The engine owns question order, responses, timing, and
 * persistence; views read from it and call into it, but never hold state of
 * their own.
 *
 * Every mutation persists to IndexedDB, so closing the tab mid-module and
 * coming back resumes where you were.
 */

import * as db from './db.js';
import * as bank from './bank.js';
import * as srs from './srs.js';
import { SECTIONS, BREAK_MINUTES, MODULE1_MIX, PRACTICE_MODES, SCORED_MODES } from './framework.js';
import { routeFromModule1 } from './adaptive.js';
import { buildScoreReport } from './scoring.js';
import { makeId, makeRng, randomSeed, shuffle } from './util.js';
import { difficultyMix } from './mastery.js';
import { hasAnswer, isAttempted, pickCheckQuestions, reviewOutcome } from './check.js';
import { isTaught, knownTemplates, lessonsForQuestion, lessonTemplates, questionTypes } from './taught.js';

export const STAGE = {
  module: 'module',
  break: 'break',
  route: 'route',
};

/* --------------------------------------------------------- answer checks */

/**
 * Normalizes a student-produced response the way the real test's entry rules
 * imply: strip whitespace and a leading `+`, accept unicode minus, accept a
 * fraction or a decimal, and treat a trailing `%` as invalid rather than
 * silently dividing by 100.
 */
export function parseSprInput(raw) {
  if (raw === null || raw === undefined) return { ok: false, reason: 'empty' };

  const text = String(raw).trim().replace(/\s+/g, '').replace(/−/g, '-');
  if (!text) return { ok: false, reason: 'empty' };

  if (text.includes('%')) return { ok: false, reason: 'percent' };
  if (text.includes(',')) return { ok: false, reason: 'comma' };
  if (/\d\s+\d+\//.test(String(raw).trim())) return { ok: false, reason: 'mixed' };

  // Bluebook allows 5 characters, or 6 when the answer is negative.
  const limit = text.startsWith('-') ? 6 : 5;
  const overLimit = text.length > limit;

  const fraction = /^(-?\d+)\/(\d+)$/.exec(text);
  if (fraction) {
    const denominator = Number(fraction[2]);
    if (denominator === 0) return { ok: false, reason: 'divzero' };
    return { ok: true, value: Number(fraction[1]) / denominator, text, overLimit, form: 'fraction' };
  }

  if (/^-?(\d+\.?\d*|\.\d+)$/.test(text)) {
    return { ok: true, value: Number(text), text, overLimit, form: 'decimal' };
  }

  return { ok: false, reason: 'format' };
}

/**
 * Grades an SPR answer.
 *
 * Accepts any entry that evaluates to the credited value, which is how the real
 * test grades it — 3.5, 7/2, and 3.50 are all the same answer. A repeating
 * decimal is credited when it is correct to the entry width (0.666 or .6667 for
 * 2/3), matching the published truncation-or-rounding rule.
 */
export function gradeSpr(question, raw) {
  const parsed = parseSprInput(raw);
  if (!parsed.ok) return { correct: false, parsed };

  const accepted = question.acceptedAnswers || [];
  const normalizedText = parsed.text.replace(/^\+/, '');
  if (accepted.some((a) => String(a).trim().replace(/\s+/g, '').replace(/−/g, '-') === normalizedText)) {
    return { correct: true, parsed };
  }

  const target = Number(question.answerValue);
  if (!Number.isFinite(target)) return { correct: false, parsed };

  if (Math.abs(parsed.value - target) < 1e-9) return { correct: true, parsed };

  // Truncated or rounded repeating decimals, to the width the entry allows.
  if (parsed.form === 'decimal' && !Number.isInteger(target)) {
    const digits = (parsed.text.split('.')[1] || '').length;
    if (digits >= 3) {
      const factor = 10 ** digits;
      const truncated = Math.trunc(target * factor) / factor;
      const rounded = Math.round(target * factor) / factor;
      if (Math.abs(parsed.value - truncated) < 1e-9 || Math.abs(parsed.value - rounded) < 1e-9) {
        return { correct: true, parsed };
      }
    }
  }

  return { correct: false, parsed };
}

export function gradeQuestion(question, response) {
  if (question.format === 'spr') return gradeSpr(question, response);
  return { correct: Number(response) === question.answer };
}

/* ----------------------------------------------------------- construction */

/**
 * Builds a new session.
 *
 * @param {object} config
 *   `mode` — any key of PRACTICE_MODES
 *   `section` — for single-module mode, and optional for a check
 *   `filters` — for topic mode
 *   `skills` — skill names for skill / mixed / drill modes
 *   `difficulty` — optional single difficulty for skill quizzes and drills
 *   `questionIds`, `genSkills` — what is due, for review mode
 *   `genTemplates` — { skill: template id } for due generated questions, so the
 *     same kind of question comes back
 *   `known` — ids of the lessons you have been taught: quizzes keep to them
 *   `weak` — known lessons you keep missing, which get extra questions
 *   `warm` — lessons you know from "What do I know?", kept fresh in mixed quizzes
 *   `limit` — question cap for untimed modes
 *   `immediateFeedback` — show the explanation after each answer
 *   `withBreak` — include the 10-minute break in a full-length run
 */
export async function createSession(config) {
  const seed = config.seed ?? randomSeed();
  const rng = makeRng(seed);

  const session = {
    id: makeId('s'),
    mode: config.mode,
    seed,
    config: {
      section: config.section || null,
      filters: config.filters || null,
      limit: config.limit || null,
      skills: config.skills || null,
      difficulty: config.difficulty || null,
      level: Number.isInteger(config.level) ? config.level : null,
      immediateFeedback: config.immediateFeedback ?? !(PRACTICE_MODES[config.mode]?.timed || PRACTICE_MODES[config.mode]?.test),
      withBreak: config.withBreak ?? true,
      toolsEnabled: config.toolsEnabled ?? true,
    },
    stages: [],
    stageIndex: 0,
    responses: {},
    stageState: {},
    routes: {},
    status: 'active',
    startedAt: Date.now(),
    finishedAt: null,
  };

  const used = new Set();

  const addModule = (section, moduleNumber, questions, { timed = true } = {}) => {
    const stage = {
      id: `${section}-m${moduleNumber}`,
      kind: STAGE.module,
      section,
      moduleNumber,
      questionIds: questions.map((q) => q.id),
      durationMs: timed ? SECTIONS[section].minutesPerModule * 60_000 : null,
      label: `${SECTIONS[section].name} — Module ${moduleNumber}`,
    };
    session.stages.push(stage);
    for (const q of questions) used.add(q.id);
    return stage;
  };

  if (PRACTICE_MODES[config.mode] && !PRACTICE_MODES[config.mode].timed) {
    const { questions, generated } = await buildUntimedSet(config, seed, rng);
    if (!questions.length) {
      throw new Error(config.known && config.mode !== 'topic'
        ? 'Nothing here is on a lesson you have learned yet. Learn the next one first.'
        : 'No questions match those settings.');
    }
    if (generated.length) {
      session.generated = Object.fromEntries(generated.map((q) => [q.id, q]));
    }
    session.stages.push({
      id: 'practice',
      kind: STAGE.module,
      section: questions[0].section,
      moduleNumber: null,
      questionIds: questions.map((q) => q.id),
      durationMs: null,
      label: PRACTICE_MODES[config.mode].name,
      mixedSections: new Set(questions.map((q) => q.section)).size > 1,
    });
  } else if (config.mode === PRACTICE_MODES.module.id) {
    const section = config.section || 'rw';
    const questions = await bank.buildModule(section, { mix: MODULE1_MIX, exclude: used, rng });
    addModule(section, 1, questions);
  } else {
    // Full-length: both sections, two modules each, with an optional break.
    // Adaptive mode inserts a routing stage after each Module 1; the plain
    // full test builds both modules from the same mixed pool instead.
    const adaptive = config.mode === PRACTICE_MODES.adaptive.id;

    for (const section of ['rw', 'math']) {
      if (section === 'math' && session.config.withBreak) {
        session.stages.push({
          id: 'break',
          kind: STAGE.break,
          durationMs: BREAK_MINUTES * 60_000,
          label: 'Break',
        });
      }

      const module1 = await bank.buildModule(section, { mix: MODULE1_MIX, exclude: used, rng });
      addModule(section, 1, module1);

      if (adaptive) {
        session.stages.push({
          id: `${section}-route`,
          kind: STAGE.route,
          section,
          label: `${SECTIONS[section].name} — routing`,
        });
        // Module 2 is built when the route is known; see advanceStage().
        session.stages.push({
          id: `${section}-m2`,
          kind: STAGE.module,
          section,
          moduleNumber: 2,
          questionIds: null,
          pending: true,
          durationMs: SECTIONS[section].minutesPerModule * 60_000,
          label: `${SECTIONS[section].name} — Module 2`,
        });
      } else {
        const module2 = await bank.buildModule(section, { mix: MODULE1_MIX, exclude: used, rng });
        addModule(section, 2, module2);
      }
    }
  }

  await db.saveSession(serialize(session));
  return session;
}

/* ------------------------------------------------------- untimed sets */

const DEFAULT_LIMIT = { topic: 20, skill: 5, mixed: 10, science: 10, drill: 10, review: 20 };
const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'];

/**
 * Picks the questions for an untimed mode. Returns bank questions plus any
 * generated ones (which the caller stores on the session).
 */
async function buildUntimedSet(config, seed, rng) {
  const mode = config.mode;
  const limit = config.limit || DEFAULT_LIMIT[mode] || 20;

  if (mode === 'review') {
    const fromBank = await bank.getQuestions(config.questionIds || []);
    const byId = new Map(fromBank.map((q) => [q.id, q]));
    const due = (config.questionIds || []).map((id) => byId.get(id)).filter(Boolean);
    const generated = [];
    const known = config.known ? knownTemplates(config.known) : null;
    for (const [i, skill] of (config.genSkills || []).entries()) {
      const own = config.genTemplates?.[skill];
      generated.push(...await generateQuestions({ skill, templates: own ? [own] : known, count: 1, seed: seed + i }));
    }
    // Mix the two kinds so review is interleaved rather than blocked.
    const questions = shuffle([...due, ...generated], rng).slice(0, limit);
    const kept = new Set(questions.map((q) => q.id));
    return { questions, generated: generated.filter((q) => kept.has(q.id)) };
  }

  if (mode === 'check') {
    // One question of each type, taught or not: medium ones you have not seen come first.
    const types = questionTypes().filter((t) => !config.section || t.section === config.section);
    const all = await bank.selectByFilter({}, { seed });
    const pool = await preferUnseen(all, (q) => Math.abs(DIFFICULTY_ORDER.indexOf(q.difficulty) - 1));
    const { picked, missing } = pickCheckQuestions(types, pool);
    const generated = [];
    for (const [i, t] of missing.entries()) {
      const templates = lessonTemplates(t.id).map((g) => g.id);
      generated.push(...await generateQuestions({ skill: t.skill, templates, count: 1, seed: seed + i }));
    }
    const questions = ['rw', 'math'].flatMap((section) => shuffle([...picked, ...generated].filter((q) => q.section === section), rng));
    return { questions, generated };
  }

  if (config.known && mode !== 'topic') return buildTaughtSet(config, limit, seed, rng);

  if (mode === 'drill') {
    const generated = await generateQuestions({
      skills: config.skills || [],
      difficulty: config.difficulty || null,
      count: limit,
      seed,
    });
    return { questions: generated, generated };
  }

  const filters = { ...(config.filters || {}) };
  if (config.skills?.length) filters.skills = config.skills;
  if (mode === 'science') filters.contexts = ['science'];
  if (config.difficulty) filters.difficulties = [config.difficulty];

  // With skill levels ({ skill: level }), questions that suit each skill's level come first.
  const levels = config.levels || null;
  const fit = levels
    ? (q) => Math.abs(DIFFICULTY_ORDER.indexOf(q.difficulty) - levelTarget(levels[q.skill] ?? 0))
    : null;
  const pool = await preferUnseen(await bank.selectByFilter(filters, { seed }), fit);

  if (mode === 'skill' && Number.isInteger(config.level) && !config.difficulty) {
    // Matched to your level: mostly easy on a new skill, mostly hard near Mastered.
    const { picked, generated } = await levelMatched(pool, difficultyMix(config.level, limit), config.skills, seed);
    const questions = [...picked, ...generated]
      .sort((a, b) => DIFFICULTY_ORDER.indexOf(a.difficulty) - DIFFICULTY_ORDER.indexOf(b.difficulty));
    return { questions, generated };
  }

  if (mode === 'skill') {
    // A short ramp: spread across difficulties, then easiest first.
    const picked = roundRobin(pool, (q) => q.difficulty, ['medium', 'hard', 'easy'], limit);
    let generated = [];
    if (picked.length < limit && config.skills?.length === 1) {
      generated = await generateQuestions({
        skill: config.skills[0],
        difficulty: config.difficulty || null,
        count: limit - picked.length,
        seed,
      });
    }
    const questions = [...picked, ...generated]
      .sort((a, b) => DIFFICULTY_ORDER.indexOf(a.difficulty) - DIFFICULTY_ORDER.indexOf(b.difficulty));
    return { questions, generated };
  }

  if (mode === 'mixed' || mode === 'science') {
    // Even coverage across skills, then shuffled so the order is not predictable.
    const picked = roundRobin(pool, (q) => q.skill, null, limit);
    return { questions: shuffle(picked, rng), generated: [] };
  }

  return { questions: pool.slice(0, limit), generated: [] };
}

/** Share of a mixed quiz kept for lessons you knew in "What do I know?". */
const WARM_SHARE = 1 / 4;
/** Extra questions a missed lesson gets in one quiz. */
const EXTRA_PER_LESSON = 3;

/**
 * A quiz on lessons you have been taught (`config.known`), in this order:
 *  1. up to half of it on lessons you keep missing (`config.weak`), then, in a
 *     mixed quiz, a quarter on lessons you know already (`config.warm`);
 *  2. questions you have not seen, chosen the way the mode asks, with freshly
 *     generated Math ones where the bank has no more;
 *  3. only then, questions you have seen;
 *  4. for a set on one difficulty, other difficulties if that is still short.
 */
async function buildTaughtSet(config, limit, seed, rng) {
  const { mode, known } = config;
  const weak = config.weak || [];
  const skills = config.skills || [];
  const levels = config.levels || null;
  const seen = new Set((await db.allAttempts().catch(() => [])).map((a) => a.questionId));
  const { questionSig } = await import('./gen/index.js');

  const fit = levels
    ? (q) => Math.abs(DIFFICULTY_ORDER.indexOf(q.difficulty) - levelTarget(levels[q.skill] ?? 0))
    : null;
  const bankPool = async (difficulty) => {
    if (mode === 'drill') return [];
    const filters = { ...(config.filters || {}) };
    if (skills.length) filters.skills = skills;
    if (mode === 'science') filters.contexts = ['science'];
    if (difficulty) filters.difficulties = [difficulty];
    const pool = await bank.selectByFilter(filters, { seed });
    return preferUnseen(pool.filter((q) => isTaught(q, known)), fit);
  };
  // The generators have no science context to ask for.
  const templatesAt = (difficulty) => (mode === 'science' ? [] : [...known].flatMap(lessonTemplates))
    .filter((g) => (!skills.length || skills.includes(g.skill)) && (!difficulty || g.difficulty === difficulty));

  let difficulty = config.difficulty || null;
  let pool = await bankPool(difficulty);
  let templates = templatesAt(difficulty);
  if (difficulty && !pool.length && !templates.length) {
    difficulty = null;
    pool = await bankPool(null);
    templates = templatesAt(null);
  }

  const picks = [];
  const have = new Set();
  const add = (list, max = limit) => {
    for (const q of list) {
      const key = q.generated ? questionSig(q) : q.id;
      if (picks.length >= max || have.has(key)) continue;
      have.add(key);
      picks.push(q);
    }
  };
  const left = () => limit - picks.length;
  const unseen = () => pool.filter((q) => !seen.has(q.id) && !have.has(q.id));
  // Asks for spares, since a new one can match one already picked.
  const fresh = (from, count, options = {}) => (from.length && count > 0
    ? generateQuestions({ skills: [...new Set(from.map((g) => g.skill))], templates: from.map((g) => g.id), count: count + picks.length, ...options })
    : []);

  /* 1: lessons you keep missing, taking turns */
  const extra = [];
  for (const [i, id] of weak.entries()) {
    if (extra.length >= limit / 2) break;
    const own = unseen().filter((q) => lessonsForQuestion(q).includes(id)).slice(0, EXTRA_PER_LESSON);
    const made = await fresh(templates.filter((g) => lessonTemplates(id).includes(g)), EXTRA_PER_LESSON - own.length, { seed: seed + 101 + i });
    if (own.length + made.length) extra.push([...own, ...made].slice(0, EXTRA_PER_LESSON));
  }
  for (let turn = 0; turn < EXTRA_PER_LESSON; turn += 1) {
    add(extra.map((list) => list[turn]).filter(Boolean), Math.floor(limit / 2));
  }

  if (mode === 'mixed') {
    const most = picks.length + Math.round(limit * WARM_SHARE);
    const warm = shuffle((config.warm || []).filter((id) => !weak.includes(id)), rng);
    for (const [i, id] of warm.entries()) {
      if (picks.length >= most) break;
      const own = unseen().filter((q) => lessonsForQuestion(q).includes(id));
      add(own.length ? own.slice(0, 1)
        : (await fresh(templates.filter((g) => lessonTemplates(id).includes(g)), 1, { seed: seed + 201 + i })).slice(0, 1), most);
    }
  }

  /* 2: the rest of the quiz */
  if (mode === 'skill' && Number.isInteger(config.level) && !difficulty) {
    const want = difficultyMix(config.level, limit);
    for (const q of picks) {
      const d = [q.difficulty, ...NEAREST[q.difficulty]].find((x) => want[x] > 0);
      if (d) want[d] -= 1;
    }
    const { picked, generated } = await levelMatched(unseen(), want, skills, seed, templates.map((g) => g.id));
    add([...picked, ...generated]);
  } else if (mode === 'skill') {
    add(roundRobin(unseen(), (q) => q.difficulty, ['medium', 'hard', 'easy'], left()));
  } else if (mode === 'mixed' || mode === 'science') {
    // An even share for each skill, so one with few questions is not crowded out.
    const rest = unseen();
    const names = [...new Set([...rest, ...templates].map((x) => x.skill))];
    const share = Math.ceil(left() / Math.max(1, names.length));
    const queue = [];
    // A lesson that just got extra questions leaves the rest to the skill's others.
    const extraIds = new Set(picks.flatMap(lessonsForQuestion));
    for (const [i, skill] of names.entries()) {
      const all = templates.filter((g) => g.skill === skill);
      const others = all.filter((g) => !lessonsForQuestion({ templateId: g.id }).some((id) => extraIds.has(id)));
      const own = rest.filter((q) => q.skill === skill).slice(0, share);
      const made = await fresh(others.length ? others : all, share - own.length, {
        difficulty: levels ? DIFFICULTY_ORDER[levelTarget(levels[skill] ?? 0)] : null, seed: seed + 11 + i,
      });
      const spare = made.filter((q) => !have.has(questionSig(q)));
      queue.push(...own, ...spare.slice(0, share - own.length));
    }
    add(roundRobin(queue, (q) => q.skill, null, left()));
    add(unseen());
  }
  add(await fresh(templates, left(), { seed: seed + 1 }));

  /* 3 and 4: only if that was not enough */
  add(pool);
  if (left() > 0 && difficulty) {
    pool = await bankPool(null);
    add(unseen());
    add(await fresh(templatesAt(null), left(), { seed: seed + 2 }));
    add(pool);
  }

  const questions = mode === 'skill'
    ? picks.sort((a, b) => DIFFICULTY_ORDER.indexOf(a.difficulty) - DIFFICULTY_ORDER.indexOf(b.difficulty))
    : shuffle(picks, rng);
  return { questions, generated: questions.filter((q) => q.generated) };
}

/** The difficulty (0 easy, 1 medium, 2 hard) that suits a skill level. */
function levelTarget(level) {
  if (level <= 1) return 0;
  return level === 2 ? 1 : 2;
}

/** Where to look when a difficulty runs out: the nearest one, easier first. */
const NEAREST = { easy: ['medium', 'hard'], medium: ['easy', 'hard'], hard: ['medium', 'easy'] };

/**
 * A quiz with `want` = { easy, medium, hard } questions. The bank is used
 * first; for one Math skill, fresh generated questions fill a difficulty the
 * bank has run out of; anything still missing comes from the nearest
 * difficulty left.
 */
async function levelMatched(pool, want, skills, seed, templates = null) {
  const byDiff = { easy: [], medium: [], hard: [] };
  for (const q of pool) byDiff[q.difficulty]?.push(q);
  const picked = [];
  const short = {};
  for (const d of DIFFICULTY_ORDER) {
    const take = byDiff[d].splice(0, want[d] || 0);
    picked.push(...take);
    short[d] = (want[d] || 0) - take.length;
  }
  const generated = [];
  if (skills?.length === 1) {
    for (const [i, d] of DIFFICULTY_ORDER.entries()) {
      if (short[d] <= 0) continue;
      const made = await generateQuestions({ skill: skills[0], difficulty: d, templates, count: short[d], seed: seed + i });
      generated.push(...made);
      short[d] -= made.length;
    }
  }
  for (const d of DIFFICULTY_ORDER) {
    for (; short[d] > 0; short[d] -= 1) {
      const near = NEAREST[d].find((x) => byDiff[x].length);
      if (!near) break;
      picked.push(byDiff[near].shift());
    }
  }
  return { picked, generated };
}

/** Takes one item from each group in turn until `limit` is reached. */
function roundRobin(pool, keyOf, order, limit) {
  const groups = new Map();
  for (const q of pool) {
    const key = keyOf(q);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(q);
  }
  const keys = order
    ? [...order.filter((k) => groups.has(k)), ...[...groups.keys()].filter((k) => !order.includes(k))]
    : [...groups.keys()];
  const out = [];
  while (out.length < limit && keys.some((k) => groups.get(k).length)) {
    for (const key of keys) {
      if (out.length >= limit) break;
      const group = groups.get(key);
      if (group.length) out.push(group.shift());
    }
  }
  return out;
}

/**
 * Reorders a shuffled pool so questions you have never answered come first,
 * then ones you missed, then ones you got right. The sort is stable, so the
 * shuffle still decides the order within each tier. With `fit` (how far a
 * question's difficulty is from what suits you, 0 to 2), a question one step
 * off counts like one you have already got right.
 */
async function preferUnseen(pool, fit = null) {
  let attempts = [];
  try {
    attempts = await db.allAttempts();
  } catch {
    return pool;
  }
  const last = new Map();
  for (const a of attempts) {
    const prev = last.get(a.questionId);
    if (!prev || a.ts > prev.ts) last.set(a.questionId, a);
  }
  const tier = (q) => {
    const a = last.get(q.id);
    if (!a) return 0;
    return a.correct ? 2 : 1;
  };
  const key = fit ? (q) => 2 * fit(q) + tier(q) : tier;
  return [...pool].sort((a, b) => key(a) - key(b));
}

/**
 * Fresh Math questions from the template generators. Loaded on demand so a
 * missing or broken generator only affects the modes that use it.
 */
async function generateQuestions({ skill = null, skills = [], difficulty = null, templates = null, count = 10, seed }) {
  try {
    const gen = await import('./gen/index.js');
    const list = gen.generateSet({ skill, skills, difficulty, templates, count, seed });
    return (list || []).filter(Boolean).map((q) => ({ ...q, generated: true }));
  } catch (error) {
    console.warn('Question generators unavailable:', error);
    return [];
  }
}

/* ------------------------------------------------------------ persistence */

function serialize(session) {
  return {
    ...session,
    stages: session.stages.map((s) => ({ ...s, mixedSections: undefined })),
  };
}

export async function save(session) {
  await db.saveSession(serialize(session));
}

export async function loadSession(id) {
  const row = await db.getSession(id);
  return row || null;
}

/** The most recently started session still in progress, if any. */
export async function findActiveSession() {
  const sessions = await db.allSessions();
  return sessions
    .filter((s) => s.status === 'active')
    .sort((a, b) => b.startedAt - a.startedAt)[0] || null;
}

export async function abandonSession(session) {
  session.status = 'abandoned';
  session.finishedAt = Date.now();
  await save(session);
}

/* -------------------------------------------------------------- accessors */

export function currentStage(session) {
  return session.stages[session.stageIndex] || null;
}

export function stageState(session, stage) {
  if (!session.stageState[stage.id]) {
    session.stageState[stage.id] = { index: 0, elapsedMs: 0, submittedAt: null, startedAt: null };
  }
  return session.stageState[stage.id];
}

export async function stageQuestions(session, stage) {
  if (!stage || !stage.questionIds) return [];
  return resolveQuestions(session, stage.questionIds);
}

/**
 * Looks up questions by id, in the order given. Generated questions live on
 * the session itself (they are made fresh each time); the rest come from the bank.
 */
export async function resolveQuestions(session, ids) {
  const generated = session.generated || {};
  const fromBank = await bank.getQuestions(ids.filter((id) => !generated[id]));
  const byId = new Map(fromBank.map((q) => [q.id, q]));
  return ids.map((id) => generated[id] || byId.get(id)).filter(Boolean);
}

export function getResponse(session, questionId) {
  return session.responses[questionId] || null;
}

/** Total questions across every module stage in the session. */
export function totalQuestions(session) {
  return session.stages
    .filter((s) => s.kind === STAGE.module && s.questionIds)
    .reduce((n, s) => n + s.questionIds.length, 0);
}

export function answeredCount(session, stage) {
  if (!stage || !stage.questionIds) return 0;
  return stage.questionIds.filter((id) => {
    const r = session.responses[id];
    return r && r.value !== null && r.value !== undefined && r.value !== '';
  }).length;
}

/* --------------------------------------------------------------- mutation */

export async function recordResponse(session, question, value, { timeMs = 0 } = {}) {
  const graded = gradeQuestion(question, value);
  const previous = session.responses[question.id];

  session.responses[question.id] = {
    questionId: question.id,
    value,
    correct: graded.correct,
    timeMs: (previous?.timeMs || 0) + timeMs,
    flagged: previous?.flagged || false,
    struck: previous?.struck || [],
    answeredAt: Date.now(),
    revealed: previous?.revealed || false,
    srsNoted: previous?.srsNoted || false,
  };
  // A rating outlives a changed answer, but not a deleted one, and "don't know" ends once you answer.
  if (previous?.knew && previous.knew !== 'none' && hasAnswer({ value })) {
    session.responses[question.id].knew = previous.knew;
  }

  await save(session);
  return session.responses[question.id];
}

export async function clearResponse(session, questionId) {
  const previous = session.responses[questionId];
  if (!previous) return;
  session.responses[questionId] = {
    ...previous,
    value: null,
    correct: false,
    answeredAt: null,
    ...(previous.knew ? { knew: null } : {}),
  };
  await save(session);
}

/**
 * How well you say you knew a question (check.js): 1 to 5, 'guess', or 'none',
 * which clears the answer.
 */
export async function recordKnew(session, questionId, knew) {
  const previous = session.responses[questionId] || {
    questionId, value: null, correct: false, timeMs: 0, flagged: false, struck: [],
  };
  session.responses[questionId] = {
    ...previous,
    knew,
    ...(knew === 'none' ? { value: null, correct: false, answeredAt: Date.now() } : {}),
  };
  await save(session);
}

export async function toggleFlag(session, questionId) {
  const previous = session.responses[questionId] || {
    questionId, value: null, correct: false, timeMs: 0, struck: [],
  };
  previous.flagged = !previous.flagged;
  session.responses[questionId] = previous;
  await save(session);
  return previous.flagged;
}

export async function toggleStrike(session, questionId, choiceIndex) {
  const previous = session.responses[questionId] || {
    questionId, value: null, correct: false, timeMs: 0, flagged: false, struck: [],
  };
  const struck = new Set(previous.struck || []);
  if (struck.has(choiceIndex)) struck.delete(choiceIndex);
  else struck.add(choiceIndex);
  previous.struck = [...struck].sort();
  session.responses[questionId] = previous;
  await save(session);
  return previous.struck;
}

export async function markRevealed(session, questionId) {
  const previous = session.responses[questionId];
  if (!previous) return;
  previous.revealed = true;
  // The first answer is the honest attempt; changing it after seeing the
  // explanation must not count as remembering it.
  if (!previous.srsNoted) {
    previous.srsNoted = true;
    const [question] = await resolveQuestions(session, [questionId]);
    await noteOutcome(question, previous);
  }
  await save(session);
}

/** Feeds an answer to the review scheduler. Never lets a scheduler error stop practice. */
async function noteOutcome(question, response) {
  try {
    await srs.noteQuestionOutcome(question, reviewOutcome(response));
  } catch (error) {
    console.warn('Could not schedule review:', error);
  }
}

/**
 * Saves an answer given on a Reading and Writing lesson page (bank questions,
 * outside any session). It is kept as an attempt so quizzes serve the
 * question after ones you have not seen, and a miss is scheduled for review
 * like any other. Skill levels leave these out (mastery.skillStats): the
 * method was on screen.
 */
export async function recordLessonAnswer(question, value) {
  const { correct } = gradeQuestion(question, value);
  await noteOutcome(question, { value, correct, timeMs: 0, flagged: false });
  await db.recordAttempt({
    sessionId: null,
    questionId: question.id,
    section: question.section,
    domain: question.domain,
    skill: question.skill,
    difficulty: question.difficulty,
    format: question.format,
    mode: 'lesson',
    correct,
    answered: true,
    timeMs: 0,
    flagged: false,
    context: question.context || null,
    generated: false,
    ts: Date.now(),
  });
  return correct;
}

/* ------------------------------------------------------------ progression */

/** Correct/total for one module stage. */
export function stageScore(session, stage) {
  if (!stage || !stage.questionIds) return { correct: 0, total: 0 };
  let correct = 0;
  for (const id of stage.questionIds) {
    if (session.responses[id]?.correct) correct += 1;
  }
  return { correct, total: stage.questionIds.length };
}

/** Correct/total for a whole section, across its modules. */
export function sectionScore(session, section) {
  let correct = 0;
  let total = 0;
  for (const stage of session.stages) {
    if (stage.kind !== STAGE.module || stage.section !== section || !stage.questionIds) continue;
    const s = stageScore(session, stage);
    correct += s.correct;
    total += s.total;
  }
  return { correct, total };
}

/**
 * Closes the current stage and moves to the next, resolving routing decisions
 * and building any module that was deferred until its route was known.
 */
export async function advanceStage(session) {
  const stage = currentStage(session);
  if (stage) {
    const state = stageState(session, stage);
    state.submittedAt = Date.now();
  }

  session.stageIndex += 1;
  const next = currentStage(session);

  if (!next) {
    await finishSession(session);
    return null;
  }

  if (next.kind === STAGE.route) {
    const module1 = session.stages.find(
      (s) => s.kind === STAGE.module && s.section === next.section && s.moduleNumber === 1,
    );
    const score = stageScore(session, module1);
    const decision = routeFromModule1(score.correct, score.total);
    session.routes[next.section] = decision;
    next.decision = decision;
    await save(session);
    return next;
  }

  if (next.kind === STAGE.module && next.pending) {
    const decision = session.routes[next.section];
    const used = new Set(
      session.stages
        .filter((s) => s.kind === STAGE.module && s.questionIds)
        .flatMap((s) => s.questionIds),
    );
    const rng = makeRng(session.seed + session.stageIndex);
    const questions = await bank.buildModule2(next.section, decision?.route || 'lower', {
      exclude: used,
      rng,
    });
    next.questionIds = questions.map((q) => q.id);
    next.pending = false;
    next.route = decision?.route || 'lower';
  }

  await save(session);
  return next;
}

/** Jumps straight to results — used by "end test early". */
export async function finishSession(session) {
  // Submitting the last module already finished it; a second save would count every answer twice.
  if (session.status === 'complete' && session.results) return session.results;
  session.status = 'complete';
  session.finishedAt = Date.now();
  session.stageIndex = session.stages.length;

  const attempts = [];
  for (const stage of session.stages) {
    if (stage.kind !== STAGE.module || !stage.questionIds) continue;
    const questions = await resolveQuestions(session, stage.questionIds);
    const byId = new Map(questions.map((q) => [q.id, q]));

    for (const id of stage.questionIds) {
      const question = byId.get(id);
      if (!question) continue;
      const response = session.responses[id];
      if (response && !response.srsNoted) {
        response.srsNoted = true;
        await noteOutcome(question, response);
      }
      attempts.push({
        sessionId: session.id,
        questionId: id,
        section: question.section,
        domain: question.domain,
        skill: question.skill,
        difficulty: question.difficulty,
        format: question.format,
        mode: session.mode,
        correct: Boolean(response?.correct),
        answered: isAttempted(response),
        timeMs: response?.timeMs || 0,
        flagged: Boolean(response?.flagged),
        context: question.context || null,
        generated: Boolean(question.generated),
        ...(response?.knew ? { knew: response.knew, guessed: response.knew === 'guess' } : {}),
        ts: session.finishedAt,
      });
    }
  }

  await db.recordAttempts(attempts);

  session.results = buildResults(session);
  await save(session);
  return session.results;
}

/** Score report plus per-domain breakdown for the results screen. */
export function buildResults(session) {
  const sections = {};
  for (const section of ['rw', 'math']) {
    const score = sectionScore(session, section);
    if (!score.total) continue;
    sections[section] = {
      correct: score.correct,
      total: score.total,
      route: session.routes[section]?.route || null,
    };
  }

  const scoreReport = SCORED_MODES.has(session.mode) && Object.keys(sections).length
    ? buildScoreReport(sections)
    : null;

  const answered = Object.values(session.responses).filter(isAttempted);
  const correct = answered.filter((r) => r.correct).length;
  const timeSpent = Object.values(session.responses).reduce((n, r) => n + (r.timeMs || 0), 0);

  return {
    mode: session.mode,
    scoreReport,
    answered: answered.length,
    total: totalQuestions(session),
    correct,
    accuracy: answered.length ? correct / answered.length : 0,
    timeSpentMs: timeSpent,
    routes: session.routes,
    finishedAt: session.finishedAt,
  };
}
