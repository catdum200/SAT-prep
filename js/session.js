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
import { SECTIONS, BREAK_MINUTES, MODULE1_MIX, PRACTICE_MODES } from './framework.js';
import { routeFromModule1 } from './adaptive.js';
import { buildScoreReport } from './scoring.js';
import { makeId, makeRng, randomSeed } from './util.js';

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
 *   `mode` — 'topic' | 'module' | 'full' | 'adaptive'
 *   `section` — for single-module mode
 *   `filters` — for topic mode
 *   `limit` — question cap for topic mode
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
      immediateFeedback: config.immediateFeedback ?? (config.mode === 'topic'),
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

  if (config.mode === PRACTICE_MODES.topic.id) {
    const questions = await bank.selectByFilter(config.filters || {}, {
      limit: config.limit || 20,
      seed,
    });
    if (!questions.length) throw new Error('No questions match those filters.');
    session.stages.push({
      id: 'practice',
      kind: STAGE.module,
      section: questions[0].section,
      moduleNumber: null,
      questionIds: questions.map((q) => q.id),
      durationMs: null,
      label: 'Untimed practice',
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

export async function findActiveSession() {
  const sessions = await db.allSessions();
  return sessions.find((s) => s.status === 'active') || null;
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
  const questions = await bank.getQuestions(stage.questionIds);
  // Preserve the stored order; getAll-style lookups do not guarantee it.
  const byId = new Map(questions.map((q) => [q.id, q]));
  return stage.questionIds.map((id) => byId.get(id)).filter(Boolean);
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
  };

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
  await save(session);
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
  session.status = 'complete';
  session.finishedAt = Date.now();
  session.stageIndex = session.stages.length;

  const attempts = [];
  for (const stage of session.stages) {
    if (stage.kind !== STAGE.module || !stage.questionIds) continue;
    const questions = await bank.getQuestions(stage.questionIds);
    const byId = new Map(questions.map((q) => [q.id, q]));

    for (const id of stage.questionIds) {
      const question = byId.get(id);
      if (!question) continue;
      const response = session.responses[id];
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
        answered: Boolean(response && response.value !== null && response.value !== undefined && response.value !== ''),
        timeMs: response?.timeMs || 0,
        flagged: Boolean(response?.flagged),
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

  const scoreReport = Object.keys(sections).length ? buildScoreReport(sections) : null;

  const answered = Object.values(session.responses).filter(
    (r) => r.value !== null && r.value !== undefined && r.value !== '',
  );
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
