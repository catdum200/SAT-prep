/**
 * Algebra templates: linear equations, linear functions, systems, inequalities.
 *
 * Each template is { id, skill, difficulty, format, make(r), check(q, h) }.
 * `make` returns the question body plus `_params` (raw numbers it used).
 * `check` recomputes the answer from `_params` by a different route and throws
 * if the keyed answer disagrees; `h` is the helper bag from verify.js.
 */

import {
  reject, ri, pick, nz, chance, gcd, lcm, Q, qv, texQ, lin, poly, lineQ, sgnStr,
  texNum, mc, spr, zoomHint, sliderSetup, desmosPoint, desmosRegression,
} from './core.js';
import {
  squareWindow, lineOfABC, neg, ptLabel,
} from './pics.js';

const SK = {
  lin1: 'Linear equations in 1 variable',
  lin2: 'Linear equations in 2 variables',
  func: 'Linear functions',
  sys: 'Systems of two linear equations in two variables',
  ineq: 'Linear inequalities in 1 or 2 variables',
};

const fail = (msg) => { throw new Error(msg); };
const ptOf = (text) => {
  const mt = /\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/.exec(text);
  return mt ? [Number(mt[1]), Number(mt[2])] : fail('no point in ' + text);
};
const eqStr = (a, b, c) => `${poly([[a, 'x'], [b, 'y']])} = ${c}`;

/* Small text helpers for the worked steps. */
const par = (n) => (n < 0 ? `(${n})` : `${n}`);
const prod = (a, b) => (a === 1 ? `${b}` : a === -1 ? `-${par(b)}` : `${a} \\cdot ${par(b)}`);
const dec = (x) => texNum(Math.round(x * 1e4) / 1e4);
/** A regression parameter as CB Desmos reports it, with = or \approx. */
const regEq = (x) => `${Number(desmosRegression(x)) === x ? '=' : '\\approx'} ${desmosRegression(x)}`;
/** A clicked point's coordinate as CB Desmos labels it: "= 7.5" when exact, "\approx 7.57143" when rounded. */
const eqOrApprox = (q) => {
  const x = qv(q);
  return Math.abs(x * 1e5 - Math.round(x * 1e5)) < 1e-9 ? `= ${desmosPoint(x)}` : `\\approx ${desmosPoint(x)}`;
};
/** " + 3y" / " - 3y" (a term appended to an expression). */
const sgnTerm = (c, mono) => ` ${c < 0 ? '-' : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}${mono}`;
/** Appends an expression (that may start with a minus sign) after another. */
const plusExpr = (e) => (e.startsWith('-') ? ` - ${e.slice(1)}` : ` + ${e}`);

/* ------------------------------------------------------------------ lin1 */

const linValueOfExpression = {
  id: 'alg-lin1-value-of-expression',
  lesson: {
    title: 'Find the value of an expression without solving for x',
    idea: 'Some equations ask for the value of an expression such as $x + 5$ rather than for $x$ itself. Look at the left side: it is usually a multiple of that expression, like $3x + 15 = 3(x + 5)$. Factor it out, divide both sides by the multiple, and you are finished without ever finding $x$.',
    trap: 'Solving for $x$ first and then forgetting to put it back into the expression, or slipping on a sign while finding $x$ when one division would have given the answer directly.',
  },
  skill: SK.lin1,
  difficulty: 'easy',
  format: 'spr',
  make(r) {
    const a = ri(r, 2, 9);
    const b = ri(r, 2, 12);
    const sg = chance(r) ? 1 : -1;
    const x0 = sg === 1 ? ri(r, 2, 15) : ri(r, b + 1, b + 14);
    const e = a * b;
    const c = a * (x0 + sg * b);
    const ans = x0 + sg * b;
    const eq = `${poly([[a, 'x'], [sg * e, '']])} = ${c}`;
    const target = poly([[1, 'x'], [sg * b, '']]);
    return {
      prompt: `If $${eq}$, what is the value of $${target}$?`,
      explanation: `Notice that the left side of the equation is a multiple of the expression you are asked about: $${poly([[a, 'x'], [sg * e, '']])} = ${a}(${target})$. So $${a}(${target}) = ${c}$, and dividing both sides by ${a} gives $${target} = ${ans}$. You never need to find $x$ itself. (If you solve for $x$ anyway, you get $x = ${x0}$, and then $${target}$ is $${x0}${sgnStr(sg * b)} = ${ans}$.) On the digital SAT this is a "recognize the structure" item: looking for a shared factor is faster than solving, though Desmos will confirm the value if you graph $y = ${poly([[a, 'x'], [sg * e, '']])}$ and $y = ${c}$ and read the intersection.`,
      ...spr(ans),
      steps: {
        hand: [
          `Look for a common factor on the left side: $${poly([[a, 'x'], [sg * e, '']])} = ${a}(${target})$.`,
          `Rewrite the equation using that factor: $${a}(${target}) = ${c}$.`,
          `Divide both sides by ${a}: $${target} = ${ans}$.`,
          `So the value of $${target}$ is $${ans}$. There is no need to find $x$ itself.`,
        ],
        desmos: [
          `Type $y = ${poly([[a, 'x'], [sg * e, '']])}$ on line 1 and $y = ${c}$ on line 2.`,
          `Click the point where the two graphs cross (zoom out if you cannot see it). Its x-coordinate is $x = ${x0}$.`,
          `The question asks for $${target}$, so type $${x0}${sgnStr(sg * b)}$ on line 3. Desmos shows the value $${ans}$.`,
        ],
      },
      _params: { a, e, c, sg, b },
    };
  },
  check(q, h) {
    const { a, e, c, sg, b } = q._params;
    const x = (c - sg * e) / a;
    if (!h.approx(x + sg * b, q.answerValue)) fail('value of expression mismatch');
  },
};

const linFractions = {
  id: 'alg-lin1-fractions',
  lesson: {
    title: 'Clear fractions from a linear equation',
    idea: 'When an equation has fractions with different denominators, multiply every term on both sides by the least common multiple of the denominators. That leaves an equation with whole numbers that you solve in the usual way: distribute, collect the x-terms on one side and the plain numbers on the other, then divide.',
    trap: 'Multiplying the fraction terms by the common multiple but forgetting the plain number on the other side, or forgetting to distribute across a numerator that has two terms.',
  },
  skill: SK.lin1,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const m = ri(r, 2, 7);
    const n = ri(r, 2, 7);
    if (m === n) reject();
    const u = nz(r, -6, 6);
    const s = n * u;
    const p = nz(r, -9, 9);
    if ((s + p) % m !== 0) reject();
    const q = (s + p) / m - u;
    if (q === 0 || Math.abs(q) > 12) reject();
    const L = lcm(m, n);
    const A = L / m;
    const B = L / n;
    const solve = (num, den) => Q(num, den);
    const key = solve(L * q - A * p, A - B);
    if (key.d !== 1 || key.n !== s) reject('internal');
    const t = (qq) => ({ t: texQ(qq), v: qv(qq) });
    const eq = `\\frac{${lin(1, p)}}{${m}} = \\frac{x}{${n}}${sgnStr(q)}`;
    return {
      prompt: `What value of $x$ satisfies the equation $${eq}$?`,
      explanation: `The denominators are ${m} and ${n}, so multiply every term on both sides by their least common multiple, ${L}. That gives $${A}(${lin(1, p)}) = ${B}x${sgnStr(L * q)}$. Distribute the ${A}: $${lin(A, A * p)} = ${B}x${sgnStr(L * q)}$. Subtract $${B}x$ from both sides and move the constants: $${A - B}x = ${L * q - A * p}$, so $x = ${s}$. Check by substituting: the left side is $\\frac{${s + p}}{${m}} = ${(s + p) / m}$ and the right side is $\\frac{${s}}{${n}}${sgnStr(q)} = ${u + q}$, which agree. In Desmos, graph $y = \\frac{x${sgnStr(p)}}{${m}}$ and $y = \\frac{x}{${n}}${sgnStr(q)}$ and read the x-coordinate of the intersection.`,
      ...mc(r,
        { ...t(key), note: `Correct. Clearing fractions with ${L} gives $${A - B}x = ${L * q - A * p}$, so $x = ${s}$.` },
        [
          { ...t(solve(q - A * p, A - B)), note: `Multiplied the fraction terms by ${L} but forgot to multiply the constant ${q} by ${L}, which leaves $${A - B}x = ${q - A * p}$.` },
          { ...t(solve(L * q - p, A - B)), note: `Multiplied $${lin(1, p)}$ by ${L} / ${m} but only distributed it to $x$, leaving the ${p} unscaled: $${A - B}x = ${L * q - p}$.` },
          { ...t(solve(L * q + A * p, A - B)), note: `Moved the constant to the other side with the wrong sign, giving $${A - B}x = ${L * q + A * p}$.` },
          { ...t(solve(L * q - A * p, A + B)), note: `Combined the x-terms by adding $${A}x$ and $${B}x$ instead of subtracting them, so divided by ${A + B} instead of ${A - B}.` },
          { ...t(solve(-(L * q - A * p), A - B)), note: `Solved correctly up to $${A - B}x = ${L * q - A * p}$ and then lost the sign when dividing.` },
        ]),
      steps: {
        hand: [
          `Multiply every term on both sides by ${L}, the least common multiple of ${m} and ${n}: $${A === 1 ? '' : A}(${lin(1, p)}) = ${B}x${sgnStr(L * q)}$.`,
          A === 1
            ? `Remove the parentheses, since they are multiplied by 1: $${lin(A, A * p)} = ${B}x${sgnStr(L * q)}$.`
            : `Distribute the ${A}: $${lin(A, A * p)} = ${B}x${sgnStr(L * q)}$.`,
          `Subtract $${B}x$ from both sides to collect the x-terms: $${lin(A - B, A * p)} = ${L * q}$.`,
          `Move the number ${A * p} to the right side: $${poly([[A - B, 'x']])} = ${L * q}${sgnStr(-A * p)} = ${L * q - A * p}$.`,
          A - B === 1
            ? `The coefficient of $x$ is 1, so the solution is $x = ${s}$.`
            : `Divide both sides by ${A - B}: $x = ${s}$.`,
        ],
        desmos: [
          `Type $y = \\frac{x${sgnStr(p)}}{${m}}$ on line 1 and $y = \\frac{x}{${n}}${sgnStr(q)}$ on line 2.`,
          `Click the point where the two lines cross (zoom out if you cannot see it). Desmos shows $(${s}, ${u + q})$.`,
          `The x-coordinate of the intersection, $${s}$, is the solution of the equation.`,
        ],
      },
      _params: { m, n, p, q },
    };
  },
  check(q, h) {
    const { m, n, p, q: c } = q._params;
    const holds = (txt) => { const x = h.numOf(txt); return h.approx((x + p) / m, x / n + c); };
    q.choices.forEach((txt, i) => {
      if (holds(txt) !== (i === q.answer)) fail(`choice ${i} satisfies=${holds(txt)}`);
    });
  },
};

const linInfinite = {
  id: 'alg-lin1-infinitely-many',
  lesson: {
    title: 'Find the constant that gives infinitely many solutions',
    idea: 'An equation has infinitely many solutions when both sides simplify to exactly the same expression. Expand and combine like terms on each side. The x-terms will already match, so set the leftover numbers equal and read off the value of $k$.',
    trap: 'Setting only the x-coefficients equal, or mixing this up with the no-solution case, where the constants must be different rather than equal.',
  },
  skill: SK.lin1,
  difficulty: 'medium',
  format: 'spr',
  make(r) {
    const a = ri(r, 2, 6);
    const b = nz(r, -5, 5);
    const c = nz(r, -9, 9);
    const d = nz(r, -9, 9);
    const e = a * b;
    const k = a * c + d;
    if (Math.abs(k) > 99) reject();
    const lhs = `${a}(${lin(b, c)})${sgnStr(d)}`;
    const rhs = poly([[e, 'x'], [1, 'k']]);
    return {
      prompt: `In the equation $${lhs} = ${rhs}$, $k$ is a constant. If the equation has infinitely many solutions, what is the value of $k$?`,
      explanation: `An equation in one variable has infinitely many solutions exactly when both sides simplify to the same expression. Expand the left side: $${a}(${lin(b, c)})${sgnStr(d)} = ${poly([[e, 'x'], [a * c + d, '']])}$. The right side is $${rhs}$. The x-terms already match ($${poly([[e, 'x']])}$ on both sides), so the constant terms must match too: $k = ${k}$. If $k$ were any other number the two sides would differ by a fixed nonzero amount and there would be no solution. In Desmos, graph $y = ${lhs}$ and $y = ${poly([[e, 'x']])}${sgnStr(k)}$; the lines lie exactly on top of one another.`,
      ...spr(k),
      steps: {
        hand: [
          `Expand the left side: $${a}(${lin(b, c)})${sgnStr(d)} = ${poly([[e, 'x'], [a * c, '']])}${sgnStr(d)}$.`,
          `Combine the numbers: the left side is $${poly([[e, 'x'], [k, '']])}$, and the right side is $${rhs}$.`,
          `Infinitely many solutions means the two sides are identical. The x-terms already match, so the constant terms must match too: $k = ${k}$.`,
          `So the value of $k$ is $${k}$.`,
        ],
        desmos: [
          `Type $y = ${lhs}$ on line 1.`,
          `Type $y = ${poly([[e, 'x']])} + k$ on line 2, and click "add slider" for $k$ when Desmos offers it.`,
          `${sliderSetup('k', k)} Move $k$ until line 2 lies exactly on top of line 1.`,
          `The graphs coincide when $k = ${k}$, so the equation has infinitely many solutions.`,
          `You can also read it from line 1: click it to see where it crosses the y-axis, $(0, ${k})$.${zoomHint([[0, k]], 'That point')}`,
        ],
      },
      _params: { a, b, c, d, e },
    };
  },
  check(q) {
    const { a, b, c, d, e } = q._params;
    const k = q.answerValue;
    for (const x of [-7, 0, 3.5, 11]) {
      const diff = a * (b * x + c) + d - (e * x + k);
      if (Math.abs(diff) > 1e-9) fail('sides differ at x=' + x);
    }
    const off = a * (b * 2 + c) + d - (e * 2 + (k + 1));
    if (Math.abs(off) < 1e-9) fail('k+1 also works');
  },
};

