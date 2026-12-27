/**
 * Grading + scoring tests. Run with: node tests/grading.test.mjs
 * These modules are DOM-free, so they run directly under node.
 */
import { parseSprInput, gradeSpr, gradeQuestion } from '../js/session.js';
import { scaleSection, scaleSingleModule, combineScores, buildScoreReport, scoreRange } from '../js/scoring.js';
import { routeFromModule1 } from '../js/adaptive.js';

let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('FAIL:', msg); } };
const eq = (a, b, msg) => ok(a === b, `${msg} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`);

/* ---------- parseSprInput ---------- */
ok(parseSprInput('3.5').ok, 'decimal parses');
eq(parseSprInput('3.5').value, 3.5, 'decimal value');
eq(parseSprInput('7/2').value, 3.5, 'fraction value');
eq(parseSprInput('-4').value, -4, 'negative');
eq(parseSprInput('−4').value, -4, 'unicode minus normalised');
eq(parseSprInput('.75').value, 0.75, 'leading dot');
ok(!parseSprInput('').ok, 'empty rejected');
ok(!parseSprInput('  ').ok, 'whitespace rejected');
eq(parseSprInput('50%').reason, 'percent', 'percent rejected');
eq(parseSprInput('1,000').reason, 'comma', 'comma rejected');
eq(parseSprInput('1 1/2').reason, 'mixed', 'mixed number rejected');
eq(parseSprInput('3/0').reason, 'divzero', 'division by zero rejected');
eq(parseSprInput('abc').reason, 'format', 'junk rejected');
ok(parseSprInput('123456').overLimit, '6 chars positive is over limit');
ok(!parseSprInput('12345').overLimit, '5 chars positive is within limit');
ok(!parseSprInput('-12345').overLimit, '6 chars negative is within limit');
ok(parseSprInput('-123456').overLimit, '7 chars negative is over limit');

/* ---------- gradeSpr: equivalent forms ---------- */
const q1 = { format: 'spr', answerValue: 3.5, acceptedAnswers: ['7/2', '3.5'] };
ok(gradeSpr(q1, '3.5').correct, '3.5 credited');
ok(gradeSpr(q1, '7/2').correct, '7/2 credited');
ok(gradeSpr(q1, '3.50').correct, '3.50 credited (equivalent value)');
ok(gradeSpr(q1, '14/4').correct, '14/4 credited (unlisted but equivalent)');
ok(!gradeSpr(q1, '3.6').correct, '3.6 rejected');
ok(!gradeSpr(q1, '').correct, 'blank rejected');

/* ---------- gradeSpr: repeating decimals (2/3) ---------- */
const q2 = { format: 'spr', answerValue: 2/3, acceptedAnswers: ['2/3', '.6666', '.6667'] };
ok(gradeSpr(q2, '2/3').correct, '2/3 exact');
ok(gradeSpr(q2, '.6666').correct, 'truncated .6666');
ok(gradeSpr(q2, '.6667').correct, 'rounded .6667');
ok(gradeSpr(q2, '0.667').correct, 'rounded 0.667');
ok(gradeSpr(q2, '0.666').correct, 'truncated 0.666');
ok(!gradeSpr(q2, '0.66').correct, '0.66 too imprecise, rejected');
ok(!gradeSpr(q2, '0.7').correct, '0.7 rejected');

/* ---------- gradeQuestion MC ---------- */
const mc = { format: 'mc', choices: ['a','b','c','d'], answer: 2 };
ok(gradeQuestion(mc, 2).correct, 'MC correct index');
ok(!gradeQuestion(mc, 1).correct, 'MC wrong index');
ok(!gradeQuestion(mc, null).correct, 'MC unanswered');
ok(gradeQuestion(mc, '2').correct, 'MC numeric string coerced');

