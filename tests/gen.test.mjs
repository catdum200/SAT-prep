/**
 * Procedural math generator suite.
 *
 * For every template and N seeds this checks the question shape, the grid-in
 * entry rules, balanced math delimiters, supported LaTeX only, determinism, and
 * -- most importantly -- re-derives the correct answer by a different route
 * than the generator used (each template ships a `check(question, helpers)`
 * that recomputes from the raw `_params` or by brute force / substitution and
 * then compares with the keyed choice).
 *
 * It also checks the teaching layer: every question carries `steps` (by hand
 * and with Desmos) whose last step states the answer, and every template
 * carries the `lesson` text the Math lessons page shows.
 *
 * Figures: every `figure` and `steps.figure` must be plain JSON and pass
 * validateFigure (draws in Node: no bad numbers, no unknown points, no labels
 * off the canvas or on top of each other), and a question's figure must not
 * print the answer (checked per template, so a rare coincidence is allowed).
 *
 * Desmos steps: a step that names a point outside the view Desmos opens on
 * (x from -10 to 10, y from about -9 to 9) must come with a step that says to
 * zoom out or set the axis range.
 *
 * Answer letters: in every MC template each letter A-D must hold 13-37% of
 * the keys, and in a template whose choices are numbers (listed in ascending
 * order, as on the SAT) its distractors must be able to put the key in each
 * slot in at least 30% of draws. Otherwise a student drilling one kind of
 * question learns the letter instead of the math.
 *
 * Run with: node tests/gen.test.mjs [seeds-per-template] [--only=id-prefix]
 * (--only checks just the templates whose id starts with the prefix and skips
 * the bank-wide coverage checks.)
 */
import {
  GENERATORS, TEMPLATE_CHECKS, MATH_SKILLS, skillsWithGenerators,
  generate, generateSet, regenerate, questionSig,
} from '../js/gen/index.js';
import * as verify from '../js/gen/verify.js';
import { Reject } from '../js/gen/core.js';
import { makeRng } from '../js/util.js';
import { validateFigure, figureLabels, FIGURE_TYPES } from '../js/figure.js';
import { gradeSpr, parseSprInput } from '../js/session.js';

const SEEDS = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a))) || 250;
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
const TESTED = GENERATORS.filter((g) => !ONLY || g.id.startsWith(ONLY));
if (ONLY && !TESTED.length) { console.log(`No templates start with "${ONLY}"`); process.exit(1); }
const DOMAIN_OF_SKILL = {
  Algebra: MATH_SKILLS.slice(0, 5),
  'Advanced Math': MATH_SKILLS.slice(5, 8),
  'Problem-Solving and Data Analysis': MATH_SKILLS.slice(8, 15),
  'Geometry and Trigonometry': MATH_SKILLS.slice(15, 19),
};
const ALLOWED = new Set([
  'frac', 'dfrac', 'tfrac', 'sqrt', 'text', 'mathrm', 'left', 'right', 'pi', 'theta', 'times', 'div',
  'cdot', 'pm', 'le', 'ge', 'ne', 'approx', 'circ', 'degree', 'angle', 'triangle', 'infty', 'overline',
  'sin', 'cos', 'tan', 'log', 'ln', 'leq', 'geq', 'sim',
]);

let failures = 0;
const problemMap = new Map();
function bad(where, msg) {
  failures += 1;
  const key = `${where.split('#')[0]}|${msg.replace(/[-\d.]+/g, '#').slice(0, 70)}`;
  const hit = problemMap.get(key);
  if (hit) hit.n += 1;
  else problemMap.set(key, { n: 1, text: `${where}: ${msg}` });
}

/* ------------------------------------------------------------ text checks */