/* ------------------------------------------------------------------ lin2 */

const twoPoints = {
  id: 'alg-lin2-two-points',
  lesson: {
    title: 'Write the equation of a line through two points',
    idea: 'Find the slope with rise over run, the change in $y$ divided by the change in $x$. Then put the slope and one of the points into $y = mx + b$ and solve for $b$. Substitute the other point to check that the line passes through it too.',
    trap: 'Subtracting the coordinates in opposite orders for $x$ and $y$, which flips the sign of the slope, or using a point\'s y-value as the y-intercept.',
  },
  skill: SK.lin2,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const d = pick(r, [1, 1, 2, 3]);
    const n = nz(r, -5, 5);
    if (gcd(n, d) !== 1) reject();
    const mq = Q(n, d);
    const b = ri(r, -8, 8);
    const x1 = d * ri(r, -3, 3);
    const x2 = x1 + d * ri(r, 1, 3);
    const y1 = (n * x1) / d + b;
    const y2 = (n * x2) / d + b;
    const opt = (slope, icpt, note) => {
      if (icpt === null || !Number.isInteger(icpt)) return null;
      return { t: lineQ(slope, icpt), note };
    };
    const inv = Q(d, n);
    const flip = Q(-n, d);
    const interceptFor = (sl) => y1 - qv(sl) * x1;
    return {
      prompt: `A line in the $xy$-plane passes through the points $(${x1}, ${y1})$ and $(${x2}, ${y2})$. Which of the following is an equation of this line?`,
      explanation: `First find the slope: $m = \\frac{${y2} - ${y1 < 0 ? `(${y1})` : y1}}{${x2} - ${x1 < 0 ? `(${x1})` : x1}} = \\frac{${y2 - y1}}{${x2 - x1}} = ${texQ(mq)}$. Then use a point to find the y-intercept $b$: substituting $(${x1}, ${y1})$ into $y = mx + b$ gives $${y1} = ${texQ(mq)}(${x1}) + b$, so $b = ${b}$. The equation is $${lineQ(mq, b)}$. A quick check is to substitute the second point as well: $${texQ(mq)}(${x2})${sgnStr(b)} = ${y2}$. In Desmos you can type both points into a table and graph $y_1 \\sim mx_1 + b$ to have the regression return the exact slope and intercept, or simply graph each answer choice and see which one passes through both points.`,
      ...mc(r,
        { t: lineQ(mq, b), note: `Correct. The slope is $${texQ(mq)}$ and the line passes through $(${x1}, ${y1})$ with y-intercept ${b}.` },
        [
          opt(inv, interceptFor(inv), `Inverted the slope (run over rise, $${texQ(inv)}$) and then solved for the intercept from the first point.`),
          opt(flip, interceptFor(flip), `Subtracted the coordinates in opposite orders for x and y, which flips the sign of the slope to $${texQ(flip)}$.`),
          opt(mq, y1, `Found the slope correctly but used the first point's y-value, ${y1}, as the y-intercept. That only works if the point lies on the y-axis.`),
          opt(mq, -b, `Found the slope correctly but made a sign error when isolating the intercept, getting ${-b} instead of ${b}.`),
        ]),
      steps: {
        hand: [
          `Find the slope: $m = \\frac{${y2} - ${par(y1)}}{${x2} - ${par(x1)}} = \\frac{${y2 - y1}}{${x2 - x1}} = ${texQ(mq)}$.`,
          `Put the slope and the point $(${x1}, ${y1})$ into $y = mx + b$: $${y1} = ${texQ(mq)}(${x1}) + b$.`,
          `Solve for $b$: $b = ${b}$.`,
          `Check with the other point: $${texQ(mq)}(${x2})${sgnStr(b)} = ${y2}$.`,
          `The equation of the line is $${lineQ(mq, b)}$.`,
        ],
        desmos: [
          `Click the + button and choose "table". Type ${x1} and ${x2} in the $x_1$ column and ${y1} and ${y2} in the $y_1$ column.`,
          `On the next line type $y_1 \\sim mx_1 + b$. Desmos fits the line through the two points.`,
          d === 1
            ? `Desmos reports $m = ${n}$ and $b = ${b}$.`
            : `Desmos reports $m ${regEq(n / d)}$, which is $${texQ(mq)}$, and $b = ${b}$.`,
          `Match that slope and intercept to the answer choices: $${lineQ(mq, b)}$.`,
        ],
      },
      _params: { x1, y1, x2, y2, n, d, b },
    };
  },
  check(q, h) {
    const { x1, y1, x2, y2 } = q._params;
    q.choices.forEach((txt, i) => {
      const both = h.approx(h.yOfX(txt, x1), y1) && h.approx(h.yOfX(txt, x2), y2);
      if (both !== (i === q.answer)) fail(`choice ${i}: passes both points = ${both}`);
    });
  },
};

const STANDARD_SCENARIOS = [
  { seller: 'A bakery', A: 'muffins', B: 'loaves of bread' },
  { seller: 'A bookstore', A: 'paperback books', B: 'hardcover books' },
  { seller: 'A school theater group', A: 'student tickets', B: 'adult tickets' },
  { seller: 'A garden center', A: 'small plants', B: 'large plants' },
];

const standardForm = {
  id: 'alg-lin2-standard-form',
  lesson: {
    title: 'Use a standard-form equation to find a missing count',
    idea: 'In $px + qy = T$ each term is a price times a count, so $px$ is the money from the first item and $qy$ is the money from the second. Substitute the count you are given for its variable, then solve what is left for the other variable. Finish by rereading what the question asks for.',
    trap: 'Answering with the dollars that the second item earned instead of the number of items, or dividing by the wrong price.',
  },
  skill: SK.lin2,
  difficulty: 'easy',
  format: 'spr',
  make(r) {
    const S = pick(r, STANDARD_SCENARIOS);
    const p = ri(r, 2, 9);
    const q = ri(r, 3, 14);
    if (p === q) reject();
    const a = ri(r, 3, 20);
    const b = ri(r, 2, 15);
    const T = p * a + q * b;
    return {
      prompt: `${S.seller} sells ${S.A} for ${p} dollars each and ${S.B} for ${q} dollars each. The equation $${p}x + ${q}y = ${T}$ represents the total sales, in dollars, on one day, where $x$ is the number of ${S.A} sold and $y$ is the number of ${S.B} sold. If ${a} ${S.A} were sold that day, how many ${S.B} were sold?`,
      explanation: `Substitute $x = ${a}$ into the equation: $${p}(${a}) + ${q}y = ${T}$, so $${p * a} + ${q}y = ${T}$. Subtract ${p * a} from both sides to get $${q}y = ${T - p * a}$, and divide by ${q}: $y = ${b}$. Check: ${a} ${S.A} bring in ${p * a} dollars and ${b} ${S.B} bring in ${q * b} dollars, and ${p * a} + ${q * b} = ${T}. The question asks for the number of ${S.B}, which is $y$, not the dollars they earned. In Desmos you can type $${p}(${a}) + ${q}y = ${T}$ and Desmos will show the value of $y$ as a slider-free solution by graphing it as a vertical line at the answer.`,
      ...spr(b),
      steps: {
        hand: [
          `Substitute $x = ${a}$, the number of ${S.A}, into the equation: $${p}(${a}) + ${q}y = ${T}$.`,
          `Multiply: $${p * a} + ${q}y = ${T}$.`,
          `Subtract ${p * a} from both sides: $${q}y = ${T - p * a}$.`,
          `Divide both sides by ${q}: $y = ${b}$.`,
          `The number of ${S.B} sold was ${b}.`,
        ],
        desmos: [
          `Type $${p}x + ${q}y = ${T}$ on line 1. Desmos draws the line.`,
          `Type $x = ${a}$ on line 2. This is a vertical line at the number of ${S.A} sold.`,
          `Click the point where the two lines cross (use the zoom buttons if you cannot see it). Its y-coordinate, ${b}, is the number of ${S.B} sold.`,
        ],
      },
      _params: { p, q, a, T },
    };
  },
  check(q) {
    const { p, q: price2, a, T } = q._params;
    if (p * a + price2 * q.answerValue !== T) fail('does not satisfy equation');
  },
};

const slopeStandard = {
  id: 'alg-lin2-slope-from-standard',
  lesson: {
    title: 'Find the slope of a line written in standard form',
    idea: 'Solve $Ax + By = C$ for $y$: subtract the $x$-term from both sides, then divide every term by $B$. The number multiplying $x$ is the slope, and it always works out to $-\\frac{A}{B}$.',
    trap: 'Dropping the negative sign (giving $\\frac{A}{B}$), turning the fraction upside down, or reporting the y-intercept $\\frac{C}{B}$ instead of the slope.',
  },
  skill: SK.lin2,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const a = nz(r, -9, 9);
    const b = nz(r, -9, 9);
    if (Math.abs(a) === Math.abs(b)) reject();
    const c = nz(r, -24, 24);
    if (c % b === 0 && c % a === 0 && Math.abs(c / b) === Math.abs(a / b)) reject();
    const key = Q(-a, b);
    const t = (qq, note) => ({ t: texQ(qq), v: qv(qq), note });
    return {
      prompt: `The graph of $${eqStr(a, b, c)}$ in the $xy$-plane is a line. What is the slope of the line?`,
      explanation: `Rewrite the equation in slope-intercept form, $y = mx + k$, by isolating $y$. Subtract $${poly([[a, 'x']])}$ from both sides: $${poly([[b, 'y']])} = ${poly([[-a, 'x'], [c, '']])}$. Divide every term by ${b}: $y = ${texQ(Q(-a, b))}x${c / b < 0 ? ' - ' : ' + '}${texQ(Q(Math.abs(c), Math.abs(b)))}$. The slope is the coefficient of $x$, which is $${texQ(key)}$. A shortcut worth memorizing: for a line written as $Ax + By = C$ the slope is always $-\\frac{A}{B}$. In Desmos, graph the line and click two lattice points to read the rise and run.`,
      ...mc(r,
        { ...t(key), note: `Correct. Solving for $y$ gives a slope of $-\\frac{${a}}{${b}} = ${texQ(key)}$.` },
        [
          t(Q(a, b), `Forgot to change the sign when moving $${poly([[a, 'x']])}$ to the other side, which gives $\\frac{${a}}{${b}}$.`),
          t(Q(-b, a), `Divided the wrong way: the slope is $-\\frac{A}{B}$, not $-\\frac{B}{A}$.`),
          t(Q(b, a), `Both inverted and dropped the negative sign.`),
          t(Q(c, b), `This is the y-intercept $\\frac{C}{B}$, not the slope.`),
        ]),
      steps: {
        hand: [
          `Subtract $${poly([[a, 'x']])}$ from both sides: $${poly([[b, 'y']])} = ${poly([[-a, 'x'], [c, '']])}$.`,
          `Divide every term by ${b}: $${lineQ(key, 0)}${c / b < 0 ? ' - ' : ' + '}${texQ(Q(Math.abs(c), Math.abs(b)))}$.`,
          `In $y = mx + k$ the slope is the number multiplying $x$, so the slope is $${texQ(key)}$.`,
        ],
        desmos: [
          `Type $${eqStr(a, b, c)}$ on line 1. Desmos draws the line.${zoomHint([[qv(Q(c, a)), 0], [0, qv(Q(c, b))]], 'The points where it crosses the axes')}`,
          `Click the point where the line crosses the x-axis, $(${texQ(Q(c, a))}, 0)$, and the point where it crosses the y-axis, $(0, ${texQ(Q(c, b))})$. Desmos shows them as decimals.`,
          `Slope is rise over run between those two points. Going from the x-intercept to the y-intercept, it works out to $${texQ(key)}$.`,
        ],
      },
      _params: { a, b, c },
    };
  },
  check(q, h) {
    const { a, b, c } = q._params;
    const yAt = (x) => (c - a * x) / b;
    const slope = (yAt(7) - yAt(2)) / (7 - 2);
    if (!h.approx(h.numOf(q.choices[q.answer]), slope)) fail('slope mismatch');
  },
};

/* ------------------------------------------------------------- functions */