/* ---------- scaling ---------- */
eq(scaleSection('rw', 0, null), 200, 'rw floor');
eq(scaleSection('rw', 54, null), 800, 'rw ceiling');
eq(scaleSection('math', 0, null), 200, 'math floor');
eq(scaleSection('math', 44, null), 800, 'math ceiling');
ok(scaleSection('rw', 27, null) > scaleSection('rw', 20, null), 'monotonic rw');
ok(scaleSection('math', 30, null) > scaleSection('math', 22, null), 'monotonic math');
ok(scaleSection('rw', 50, null) % 10 === 0, 'scores are multiples of 10');

// Adaptive route bounds: lower route caps below the top of the scale.
ok(scaleSection('rw', 54, 'lower') <= 610, 'lower route bounded');
eq(scaleSection('rw', 54, 'upper'), 800, 'upper route reaches 800');
ok(scaleSection('rw', 40, 'upper') > scaleSection('rw', 40, 'lower'), 'upper route scores higher at same raw');
ok(scaleSection('math', 44, 'lower') <= 620, 'math lower route bounded');

// The non-adaptive curve follows College Board's own tables: average midpoint of
// the published range on practice tests 4-11, at the same share correct.
for (const [sec, raw, official] of [
  ['rw', 20, 390], ['rw', 28, 467], ['rw', 36, 558], ['rw', 44, 662], ['rw', 48, 717],
  ['math', 12, 356], ['math', 20, 432], ['math', 28, 541], ['math', 36, 662], ['math', 40, 741],
]) {
  const got = scaleSection(sec, raw, null);
  ok(Math.abs(got - official) <= 10, `${sec} ${raw} correct is within 10 of the official ${official} (got ${got})`);
  ok(scaleSection(sec, raw, 'upper') >= got && scaleSection(sec, raw, 'lower') <= got, `${sec} ${raw}: harder route worth more, easier less`);
}

// monotonicity across the whole domain, every curve
for (const [sec, max] of [['rw', 54], ['math', 44]]) {
  for (const route of [null, 'upper', 'lower']) {
    let prev = -1, mono = true;
    for (let r = 0; r <= max; r++) {
      const s = scaleSection(sec, r, route);
      if (s < prev) mono = false;
      prev = s;
      if (s < 200 || s > 800) mono = false;
    }
    ok(mono, `${sec}/${route} monotonic and in range`);
  }
}

/* ---------- single module projection ---------- */
const sm = scaleSingleModule('rw', 20, 27);
ok(sm.score >= 200 && sm.score <= 800, 'single module in range');
eq(sm.margin, 50, 'single module wider margin');
eq(scaleSingleModule('math', 22, 22).score, 800, 'perfect module projects to 800');
eq(scaleSingleModule('math', 0, 22).score, 200, 'zero module projects to 200');

/* ---------- combine ---------- */
eq(combineScores(800, 800), 1600, 'max total');
eq(combineScores(200, 200), 400, 'min total');
eq(combineScores(560, 640), 1200, 'sum');

/* ---------- report ---------- */
const rep = buildScoreReport({ rw: { correct: 40, total: 54, route: 'upper' }, math: { correct: 30, total: 44, route: 'lower' } });
eq(Object.keys(rep.sections).length, 2, 'two sections in report');
eq(rep.sections.rw.route, 'upper', 'route carried through');
ok(rep.total >= 400 && rep.total <= 1600, 'total in range');
ok(rep.estimate === true, 'flagged as estimate');
ok(!rep.sections.rw.partial, 'full section not partial');

const rep2 = buildScoreReport({ math: { correct: 15, total: 22, route: null } });
ok(rep2.sections.math.partial, 'single module marked partial');
eq(rep2.total, null, 'no total from one section');

ok(scoreRange(600, 30) === '570–630', 'range formatting');

/* ---------- routing ---------- */
eq(routeFromModule1(20, 27).route, 'upper', '74% routes upper');
eq(routeFromModule1(10, 27).route, 'lower', '37% routes lower');
eq(routeFromModule1(18, 27).route, 'upper', 'exactly 66.7% routes upper');
eq(routeFromModule1(17, 27).route, 'lower', '63% routes lower');
eq(routeFromModule1(0, 0).route, 'lower', 'empty module routes lower, no divide-by-zero');

console.log(`\ngrading/scoring: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