function checkText(where, text, label) {
  if (typeof text !== 'string' || !text.trim()) { bad(where, `${label} is empty`); return; }
  // `$` delimiters: remove escaped dollars, then the count must be even and `$$` pairs well formed.
  const stripped = text.replace(/\\\$/g, '');
  const dollars = (stripped.match(/\$/g) || []).length;
  if (dollars % 2) bad(where, `${label} has unbalanced $: ${text.slice(0, 80)}`);
  const segs = stripped.split('$');
  // Odd-indexed segments are inside math; each must have balanced braces and parentheses.
  for (let i = 1; i < segs.length; i += 2) {
    const s = segs[i];
    if (!s.trim()) continue;
    let depth = 0;
    for (const ch of s) { if (ch === '{') depth += 1; if (ch === '}') depth -= 1; if (depth < 0) break; }
    if (depth !== 0) bad(where, `${label} has unbalanced braces in math: ${s.slice(0, 60)}`);
    let par = 0;
    for (const ch of s) { if (ch === '(') par += 1; if (ch === ')') par -= 1; if (par < 0) break; }
    if (par !== 0) bad(where, `${label} has unbalanced parentheses in math: ${s.slice(0, 60)}`);
  }
  for (const mt of text.matchAll(/\\([A-Za-z]+|.)/g)) {
    const cmd = mt[1];
    if (/^[A-Za-z]+$/.test(cmd)) {
      if (!ALLOWED.has(cmd)) bad(where, `${label} uses unsupported LaTeX \\${cmd}`);
    } else if (!['$', '%', '{', '}'].includes(cmd)) {
      bad(where, `${label} has stray backslash sequence \\${cmd}`);
    }
  }
  if (/\b(NaN|undefined|Infinity|null)\b/.test(text)) bad(where, `${label} contains a bad literal: ${text.slice(0, 80)}`);
  if (/\-\s*-\s*\d/.test(text.replace(/\$/g, ''))) bad(where, `${label} has a double minus: ${text.slice(0, 80)}`);
  if (/\+\s*-\s*\d/.test(text)) bad(where, `${label} has "+ -": ${text.slice(0, 80)}`);
}

/* ---------------------------------------------------------- per question */

