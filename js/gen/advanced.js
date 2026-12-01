/**
 * Advanced Math templates: equivalent expressions, nonlinear equations and
 * systems, nonlinear functions. See algebra.js for the template contract.
 *
 * Every template carries a `lesson` (title / idea / trap, or `sameAs`) for the
 * Math lessons page, and its `make(r)` returns `steps: { hand, desmos }` built
 * from the same numbers as the question (the last hand step states the answer).
 */

import {
  reject, ri, pick, nz, chance, gcd, texNum, texQ, Q, lin, poly, sgnStr, mc, spr, desmosPoint,
  zoomHint, sliderSetup,
} from './core.js';
import { axisFor, squareWindow, ptLabel } from './pics.js';

const SK = {
  equiv: 'Equivalent expressions',
  nl: 'Nonlinear equations in one variable and systems of equations in two variables',
  fn: 'Nonlinear functions',
};

const fail = (msg) => { throw new Error(msg); };
const quad = (A, B, C) => poly([[A, 'x^{2}'], [B, 'x'], [C, '']]);
/** Product of the factors (x - p)(x - q); a zero root is written as a bare x. */
const facs = (p, q) => [p, q].map((v) => (v === 0 ? 'x' : `(${lin(1, -v)})`)).join('');
/** A choice's text without its outer $ signs. */
const bare = (c) => String(c).replace(/^\$+|\$+$/g, '');
/** A number as the second term of a sum or difference: -3 gets parentheses, 3 does not. */
const par = (n) => (n < 0 ? `(${n})` : `${n}`);

/** Sketch for a solution: y = a(x - r1)(x - r2) with its zeros marked. */
function rootsPic(a, r1, r2) {
  const lo = Math.min(r1, r2);
  const hi = Math.max(r1, r2);
  const vy = -a * ((hi - lo) / 2) ** 2;
  const arm = Math.max(Math.abs(vy) * 0.6, 3);
  return {
    type: 'graph',
    alt: `The parabola crosses the x-axis at (${r1}, 0) and (${r2}, 0); those x-values are the solutions.`,
    x: axisFor(lo - 2, hi + 2),
    y: axisFor(a > 0 ? vy : -arm, a > 0 ? arm : vy),
    equal: false,
    curves: [{ fn: `${a}*(x-(${r1}))*(x-(${r2}))` }],
    points: [r1, r2].map((v) => ({ at: [v, 0], label: ptLabel(v, 0) })),
  };
}

/** Sketch: y = a(x - h)^2 + k with the vertex marked, and anything in `more`. */
function vertexPic(a, h, k, alt, more = {}) {
  const tall = Math.abs(a) * 9;
  return {
    type: 'graph',
    alt,
    x: axisFor(h - 4, h + 4),
    y: axisFor(a > 0 ? k : k - tall, a > 0 ? k + tall : k),
    equal: false,
    curves: [{ fn: `${a}*(x-(${h}))^2+(${k})` }],
    points: [{ at: [h, k], label: ptLabel(h, k) }],
    ...more,
  };
}

/* ------------------------------------------------------------- equivalent */

const expand = {
  id: 'adv-equiv-expand',
  skill: SK.equiv,
  difficulty: 'medium',
  format: 'mc',
  lesson: {
    title: 'Multiply two binomials to find an equivalent expression',
    idea: 'When a question gives a product of two parentheses and asks which choice is equivalent, multiply every term of the first factor by every term of the second (FOIL: first, outer, inner, last). Then combine the two middle $x$-terms. You can also test a choice by plugging in a number for $x$, or by graphing both in Desmos.',
    trap: 'Writing only the first and last products and forgetting the two middle terms, or slipping on a minus sign in the outer or inner product so the $x$-term comes out wrong.',
  },
  make(r) {
    const a = ri(r, 1, 4);
    const c = ri(r, 1, 4);
    const b = nz(r, -7, 7);
    const d = nz(r, -7, 7);
    const A = a * c;
    const B = a * d + b * c;
    const C = b * d;
    if (B === 0 || a * d === -b * c) reject();
    const o = (x, y, z, note) => ({ t: quad(x, y, z), note });
    const built = mc(r,
      { ...o(A, B, C, `Correct. FOIL gives $${quad(A, B, C)}$.`) },
      [
        o(A, 0, C, `Multiplied only the first terms and the last terms, leaving out the two middle (outer and inner) products.`),
        o(A, a * d - b * c, C, `Made a sign error on the inner product, subtracting $${b * c}x$ instead of adding it.`),
        o(A, a * d, C, `Included the outer product but dropped the inner product $${b * c}x$.`),
        o(a + c, B, C, `Added the coefficients of $x$ instead of multiplying them for the $x^2$ term.`),
        o(A, B, b + d, `Added the constants instead of multiplying them for the last term.`),
      ]);
    return {
      prompt: `Which of the following is equivalent to $(${lin(a, b)})(${lin(c, d)})$?`,
      explanation: `Multiply every term of the first factor by every term of the second (FOIL). First: $${a === 1 ? '' : a}x \\cdot ${c === 1 ? '' : c}x = ${poly([[A, 'x^{2}']])}$. Outer: $${poly([[a, 'x']])} \\cdot (${d}) = ${poly([[a * d, 'x']])}$. Inner: $(${b}) \\cdot ${poly([[c, 'x']])} = ${poly([[b * c, 'x']])}$. Last: $(${b})(${d}) = ${C}$. The two middle terms combine: $${a * d}x + (${b * c})x = ${B}x$, so the product is $${quad(A, B, C)}$. In Desmos, graph $y = (${lin(a, b)})(${lin(c, d)})$ and each answer choice; the correct choice is the one whose graph sits exactly on top of it.`,
      ...built,
      steps: {
        hand: [
          `Write the product to expand: $(${lin(a, b)})(${lin(c, d)})$.`,
          `First terms: $${poly([[a, 'x']])} \\cdot ${poly([[c, 'x']])} = ${poly([[A, 'x^{2}']])}$.`,
          `Outer terms: $${poly([[a, 'x']])} \\cdot (${d}) = ${poly([[a * d, 'x']])}$.`,
          `Inner terms: $(${b}) \\cdot ${poly([[c, 'x']])} = ${poly([[b * c, 'x']])}$.`,
          `Last terms: $(${b})(${d}) = ${C}$.`,
          `Combine the two middle terms: $${poly([[a * d, 'x'], [b * c, 'x']])} = ${poly([[B, 'x']])}$.`,
          `Put the pieces together: $${quad(A, B, C)}$.`,
        ],
        desmos: [
          `Type $y = (${lin(a, b)})(${lin(c, d)})$ on line 1.`,
          `Type the answer choices on lines 2 to 5, one per line, each starting with $y = $. For example, line 2 is $y = ${bare(built.choices[0])}$.`,
          `Switch lines on and off with the colored circles. The choice whose graph lies exactly on top of the graph from line 1 is equivalent: $${quad(A, B, C)}$.`,
        ],
      },
      _params: { a, b, c, d },
    };
  },
  check(q, h) {
    const { a, b, c, d } = q._params;
    q.choices.forEach((txt, i) => {
      let same = true;
      for (const x of [-3, -1.5, 0.5, 2, 7]) if (!h.approx(h.evalTex(txt, { x }), (a * x + b) * (c * x + d))) same = false;
      if (same !== (i === q.answer)) fail(`choice ${i} equivalent=${same}`);
    });
  },
};

const prodCoeffs = (a, b, c, d) => [a * c, a * d + b * c, b * d].join(',');
const sortedFac = (...ps) => ps.map(([a, b]) => `(${lin(a, b)})`).sort().join('');

const FACTOR_LESSONS = {
  easy: {
    title: 'Factor a quadratic with leading coefficient 1',
    idea: 'To factor $x^{2} + bx + c$, find two numbers whose product is $c$ and whose sum is $b$. Those numbers become the constants in $(x + m)(x + n)$. Check any choice by multiplying it out, or graph both forms in Desmos and see whether they coincide.',
    trap: 'Getting a sign wrong, so the product is right but the middle term has the opposite sign. Always check that the two numbers add to $b$, not just multiply to $c$.',
  },
  hard: {
    title: 'Factor a quadratic with a leading coefficient greater than 1',
    idea: 'To factor $ax^{2} + bx + c$ with $a > 1$, multiply $a \\cdot c$ and find two numbers with that product that add to $b$. Split the middle term into those two pieces, then factor by grouping. On the test it is often quicker to multiply out each answer choice and compare.',
    trap: 'Putting the whole leading coefficient on one factor, or pairing the constants with the wrong $x$-terms. Both give the right first and last terms but the wrong middle term.',
  },
};

function factorTemplate(id, difficulty, hard) {
  return {
    id,
    skill: SK.equiv,
    difficulty,
    format: 'mc',
    lesson: hard ? FACTOR_LESSONS.hard : FACTOR_LESSONS.easy,
    make(r) {
      let a; let b; let c; let d;
      if (!hard) {
        a = 1; c = 1;
        b = nz(r, -9, 9); d = nz(r, -9, 9);
        if (b === d || b + d === 0) reject();
      } else {
        a = ri(r, 1, 3); c = ri(r, 1, 3);
        if (a * c < 2) reject();
        b = nz(r, -6, 6); d = nz(r, -6, 6);
        if (gcd(a, b) > 1 || gcd(c, d) > 1) reject();
        if (a * d + b * c === 0 || (a === c && b === d)) reject();
      }
      const key = prodCoeffs(a, b, c, d);
      const cand = [
        [a, -b, c, -d, `Reversed the sign of both constants. The product's constant term is right, but the middle term has the opposite sign.`],
        [a, b, c, -d, `Got the sign of one constant wrong, which changes the middle term.`],
        [a, -b, c, d, `Got the sign of one constant wrong, which changes the middle term.`],
        [a, d, c, b, `Paired the constants with the wrong variable terms, which changes the middle term.`],
        [a * c, b, 1, d, `Put the whole leading coefficient on one factor, which changes the middle term.`],
      ].filter(([w, x, y, z]) => prodCoeffs(w, x, y, z) !== key);
      const A = a * c; const B = a * d + b * c; const C = b * d;
      const fac = (w, x, y, z) => sortedFac([w, x], [y, z]);
      const built = mc(r,
        { t: fac(a, b, c, d), note: `Correct. Multiplying the factors back out gives $${quad(A, B, C)}$.` },
        cand.map(([w, x, y, z, note]) => ({ t: fac(w, x, y, z), note })));
      const handFind = hard
        ? [
          `Multiply the leading coefficient by the constant: $${A} \\cdot ${C < 0 ? `(${C})` : C} = ${A * C}$.`,
          `Find two numbers whose product is $${A * C}$ and whose sum is $${B}$ (the coefficient of $x$): $${a * d}$ and $${b * c}$.`,
          `Split the middle term using those two numbers: $${poly([[A, 'x^{2}'], [a * d, 'x'], [b * c, 'x'], [C, '']])}$.`,
          `Factor by grouping: $${poly([[a, 'x']])}(${lin(c, d)}) ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}(${lin(c, d)})$.`,
          `Both groups contain $(${lin(c, d)})$, so factor it out: $(${lin(a, b)})(${lin(c, d)})$.`,
        ]
        : [
          `Find two numbers whose product is $${C}$ and whose sum is $${B}$: $${b}$ and $${d}$.`,
          `Each number is the constant in one factor: $(${lin(1, b)})(${lin(1, d)})$.`,
          `Check with FOIL: the middle terms are $${poly([[b, 'x'], [d, 'x']])} = ${poly([[B, 'x']])}$ and the last term is $(${b})(${d}) = ${C}$.`,
        ];
      return {
        prompt: `Which of the following is equivalent to $${quad(A, B, C)}$?`,
        explanation: hard
          ? `Factor $${quad(A, B, C)}$ by finding two numbers whose product is $${A} \\cdot ${C} = ${A * C}$ and whose sum is ${B}. Those numbers are ${a * d} and ${b * c}. Split the middle term: $${poly([[A, 'x^{2}'], [a * d, 'x'], [b * c, 'x'], [C, '']])}$, then factor by grouping: $${poly([[a, 'x']])}(${lin(c, d)})${sgnStr(b)}(${lin(c, d)})$ $= (${lin(a, b)})(${lin(c, d)})$. Check with FOIL: the outer and inner products are $${a * d}x$ and $${b * c}x$, which add to $${B}x$. The reliable test on the SAT is to multiply out any candidate; in Desmos you can also graph $y = ${quad(A, B, C)}$ and each factored choice and see which graphs coincide.`
          : `Look for two numbers whose product is the constant term, ${C}, and whose sum is the coefficient of $x$, ${B}. Those numbers are ${b} and ${d}, so $${quad(A, B, C)} = (${lin(1, b)})(${lin(1, d)})$. Check with FOIL: $x \\cdot x = x^2$, the middle terms give $${poly([[b, 'x']])} ${d < 0 ? '-' : '+'} ${Math.abs(d)}x = ${poly([[B, 'x']])}$, and $(${b})(${d}) = ${C}$. In Desmos, graph $y = ${quad(A, B, C)}$ and each choice; the factored form with the same graph is correct (and its x-intercepts are $${-b}$ and $${-d}$).`,
        ...built,
        steps: {
          hand: [...handFind, `So $${quad(A, B, C)} = ${fac(a, b, c, d)}$.`],
          desmos: [
            `Type $y = ${quad(A, B, C)}$ on line 1.`,
            `Type the factored choices on lines 2 to 5, each starting with $y = $. For example, line 2 is $y = ${bare(built.choices[0])}$.`,
            `Turn lines on and off with the colored circles. The factored form whose graph lies exactly on top of line 1 is equivalent: $${fac(a, b, c, d)}$.`,
          ],
        },
        _params: { A, B, C },
      };
    },
    check(q, h) {
      const { A, B, C } = q._params;
      q.choices.forEach((txt, i) => {
        let same = true;
        for (const x of [-4, -1.5, 0.5, 2, 5]) if (!h.approx(h.evalTex(txt, { x }), A * x * x + B * x + C)) same = false;
        if (same !== (i === q.answer)) fail(`choice ${i} equivalent=${same}`);
      });
    },
  };
}

const factorEasy = factorTemplate('adv-equiv-factor-monic', 'easy', false);
const factorHard = factorTemplate('adv-equiv-factor-leading', 'hard', true);