const FN_SCENARIOS = [
  { id: 'kayak', dec: false, fn: 'C', v: 'h', intro: (f, v) => `The function $${f}$ gives the total cost, in dollars, of renting a kayak for $${v}$ hours.`,
    rate: (x) => `The cost of the rental increases by ${x} dollars for each additional hour.`,
    init: (x) => `The cost of renting the kayak for 0 hours is ${x} dollars.`, mR: [2, 15], bR: [5, 40] },
  { id: 'plant', dec: false, fn: 'H', v: 't', intro: (f, v) => `The function $${f}$ gives the height, in centimeters, of a plant $${v}$ weeks after it was first measured.`,
    rate: (x) => `The height of the plant increases by ${x} centimeters each week.`,
    init: (x) => `The height of the plant when it was first measured was ${x} centimeters.`, mR: [2, 9], bR: [6, 60] },
  { id: 'savings', dec: false, fn: 'S', v: 'w', intro: (f, v) => `The function $${f}$ gives the amount, in dollars, in a savings account $${v}$ weeks after the account was opened.`,
    rate: (x) => `The amount in the account increases by ${x} dollars each week.`,
    init: (x) => `The account contained ${x} dollars when it was opened.`, mR: [5, 40], bR: [50, 300] },
  { id: 'tank', dec: true, fn: 'V', v: 't', intro: (f, v) => `The function $${f}$ gives the volume, in gallons, of water in a tank $${v}$ minutes after the tank begins to drain.`,
    rate: (x) => `The amount of water in the tank decreases by ${x} gallons each minute.`,
    init: (x) => `The tank contained ${x} gallons of water when it began to drain.`, mR: [3, 12], bR: [60, 240] },
  { id: 'battery', dec: true, fn: 'P', v: 'h', intro: (f, v) => `The function $${f}$ gives the battery charge, in percent, of a phone $${v}$ hours after it was unplugged.`,
    rate: (x) => `The battery charge decreases by ${x} percent each hour.`,
    init: (x) => `The battery charge was ${x} percent when the phone was unplugged.`, mR: [4, 15], bR: [80, 100] },
];

const interpretLinear = {
  id: 'alg-func-interpret',
  lesson: {
    title: 'Interpret the slope and intercept of a linear function',
    idea: 'In $f(x) = mx + b$ the number multiplying the variable is the rate of change: how much the output changes for each 1 unit of input. The constant is the starting value, the output when the input is 0. Decide which role the number in the question plays, then pick the statement that gives that role and that number.',
    trap: 'Choosing a statement that uses the right number in the wrong role (calling the starting amount a rate), or missing that a negative coefficient means the quantity is going down.',
  },
  skill: SK.func,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const S = pick(r, FN_SCENARIOS);
    const mag = ri(r, S.mR[0], S.mR[1]);
    const b = ri(r, S.bR[0], S.bR[1]);
    if (mag === b) reject();
    const slope = S.dec ? -mag : mag;
    const asked = chance(r) ? 'slope' : 'intercept';
    const shown = asked === 'slope' ? slope : b;
    const expect = asked === 'slope' ? { kind: 'rate', v: mag } : { kind: 'init', v: b };
    const meta = [
      { kind: 'rate', v: mag }, { kind: 'rate', v: b }, { kind: 'init', v: mag }, { kind: 'init', v: b },
    ];
    const txt = (c) => S[c.kind](c.v);
    const noteFor = (c) => {
      if (c.kind === expect.kind && c.v === expect.v) {
        return asked === 'slope'
          ? `Correct. In $f(x) = mx + b$ the coefficient $m$ is the rate of change: how much the output changes for each 1-unit increase in the input.`
          : `Correct. The constant term $b$ is the output when the input is 0, the starting amount.`;
      }
      if (c.kind === expect.kind) return `Right kind of statement, but it uses the wrong number: ${c.v} is the ${asked === 'slope' ? 'constant term' : 'coefficient of the variable'}, not the ${asked === 'slope' ? 'rate of change' : 'starting amount'}.`;
      if (c.v === expect.v) return `Right number, but it treats the ${asked === 'slope' ? 'rate of change as the starting amount' : 'starting amount as a rate of change'}.`;
      return `Swaps both the role and the number: treats the ${asked === 'slope' ? 'constant term as a starting amount' : 'coefficient as a starting amount'} in the wrong place.`;
    };
    const keyMeta = meta.find((c) => c.kind === expect.kind && c.v === expect.v);
    const wrongMeta = meta.filter((c) => c !== keyMeta);
    const build = mc(r,
      { p: txt(keyMeta), note: noteFor(keyMeta), meta: keyMeta },
      wrongMeta.map((c) => ({ p: txt(c), note: noteFor(c), meta: c })));
    // mc() keeps only display fields; recover each choice's meta by its text.
    const metaByText = Object.fromEntries(meta.map((c) => [txt(c), c]));
    return {
      prompt: `${S.intro(S.fn, S.v)} The function is defined by $${S.fn}(${S.v}) = ${lin(slope, b, S.v)}$. Which of the following is the best interpretation of the number $${shown}$ in this context?`,
      explanation: `In a linear function written as $f(x) = mx + b$, the coefficient $m$ is the rate of change (the amount the output changes when the input increases by 1), and the constant $b$ is the output when the input is 0. Here the coefficient of $${S.v}$ is $${slope}$${S.dec ? `, and because it is negative the quantity is going down by ${mag} each ${S.v === 'h' ? 'hour' : S.id === 'tank' ? 'minute' : 'week'}` : ''}, and the constant is $${b}$, the value at $${S.v} = 0$. The number $${shown}$ is the ${asked === 'slope' ? 'coefficient' : 'constant'}, so the correct choice is the one that says: ${txt(keyMeta)} Be careful with choices that use the right number in the wrong role: a quick test is to plug in $${S.v} = 0$ (that gives ${b}, the starting value) and $${S.v} = 1$ (that gives ${b + slope}, a change of ${slope} from the start).`,
      ...build,
      steps: {
        hand: [
          `In $f(x) = mx + b$, the number multiplying the variable ($m$) is the rate of change, and the constant ($b$) is the starting value, the output when the input is 0.`,
          `Here the function is $${S.fn}(${S.v}) = ${lin(slope, b, S.v)}$, so the rate of change is $${slope}$ and the starting value is $${b}$.`,
          `The number asked about, $${shown}$, is the ${asked === 'slope' ? 'coefficient, so it is the rate of change' : 'constant, so it is the starting value'}.`,
          `${S.dec && asked === 'slope' ? 'The rate is negative, so the quantity goes down. ' : ''}The correct statement is: ${txt(keyMeta)}`,
        ],
        desmos: [
          `Type $f(x) = ${lin(slope, b, 'x')}$ on line 1. Desmos uses $x$ for the input.`,
          `Type $f(0)$ on line 2. Desmos shows $${b}$, the starting value.`,
          `Type $f(1)$ on line 3. Desmos shows $${b + slope}$, a change of $${slope}$ for 1 more unit of input, so $${slope}$ is the rate of change.`,
          `The number $${shown}$ is the ${asked === 'slope' ? 'rate of change' : 'starting value'}, so choose the statement that says so.`,
        ],
      },
      _params: { sid: S.id, asked, mag, b, slope, meta: build.choices.map((c) => metaByText[c]) },
    };
  },
  check(q) {
    const { asked, mag, b, meta } = q._params;
    const expect = asked === 'slope' ? { kind: 'rate', v: mag } : { kind: 'init', v: b };
    const hits = meta.filter((c) => c.kind === expect.kind && c.v === expect.v).length;
    if (hits !== 1) fail('expected exactly one matching choice');
    const k = meta[q.answer];
    if (k.kind !== expect.kind || k.v !== expect.v) fail('key meta mismatch');
    if (!q.choices[q.answer].includes(String(expect.v))) fail('key text lacks value');
  },
};

const funcValues = {
  id: 'alg-func-values',
  lesson: {
    title: 'Find a value of a linear function from two known values',
    idea: 'Treat the two known values as points. The slope is the change in $f(x)$ divided by the change in $x$. Use one point to find $b$ in $f(x) = mx + b$, or step from the nearer point by the slope times the extra distance, and then evaluate at the input you were asked about.',
    trap: 'Dividing the change in $x$ by the change in $f(x)$, or stepping the wrong number of units from the point you started with.',
  },
  skill: SK.func,
  difficulty: 'medium',
  format: 'spr',
  make(r) {
    const mm = nz(r, -6, 6);
    const b0 = ri(r, -10, 25);
    const x1 = ri(r, 0, 5);
    const x2 = x1 + ri(r, 2, 5);
    const c = x2 + ri(r, 3, 9);
    const y1 = mm * x1 + b0;
    const y2 = mm * x2 + b0;
    const ans = mm * c + b0;
    if (Math.abs(ans) > 400) reject();
    return {
      prompt: `The function $f$ is linear. The value of $f(${x1})$ is ${y1} and the value of $f(${x2})$ is ${y2}. What is the value of $f(${c})$?`,
      explanation: `A linear function changes by a constant amount for each unit increase in $x$, so first find that rate: $\\frac{${y2} - ${y1 < 0 ? `(${y1})` : y1}}{${x2} - ${x1}} = \\frac{${y2 - y1}}{${x2 - x1}} = ${mm}$. Going from $x = ${x2}$ to $x = ${c}$ is ${c - x2} more units, so $f(${c}) = ${y2} ${mm < 0 ? '-' : '+'} ${Math.abs(mm)}(${c - x2}) = ${ans}$. You can also write the whole function, $f(x) = ${lin(mm, b0)}$, and evaluate it. To check in Desmos, enter the two points as a table, add a regression $y_1 \\sim mx_1 + b$, and then evaluate at $x = ${c}$.`,
      ...spr(ans),
      steps: {
        hand: [
          `Find the slope from the two values: $m = \\frac{${y2} - ${par(y1)}}{${x2} - ${x1}} = \\frac{${y2 - y1}}{${x2 - x1}} = ${mm}$.`,
          `Use $f(${x1}) = ${y1}$ to find $b$: $${y1} = ${mm}(${x1}) + b$, so $b = ${b0}$.`,
          `So the function is $f(x) = ${lin(mm, b0)}$.`,
          `Evaluate it at $x = ${c}$: $f(${c}) = ${mm}(${c})${sgnStr(b0)} = ${ans}$.`,
        ],
        desmos: [
          `Click + and choose "table". Type ${x1} and ${x2} in the $x_1$ column and ${y1} and ${y2} in the $y_1$ column.`,
          `On the next line type $y_1 \\sim mx_1 + b$. Desmos reports $m = ${mm}$ and $b = ${b0}$.`,
          `Type $m \\cdot ${c} + b$ on a new line. Desmos evaluates it and shows $${ans}$, the value of $f(${c})$.`,
        ],
      },
      _params: { x1, y1, x2, y2, c },
    };
  },
  check(q) {
    const { x1, y1, x2, y2, c } = q._params;
    const t = (c - x1) / (x2 - x1);
    if (Math.abs(y1 + t * (y2 - y1) - q.answerValue) > 1e-9) fail('interpolation mismatch');
  },
};

const funcIncrement = {
  id: 'alg-func-increment',
  lesson: {
    title: 'Use a condition like f(x + 2) - f(x) = 6 to find the slope',
    idea: 'The statement $f(x + p) - f(x) = q$ says the output rises by $q$ every time the input rises by $p$. For a linear function that makes the slope $\\frac{q}{p}$, not $q$. Then multiply the slope by the total change in the input and add the result to the known value.',
    trap: 'Treating the jump $q$ as the slope itself, or multiplying the slope by the input instead of by the change in input.',
  },
  skill: SK.func,
  difficulty: 'hard',
  format: 'mc',
  make(r) {
    const p = ri(r, 2, 6);
    const mm = nz(r, -8, 9);
    const q = p * mm;
    const a = ri(r, 1, 8);
    const b = a + ri(r, 5, 15);
    const rr = ri(r, 5, 40);
    const key = rr + mm * (b - a);
    const v = (val, note) => ({ t: String(val), v: val, note });
    return {
      prompt: `The linear function $f$ satisfies $f(x + ${p}) - f(x) = ${q}$ for every real number $x$. If $f(${a}) = ${rr}$, what is the value of $f(${b})$?`,
      explanation: `The condition says that when $x$ increases by ${p}, $f(x)$ increases by ${q}. For a linear function that means the slope is $\\frac{${q}}{${p}} = ${mm}$. The input moves from ${a} to ${b}, a change of ${b - a}, so the output changes by $${mm} \\cdot ${b - a} = ${mm * (b - a)}$. Starting from $f(${a}) = ${rr}$, we get $f(${b}) = ${rr}${sgnStr(mm * (b - a))} = ${key}$. A common trap is to use ${q} as if it were the slope, but ${q} is the change over ${p} units, not over 1 unit. To verify in Desmos, define $f(x) = ${mm}(x - ${a}) + ${rr}$ and check that $f(x + ${p}) - f(x)$ is ${q} at a couple of values of $x$.`,
      ...mc(r,
        { ...v(key, `Correct. The slope is $${q} \\div ${p} = ${mm}$, and $f(${b}) = ${rr} + ${mm}(${b - a}) = ${key}$.`) },
        [
          v(rr + q * (b - a), `Treated ${q} as the slope instead of dividing by ${p}, so the output was changed by $${q}(${b - a})$.`),
          v(rr + mm * b, `Multiplied the slope by ${b} instead of by the change in input, ${b - a}.`),
          v(mm * (b - a), `Found the total change in output but forgot to add the starting value $f(${a}) = ${rr}$.`),
          v(rr - mm * (b - a), `Subtracted the change in output from $f(${a})$ instead of adding it.`),
          v(rr + q, `Applied the ${q}-unit jump only once instead of scaling to the full distance from ${a} to ${b}.`),
          v(rr + mm, `Added the slope ${mm} only once, as if the input rose by 1, instead of multiplying it by the change in input, ${b - a}.`),
          v(rr + mm * (a + b), `Wrote $f(x) = ${poly([[mm, 'x']])} + c$ but made a sign error solving $f(${a}) = ${rr}$, getting $c = ${rr + mm * a}$ instead of $${rr - mm * a}$.`),
        ]),
      steps: {
        hand: [
          `The condition $f(x + ${p}) - f(x) = ${q}$ says the output changes by ${q} whenever the input increases by ${p}.`,
          `Divide to get the change for 1 unit of input, which is the slope: $m = \\frac{${q}}{${p}} = ${mm}$.`,
          `The input goes from ${a} to ${b}, a change of ${b - a}, so the output changes by $${mm}(${b - a}) = ${mm * (b - a)}$.`,
          `Add that change to $f(${a}) = ${rr}$: $f(${b}) = ${rr}${sgnStr(mm * (b - a))} = ${key}$.`,
        ],
        desmos: [
          `Type $\\frac{${q}}{${p}}$ on line 1. Desmos shows the slope, $${mm}$.`,
          `Type $f(x) = ${mm}(x - ${a})${sgnStr(rr)}$ on line 2. It has slope $${mm}$ and $f(${a}) = ${rr}$.`,
          `Type $f(x + ${p}) - f(x)$ on line 3. Desmos draws a flat line at $y = ${q}$, which confirms the function fits the condition.${zoomHint([[0, q]], 'The flat line', false)}`,
          `Type $f(${b})$ on line 4. Desmos shows $${key}$.`,
        ],
      },
      _params: { p, q, a, b, rr },
    };
  },
  check(q, h) {
    const { p, q: dq, a, b, rr } = q._params;
    const mm = dq / p;
    const f = (x) => rr + mm * (x - a);
    if (!h.approx(f(3 + p) - f(3), dq)) fail('f does not satisfy the condition');
    if (!h.approx(h.numOf(q.choices[q.answer]), f(b))) fail('f(b) mismatch');
  },
};