function checkShape(g, q, seed) {
  const where = `${g.id}#${seed}`;
  if (q.id !== `gen-${g.id}-${seed}`) bad(where, `id is ${q.id}`);
  if (q.section !== 'math') bad(where, 'section is not math');
  if (q.domain !== g.domain) bad(where, `domain ${q.domain} != ${g.domain}`);
  if (!DOMAIN_OF_SKILL[q.domain] || !DOMAIN_OF_SKILL[q.domain].includes(q.skill)) bad(where, `skill "${q.skill}" not under domain "${q.domain}"`);
  if (q.skill !== g.skill || q.difficulty !== g.difficulty || q.format !== g.format) bad(where, 'metadata differs from the generator entry');
  if (q.generated !== true || q.templateId !== g.id) bad(where, 'generated/templateId wrong');
  if (!q._params || typeof q._params !== 'object') bad(where, 'missing _params');
  checkText(where, q.prompt, 'prompt');
  checkText(where, q.explanation, 'explanation');
  if (q.explanation && (q.explanation.length < 120 || (q.explanation.match(/[.!?](\s|$)/g) || []).length < 3)) bad(where, 'explanation is too short for a worked solution');
  if (q.prompt && /\$\s*\$/.test(q.prompt.replace(/\$\$[\s\S]*?\$\$/g, 'D'))) bad(where, 'prompt has an empty math span');

  if (q.format === 'mc') {
    if (!Array.isArray(q.choices) || q.choices.length !== 4) { bad(where, 'MC needs 4 choices'); return; }
    if (new Set(q.choices).size !== 4) bad(where, `duplicate choices: ${q.choices.join(' | ')}`);
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) bad(where, `answer out of range: ${q.answer}`);
    if (!Array.isArray(q.distractorNotes) || q.distractorNotes.length !== 4 || q.distractorNotes.some((n) => typeof n !== 'string' || n.trim().length < 12)) bad(where, 'distractorNotes must be 4 real sentences');
    else {
      if (!/^Correct/.test(q.distractorNotes[q.answer])) bad(where, 'the key note should start with "Correct"');
      q.distractorNotes.forEach((n, i) => { if (i !== q.answer && /^Correct/.test(n)) bad(where, `distractor ${i} note says Correct`); });
    }
    q.choices.forEach((c, i) => checkText(where, c, `choice ${i}`));
    if ('acceptedAnswers' in q) bad(where, 'MC question has acceptedAnswers');
    // Numeric choices must be sorted ascending.
    let vals = null;
    try { vals = q.choices.map((c) => verify.numOf(c)); } catch { vals = null; }
    if (vals && vals.every(Number.isFinite)) {
      for (let i = 1; i < vals.length; i += 1) if (vals[i] < vals[i - 1] - 1e-12) bad(where, `numeric choices not ascending: ${q.choices.join(' | ')}`);
      if (new Set(vals.map((v) => Math.round(v * 1e6))).size !== 4) bad(where, 'two choices have the same numeric value');
    }
  } else if (q.format === 'spr') {
    if (!Array.isArray(q.acceptedAnswers) || !q.acceptedAnswers.length) { bad(where, 'SPR needs acceptedAnswers'); return; }
    if (!Number.isFinite(q.answerValue)) bad(where, 'SPR needs a numeric answerValue');
    if ('choices' in q) bad(where, 'SPR question has choices');
    for (const a of q.acceptedAnswers) {
      const p = parseSprInput(a);
      if (!p.ok) { bad(where, `accepted answer "${a}" does not parse (${p.reason})`); continue; }
      if (p.overLimit) bad(where, `accepted answer "${a}" exceeds the entry width`);
      if (Math.abs(p.value - q.answerValue) > 1e-3 * Math.max(1, Math.abs(q.answerValue))) bad(where, `accepted answer "${a}" is far from ${q.answerValue}`);
      if (!gradeSpr(q, a).correct) bad(where, `gradeSpr rejects its own accepted answer "${a}"`);
    }
    if (gradeSpr(q, String(q.answerValue + 1)).correct) bad(where, 'gradeSpr accepts a wrong value');
    if (!q.acceptedAnswers.some((a) => Math.abs(parseSprInput(a).value - q.answerValue) < 1e-9)) bad(where, 'no accepted answer equals the exact value');
  } else {
    bad(where, `unknown format ${q.format}`);
  }
  checkSteps(where, q);
  if (q.figure !== undefined) checkFigure(where, q.figure, 'figure');
  if (q.steps && q.steps.figure !== undefined) checkFigure(where, q.steps.figure, 'step figure');
  if (q.table) {
    if (!Array.isArray(q.table.headers) || !Array.isArray(q.table.rows) || q.table.rows.some((row) => row.length !== q.table.headers.length)) bad(where, 'table rows do not match headers');
  }
}

/* ----------------------------------------------------------------- figures */

/** True when x survives JSON unchanged: no functions, NaN, Infinity or undefined. */
function plainJson(x) {
  if (x === null || typeof x === 'string' || typeof x === 'boolean') return true;
  if (typeof x === 'number') return Number.isFinite(x);
  if (Array.isArray(x)) return x.every(plainJson);
  if (typeof x === 'object' && Object.getPrototypeOf(x) === Object.prototype) return Object.values(x).every(plainJson);
  return false;
}

function checkFigure(where, fig, label) {
  if (!fig || typeof fig !== 'object' || !FIGURE_TYPES.includes(fig.type)) { bad(where, `${label} has unknown type ${fig && fig.type}`); return; }
  if (!plainJson(fig)) bad(where, `${label} is not plain JSON (it is stored and rebuilt from the seed)`);
  for (const p of validateFigure(fig)) bad(where, `${label}: ${p}`);
}

/** The keyed answer as a number (or NaN) and as normalised text. */
const normText = (s) => String(s).replace(/\$/g, '').replace(/\\(left|right|,|;)/g, '').replace(/\s+/g, '').replace(/−/g, '-').toLowerCase();
function keyOf(q) {
  if (q.format === 'spr') return { num: q.answerValue, text: normText(q.answerValue) };
  const key = q.choices[q.answer];
  let num = NaN;
  try { num = verify.numOf(key); } catch { /* not a number */ }
  return { num, text: normText(key) };
}
function figureGivesAway(q) {
  const { num, text } = keyOf(q);
  return figureLabels(q.figure).some((t) => {
    const s = normText(String(t).replace(/[°′]/g, ''));
    if (s === text) return true;
    return Number.isFinite(num) && /^-?\d+(\.\d+)?$/.test(s) && Math.abs(Number(s) - num) < 1e-9;
  });
}