const exponents = {
  id: 'adv-equiv-exponent-rules',
  skill: SK.equiv,
  difficulty: 'medium',
  format: 'mc',
  lesson: {
    title: 'Simplify a power of a monomial times another monomial',
    idea: 'Handle the parentheses first: raising $(ax^{p})^{k}$ to a power raises the coefficient to that power and multiplies the exponents, giving $a^{k}x^{pk}$. Then multiply by the other monomial: multiply the coefficients and add the exponents of $x$.',
    trap: 'Applying the outer exponent to $x$ but not to the coefficient (or multiplying the coefficient by the exponent), and adding exponents where they should be multiplied.',
  },
  make(r) {
    const a = ri(r, 2, 3);
    const k = ri(r, 2, 3);
    const p = ri(r, 2, 4);
    const q = ri(r, 2, 5);
    const b = ri(r, 2, 4);
    const E = p * k + q;
    const mono = (co, ex) => `${co}x^{${ex}}`;
    const o = (co, ex, note) => ({ t: mono(co, ex), note });
    const built = mc(r,
      { ...o(a ** k * b, E, `Correct. Raise the coefficient to the power ${k}, multiply the exponent ${p} by ${k}, then combine with $${b}x^{${q}}$.`) },
      [
        o(a * k * b, E, `Multiplied the coefficient ${a} by ${k} instead of raising it to the power ${k}.`),
        o(a * b, E, `Applied the exponent ${k} to $x^{${p}}$ but not to the coefficient ${a}.`),
        o(a ** k * b, p + k + q, `Added the exponents ${p}, ${k}, and ${q} instead of multiplying ${p} by ${k} before adding ${q}.`),
        o(a ** k * b, p * k * q, `Multiplied the exponents all together; exponents are added when the bases are multiplied.`),
        o(a ** k * b ** k, (p + q) * k, `Distributed the exponent ${k} over the whole product, including $${b}x^{${q}}$, which is not raised to a power in the original expression.`),
      ]);
    return {
      prompt: `Which of the following is equivalent to $(${a}x^{${p}})^{${k}} \\cdot ${b}x^{${q}}$, for $x > 0$?`,
      explanation: `Apply the power-of-a-product rule first: $(${a}x^{${p}})^{${k}} = ${a}^{${k}} \\cdot x^{${p} \\cdot ${k}} = ${a ** k}x^{${p * k}}$. Note that the exponent ${k} applies to the coefficient ${a} as well as to $x^{${p}}$. Now multiply by $${b}x^{${q}}$: multiply the coefficients, $${a ** k} \\cdot ${b} = ${a ** k * b}$, and add the exponents of $x$, $${p * k} + ${q} = ${E}$. The result is $${mono(a ** k * b, E)}$. To check numerically, substitute $x = 2$ into the original expression and each choice (Desmos can do the arithmetic); only the correct choice matches.`,
      ...built,
      steps: {
        hand: [
          `Apply the exponent ${k} to each factor inside the parentheses: $(${a}x^{${p}})^{${k}} = ${a}^{${k}} \\cdot (x^{${p}})^{${k}}$.`,
          `Evaluate the coefficient: $${a}^{${k}} = ${a ** k}$.`,
          `Multiply the exponents on $x$: $(x^{${p}})^{${k}} = x^{${p} \\cdot ${k}} = x^{${p * k}}$.`,
          `Now multiply by $${b}x^{${q}}$. Multiply the coefficients: $${a ** k} \\cdot ${b} = ${a ** k * b}$.`,
          `Add the exponents of $x$: $${p * k} + ${q} = ${E}$.`,
          `The expression equals $${mono(a ** k * b, E)}$.`,
        ],
        desmos: [
          `Type $f(x) = (${a}x^{${p}})^{${k}} \\cdot ${b}x^{${q}}$ on line 1 (press the right arrow after each exponent). Graphs of such high powers are too steep to compare by eye, so compare values instead.`,
          `Type $f(2)$ on line 2. Desmos shows $${a ** k * b * 2 ** E}$, the value of the expression at $x = 2$.`,
          `Type each answer choice on its own line with $2$ in place of $x$. For example, choice A becomes $${bare(built.choices[0]).replace('x^', '(2)^')}$.`,
          `Only $${mono(a ** k * b, E)}$ also gives $${a ** k * b * 2 ** E}$, so it is the equivalent expression.`,
        ],
      },
      _params: { a, k, p, q, b },
    };
  },
  check(q, h) {
    const { a, k, p, q: e2, b } = q._params;
    q.choices.forEach((txt, i) => {
      let same = true;
      for (const x of [1.3, 2, 0.7]) {
        if (!h.approx(h.evalTex(txt, { x }), (a * x ** p) ** k * b * x ** e2, 1e-9)) same = false;
      }
      if (same !== (i === q.answer)) fail(`choice ${i} equivalent=${same}`);
    });
  },
};

const structure = {
  id: 'adv-equiv-structure',
  skill: SK.equiv,
  difficulty: 'medium',
  format: 'spr',
  lesson: {
    title: 'Use an identity to find a value without solving for the variables',
    idea: 'When a question gives a sum or product of $x$ and $y$ and asks about a different combination, look for an identity that links them, such as $(x + y)^{2} = x^{2} + 2xy + y^{2}$. Rearrange it so the target is on one side, then substitute the given values. You never need the separate values of $x$ and $y$.',
    trap: 'Forgetting the middle term when squaring a sum, so that $(x + y)^{2}$ is treated as $x^{2} + y^{2}$, or forgetting to double the product $xy$.',
  },
  make(r) {
    const x = nz(r, -8, 9);
    const y = nz(r, -8, 9);
    if (x === y || x + y === 0) reject();
    const mode = chance(r) ? 'square' : 'sumsq';
    if (mode === 'square') {
      const s = x * x + y * y;
      const t = x * y;
      return {
        prompt: `If $x^2 + y^2 = ${s}$ and $xy = ${t}$, what is the value of $(x + y)^2$?`,
        explanation: `Expand the square you are asked about: $(x + y)^2 = x^2 + 2xy + y^2$. Both pieces are given: $x^2 + y^2 = ${s}$ and $xy = ${t}$, so $(x + y)^2 = ${s} + 2(${t}) = ${s + 2 * t}$. You never need the individual values of $x$ and $y$; the SAT rewards recognizing which identity connects the given expressions to the target. (Check: values such as $x = ${x}$ and $y = ${y}$ satisfy both given equations, and $(${x} + ${y < 0 ? `(${y})` : y})^2 = ${(x + y) ** 2}$.)`,
        ...spr(s + 2 * t),
        steps: {
          hand: [
            `Expand the square you are asked for: $(x + y)^{2} = x^{2} + 2xy + y^{2}$.`,
            `Both pieces are given: $x^{2} + y^{2} = ${s}$, and $2xy = 2(${t}) = ${2 * t}$.`,
            `Add them: $(x + y)^{2} = ${s} + 2(${t}) = ${s + 2 * t}$.`,
            `So $(x + y)^{2} = ${s + 2 * t}$.`,
          ],
          desmos: [
            `Type $x^{2} + y^{2} = ${s}$ on line 1 (a circle) and $xy = ${t}$ on line 2 (a curve with two branches).`,
            `Click one of the grey points where they cross. One crossing point is $(${x}, ${y})$.`,
            `Type $(${x} + (${y}))^{2}$ on line 3. Desmos shows $${s + 2 * t}$, which is $(x + y)^{2}$.`,
          ],
        },
        _params: { mode, x, y },
      };
    }
    const S = x + y;
    const P = x * y;
    return {
      prompt: `If $x + y = ${S}$ and $xy = ${P}$, what is the value of $x^2 + y^2$?`,
      explanation: `Square the sum: $(x + y)^2 = x^2 + 2xy + y^2$. Rearranging, $x^2 + y^2 = (x + y)^2 - 2xy$. Substituting the given values, $x^2 + y^2 = ${S}^2 - 2(${P}) = ${S * S} ${P < 0 ? '+' : '-'} ${Math.abs(2 * P)} = ${S * S - 2 * P}$. This avoids solving for $x$ and $y$ at all. (Check: $x = ${x}$ and $y = ${y}$ satisfy both equations, and $${x}^2 + ${y < 0 ? `(${y})` : y}^2 = ${x * x + y * y}$.)`,
      ...spr(S * S - 2 * P),
      steps: {
        hand: [
          `Square the sum: $(x + y)^{2} = x^{2} + 2xy + y^{2}$.`,
          `Rearrange so the target is alone: $x^{2} + y^{2} = (x + y)^{2} - 2xy$.`,
          `Substitute the given values: $x^{2} + y^{2} = (${S})^{2} - 2(${P})$.`,
          `Evaluate: $${S * S} ${P < 0 ? '+' : '-'} ${Math.abs(2 * P)} = ${S * S - 2 * P}$.`,
          `So $x^{2} + y^{2} = ${S * S - 2 * P}$.`,
        ],
        desmos: [
          `Type $x + y = ${S}$ on line 1 (a line) and $xy = ${P}$ on line 2 (a curve).`,
          `Click a grey point where they cross. One crossing point is $(${x}, ${y})$.`,
          `Type $(${x})^{2} + (${y})^{2}$ on line 3. Desmos shows $${S * S - 2 * P}$.`,
        ],
      },
      _params: { mode, x, y },
    };
  },
  check(q) {
    const { x, y } = q._params;
    const direct = q._params.mode === 'square' ? (x + y) ** 2 : x * x + y * y;
    if (direct !== q.answerValue) fail(`direct computation gives ${direct}`);
    if (!/^\d+$/.test(q.acceptedAnswers[0])) fail('expected a nonnegative integer');
  },
};

/* The "solve a formula for one variable" kind: a table of formula shapes. In
 * each, L is the left-hand letter, u the other variable, t the variable to
 * solve for, and a, b the numeric coefficients. `wrongs` give the text of a
 * tempting wrong rearrangement, its value (to be sure it does not match the key
 * at the test numbers used in the Desmos steps), and why it is wrong. */
const REARR_FORMS = [
  {
    eq: ({ L, u, t, a, b }) => `${L} = ${a}${u} + ${b}${t}`,
    fwd: (a, b, uv, tv) => a * uv + b * tv,
    key: ({ L, u, a, b }) => `\\frac{${L} - ${a}${u}}{${b}}`,
    wrongs: ({ L, u, a, b }) => [
      [`${L} - \\frac{${a}${u}}{${b}}`, (Lv, uv) => Lv - (a * uv) / b, `Divided only the term $${a}${u}$ by ${b}. The whole expression $${L} - ${a}${u}$ must be divided by ${b}.`],
      [`\\frac{${L} + ${a}${u}}{${b}}`, (Lv, uv) => (Lv + a * uv) / b, `Added $${a}${u}$ to both sides instead of subtracting it.`],
      [`\\frac{${L} - ${u}}{${b}}`, (Lv, uv) => (Lv - uv) / b, `Dropped the coefficient ${a} when subtracting $${a}${u}$ from both sides.`],
      [`${L} - ${a}${u} - ${b}`, (Lv, uv) => Lv - a * uv - b, `Subtracted ${b} from the right side instead of dividing by ${b}.`],
      [`\\frac{${L} - ${b}${u}}{${a}}`, (Lv, uv) => (Lv - b * uv) / a, `Swapped the coefficients ${a} and ${b}.`],
    ],
    hand: ({ L, u, t, a, b }) => [
      `Subtract $${a}${u}$ from both sides to leave the $${t}$-term alone: $${L} - ${a}${u} = ${b}${t}$.`,
      `Divide both sides by ${b}: $${t} = \\frac{${L} - ${a}${u}}{${b}}$.`,
    ],
  },
  {
    eq: ({ L, u, t, a, b }) => `${L} = ${a}${u} - ${b}${t}`,
    fwd: (a, b, uv, tv) => a * uv - b * tv,
    key: ({ L, u, a, b }) => `\\frac{${a}${u} - ${L}}{${b}}`,
    wrongs: ({ L, u, a, b }) => [
      [`\\frac{${L} - ${a}${u}}{${b}}`, (Lv, uv) => (Lv - a * uv) / b, `Lost the minus sign on the $${b}$-term: this has the opposite sign from the correct expression.`],
      [`\\frac{${a}${u} + ${L}}{${b}}`, (Lv, uv) => (a * uv + Lv) / b, `Added $${L}$ to $${a}${u}$ instead of subtracting it when moving terms.`],
      [`${a}${u} - \\frac{${L}}{${b}}`, (Lv, uv) => a * uv - Lv / b, `Divided only $${L}$ by ${b}. Both terms on the top must be divided by ${b}.`],
      [`${a}${u} - ${L} - ${b}`, (Lv, uv) => a * uv - Lv - b, `Subtracted ${b} instead of dividing by ${b}.`],
      [`\\frac{${a}${u} - ${L}}{${a}}`, (Lv, uv) => (a * uv - Lv) / a, `Divided by ${a} instead of by ${b}, the coefficient of the variable being solved for.`],
    ],
    hand: ({ L, u, t, a, b }) => [
      `Add $${b}${t}$ to both sides and subtract $${L}$ from both sides so the $${t}$-term is positive: $${b}${t} = ${a}${u} - ${L}$.`,
      `Divide both sides by ${b}: $${t} = \\frac{${a}${u} - ${L}}{${b}}$.`,
    ],
  },
  {
    eq: ({ L, u, t, a }) => `${L} = ${a}(${u} + ${t})`,
    fwd: (a, b, uv, tv) => a * (uv + tv),
    key: ({ L, u, a }) => `\\frac{${L}}{${a}} - ${u}`,
    wrongs: ({ L, u, t, a }) => [
      [`\\frac{${L}}{${a}} + ${u}`, (Lv, uv) => Lv / a + uv, `Added $${u}$ instead of subtracting it from both sides.`],
      [`\\frac{${L} - ${u}}{${a}}`, (Lv, uv) => (Lv - uv) / a, `Subtracted $${u}$ before dividing by ${a}. The ${a} multiplies the whole group, so divide first and then subtract $${u}$.`],
      [`${a}${L} - ${u}`, (Lv, uv) => a * Lv - uv, `Multiplied by ${a} instead of dividing both sides by ${a}.`],
      [`\\frac{${L}}{${a} + ${u}}`, (Lv, uv) => Lv / (a + uv), `Divided by ${a} + $${u}$, as if the whole group were in the denominator.`],
      [`${L} - ${a}${u}`, (Lv, uv) => Lv - a * uv, `Distributed ${a} and subtracted $${a}${u}$ from $${L}$, but forgot that $${t}$ is also multiplied by ${a}.`],
    ],
    hand: ({ L, u, t, a }) => [
      `Divide both sides by ${a}: $\\frac{${L}}{${a}} = ${u} + ${t}$.`,
      `Subtract $${u}$ from both sides: $${t} = \\frac{${L}}{${a}} - ${u}$.`,
    ],
  },
  {
    eq: ({ L, u, t, a }) => `${L} = \\frac{${u} + ${t}}{${a}}`,
    fwd: (a, b, uv, tv) => (uv + tv) / a,
    key: ({ L, u, a }) => `${a}${L} - ${u}`,
    wrongs: ({ L, u, a }) => [
      [`\\frac{${L}}{${a}} - ${u}`, (Lv, uv) => Lv / a - uv, `Divided by ${a} instead of multiplying both sides by ${a} to clear the fraction.`],
      [`${a}${L} + ${u}`, (Lv, uv) => a * Lv + uv, `Added $${u}$ instead of subtracting it from both sides.`],
      [`${a}(${L} - ${u})`, (Lv, uv) => a * (Lv - uv), `Subtracted $${u}$ before multiplying by ${a}. The ${a} multiplies $${L}$ only, and $${u}$ is subtracted afterward.`],
      [`${L} - ${u} - ${a}`, (Lv, uv) => Lv - uv - a, `Subtracted ${a} instead of multiplying by ${a}.`],
    ],
    hand: ({ L, u, t, a }) => [
      `Multiply both sides by ${a} to clear the fraction: $${a}${L} = ${u} + ${t}$.`,
      `Subtract $${u}$ from both sides: $${t} = ${a}${L} - ${u}$.`,
    ],
  },
  {
    eq: ({ L, u, t, a }) => `${L} = ${a}${u}${t}`,
    fwd: (a, b, uv, tv) => a * uv * tv,
    key: ({ L, u, a }) => `\\frac{${L}}{${a}${u}}`,
    wrongs: ({ L, u, a }) => [
      [`\\frac{${a}${u}}{${L}}`, (Lv, uv) => (a * uv) / Lv, `Turned the fraction upside down: $${L}$ belongs on top.`],
      [`\\frac{${L}${u}}{${a}}`, (Lv, uv) => (Lv * uv) / a, `Multiplied by $${u}$ instead of dividing by it.`],
      [`${L} - ${a}${u}`, (Lv, uv) => Lv - a * uv, `Subtracted $${a}${u}$ instead of dividing. The variable is multiplied by $${a}${u}$, so divide both sides by $${a}${u}$.`],
      [`\\frac{${L}}{${a} + ${u}}`, (Lv, uv) => Lv / (a + uv), `Added ${a} and $${u}$ in the denominator instead of multiplying them.`],
      [`\\frac{${L}}{${a}} - ${u}`, (Lv, uv) => Lv / a - uv, `Divided by ${a} and then subtracted $${u}$, but $${u}$ is a factor and must be divided out.`],
    ],
    hand: ({ L, u, t, a }) => [
      `The right side is a product, so $${t}$ is multiplied by $${a}${u}$.`,
      `Divide both sides by $${a}${u}$: $${t} = \\frac{${L}}{${a}${u}}$.`,
    ],
  },
  {
    eq: ({ L, u, t, a }) => `${L} = \\frac{${a}${u}}{${t}}`,
    fwd: (a, b, uv, tv) => (a * uv) / tv,
    key: ({ L, u, a }) => `\\frac{${a}${u}}{${L}}`,
    wrongs: ({ L, u, a }) => [
      [`\\frac{${L}}{${a}${u}}`, (Lv, uv) => Lv / (a * uv), `Left the variable in the wrong place in the fraction: $${L}$ ends up on top instead of the bottom.`],
      [`${a}${u} - ${L}`, (Lv, uv) => a * uv - Lv, `Subtracted $${L}$ instead of dividing by it.`],
      [`${a}${u}${L}`, (Lv, uv) => a * uv * Lv, `Multiplied by $${L}$ instead of dividing by $${L}$.`],
      [`\\frac{${u}}{${a}${L}}`, (Lv, uv) => uv / (a * Lv), `Moved the ${a} into the denominator.`],
    ],
    hand: ({ L, u, t, a }) => [
      `Multiply both sides by $${t}$ to get it out of the denominator: $${L}${t} = ${a}${u}$.`,
      `Divide both sides by $${L}$: $${t} = \\frac{${a}${u}}{${L}}$.`,
    ],
  },
];
const REARR_LHS = ['P', 'C', 'T', 'S', 'A', 'V', 'D', 'K'];
const REARR_VARS = [['x', 'y'], ['m', 'n'], ['p', 'q'], ['r', 's'], ['j', 'k'], ['l', 'w']];