/* --------------------------------------------------------------- systems */

function systemPoint(r, mode) {
  let x0; let y0; let eq1; let eq2; let det; let lines;
  if (mode === 'sub') {
    const k = nz(r, -4, 4);
    x0 = nz(r, -5, 7);
    const c = nz(r, -8, 8);
    y0 = k * x0 + c;
    if (y0 === 0 || Math.abs(y0) > 20) reject();
    const a = nz(r, -4, 5);
    const b = nz(r, -4, 5);
    det = -k * b - a;
    if (det === 0) reject();
    const d = a * x0 + b * y0;
    eq1 = `y = ${lin(k, c)}`;
    eq2 = eqStr(a, b, d);
    lines = [[-k, 1, c], [a, b, d]];
    const expl = `The first equation already gives $y$ in terms of $x$, so substitute $${lin(k, c)}$ for $y$ in the second equation: $${poly([[a, 'x']])}${b < 0 ? ' - ' : ' + '}${Math.abs(b) === 1 ? '' : Math.abs(b)}(${lin(k, c)}) = ${d}$. Distribute and combine like terms: $${lin(a + b * k, b * c)} = ${d}$, so $${poly([[a + b * k, 'x']])} = ${d - b * c}$ and $x = ${x0}$. Then $y = ${k === 1 ? '' : k === -1 ? '-' : k}(${x0})${sgnStr(c)} = ${y0}$. The solution is $(${x0}, ${y0})$. In Desmos, enter both equations and click the point where the graphs cross.`;
    const hand = [
      `The first equation already gives $y$, so substitute $${lin(k, c)}$ for $y$ in the second equation: $${poly([[a, 'x']])}${b < 0 ? ' - ' : ' + '}${Math.abs(b) === 1 ? '' : Math.abs(b)}(${lin(k, c)}) = ${d}$.`,
      `Distribute and combine like terms: $${lin(a + b * k, b * c)} = ${d}$.`,
      `Move the number to the right side: $${poly([[a + b * k, 'x']])} = ${d - b * c}$, so $x = ${x0}$.`,
      `Substitute $x = ${x0}$ into the first equation: $y = ${prod(k, x0)}${sgnStr(c)} = ${y0}$.`,
      `The solution is $(${x0}, ${y0})$.`,
    ];
    return { x0, y0, eq1, eq2, lines, expl, hand };
  }
  x0 = nz(r, -6, 8);
  y0 = nz(r, -6, 8);
  const [a1, b1, a2, b2] = [nz(r, -6, 6), nz(r, -6, 6), nz(r, -6, 6), nz(r, -6, 6)];
  det = a1 * b2 - a2 * b1;
  if (det === 0) reject();
  const c1 = a1 * x0 + b1 * y0;
  const c2 = a2 * x0 + b2 * y0;
  eq1 = eqStr(a1, b1, c1);
  eq2 = eqStr(a2, b2, c2);
  lines = [[a1, b1, c1], [a2, b2, c2]];
  const expl = `Use elimination. Multiply the first equation by ${b2} and the second by ${b1} so the $y$-coefficients match: $${eqStr(a1 * b2, b1 * b2, c1 * b2)}$ and $${eqStr(a2 * b1, b2 * b1, c2 * b1)}$. Subtract the second from the first: $${poly([[a1 * b2 - a2 * b1, 'x']])} = ${c1 * b2 - c2 * b1}$, so $x = ${x0}$. Substitute into the first equation: $${a1}(${x0}) + ${b1 < 0 ? `(${b1})` : b1}y = ${c1}$, which gives $y = ${y0}$. The solution is $(${x0}, ${y0})$ and you can confirm it in the second equation: $${a2}(${x0}) + ${b2 < 0 ? `(${b2})` : b2}(${y0}) = ${c2}$. In Desmos, graph both lines and click the intersection.`;
  const hand = [
    `Make the $y$-coefficients match: multiply the first equation by ${b2} and the second by ${b1}, which gives $${eqStr(a1 * b2, b1 * b2, c1 * b2)}$ and $${eqStr(a2 * b1, b2 * b1, c2 * b1)}$.`,
    `Subtract the second equation from the first so that $y$ cancels: $${poly([[a1 * b2 - a2 * b1, 'x']])} = ${c1 * b2 - c2 * b1}$, so $x = ${x0}$.`,
    `Substitute $x = ${x0}$ into the first equation: $${a1 * x0}${sgnTerm(b1, 'y')} = ${c1}$, so $${poly([[b1, 'y']])} = ${c1 - a1 * x0}$ and $y = ${y0}$.`,
    `The solution is $(${x0}, ${y0})$.`,
  ];
  return { x0, y0, eq1, eq2, lines, expl, hand };
}

function systemTemplate(id, difficulty, mode) {
  return {
    id,
    skill: SK.sys,
    difficulty,
    format: 'mc',
    make(r) {
      const { x0, y0, eq1, eq2, lines, expl, hand } = systemPoint(r, mode);
      const pt = (x, y) => `(${x}, ${y})`;
      return {
        prompt: `$$${eq1}$$ $$${eq2}$$ The solution to the system of equations above is $(x, y)$. What is the solution?`,
        explanation: expl,
        ...mc(r,
          { t: pt(x0, y0), note: `Correct. This point satisfies both equations.` },
          [
            { t: pt(y0, x0), note: `Reversed the coordinates, giving $(y, x)$ instead of $(x, y)$.` },
            { t: pt(x0, -y0), note: `Solved for $x$ correctly but made a sign error when finding $y$.` },
            { t: pt(-x0, y0), note: `Made a sign error when finding $x$ and then used the correct $y$.` },
            { t: pt(-x0, -y0), note: `Reversed the sign of both values, which comes from subtracting the equations in the wrong order.` },
            { t: pt(x0 + 1, y0), note: `Close, but an arithmetic slip in the elimination step moves $x$ off by 1, so the point no longer satisfies both equations.` },
          ]),
        steps: {
          hand,
          desmos: [
            `Type $${eq1}$ on line 1 and $${eq2}$ on line 2.`,
            `Click the point where the two graphs cross (zoom out if you cannot see it). Desmos shows $(${x0}, ${y0})$.`,
            `The intersection point is the solution of the system: $(${x0}, ${y0})$.`,
          ],
          figure: {
            type: 'graph',
            alt: `The graphs of the two equations are lines that cross at (${x0}, ${y0}), the solution of the system.`,
            ...squareWindow([[x0, y0]]),
            lines: [lineOfABC(lines[0]), { ...lineOfABC(lines[1]), tone: 2 }],
            points: [{ at: [x0, y0], label: ptLabel(x0, y0) }],
          },
        },
        _params: { x0, y0, lines },
      };
    },
    check(q) {
      const { lines } = q._params;
      q.choices.forEach((txt, i) => {
        const [x, y] = ptOf(txt);
        const both = lines.every(([a, b, c]) => a * x + b * y === c);
        if (both !== (i === q.answer)) fail(`choice ${i} satisfies both = ${both}`);
      });
    },
  };
}

const systemSub = {
  ...systemTemplate('alg-sys-solve-substitution', 'easy', 'sub'),
  lesson: {
    title: 'Solve a system of equations by substitution',
    idea: 'When one equation already gives $y$ in terms of $x$ (or is easy to rewrite that way), substitute that expression for $y$ in the other equation. You get an equation with only $x$ in it. Solve it, then put the x-value back into the first equation to get $y$.',
    trap: 'Dropping the parentheses when you substitute an expression with several terms, so a minus sign is not distributed, or giving the answer as $(y, x)$ instead of $(x, y)$.',
  },
};
const systemElim = {
  ...systemTemplate('alg-sys-solve-elimination', 'medium', 'elim'),
  lesson: {
    title: 'Solve a system of equations by elimination',
    idea: 'Write both equations as $Ax + By = C$. Multiply one or both equations so that one variable has matching coefficients, then add or subtract the equations to cancel that variable. Solve for the other variable and substitute back.',
    trap: 'Multiplying the left side of an equation but not its right side, or subtracting the equations term by term with a sign slip.',
  },
};

const systemNoSolution = {
  id: 'alg-sys-parameter-k',
  lesson: {
    title: 'Find k so a system has no solution or infinitely many',
    idea: 'Two lines with the same slope never meet, so the system has no solution, unless they are the same line, which gives infinitely many solutions. Compare the two equations term by term: find the multiplier from the coefficients that do not contain $k$, and apply it to the term that does. Then compare the constants: if they scale by the same multiplier it is the same line, otherwise the lines are parallel.',
    trap: 'Scaling the constants when the question wants no solution (that gives the same line), or taking the multiplier from the wrong pair of terms.',
  },
  skill: SK.sys,
  difficulty: 'hard',
  format: 'spr',
  make(r) {
    const mode = chance(r) ? 'none' : 'inf';
    const a = nz(r, -6, 6);
    const b = nz(r, -6, 6);
    const c = nz(r, -8, 8);
    const t = pick(r, [-3, -2, 2, 3, 4]);
    let eq2; let k; let m2 = 0;
    if (mode === 'none') {
      m2 = t * c + nz(r, -6, 6);
      k = t * a;
      eq2 = `${poly([[1, 'kx'], [t * b, 'y']])} = ${m2}`;
    } else {
      k = t * c;
      eq2 = `${poly([[t * a, 'x'], [t * b, 'y']])} = k`;
    }
    if (Math.abs(k) > 99) reject();
    return {
      prompt: `$$${eqStr(a, b, c)}$$ $$${eq2}$$ In the system of equations above, $k$ is a constant. If the system has ${mode === 'none' ? 'no solution' : 'infinitely many solutions'}, what is the value of $k$?`,
      explanation: mode === 'none'
        ? `A system of two linear equations has no solution when the lines are parallel but not identical: the coefficients of $x$ and $y$ are proportional, but the constants are not. The $y$-coefficients are ${b} and ${t * b}, so the second equation's left side must be ${t} times the first's. That means $k = ${t} \\cdot ${a < 0 ? `(${a})` : a} = ${k}$. Check the constants: ${t} times ${c} is ${t * c}, but the second equation has ${m2}, so the lines are parallel and distinct, which confirms there is no solution. In Desmos, replace $k$ with a slider and watch the lines become parallel at $k = ${k}$.`
        : `A system has infinitely many solutions when the two equations describe the same line, so the second equation must be a multiple of the first. The coefficients of $x$ and $y$ in the second equation are ${t * a} and ${t * b}, which are ${t} times ${a} and ${b}. So the constant must also be ${t} times the first constant: $k = ${t} \\cdot ${c < 0 ? `(${c})` : c} = ${k}$. In Desmos, graph both lines with $k$ as a slider; the second line lands exactly on the first when $k = ${k}$.`,
      ...spr(k),
      steps: {
        hand: mode === 'none'
          ? [
            `A system has no solution when the lines are parallel but not the same line: the coefficients of $x$ and $y$ are proportional, but the constants are not.`,
            `Compare the $y$-coefficients: ${t * b} is ${t} times ${b}, so the second equation's $x$-coefficient must be ${t} times ${a}.`,
            `That gives $k = ${prod(t, a)} = ${k}$.`,
            `Check the constants: ${t} times ${c} is ${t * c}, but the second equation has ${m2}. They are different, so the lines are parallel and there is no solution.`,
            `So $k = ${k}$.`,
          ]
          : [
            `A system has infinitely many solutions when both equations describe the same line, so the second equation must be a multiple of the first.`,
            `Compare the coefficients: ${t * b} is ${t} times ${b}, and ${t * a} is ${t} times ${a}, so the second equation is the first one times ${t}.`,
            `Multiply the constant of the first equation by ${t} too: $k = ${prod(t, c)} = ${k}$.`,
            `So $k = ${k}$.`,
          ],
        desmos: [
          `Type $${eqStr(a, b, c)}$ on line 1 and $${eq2}$ on line 2. Click "add slider" for $k$ when Desmos offers it.`,
          sliderSetup('k', k),
          mode === 'none'
            ? `Move $k$ until the two lines are parallel and no intersection point appears. That happens at $k = ${k}$.`
            : `Move $k$ until line 2 lies exactly on top of line 1. That happens at $k = ${k}$.`,
        ],
      },
      _params: { mode, a, b, c, t, m2 },
    };
  },
  check(q) {
    const { mode, a, b, c, t, m2 } = q._params;
    const k = q.answerValue;
    const a2 = mode === 'none' ? k : t * a;
    const b2 = t * b;
    const c2 = mode === 'none' ? m2 : k;
    if (a * b2 - a2 * b !== 0) fail('lines not parallel');
    const consistent = a * c2 - a2 * c === 0 && b * c2 - b2 * c === 0;
    if (consistent !== (mode === 'inf')) fail('consistency wrong for mode ' + mode);
  },
};