/* ------------------------------------------------------ steps and lessons */

/** Forms the last step may use to state a grid-in answer. */
function sprForms(q) {
  const forms = new Set(q.acceptedAnswers.map(String));
  const v = q.answerValue;
  forms.add(String(Number.isInteger(v) ? v : Math.round(v * 1e6) / 1e6));
  for (const a of q.acceptedAnswers) {
    const f = /^(-?)(\d+)\/(\d+)$/.exec(String(a));
    if (f) forms.add(`${f[1]}\\frac{${f[2]}}{${f[3]}}`);
  }
  return [...forms];
}

/** The number a step writes as 12, -3.5 or \frac{9}{4}. */
function texVal(s) {
  const f = /^(-?)\\frac\{(\d+)\}\{(\d+)\}$/.exec(s);
  return f ? (f[1] ? -1 : 1) * Number(f[2]) / Number(f[3]) : Number(s);
}

function checkSteps(where, q) {
  const st = q.steps;
  if (!st || !Array.isArray(st.hand) || !Array.isArray(st.desmos)) { bad(where, 'missing steps {hand: [], desmos: []}'); return; }
  if (st.hand.length < 2 || st.hand.length > 9) bad(where, `steps.hand has ${st.hand.length} steps (want 2-9)`);
  if (st.desmos.length > 7) bad(where, `steps.desmos has ${st.desmos.length} steps (want 0-7)`);
  st.hand.forEach((s, i) => { checkText(where, s, `hand step ${i + 1}`); if (String(s).length > 320) bad(where, `hand step ${i + 1} is over 320 characters`); });
  st.desmos.forEach((s, i) => { checkText(where, s, `desmos step ${i + 1}`); if (String(s).length > 320) bad(where, `desmos step ${i + 1} is over 320 characters`); });
  // Desmos opens on x from -10 to 10 and y from about -9 to 9. A step that
  // names a point outside that view must also say how to bring it on screen.
  const desmosText = st.desmos.join(' ');
  const far = [...desmosText.matchAll(/\$\((-?[\d.]+|-?\\frac\{\d+\}\{\d+\}), (-?[\d.]+|-?\\frac\{\d+\}\{\d+\})\)\$/g)]
    .map((m) => [texVal(m[1]), texVal(m[2])])
    .filter(([x, y]) => Math.abs(x) > 9.5 || Math.abs(y) > 9);
  if (far.length && !/zoom out|zoom buttons|axis range/i.test(desmosText)) {
    bad(where, `a Desmos step names (${far[0].join(', ')}), which starts off the screen, but no step says to zoom out or set the axis range`);
  }
  // CB Desmos labels a clicked point to 5 decimal places, so a coordinate pair with
  // more decimals than that is not what the student will see (use desmosPoint()).
  const long = /\((-?\d+(?:\.\d+)?), (-?\d+(?:\.\d+)?)\)/g;
  for (const m of desmosText.matchAll(long)) {
    if ([m[1], m[2]].some((v) => (v.split('.')[1] || '').length > 5)) {
      bad(where, `a Desmos step shows the point (${m[1]}, ${m[2]}), but Desmos labels points to 5 decimal places`);
      break;
    }
  }
  const last = String(st.hand[st.hand.length - 1] || '');
  if (q.format === 'mc') {
    const key = String(q.choices?.[q.answer] ?? '');
    const bare = key.replace(/^\$+|\$+$/g, '');
    if (key.length <= 60 && !last.includes(bare)) bad(where, `last hand step does not state the answer "${key}": ${last.slice(0, 90)}`);
  } else if (q.format === 'spr' && Array.isArray(q.acceptedAnswers)) {
    if (!sprForms(q).some((f) => last.includes(f))) bad(where, `last hand step does not state the answer ${q.answerValue}: ${last.slice(0, 90)}`);
  }
}