const rearrange = {
  id: 'adv-equiv-rearrange-formula',
  skill: SK.equiv,
  difficulty: 'medium',
  format: 'mc',
  lesson: {
    title: 'Rewrite a formula to solve for one variable',
    idea: 'To solve a formula for one variable, treat every other letter as if it were a number and undo the operations around your variable in reverse order. First add or subtract the terms that are not attached to it, then divide (or multiply) by whatever is attached to it. Check an answer choice by plugging in easy numbers.',
    trap: 'Dividing only one term instead of the whole side, or dropping a negative sign when a term crosses the equals sign. Do the same thing to both sides, and divide the entire side.',
  },
  make(r) {
    const form = pick(r, REARR_FORMS);
    const a = ri(r, 2, 9);
    const b = ri(r, 2, 9);
    if (a === b) reject();
    const L = pick(r, REARR_LHS);
    const [v1, v2] = pick(r, REARR_VARS);
    const swap = chance(r);
    const u = swap ? v2 : v1;
    const t = swap ? v1 : v2;
    const S = { L, u, t, a, b };
    const eq = form.eq(S);
    const rhs = form.key(S);
    const keyText = `${t} = ${rhs}`;
    // Test numbers for the check step and the Desmos steps: a whole-number value of L,
    // and no tempting wrong choice that happens to give the right value.
    let u0 = 0; let t0 = 0; let Lv = 0; let wrongs = null;
    for (let i = 0; i < 60 && !wrongs; i += 1) {
      u0 = ri(r, 1, 12);
      t0 = ri(r, 1, 12);
      Lv = form.fwd(a, b, u0, t0);
      if (!Number.isInteger(Lv) || Lv === 0) continue;
      const ok = form.wrongs(S).filter((w) => Math.abs(w[1](Lv, u0) - t0) > 1e-9);
      if (ok.length >= 3) wrongs = ok;
    }
    if (!wrongs) reject();
    const built = mc(r,
      { t: keyText, note: `Correct. Undoing the operations around $${t}$ in reverse order gives $${keyText}$.` },
      wrongs.map(([text, , note]) => ({ t: `${t} = ${text}`, note })));
    const rhsOfFirst = bare(built.choices[0]).replace(/^[^=]*= /, '');
    return {
      prompt: chance(r)
        ? `The equation $${eq}$ relates the quantities $${L}$, $${u}$, and $${t}$. Which of the following equations gives $${t}$ in terms of $${L}$ and $${u}$?`
        : `Which of the following correctly expresses $${t}$ in terms of $${L}$ and $${u}$ in the equation $${eq}$?`,
      explanation: `To solve for $${t}$, treat $${L}$ and $${u}$ as if they were numbers and undo the operations around $${t}$ in reverse order. ${form.hand(S).join(' ')} The result is $${keyText}$. You can confirm it with numbers: if $${u} = ${u0}$ and $${t} = ${t0}$, the original equation gives $${L} = ${Lv}$, and substituting $${L} = ${Lv}$ and $${u} = ${u0}$ into the answer returns $${t} = ${t0}$. In Desmos, define the known letters by typing their values and then type each choice's right side to see which one returns $${t0}$.`,
      ...built,
      steps: {
        hand: [
          `Goal: get $${t}$ alone on one side, treating $${L}$ and $${u}$ like numbers.`,
          ...form.hand(S),
          `So the equation is $${keyText}$. Check with $${u} = ${u0}$ and $${t} = ${t0}$: the original equation gives $${L} = ${Lv}$, and this formula returns $${t0}$.`,
        ],
        desmos: [
          `Pick easy test numbers, such as $${u} = ${u0}$ and $${t} = ${t0}$. The original equation then gives $${L} = ${Lv}$.`,
          `Type $${u} = ${u0}$ on line 1 and $${L} = ${Lv}$ on line 2, so Desmos knows those values.`,
          `Type the right side of each answer choice on its own line (the part after the equals sign). For example, line 3 is $${rhsOfFirst}$. Desmos shows the value of each.`,
          `The choice that shows $${t0}$ (the value of $${t}$ you started with) is correct: $${keyText}$.`,
        ],
      },
      _params: { eq, L, u, t },
    };
  },
  check(q, h) {
    const { eq, L, u } = q._params;
    const rel = h.parseRel(eq);
    q.choices.forEach((txt, i) => {
      const { t } = q._params;
      let holds = true;
      for (const [Lv, uv] of [[17, 2], [23, 3], [41, 5]]) {
        const rhsText = bare(txt).replace(/^[^=]*=/, '');
        const tv = h.evalTex(rhsText, { [L]: Lv, [u]: uv });
        if (!Number.isFinite(tv) || !h.relHolds(rel, { [L]: Lv, [u]: uv, [t]: tv })) holds = false;
      }
      if (holds !== (i === q.answer)) fail(`choice ${i} satisfies the equation=${holds}`);
    });
  },
};

const REMAINDER_COEFFS = (L, b, c1, c0) => [L, b, c1, c0];
const synthetic = (coeffs, root) => {
  let acc = 0;
  for (const c of coeffs) acc = acc * root + c;
  return acc;
};

const remainder = {
  id: 'adv-equiv-remainder-factor',
  skill: SK.equiv,
  difficulty: 'hard',
  format: 'mc',
  lesson: {
    title: 'Use the remainder theorem and the factor theorem',
    idea: 'When a polynomial $p(x)$ is divided by $x - a$, the remainder is $p(a)$. If $x - a$ is a factor, the remainder is 0, so $p(a) = 0$. To find a missing constant, substitute $x = a$ and solve the resulting equation. No long division is needed.',
    trap: 'Substituting the number from the divisor with the wrong sign. The divisor $x - 2$ means plug in $2$, and $x + 3$ means plug in $-3$.',
  },
  make(r) {
    const mode = chance(r) ? 'remainder' : 'factor';
    const L = pick(r, [1, 1, 2]);
    const a = nz(r, -4, 4);
    const b = nz(r, -6, 6);
    const divisor = lin(1, -a);
    const v = (val, note) => ({ t: String(val), v: val, note });
    const pw = (n) => `(${a})^{${n}}`;
    if (mode === 'remainder') {
      const c1 = nz(r, -8, 8);
      const c0 = nz(r, -9, 9);
      const rem = L * a ** 3 + b * a * a + c1 * a + c0;
      if (rem === 0 || Math.abs(rem) > 200) reject();
      const pText = poly([[L, 'x^{3}'], [b, 'x^{2}'], [c1, 'x'], [c0, '']]);
      const negA = -L * a ** 3 + b * a * a - c1 * a + c0;
      const built = mc(r,
        v(rem, `Correct. The remainder is $p(${a}) = ${rem}$.`),
        [
          v(negA, `Substituted $x = ${-a}$ instead of $x = ${a}$. The divisor $${divisor}$ is zero when $x = ${a}$.`),
          v(c0, `This is $p(0)$, the constant term, not the value of $p$ at $x = ${a}$.`),
          v(L + b + c1 + c0, `This is $p(1)$, the sum of the coefficients, not $p(${a})$.`),
          v(rem - c0, `Left out the constant term ${c0} when adding up the terms of $p(${a})$.`),
          v(-rem, `Evaluated $p(${a})$ but reversed the sign of the result.`),
        ]);
      return {
        prompt: `What is the remainder when $p(x) = ${pText}$ is divided by $${divisor}$?`,
        explanation: `By the remainder theorem, the remainder when $p(x)$ is divided by $x - c$ is $p(c)$. The divisor $${divisor}$ is zero when $x = ${a}$, so the remainder is $p(${a}) = ${poly([[L, pw(3)], [b, pw(2)], [c1, `(${a})`], [c0, '']])} = ${poly([[L * a ** 3, ''], [b * a * a, ''], [c1 * a, ''], [c0, '']])} = ${rem}$. No long division is required. In Desmos, define $p(x)$ and type $p(${a})$ to see the value.`,
        ...built,
        steps: {
          hand: [
            `Find the value that makes the divisor zero: $${divisor} = 0$ gives $x = ${a}$.`,
            `By the remainder theorem, the remainder is $p(${a})$.`,
            `Substitute $x = ${a}$: $p(${a}) = ${poly([[L, pw(3)], [b, pw(2)], [c1, `(${a})`], [c0, '']])}$.`,
            `Evaluate each term: $p(${a}) = ${poly([[L * a ** 3, ''], [b * a * a, ''], [c1 * a, ''], [c0, '']])}$.`,
            `Add them up: $p(${a}) = ${rem}$.`,
            `The remainder is $${rem}$.`,
          ],
          desmos: [
            `Type $p(x) = ${pText}$ on line 1.`,
            `Type $p(${a})$ on line 2. Desmos evaluates it and shows $${rem}$.`,
            `That value is the remainder, because the divisor $${divisor}$ is zero at $x = ${a}$.`,
          ],
        },
        _params: { mode, a, coeffs: REMAINDER_COEFFS(L, b, c1, c0) },
      };
    }
    const k = nz(r, -8, 8);
    const c = -(L * a ** 3 + b * a * a + k * a);
    if (c === 0 || Math.abs(c) > 60) reject();
    const Kc = L * a ** 3 + b * a * a + c;
    const pText = poly([[L, 'x^{3}'], [b, 'x^{2}'], [1, 'kx'], [c, '']]);
    const kFromNeg = (-L * a ** 3 + b * a * a + c) / a;
    const built = mc(r,
      v(k, `Correct. $p(${a}) = 0$ gives $${poly([[Kc, ''], [a, 'k']])} = 0$, so $k = ${k}$.`),
      [
        v(-k, `Made a sign error while moving terms across the equals sign.`),
        Number.isInteger(kFromNeg) ? v(kFromNeg, `Substituted $x = ${-a}$ instead of $x = ${a}$. A factor $${divisor}$ means $p(${a}) = 0$.`) : null,
        v(c, `This is the constant term of $p(x)$, not the value of $k$.`),
        v(b, `This is the coefficient of $x^{2}$, not the value of $k$.`),
        v(a, `This is the number in the factor $${divisor}$, not the value of $k$.`),
        v(-(L * a * a + b * a), `Left the constant term $${c}$ out of the equation $p(${a}) = 0$.`),
      ]);
    return {
      prompt: `The polynomial $p(x) = ${pText}$, where $k$ is a constant, has $${divisor}$ as a factor. What is the value of $k$?`,
      explanation: `If $${divisor}$ is a factor of $p(x)$, then $p(${a}) = 0$ by the factor theorem. Substitute $x = ${a}$: $${poly([[L, pw(3)], [b, pw(2)], [1, `(${a})k`], [c, '']])} = 0$, which simplifies to $${poly([[Kc, ''], [a, 'k']])} = 0$. Solving gives $${poly([[a, 'k']])} = ${-Kc}$, so $k = ${k}$. In Desmos, graph $y = p(x)$ with a slider for $k$ and slide it until the graph passes through the point $(${a}, 0)$.`,
      ...built,
      steps: {
        hand: [
          `If $${divisor}$ is a factor, then $p(${a}) = 0$ (factor theorem). Setting $${divisor} = 0$ gives $x = ${a}$.`,
          `Substitute $x = ${a}$: $${poly([[L, pw(3)], [b, pw(2)], [1, `(${a})k`], [c, '']])} = 0$.`,
          `Simplify the numbers: $${poly([[Kc, ''], [a, 'k']])} = 0$.`,
          `Solve for $k$: $${poly([[a, 'k']])} = ${-Kc}$, so $k = ${k}$.`,
          `So $k = ${k}$.`,
        ],
        desmos: [
          `Type $y = ${pText}$ on line 1, and click "add slider" for $k$ when Desmos offers it.`,
          sliderSetup('k', k),
          `Because $${divisor}$ is a factor, the graph must cross the x-axis at $x = ${a}$. Type the point $(${a}, 0)$ on line 2.`,
          `Slide $k$ until the curve passes through that point. This happens when $k = ${k}$.`,
        ],
      },
      _params: { mode, a, coeffs: [L, b, 'k', c] },
    };
  },
  check(q, h) {
    const { mode, a, coeffs } = q._params;
    if (mode === 'remainder') {
      const rem = synthetic(coeffs, a);
      q.choices.forEach((txt, i) => {
        const hit = h.approx(h.numOf(txt), rem);
        if (hit !== (i === q.answer)) fail(`choice ${i} remainder match=${hit}`);
      });
    } else {
      q.choices.forEach((txt, i) => {
        const k = h.numOf(txt);
        const zero = synthetic(coeffs.map((cf) => (cf === 'k' ? k : cf)), a) === 0;
        if (zero !== (i === q.answer)) fail(`choice ${i} makes p(${a}) = 0: ${zero}`);
      });
    }
  },
};