const WORD_SCENARIOS = [
  { event: 'a school play', a: 'adult', c: 'student' },
  { event: 'a community concert', a: 'adult', c: 'child' },
  { event: 'a science museum exhibit', a: 'adult', c: 'youth' },
];

const systemWord = {
  id: 'alg-sys-word-problem',
  lesson: {
    title: 'Set up and solve a system from a word problem',
    idea: 'Name two unknowns, then write one equation for the totals of the items and one for the totals of the money. Solve the system by substitution or elimination. Finally reread the question, because it may ask for only one of the unknowns.',
    trap: 'Solving correctly but giving the other unknown as the answer, or swapping the two prices when writing the money equation.',
  },
  skill: SK.sys,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const S = pick(r, WORD_SCENARIOS);
    const pc = ri(r, 3, 9);
    const pa = pc + ri(r, 2, 8);
    // Both counts are multiples of pa / gcd(pa, pc), and the total is even, so
    // the wrong answers that divide by the adult price (R / pa, (R - pc*N) / pa)
    // or split the total in half are whole numbers of tickets like the key, not
    // decimals a student could rule out at sight.
    const g = pa / gcd(pa, pc);
    const x0 = g * ri(r, Math.ceil(12 / g), Math.floor(90 / g));
    const y0 = g * ri(r, Math.ceil(12 / g), Math.floor(90 / g));
    if (x0 === y0 || (x0 + y0) % 2 !== 0) reject();
    const N = x0 + y0;
    const R = pa * x0 + pc * y0;
    const v = (val, note) => ({ t: texNum(val), v: val, note });
    return {
      prompt: `For ${S.event}, ${S.a} tickets cost ${pa} dollars each and ${S.c} tickets cost ${pc} dollars each. A total of ${N} tickets were sold, and the total revenue from ticket sales was ${R} dollars. How many ${S.a} tickets were sold?`,
      explanation: `Let $a$ be the number of ${S.a} tickets and $s$ the number of ${S.c} tickets. The ticket count gives $a + s = ${N}$ and the revenue gives $${pa}a + ${pc}s = ${R}$. Solve the first for $s$: $s = ${N} - a$. Substitute: $${pa}a + ${pc}(${N} - a) = ${R}$, so $${pa}a + ${pc * N} - ${pc}a = ${R}$ and $${pa - pc}a = ${R - pc * N}$. Dividing by ${pa - pc} gives $a = ${x0}$. Check: ${x0} ${S.a} tickets and ${N - x0} ${S.c} tickets total ${N} tickets, and ${pa}(${x0}) + ${pc}(${y0}) = ${R}. The question asks for ${S.a} tickets, not ${S.c} tickets. In Desmos, graph $y = ${N} - x$ and $y = \\frac{${R} - ${pa}x}{${pc}}$ and read the x-coordinate of the intersection.`,
      ...mc(r,
        { ...v(x0, `Correct. Solving $a + s = ${N}$ and $${pa}a + ${pc}s = ${R}$ gives $a = ${x0}$.`) },
        [
          v(y0, `Found the number of ${S.c} tickets, $s = ${y0}$, which is the other variable in the system.`),
          v(N / 2, `Assumed an equal split of the ${N} tickets between the two kinds, which ignores the revenue information.`),
          v(R / pa, `Divided the revenue by the ${S.a} price, as if every ticket sold were an ${S.a} ticket.`),
          Number.isInteger(R / (pa + pc)) && v(R / (pa + pc), `Divided the revenue by the sum of the two prices, which does not correspond to any quantity in the problem.`),
          v((R - pc * N) / pa, `Dropped the $-${pc}a$ term after distributing, so solved $${pa}a = ${R - pc * N}$ instead of $${pa - pc}a = ${R - pc * N}$.`),
          R - pc * N < N && v(R - pc * N, `Stopped at $${pa - pc}a = ${R - pc * N}$ and forgot to divide both sides by ${pa - pc}.`),
        ]),
      steps: {
        hand: [
          `Let $a$ be the number of ${S.a} tickets and $s$ the number of ${S.c} tickets.`,
          `The ticket count gives $a + s = ${N}$ and the revenue gives $${pa}a + ${pc}s = ${R}$.`,
          `Solve the first equation for $s$, $s = ${N} - a$, and substitute into the second: $${pa}a + ${pc}(${N} - a) = ${R}$.`,
          `Distribute and combine like terms: $${pa}a + ${pc * N} - ${pc}a = ${R}$, so $${pa - pc}a = ${R - pc * N}$.`,
          `Divide both sides by ${pa - pc}: $a = ${x0}$. So ${x0} ${S.a} tickets were sold.`,
        ],
        desmos: [
          `Let $x$ be the number of ${S.a} tickets and $y$ the number of ${S.c} tickets. Type $x + y = ${N}$ on line 1 and $${pa}x + ${pc}y = ${R}$ on line 2.`,
          `Zoom out until you can see where the lines cross, then click the intersection. Desmos shows $(${x0}, ${y0})$.`,
          `The x-coordinate, ${x0}, is the number of ${S.a} tickets sold.`,
        ],
      },
      _params: { pa, pc, N, R },
    };
  },
  check(q, h) {
    const { pa, pc, N, R } = q._params;
    const x = h.numOf(q.choices[q.answer]);
    if (!Number.isInteger(x) || pa * x + pc * (N - x) !== R) fail('does not satisfy the system');
    q.choices.forEach((txt, i) => {
      const xx = h.numOf(txt);
      if ((pa * xx + pc * (N - xx) === R) !== (i === q.answer)) fail(`choice ${i} also satisfies`);
    });
  },
};

/* ------------------------------------------------------------ inequalities */

const ineqContext = {
  id: 'alg-ineq-word-problem',
  lesson: {
    title: 'Write an inequality from a word problem',
    idea: 'Build the quantity as a starting amount plus a rate times the number of items. Then choose the sign from the wording: "at most" or "maximum" means $\\le$, and "at least" or "minimum" means $\\ge$. Make sure the fixed amount is added once and only the rate is multiplied by $x$.',
    trap: 'Reversing the sign ("at most" does not mean $\\ge$), or multiplying the starting amount by $x$ while adding the rate.',
  },
  skill: SK.ineq,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const mode = chance(r) ? 'most' : 'least';
    const w = ri(r, 3, 15);
    const L = ri(r, 20, 90);
    const T = L + w * ri(r, 6, 20) + (chance(r) ? ri(r, 1, w - 1) : 0);
    const op = mode === 'most' ? '\\le' : '\\ge';
    const flip = mode === 'most' ? '\\ge' : '\\le';
    const ineq = (lhs, o, rhs) => ({ t: `${lhs} ${o} ${rhs}` });
    const key = poly([[w, 'x'], [L, '']]);
    const prompt = mode === 'most'
      ? `A delivery truck can carry a maximum load of ${T} pounds. The truck is already carrying ${L} pounds of supplies, and each crate that will be added weighs ${w} pounds. Which inequality represents the possible number of crates, $x$, that can be added to the truck?`
      : `A student needs to earn at least ${T} dollars for a trip. The student has already saved ${L} dollars and earns ${w} dollars for each lawn mowed. Which inequality represents the possible number of lawns, $x$, the student could mow to reach the goal?`;
    return {
      prompt,
      explanation: mode === 'most'
        ? `The total weight is the weight already on the truck plus the weight of the crates: $${key}$ pounds. "At most ${T} pounds" means the total can equal ${T} or be less, so the inequality is $${key} \\le ${T}$. Solving, $x \\le ${texNum((T - L) / w)}$, which tells you the greatest number of crates is ${Math.floor((T - L) / w)}. Watch for the other starting amount: the ${L} pounds are added once and do not get multiplied by $x$. In Desmos, graph $y = ${key}$ and $y = ${T}$ and see where the first line stays at or below the second.`
        : `The student's total savings is the amount already saved plus the earnings from mowing: $${key}$ dollars. "At least ${T} dollars" means the total must be ${T} or more, so $${key} \\ge ${T}$. Solving, $x \\ge ${texNum((T - L) / w)}$, so the student needs to mow at least ${Math.ceil((T - L) / w)} lawns. The ${L} dollars are a one-time starting amount; only the ${w} dollars is multiplied by $x$. In Desmos, graph $y = ${key}$ and $y = ${T}$ and see where the first line is at or above the second.`,
      ...mc(r,
        { ...ineq(key, op, T), note: `Correct. Starting amount plus ${w} per unit, compared with ${T} using ${mode === 'most' ? '"at most"' : '"at least"'}.` },
        [
          ineq(key, flip, T) && { ...ineq(key, flip, T), note: `Reversed the inequality direction: ${mode === 'most' ? '"at most" means less than or equal' : '"at least" means greater than or equal'}.` },
          { ...ineq(poly([[w, 'x']]), op, T), note: `Left out the ${L} that is already in place, so the ${mode === 'most' ? 'existing load' : 'savings'} is ignored.` },
          { ...ineq(poly([[w, 'x'], [-L, '']]), op, T), note: `Subtracted the ${L} instead of adding it to the new ${mode === 'most' ? 'weight' : 'earnings'}.` },
          { ...ineq(poly([[L, 'x'], [w, '']]), op, T), note: `Swapped the roles of the numbers: ${L} is the fixed amount, and ${w} is the amount per ${mode === 'most' ? 'crate' : 'lawn'}.` },
        ]),
      steps: {
        hand: mode === 'most'
          ? [
            `The truck already carries ${L} pounds, and each of the $x$ crates adds ${w} pounds, so the total weight is $${key}$ pounds.`,
            `The ${L} is added once, and only the ${w} is multiplied by $x$.`,
            `"Maximum load of ${T} pounds" means the total can be ${T} or less, so use $\\le$.`,
            `The inequality is $${key} ${op} ${T}$.`,
          ]
          : [
            `The student has saved ${L} dollars and earns ${w} dollars for each of the $x$ lawns, so the total is $${key}$ dollars.`,
            `The ${L} is a one-time amount, and only the ${w} is multiplied by $x$.`,
            `"At least ${T} dollars" means the total must be ${T} or more, so use $\\ge$.`,
            `The inequality is $${key} ${op} ${T}$.`,
          ],
        desmos: [
          `Type $y = ${key}$ on line 1 and $y = ${T}$ on line 2.${zoomHint([[(T - L) / w, T]], 'The point where they cross')} Click where they cross: $x ${eqOrApprox(Q(T - L, w))}$.`,
          `Type the inequality $${key} ${op} ${T}$ on line 3. Desmos shades where it is true: everything to the ${mode === 'most' ? 'left' : 'right'} of a vertical line through the crossing point from step 1.`,
          `Compare the other choices the same way: a reversed sign shades the wrong side, and a different left side puts the boundary somewhere else.`,
        ],
      },
      _params: { mode, w, L, T },
    };
  },
  check(q, h) {
    const { mode, w, L, T } = q._params;
    const truth = (x) => (mode === 'most' ? w * x + L <= T : w * x + L >= T);
    q.choices.forEach((txt, i) => {
      const rel = h.parseRel(txt);
      let same = true;
      for (let x = 0; x <= 60; x += 1) if (h.relHolds(rel, { x }) !== truth(x)) same = false;
      if (same !== (i === q.answer)) fail(`choice ${i} equivalent=${same}`);
    });
  },
};