function checkLesson(g) {
  const L = g.lesson;
  if (!L || typeof L !== 'object') { bad(g.id, 'template has no lesson {title, idea, trap}'); return; }
  if (L.sameAs) {
    const twin = GENERATORS.find((x) => x.id === L.sameAs);
    if (!twin) bad(g.id, `lesson.sameAs "${L.sameAs}" is not a template`);
    else if (!twin.lesson || twin.lesson.sameAs) bad(g.id, `lesson.sameAs "${L.sameAs}" must point at a template with its own lesson`);
    else if (twin.skill !== g.skill) bad(g.id, 'lesson.sameAs must point at a template of the same skill');
    return;
  }
  if (typeof L.title !== 'string' || L.title.length < 8 || L.title.length > 80 || /\.$/.test(L.title)) bad(g.id, `lesson.title must be 8-80 chars without a final period: ${L.title}`);
  else if (L.title[0] !== L.title[0].toUpperCase()) bad(g.id, 'lesson.title should start with a capital (sentence case)');
  if (typeof L.idea !== 'string' || L.idea.length < 80) bad(g.id, 'lesson.idea must be at least 80 characters');
  if (typeof L.trap !== 'string' || L.trap.length < 40) bad(g.id, 'lesson.trap must be at least 40 characters');
  for (const k of ['title', 'idea', 'trap']) if (typeof L[k] === 'string') checkText(g.id, L[k], `lesson.${k}`);
}

/**
 * For a template with numeric choices: the share of plain draws (no slot
 * requested) in which the distractors could put the key in each slot A-D.
 * Null for templates whose choices are not numbers (they are shuffled).
 */
function slotRoom(g) {
  const room = [0, 0, 0, 0];
  let draws = 0;
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    const r = makeRng(seed * 7919);
    for (let attempt = 0; attempt < 80; attempt += 1) {
      let out;
      try { out = g.make(r); } catch (e) { if (e instanceof Reject) continue; throw e; }
      if (out._slots) { draws += 1; out._slots.forEach((ok, i) => { if (ok) room[i] += 1; }); }
      break;
    }
  }
  return draws ? room.map((n) => n / draws) : null;
}

/* ------------------------------------------------------------------- main */

const stats = new Map();
const positions = [0, 0, 0, 0];
let mcCount = 0;
let sprCount = 0;
let figureCount = 0;
let desmos = 0;

for (const g of TESTED) {
  checkLesson(g);
  const check = TEMPLATE_CHECKS.get(g.id);
  if (typeof check !== 'function') bad(g.id, 'template has no independent check()');
  const prompts = new Set();
  let produced = 0;
  let withFigure = 0;
  let leaks = 0;
  const letters = [0, 0, 0, 0];
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    let q;
    try {
      q = generate({ templateId: g.id, seed });
    } catch (e) {
      bad(`${g.id}#${seed}`, `generation threw: ${e.message}`);
      continue;
    }
    produced += 1;
    checkShape(g, q, seed);
    if (check) {
      try { check(q, verify); } catch (e) { bad(`${g.id}#${seed}`, `independent check failed: ${e.message} | ${q.prompt.slice(0, 120)} | key=${q.format === 'mc' ? q.choices[q.answer] : q.answerValue}`); }
    }
    // Determinism: the same seed must reproduce the identical question.
    if (seed <= 40) {
      const again = generate({ templateId: g.id, seed });
      if (JSON.stringify(again) !== JSON.stringify(q)) bad(`${g.id}#${seed}`, 'not deterministic for the same seed');
      const re = regenerate(q.id);
      if (!re || JSON.stringify(re) !== JSON.stringify(q)) bad(`${g.id}#${seed}`, 'regenerate(id) does not reproduce the question');
    }
    prompts.add(questionSig(q));
    if (q.figure) {
      withFigure += 1;
      if (figureGivesAway(q)) leaks += 1;
    }
    if (q.format === 'mc') { positions[q.answer] += 1; letters[q.answer] += 1; mcCount += 1; } else sprCount += 1;
    if (/Desmos/.test(q.explanation)) desmos += 1;
  }
  if (g.format === 'mc' && SEEDS >= 100) {
    const shares = letters.map((n) => n / produced);
    if (shares.some((x) => x < 0.13 || x > 0.37)) bad(g.id, `answer letters A-D are ${shares.map((x) => `${Math.round(x * 100)}%`).join('/')} (each must be 13-37%)`);
    const room = slotRoom(g);
    if (room && room.some((x) => x < 0.3)) bad(g.id, `distractors can put the key in slots A-D in only ${room.map((x) => `${Math.round(x * 100)}%`).join('/')} of draws (need 30% each)`);
  }
  if (produced !== SEEDS) bad(g.id, `only ${produced}/${SEEDS} seeds produced a question`);
  if (prompts.size < 25) bad(g.id, `only ${prompts.size} distinct prompts over ${SEEDS} seeds (not enough variety)`);
  if (withFigure && leaks > withFigure * 0.2) bad(g.id, `the figure prints the answer in ${leaks} of ${withFigure} questions`);
  figureCount += withFigure ? 1 : 0;
  stats.set(g.id, prompts.size);
}