/* --------------------------------------------------------------- nonlinear */

const sumSolutions = {
  id: 'adv-nl-sum-of-solutions',
  skill: SK.nl,
  difficulty: 'medium',
  format: 'mc',
  lesson: {
    title: 'Find the sum of the solutions of a quadratic equation',
    idea: 'You can factor and solve, or use the shortcut that the solutions of $ax^{2} + bx + c = 0$ add up to $-\\frac{b}{a}$ (and multiply to $\\frac{c}{a}$). Graphing the parabola in Desmos and reading the two x-intercepts works too.',
    trap: 'Losing the negative sign (using $\\frac{b}{a}$ instead of $-\\frac{b}{a}$), skipping the division by $a$, or giving the product of the solutions instead of the sum.',
  },
  make(r) {
    const a = ri(r, 2, 4);
    const r1 = nz(r, -8, 8);
    const r2 = nz(r, -8, 8);
    if (r1 === r2 || r1 + r2 === 0) reject();
    const S = r1 + r2;
    const b = -a * S;
    const c = a * r1 * r2;
    const v = (val, note) => ({ t: String(val), v: val, note });
    return {
      prompt: `What is the sum of the solutions to the equation $${quad(a, b, c)} = 0$?`,
      explanation: `Divide every term by ${a} to simplify: $x^2 ${-S < 0 ? '-' : '+'} ${Math.abs(S)}x ${r1 * r2 < 0 ? '-' : '+'} ${Math.abs(r1 * r2)} = 0$. Factor: $(x ${r1 < 0 ? '+' : '-'} ${Math.abs(r1)})(x ${r2 < 0 ? '+' : '-'} ${Math.abs(r2)}) = 0$, so the solutions are $x = ${r1}$ and $x = ${r2}$ and their sum is ${S}. A shortcut for any quadratic $ax^2 + bx + c = 0$: the sum of the solutions is $-\\frac{b}{a} = -\\frac{${b}}{${a}} = ${S}$. In Desmos, graph $y = ${quad(a, b, c)}$ and read the two x-intercepts.`,
      ...mc(r,
        { ...v(S, `Correct. The solutions are ${r1} and ${r2}, and $-\\frac{b}{a} = ${S}$.`) },
        [
          v(-S, `Used $\\frac{b}{a}$ instead of $-\\frac{b}{a}$, so the sign of the sum is reversed.`),
          v(a * S, `Used $-b$ without dividing by $a$. The sum of the solutions is $-\\frac{b}{a}$.`),
          v(-a * S, `Used $b$ itself, forgetting both the negative sign and the division by $a$.`),
          v(r1 * r2, `This is the product of the solutions, $\\frac{c}{a} = ${r1 * r2}$, not their sum.`),
          S % 2 === 0 && v(S / 2, `This is $-\\frac{b}{2a} = ${S / 2}$, the $x$-coordinate of the vertex (the average of the solutions), not their sum.`),
          r1 * r2 < 0 && v(Math.abs(r1) + Math.abs(r2), `Dropped the negative sign on the solution ${Math.min(r1, r2)} and added $${Math.max(r1, r2)} + ${-Math.min(r1, r2)}$.`),
          v(2 * a * S, `Used the quadratic formula but forgot to divide by $2a = ${2 * a}$, so both solutions, and their sum, came out ${2 * a} times too large.`),
        ]),
      steps: {
        hand: [
          `Divide every term by ${a} so the leading coefficient is 1: $${quad(1, -S, r1 * r2)} = 0$.`,
          `Find two numbers whose product is $${r1 * r2}$ and whose sum is $${-S}$: $${-r1}$ and $${-r2}$. So the equation factors as $${facs(r1, r2)} = 0$.`,
          `Set each factor equal to zero: $x = ${r1}$ or $x = ${r2}$.`,
          `Shortcut check: the sum of the solutions is $-\\frac{b}{a} = -\\frac{${b}}{${a}} = ${S}$.`,
          `Add the solutions: $${r1} + ${par(r2)} = ${S}$. The sum is $${S}$.`,
        ],
        desmos: [
          `Type $y = ${quad(a, b, c)}$ on line 1.`,
          `Click the two grey points where the parabola crosses the x-axis. They read $(${r1}, 0)$ and $(${r2}, 0)$, so the solutions are $x = ${r1}$ and $x = ${r2}$.`,
          `Type $${r1} + ${par(r2)}$ on line 2. Desmos shows $${S}$, the sum of the solutions.`,
        ],
        figure: rootsPic(a, r1, r2),
      },
      _params: { a, b, c },
    };
  },
  check(q, h) {
    const { a, b, c } = q._params;
    const D = b * b - 4 * a * c;
    const roots = [(-b + Math.sqrt(D)) / (2 * a), (-b - Math.sqrt(D)) / (2 * a)];
    for (const x of roots) if (Math.abs(a * x * x + b * x + c) > 1e-9) fail('root does not satisfy');
    if (!h.approx(roots[0] + roots[1], h.numOf(q.choices[q.answer]))) fail('sum mismatch');
  },
};

const discriminant = {
  id: 'adv-nl-one-real-solution',
  skill: SK.nl,
  difficulty: 'hard',
  format: 'spr',
  lesson: {
    title: 'Use the discriminant for exactly one real solution',
    idea: 'A quadratic equation $ax^{2} + bx + c = 0$ has exactly one real solution when its discriminant $b^{2} - 4ac$ equals 0 (two solutions when it is positive, none when it is negative). Put the unknown constant in the place of $a$, $b$ or $c$, set the discriminant to 0, and solve. In Desmos, when the constant is added on its own, graph the rest and click its vertex: the constant must lift (or lower) the vertex onto the x-axis.',
    trap: 'Setting the discriminant equal to something other than 0, or dropping the 4 or the $a$ from $4ac$, which makes the constant off by a factor.',
  },
  make(r) {
    const a = ri(r, 1, 6);
    const b = nz(r, -12, 12);
    if (Math.abs(b) < 2) reject();
    const kq = Q(b * b, 4 * a);
    const reduced = kq.n !== b * b || kq.d !== 4 * a;
    const kText = texQ(kq);
    const hq = Q(-b, 2 * a);
    const sprOut = spr(b * b, 4 * a);
    const inexact = (x) => Math.abs(x * 1e5 - Math.round(x * 1e5)) > 1e-9;
    const kVal = b * b / (4 * a);
    return {
      prompt: `In the equation $${quad(a, b, 0)} + k = 0$, $k$ is a constant. If the equation has exactly one real solution, what is the value of $k$?`,
      explanation: `A quadratic equation $ax^2 + bx + c = 0$ has exactly one real solution when its discriminant is zero: $b^2 - 4ac = 0$. Here $a = ${a}$, $b = ${b}$, and $c = k$, so $${b}^2 - 4(${a})k = 0$, which gives $${b * b} = ${4 * a}k$ and $k = \\frac{${b * b}}{${4 * a}}$. ${b * b % (4 * a) === 0 ? `That simplifies to $k = ${b * b / (4 * a)}$.` : `As a grid-in answer you can enter the fraction in lowest terms or its decimal value.`} Check by completing the square: $${a}\\left(x ${b / (2 * a) < 0 ? '-' : '+'} ${Math.abs(b / (2 * a)) % 1 === 0 ? Math.abs(b / (2 * a)) : `\\frac{${Math.abs(b)}}{${2 * a}}`}\\right)^2$ is a perfect square exactly when $k$ is the matching constant. In Desmos, graph $y = ${quad(a, b, 0)}$ and click its vertex: adding $k$ must lift the vertex onto the x-axis, so $k$ is the opposite of the vertex's $y$-coordinate.`,
      ...sprOut,
      steps: {
        hand: [
          `One real solution means the discriminant is zero: $b^{2} - 4ac = 0$.`,
          `Here $a = ${a}$, $b = ${b}$, and $c = k$, so $(${b})^{2} - 4(${a})k = 0$.`,
          `Simplify: $${b * b} - ${4 * a}k = 0$, so $${4 * a}k = ${b * b}$.`,
          `Divide both sides by ${4 * a}: $k = \\frac{${b * b}}{${4 * a}}${reduced ? ` = ${kText}` : ''}$.`,
          `So $k = ${kText}${kq.d === 1 || sprOut.acceptedAnswers.some((x) => x.includes('/')) ? '' : ` = ${sprOut.acceptedAnswers[0]}`}$.`,
        ],
        desmos: [
          `Type $y = ${quad(a, b, 0)}$ on line 1, leaving out $k$.${zoomHint([[-b / (2 * a), -b * b / (4 * a)]], 'The lowest point of the parabola', false)}`,
          `Click the vertex (the lowest point). Desmos shows $(${desmosPoint(-b / (2 * a))}, ${desmosPoint(-kVal)})$.`,
          `Adding $k$ moves the whole parabola up by $k$. It touches the x-axis at exactly one point when the vertex lands on it, so $k ${inexact(kVal) ? '\\approx' : '='} ${desmosPoint(kVal)}$${kq.d === 1 ? '' : `, which is $${kText}$`}.`,
          `Check: change line 1 to $y = ${quad(a, b, 0)} + ${kText}$. The parabola now touches the x-axis only at its vertex.`,
        ],
      },
      _params: { a, b },
    };
  },
  check(q) {
    const { a, b } = q._params;
    if (Math.abs(b * b - 4 * a * q.answerValue) > 1e-9) fail('discriminant not zero');
  },
};