const ineqGreatest = {
  id: 'alg-ineq-greatest-integer',
  lesson: {
    title: 'Find the greatest integer that satisfies an inequality',
    idea: 'Solve the inequality like an equation, but reverse the sign whenever you multiply or divide by a negative number. Then pick the greatest whole number that fits. If the boundary value is a whole number and the inequality is strict ($<$ or $>$), the boundary itself does not count.',
    trap: 'Forgetting to reverse the inequality after dividing by a negative number, or counting the boundary value when the inequality is strict.',
  },
  skill: SK.ineq,
  difficulty: 'medium',
  format: 'spr',
  make(r) {
    const type = chance(r) ? 'A' : 'B';
    const a = ri(r, 2, 9);
    const q = ri(r, -20, 20);
    const rr = ri(r, -30, 40);
    let ans; let ineq; let explain;
    if (type === 'A') {
      const bound = (rr - q) / a;
      ans = Math.ceil(bound) - 1;
      ineq = `${lin(a, q)} < ${rr}`;
      explain = `Subtract ${q} from both sides: $${poly([[a, 'x']])} < ${rr - q}$. Divide by ${a}: $x < ${texNum(bound)}$. Because the inequality is strict, $x$ cannot equal ${texNum(bound)}${Number.isInteger(bound) ? ', which is a whole number, so the greatest integer is one less' : ''}. The greatest integer less than ${texNum(bound)} is ${ans}.`;
    } else {
      const bound = (q - rr) / a;
      ans = Math.floor(bound);
      ineq = `${lin(-a, q)} \\ge ${rr}`;
      explain = `Subtract ${q} from both sides: $${poly([[-a, 'x']])} \\ge ${rr - q}$. Divide by $${-a}$, and remember that dividing by a negative number reverses the inequality: $x \\le ${texNum(bound)}$. The greatest integer that is less than or equal to ${texNum(bound)} is ${ans}.`;
    }
    if (Math.abs(ans) > 99) reject();
    const bq = type === 'A' ? Q(rr - q, a) : Q(q - rr, a);
    const isol = q === 0 ? 'There is no number to move, so ' : `${q > 0 ? `Subtract ${q} from` : `Add ${-q} to`} both sides: `;
    const bdTail = bq.d === 1 ? '' : ` (about ${dec(qv(bq))})`;
    return {
      prompt: `What is the greatest integer value of $x$ that satisfies the inequality $${ineq}$?`,
      explanation: `${explain} In Desmos, graph the inequality $${ineq.replace('\\ge', '\\ge')}$ with $x$ as the variable (or graph both sides as functions) and read the boundary from the intersection point.`,
      ...spr(ans),
      steps: {
        hand: type === 'A'
          ? [
            `${isol}$${poly([[a, 'x']])} < ${rr - q}$.`,
            `Divide both sides by ${a}. It is positive, so the inequality keeps its direction: $x < ${texQ(bq)}$${bdTail}.`,
            bq.d === 1
              ? `The inequality is strict, so $x$ cannot equal ${bq.n}. The greatest integer below ${bq.n} is ${ans}.`
              : `The greatest integer less than ${dec(qv(bq))} is ${ans}.`,
            `The greatest integer value of $x$ is $${ans}$.`,
          ]
          : [
            `${isol}$${poly([[-a, 'x']])} \\ge ${rr - q}$.`,
            `Divide both sides by ${-a}. Dividing by a negative number reverses the inequality: $x \\le ${texQ(bq)}$${bdTail}.`,
            bq.d === 1
              ? `The inequality allows equality, so $x$ can equal ${bq.n}, and ${ans} is the greatest integer that fits.`
              : `The greatest integer less than or equal to ${dec(qv(bq))} is ${ans}.`,
            `The greatest integer value of $x$ is $${ans}$.`,
          ],
        desmos: [
          `Type $y = ${type === 'A' ? lin(a, q) : lin(-a, q)}$ on line 1 and $y = ${rr}$ on line 2.`,
          `Click the point where the two graphs cross. Its x-coordinate is the boundary: $x ${eqOrApprox(bq)}$.`,
          type === 'A'
            ? `The first line is below $y = ${rr}$ to the left of the crossing, so $x$ must be less than the boundary.${bq.d === 1 ? ' The inequality is strict, so the boundary itself does not count.' : ''}`
            : `The first line slopes down, so it is at or above $y = ${rr}$ to the left of the crossing: $x$ must be at most the boundary.`,
          `The greatest whole number that fits is $${ans}$.`,
        ],
        figure: {
          type: 'numberline',
          alt: `Number line: x ${type === 'A' ? 'is less than' : 'is less than or equal to'} ${dec(qv(bq))}, shaded to the left with ${type === 'A' ? 'an open' : 'a closed'} circle; the greatest integer in the shaded part, ${ans}, is marked.`,
          min: ans - 5,
          max: ans + 5,
          rays: [{ from: qv(bq), dir: 'left', open: type === 'A' }],
          marks: [{ at: ans, label: `greatest integer: ${neg(ans)}` }],
        },
      },
      _params: { type, a, q, rr },
    };
  },
  check(q) {
    const { type, a, q: c, rr } = q._params;
    const holds = type === 'A' ? (x) => a * x + c < rr : (x) => -a * x + c >= rr;
    let best = null;
    for (let x = -400; x <= 400; x += 1) if (holds(x)) best = x;
    if (best !== q.answerValue) fail(`brute force gives ${best}`);
  },
};

const ineqSystemPoint = {
  id: 'alg-ineq-system-point',
  lesson: {
    title: 'Find the point that satisfies a system of inequalities',
    idea: 'A solution must make every inequality in the system true at the same time. Substitute the x- and y-values of each answer choice into both inequalities and keep the choice that passes both. A strict inequality ($<$ or $>$) does not allow points that lie exactly on its boundary line.',
    trap: 'Testing a point in only one of the inequalities, or accepting a point that sits exactly on the boundary of a strict inequality.',
  },
  skill: SK.ineq,
  difficulty: 'hard',
  format: 'mc',
  make(r) {
    const a = ri(r, -3, 3);
    const c = ri(r, -3, 3);
    if (a === c) reject();
    const b = ri(r, -5, 5);
    const d = ri(r, -5, 5);
    const s1 = chance(r) ? '>' : '\\ge';
    const s2 = chance(r) ? '<' : '\\le';
    const ok1 = (x, y) => (s1 === '>' ? y > a * x + b : y >= a * x + b);
    const ok2 = (x, y) => (s2 === '<' ? y < c * x + d : y <= c * x + d);
    let pts = null;
    for (let tries = 0; tries < 60 && !pts; tries += 1) {
      const cand = [];
      while (cand.length < 4) {
        const p = [ri(r, -5, 6), ri(r, -5, 6)];
        if (!cand.some((q) => q[0] === p[0] && q[1] === p[1])) cand.push(p);
      }
      if (cand.filter(([x, y]) => ok1(x, y) && ok2(x, y)).length === 1) pts = cand;
    }
    if (!pts) reject('no point set');
    const rhs1 = (x) => a * x + b;
    const rhs2 = (x) => c * x + d;
    const noteFor = ([x, y]) => {
      const h1 = ok1(x, y);
      const h2 = ok2(x, y);
      const first = `first inequality: $${y} ${s1} ${rhs1(x)}$ is ${h1 ? 'true' : 'false'}`;
      const second = `second: $${y} ${s2} ${rhs2(x)}$ is ${h2 ? 'true' : 'false'}`;
      if (h1 && h2) return `Correct. At $(${x}, ${y})$ the ${first}, and the ${second}.`;
      const edge = (y === rhs1(x) && !h1 && s1 === '>') || (y === rhs2(x) && !h2 && s2 === '<')
        ? ' The point sits exactly on a boundary line, and a strict inequality does not include its boundary.' : '';
      return `Fails the system. At $(${x}, ${y})$ the ${first}, and the ${second}.${edge}`;
    };
    const keyPt = pts.find(([x, y]) => ok1(x, y) && ok2(x, y));
    const others = pts.filter((p) => p !== keyPt);
    const T = (p) => `(${p[0]}, ${p[1]})`;
    return {
      prompt: `$$y ${s1} ${lin(a, b)}$$ $$y ${s2} ${lin(c, d)}$$ Which of the following ordered pairs $(x, y)$ is a solution to the system of inequalities above?`,
      explanation: `A point is a solution only if it makes both inequalities true, so test each choice in both. ${pts.map((p) => `For $${T(p)}$: ${noteFor(p).replace(/^(Correct|Fails the system)\.\s*/, '')}`).join(' ')} Exactly one choice, $${T(keyPt)}$, satisfies both. In Desmos, enter both inequalities and plot the four points; the solution is the one that lands inside the shaded overlap (points on a dashed boundary do not count).`,
      ...mc(r,
        { t: T(keyPt), note: noteFor(keyPt) },
        others.map((p) => ({ t: T(p), note: noteFor(p) }))),
      steps: {
        hand: [
          `A point is a solution only if it makes both inequalities true, so test each choice in both.`,
          ...pts.map(([x, y]) => `For $(${x}, ${y})$: $${y} ${s1} ${rhs1(x)}$ is ${ok1(x, y) ? 'true' : 'false'}, and $${y} ${s2} ${rhs2(x)}$ is ${ok2(x, y) ? 'true' : 'false'}.`),
          `Only $${T(keyPt)}$ makes both true, so it is the answer.`,
        ],
        desmos: [
          `Type $y ${s1} ${lin(a, b)}$ on line 1 and $y ${s2} ${lin(c, d)}$ on line 2. (Type > or < for the signs; add = for "or equal to".)`,
          `Type each answer choice as a point: ${pts.map((p) => `$${T(p)}$`).join(', ')}. Each shows as a dot.`,
          `The solution is the dot inside the overlap of the two shaded regions. A dot on a dashed boundary does not count. Here that is $${T(keyPt)}$.`,
        ],
        figure: {
          type: 'graph',
          alt: `The region above y = ${lin(a, b)} and the region below y = ${lin(c, d)} are shaded; ${T(keyPt)} is the only choice inside both. The other choices are open dots.`,
          ...squareWindow(pts, { pad: 2 }),
          shade: [
            { m: a, b, side: 'above', dashed: s1 === '>' },
            { m: c, b: d, side: 'below', dashed: s2 === '<', tone: 2 },
          ],
          points: pts.map((p) => (p === keyPt ? { at: p, label: ptLabel(p[0], p[1]) } : { at: p, open: true })),
        },
      },
      _params: { a, b, c, d, s1, s2 },
    };
  },
  check(q, h) {
    const { a, b, c, d, s1, s2 } = q._params;
    const rel1 = h.parseRel(`y ${s1} ${lin(a, b)}`);
    const rel2 = h.parseRel(`y ${s2} ${lin(c, d)}`);
    q.choices.forEach((txt, i) => {
      const [x, y] = ptOf(txt);
      const both = h.relHolds(rel1, { x, y }) && h.relHolds(rel2, { x, y });
      if (both !== (i === q.answer)) fail(`choice ${i} both=${both}`);
    });
  },
};

/* --------------------------------------------------------- added templates */

const FEE_SCENARIOS = [
  { unit: 'month', units: 'months', text: (F, R, T) => `A gym charges a one-time sign-up fee of ${F} dollars plus ${R} dollars for each month of membership. One member paid a total of ${T} dollars. For how many months was this member enrolled?` },
  { unit: 'mile', units: 'miles', text: (F, R, T) => `A taxi company charges a flat fee of ${F} dollars plus ${R} dollars for each mile driven. A passenger's fare was ${T} dollars. How many miles did the passenger ride?` },
  { unit: 'hour', units: 'hours', text: (F, R, T) => `A plumber charges a ${F}-dollar service fee plus ${R} dollars for each hour of work. The total bill for one job was ${T} dollars. How many hours did the plumber work?` },
  { unit: 'poster', units: 'posters', text: (F, R, T) => `A print shop charges a ${F}-dollar setup fee plus ${R} dollars for each poster printed. A customer's total was ${T} dollars. How many posters did the customer order?` },
  { unit: 'month', units: 'months', text: (F, R, T) => `A phone plan costs ${F} dollars to activate plus ${R} dollars per month. After some number of months, a customer has paid a total of ${T} dollars. How many months has the customer had the plan?` },
  { unit: 'session', units: 'sessions', text: (F, R, T) => `A tutoring center charges a ${F}-dollar registration fee plus ${R} dollars for each session. A student paid ${T} dollars in all. How many sessions did the student attend?` },
  { unit: 'week', units: 'weeks', text: (F, R, T) => `Maya has ${F} dollars in a savings jar and adds ${R} dollars to the jar each week. After how many weeks will the jar contain ${T} dollars?` },
  { unit: 'day', units: 'days', text: (F, R, T) => `A rental company charges a ${F}-dollar delivery fee plus ${R} dollars per day to rent a tent. A customer's bill was ${T} dollars. For how many days did the customer rent the tent?` },
  { unit: 'shirt', units: 'shirts', text: (F, R, T) => `A screen-printing shop charges a ${F}-dollar setup fee plus ${R} dollars for each shirt printed. A club paid ${T} dollars for its order. How many shirts did the club order?` },
];