/* ---------------------------------------------------------------- coverage */

const perSkill = new Map(MATH_SKILLS.map((s) => [s, { easy: 0, medium: 0, hard: 0, total: 0 }]));
if (!ONLY) {
const titles = new Map();
for (const g of GENERATORS) {
  if (!g.lesson || g.lesson.sameAs || !g.lesson.title) continue;
  if (titles.has(g.lesson.title)) bad('lessons', `two templates share the lesson title "${g.lesson.title}" (${titles.get(g.lesson.title)}, ${g.id}); use sameAs`);
  titles.set(g.lesson.title, g.id);
}
for (const s of MATH_SKILLS) {
  const kinds = GENERATORS.filter((g) => g.skill === s && g.lesson && !g.lesson.sameAs).length;
  if (kinds < 2) bad('lessons', `skill "${s}" has ${kinds} lesson(s); every skill needs at least 2 kinds of problem`);
}
for (const g of GENERATORS) {
  const row = perSkill.get(g.skill);
  if (!row) { bad(g.id, `skill "${g.skill}" is not one of the 19`); continue; }
  row[g.difficulty] += 1; row.total += 1;
}
for (const [s, row] of perSkill) if (!row.total) bad('coverage', `no template for skill "${s}"`);
if (GENERATORS.length < 32) bad('coverage', `only ${GENERATORS.length} templates (need at least 32)`);
const tplSpr = GENERATORS.filter((g) => g.format === 'spr').length;
const sprShare = tplSpr / GENERATORS.length;
if (sprShare < 0.18 || sprShare > 0.4) bad('coverage', `grid-in share ${(sprShare * 100).toFixed(0)}% outside 18-40%`);
for (const d of ['easy', 'medium', 'hard']) if (!GENERATORS.some((g) => g.difficulty === d)) bad('coverage', `no ${d} templates`);
if (new Set(skillsWithGenerators()).size !== MATH_SKILLS.length) bad('coverage', 'skillsWithGenerators() misses a skill');
if (new Set(GENERATORS.map((g) => g.id)).size !== GENERATORS.length) bad('coverage', 'duplicate template ids');

// Answer-position balance over all MC questions (sorted numeric choices skew naturally).
positions.forEach((n, i) => {
  const share = n / mcCount;
  if (share < 0.1 || share > 0.45) bad('balance', `answer position ${i} holds ${(share * 100).toFixed(0)}% of MC keys`);
});

}

/* -------------------------------------------------------------- public API */