const lineParabola = {
  id: 'adv-nl-line-parabola',
  skill: SK.nl,
  difficulty: 'medium',
  format: 'mc',
  lesson: {
    title: 'Find an intersection point of a line and a parabola',
    idea: 'Where a line and a parabola cross, their $y$-values are equal. Set the two expressions equal, move everything to one side and factor to get the $x$-coordinates. Then substitute an $x$ into the simpler (linear) equation to get the $y$-coordinate. In Desmos, graph both and click the grey intersection points.',
    trap: 'Giving the $x$-coordinate when the question asks for $y$, or answering for the wrong intersection point. Read carefully which one has the greater or lesser $x$.',
  },
  make(r) {
    let x1 = ri(r, -6, 6);
    let x2 = ri(r, -6, 6);
    if (x1 === x2) reject();
    if (x1 > x2) [x1, x2] = [x2, x1];
    const b = ri(r, -6, 6);
    const c = ri(r, -8, 8);
    const mm = b + x1 + x2;
    const d = c - x1 * x2;
    if (mm === 0) reject();
    const y1 = mm * x1 + d;
    const y2 = mm * x2 + d;
    if (y1 === y2) reject();
    const v = (val, note) => ({ t: String(val), v: val, note });
    return {
      prompt: `$$y = ${quad(1, b, c)}$$ $$y = ${lin(mm, d)}$$ The graphs of the two equations above intersect at two points in the $xy$-plane. What is the $y$-coordinate of the intersection point with the greater $x$-coordinate?`,
      explanation: `At an intersection point the two $y$-values are equal, so set the expressions equal: $${quad(1, b, c)} = ${lin(mm, d)}$. Move everything to one side: $${quad(1, b - mm, c - d)} = 0$, which factors as $(x ${x1 < 0 ? '+' : '-'} ${Math.abs(x1)})(x ${x2 < 0 ? '+' : '-'} ${Math.abs(x2)}) = 0$. The intersection points have $x = ${x1}$ and $x = ${x2}$. The greater $x$-coordinate is ${x2}. Use the line to find its $y$-coordinate (it is simpler than the parabola): $y = ${mm}(${x2})${sgnStr(d)} = ${y2}$. As a check, the parabola gives $${x2}^2${sgnStr(b * x2)}${sgnStr(c)} = ${x2 * x2 + b * x2 + c}$, the same value. In Desmos, graph both equations and click the two intersection points.`,
      ...mc(r,
        { ...v(y2, `Correct. The point is $(${x2}, ${y2})$.`) },
        [
          v(y1, `This is the $y$-coordinate of the other intersection point, $(${x1}, ${y1})$, which has the lesser $x$-coordinate.`),
          v(x2, `This is the $x$-coordinate of the intersection point, not its $y$-coordinate.`),
          v(mm * x2, `Substituted $x = ${x2}$ into the line but dropped the constant term ${d}.`),
          v(x1 + x2, `This is the sum of the two $x$-coordinates, which is not a coordinate of either point.`),
          v(d, `This is the $y$-intercept of the line, not the $y$-coordinate at the intersection.`),
          v(d - mm * x1, `Read the solutions of $${facs(x1, x2)} = 0$ with the signs reversed, so used $x = ${-x1}$ in the line instead of $x = ${x2}$.`),
          v(2 * mm * x2 + d, `Used the quadratic formula on $${quad(1, b - mm, c - d)} = 0$ but forgot to divide by 2, so used $x = ${2 * x2}$ in the line instead of $x = ${x2}$.`),
          v(x2 * x2 + b * x2, `Substituted $x = ${x2}$ into the parabola but dropped the constant term ${c}.`),
        ]),
      steps: {
        hand: [
          `At an intersection the $y$-values are equal, so set the expressions equal: $${quad(1, b, c)} = ${lin(mm, d)}$.`,
          `Move everything to one side: $${quad(1, b - mm, c - d)} = 0$.`,
          `Factor: $${facs(x1, x2)} = 0$, so $x = ${x1}$ or $x = ${x2}$.`,
          `The greater $x$-coordinate is $x = ${x2}$.`,
          `Find $y$ using the line: $y = ${mm}(${x2})${sgnStr(d)} = ${y2}$.`,
          `The $y$-coordinate of that point is $${y2}$.`,
        ],
        desmos: [
          `Type $y = ${quad(1, b, c)}$ on line 1 and $y = ${lin(mm, d)}$ on line 2. If you cannot see both crossings, zoom out with the − button at the top right of the graph.`,
          `Click the two grey points where the graphs cross. Desmos shows $(${x1}, ${y1})$ and $(${x2}, ${y2})$.`,
          `The point with the greater $x$-value is $(${x2}, ${y2})$, so the $y$-coordinate is $${y2}$.`,
        ],
        figure: {
          type: 'graph',
          alt: `The parabola and the line cross at (${x1}, ${y1}) and (${x2}, ${y2}).`,
          x: axisFor(Math.min(x1, -b / 2) - 1.5, Math.max(x2, -b / 2) + 1.5),
          y: axisFor(Math.min(y1, y2, c - (b * b) / 4), Math.max(y1, y2)),
          equal: false,
          curves: [{ fn: `x^2+(${b})*x+(${c})` }],
          lines: [{ m: mm, b: d, tone: 2 }],
          points: [{ at: [x1, y1], label: ptLabel(x1, y1) }, { at: [x2, y2], label: ptLabel(x2, y2) }],
        },
      },
      _params: { b, c, mm, d },
    };
  },
  check(q, h) {
    const { b, c, mm, d } = q._params;
    const xs = [];
    for (let x = -60; x <= 60; x += 1) if (x * x + b * x + c === mm * x + d) xs.push(x);
    if (xs.length !== 2) fail('expected two integer intersections');
    const xr = Math.max(...xs);
    const y = mm * xr + d;
    if (y !== xr * xr + b * xr + c) fail('point not on parabola');
    if (!h.approx(h.numOf(q.choices[q.answer]), y)) fail('y mismatch');
  },
};

const radical = {
  id: 'adv-nl-radical-extraneous',
  skill: SK.nl,
  difficulty: 'hard',
  format: 'mc',
  lesson: {
    title: 'Solve a radical equation and reject extraneous solutions',
    idea: 'Square both sides to remove the square root, solve the resulting quadratic, then check every candidate in the original equation. A square root is never negative, so a candidate that makes the other side negative is extraneous and must be thrown out.',
    trap: 'Keeping both solutions of the squared equation. One of them usually makes the right side negative, which a square root can never equal.',
  },
  make(r) {
    const q = ri(r, 1, 8);
    const s = ri(r, q - 5, q - 1);
    const rt = 2 * q + 1 - s;
    const p = q * q - rt * s;
    const v = (val, note) => ({ t: String(val), v: val, note });
    return {
      prompt: `What is the solution to the equation $\\sqrt{${lin(1, p)}} = x - ${q}$?`,
      explanation: `Square both sides to remove the radical: $${lin(1, p)} = (x - ${q})^2 = x^2 - ${2 * q}x + ${q * q}$. Move everything to one side: $0 = ${quad(1, -(2 * q + 1), q * q - p)}$, which factors as $(${lin(1, -rt)})(${lin(1, -s)}) = 0$, so the candidates are $x = ${rt}$ and $x = ${s}$. Squaring can introduce extraneous solutions, so check both in the original equation. For $x = ${rt}$: the left side is $\\sqrt{${rt + p}} = ${rt - q}$ and the right side is $${rt} - ${q} = ${rt - q}$, which works. For $x = ${s}$: the left side is $\\sqrt{${s + p}} = ${q - s}$ but the right side is $${s} - ${q} = ${s - q}$, a negative number, and a square root is never negative, so ${s} is extraneous. The solution is $x = ${rt}$. In Desmos, graph $y = \\sqrt{${lin(1, p)}}$ and $y = x - ${q}$; they cross at only one point.`,
      ...mc(r,
        { ...v(rt, `Correct. It is the only candidate that works in the original equation.`) },
        [
          v(s, `This is the second solution of the squared equation, but it is extraneous: at $x = ${s}$ the right side $x - ${q}$ is negative, while a square root cannot be.`),
          v(rt + s, `This is the sum of the two candidate solutions, not a solution itself.`),
          v(q, `This is the number subtracted from $x$ on the right side, not a solution of the equation.`),
          v(rt - q, `This is the value of both sides at the solution, not the value of $x$.`),
          v(rt + p, `This is the number under the square root at the solution, $${lin(1, p).replace('x', `${rt}`)} = ${rt + p}$, not the value of $x$.`),
          q * q - p !== 0 && v(q * q - p, `This is the constant term of the squared equation $${quad(1, -(2 * q + 1), q * q - p)} = 0$ (the product of the two candidates), not a solution.`),
          v(2 * rt, `Used the quadratic formula on $${quad(1, -(2 * q + 1), q * q - p)} = 0$ but forgot to divide by $2a = 2$, which doubles the solution.`),
        ]),
      steps: {
        hand: [
          `Square both sides to remove the radical: $${lin(1, p)} = (x - ${q})^{2}$.`,
          `Expand and move everything to one side: $0 = ${quad(1, -(2 * q + 1), q * q - p)}$.`,
          `Factor: $0 = ${facs(rt, s)}$, so the candidates are $x = ${rt}$ and $x = ${s}$.`,
          `Check $x = ${s}$ in the original equation: the left side is $\\sqrt{${s + p}} = ${q - s}$, but the right side is $${s} - ${q} = ${s - q}$. A square root is never negative, so $x = ${s}$ is extraneous.`,
          `Check $x = ${rt}$: the left side is $\\sqrt{${rt + p}} = ${rt - q}$ and the right side is $${rt} - ${q} = ${rt - q}$. It works.`,
          `The solution is $x = ${rt}$.`,
        ],
        desmos: [
          `Type $y = \\sqrt{${lin(1, p)}}$ on line 1 and $y = x - ${q}$ on line 2.${zoomHint([[rt, rt - q]], 'The point where they cross')}`,
          `The graphs cross at exactly one point. Click it: Desmos shows $(${rt}, ${rt - q})$.`,
          `The x-coordinate is the solution: $x = ${rt}$. The extraneous candidate $x = ${s}$ never shows up as a crossing.`,
        ],
      },
      _params: { p, q },
    };
  },
  check(q, h) {
    const { p, q: sh } = q._params;
    const sols = [];
    for (let x = -40; x <= 80; x += 1) {
      if (x + p >= 0 && Math.abs(Math.sqrt(x + p) - (x - sh)) < 1e-9) sols.push(x);
    }
    if (sols.length !== 1) fail('expected exactly one valid solution, got ' + sols.length);
    if (sols[0] !== h.numOf(q.choices[q.answer])) fail('keyed solution mismatch');
  },
};