const linFeeRate = {
  id: 'alg-lin1-fee-plus-rate',
  skill: SK.lin1,
  difficulty: 'easy',
  format: 'spr',
  lesson: {
    title: 'Set up and solve a fixed-fee-plus-rate equation',
    idea: 'When a cost is a one-time fee plus a rate for each unit, write total = fee + rate times the number of units. Put the total from the problem into that equation, subtract the fee from both sides, then divide by the rate. The answer is a count, so it should come out as a sensible whole number.',
    trap: 'Dividing the whole total by the rate before taking away the one-time fee, which gives too many units.',
  },
  make(r) {
    const S = pick(r, FEE_SCENARIOS);
    const F = ri(r, 5, 60);
    const R = ri(r, 2, 15);
    const u = ri(r, 3, 25);
    const T = F + R * u;
    return {
      prompt: S.text(F, R, T),
      explanation: `Let $n$ be the number of ${S.units}. The ${F} dollars is paid only once, and ${R} more dollars is added for each ${S.unit}, so the total is $${F} + ${R}n$. Set that equal to ${T}: $${F} + ${R}n = ${T}$. Subtract ${F} from both sides to get $${R}n = ${T - F}$, then divide by ${R}: $n = ${u}$. Check: ${F} + ${R}(${u}) = ${F} + ${R * u} = ${T}. In Desmos, graph $y = ${R}x + ${F}$ and $y = ${T}$ and read the x-coordinate of the intersection.`,
      ...spr(u),
      steps: {
        hand: [
          `Let $n$ be the number of ${S.units}. The total is the one-time ${F} plus ${R} for each ${S.unit}, so $${F} + ${R}n = ${T}$.`,
          `Subtract ${F} from both sides to remove the one-time amount: $${R}n = ${T - F}$.`,
          `Divide both sides by ${R}: $n = ${u}$.`,
          `Check: $${F} + ${R}(${u}) = ${F} + ${R * u} = ${T}$.`,
          `The answer is $${u}$ ${S.units}.`,
        ],
        desmos: [
          `Type $y = ${R}x + ${F}$ on line 1 and $y = ${T}$ on line 2.`,
          `Click the point where the two graphs cross (zoom out if you cannot see it). Desmos shows $(${u}, ${T})$.`,
          `The x-coordinate, ${u}, is the number of ${S.units}.`,
        ],
      },
      _params: { F, R, T },
    };
  },
  check(q) {
    const { F, R, T } = q._params;
    let found = null;
    for (let n = 0; n <= 5000; n += 1) if (F + R * n === T) found = n;
    if (found === null || found !== q.answerValue) fail(`brute force gives ${found}`);
    if (!/\d/.test(q.prompt) || !q.prompt.includes(String(T))) fail('total missing from the prompt');
  },
};

const linNoSolution = {
  id: 'alg-lin1-no-solution',
  skill: SK.lin1,
  difficulty: 'medium',
  format: 'spr',
  lesson: {
    title: 'Find the coefficient that gives no solution',
    idea: 'An equation has no solution when the x-terms cancel but the leftover numbers disagree, like $3x + 2 = 3x + 7$. Expand each side, then choose $k$ so that the coefficients of $x$ are equal. Finally check that the two constants really are different.',
    trap: 'Making the constants equal (that gives infinitely many solutions, not none), or comparing the x-coefficients before multiplying out a parenthesis.',
  },
  make(r) {
    const mode = chance(r) ? 'coef' : 'dist';
    let p = 0; let u = 0; let v = 0; let w = 0; let A = 0; let s = 0; let t = 0;
    let lhs; let rhs; let K; let leftConst;
    let rightConst;
    if (mode === 'coef') {
      p = ri(r, 2, 6);
      u = nz(r, -5, 5);
      v = nz(r, -9, 9);
      w = nz(r, -9, 9);
      K = p * u;
      leftConst = p * v + w;
      rightConst = leftConst + nz(r, -8, 8);
      lhs = `${p}(${lin(u, v)})${sgnStr(w)}`;
      rhs = poly([[1, 'kx'], [rightConst, '']]);
    } else {
      A = nz(r, -9, 9);
      s = nz(r, -6, 6);
      t = nz(r, -9, 9);
      K = A;
      leftConst = A * s + t;
      rightConst = leftConst + nz(r, -8, 8);
      lhs = `k(${lin(1, s)})${sgnStr(t)}`;
      rhs = poly([[A, 'x'], [rightConst, '']]);
    }
    const rest = poly([[s, 'k'], [t, '']]);
    const expanded = mode === 'coef'
      ? `${lhs} = ${poly([[K, 'x'], [leftConst, '']])}`
      : `${lhs} = kx${plusExpr(rest)}`;
    const explanation = mode === 'coef'
      ? `An equation in one variable has no solution when the $x$-terms on the two sides are identical but the constant terms are different, as in $3x + 2 = 3x + 7$. Expand the left side: $${expanded}$. The right side is $${rhs}$, so the $x$-terms match only when $k = ${K}$. With that value the left constant is ${leftConst} and the right constant is ${rightConst}. Because those are different, the two sides can never be equal, so there is no solution. For any other value of $k$ the equation has exactly one solution. In Desmos, graph $y = ${lhs}$ and $y = ${rhs}$ with a slider for $k$; the lines never meet when they are parallel but not identical, which happens at $k = ${K}$.`
      : `An equation in one variable has no solution when the $x$-terms on the two sides are identical but the constant terms are different, as in $3x + 2 = 3x + 7$. Expand the left side: $${expanded}$. The right side is $${rhs}$, so the $x$-terms match only when $k = ${K}$. With that value the left constant is $${prod(A, s)}${sgnStr(t)} = ${leftConst}$ and the right constant is ${rightConst}. Because those are different, the two sides can never be equal, so there is no solution. For any other value of $k$ the equation has exactly one solution. In Desmos, graph $y = ${lhs}$ and $y = ${rhs}$ with a slider for $k$; the lines never meet when they are parallel but not identical, which happens at $k = ${K}$.`;
    return {
      prompt: `In the equation $${lhs} = ${rhs}$, $k$ is a constant. If the equation has no solution, what is the value of $k$?`,
      explanation,
      ...spr(K),
      steps: {
        hand: mode === 'coef'
          ? [
            `Expand the left side: $${expanded}$.`,
            `The right side is $${rhs}$. An equation has no solution when the $x$-terms are equal but the constants are different, so the coefficients of $x$ must match: $k = ${K}$.`,
            `Check the constants: the left side has ${leftConst} and the right side has ${rightConst}. They are different, so the two sides can never be equal and there is no solution.`,
            `So $k = ${K}$.`,
          ]
          : [
            `Expand the left side: $${expanded}$.`,
            `The right side is $${rhs}$. For no solution the $x$-terms must match, so $k = ${A}$.`,
            `With $k = ${A}$ the left constant is $${prod(A, s)}${sgnStr(t)} = ${leftConst}$ and the right constant is ${rightConst}. They are different, so there is no solution.`,
            `So $k = ${A}$.`,
          ],
        desmos: [
          `Type $y = ${lhs}$ on line 1 and $y = ${rhs}$ on line 2. Click "add slider" for $k$ when Desmos offers it.`,
          sliderSetup('k', K),
          `Move $k$ until the two lines are parallel, so they never cross and do not lie on top of each other. That happens at $k = ${K}$.`,
        ],
      },
      _params: { mode, p, u, v, w, A, s, t, rightConst },
    };
  },
  check(q) {
    const { mode, p, u, v, w, A, s, t, rightConst } = q._params;
    const gap = (x, k) => (mode === 'coef'
      ? p * (u * x + v) + w - (k * x + rightConst)
      : k * (x + s) + t - (A * x + rightConst));
    const k = q.answerValue;
    const d0 = gap(0, k);
    if (Math.abs(gap(1, k) - d0) > 1e-9 || Math.abs(gap(6, k) - d0) > 1e-9) fail('x-terms do not cancel');
    if (Math.abs(d0) < 1e-9) fail('the sides are identical (infinitely many solutions)');
    for (const other of [k - 1, k + 1]) {
      if (Math.abs(gap(1, other) - gap(0, other)) < 1e-9) fail(`k = ${other} also cancels the x-terms`);
    }
  },
};

const linParallelPerp = {
  id: 'alg-lin2-parallel-perpendicular',
  skill: SK.lin2,
  difficulty: 'medium',
  format: 'mc',
  lesson: {
    title: 'Write a line parallel or perpendicular to a given line',
    idea: 'Find the slope of the given line, solving for $y$ first if it is in standard form. A parallel line has the same slope; a perpendicular line has the negative reciprocal (flip the fraction and change the sign). Then use the new slope and the given point to find $b$ in $y = mx + b$.',
    trap: 'Changing only the sign or only flipping the fraction for a perpendicular line, or keeping the old y-intercept instead of finding a new one from the point.',
  },
  make(r) {
    const perp = chance(r);
    const form = chance(r) ? 'slope' : 'standard';
    const d = pick(r, [1, 1, 2, 3, 4]);
    const n = nz(r, -5, 5);
    if (gcd(n, d) !== 1) reject();
    const mt = Q(n, d);
    const m0 = perp ? Q(-d, n) : mt;
    const c0 = ri(r, -9, 9);
    const b0 = ri(r, -9, 9);
    if (b0 === c0) reject();
    const px = d * nz(r, -3, 4);
    const mpx = (n * px) / d;
    const py = mpx + b0;
    const given = form === 'slope' ? lineQ(m0, c0) : eqStr(-m0.n, m0.d, m0.d * c0);
    const neg = Q(-m0.n, m0.d);
    const inv = Q(m0.d, m0.n);
    const negInv = Q(-m0.d, m0.n);
    const through = (sl) => {
      const ic = py - qv(sl) * px;
      return Math.abs(ic - Math.round(ic)) < 1e-9 ? Math.round(ic) : null;
    };
    const opt = (sl, ic, note) => (ic === null ? null : { t: lineQ(sl, ic), note });
    const wrongSlopes = perp
      ? [
        [m0, `Kept the slope of the given line, $${texQ(m0)}$. That makes a parallel line; a perpendicular line needs the negative reciprocal.`],
        [neg, `Changed only the sign of the slope. A perpendicular slope must also be flipped upside down.`],
        [inv, `Flipped the slope upside down but did not change its sign. The perpendicular slope is the negative reciprocal.`],
      ]
      : [
        [neg, `Changed the sign of the slope. Parallel lines have exactly the same slope, $${texQ(m0)}$.`],
        [inv, `Flipped the slope upside down. Parallel lines have the same slope, not the reciprocal.`],
        [negInv, `Used the perpendicular slope (the negative reciprocal). Parallel lines have exactly the same slope.`],
      ];
    const slopeStep = form === 'slope'
      ? `The given equation is already in slope-intercept form, so its slope is $${texQ(m0)}$.`
      : `Solve the given equation for $y$: it becomes $${lineQ(m0, c0)}$, so its slope is $${texQ(m0)}$.`;
    const newSlope = perp
      ? `Perpendicular lines have slopes that are negative reciprocals (flip the fraction and change the sign), so the new line has slope $${texQ(mt)}$.`
      : `Parallel lines have the same slope, so the new line also has slope $${texQ(mt)}$.`;
    const key = lineQ(mt, b0);
    return {
      prompt: `A line in the $xy$-plane is given by the equation $${given}$. Which of the following is an equation of the line that passes through the point $(${px}, ${py})$ and is ${perp ? 'perpendicular' : 'parallel'} to the given line?`,
      explanation: `${slopeStep} ${newSlope} Now find $b$ in $y = mx + b$ by substituting the point $(${px}, ${py})$: $${py} = ${texQ(mt)}(${px}) + b$, so $b = ${py} - ${par(mpx)} = ${b0}$. The equation is $${key}$. In Desmos, graph the given line and the point, then type each choice and keep the one that passes through the point and is ${perp ? 'perpendicular to the line (the two slopes multiply to $-1$)' : 'parallel to the line (the slopes are equal)'}.`,
      ...mc(r,
        { t: key, note: `Correct. The slope is $${texQ(mt)}$ and the line passes through $(${px}, ${py})$ with y-intercept ${b0}.` },
        [
          ...wrongSlopes.map(([sl, note]) => opt(sl, through(sl), note)),
          opt(mt, c0, `Used the correct slope but kept the y-intercept of the given line, ${c0}, instead of finding the intercept that puts the line through the point.`),
          opt(mt, -b0, `Used the correct slope but made a sign error when solving for the intercept, getting ${-b0} instead of ${b0}.`),
          opt(mt, py, `Used the correct slope but took the point's y-value, ${py}, as the y-intercept. That only works if the point is on the y-axis.`),
        ]),
      steps: {
        hand: [
          slopeStep,
          newSlope,
          `Substitute the point $(${px}, ${py})$ into $y = mx + b$: $${py} = ${texQ(mt)}(${px}) + b$.`,
          `Solve for $b$: $b = ${py} - ${par(mpx)} = ${b0}$.`,
          `The equation is $${key}$.`,
        ],
        desmos: [
          `Type $${given}$ on line 1.`,
          `Type the point $(${px}, ${py})$ on line 2. It appears as a dot.${zoomHint([[px, py]], 'The dot')}`,
          `Type each answer choice on its own line, and ignore any line that does not pass through the dot.`,
          perp
            ? `Of the lines through the dot, the correct one crosses line 1 at a right angle (the two slopes multiply to $-1$): $${key}$.`
            : `Of the lines through the dot, the correct one is parallel to line 1, so the two never meet: $${key}$.`,
        ],
        figure: {
          type: 'graph',
          alt: `The given line (dashed) and the answer line through (${px}, ${py}), which is ${perp ? 'perpendicular' : 'parallel'} to it.`,
          ...squareWindow([[px, py], [0, b0], [0, c0]], { pad: 2 }),
          lines: [{ m: qv(m0), b: c0, dashed: true, tone: 2 }, { m: qv(mt), b: b0 }],
          points: [{ at: [px, py], label: ptLabel(px, py) }],
        },
      },
      _params: { perp, m0n: m0.n, m0d: m0.d, c0, px, py, given },
    };
  },
  check(q, h) {
    const { perp, m0n, m0d, px, py } = q._params;
    const m0 = m0n / m0d;
    q.choices.forEach((txt, i) => {
      const slope = h.yOfX(txt, 1) - h.yOfX(txt, 0);
      const slopeOk = perp ? h.approx(slope * m0, -1) : h.approx(slope, m0);
      const onPoint = h.approx(h.yOfX(txt, px), py);
      if ((slopeOk && onPoint) !== (i === q.answer)) fail(`choice ${i}: slope ok = ${slopeOk}, through point = ${onPoint}`);
    });
  },
};