{
  const one = generate({ skill: 'Percentages', difficulty: 'medium', seed: 7 });
  if (!one || one.skill !== 'Percentages') bad('api', 'generate({skill}) returned the wrong skill');
  const hardOnly = generate({ skill: 'Circles', difficulty: 'hard', seed: 3 });
  if (!hardOnly || hardOnly.difficulty !== 'hard') bad('api', 'generate with difficulty ignored it');
  if (generate({ skill: 'No such skill', seed: 1 }) !== null) bad('api', 'unknown skill should return null');
  const alias = generate({ skill: 'Linear equations in one variable', seed: 5 });
  if (!alias || alias.skill !== 'Linear equations in 1 variable') bad('api', 'old skill spelling was not resolved');

  const set = generateSet({ skill: 'Circles', count: 8, seed: 11 });
  if (!Array.isArray(set) || set.length !== 8) bad('api', `generateSet count ${set && set.length}`);
  if (new Set(set.map(questionSig)).size !== set.length) bad('api', 'generateSet repeated a question');
  if (set.some((x) => x.skill !== 'Circles')) bad('api', 'generateSet({skill}) strayed from the skill');
  const set2 = generateSet({ skill: 'Circles', count: 8, seed: 11 });
  if (JSON.stringify(set) !== JSON.stringify(set2)) bad('api', 'generateSet is not deterministic');

  const multi = generateSet({ skill: null, skills: ['Percentages', 'Circles', 'Linear functions'], difficulty: null, count: 12, seed: 2 });
  if (multi.length !== 12 || new Set(multi.map((x) => x.skill)).size !== 3) bad('api', 'generateSet with skills[] did not mix the skills');
  const any = generateSet({ skill: null, skills: [], difficulty: null, count: 30, seed: 9 });
  if (any.length !== 30) bad('api', `generateSet with empty skills returned ${any.length}`);
  if (new Set(any.map((x) => x.skill)).size < 10) bad('api', 'empty skills should span many skills');
  const easy = generateSet({ skills: ['Percentages'], difficulty: 'easy', count: 5, seed: 4 });
  if (easy.length !== 5 || easy.some((x) => x.difficulty !== 'easy')) bad('api', 'difficulty filter not honored by generateSet');
  const many = generateSet({ skill: 'Circles', count: 40, seed: 1 });
  if (many.length !== 40 || new Set(many.map(questionSig)).size !== 40) bad('api', 'a long set must still have unique questions');
  if (generateSet({ skill: 'No such skill', count: 3, seed: 1 }).length !== 0) bad('api', 'unknown skill should give an empty set');
  const noArgs = generateSet({ count: 3 });
  if (!Array.isArray(noArgs) || noArgs.length !== 3) bad('api', 'generateSet with no skill should use every skill');
}

/* ------------------------------------------------------------------ report */

if (ONLY) console.log(`Checked ${TESTED.length} template(s) starting "${ONLY}"; ${SEEDS} seeds each = ${TESTED.length * SEEDS} questions`);
else {
  const tplSpr = GENERATORS.filter((g) => g.format === 'spr').length;
  console.log(`Templates: ${GENERATORS.length} (${tplSpr} grid-in, ${((tplSpr / GENERATORS.length) * 100).toFixed(0)}%); ${SEEDS} seeds each = ${GENERATORS.length * SEEDS} questions`);
  const lessons = GENERATORS.filter((g) => g.lesson && !g.lesson.sameAs).length;
  console.log(`Lessons: ${lessons} kinds of problem`);
}
if (!ONLY) for (const [s, row] of perSkill) console.log(`  ${String(row.total).padStart(2)}  e${row.easy} m${row.medium} h${row.hard}  ${s}`);
console.log(`MC answer positions A-D: ${positions.map((n) => `${((n / mcCount) * 100).toFixed(0)}%`).join(' / ')} of ${mcCount}; grid-in questions ${sprCount}`);
console.log(`Explanations mentioning Desmos: ${((desmos / (mcCount + sprCount)) * 100).toFixed(0)}%`);
console.log(`Templates with a figure: ${figureCount}`);
const thin = [...stats].filter(([, n]) => n < SEEDS * 0.5).map(([id, n]) => `${id}:${n}`);
if (thin.length) console.log(`Templates with fewer than ${SEEDS / 2} distinct prompts (fine, but low variety): ${thin.join(', ')}`);

if (failures) {
  console.log(`\nFAILED: ${failures} problem(s) in ${problemMap.size} distinct groups:`);
  for (const p of [...problemMap.values()].slice(0, 80)) console.log(`  - (x${p.n}) ${p.text}`);
  process.exit(1);
}
console.log('\nAll generator checks passed.');