const absSolutions = {
  id: 'adv-nl-absolute-value',
  skill: SK.nl,
  difficulty: 'medium',
  format: 'spr',
  lesson: {
    title: 'Solve an absolute value equation for its two solutions',
    idea: 'First get the absolute value alone on one side. Then split it into two cases: the inside equals the positive number, or the inside equals its negative. Solve both linear equations, and answer what was asked (the sum, product, greater or least solution). In Desmos, graph the absolute value and the constant line and click the two intersections.',
    trap: 'Solving only the positive case and missing the second solution, or splitting into cases before moving the extra constant away from the absolute value.',
  },
  make(r) {
    const a = ri(r, 1, 4);
    let x1 = ri(r, -9, 9);
    let x2 = ri(r, -9, 9);
    if (x1 === x2) reject();
    if (x1 < x2) [x1, x2] = [x2, x1];
    if ((a * (x1 + x2)) % 2 !== 0) reject();
    const b = -(a * (x1 + x2)) / 2;
    const c = (a * (x1 - x2)) / 2;
    if (b === 0) reject();
    const d = pick(r, [0, 0, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
    const e = c + d;
    if (e < 1) reject();
    const mode = pick(r, ['sum', 'product', 'greater', 'least', 'diff']);
    if (mode === 'product' && x1 * x2 === 0) reject();
    const ans = { sum: x1 + x2, product: x1 * x2, greater: x1, least: x2, diff: x1 - x2 }[mode];
    const left = `|${lin(a, b)}|${d === 0 ? '' : sgnStr(d)}`;
    const ask = {
      sum: 'What is the sum of the solutions to the equation',
      product: 'What is the product of the solutions to the equation',
      greater: 'What is the greater solution to the equation',
      least: 'What is the least solution to the equation',
      diff: 'What is the positive difference between the solutions to the equation',
    }[mode];
    const finalHand = {
      sum: `Add the solutions: $${x1} + ${par(x2)} = ${ans}$. The sum is $${ans}$.`,
      product: `Multiply the solutions: $(${x1})(${x2}) = ${ans}$. The product is $${ans}$.`,
      greater: `The greater solution is $x = ${ans}$.`,
      least: `The least solution is $x = ${ans}$.`,
      diff: `Subtract the lesser solution from the greater: $${x1} - ${par(x2)} = ${ans}$. The positive difference is $${ans}$.`,
    }[mode];
    const finalDesmos = {
      sum: `Type $${x1} + ${par(x2)}$ on line 3. Desmos shows $${ans}$, the sum.`,
      product: `Type $(${x1})(${x2})$ on line 3. Desmos shows $${ans}$, the product.`,
      greater: `The greater x-coordinate is $${ans}$, so that is the greater solution.`,
      least: `The least x-coordinate is $${ans}$, so that is the least solution.`,
      diff: `Type $${x1} - (${x2})$ on line 3. Desmos shows $${ans}$, the positive difference.`,
    }[mode];
    return {
      prompt: `${ask} $${left} = ${e}$?`,
      explanation: `${d === 0 ? '' : `First isolate the absolute value by ${d > 0 ? 'subtracting' : 'adding'} ${Math.abs(d)} on both sides: $|${lin(a, b)}| = ${c}$. `}An absolute value equals ${c} when the expression inside equals ${c} or $-${c}$. Case 1: $${lin(a, b)} = ${c}$ gives $x = ${x1}$. Case 2: $${lin(a, b)} = ${-c}$ gives $x = ${x2}$. Both work because ${c} is positive. So the two solutions are $x = ${x1}$ and $x = ${x2}$, and the answer to the question is ${ans}. In Desmos, graph $y = ${left}$ and $y = ${e}$ and click the two intersections.`,
      ...spr(ans),
      steps: {
        hand: [
          ...(d === 0 ? [] : [`Get the absolute value alone: ${d > 0 ? 'subtract' : 'add'} ${Math.abs(d)} on both sides, so $|${lin(a, b)}| = ${c}$.`]),
          `The inside equals ${c} or its opposite: $${lin(a, b)} = ${c}$ or $${lin(a, b)} = ${-c}$.`,
          `Solve the first case: $${poly([[a, 'x']])} = ${c - b}$, so $x = ${x1}$.`,
          `Solve the second case: $${poly([[a, 'x']])} = ${-c - b}$, so $x = ${x2}$.`,
          `Check both: $|${a}(${x1})${sgnStr(b)}| = |${a * x1 + b}| = ${c}$ and $|${a}(${x2})${sgnStr(b)}| = |${a * x2 + b}| = ${c}$, so both are solutions.`,
          finalHand,
        ],
        desmos: [
          `Type $y = ${left}$ on line 1. (Type the bars with the | key, or type abs and a parenthesis.)`,
          `Type $y = ${e}$ on line 2.`,
          `Click the two grey points where the V-shape meets the horizontal line. Their x-coordinates are $${x2}$ and $${x1}$.`,
          finalDesmos,
        ],
        figure: {
          type: 'graph',
          alt: `The V-shaped graph of y = |${lin(a, b)}|${d ? ` ${d < 0 ? '-' : '+'} ${Math.abs(d)}` : ''} meets the line y = ${e} at (${x2}, ${e}) and (${x1}, ${e}).`,
          x: axisFor(x2 - 2, x1 + 2),
          y: axisFor(Math.min(d, 0), e + Math.max(2, (e - d) * 0.4)),
          equal: false,
          curves: [{ fn: `abs(${a}*x+(${b}))+(${d})` }],
          lines: [{ m: 0, b: e, tone: 2 }],
          points: [{ at: [x2, e], label: ptLabel(x2, e) }, { at: [x1, e], label: ptLabel(x1, e) }],
        },
      },
      _params: { a, b, d, e, mode },
    };
  },
  check(q) {
    const { a, b, d, e, mode } = q._params;
    // Scan twelfths so any solution with denominator 1-4 would be found; all arithmetic stays in integers.
    const sols = [];
    for (let k = -1200; k <= 1200; k += 1) {
      if (Math.abs(a * k + 12 * b) + 12 * d === 12 * e) sols.push(k / 12);
    }
    if (sols.length !== 2) fail(`expected two solutions, found ${sols.length}`);
    const [lo, hi] = sols;
    const want = { sum: lo + hi, product: lo * hi, greater: hi, least: lo, diff: hi - lo }[mode];
    if (Math.abs(want - q.answerValue) > 1e-9) fail(`answer ${q.answerValue} but brute force gives ${want}`);
  },
};

/* --------------------------------------------------------------- functions */

const zeros = {
  id: 'adv-fn-zeros',
  skill: SK.fn,
  difficulty: 'easy',
  format: 'mc',
  lesson: {
    title: 'Find the zeros of a function given in factored form',
    idea: 'The zeros of $f$ are the $x$-values that make $f(x) = 0$. A product is zero when any one factor is zero, so set each factor equal to 0 and solve. A constant multiplier is never zero and adds no solutions. In Desmos, the zeros are the x-intercepts of the graph.',
    trap: 'Reading the number inside each parentheses as the zero without flipping its sign: $(x - 3)$ is zero at $x = 3$, but $(x + 3)$ is zero at $x = -3$.',
  },
  make(r) {
    const a = pick(r, [1, 1, 2, 3]);
    const r1 = nz(r, -8, 8);
    const r2 = nz(r, -8, 8);
    if (r1 === r2 || r1 + r2 === 0) reject();
    const pair = (x, y) => {
      const [lo, hi] = x < y ? [x, y] : [y, x];
      return `$${lo}$ and $${hi}$`;
    };
    const fac = (rt) => `(${lin(1, -rt)})`;
    const keyText = pair(r1, r2);
    const fText = `${a === 1 ? '' : a}${fac(r1)}${fac(r2)}`;
    return {
      prompt: `The function $f$ is defined by $f(x) = ${fText}$. For which values of $x$ does $f(x) = 0$?`,
      explanation: `A product equals zero only when at least one factor equals zero. Set each factor equal to zero: $${lin(1, -r1)} = 0$ gives $x = ${r1}$ and $${lin(1, -r2)} = 0$ gives $x = ${r2}$. ${a === 1 ? '' : `The constant ${a} in front can never be zero, so it does not add any solutions. `}Notice that the sign of each number inside a factor is the opposite of the zero it produces. In Desmos, graph $y = f(x)$ and read the x-intercepts.`,
      ...mc(r,
        { p: keyText, note: `Correct. Each zero is the value that makes one factor equal 0.` },
        [
          { p: pair(-r1, -r2), note: `Read the numbers inside the parentheses as the zeros, ignoring that $x - c$ is zero when $x = c$ (the signs are reversed).` },
          { p: pair(-r1, r2), note: `Reversed the sign for only the first factor.` },
          { p: pair(r1, -r2), note: `Reversed the sign for only the second factor.` },
        ]),
      steps: {
        hand: [
          `A product is zero only when one of its factors is zero, so set each factor equal to zero.`,
          `$${lin(1, -r1)} = 0$ gives $x = ${r1}$, and $${lin(1, -r2)} = 0$ gives $x = ${r2}$.`,
          ...(a === 1 ? [] : [`The constant ${a} in front is never zero, so it adds no solutions.`]),
          `The values of $x$ for which $f(x) = 0$ are ${keyText}.`,
        ],
        desmos: [
          `Type $y = ${fText}$ on line 1.`,
          `Click the two grey points where the graph crosses the x-axis (the x-intercepts). They read $(${Math.min(r1, r2)}, 0)$ and $(${Math.max(r1, r2)}, 0)$.`,
          `The x-coordinates of those points are the zeros: ${keyText}.`,
        ],
        figure: rootsPic(a, r1, r2),
      },
      _params: { a, r1, r2 },
    };
  },
  check(q) {
    const { a, r1, r2 } = q._params;
    const f = (x) => a * (x - r1) * (x - r2);
    const nums = (txt) => (txt.match(/-?\d+/g) || []).map(Number);
    q.choices.forEach((txt, i) => {
      const both = nums(txt).length === 2 && nums(txt).every((x) => f(x) === 0);
      if (both !== (i === q.answer)) fail(`choice ${i} zeros=${both}`);
    });
  },
};

const vertex = {
  id: 'adv-fn-extreme-value',
  skill: SK.fn,
  difficulty: 'medium',
  format: 'mc',
  lesson: {
    title: 'Find the minimum or maximum value of a quadratic function',
    idea: 'A parabola opens upward (it has a minimum) when the leading coefficient is positive, and downward (it has a maximum) when it is negative. The extreme value is the $y$-value of the vertex, whose $x$-coordinate is $-\\frac{b}{2a}$. Substitute that $x$ back into the function, or click the vertex in Desmos.',
    trap: 'Giving the $x$-coordinate of the vertex (where the extreme value occurs) instead of the extreme value itself, or dropping the negative sign in $-\\frac{b}{2a}$.',
  },
  make(r) {
    const a = pick(r, [1, 2, 3, -1, -2, -3]);
    const h = nz(r, -6, 6);
    const c = ri(r, -10, 10);
    const b = -2 * a * h;
    const k = c - a * h * h;
    if (k === c || k === h || -k === h || k === 0) reject();
    const kind = a > 0 ? 'minimum' : 'maximum';
    const v = (val, note) => ({ t: String(val), v: val, note });
    return {
      prompt: `The function $f$ is defined by $f(x) = ${quad(a, b, c)}$. What is the ${kind} value of $f$?`,
      explanation: `Because the leading coefficient is ${a > 0 ? 'positive' : 'negative'}, the parabola opens ${a > 0 ? 'upward' : 'downward'} and $f$ has a ${kind} at its vertex. The vertex has $x = -\\frac{b}{2a} = -\\frac{${b}}{${2 * a}} = ${h}$. The ${kind} value is the $y$-value there: $f(${h}) = ${a}(${h})^2 ${b < 0 ? '-' : '+'} ${Math.abs(b)}(${h}) ${c < 0 ? '-' : '+'} ${Math.abs(c)} = ${k}$. Equivalently, completing the square gives $f(x) = ${a === 1 ? '' : a === -1 ? '-' : a}(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2 ${k < 0 ? '-' : '+'} ${Math.abs(k)}$, and the constant at the end is the ${kind} value. The question asks for the value of the function, not the $x$-coordinate where it occurs. In Desmos, graph $y = f(x)$ and click the vertex.`,
      ...mc(r,
        { ...v(k, `Correct. The ${kind} value is $f(${h}) = ${k}$.`) },
        [
          v(h, `This is the $x$-coordinate of the vertex, where the ${kind} occurs, not the ${kind} value itself.`),
          v(-h, `Used $\\frac{b}{2a}$ and lost the negative sign, getting the wrong $x$-coordinate of the vertex (and also not the function value).`),
          v(c, `This is the $y$-intercept, $f(0)$, not the ${kind} value.`),
          v(c + a * h * h, `Made a sign error when completing the square, adding $${a * h * h}$ to the constant instead of subtracting it.`),
          a === -1 && v(h * h + b * h + c, `Lost the negative sign on the $x^2$ term when evaluating $f(${h})$, using $(${h})^2 = ${h * h}$ instead of $-(${h})^2 = ${-h * h}$.`),
          Math.abs(a) > 1 && v(Math.sign(a) * h * h + b * h + c, `Dropped the ${Math.abs(a)} from the $${a}x^2$ term when evaluating $f(${h})$, using $${a < 0 ? '-' : ''}(${h})^2$ instead of $${a}(${h})^2$.`),
          h < 0 && v(c - 3 * a * h * h, `Squared ${h} as $${-h * h}$ instead of $${h * h}$ when evaluating $f(${h})$ (typing $${h}^2$ into a calculator without parentheses does this).`),
        ]),
      steps: {
        hand: [
          `The leading coefficient is ${a}, which is ${a > 0 ? 'positive' : 'negative'}, so the parabola opens ${a > 0 ? 'upward' : 'downward'} and has a ${kind} at its vertex.`,
          `Find the $x$-coordinate of the vertex: $x = -\\frac{b}{2a} = -\\frac{${b}}{2(${a})} = ${h}$.`,
          `Substitute $x = ${h}$ into the function: $f(${h}) = ${a}(${h})^{2}${sgnStr(b)}(${h})${sgnStr(c)}$.`,
          `Evaluate: $f(${h}) = ${k}$.`,
          `The ${kind} value of $f$ is $${k}$ (the question asks for the value of $f$, not for the $x$-coordinate $${h}$).`,
        ],
        desmos: [
          `Type $y = ${quad(a, b, c)}$ on line 1.${zoomHint([[h, k]], 'The vertex')}`,
          `Click the grey point at the top or bottom of the parabola (the vertex). Desmos shows $(${h}, ${k})$.`,
          `The ${kind} value is the $y$-coordinate of the vertex: $${k}$.`,
        ],
        figure: vertexPic(a, h, k, `The parabola opens ${a > 0 ? 'up' : 'down'}; its ${a > 0 ? 'lowest' : 'highest'} point, the vertex, is (${h}, ${k}). The ${kind} value is ${k}.`),
      },
      _params: { a, b, c },
    };
  },
  check(q, h) {
    const { a, b, c } = q._params;
    let best = a * 0 + c;
    for (let x = -60; x <= 60; x += 1) {
      const y = a * x * x + b * x + c;
      best = a > 0 ? Math.min(best, y) : Math.max(best, y);
    }
    if (!h.approx(best, h.numOf(q.choices[q.answer]))) fail('extremum mismatch');
  },
};

const EXP_SCENARIOS = [
  { dir: 'growth', subj: 'The number of bacteria', def: 'the number of bacteria in a culture $t$ hours after the culture was started', unit: 'hour', units: 'hours', periods: [2, 3, 4, 6] },
  { dir: 'growth', subj: 'The value of the investment', def: 'the value, in dollars, of an investment $t$ years after it was made', unit: 'year', units: 'years', periods: [2, 3, 4, 5] },
  { dir: 'growth', subj: 'The population of the town', def: 'the population of a town $t$ years after a census', unit: 'year', units: 'years', periods: [3, 4, 5, 10] },
  { dir: 'decay', subj: 'The value of the van', def: 'the value, in dollars, of a delivery van $t$ years after it was purchased', unit: 'year', units: 'years', periods: [2, 3, 4, 5] },
  { dir: 'decay', subj: 'The amount of the medication', def: 'the amount, in milligrams, of a medication in a patient\'s bloodstream $t$ hours after a dose', unit: 'hour', units: 'hours', periods: [2, 3, 4, 6] },
];

const expInterpret = {
  id: 'adv-fn-exponential-interpret',
  skill: SK.fn,
  difficulty: 'medium',
  format: 'mc',
  lesson: {
    title: 'Interpret an exponential model as a percent change',
    idea: 'In $f(t) = A \\cdot b^{t/p}$, the base $b$ is the multiplier applied once per period of length $p$. Write $b$ as $1 + r$ (a growth of $100r$ percent) or $1 - r$ (a decay of $100r$ percent). The denominator in the exponent tells you how long one period is.',
    trap: 'Reading the multiplier as the percent itself (1.2 means 120 percent) instead of subtracting 1, or ignoring the exponent so the change seems to happen every unit instead of every $p$ units.',
  },
  make(r) {
    const S = pick(r, EXP_SCENARIOS);
    const pct = pick(r, S.dir === 'growth' ? [5, 8, 10, 12, 15, 20, 25, 30, 40, 50] : [5, 8, 10, 12, 15, 20, 25, 30, 40]);
    const per = pick(r, S.periods);
    const A = pick(r, [50, 80, 120, 200, 400, 1500, 5000]);
    const base = S.dir === 'growth' ? 1 + pct / 100 : 1 - pct / 100;
    const word = (dir) => (dir === 'growth' ? 'increases' : 'decreases');
    const stmt = (dir, p, every) => `${S.subj} ${word(dir)} by ${p}% every ${every}.`;
    const per2 = `${per} ${S.units}`;
    const bigPct = Math.round(base * 100);
    const other = S.dir === 'growth' ? 'decay' : 'growth';
    const keyDir = S.dir;
    const keyText = stmt(keyDir, pct, per2);
    return {
      prompt: `The function $f(t) = ${A}(${texNum(base)})^{\\frac{t}{${per}}}$ models ${S.def}. Which of the following statements about this model is true?`,
      explanation: `In an exponential function $f(t) = A \\cdot b^{t/p}$, the base $b$ is the factor by which the quantity is multiplied every $p$ units of time. Here $b = ${texNum(base)}$ and $p = ${per}$, so every ${per2} the quantity is multiplied by ${texNum(base)}. A multiplier of ${texNum(base)} means ${S.dir === 'growth' ? `$${texNum(base)} = 1 + ${texNum(pct / 100)}$, an increase of ${pct}%` : `$${texNum(base)} = 1 - ${texNum(pct / 100)}$, a decrease of ${pct}%`} each time. So the quantity ${word(S.dir)} by ${pct}% every ${per2}. Be careful about two traps: the multiplier ${texNum(base)} is not the percent change itself (that would be ${bigPct}%), and the exponent $\\frac{t}{${per}}$ tells you the change happens every ${per2}, not every ${S.unit}. To see it in Desmos, graph $y = ${A}(${texNum(base)})^{x/${per}}$ and compare the values at $x = 0$ and $x = ${per}$: the second is ${texNum(base)} times the first.`,
      ...mc(r,
        { p: keyText, note: `Correct. The multiplier ${texNum(base)} per ${per2} is a ${pct}% ${S.dir === 'growth' ? 'increase' : 'decrease'}.` },
        [
          { p: stmt(keyDir, bigPct, per2), note: `Read the multiplier ${texNum(base)} as a percent (${bigPct}%) instead of subtracting 1 to get the percent change.` },
          { p: stmt(keyDir, pct, S.unit), note: `Ignored the exponent $\\frac{t}{${per}}$; the change happens every ${per2}, not every ${S.unit}.` },
          { p: stmt(other, pct, per2), note: `Reversed the direction: a multiplier ${base > 1 ? 'greater' : 'less'} than 1 means the quantity ${word(S.dir)}.` },
        ]),
      steps: {
        hand: [
          `The base of the exponential is $${texNum(base)}$. It is the multiplier applied once per period.`,
          `Write the multiplier as one ${S.dir === 'growth' ? 'plus' : 'minus'} a percent: $${texNum(base)} = 1 ${S.dir === 'growth' ? '+' : '-'} ${texNum(pct / 100)}$, which is a ${pct}% ${S.dir === 'growth' ? 'increase' : 'decrease'}.`,
          `The exponent is $\\frac{t}{${per}}$, so the multiplier is applied once for every ${per} ${S.units} that pass. The change happens every ${per2}, not every ${S.unit}.`,
          `So the true statement is: ${keyText}`,
        ],
        desmos: [
          `Type $f(x) = ${A}(${texNum(base)})^{x/${per}}$ on line 1.`,
          `Type $f(${per}) / f(0)$ on line 2. Desmos shows $${texNum(base)}$, so each ${per2} the quantity is multiplied by ${texNum(base)}.`,
          `Since $${texNum(base)} = 1 ${S.dir === 'growth' ? '+' : '-'} ${texNum(pct / 100)}$, the quantity ${word(S.dir)} by ${pct}% every ${per2}.`,
        ],
      },
      _params: { dir: S.dir, A, base, per, units: S.units, unit: S.unit },
    };
  },
  check(q) {
    const { dir, A, base, per, units, unit } = q._params;
    const f = (t) => A * base ** (t / per);
    const ratio = f(per + 3) / f(3);
    const pct = Math.round(Math.abs(ratio - 1) * 100);
    const expectDir = ratio > 1 ? 'increases' : 'decreases';
    if ((ratio > 1) !== (dir === 'growth')) fail('direction mismatch');
    const parse = (txt) => {
      const mt = /(increases|decreases) by (\d+)% every (?:(\d+) )?(\w+)\.$/.exec(txt);
      if (!mt) fail('cannot parse ' + txt);
      return { dir: mt[1], pct: Number(mt[2]), n: mt[3] ? Number(mt[3]) : 1, unit: mt[4] };
    };
    const matches = q.choices.map(parse).map((x) => x.dir === expectDir && x.pct === pct && x.n === per && x.unit === units);
    if (matches.filter(Boolean).length !== 1 || !matches[q.answer]) fail('expected the key to be the unique match');
    if (!unit) fail('missing unit');
  },
};

const expSolve = {
  id: 'adv-fn-exponential-solve',
  skill: SK.fn,
  difficulty: 'medium',
  format: 'spr',
  lesson: {
    title: 'Find an unknown in the exponent of an exponential model',
    idea: 'Substitute the given input and output into the function, divide away the starting amount, and rewrite what is left as a power of the base. When two powers of the same base are equal, their exponents are equal, which gives a simple equation for the unknown. In Desmos, graph the function with $x$ in place of the unknown and click where it meets the output value.',
    trap: 'Forgetting to divide the output by the starting amount first, so the number does not match a power of the base, or setting the exponent equal to the wrong quantity.',
  },
  make(r) {
    const base = pick(r, [2, 2, 3]);
    const k = ri(r, 2, 5);
    const dd = ri(r, 2, 12);
    const A = pick(r, [5, 10, 20, 50, 100]);
    const t0 = k * dd;
    const V = A * base ** k;
    return {
      prompt: `The function $f(t) = ${A}(${base})^{\\frac{t}{d}}$ models the number of cells in a sample $t$ hours after it was first counted, where $d$ is a positive constant. The sample contains ${V} cells ${t0} hours after it was first counted. What is the value of $d$?`,
      explanation: `Substitute $t = ${t0}$ and $f(t) = ${V}$: $${V} = ${A}(${base})^{\\frac{${t0}}{d}}$. Divide both sides by ${A}: $${V / A} = ${base}^{\\frac{${t0}}{d}}$. Rewrite ${V / A} as a power of ${base}: $${V / A} = ${base}^{${k}}$. When two powers with the same base are equal, the exponents are equal, so $\\frac{${t0}}{d} = ${k}$ and $d = \\frac{${t0}}{${k}} = ${dd}$. In context, the quantity is multiplied by ${base} every ${dd} hours. To check in Desmos, graph $y = ${A}(${base})^{x/${dd}}$ and confirm that $y = ${V}$ when $x = ${t0}$.`,
      ...spr(dd),
      steps: {
        hand: [
          `Substitute $t = ${t0}$ and $f(t) = ${V}$: $${V} = ${A}(${base})^{\\frac{${t0}}{d}}$.`,
          `Divide both sides by ${A}: $${V / A} = ${base}^{\\frac{${t0}}{d}}$.`,
          `Write ${V / A} as a power of ${base}: $${V / A} = ${base}^{${k}}$.`,
          `The bases are equal, so the exponents are equal: $\\frac{${t0}}{d} = ${k}$.`,
          `Solve for $d$: $d = \\frac{${t0}}{${k}} = ${dd}$.`,
        ],
        desmos: [
          `Use $x$ in place of $d$: type $y = ${A}(${base})^{${t0}/x}$ on line 1.`,
          `Type $y = ${V}$ on line 2.${zoomHint([[dd, V]], 'The point where they cross')}`,
          `Click the grey point where the two graphs cross. Desmos shows $(${dd}, ${V})$, so $d = ${dd}$.`,
        ],
      },
      _params: { base, A, t0, V },
    };
  },
  check(q) {
    const { base, A, t0, V } = q._params;
    if (Math.abs(A * base ** (t0 / q.answerValue) - V) > 1e-6) fail('f(t0) != V');
  },
};

const MODEL_SCENARIOS = [
  { dir: 'growth', intro: (A) => `A culture starts with ${A} bacteria.`, subj: 'The number of bacteria', after: 'the number of bacteria $t$ hours after the experiment begins', unit: 'hour', units: 'hours', amounts: [50, 80, 120, 200, 400, 1500], periods: [1, 2, 3, 4] },
  { dir: 'growth', intro: (A) => `An investment is worth ${A} dollars when it is first made.`, subj: 'The value of the investment', after: 'the value of the investment, in dollars, $t$ years after it is made', unit: 'year', units: 'years', amounts: [500, 800, 1200, 2000, 5000], periods: [1, 2, 3, 5] },
  { dir: 'growth', intro: (A) => `The population of a town is ${A} at the time of a census.`, subj: 'The population', after: 'the population of the town $t$ years after the census', unit: 'year', units: 'years', amounts: [800, 1200, 2500, 5000, 12000], periods: [1, 2, 4, 10] },
  { dir: 'decay', intro: (A) => `A delivery van is bought for ${A} dollars.`, subj: 'The value of the van', after: 'the value of the van, in dollars, $t$ years after it is bought', unit: 'year', units: 'years', amounts: [12000, 18000, 24000, 30000], periods: [1, 2, 3, 5] },
  { dir: 'decay', intro: (A) => `A patient takes a ${A}-milligram dose of a medication.`, subj: 'The amount of the medication in the bloodstream', after: 'the amount of the medication, in milligrams, in the bloodstream $t$ hours after the dose', unit: 'hour', units: 'hours', amounts: [50, 150, 200, 400, 800], periods: [1, 2, 3, 6] },
  { dir: 'decay', intro: (A) => `A tank holds ${A} liters of water.`, subj: 'The amount of water in the tank', after: 'the amount of water, in liters, in the tank $t$ days from now', unit: 'day', units: 'days', amounts: [500, 800, 1200, 2000], periods: [1, 2, 3, 7] },
];

const expModel = {
  id: 'adv-fn-exponential-model',
  skill: SK.fn,
  difficulty: 'medium',
  format: 'mc',
  lesson: {
    title: 'Write an exponential function from a percent change per period',
    idea: 'A quantity that changes by the same percent every period is modeled by $f(t) = A \\cdot b^{t/p}$. Here $A$ is the starting amount, $p$ is the length of one period, and the multiplier $b$ is $1 + r$ for a growth of $r$ (as a decimal) or $1 - r$ for a decay. Test your model at the start and one period later.',
    trap: 'Using the percent itself as the multiplier, adding a fixed amount each period instead of multiplying, or forgetting to divide $t$ by the period length when the change happens every few units.',
  },
  make(r) {
    const S = pick(r, MODEL_SCENARIOS);
    const growth = S.dir === 'growth';
    const pct = pick(r, growth ? [5, 8, 10, 12, 15, 20, 25, 30, 40, 50] : [5, 8, 10, 12, 15, 20, 25, 30, 40]);
    const per = pick(r, S.periods);
    const A = pick(r, S.amounts);
    const base = growth ? 1 + pct / 100 : 1 - pct / 100;
    const opp = growth ? 1 - pct / 100 : 1 + pct / 100;
    const word = growth ? 'increases' : 'decreases';
    const every = per === 1 ? S.unit : `${per} ${S.units}`;
    const expo = (v) => (per === 1 ? v : `\\frac{${v}}{${per}}`);
    const fn = (bs, ex) => `f(t) = ${A}(${texNum(bs)})^{${ex}}`;
    const keyText = fn(base, expo('t'));
    const o = (text, note) => ({ t: text, note });
    const wrongs = [
      per > 1 ? o(fn(base, 't'), `Used $t$ as the exponent, which applies the ${pct}% change every ${S.unit}. The change happens every ${every}, so the exponent must be $\\frac{t}{${per}}$.`) : null,
      per > 1 ? o(fn(base, `${per}t`), `Multiplied $t$ by ${per} instead of dividing by ${per}, which applies the change ${per} times as often as it happens.`) : null,
      o(fn(opp, expo('t')), `Used the multiplier ${texNum(opp)}, which ${growth ? 'shrinks' : 'grows'} the quantity. A ${pct}% ${growth ? 'increase' : 'decrease'} needs the multiplier ${texNum(base)}.`),
      o(fn(pct / 100, expo('t')), `Used the percent written as a decimal (${texNum(pct / 100)}) as the multiplier. The multiplier is $1 ${growth ? '+' : '-'} ${texNum(pct / 100)} = ${texNum(base)}$.`),
      per === 1 ? o(`f(t) = ${A}(1 ${growth ? '+' : '-'} ${texNum(pct / 100)}t)`, `Wrote a linear function, which adds the same amount each period. A percent change multiplies by the same factor each period.`) : null,
      o(`f(t) = ${A} ${growth ? '+' : '-'} ${pct}t`, `Treated ${pct}% as ${pct} units ${growth ? 'added' : 'removed'} each ${S.unit}, which is linear. A percent change multiplies the quantity.`),
    ];
    const built = mc(r, o(keyText, `Correct. Start at ${A} and multiply by ${texNum(base)} every ${every}: $${keyText}$.`), wrongs);
    const secondPoint = texNum(A * base * base);
    // The linear choice A +/- pct*t must not tie with the model two periods in.
    if (Math.abs(A + (growth ? 1 : -1) * pct * 2 * per - A * base * base) < 1e-6) reject();
    return {
      prompt: `${S.intro(A)} ${S.subj} ${word} by ${pct}% every ${every}. Which of the following functions $f$ models ${S.after}?`,
      explanation: `A quantity that changes by a fixed percent each period is exponential. The starting amount is ${A}. A ${pct}% ${growth ? 'increase' : 'decrease'} means each period the quantity is multiplied by $1 ${growth ? '+' : '-'} ${texNum(pct / 100)} = ${texNum(base)}$. ${per === 1 ? `The change happens every ${S.unit}, so the exponent is $t$.` : `The change happens every ${every}, so the exponent is $\\frac{t}{${per}}$, which counts how many periods have passed.`} Therefore $${keyText}$. To check in Desmos, type a choice as $f(t)$ and evaluate $f(${2 * per})$, two periods after the start: only the model gives ${A} multiplied by ${texNum(base)} twice, $${secondPoint}$.`,
      ...built,
      steps: {
        hand: [
          `The starting amount is ${A}, so $f(0) = ${A}$.`,
          `A ${pct}% ${growth ? 'increase' : 'decrease'} each period means multiplying by $1 ${growth ? '+' : '-'} ${texNum(pct / 100)} = ${texNum(base)}$.`,
          per === 1
            ? `The change happens every ${S.unit}, so the exponent is just $t$.`
            : `The change happens every ${every}, so the exponent is $\\frac{t}{${per}}$, which counts how many periods have passed.`,
          `Put it together: $${keyText}$.`,
        ],
        desmos: [
          `Two periods after the start, at $t = ${2 * per}$, the quantity is ${A} multiplied by ${texNum(base)} twice. Type $${A}(${texNum(base)})^{2}$ on line 1. Desmos shows $${secondPoint}$.`,
          `Type choice A exactly as written on line 2, $${bare(built.choices[0])}$, and type $f(${2 * per})$ on line 3.`,
          `Edit line 2 to each of the other choices in turn and watch line 3. The graphs can run close together, but these values differ.`,
          `Only $${keyText}$ makes line 3 show $${secondPoint}$, so it is the model.`,
        ],
      },
      _params: { dir: S.dir, A, pct, per },
    };
  },
  check(q, h) {
    const { dir, A, pct, per } = q._params;
    const base = dir === 'growth' ? 1 + pct / 100 : 1 - pct / 100;
    const model = (t) => A * base ** (t / per);
    const strip = (txt) => bare(txt).replace(/^f\(t\) = /, '');
    const atTwoPeriods = [];
    q.choices.forEach((txt, i) => {
      let same = true;
      for (const t of [0, per, 2 * per, 3 * per + 1]) if (!h.approx(h.evalTex(strip(txt), { t }), model(t), 1e-9)) same = false;
      if (same !== (i === q.answer)) fail(`choice ${i} models the situation=${same}`);
      atTwoPeriods.push(h.approx(h.evalTex(strip(txt), { t: 2 * per }), model(2 * per), 1e-9));
    });
    if (atTwoPeriods.filter(Boolean).length !== 1) fail('the two-period point does not single out the key');
  },
};

const transform = {
  id: 'adv-fn-transformation-vertex',
  skill: SK.fn,
  difficulty: 'medium',
  format: 'mc',
  lesson: {
    title: 'Find the vertex after a transformation',
    idea: 'Read the vertex $(h, k)$ from vertex form $a(x - h)^{2} + k$, remembering that $x - h$ means the $x$-coordinate is $h$ (so $x + 3$ means $h = -3$). A translation moves the vertex by exactly the same amount: right adds to $x$, left subtracts, up adds to $y$, and down subtracts.',
    trap: 'Copying the sign inside the parentheses as the $x$-coordinate, or moving the vertex the wrong way, such as subtracting for a shift to the right.',
  },
  make(r) {
    const a = pick(r, [1, 2, 3, -1, -2]);
    const p = nz(r, -6, 6);
    const q = nz(r, -6, 6);
    const hs = ri(r, 1, 6);
    const ks = ri(r, 1, 6);
    const right = chance(r);
    const up = chance(r);
    const dx = right ? hs : -hs;
    const dy = up ? ks : -ks;
    const nx = p + dx;
    const ny = q + dy;
    const lead = a === 1 ? '' : a === -1 ? '-' : String(a);
    const pt = (x, y) => `(${x}, ${y})`;
    const fText = `${lead}(${lin(1, -p)})^{2}${sgnStr(q)}`;
    return {
      prompt: `The function $f$ is defined by $f(x) = ${fText}$. The graph of the function $g$ is obtained by translating the graph of $f$ ${hs} unit${hs > 1 ? 's' : ''} to the ${right ? 'right' : 'left'} and ${ks} unit${ks > 1 ? 's' : ''} ${up ? 'up' : 'down'}. What are the coordinates of the vertex of the graph of $g$?`,
      explanation: `Because $f$ is written in vertex form, $f(x) = a(x - h)^2 + k$, its vertex is $(h, k) = (${p}, ${q})$ (notice that $${lin(1, -p)}$ means $h = ${p}$, so the sign inside the parentheses is the opposite of the coordinate). A translation moves the vertex by exactly the same amount as every other point: moving ${hs} unit${hs > 1 ? 's' : ''} ${right ? 'right adds' : 'left subtracts'} ${hs} ${right ? 'to' : 'from'} the $x$-coordinate, and moving ${ks} unit${ks > 1 ? 's' : ''} ${up ? 'up adds' : 'down subtracts'} ${ks} ${up ? 'to' : 'from'} the $y$-coordinate. The new vertex is $(${p} ${dx < 0 ? '-' : '+'} ${hs}, ${q} ${dy < 0 ? '-' : '+'} ${ks}) = ${pt(nx, ny)}$. Equivalently, $g(x) = f(x ${right ? '-' : '+'} ${hs}) ${up ? '+' : '-'} ${ks}$. In Desmos, graph $f$ and then $y = f(x ${right ? '-' : '+'} ${hs}) ${up ? '+' : '-'} ${ks}$ and click each vertex.`,
      ...mc(r,
        { t: pt(nx, ny), note: `Correct. Starting from the vertex $(${p}, ${q})$, the translation gives $${pt(nx, ny)}$.` },
        [
          { t: pt(p - dx, ny), note: `Moved the vertex the wrong way horizontally: a shift to the ${right ? 'right' : 'left'} ${right ? 'adds to' : 'subtracts from'} the $x$-coordinate.` },
          { t: pt(nx, q - dy), note: `Moved the vertex the wrong way vertically: a shift ${up ? 'up' : 'down'} ${up ? 'adds to' : 'subtracts from'} the $y$-coordinate.` },
          { t: pt(p - dx, q - dy), note: `Reversed both directions of the translation.` },
          { t: pt(-p + dx, ny), note: `Read the vertex of $f$ as $(${-p}, ${q})$ by copying the sign inside the parentheses, then shifted horizontally.` },
          { t: pt(ny, nx), note: `Wrote the coordinates in the wrong order.` },
        ]),
      steps: {
        hand: [
          `Read the vertex of $f$ from vertex form $a(x - h)^{2} + k$. Here $${lin(1, -p)}$ means $h = ${p}$, and $k = ${q}$, so the vertex of $f$ is $(${p}, ${q})$.`,
          `Shift ${hs} unit${hs > 1 ? 's' : ''} ${right ? 'right' : 'left'}: ${right ? 'add' : 'subtract'} ${hs} ${right ? 'to' : 'from'} the $x$-coordinate: $${p} ${dx < 0 ? '-' : '+'} ${hs} = ${nx}$.`,
          `Shift ${ks} unit${ks > 1 ? 's' : ''} ${up ? 'up' : 'down'}: ${up ? 'add' : 'subtract'} ${ks} ${up ? 'to' : 'from'} the $y$-coordinate: $${q} ${dy < 0 ? '-' : '+'} ${ks} = ${ny}$.`,
          `The vertex of $g$ is $${pt(nx, ny)}$.`,
        ],
        desmos: [
          `Type $f(x) = ${fText}$ on line 1.${zoomHint([[p, q], [nx, ny]], 'The vertices of $f$ and $g$')} Click the vertex of $f$: Desmos shows $(${p}, ${q})$.`,
          `Type $g(x) = f(x ${right ? '-' : '+'} ${hs}) ${up ? '+' : '-'} ${ks}$ on line 2. Shifting ${right ? 'right' : 'left'} means ${right ? 'subtracting' : 'adding'} ${hs} inside the parentheses, and shifting ${up ? 'up' : 'down'} means ${up ? 'adding' : 'subtracting'} ${ks} outside.`,
          `Click the vertex of the graph of $g$. Desmos shows $${pt(nx, ny)}$.`,
        ],
        figure: {
          type: 'graph',
          alt: `The graph of f (dashed) has its vertex at (${p}, ${q}). Moving it ${hs} ${right ? 'right' : 'left'} and ${ks} ${up ? 'up' : 'down'} gives the graph of g, with vertex (${nx}, ${ny}).`,
          ...squareWindow([[p, q], [nx, ny]], { pad: 3 }),
          curves: [
            { fn: `${a}*(x-(${p}))^2+(${q})`, dashed: true, tone: 2, label: 'f' },
            { fn: `${a}*(x-(${nx}))^2+(${ny})`, label: 'g' },
          ],
          segments: [{ from: [p, q], to: [nx, q], dashed: true }, { from: [nx, q], to: [nx, ny], dashed: true }],
          points: [{ at: [p, q], label: ptLabel(p, q), open: true }, { at: [nx, ny], label: ptLabel(nx, ny) }],
        },
      },
      _params: { a, p, q, dx, dy },
    };
  },
  check(q, h) {
    const { a, p, q: k, dx, dy } = q._params;
    const g = (x) => a * (x - dx - p) ** 2 + k + dy;
    let bestX = 0;
    let bestY = g(0);
    for (let x = -40; x <= 40; x += 1) {
      const y = g(x);
      if (a > 0 ? y < bestY : y > bestY) { bestX = x; bestY = y; }
    }
    const nums = (txt) => (txt.match(/-?\d+/g) || []).map(Number);
    q.choices.forEach((txt, i) => {
      const [x, y] = nums(txt);
      const isVertex = x === bestX && y === bestY;
      if (isVertex !== (i === q.answer)) fail(`choice ${i} vertex=${isVertex}`);
    });
  },
};

/* --------------------------------------------- reading a parabola's graph */

/** "f(x) = s(x - p)(x - q)" or "f(x) = s(x - h)^2 + k" as TeX. */
const signLead = (s) => (s < 0 ? '-' : '');
const factoredTex = (s, p, q) => `f(x) = ${signLead(s)}${facs(p, q)}`;
const vertexTex = (s, h, k) => `f(x) = ${signLead(s)}${h === 0 ? 'x^{2}' : `(${lin(1, -h)})^{2}`}${k === 0 ? '' : k < 0 ? ` - ${-k}` : ` + ${k}`}`;

const graphParabola = {
  id: 'adv-fn-graph-to-function',
  skill: SK.fn,
  difficulty: 'medium',
  format: 'mc',
  lesson: {
    title: 'Match the graph of a parabola to its function',
    idea: 'Read the key points off the graph. Where it crosses the $x$-axis gives the zeros: a zero at $x = p$ means $(x - p)$ is a factor. The lowest or highest point is the vertex $(h, k)$, which fits $f(x) = a(x - h)^{2} + k$. Then check the direction: opening up means $a$ is positive, opening down means $a$ is negative.',
    trap: 'Copying the numbers into the parentheses with the same sign (a zero at $x = 3$ gives $(x - 3)$, not $(x + 3)$), or forgetting that a parabola that opens down needs a negative sign in front.',
  },
  make(r) {
    const s = chance(r) ? 1 : -1;
    const mode = chance(r) ? 'factored' : 'vertex';
    let p = 0;
    let q = 0;
    let h;
    let k;
    if (mode === 'factored') {
      p = ri(r, -5, 4);
      q = p + ri(r, 2, 6);
      if (q > 5 || (p === 0 && q === 0)) reject();
      h = (p + q) / 2;
      k = -s * ((q - p) / 2) ** 2;
    } else {
      h = nz(r, -4, 4);
      k = nz(r, -5, 5);
    }
    const f = (x) => (mode === 'factored' ? s * (x - p) * (x - q) : s * (x - h) ** 2 + k);
    const form = (ss, a1, a2) => (mode === 'factored' ? factoredTex(ss, a1, a2) : vertexTex(ss, a1, a2));
    const [A1, A2] = mode === 'factored' ? [p, q] : [h, k];
    // Wrong choices that are really different functions (text alone can repeat a function).
    const sig = (ss, a1, a2) => (mode === 'factored' ? `${ss}|${[a1, a2].sort((u, v) => u - v)}` : `${ss}|${a1}|${a2}`);
    const seen = new Set([sig(s, A1, A2)]);
    const wrong = (ss, a1, a2, note) => {
      const key = sig(ss, a1, a2);
      if (seen.has(key)) return null;
      seen.add(key);
      return { t: form(ss, a1, a2), note };
    };
    const opens = s > 0 ? 'up' : 'down';
    const wrongs = mode === 'factored'
      ? [
        wrong(s, -p, -q, `Put the zeros into the parentheses with the same sign. A zero at $x = ${p}$ comes from the factor $(${lin(1, -p)})$.`),
        wrong(-s, p, q, `Right zeros, but this parabola opens ${s > 0 ? 'down' : 'up'}; the graph opens ${opens}.`),
        wrong(s, -p, q, `Flipped the sign of only one zero: $x = ${p}$ needs the factor $(${lin(1, -p)})$.`),
        wrong(s, p, -q, `Flipped the sign of only one zero: $x = ${q}$ needs the factor $(${lin(1, -q)})$.`),
        wrong(-s, -p, -q, 'Both the zeros and the direction are wrong.'),
      ]
      : [
        wrong(s, -h, k, `Used the wrong sign inside the parentheses. A vertex at $x = ${h}$ comes from $(${lin(1, -h)})^{2}$.`),
        wrong(-s, h, k, `Right vertex, but this parabola opens ${s > 0 ? 'down' : 'up'}; the graph opens ${opens}.`),
        wrong(s, h, -k, `The vertex is at height $${k}$, so the constant added at the end is $${k}$, not $${-k}$.`),
        wrong(s, -h, -k, 'Both coordinates of the vertex have the wrong sign.'),
        wrong(s, k, h, `Swapped the coordinates of the vertex $(${h}, ${k})$.`),
      ];
    const keyTex = form(s, A1, A2);

    // Window: x from -7 to 7; y covers the vertex with room for the arms.
    const yMin = s > 0 ? Math.min(-2, Math.floor(k) - 2) : Math.min(-4, Math.floor(k) - 8);
    const yMax = s > 0 ? Math.max(4, Math.ceil(k) + 8) : Math.max(2, Math.ceil(k) + 2);
    if (yMax - yMin > 16) reject();
    const fnStr = mode === 'factored'
      ? `${s}*(x-(${p}))*(x-(${q}))`
      : `${s}*(x-(${h}))^2+(${k})`;
    const marks = mode === 'factored' ? [[p, 0], [q, 0]] : [[h, k]];
    const figure = {
      type: 'graph',
      alt: mode === 'factored'
        ? `The graph of y = f(x), a parabola that opens ${opens} and crosses the x-axis at (${p}, 0) and (${q}, 0).`
        : `The graph of y = f(x), a parabola that opens ${opens} with its vertex at (${h}, ${k}).`,
      x: { min: -7, max: 7, step: 1 },
      y: { min: yMin, max: yMax, step: 1 },
      curves: [{ fn: fnStr, label: 'y = f(x)' }],
      points: marks.map((at) => ({ at })),
    };
    const what = mode === 'factored'
      ? `The graph crosses the $x$-axis at $x = ${p}$ and $x = ${q}$, so $(${lin(1, -p)})$ and $(${lin(1, -q)})$ are factors of $f(x)$.`
      : `The vertex of the graph is $(${h}, ${k})$, so $f(x) = a(${lin(1, -h)})^{2}${k < 0 ? ` - ${-k}` : ` + ${k}`}$ for some $a$.`;
    return {
      prompt: 'The graph of $y = f(x)$ is shown. Which of the following could define $f$?',
      explanation: `${what} The parabola opens ${opens}, so the leading coefficient is ${s > 0 ? 'positive' : 'negative'}. That gives $${keyTex}$. To check, ${mode === 'factored' ? `substitute $x = ${p}$ and $x = ${q}$: both make a factor zero` : `substitute $x = ${h}$: the squared part is zero and $f(${h}) = ${k}$`}. In Desmos, type each choice and see which graph matches.`,
      ...mc(r, { t: keyTex, note: `Correct. ${mode === 'factored' ? 'It has the right zeros' : 'It has the right vertex'} and opens ${opens}.` }, wrongs),
      steps: {
        hand: [
          mode === 'factored'
            ? `Read where the graph crosses the $x$-axis: at $x = ${p}$ and $x = ${q}$. These are the zeros of $f$.`
            : `Read the vertex, the ${s > 0 ? 'lowest' : 'highest'} point of the graph: $(${h}, ${k})$.`,
          mode === 'factored'
            ? `A zero at $x = c$ comes from a factor $(x - c)$, so the factors are $(${lin(1, -p)})$ and $(${lin(1, -q)})$.`
            : `A parabola with vertex $(h, k)$ can be written $f(x) = a(x - h)^{2} + k$. Here that is $a(${lin(1, -h)})^{2}${k < 0 ? ` - ${-k}` : ` + ${k}`}$.`,
          `The graph opens ${opens}, so $a$ is ${s > 0 ? 'positive' : 'negative'}${s > 0 ? '' : ', which puts a minus sign in front'}.`,
          `So $f$ could be defined by $${keyTex}$.`,
        ],
        desmos: [
          'Type the four choices on lines 1 to 4. Desmos draws each one in its own color.',
          mode === 'factored'
            ? `Click where each graph crosses the $x$-axis. Keep the ones that cross at $(${p}, 0)$ and $(${q}, 0)$.`
            : `Click the vertex of each graph. Keep the ones with vertex $(${h}, ${k})$.`,
          `Of those, the one that opens ${opens} matches the picture: $${keyTex}$.`,
        ],
      },
      figure,
      _params: { mode, s, p, q, h, k },
    };
  },
  check(q, h) {
    const { mode, s, p, q: q2, h: hv, k } = q._params;
    const f = (x) => (mode === 'factored' ? s * (x - p) * (x - q2) : s * (x - hv) ** 2 + k);
    for (const pt of q.figure.points) if (!h.approx(f(pt.at[0]), pt.at[1])) fail('a marked point is not on the graph');
    const xs = [-3, -1, 0, 1, 2, 4];
    q.choices.forEach((txt, i) => {
      const same = xs.every((x) => h.approx(h.yOfX(txt, x), f(x)));
      if (same !== (i === q.answer)) fail(`choice ${i} matches the graphed function = ${same}`);
    });
  },
};

export const ADVANCED = [
  expand, factorEasy, factorHard, exponents, structure, rearrange, remainder,
  sumSolutions, discriminant, lineParabola, radical, absSolutions,
  zeros, vertex, expInterpret, expSolve, expModel, transform, graphParabola,
];