const funcFromTable = {
  id: 'alg-func-from-table',
  skill: SK.func,
  difficulty: 'easy',
  format: 'mc',
  lesson: {
    title: 'Find a linear function from a table of values',
    idea: 'Pick two rows and find the slope: the change in $f(x)$ divided by the change in $x$. Then use any row to find the constant $b$ and write $f(x) = mx + b$. Check that every row of the table fits the function you wrote.',
    trap: 'Using the change in $f(x)$ as the slope when the x-values do not go up by 1, or reading $b$ from the first row when that row\'s input is not 0.',
  },
  make(r) {
    const F = pick(r, ['f', 'g', 'h']);
    const d = pick(r, [1, 1, 1, 2, 3]);
    const n = nz(r, -6, 6);
    if (gcd(n, d) !== 1) reject();
    const mq = Q(n, d);
    const b = ri(r, -12, 12);
    const step = d === 1 ? ri(r, 1, 3) : d * ri(r, 1, 2);
    const x1 = d * ri(r, -3, 3);
    const count = pick(r, [3, 3, 4]);
    const xs = Array.from({ length: count }, (_, i) => x1 + i * step);
    const ys = xs.map((x) => (n * x) / d + b);
    const fn = (sl, ic) => lineQ(sl, ic).replace(/^y/, `${F}(x)`);
    const through = (sl) => {
      const ic = ys[0] - qv(sl) * xs[0];
      return Math.abs(ic - Math.round(ic)) < 1e-9 ? Math.round(ic) : null;
    };
    const opt = (sl, ic, note) => (ic === null ? null : { t: fn(sl, ic), note });
    const dy = ys[1] - ys[0];
    const inv = Q(d, n);
    const flip = Q(-n, d);
    const rise = Q(dy, 1);
    const key = fn(mq, b);
    const slopeDesmos = d === 1 ? `$m = ${n}$` : `$m ${regEq(n / d)}$, which is $${texQ(mq)}$,`;
    return {
      prompt: `The table shows ${count} values of $x$ and the corresponding values of $${F}(x)$ for the linear function $${F}$. Which of the following defines $${F}$?`,
      table: {
        caption: `Selected values of the linear function ${F}`,
        headers: ['x', `${F}(x)`],
        rows: xs.map((x, i) => [String(x), String(ys[i])]),
      },
      explanation: `A linear function changes by the same amount for every 1-unit change in $x$, so find the slope from two rows: $m = \\frac{${ys[1]} - ${par(ys[0])}}{${xs[1]} - ${par(xs[0])}} = \\frac{${dy}}{${step}} = ${texQ(mq)}$. Next use a row to find $b$: $${ys[0]} = ${texQ(mq)}(${xs[0]}) + b$, so $b = ${b}$. The function is $${key}$. Test it on another row to be safe, because a wrong slope or intercept will miss at least one point. In Desmos, enter the table, add the regression $y_1 \\sim mx_1 + b$, and read $m$ and $b$.`,
      ...mc(r,
        { t: key, note: `Correct. The slope is $${texQ(mq)}$ and the y-intercept is ${b}, and every row of the table fits.` },
        [
          opt(inv, through(inv), `Inverted the slope: it is the change in $${F}(x)$ over the change in $x$, not the other way around.`),
          opt(rise, through(rise), `Used the change in $${F}(x)$, ${dy}, as the slope. The slope is that change divided by the change in $x$, which is ${step}.`),
          opt(flip, through(flip), `Made a sign error in the slope, getting $${texQ(flip)}$ instead of $${texQ(mq)}$.`),
          opt(mq, ys[0], `Used the correct slope but took the first output, ${ys[0]}, as the y-intercept. That only works if the first input is 0.`),
          opt(mq, -b, `Used the correct slope but made a sign error on the intercept, getting ${-b} instead of ${b}.`),
        ]),
      steps: {
        hand: [
          `Pick two rows, $(${xs[0]}, ${ys[0]})$ and $(${xs[1]}, ${ys[1]})$, and find the slope: $m = \\frac{${ys[1]} - ${par(ys[0])}}{${xs[1]} - ${par(xs[0])}} = \\frac{${dy}}{${step}} = ${texQ(mq)}$.`,
          `Check another pair of rows, $(${xs[1]}, ${ys[1]})$ and $(${xs[2]}, ${ys[2]})$: the change is $\\frac{${ys[2] - ys[1]}}{${step}} = ${texQ(mq)}$ again, so the function really is linear.`,
          `Use the first row to find $b$: $${ys[0]} = ${texQ(mq)}(${xs[0]}) + b$, so $b = ${b}$.`,
          `The function is $${key}$.`,
        ],
        desmos: [
          `Click + and choose "table". Type the x-values (${xs.join(', ')}) in the $x_1$ column and the ${F}(x) values (${ys.join(', ')}) in the $y_1$ column.`,
          `On the next line type $y_1 \\sim mx_1 + b$. Desmos fits a line through the dots.`,
          `Desmos reports ${slopeDesmos} and $b = ${b}$.`,
          `So $${key}$. To double-check, type each answer choice and see which graph passes through every dot.`,
        ],
      },
      _params: { F, n, d, b, step },
    };
  },
  check(q, h) {
    const rows = q.table.rows.map((row) => row.map(Number));
    if (rows.length < 3) fail('table too short');
    q.choices.forEach((txt, i) => {
      const all = rows.every(([x, y]) => h.approx(h.yOfX(txt, x), y));
      if (all !== (i === q.answer)) fail(`choice ${i} fits every row = ${all}`);
    });
  },
};

/* ------------------------------------------------- reading a line's graph */

const graphLine = {
  id: 'alg-lin2-graph-equation',
  lesson: {
    title: 'Read the equation of a line from its graph',
    idea: 'Find two points where the line passes exactly through grid corners. The slope is rise over run between them: count how far up (positive) or down (negative) you go, divided by how far right you go. The $y$-intercept $b$ is where the line crosses the $y$-axis. Put both into $y = mx + b$.',
    trap: 'Getting the sign of the slope wrong (a line that falls from left to right has a negative slope), counting run over rise, or using the point where the line crosses the $x$-axis as $b$.',
  },
  skill: SK.lin2,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const d = pick(r, [1, 1, 2, 3]);
    const n = nz(r, -4, 4);
    if (gcd(n, d) !== 1) reject();
    const mq = Q(n, d);
    const b = nz(r, -5, 5);
    // A second grid point on the line, (d k, b + n k), inside the window.
    const ks = [-3, -2, -1, 1, 2, 3].filter((k) => Math.abs(d * k) <= 6 && Math.abs(b + n * k) <= 6);
    if (!ks.length) reject();
    // Prefer a slope triangle at least 2 units each way, so it is easy to count.
    const roomy = ks.filter((j) => Math.abs(d * j) >= 2 && Math.abs(n * j) >= 2);
    const k = pick(r, roomy.length ? roomy : ks);
    const [xA, yA, xB, yB] = k > 0 ? [0, b, d * k, b + n * k] : [d * k, b + n * k, 0, b];
    const run = xB - xA;
    const rise = yB - yA;
    const xi = Q(-b * d, n);
    const falls = n < 0;
    const key = lineQ(mq, b);
    const pts = [[xA, yA], [xB, yB]];
    const grid = { min: -7, max: 7, step: 1 };
    const figure = {
      type: 'graph',
      alt: `A line in the xy-plane on a grid from -7 to 7. It passes through the marked points (${xA}, ${yA}) and (${xB}, ${yB}).`,
      x: grid,
      y: grid,
      lines: [{ m: n / d, b }],
      points: pts.map((at) => ({ at })),
    };
    const pic = {
      type: 'graph',
      alt: `The same line with a slope triangle: from (${xA}, ${yA}) go ${run} right and ${Math.abs(rise)} ${rise < 0 ? 'down' : 'up'} to reach (${xB}, ${yB}).`,
      x: grid,
      y: grid,
      lines: [{ m: n / d, b }],
      segments: [
        { from: [xA, yA], to: [xB, yA], dashed: true },
        { from: [xB, yA], to: [xB, yB], dashed: true },
      ],
      points: [{ at: [xA, yA] }, { at: [xB, yB] }],
      texts: [
        { at: [(xA + xB) / 2, yA], text: `run ${run}`, dir: [0, rise > 0 ? -1 : 1] },
        { at: [xB, (yA + yB) / 2], text: `rise ${String(rise).replace('-', '−')}`, dir: [xB > 0 ? 1 : -1, 0] },
      ],
    };
    return {
      prompt: 'The graph of a line in the $xy$-plane is shown. Which of the following is an equation of the line?',
      explanation: `The line passes exactly through the grid points $(${xA}, ${yA})$ and $(${xB}, ${yB})$, which are marked. Going from the first to the second you move ${run} to the right and ${Math.abs(rise)} ${rise < 0 ? 'down' : 'up'}, so the slope is $\\frac{${rise}}{${run}} = ${texQ(mq)}$. ${falls ? 'The line falls from left to right, which matches a negative slope. ' : ''}The line crosses the $y$-axis at $(0, ${b})$, so the $y$-intercept is $${b}$. The equation is $${key}$. In Desmos you can type each choice and see which line goes through both marked points.`,
      ...mc(r,
        { t: key, note: `Correct. Rise over run is $${texQ(mq)}$ and the line crosses the $y$-axis at $${b}$.` },
        [
          { t: lineQ(Q(-n, d), b), note: `Right intercept, but the sign of the slope is wrong: the line ${falls ? 'falls' : 'rises'} from left to right, so the slope is ${falls ? 'negative' : 'positive'}.` },
          { t: lineQ(Q(d, n), b), note: 'Counted run over rise. The slope is the vertical change divided by the horizontal change.' },
          { t: lineQ(mq, -b), note: `Right slope, but the line crosses the $y$-axis at $${b}$, not $${-b}$.` },
          xi.d === 1 && xi.n !== b ? { t: lineQ(mq, xi.n), note: `Used $${xi.n}$, where the line crosses the $x$-axis, as $b$. The $y$-intercept is where it crosses the $y$-axis.` } : null,
          { t: lineQ(Q(-n, d), -b), note: 'Both the slope and the intercept have the wrong sign.' },
        ]),
      steps: {
        hand: [
          `Find two points where the line passes exactly through grid corners: $(${xA}, ${yA})$ and $(${xB}, ${yB})$.`,
          `From $(${xA}, ${yA})$ to $(${xB}, ${yB})$ the run is $${xB} - ${par(xA)} = ${run}$ and the rise is $${yB} - ${par(yA)} = ${rise}$, so the slope is $m = \\frac{${rise}}{${run}} = ${texQ(mq)}$.`,
          `The line crosses the $y$-axis at $(0, ${b})$, so $b = ${b}$.`,
          `The equation of the line is $${key}$.`,
        ],
        desmos: [
          `Click the + button and choose "table". Type ${xA} and ${xB} in the $x_1$ column and ${yA} and ${yB} in the $y_1$ column.`,
          'On the next line type $y_1 \\sim mx_1 + b$. Desmos fits the line through the two points.',
          d === 1
            ? `Desmos reports $m = ${n}$ and $b = ${b}$.`
            : `Desmos reports $m ${regEq(n / d)}$, which is $${texQ(mq)}$, and $b = ${b}$.`,
          `Match that slope and intercept to the answer choices: $${key}$.`,
        ],
        figure: pic,
      },
      figure,
      _params: { n, d, b },
    };
  },
  check(q, h) {
    const [[x1, y1], [x2, y2]] = q.figure.points.map((p) => p.at);
    const { m, b } = q.figure.lines[0];
    if (!h.approx(m * x1 + b, y1) || !h.approx(m * x2 + b, y2)) fail('marked points are not on the drawn line');
    q.choices.forEach((txt, i) => {
      const both = h.approx(h.yOfX(txt, x1), y1) && h.approx(h.yOfX(txt, x2), y2);
      if (both !== (i === q.answer)) fail(`choice ${i}: passes both marked points = ${both}`);
    });
  },
};

export const ALGEBRA = [
  linValueOfExpression, linFractions, linInfinite, linFeeRate, linNoSolution,
  twoPoints, standardForm, slopeStandard, linParallelPerp, graphLine,
  interpretLinear, funcValues, funcIncrement, funcFromTable,
  systemSub, systemElim, systemNoSolution, systemWord,
  ineqContext, ineqGreatest, ineqSystemPoint,
];
