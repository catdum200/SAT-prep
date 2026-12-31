/**
 * Problem-Solving and Data Analysis templates. See algebra.js for the
 * template contract.
 */

import {
  reject, ri, pick, nz, chance, shuffle, gcd, Q, qv, texNum, texFrac, lin, mc, spr, zoomHint, solverSteps,
} from './core.js';
import { niceStep } from './pics.js';

const SK = {
  ratio: 'Ratios, rates, proportional relationships, and units',
  pct: 'Percentages',
  stats: 'One-variable data: distributions and measures of center and spread',
  scatter: 'Two-variable data: models and scatterplots',
  prob: 'Probability and conditional probability',
  moe: 'Inference from sample statistics and margin of error',
  claims: 'Evaluating statistical claims: observational studies and experiments',
};

const fail = (msg) => { throw new Error(msg); };
const sum = (a) => a.reduce((x, y) => x + y, 0);

/* ------------------------------------------------------------ worked steps
 * One helper per template. Each turns the numbers of a single draw into
 * `{ hand: [...], desmos: [...] }`: what a student writes by hand, and what to
 * type into Desmos. They never touch the random stream, so a question stays
 * the same for a given seed. In Desmos the "/" key captures only the term in
 * front of it, so the division always comes last in what the student types.
 */

const T = texNum;
const sg = (n) => (n < 0 ? ` - ${T(-n)}` : ` + ${T(n)}`);
const fracTex = (n, d) => { const q = Q(n, d); return q.d === 1 ? String(q.n) : `\\frac{${q.n}}{${q.d}}`; };

const UNIT_CHAINS = {
  1: { rate: '\\frac{\\text{miles}}{\\text{hour}}', f1: '\\frac{5280\\text{ feet}}{1\\text{ mile}}', f2: '\\frac{1\\text{ hour}}{3600\\text{ seconds}}', why: 'miles must become feet and hours must become seconds', out: 'feet per second', m: 5280, d: 3600 },
  2: { rate: '\\frac{\\text{km}}{\\text{hour}}', f1: '\\frac{1000\\text{ m}}{1\\text{ km}}', f2: '\\frac{1\\text{ hour}}{3600\\text{ seconds}}', why: 'kilometers must become meters and hours must become seconds', out: 'meters per second', m: 1000, d: 3600 },
  3: { rate: '\\frac{\\text{mL}}{\\text{minute}}', f1: '\\frac{1440\\text{ minutes}}{1\\text{ day}}', f2: '\\frac{1\\text{ L}}{1000\\text{ mL}}', why: 'minutes must become days and milliliters must become liters', out: 'liters per day', m: 1440, d: 1000 },
};

function stepsUnits(kind, value, mul, div) {
  const ans = T((value * mul.reduce((x, y) => x * y, 1)) / div.reduce((x, y) => x * y, 1));
  if (kind === 4) {
    const hrs = mul[1];
    const bottles = value * hrs * 60;
    return {
      hand: [
        `The machine runs for ${hrs} hours and 1 hour is 60 minutes, so it runs for $${hrs} \\cdot 60 = ${hrs * 60}$ minutes.`,
        `At ${value} bottles per minute it fills $${value} \\cdot ${hrs * 60} = ${bottles}$ bottles in that time.`,
        `Each box holds 12 bottles, so divide the bottles by 12 to count the boxes: $\\frac{${bottles}}{12} = ${ans}$.`,
        `${bottles} is a multiple of 12, so every box is full and the machine fills $${ans}$ boxes.`,
      ],
      desmos: [
        `Type $${value}*${hrs * 60}/12$ on a new line: bottles per minute times minutes, divided by 12 bottles per box.`,
        `Desmos shows $${ans}$ on the right, which is the number of complete boxes.`,
      ],
    };
  }
  const c = UNIT_CHAINS[kind];
  return {
    hand: [
      `Write the rate with its units: $${value}\\cdot${c.rate}$. You want ${c.out}, so ${c.why}.`,
      `Multiply by conversion factors, each written so the unit you want to remove appears once on top and once on the bottom: $${c.f1}$ and $${c.f2}$.`,
      `Multiply the numbers on top and bottom: $${value}\\cdot\\frac{${c.m}}{${c.d}} = \\frac{${value * c.m}}{${c.d}}$.`,
      `Divide: $\\frac{${value * c.m}}{${c.d}} = ${ans}$, so the answer is $${ans}$ ${c.out}.`,
    ],
    desmos: [
      `Type $${value}*${c.m}/${c.d}$ on a new line. This is the rate times each conversion factor, with the division last.`,
      `Desmos shows $${ans}$ on the right, which is the answer in ${c.out}.`,
    ],
  };
}

function stepsProportion(a, b, c, key, S) {
  return {
    hand: [
      `Write the rate as a ratio of ${S.unit} to ${S.per}: $\\frac{${a}}{${b}}$.`,
      `Set up a proportion with the same quantity on top on both sides, where $x$ is the unknown number of ${S.unit}: $\\frac{${a}}{${b}} = \\frac{x}{${c}}$.`,
      `Cross-multiply: $${b}x = ${a} \\cdot ${c} = ${a * c}$.`,
      `Divide both sides by ${b}: $x = \\frac{${a * c}}{${b}} = ${T(key)}$, so the answer is $${T(key)}$ ${S.unit}.`,
    ],
    desmos: [
      `Write two equal fractions, ${S.unit} on top and ${S.per} on the bottom of both. The unknown number of ${S.unit} is $x_1$.`,
      ...solverSteps(`\\frac{x}{${c}}`, `\\frac{${a}}{${b}}`, key),
      `So the answer is $${T(key)}$ ${S.unit}.`,
    ],
  };
}

function stepsOriginal(mode, d, P, O) {
  const disc = mode === 'discount';
  const mult = T(disc ? 1 - d / 100 : 1 + d / 100);
  const paid = disc ? 100 - d : 100 + d;
  const amt = T((O * d) / 100);
  return {
    hand: [
      disc
        ? `A ${d}% discount means the customer pays ${paid}% of the original price. Let $x$ be the original price.`
        : `A ${d}% sales tax means the customer pays ${paid}% of the price before tax. Let $x$ be the price before tax.`,
      `Write ${paid}% as the decimal ${mult} and set up the equation: $${mult}x = ${P}$.`,
      `Divide both sides by ${mult}: $x = \\frac{${P}}{${mult}} = ${O}$.`,
      `Check: ${d}% of ${O} is ${amt}, and ${O} ${disc ? '-' : '+'} ${amt} = ${P}. So the ${disc ? 'original price' : 'price before tax'} is $${O}$ dollars.`,
    ],
    desmos: [
      disc
        ? `After ${d}% off, the customer pays ${paid}% of the original price, which is ${mult} times it. The original price is $x_1$.`
        : `With ${d}% tax, the customer pays ${paid}% of the price before tax, which is ${mult} times it. The price before tax is $x_1$.`,
      ...solverSteps(`${mult}x`, P, O),
      `So the ${disc ? 'original price' : 'price before tax'} was $${O}$ dollars.`,
    ],
  };
}

function stepsChain(p, q) {
  const m1 = T(1 + p / 100);
  const m2 = T(1 - q / 100);
  const first = 100 + p;
  const fin = ((100 + p) * (100 - q)) / 100;
  const net = fin - 100;
  const dir = net > 0 ? 'higher' : 'lower';
  return {
    hand: [
      'Percent changes multiply, so pick an easy starting price of 100 dollars. Any starting price gives the same percent change.',
      `A ${p}% increase multiplies the price by ${m1}: $100 \\cdot ${m1} = ${first}$ dollars.`,
      `A ${q}% decrease multiplies the new price by ${m2}: $${first} \\cdot ${m2} = ${fin}$ dollars.`,
      `Compare the final price with the starting 100: $${fin} - 100 = ${net}$. Do not subtract the percents, because the ${q}% was taken from the larger price.`,
      `So the final price is ${Math.abs(net)}% ${dir} than the original price.`,
    ],
    desmos: [
      `Type $${m1}*${m2}$ on a new line. Desmos shows $${T(fin / 100)}$, the overall multiplier for both changes.`,
      `Compare it with 1: ${T(fin / 100)} is ${net > 0 ? 'above' : 'below'} 1 by ${T(Math.abs(net) / 100)}, so the final price is ${Math.abs(net)}% ${dir} than the original price.`,
    ],
  };
}

function stepsReverseChain(p, q, F, O) {
  const m1 = T(1 + p / 100);
  const m2 = T(1 - q / 100);
  const m = T(((100 + p) * (100 - q)) / 10000);
  return {
    hand: [
      `Let $x$ be the price before the increase. A ${p}% increase multiplies the price by ${m1}, and a ${q}% reduction multiplies it by ${m2}.`,
      `So the final price is $x \\cdot ${m1} \\cdot ${m2} = ${m}x$.`,
      `The final price is ${F} dollars, so $${m}x = ${F}$.`,
      `Divide both sides by ${m}: $x = \\frac{${F}}{${m}} = ${O}$. The tablet cost $${O}$ dollars before the increase.`,
    ],
    desmos: [
      `Up ${p}% is times ${m1}, and down ${q}% is times ${m2}. The price before both changes is $x_1$.`,
      ...solverSteps(`${m1} \\cdot ${m2}x`, F, O),
      `So the price before the increase was $${O}$ dollars.`,
    ],
  };
}

function stepsMeanAdd(n, mu, M, x) {
  return {
    hand: [
      `A mean is the total divided by the number of values, so total = mean times count. The first ${n} scores total $${n} \\cdot ${mu} = ${n * mu}$.`,
      `All ${n + 1} scores, including the new one, total $${n + 1} \\cdot ${M} = ${(n + 1) * M}$.`,
      `The new total minus the old total is the absent student's score: $${(n + 1) * M} - ${n * mu} = ${x}$.`,
      `So the absent student scored $${x}$.`,
    ],
    desmos: [
      `The ${n} old scores total $${n} \\cdot ${mu}$. Add the new score, $x_1$, divide by ${n + 1}, and the mean has to be ${M}.`,
      ...solverSteps(`\\frac{${n} \\cdot ${mu} + x}{${n + 1}}`, M, x),
      `So the absent student scored $${x}$.`,
    ],
  };
}

const meanTxt = (arr) => {
  const s = sum(arr);
  return s % arr.length === 0 ? String(s / arr.length) : `about ${T(Math.round((s / arr.length) * 100) / 100)}`;
};
const medTxt = (arr) => T(statsOf(arr).med2 / 2);
const rangeTex = (arr) => `${Math.max(...arr)} - ${Math.min(...arr)} = ${Math.max(...arr) - Math.min(...arr)}`;

function stepsChange(before, after, keyText, dirs) {
  return {
    hand: [
      `Sort the original list: ${before.join(', ')}. Its mean is ${meanTxt(before)}, its median (the middle value) is ${medTxt(before)}, and its range (greatest minus least) is $${rangeTex(before)}$.`,
      `Make the change described in the problem and sort again: ${after.join(', ')}.`,
      `The new list has mean ${meanTxt(after)}, median ${medTxt(after)}, and range $${rangeTex(after)}$.`,
      `Compare each statistic: the mean ${VERB[dirs.mean]}, the median ${VERB[dirs.median]}, and the range ${VERB[dirs.range]}.`,
      `The true statement is: ${keyText}`,
    ],
    desmos: [
      `Type $L = [${before.join(', ')}]$ on a new line, then $\\text{mean}(L)$, $\\text{median}(L)$, and $\\text{max}(L) - \\text{min}(L)$ on three more lines. Desmos shows the mean, median, and range of the original list.`,
      `Type $M = [${after.join(', ')}]$ for the changed list, then the same three expressions with $M$ in place of $L$.`,
      `Compare: the mean goes from ${meanTxt(before)} to ${meanTxt(after)}, the median from ${medTxt(before)} to ${medTxt(after)}, and the range from ${statsOf(before).range} to ${statsOf(after).range}. Pick the statement that matches all three changes.`,
    ],
  };
}

function stepsPredict(a, b, x0, pred) {
  return {
    hand: [
      `The line of best fit is $y = ${lin(a, b)}$. To predict $y$ for a given $x$, substitute the $x$-value into the equation.`,
      `Substitute $x = ${x0}$: $y = ${T(a)}(${x0})${sg(b)}$.`,
      `Multiply first, then ${b < 0 ? 'subtract' : 'add'}: $${T(a * x0)}${sg(b)} = ${T(pred)}$.`,
      `So the predicted value of $y$ is $${T(pred)}$.`,
    ],
    desmos: [
      `Type $f(x) = ${lin(a, b)}$ on a new line to define the line of best fit.`,
      `Type $f(${x0})$ on the next line. Desmos shows $${T(pred)}$, the predicted value of $y$ when $x = ${x0}$.`,
    ],
  };
}

function stepsResidual(a, b, x0, obs) {
  const pred = a * x0 + b;
  const res = obs - pred;
  return {
    hand: [
      'A residual is the actual $y$-value minus the predicted $y$-value (the value the line gives).',
      `Find the predicted value at $x = ${x0}$: $y = ${a}(${x0})${sg(b)} = ${pred}$.`,
      `Subtract the predicted value from the actual value ${obs}: $${obs} - ${pred} = ${res}$.`,
      `So the residual is $${res}$, which means the point is ${res > 0 ? 'above' : 'below'} the line.`,
    ],
    desmos: [
      `Type $f(x) = ${lin(a, b)}$ on a new line to define the line of best fit.`,
      `Type $${obs} - f(${x0})$ on the next line: actual minus predicted. Desmos shows $${res}$, the residual.`,
    ],
  };
}

function stepsComplement(S, c1, c2, c3, n1, n2, n3) {
  const N = n1 + n2 + n3;
  const dec = T(Math.round(((n2 + n3) / N) * 10000) / 10000);
  return {
    hand: [
      `A probability is (favorable outcomes) divided by (all outcomes). First find the total: $${n1} + ${n2} + ${n3} = ${N}$ ${S.pl}.`,
      `The favorable ${S.pl} are those that are not ${c1}, which means the ${c2} and ${c3} ones: $${n2} + ${n3} = ${n2 + n3}$.`,
      `Put favorable over total: $\\frac{${n2 + n3}}{${N}}$.`,
      `Check with the complement rule: $1 - \\frac{${n1}}{${N}} = \\frac{${n2 + n3}}{${N}}$. So the probability is $\\frac{${n2 + n3}}{${N}}$.`,
    ],
    desmos: [
      `Type $(${n2}+${n3})/${N}$ on a new line. Desmos shows the decimal, about ${dec}.`,
      `Type each answer choice the same way, as a numerator over a denominator, and pick the choice whose decimal matches ${dec}.`,
    ],
  };
}

function stepsTwoWay(S, R, Cc, n, den, whatDen, isSpr) {
  const q = Q(n, den);
  const reduced = gcd(n, den) > 1;
  const dec = T(Math.round((n / den) * 10000) / 10000);
  const hand = [
    `A conditional probability only looks at the group named after "who" or "given". Here that group is ${whatDen}, so the denominator is its total in the table: ${den}.`,
    `The numerator is how many in that group also fit the other condition. Where the "${R.label}" row meets the "${Cc.label}" column, the table shows ${n}.`,
  ];
  if (isSpr) {
    hand.push(`Write numerator over denominator: $\\frac{${n}}{${den}}${reduced ? ` = \\frac{${q.n}}{${q.d}}` : ''}$.`);
    const sp = spr(n, den);
    hand.push(`So the probability is $\\frac{${q.n}}{${q.d}}$. In the grid-in box, enter ${sp.acceptedAnswers[0]}.`);
    return {
      hand,
      desmos: [
        `Type $${n}/${den}$ on a new line. Desmos shows the decimal, about ${dec}.`,
        `Enter ${sp.acceptedAnswers[0]} in the grid-in box. Use the Desmos decimal only as a check on your fraction.`,
      ],
    };
  }
  hand.push(`Write numerator over denominator: $\\frac{${n}}{${den}}$.`);
  hand.push(`So the probability is $\\frac{${n}}{${den}}$.`);
  return {
    hand,
    desmos: [
      `Type $${n}/${den}$ on a new line. Desmos shows the decimal, about ${dec}.`,
      'Type each answer choice the same way and pick the choice whose decimal matches.',
    ],
  };
}

function stepsMoeInterpret(S, p, mo, N) {
  const lo = p - mo;
  const hi = p + mo;
  return {
    hand: [
      `A margin of error says how far the sample percentage may be from the true percentage for the whole population, here all ${S.pop}. The sample percentage is ${p}% and the margin of error is ${mo} percentage points.`,
      `Subtract and add the margin of error: $${p} - ${mo} = ${lo}$ and $${p} + ${mo} = ${hi}$.`,
      `The conclusion must be about the population, not the sample (the sample percentage of ${p}% is known exactly), and must say "plausible", because a sample cannot prove an exact value.`,
      `The best conclusion is: It is plausible that the percent of all ${S.pop} who ${S.fav} is between ${lo}% and ${hi}%.`,
    ],
    desmos: [],
  };
}

function stepsMoeSize(n1, n2, m1, k, w) {
  return {
    hand: [
      'For a random sample, the margin of error is proportional to $\\frac{1}{\\sqrt{n}}$, where $n$ is the sample size.',
      `The sample size went from ${n1} to ${n2}, which is $\\frac{${n2}}{${n1}} = ${k * k}$ times as large.`,
      `The margin of error shrinks by the square root of that factor: $\\sqrt{${k * k}} = ${k}$.`,
      `Divide the old margin of error by ${k}: $\\frac{${T(m1)}}{${k}} = ${T(w)}$. So the margin of error for the second survey is ${T(w)}%.`,
    ],
    desmos: [
      `Type $\\sqrt{${n2}/${n1}}$ on a new line. Desmos shows $${k}$, the factor by which the margin of error shrinks.`,
      `Type $${T(m1)}/${k}$ on the next line. Desmos shows $${T(w)}$, the new margin of error in percent.`,
    ],
  };
}

function stepsClaims(R, A, S, keyText) {
  return {
    hand: [
      `Ask how the participants were chosen. ${R ? `They were randomly selected from all the ${S.pop}, so the results can be generalized to that population.` : `They came from only one site and were not a random sample of all the ${S.pop}, so the results cannot be generalized to all of them.`}`,
      `Ask how the participants were put into groups. ${A ? 'Each one was randomly assigned to a group, so a difference in the outcome can be attributed to the treatment: a cause-and-effect conclusion is supported.' : 'The groups were not formed by random assignment, so other differences between the groups could explain the result and causation is not established.'}`,
      `Match the two answers to a choice: random selection ${R ? 'allows' : 'does not allow'} generalizing, and random assignment ${A ? 'allows' : 'does not allow'} a cause-and-effect conclusion.`,
      `The best-supported conclusion is: ${keyText}`,
    ],
    desmos: [],
  };
}

/* ------------------------------------------------------------------ ratios */

const unitsConvert = {
  id: 'psda-units-convert',
  lesson: {
    title: 'Convert units with a chain of conversion factors',
    idea: 'Look for a rate given in one set of units while the question asks for another, such as miles per hour versus feet per second. Write the rate as a fraction, then multiply by conversion factors, each one written so the unit you want to get rid of appears once on top and once on the bottom. Multiply the numbers on top, multiply the numbers on the bottom, and divide.',
    trap: 'Flipping a conversion factor, or converting only one of the two units (miles to feet but leaving hours alone), gives an answer that is off by a factor such as 3600. Check that the only units left are the ones the question asks for.',
  },
  skill: SK.ratio,
  difficulty: 'medium',
  format: 'spr',
  make(r) {
    const kind = ri(r, 1, 4);
    let value; let mul; let div; let prompt; let expl;
    if (kind === 1) {
      value = pick(r, [15, 30, 45, 60, 75, 90]);
      mul = [5280]; div = [3600];
      prompt = `A car travels at a constant speed of ${value} miles per hour. There are 5,280 feet in 1 mile and 3,600 seconds in 1 hour. At this speed, how many feet does the car travel in 1 second?`.replace('5,280', '5280').replace('3,600', '3600');
      expl = `Use dimensional analysis so the units cancel: $${value}\ \\frac{\\text{miles}}{\\text{hour}} \\cdot \\frac{5280\ \\text{feet}}{1\ \\text{mile}} \\cdot \\frac{1\ \\text{hour}}{3600\ \\text{seconds}}$. The numerator becomes $${value} \\cdot 5280 = ${value * 5280}$ feet and the denominator is 3600 seconds, so the speed is $\\frac{${value * 5280}}{3600}$ feet per second, which equals $${texNum(value * 5280 / 3600)}$. The shortcut is that 1 mile per hour is $\\frac{22}{15}$ feet per second.`;
    } else if (kind === 2) {
      value = pick(r, [18, 36, 54, 72, 90, 108]);
      mul = [1000]; div = [3600];
      prompt = `A cyclist rides at a constant speed of ${value} kilometers per hour. There are 1000 meters in 1 kilometer and 3600 seconds in 1 hour. At this speed, how many meters does the cyclist travel in 1 second?`;
      expl = `Convert kilometers to meters and hours to seconds in one chain: $${value}\ \\frac{\\text{km}}{\\text{hour}} \\cdot \\frac{1000\ \\text{m}}{1\ \\text{km}} \\cdot \\frac{1\ \\text{hour}}{3600\ \\text{seconds}} = \\frac{${value * 1000}}{3600}$ meters per second, which is $${texNum(value * 1000 / 3600)}$. The units km and hour cancel, leaving meters per second.`;
    } else if (kind === 3) {
      value = pick(r, [25, 50, 125, 250, 500]);
      mul = [1440]; div = [1000];
      prompt = `A leaking faucet loses water at a constant rate of ${value} milliliters per minute. There are 1000 milliliters in 1 liter and 1440 minutes in 1 day. At this rate, how many liters of water does the faucet lose in 1 day?`;
      expl = `Multiply the rate by the number of minutes in a day, then convert milliliters to liters: $${value}\ \\frac{\\text{mL}}{\\text{minute}} \\cdot \\frac{1440\ \\text{minutes}}{1\ \\text{day}} \\cdot \\frac{1\ \\text{L}}{1000\ \\text{mL}} = \\frac{${value * 1440}}{1000}$ liters per day, which is $${texNum(value * 1440 / 1000)}$. A common slip is to convert in only one of the two directions, which gives an answer off by a factor of 1000.`;
    } else {
      value = ri(r, 4, 15);
      const hrs = ri(r, 2, 6);
      mul = [60, hrs]; div = [12];
      prompt = `A machine fills ${value} bottles per minute. The bottles are packed into boxes that hold 12 bottles each. If the machine runs at this rate for ${hrs} hours, how many boxes can be completely filled?`;
      expl = `Find the number of bottles first: ${hrs} hours is ${hrs * 60} minutes, so the machine fills $${value} \\cdot ${hrs * 60} = ${value * hrs * 60}$ bottles. Each box holds 12 bottles, so the number of boxes is $\\frac{${value * hrs * 60}}{12} = ${value * hrs * 5}$. In one chain: $${value}\ \\frac{\\text{bottles}}{\\text{minute}} \\cdot \\frac{60\ \\text{minutes}}{1\ \\text{hour}} \\cdot ${hrs}\ \\text{hours} \\cdot \\frac{1\ \\text{box}}{12\ \\text{bottles}}$.`;
    }
    const num = value * mul.reduce((x, y) => x * y, 1);
    const den = div.reduce((x, y) => x * y, 1);
    return {
      prompt,
      explanation: `${expl} The units in the setup tell you whether each conversion factor should be multiplied or divided: write each factor so that the unit you want to remove appears once on top and once on the bottom.`,
      ...spr(num, den),
      steps: stepsUnits(kind, value, mul, div),
      _params: { value, mul, div },
    };
  },
  check(q) {
    const { value, mul, div } = q._params;
    let v = value;
    for (const f of mul) v *= f;
    for (const f of div) v /= f;
    if (Math.abs(v - q.answerValue) > 1e-9) fail(`chain gives ${v}`);
  },
};

const RECIPES = [
  { lead: (a, b) => `A recipe uses ${a} cups of flour to make ${b} muffins.`, ask: (c) => `At this rate, how many cups of flour are needed to make ${c} muffins?`, unit: 'cups', per: 'muffins' },
  { lead: (a, b) => `A printer prints ${a} pages every ${b} seconds.`, ask: (c) => `At this rate, how many pages will the printer print in ${c} seconds?`, unit: 'pages', per: 'seconds' },
  { lead: (a, b) => `A hybrid car uses ${a} gallons of gasoline to travel ${b} miles.`, ask: (c) => `At this rate, how many gallons of gasoline would the car use to travel ${c} miles?`, unit: 'gallons', per: 'miles' },
];

const recipeProportion = {
  id: 'psda-ratio-proportion',
  lesson: {
    title: 'Solve a proportion for a missing quantity',
    idea: 'When a problem says a rate is constant, such as 3 cups of flour for every 8 muffins, the two quantities are proportional. Write the rate as a fraction, set it equal to a second fraction with the unknown, keep the same quantity on top on both sides, and cross-multiply to solve.',
    trap: 'Adding the difference instead of multiplying (the amount grows by the same factor, not by the same number), or putting the quantities in different positions on the two sides, which turns the rate upside down.',
  },
  skill: SK.ratio,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const S = pick(r, RECIPES);
    const b = ri(r, 3, 8);
    const a = ri(r, 2, 9);
    if (gcd(a, b) !== 1) reject();
    const t = ri(r, 3, 9);
    const c = b * t;
    const key = a * t;
    const v = (val, note) => ({ t: texNum(val), v: val, note });
    return {
      prompt: `${S.lead(a, b)} ${S.ask(c)}`,
      explanation: `The rate is constant, so the two quantities are proportional: $\\frac{${a}}{${b}} = \\frac{x}{${c}}$. Cross-multiplying gives $${b}x = ${a * c}$, so $x = ${key}$. Another way to see it: ${c} is ${t} times ${b}, so the amount must also be ${t} times ${a}, which is ${key}. Setting up the proportion with the matching quantities in matching positions (${S.unit} over ${S.per} on both sides) is the key step. In Desmos you can type $\\frac{${a}}{${b}} = \\frac{x}{${c}}$ and Desmos will solve it directly.`,
      ...mc(r,
        { ...v(key, `Correct. Multiplying both quantities of the rate by ${t} gives ${key} ${S.unit} for ${c} ${S.per}.`) },
        [
          v(a + (c - b), `Added the difference in ${S.per} (${c} - ${b}) to ${a} instead of multiplying; rates scale by multiplication, not addition.`),
          v(a * c, `Multiplied ${a} by ${c} but forgot to divide by ${b}.`),
          v((b * c) / a, `Inverted the rate, using $\\frac{${b}}{${a}}$ instead of $\\frac{${a}}{${b}}$.`),
          v(c / a, `Divided the target amount by ${a} instead of using the full rate.`),
        ]),
      steps: stepsProportion(a, b, c, key, S),
      _params: { a, b, c },
    };
  },
  check(q, h) {
    const { a, b, c } = q._params;
    const x = h.numOf(q.choices[q.answer]);
    if (!h.approx(x / c, a / b)) fail('key not proportional');
  },
};

/* ------------------------------------------------------------ percentages */

const pctReverse = {
  id: 'psda-pct-original-price',
  lesson: {
    title: 'Find the original price before a discount or tax',
    idea: 'When you are given the price after a percent change and asked for the price before it, let x be the original price. The change multiplies x by a decimal: 0.8 for a 20% discount, 1.2 for a 20% tax. Write the multiplier times x equals the final price, then divide the final price by the multiplier.',
    trap: 'Taking the percent of the final price and adding or subtracting it. The percent applies to the original price, which is the unknown, so you must divide by the multiplier instead.',
  },
  skill: SK.pct,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const mode = chance(r) ? 'discount' : 'markup';
    const d = pick(r, mode === 'discount' ? [10, 20, 25, 30, 40, 50] : [5, 10, 20, 25, 40, 50]);
    const s = mode === 'discount' ? 1 : -1;
    const f = Q(100 - s * d, 100);
    const unit = f.d;
    const O = unit * ri(r, Math.ceil(40 / unit), Math.floor(400 / unit) || 1);
    const P = (O * f.n) / f.d;
    if (!Number.isInteger(P)) reject();
    const v = (val, note) => ({ t: texNum(val), v: Math.round(val * 1e6) / 1e6, note });
    return {
      prompt: mode === 'discount'
        ? `A jacket is on sale for ${P} dollars after a ${d}% discount from its original price. What was the original price of the jacket, in dollars?`
        : `A customer paid ${P} dollars for a bicycle helmet. This total included a ${d}% sales tax on the price of the helmet. What was the price of the helmet before tax, in dollars?`,
      explanation: mode === 'discount'
        ? `A ${d}% discount means the customer pays ${100 - d}% of the original price. If $x$ is the original price, then $${texNum(1 - d / 100)}x = ${P}$, so $x = \\frac{${P}}{${texNum(1 - d / 100)}} = ${O}$. The percent applies to the original price, not to the sale price, so you divide by the multiplier rather than adding ${d}% to ${P}. Check: ${d}% of ${O} is ${texNum(O * d / 100)}, and ${O} - ${texNum(O * d / 100)} = ${P}. In Desmos, solve $${texNum(1 - d / 100)}x = ${P}$ directly.`
        : `A ${d}% sales tax means the customer pays ${100 + d}% of the pre-tax price. If $x$ is the pre-tax price, then $${texNum(1 + d / 100)}x = ${P}$, so $x = \\frac{${P}}{${texNum(1 + d / 100)}} = ${O}$. The tax is ${d}% of the pre-tax price, so you divide the total by the multiplier rather than subtracting ${d}% of ${P}. Check: ${d}% of ${O} is ${texNum(O * d / 100)}, and ${O} + ${texNum(O * d / 100)} = ${P}. In Desmos, solve $${texNum(1 + d / 100)}x = ${P}$ directly.`,
      ...mc(r,
        { ...v(O, `Correct. Dividing ${P} by the multiplier ${texNum(f.n / f.d)} gives ${O}.`) },
        [
          v(P * (1 + s * d / 100), `Took ${d}% of the ${mode === 'discount' ? 'sale' : 'final'} price and ${mode === 'discount' ? 'added' : 'subtracted'} it, but the percent is of the ${mode === 'discount' ? 'original' : 'pre-tax'} price, which is a different (larger or smaller) base.`),
          v(P + s * d, `Treated ${d}% as ${d} dollars and ${mode === 'discount' ? 'added' : 'subtracted'} it.`),
          v(P * (1 - s * d / 100), `Applied the percent change in the wrong direction, ${mode === 'discount' ? 'discounting' : 'taxing'} the ${mode === 'discount' ? 'sale' : 'final'} price again.`),
          v((O * d) / 100, `This is the dollar amount of the ${mode === 'discount' ? 'discount' : 'tax'}, not the original price.`),
          ((P * 10000) / d) % 1 === 0 // a whole number of cents
            && v((P * 100) / d, `Divided ${P} by ${texNum(d / 100)}, the ${mode === 'discount' ? 'discount' : 'tax rate'}, instead of by ${texNum(f.n / f.d)}, the ${mode === 'discount' ? 'part of the original price that was paid' : 'multiplier for the price plus tax'}.`),
        ]),
      steps: stepsOriginal(mode, d, P, O),
      _params: { mode, d, P },
    };
  },
  check(q, h) {
    const { mode, d, P } = q._params;
    const f = mode === 'discount' ? 1 - d / 100 : 1 + d / 100;
    q.choices.forEach((txt, i) => {
      const O = h.numOf(txt);
      if (h.approx(O * f, P) !== (i === q.answer)) fail(`choice ${i}: O*f=${O * f}`);
    });
  },
};

const CHAIN_PCTS = [10, 15, 20, 25, 30, 40, 50, 60, 75];
const pctChain = {
  id: 'psda-pct-successive-change',
  lesson: {
    title: 'Combine two successive percent changes into one overall change',
    idea: 'When a quantity goes up by some percent and then down (or up) by another percent, turn each change into a multiplier and multiply them. Starting from 100 makes the arithmetic easy: the final number is then the overall percent of the original. Subtract 100 to see the net increase or decrease.',
    trap: 'Adding or subtracting the two percents (a 40% rise then a 25% drop is not a 15% rise). The second percent is taken from the new price, which is a different amount than the original.',
  },
  skill: SK.pct,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const p = pick(r, CHAIN_PCTS);
    const q = pick(r, CHAIN_PCTS);
    if (p === q) reject();
    const prod = (100 + p) * (100 - q);
    if (prod % 100 !== 0) reject();
    const net = prod / 100 - 100;
    if (net === 0) reject();
    const item = pick(r, ['bicycle', 'tablet', 'concert ticket', 'backpack']);
    const stmt = (n, dir) => `${n}% ${dir} than the original price`;
    const dirOf = (n) => (n > 0 ? 'higher' : 'lower');
    const add = p - q;
    const key = stmt(Math.abs(net), dirOf(net));
    return {
      prompt: `The price of a ${item} was increased by ${p}%. Later, the new price was decreased by ${q}%. Which of the following best describes the final price compared with the original price?`,
      explanation: `Percent changes multiply; they do not add. Start with an original price of 100 dollars (any starting value works because only the ratio matters). After a ${p}% increase the price is $100(${texNum(1 + p / 100)}) = ${100 + p}$. A ${q}% decrease then multiplies by $${texNum(1 - q / 100)}$: $${100 + p} \\cdot ${texNum(1 - q / 100)} = ${texNum(prod / 100)}$. Compared with the original 100, the final price is ${Math.abs(net)}% ${dirOf(net)}. The tempting shortcut of ${p} - ${q} = ${add} gives the wrong answer because the ${q}% decrease is taken from the larger, already-increased price. In Desmos, evaluate $${texNum(1 + p / 100)} \\cdot ${texNum(1 - q / 100)}$ to get the overall multiplier ${texNum(prod / 10000)}.`,
      ...mc(r,
        { p: `${key}.`, note: `Correct. The overall multiplier is ${texNum(prod / 10000)}, a ${Math.abs(net)}% ${net > 0 ? 'increase' : 'decrease'}.` },
        [
          { p: `${stmt(Math.abs(add), dirOf(add))}.`, note: `Subtracted the percents (${p} - ${q}), but successive percent changes compound because the second applies to the new price.` },
          { p: `${stmt(Math.abs(net), dirOf(-net))}.`, note: `Found the correct size of the net change but reversed its direction.` },
          { p: `${stmt(p, 'higher')}.`, note: `Accounted for the increase but ignored the later ${q}% decrease.` },
          { p: `${stmt(q, 'lower')}.`, note: `Accounted for the decrease but ignored the earlier ${p}% increase.` },
        ]),
      steps: stepsChain(p, q),
      _params: { p, q },
    };
  },
  check(q) {
    const { p, q: dq } = q._params;
    const final = 100 * (1 + p / 100) * (1 - dq / 100);
    const expectPct = Math.round(Math.abs(final - 100));
    const expectDir = final > 100 ? 'higher' : 'lower';
    const hits = q.choices.map((txt) => {
      const mt = /^(\d+)% (higher|lower) than the original price\.$/.exec(txt);
      if (!mt) fail('cannot parse ' + txt);
      return Number(mt[1]) === expectPct && mt[2] === expectDir;
    });
    if (hits.filter(Boolean).length !== 1 || !hits[q.answer]) fail('key is not the unique match');
  },
};

const pctReverseChain = {
  id: 'psda-pct-reverse-chain',
  lesson: {
    title: 'Work backward through two percent changes to the starting price',
    idea: 'Let x be the starting price and write each percent change as a multiplier, then multiply x by both. That gives an overall multiplier times x equal to the final price, and one division finds x. Check by applying both changes to your answer in order.',
    trap: 'Undoing the changes one at a time with percents of the final price, which uses the wrong base each time. Combine the multipliers first and divide once.',
  },
  skill: SK.pct,
  difficulty: 'hard',
  format: 'spr',
  make(r) {
    const p = pick(r, [10, 20, 25, 30, 40, 50]);
    const q = pick(r, [10, 20, 25, 30, 40, 50]);
    if (p === q) reject();
    const f = Q((100 + p) * (100 - q), 10000);
    if (f.d > 300) reject();
    const O = f.d * ri(r, Math.ceil(40 / f.d), Math.max(Math.ceil(40 / f.d), Math.floor(500 / f.d)));
    const F = (O * f.n) / f.d;
    if (!Number.isInteger(F) || O > 900) reject();
    return {
      prompt: `A store increased the price of a tablet by ${p}%. A week later, the store reduced the new price by ${q}%. The final price of the tablet was ${F} dollars. What was the price of the tablet, in dollars, before the increase?`,
      explanation: `Let $x$ be the original price. A ${p}% increase multiplies the price by ${texNum(1 + p / 100)}, and a ${q}% reduction multiplies it by ${texNum(1 - q / 100)}, so the final price is $x(${texNum(1 + p / 100)})(${texNum(1 - q / 100)}) = ${texNum(qv(f))}x$. Set this equal to ${F}: $${texNum(qv(f))}x = ${F}$, so $x = \\frac{${F}}{${texNum(qv(f))}} = ${O}$. Check: ${O} increased by ${p}% is ${texNum(O * (1 + p / 100))}, and reducing that by ${q}% gives ${F}. Do not add or subtract the percents: they apply to different prices. In Desmos, solve $x \\cdot ${texNum(1 + p / 100)} \\cdot ${texNum(1 - q / 100)} = ${F}$.`,
      ...spr(O),
      steps: stepsReverseChain(p, q, F, O),
      _params: { p, q, F },
    };
  },
  check(q) {
    const { p, q: dq, F } = q._params;
    const f = q.answerValue * (1 + p / 100) * (1 - dq / 100);
    if (Math.abs(f - F) > 1e-6) fail(`forward calc gives ${f}`);
  },
};

/* ------------------------------------------------------------- statistics */

const meanAdd = {
  id: 'psda-stats-mean-new-value',
  lesson: {
    title: 'Use a mean to find a missing or added value',
    idea: 'A mean is the total divided by the number of values, so a mean and a count give you a total. Find the total before and after the new value is included; the difference between the two totals is the new value. Always work with totals, because means cannot be added or subtracted directly.',
    trap: 'Subtracting the two means or averaging them. The new mean has one more value behind it, so it must be multiplied by the larger count before you compare totals.',
  },
  skill: SK.stats,
  difficulty: 'medium',
  format: 'spr',
  make(r) {
    const n = ri(r, 5, 12);
    const mu = ri(r, 62, 90);
    const x = ri(r, 40, 100);
    if ((n * mu + x) % (n + 1) !== 0) reject();
    const M = (n * mu + x) / (n + 1);
    if (M === mu) reject();
    return {
      prompt: `The mean score of ${n} students on a quiz is ${mu}. A student who was absent takes the quiz later, and when this student's score is included, the mean score of all ${n + 1} students is ${M}. What was the absent student's score?`,
      explanation: `The mean is the total divided by the number of scores, so the total of the first ${n} scores is $${n} \\cdot ${mu} = ${n * mu}$. With the new student included, the total of all ${n + 1} scores is $${n + 1} \\cdot ${M} = ${(n + 1) * M}$. The new student's score is the difference: $${(n + 1) * M} - ${n * mu} = ${x}$. Working with totals is the reliable approach: averages cannot be added or subtracted directly. In Desmos, solve $\\frac{${n * mu} + x}{${n + 1}} = ${M}$ for $x$.`,
      ...spr(x),
      steps: stepsMeanAdd(n, mu, M, x),
      _params: { n, mu, M },
    };
  },
  check(q) {
    const { n, mu, M } = q._params;
    if (Math.abs((n * mu + q.answerValue) / (n + 1) - M) > 1e-9) fail('new mean mismatch');
  },
};

const statsOf = (list) => {
  const s = list.slice().sort((a, b) => a - b);
  const n = s.length;
  const med2 = n % 2 ? 2 * s[(n - 1) / 2] : s[n / 2 - 1] + s[n / 2];
  return { sum: sum(s), n, med2, range: s[n - 1] - s[0] };
};
const compareStats = (before, after) => ({
  mean: Math.sign(after.sum * before.n - before.sum * after.n),
  median: Math.sign(after.med2 - before.med2),
  range: Math.sign(after.range - before.range),
});
const VERB = { 1: 'increases', '-1': 'decreases', 0: 'stays the same' };

const statsChange = {
  id: 'psda-stats-effect-of-change',
  lesson: {
    title: 'Predict how a change to a data set affects the mean, median, and range',
    idea: 'Sort the list and note where the middle is. Changing or adding one value changes the total, so the mean moves toward that value. The median moves only if the middle position changes, and the range changes only if the greatest or least value changes. Work out each statistic before and after to be sure.',
    trap: 'Assuming every statistic moves when any value moves. The median ignores how far an extreme value goes, and the range ignores everything in the middle.',
  },
  skill: SK.stats,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const n = pick(r, [7, 9]);
    const before = [];
    for (let i = 0; i < n; i += 1) before.push(ri(r, 12, 50));
    const sorted = before.slice().sort((a, b) => a - b);
    if (sorted[n - 1] - sorted[0] < 8 || sorted[0] === sorted[1] || sorted[n - 1] === sorted[n - 2]) reject();
    const kind = pick(r, ['maxUp', 'minDown', 'addHigh']);
    let after; let newVal; let describe;
    if (kind === 'maxUp') {
      newVal = sorted[n - 1] + ri(r, 15, 40);
      after = [...sorted.slice(0, n - 1), newVal];
      describe = `The greatest value in the list, ${sorted[n - 1]}, is replaced by ${newVal}.`;
    } else if (kind === 'minDown') {
      newVal = sorted[0] - ri(r, 3, Math.min(10, sorted[0] - 1));
      after = [newVal, ...sorted.slice(1)];
      describe = `The least value in the list, ${sorted[0]}, is replaced by ${newVal}.`;
    } else {
      newVal = sorted[n - 1] + ri(r, 10, 30);
      after = [...sorted, newVal];
      describe = `A new value of ${newVal}, which is greater than every value in the list, is added to the list.`;
    }
    const dirs = compareStats(statsOf(sorted), statsOf(after));
    const names = ['mean', 'median', 'range'];
    const text = (s1, d1, s2, d2) => `The ${s1} ${VERB[d1]} and the ${s2} ${VERB[d2]}.`;
    const pairs = [['mean', 'median'], ['mean', 'range'], ['median', 'range']];
    const [k1, k2] = pick(r, pairs);
    const keyText = text(k1, dirs[k1], k2, dirs[k2]);
    const why = {
      mean: `the mean ${VERB[dirs.mean]} because the total changes and the number of values ${kind === 'addHigh' ? 'goes up by one but the new value is far above the old mean' : 'stays the same'}`,
      median: `the median ${VERB[dirs.median]}${kind === 'addHigh' ? ' (adding a value above the others shifts the middle position up by half a step)' : ' because the middle value is not one of the values that changed'}`,
      range: `the range ${VERB[dirs.range]} because the ${kind === 'minDown' ? 'least' : 'greatest'} value moves ${kind === 'minDown' ? 'down' : 'up'}`,
    };
    const wrongs = [];
    for (let i = 0; i < 14; i += 1) {
      const [s1, s2] = pick(r, pairs);
      const d1 = pick(r, [1, 0, -1]);
      const d2 = pick(r, [1, 0, -1]);
      if (d1 === dirs[s1] && d2 === dirs[s2]) continue;
      const bad1 = d1 !== dirs[s1];
      const bad2 = d2 !== dirs[s2];
      const reasons = [bad1 && `the ${s1} actually ${VERB[dirs[s1]]}`, bad2 && `the ${s2} actually ${VERB[dirs[s2]]}`].filter(Boolean).join(', and ');
      const note = `Incorrect. ${reasons.replace(/^./, (c) => c.toUpperCase())}.`;
      wrongs.push({ p: text(s1, d1, s2, d2), note });
    }
    return {
      prompt: `A list of ${n} values is shown: ${before.join(', ')}. ${describe} Which of the following statements about the mean, median, and range of the list is true?`,
      explanation: `Compare each statistic before and after the change. Sorted, the original list is ${sorted.join(', ')}, with mean $${texNum(Math.round((sum(sorted) / n) * 100) / 100)}$ and median ${statsOf(sorted).med2 / 2}, and a range of ${sorted[n - 1] - sorted[0]}. After the change the list is ${after.join(', ')}, with mean $${texNum(Math.round((sum(after) / after.length) * 100) / 100)}$, median ${statsOf(after).med2 / 2}, and a range of ${statsOf(after).range}. So ${why.mean}; ${why.median}; and ${why.range}. The true statement is: "${keyText}" The median depends only on the middle position of the sorted list, so it ignores how far an extreme value moves, while the mean and the range are both sensitive to extreme values. In Desmos, you can enter the list as $L = [${before.join(', ')}]$ and use mean(L), median(L), and range via max(L) - min(L).`,
      ...mc(r,
        { p: keyText, note: `Correct. ${why[k1].replace(/^./, (c) => c.toUpperCase())}, and ${why[k2]}.` },
        wrongs),
      steps: stepsChange(sorted, after, keyText, dirs),
      _params: { before: sorted, kind, newVal },
    };
  },
  check(q) {
    const { before, kind, newVal } = q._params;
    let after;
    if (kind === 'maxUp') after = [...before.slice(0, -1), newVal];
    else if (kind === 'minDown') after = [newVal, ...before.slice(1)];
    else after = [...before, newVal];
    const bs = {
      mean: sum(before) / before.length,
      median: (() => { const s = before.slice().sort((a, b) => a - b); const k = s.length; return k % 2 ? s[(k - 1) / 2] : (s[k / 2 - 1] + s[k / 2]) / 2; })(),
      range: Math.max(...before) - Math.min(...before),
    };
    const as = {
      mean: sum(after) / after.length,
      median: (() => { const s = after.slice().sort((a, b) => a - b); const k = s.length; return k % 2 ? s[(k - 1) / 2] : (s[k / 2 - 1] + s[k / 2]) / 2; })(),
      range: Math.max(...after) - Math.min(...after),
    };
    const dir = (k) => (Math.abs(as[k] - bs[k]) < 1e-9 ? 'stays the same' : as[k] > bs[k] ? 'increases' : 'decreases');
    const truth = q.choices.map((txt) => {
      const mt = /^The (mean|median|range) (increases|decreases|stays the same) and the (mean|median|range) (increases|decreases|stays the same)\.$/.exec(txt);
      if (!mt) fail('cannot parse ' + txt);
      return dir(mt[1]) === mt[2] && dir(mt[3]) === mt[4];
    });
    if (truth.filter(Boolean).length !== 1 || !truth[q.answer]) fail(`truth table ${truth}`);
    for (const x of before) if (!q.prompt.includes(String(x))) fail('prompt missing data');
  },
};

/* ------------------------------------------------------------- scatterplots */

/** A y-axis from 0 (when that is close) to a little above the data. */
function yAxisFor(values, title) {
  let lo = Math.min(...values);
  const hi = Math.max(...values);
  if (lo >= 0 && lo < (hi - lo) * 0.6) lo = 0;
  const step = niceStep(Math.max(hi - lo, 1), 6);
  const min = Math.floor(lo / step + 1e-9) * step;
  let max = Math.ceil(hi / step - 1e-9) * step;
  if (max <= hi) max += step;
  return { min, max, step, ...(title ? { title } : {}) };
}

const round1 = (v) => Math.round(v * 10) / 10;

/**
 * Data scattered around y = a x + b across the scenario's x-range, drawn as a
 * scatterplot (graph figure) with the line of best fit. `mark` highlights one
 * given point. Draws from `r` after the question's own numbers are chosen.
 */
function scatterFigure(r, S, a, b, { mark, line = true, count = 12 } = {}) {
  const [lo, hi] = S.xs;
  const sd = Math.abs(a) * (hi - lo) * 0.07 + 0.4;
  const scatter = [];
  for (let i = 0; i < count; i += 1) {
    const x = round1(lo + ((hi - lo) * (i + r())) / count);
    const e = (r() + r() + r() - 1.5) * 2 * sd;
    scatter.push([x, round1(a * x + b + e)]);
  }
  const ys = [...scatter.map(([, y]) => y), a * S.ax.min + b, a * S.ax.max + b];
  if (mark) ys.push(mark[1]);
  const fig = {
    type: 'graph',
    alt: `Scatterplot of ${count} data points with ${S.xt.toLowerCase()} on the horizontal axis and ${S.yt.toLowerCase()} on the vertical axis${line ? ', with the line of best fit drawn through them' : ''}.`,
    x: { ...S.ax, title: S.xt },
    y: yAxisFor(ys, S.yt),
    scatter,
  };
  if (line) fig.lines = [{ m: a, b }];
  if (mark) {
    // Label away from the line and toward the middle of the plot.
    const dir = [mark[0] > (S.ax.min + S.ax.max) / 2 ? -0.7 : 0.7, mark[1] >= a * mark[0] + b ? 0.7 : -0.7];
    fig.points = [{ at: mark, label: `(${mark[0]}, ${mark[1]})`, dir }];
    fig.alt = fig.alt.replace(/\.$/, `; the point (${mark[0]}, ${mark[1]}) is marked.`);
  }
  return fig;
}

const SCATTER = [
  { x: 'the number of hours a student studied for an exam', y: 'the student\'s predicted exam score', xs: [2, 8], a2: [3, 5, 7, 9], b: [45, 70], pre: 'A scatterplot shows the relationship between the number of hours students studied for an exam and their scores on the exam.', xt: 'Hours studied', yt: 'Exam score', ax: { min: 0, max: 10, step: 1 } },
  { x: 'the outdoor temperature, in degrees Fahrenheit', y: 'the predicted number of cold drinks sold at a snack stand in one day', xs: [60, 95], a2: [3, 5, 9, 11], b: [-90, -20], pre: 'A snack stand owner recorded the outdoor temperature and the number of cold drinks sold on each of 40 days.', xt: 'Temperature (°F)', yt: 'Cold drinks sold', ax: { min: 55, max: 100, step: 5 } },
  { x: 'the age of a tree, in years', y: 'the tree\'s predicted trunk diameter, in centimeters', xs: [4, 30], a2: [1, 3, 5, 7], b: [6, 22], pre: 'A forester measured the age and trunk diameter of several trees of the same species.', xt: 'Age (years)', yt: 'Trunk diameter (cm)', ax: { min: 0, max: 35, step: 5 } },
];

const scatterPredict = {
  id: 'psda-scatter-predict',
  lesson: {
    title: 'Use a line of best fit to predict a value',
    idea: 'A line of best fit is a model written as y = mx + b. To predict y at a given x, replace x with that number and evaluate: multiply by the slope first, then add the intercept. With Desmos you can define the line as f(x) and type f of your x-value.',
    trap: 'Leaving out the intercept, or swapping the slope and the intercept. The intercept is part of every prediction, because it is the predicted value at x = 0.',
  },
  skill: SK.scatter,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const S = pick(r, SCATTER);
    const a2 = pick(r, S.a2);
    const a = a2 / 2;
    const b = ri(r, S.b[0], S.b[1]);
    const x0 = ri(r, S.xs[0], S.xs[1]);
    const pred = a * x0 + b;
    if (pred <= 0) reject();
    const v = (val, note) => ({ t: texNum(val), v: val, note });
    // A score, count or diameter cannot be zero or negative, and the key never needs
    // a repeating decimal, so a wrong answer like that is left out.
    const w = (val, note) => val > 0 && Math.abs(val * 100 - Math.round(val * 100)) < 1e-9 && v(val, note);
    const plusB = `${b < 0 ? '-' : '+'} ${Math.abs(b)}`;
    return {
      prompt: `${S.pre} The scatterplot shows the data and the line of best fit, $y = ${lin(a, b)}$, where $x$ is ${S.x} and $y$ is ${S.y}. According to the line of best fit, what is the predicted value of $y$ when $x = ${x0}$?`,
      explanation: `The line of best fit is a model, so a prediction comes from substituting the given $x$-value into its equation: $y = ${texNum(a)}(${x0}) ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${texNum(a * x0)} ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${texNum(pred)}$. Be sure to include the constant term; it is the predicted value when $x = 0$ and shifts every prediction. In Desmos, type the equation as $y = ${lin(a, b)}$ and click the point at $x = ${x0}$.`,
      ...mc(r,
        { ...v(pred, `Correct. $${texNum(a)}(${x0}) ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${texNum(pred)}$.`) },
        [
          w(a * x0, `Multiplied the slope by $x$ but left out the constant ${b}.`),
          w(a + b, `Substituted $x = 1$ (adding the slope and intercept) instead of $x = ${x0}$.`),
          w(a * x0 - b, `Subtracted the constant instead of ${b < 0 ? 'subtracting a negative (adding)' : 'adding'} it, a sign error with the intercept.`),
          w(b * x0 + a, `Swapped the roles of the slope and the intercept.`),
          w(b, `This is the intercept ${b}, the predicted value when $x = 0$, not when $x = ${x0}$.`),
          w(a, `This is the slope ${texNum(a)}, the predicted change in $y$ for each increase of 1 in $x$, not the predicted value of $y$ when $x = ${x0}$.`),
          w(a * (x0 + b), `Computed $${texNum(a)}(${x0} ${plusB})$, ${b < 0 ? 'subtracting' : 'adding'} before multiplying; multiply by the slope first, then ${b < 0 ? 'subtract' : 'add'} ${Math.abs(b)}.`),
          w((x0 - b) / a, `Set $y = ${x0}$ and solved for $x$, but ${x0} is the given $x$-value, so substitute it for $x$.`),
          w((a + b) * x0, `Multiplied the constant ${b} by ${x0} along with the slope, computing $(${texNum(a)} + ${b})(${x0})$; the constant is added only once.`),
        ]),
      steps: stepsPredict(a, b, x0, pred),
      figure: scatterFigure(r, S, a, b),
      _params: { a, b, x0 },
    };
  },
  check(q, h) {
    const { a, b, x0 } = q._params;
    if (!h.approx(h.numOf(q.choices[q.answer]), a * x0 + b)) fail('prediction mismatch');
  },
};

const scatterResidual = {
  id: 'psda-scatter-residual',
  lesson: {
    title: 'Find a residual from a data point and a line of best fit',
    idea: 'The residual of a data point is its actual y-value minus the y-value the line predicts at the same x. First substitute the x-value into the line to get the prediction, then subtract the prediction from the actual value. A positive residual means the point is above the line; a negative one means below.',
    trap: 'Subtracting in the wrong order, which gives the right size with the wrong sign. The order is always actual minus predicted.',
  },
  skill: SK.scatter,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const S = pick(r, SCATTER);
    const a = pick(r, S.a2.map((v) => Math.ceil(v / 2)));
    const b = ri(r, Math.max(S.b[0], -30), S.b[1]);
    const x0 = ri(r, S.xs[0], S.xs[1]);
    const pred = a * x0 + b;
    const res = nz(r, -12, 12);
    const obs = pred + res;
    if (pred <= 0 || obs <= 0 || Math.abs(res) === a) reject();
    const v = (val, note) => ({ t: String(val), v: val, note });
    return {
      prompt: `${S.pre} The scatterplot shows the data and the line of best fit, $y = ${lin(a, b)}$, where $x$ is ${S.x} and $y$ is ${S.y}. One data point, marked in the scatterplot, has $x = ${x0}$ and an actual $y$-value of ${obs}. The residual of a data point is its actual $y$-value minus the $y$-value predicted by the line of best fit. What is the residual of this data point?`,
      explanation: `First find the value the line predicts at $x = ${x0}$: $y = ${a}(${x0}) ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${pred}$. The residual is the actual value minus the predicted value: $${obs} - ${pred} = ${res}$. ${res > 0 ? 'A positive residual means the point lies above the line of best fit.' : 'A negative residual means the point lies below the line of best fit.'} Mixing up the order of subtraction flips the sign, which is the most common error here. In Desmos, plot the point $(${x0}, ${obs})$ and the line, and read off the vertical gap (positive when the point is above the line).`,
      ...mc(r,
        { ...v(res, `Correct. The actual value ${obs} minus the predicted value ${pred} is ${res}.`) },
        [
          v(-res, `Subtracted in the wrong order (predicted minus actual), which reverses the sign.`),
          v(pred, `This is the predicted value from the line, not the residual.`),
          v(obs, `This is the actual $y$-value given for the data point, not the residual.`),
          v(obs - b, `Subtracted only the intercept ${b} from the actual value instead of the full prediction.`),
          v(obs - a * x0, `Left the intercept ${b} out of the prediction, so subtracted only ${a}(${x0}) = ${a * x0} from the actual value: ${obs} - ${a * x0} = ${obs - a * x0}.`),
          v(a * x0 - obs, `Left the intercept ${b} out of the prediction and subtracted in the wrong order: ${a * x0} - ${obs} = ${a * x0 - obs}.`),
          v(b - obs, `Used only the intercept ${b} as the prediction and subtracted in the wrong order: ${b} - ${obs} = ${b - obs}.`),
        ]),
      steps: stepsResidual(a, b, x0, obs),
      figure: scatterFigure(r, S, a, b, { mark: [x0, obs] }),
      _params: { a, b, x0, obs },
    };
  },
  check(q, h) {
    const { a, b, x0, obs } = q._params;
    if (!h.approx(h.numOf(q.choices[q.answer]), obs - (a * x0 + b))) fail('residual mismatch');
  },
};

/* ------------------------------------------------------------ probability */

const SIMPLE_PROB = [
  { sing: 'marble', pl: 'marbles', cols: ['red', 'blue', 'green'], holder: 'A bag' },
  { sing: 'ticket', pl: 'tickets', cols: ['yellow', 'white', 'orange'], holder: 'A raffle drum' },
  { sing: 'bead', pl: 'beads', cols: ['black', 'silver', 'gold'], holder: 'A jar' },
];

const probSimple = {
  id: 'psda-prob-complement',
  lesson: {
    title: 'Find a probability from counts, including the not case',
    idea: 'When one item is chosen at random, probability is the number of favorable items divided by the total number of items. For a not question, count every item that fits (add the other groups), or find the probability of the thing itself and subtract it from 1.',
    trap: 'Using the wrong total, or counting only some of the favorable groups. The denominator is always everything in the container, and a not question includes every other group.',
  },
  skill: SK.prob,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const S = pick(r, SIMPLE_PROB);
    const [c1, c2, c3] = S.cols;
    const n1 = ri(r, 3, 12);
    const n2 = ri(r, 3, 12);
    const n3 = ri(r, 3, 12);
    if (new Set([n1, n2, n3]).size < 3) reject();
    const N = n1 + n2 + n3;
    const f = (num, den, note) => ({ t: texFrac(num, den), v: num / den, note });
    return {
      prompt: `${S.holder} contains ${n1} ${c1} ${S.pl}, ${n2} ${c2} ${S.pl}, and ${n3} ${c3} ${S.pl}. One ${S.sing} is selected at random. What is the probability that the selected ${S.sing} is not ${c1}?`,
      explanation: `There are $${n1} + ${n2} + ${n3} = ${N}$ ${S.pl} in all, and each is equally likely to be selected. The ${S.pl} that are not ${c1} are the ${c2} and ${c3} ones: $${n2} + ${n3} = ${n2 + n3}$. The probability is the number of favorable outcomes over the total: $\\frac{${n2 + n3}}{${N}}$. A second route is the complement rule: $1 - P(${c1}) = 1 - \\frac{${n1}}{${N}} = \\frac{${n2 + n3}}{${N}}$. The denominator is always the whole collection, ${N}.`,
      ...mc(r,
        { ...f(n2 + n3, N, `Correct. ${n2} + ${n3} favorable ${S.pl} out of ${N} total.`) },
        [
          f(n1, N, `This is the probability that the ${S.sing} is ${c1}, the opposite of what was asked.`),
          // Above 1 it is no longer a probability, so a student could rule it out without any work.
          n2 + n3 < n1 && f(n2 + n3, n1, `Divided by the number of ${c1} ${S.pl} instead of the total; this compares two groups (odds) rather than finding a probability.`),
          f(n2, N, `Counted only the ${c2} ${S.pl} and left out the ${c3} ones, which are also not ${c1}.`),
          f(n3, N, `Counted only the ${c3} ${S.pl} and left out the ${c2} ones, which are also not ${c1}.`),
          f(n2 + n3, N - 1, `Used ${N - 1} as the total, as if one ${S.sing} had already been removed.`),
          f(n1 + n3, N, `This is the probability that the ${S.sing} is not ${c2} (${n1} + ${n3} out of ${N}), not the probability that it is not ${c1}.`),
          f(n1 + n2, N, `This is the probability that the ${S.sing} is not ${c3} (${n1} + ${n2} out of ${N}), not the probability that it is not ${c1}.`),
          f(2, 3, `Treated the 3 colors as equally likely (2 of the 3 colors are not ${c1}), but there are different numbers of each color, so count the ${S.pl}.`),
        ]),
      steps: stepsComplement(S, c1, c2, c3, n1, n2, n3),
      _params: { n1, n2, n3 },
    };
  },
  check(q, h) {
    const { n1, n2, n3 } = q._params;
    const p = (n2 + n3) / (n1 + n2 + n3);
    if (!h.approx(h.numOf(q.choices[q.answer]), p)) fail('probability mismatch');
    q.choices.forEach((txt, i) => { if (i !== q.answer && h.approx(h.numOf(txt), p)) fail('distractor equals key'); });
  },
};

const TABLE_SCENARIOS = [
  {
    subject: 'adults', frame: 'A survey asked a group of adults about their reading preference.', title: 'Reading preference by age group',
    rows: [{ label: 'Under 40', pl: 'are under 40', sg: 'is under 40' }, { label: '40 or older', pl: 'are 40 or older', sg: 'is 40 or older' }],
    cols: [{ label: 'E-books', pl: 'prefer e-books', sg: 'prefers e-books' }, { label: 'Print books', pl: 'prefer print books', sg: 'prefers print books' }, { label: 'Audiobooks', pl: 'prefer audiobooks', sg: 'prefers audiobooks' }],
  },
  {
    subject: 'students', frame: 'A school counselor asked students how they get to school.', title: 'Travel method by grade level',
    rows: [{ label: 'Ninth grade', pl: 'are in ninth grade', sg: 'is in ninth grade' }, { label: 'Tenth grade', pl: 'are in tenth grade', sg: 'is in tenth grade' }],
    cols: [{ label: 'Walk', pl: 'walk to school', sg: 'walks to school' }, { label: 'Bus', pl: 'take the bus', sg: 'takes the bus' }, { label: 'Ride in a car', pl: 'ride in a car', sg: 'rides in a car' }],
  },
  {
    subject: 'visitors', frame: 'A park ranger recorded how visitors used the park.', title: 'Park activity by day of visit',
    rows: [{ label: 'Weekday', pl: 'visited on a weekday', sg: 'visited on a weekday' }, { label: 'Weekend', pl: 'visited on a weekend', sg: 'visited on a weekend' }],
    cols: [{ label: 'Trail', pl: 'used the trail', sg: 'used the trail' }, { label: 'Playground', pl: 'used the playground', sg: 'used the playground' }, { label: 'Picnic area', pl: 'used the picnic area', sg: 'used the picnic area' }],
  },
];

function twoWayTemplate(id, difficulty, format) {
  const hard = format === 'spr';
  return {
    id,
    skill: SK.prob,
    difficulty,
    format,
    make(r) {
      const S = pick(r, TABLE_SCENARIOS);
      const C = hard ? 3 : 2;
      const cols = S.cols.slice(0, C);
      const cells = S.rows.map(() => cols.map(() => ri(r, 6, 40)));
      const rowT = cells.map(sum);
      const colT = cols.map((_, j) => sum(cells.map((row) => row[j])));
      const N = sum(rowT);
      const given = chance(r) ? 'col' : 'row';
      const ri0 = ri(r, 0, 1);
      const ci0 = ri(r, 0, C - 1);
      const n = cells[ri0][ci0];
      const den = given === 'col' ? colT[ci0] : rowT[ri0];
      const table = {
        caption: `${S.title} (${N} ${S.subject} in all)`,
        headers: ['', ...cols.map((c) => c.label), 'Total'],
        rows: [
          ...S.rows.map((row, i) => [row.label, ...cells[i].map(String), String(rowT[i])]),
          ['Total', ...colT.map(String), String(N)],
        ],
      };
      const R = S.rows[ri0];
      const Cc = cols[ci0];
      const promptTail = given === 'col'
        ? `If one of the ${S.subject} who ${Cc.pl} is selected at random, what is the probability that the person selected ${R.sg}?`
        : `If one of the ${S.subject} who ${R.pl} is selected at random, what is the probability that the person selected ${Cc.sg}?`;
      const otherDen = given === 'col' ? rowT[ri0] : colT[ci0];
      const marginal = given === 'col' ? rowT[ri0] : colT[ci0];
      const otherCell = given === 'col' ? cells[1 - ri0][ci0] : cells[ri0][(ci0 + 1) % C];
      const whatDen = given === 'col' ? `the ${colT[ci0]} ${S.subject} who ${Cc.pl}` : `the ${rowT[ri0]} ${S.subject} who ${R.pl}`;
      const base = {
        prompt: `${S.frame} The table shows the results. ${promptTail}`,
        table,
        explanation: `A conditional probability restricts attention to the group named after "who" (or "given"). Here that group is ${whatDen}, so the denominator is ${den}, not the table's grand total of ${N}. Within that group, ${n} ${S.subject} ${given === 'col' ? R.pl : Cc.pl}, so the probability is $\\frac{${n}}{${den}}$${gcd(n, den) > 1 ? `, which simplifies to $\\frac{${n / gcd(n, den)}}{${den / gcd(n, den)}}$` : ''}. Locate the row and the column first, read the single cell where they meet for the numerator, and use the row or column total (whichever group you are conditioning on) for the denominator.`,
        steps: stepsTwoWay(S, R, Cc, n, den, whatDen, hard),
        _params: { given, rowLabel: R.label, colLabel: Cc.label, N },
      };
      if (hard) return { ...base, ...spr(n, den) };
      const f = (num, dd, note) => ({ t: texFrac(num, dd), v: num / dd, note });
      // The total of the other column (or row) of the same kind as the condition.
      const line = given === 'col' ? 'column' : 'row';
      const wrongTot = given === 'col' ? colT[(ci0 + 1) % C] : rowT[1 - ri0];
      const wrongLabel = given === 'col' ? cols[(ci0 + 1) % C].label : S.rows[1 - ri0].label;
      return {
        ...base,
        ...mc(r,
          { ...f(n, den, `Correct. ${n} of the ${den} in the group.`) },
          [
            f(n, otherDen, `Swapped the condition: divided by the ${given === 'col' ? 'row' : 'column'} total ${otherDen} instead of the ${given === 'col' ? 'column' : 'row'} total ${den}. This is the probability for the reversed question.`),
            f(n, N, `Divided by the grand total ${N}. That is the probability of being in both groups at once, not the probability within the group stated.`),
            f(marginal, N, `This is the probability of belonging to just one group, ignoring the condition and the other group entirely.`),
            f(otherCell, den, `Used the wrong cell in the numerator, the neighboring cell ${otherCell}.`),
            // Part to part: the cell over the rest of its group (a probability only while that is below 1).
            n < den - n && f(n, den - n, `Divided ${n} by the other ${den - n} in the group instead of by the group total ${den}, a part-to-part comparison.`),
            n <= wrongTot && f(n, wrongTot, `Divided by ${wrongTot}, the total of the ${wrongLabel} ${line}, instead of by ${den}, the total of the ${given === 'col' ? Cc.label : R.label} ${line}.`),
          ]),
      };
    },
    check(q, h) {
      const { given, rowLabel, colLabel, N } = q._params;
      const t = q.table;
      const body = t.rows.slice(0, -1).map((row) => ({ label: row[0], vals: row.slice(1, -1).map(Number), tot: Number(row[row.length - 1]) }));
      body.forEach((row) => { if (sum(row.vals) !== row.tot) fail('row total mismatch'); });
      const colCount = body[0].vals.length;
      const colTotals = Array.from({ length: colCount }, (_, j) => sum(body.map((row) => row.vals[j])));
      if (sum(colTotals) !== N) fail('grand total mismatch');
      t.rows[t.rows.length - 1].slice(1, -1).forEach((x, j) => { if (Number(x) !== colTotals[j]) fail('column total mismatch'); });
      const row = body.find((rw) => rw.label === rowLabel);
      const j = t.headers.indexOf(colLabel) - 1;
      const target = row.vals[j] / (given === 'col' ? colTotals[j] : row.tot);
      if (format === 'spr') {
        if (!h.approx(q.answerValue, target)) fail(`spr value ${q.answerValue} vs ${target}`);
      } else {
        q.choices.forEach((txt, i) => {
          if (h.approx(h.numOf(txt), target) !== (i === q.answer)) fail(`choice ${i} vs target ${target}`);
        });
      }
    },
  };
}

const twoWayMc = {
  ...twoWayTemplate('psda-prob-two-way-table', 'medium', 'mc'),
  lesson: {
    title: 'Read a conditional probability from a two-way table',
    idea: "In a two-way table, a conditional probability limits you to one group, the one named after who or given. That group's total (a row or column total) is the denominator, and the single cell where the row and column meet is the numerator. Locate the row and column first, then read the numbers.",
    trap: 'Dividing by the grand total of the whole table, or by the total of the wrong group. The condition decides the denominator.',
  },
};
const twoWaySpr = {
  ...twoWayTemplate('psda-prob-two-way-table-grid-in', 'hard', 'spr'),
  lesson: { sameAs: 'psda-prob-two-way-table' },
};

/* ----------------------------------------------------- inference / margin */

const MOE_SCENARIOS = [
  { pop: 'voters in the city', fav: 'favor the proposal', samp: 'voters', ask: 'whether they favor a proposal to build a new library' },
  { pop: 'students in the school district', fav: 'support a later start time', samp: 'students', ask: 'whether they support a later school start time' },
  { pop: 'residents of the county', fav: 'use public transit at least once a week', samp: 'residents', ask: 'whether they use public transit at least once a week' },
];

const moeInterpret = {
  id: 'psda-moe-interpret',
  lesson: {
    title: 'Interpret a margin of error as a range for the population percent',
    idea: 'A poll of a random sample gives a sample percentage and a margin of error. The plausible values for the whole population run from the sample percentage minus the margin of error to the sample percentage plus it. The right conclusion is about the population, uses both ends of that range, and says plausible rather than certain.',
    trap: 'Applying the margin of error to the sample itself, or treating the sample percentage as the exact population value. The sample percentage is known exactly; the population value is what is uncertain.',
  },
  skill: SK.moe,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const S = pick(r, MOE_SCENARIOS);
    const p = ri(r, 30, 70);
    const mo = ri(r, 2, 6);
    const N = pick(r, [400, 600, 800, 1000, 1200]);
    const lo = p - mo;
    const hi = p + mo;
    return {
      prompt: `A polling organization surveyed a random sample of ${N} ${S.samp} about ${S.ask}. In the sample, ${p}% said they ${S.fav.replace('favor', 'favor').replace(/^/, '')}. The margin of error for this estimate is ${mo} percentage points at a 95% confidence level. Which of the following is the most appropriate conclusion?`,
      explanation: `A margin of error describes how far the sample percentage is likely to be from the percentage for the whole population. The sample percentage is ${p}% and the margin of error is ${mo} percentage points, so the plausible values for the population percentage run from $${p} - ${mo} = ${lo}$% to $${p} + ${mo} = ${hi}$%. The conclusion must be about the whole population (all ${S.pop}), must be phrased as plausible or likely rather than certain, and must use both ends of the interval. Describing the sample itself is a mistake because the sample percentage is known exactly: ${p}% of the ${N} people surveyed said so. A claim of exactness about the population ignores sampling variation. Also note that the margin of error is not itself a percentage of the population.`,
      ...mc(r,
        { p: `It is plausible that the percent of all ${S.pop} who ${S.fav} is between ${lo}% and ${hi}%.`, note: `Correct. The interval is ${p}% plus or minus ${mo} percentage points, applied to the whole population.` },
        [
          { p: `Exactly ${p}% of all ${S.pop} ${S.fav}.`, note: `Treats the sample percentage as the exact population percentage, ignoring sampling variability.` },
          { p: `Between ${lo}% and ${hi}% of the ${N} ${S.samp} in the sample ${S.fav.replace(/^favor/, 'favor')}.`, note: `Applies the margin of error to the sample. The sample percentage is known exactly (${p}%); the margin of error describes uncertainty about the population.` },
          { p: `At least ${hi}% of all ${S.pop} ${S.fav}.`, note: `Uses only the upper end of the interval as if it were a lower bound; the data support values as low as ${lo}%.` },
          { p: `${mo}% of all ${S.pop} ${S.fav}.`, note: `Mistakes the margin of error for the population percentage itself.` },
        ]),
      steps: stepsMoeInterpret(S, p, mo, N),
      _params: { p, mo, N },
    };
  },
  check(q) {
    const { p, mo } = q._params;
    const hits = q.choices.map((txt) => {
      const mt = /^It is plausible that .* between (\d+)% and (\d+)%\.$/.exec(txt);
      return Boolean(mt) && Number(mt[1]) === p - mo && Number(mt[2]) === p + mo;
    });
    if (hits.filter(Boolean).length !== 1 || !hits[q.answer]) fail('key is not unique match');
  },
};

const moeSampleSize = {
  id: 'psda-moe-sample-size',
  lesson: {
    title: 'See how sample size changes the margin of error',
    idea: 'For a random sample, the margin of error is proportional to one over the square root of the sample size. Find how many times larger the new sample is, take the square root of that factor, and divide the old margin of error by it. A bigger random sample always gives a smaller margin of error.',
    trap: 'Dividing the margin of error by the whole factor the sample grew by, instead of by its square root. You must quadruple the sample size just to cut the margin of error in half.',
  },
  skill: SK.moe,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const k = pick(r, [2, 3, 4]);
    const w = pick(r, [1.5, 2, 2.5, 3, 4]);
    const m1 = w * k;
    const n1 = pick(r, [100, 200, 250, 400, 500]);
    const n2 = n1 * k * k;
    // A repeating decimal (12 / 9) shows to two places, as "closest to" in the prompt allows.
    const shown = (x) => (Math.abs(x * 1000 - Math.round(x * 1000)) < 1e-9 ? x : Math.round(x * 100) / 100);
    const v = (val, note) => ({ p: `${texNum(shown(val))}%`, v: shown(val), note });
    return {
      prompt: `A survey of ${n1} randomly selected adults has a margin of error of ${texNum(m1)}% at a 95% confidence level. A second survey asks the same question of a random sample of ${n2} adults from the same population, at the same confidence level. Based on this, which of the following is closest to the margin of error for the second survey?`,
      explanation: `For a random sample, the margin of error is proportional to $\\frac{1}{\\sqrt{n}}$, where $n$ is the sample size. The second sample is $\\frac{${n2}}{${n1}} = ${k * k}$ times as large, so the margin of error is divided by $\\sqrt{${k * k}} = ${k}$ (not by ${k * k}). The new margin of error is $\\frac{${texNum(m1)}}{${k}} = ${texNum(w)}$%. Intuitively, you must quadruple the sample size just to cut the margin of error in half, which is why very precise polls need so many respondents.`,
      ...mc(r,
        { ...v(w, `Correct. The sample is ${k * k} times larger, so the margin of error shrinks by a factor of $\\sqrt{${k * k}} = ${k}$.`) },
        [
          v(m1 / (k * k), `Divided the margin of error by the full factor ${k * k} by which the sample grew; it shrinks only by the square root of that factor.`),
          v(m1, `Assumed the margin of error does not depend on sample size, but a larger random sample gives a smaller margin of error.`),
          v(m1 * k, `Reversed the relationship: a larger sample decreases the margin of error, it does not increase it.`),
          v(m1 - k, `Subtracted instead of scaling; margin of error changes proportionally to $\\frac{1}{\\sqrt{n}}$.`),
          v(k, `This is $\\sqrt{${k * k}} = ${k}$, the factor the margin of error is divided by, not the new margin of error.`),
          v(1 / k, `This is $\\sqrt{\\frac{${n1}}{${n2}}} = \\frac{1}{${k}}$, the factor to multiply the old margin of error by, not the new margin of error.`),
          v(m1 / 2, `Halved the margin of error, but halving goes with a sample 4 times as large; this sample is ${k * k} times as large.`),
          v(m1 / (k * k / 2), `Took half of ${k * k} as its square root and divided by ${texNum(k * k / 2)}; the square root of ${k * k} is ${k}.`),
        ]),
      steps: stepsMoeSize(n1, n2, m1, k, w),
      _params: { n1, n2, m1 },
    };
  },
  check(q) {
    const { n1, n2, m1 } = q._params;
    const expect = m1 * Math.sqrt(n1 / n2);
    q.choices.forEach((txt, i) => {
      const ok = Math.abs(parseFloat(txt) - expect) < 1e-9;
      if (ok !== (i === q.answer)) fail(`choice ${i} ${txt} vs ${expect}`);
    });
  },
};

/* ----------------------------------------------------------------- claims */

const CLAIM_SCENARIOS = [
  { pop: 'adults in the city', site: 'one community center', recruit: (n) => `Researchers recruited ${n} volunteers from one community center`, tx: 'a new walking program', outcome: 'resting heart rate', result: 'a significantly lower mean resting heart rate',
    assignR: 'then randomly assigned each person to either complete the program or not participate', assignN: 'and let each person choose whether to complete the program or not', claim: 'the program caused the lower resting heart rate' },
  { pop: 'students in the district', site: 'one high school', recruit: (n) => `Researchers recruited ${n} volunteers from one high school`, tx: 'a new study method', outcome: 'test performance', result: 'a significantly higher mean test score',
    assignR: 'then randomly assigned each student to either learn the study method or continue studying as usual', assignN: 'and let each student choose whether to learn the study method or continue studying as usual', claim: 'the study method caused the higher test scores' },
  { pop: 'tomato plants of this variety', site: 'one greenhouse', recruit: (n) => `Researchers chose ${n} plants from one greenhouse`, tx: 'a new fertilizer', outcome: 'crop yield', result: 'a significantly greater mean crop yield',
    assignR: 'then randomly assigned each plant to receive either the fertilizer or no fertilizer', assignN: 'and let the greenhouse manager decide which plants would receive the fertilizer', claim: 'the fertilizer caused the greater crop yield' },
];

const claimsDesign = {
  id: 'psda-claims-study-design',
  lesson: {
    title: 'Decide what a study design can conclude about cause and generalization',
    idea: 'Two questions decide what a study can show. Were the participants randomly selected from a population? If so, the results can be generalized to that population. Were they randomly assigned to groups? If so, a difference between the groups can be attributed to the treatment, which supports a cause-and-effect claim. Answer each question, then pick the choice that matches.',
    trap: 'Mixing the two up: random selection does not prove causation, and random assignment does not let you generalize to a population the volunteers were not drawn from.',
  },
  skill: SK.claims,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const S = CLAIM_SCENARIOS[ri(r, 0, CLAIM_SCENARIOS.length - 1)];
    const R = chance(r);
    const A = chance(r);
    const N = ri(r, 12, 30) * 10;
    const sample = R
      ? `Researchers randomly selected ${N} of the ${S.pop} to participate in a study of ${S.tx}`
      : `${S.recruit(N)} to participate in a study of ${S.tx}`;
    const assign = A ? S.assignR : S.assignN;
    const kinds = {
      both: `${S.claim[0].toUpperCase()}${S.claim.slice(1)}, and the result can be generalized to all of the ${S.pop}.`,
      cause: `${S.claim[0].toUpperCase()}${S.claim.slice(1)} in this study, but the result cannot be generalized to all of the ${S.pop}.`,
      general: `The result can be generalized to all of the ${S.pop}, but the study does not show that ${S.claim.replace(/^the /, 'the ').replace(/^/, '')}.`,
      neither: `The study shows neither that ${S.claim} nor that the result applies to all of the ${S.pop}.`,
    };
    const keyKind = R && A ? 'both' : A ? 'cause' : R ? 'general' : 'neither';
    const note = {
      both: 'the participants were randomly selected (so results generalize to the population) and randomly assigned (so differences can be attributed to the treatment).',
      cause: 'random assignment supports a cause-and-effect conclusion, but the volunteers were not randomly selected, so the result cannot be generalized to the whole population.',
      general: 'random selection supports generalizing to the population, but without random assignment other differences between the groups could explain the result, so causation is not established.',
      neither: 'the participants were not randomly selected and were not randomly assigned, so the study supports neither generalizing nor a cause-and-effect conclusion.',
    };
    const wrongNote = (k) => {
      const claimsCause = k === 'both' || k === 'cause';
      const claimsGen = k === 'both' || k === 'general';
      const issues = [];
      if (claimsCause && !A) issues.push('claims causation although the participants were not randomly assigned');
      if (!claimsCause && A) issues.push('denies causation even though random assignment was used');
      if (claimsGen && !R) issues.push('generalizes to the population although the participants were not randomly selected');
      if (!claimsGen && R) issues.push('refuses to generalize even though the participants were randomly selected');
      return `Incorrect: this ${issues.join(' and ')}.`;
    };
    const order = ['both', 'cause', 'general', 'neither'];
    const build = mc(r,
      { p: kinds[keyKind], note: `Correct. In this study ${note[keyKind]}` },
      order.filter((k) => k !== keyKind).map((k) => ({ p: kinds[k], note: wrongNote(k) })));
    const kindByText = Object.fromEntries(order.map((k) => [kinds[k], k]));
    return {
      prompt: `${sample}. ${S.outcome[0].toUpperCase()}${S.outcome.slice(1)} was measured for all ${N}. The researchers ${assign}. After several weeks, the group that used ${S.tx} showed ${S.result}. Which of the following conclusions is best supported by this study?`.replace('The researchers and let', 'The researchers let'),
      explanation: `Two features of the design decide what a study can show. Random selection from the population is what allows results to be generalized to that population; here the participants were ${R ? 'randomly selected from all' : 'from only one site, not a random sample of all'} the ${S.pop}, so ${R ? 'the findings can be generalized' : 'the findings cannot be generalized'}. Random assignment to treatment and comparison groups is what allows a cause-and-effect conclusion, because it balances other factors between the groups; here the assignment was ${A ? 'random, so a causal conclusion is supported' : 'not random (participants or staff chose), so other differences between the groups could explain the result and causation is not established'}. Combining the two: ${note[keyKind]}`,
      ...build,
      steps: stepsClaims(R, A, S, kinds[keyKind]),
      _params: { R, A, kinds: build.choices.map((c) => kindByText[c]) },
    };
  },
  check(q) {
    const { R, A, kinds } = q._params;
    // Independent rule: causation needs random assignment, generalization needs random selection.
    const wantCause = A;
    const wantGeneral = R;
    const flags = { both: [true, true], cause: [true, false], general: [false, true], neither: [false, false] };
    const matches = kinds.map((k) => flags[k][0] === wantCause && flags[k][1] === wantGeneral);
    if (matches.filter(Boolean).length !== 1 || !matches[q.answer]) fail('key does not follow the design flags');
    if (!/randomly (selected|assigned)|recruited|volunteers|chose/.test(q.prompt)) fail('prompt missing design description');
    if ((/randomly selected/.test(q.prompt)) !== R) fail('prompt sampling flag mismatch');
    if ((/randomly assigned/.test(q.prompt)) !== A) fail('prompt assignment flag mismatch');
  },
};

/* ------------------------------------------------- frequency table summary */

const FREQ_SCENARIOS = [
  { frame: 'A librarian recorded how many books each member of a reading club checked out last month.', head: 'Books checked out', whoPl: 'members', ask: 'number of books checked out per member', lo: [0, 3] },
  { frame: 'A coach recorded the number of goals her soccer team scored in each game of a season.', head: 'Goals scored', whoPl: 'games', ask: 'number of goals scored per game', lo: [0, 2] },
  { frame: 'A survey asked households in a neighborhood how many pets they own.', head: 'Number of pets', whoPl: 'households', ask: 'number of pets per household', lo: [0, 2] },
  { frame: 'A teacher recorded the score each student earned on a short quiz.', head: 'Quiz score', whoPl: 'students', ask: 'quiz score', lo: [3, 5] },
];

const freqTable = {
  id: 'psda-stats-freq-table',
  lesson: {
    title: 'Find the median or mean of data shown in a frequency table',
    idea: 'A frequency table lists each value and how many times it occurs, so the first step is to add the frequencies to learn how many data values there are. For the median, find the middle position (or the two middle positions) and see which value covers it. For the mean, multiply each value by its frequency, add, and divide by the count.',
    trap: 'Treating the frequencies as the data, for example finding the median of the frequency column, or dividing the sum of the values by the number of rows instead of by the total of the frequencies.',
  },
  skill: SK.stats,
  difficulty: 'medium',
  format: 'spr',
  make(r) {
    const S = pick(r, FREQ_SCENARIOS);
    const k = ri(r, 5, 7);
    const start = ri(r, S.lo[0], S.lo[1]);
    const vals = Array.from({ length: k }, (_, i) => start + i);
    const freqs = vals.map(() => ri(r, 1, 9));
    const N = sum(freqs);
    if (N < 15 || N > 38) reject();
    const stat = chance(r) ? 'median' : 'mean';
    const total = sum(vals.map((v, i) => v * freqs[i]));
    const at = (p) => {
      let c = 0;
      for (let i = 0; i < k; i += 1) { c += freqs[i]; if (p <= c) return vals[i]; }
      return fail('position out of range');
    };
    let sp;
    if (stat === 'median') {
      sp = spr(N % 2 ? 2 * at((N + 1) / 2) : at(N / 2) + at(N / 2 + 1), 2);
    } else {
      if ((10 * total) % N !== 0) reject();
      sp = spr(total, N);
    }
    const ans = sp.answerValue;
    // Positions each value occupies in the sorted data.
    let used = 0;
    const blocks = vals.map((v, i) => {
      const lo = used + 1;
      used += freqs[i];
      return `${v}: ${lo === used ? `position ${lo}` : `positions ${lo}-${used}`}`;
    });
    const list = vals.flatMap((v, i) => Array(freqs[i]).fill(v));
    let hand;
    if (stat === 'median') {
      const odd = N % 2 === 1;
      const p1 = odd ? (N + 1) / 2 : N / 2;
      const p2 = p1 + 1;
      hand = [
        `Add the frequencies to count the data values: $${freqs.join(' + ')} = ${N}$.`,
        odd
          ? `${N} is odd, so the median is the middle value, in position $\\frac{${N} + 1}{2} = ${p1}$ when the data are in order.`
          : `${N} is even, so the median is the average of the two middle values, in positions ${p1} and ${p2} when the data are in order.`,
        `In order, each value fills a block of positions: ${blocks.join('; ')}.`,
        odd
          ? `Position ${p1} falls in the block for ${at(p1)}, so the median is $${T(ans)}$.`
          : at(p1) === at(p2)
            ? `Positions ${p1} and ${p2} both fall in the block for ${at(p1)}, so the median is $${T(ans)}$.`
            : `Position ${p1} holds ${at(p1)} and position ${p2} holds ${at(p2)}, so the median is $\\frac{${at(p1)} + ${at(p2)}}{2} = ${T(ans)}$.`,
      ];
    } else {
      hand = [
        `Add the frequencies to count the data values: $${freqs.join(' + ')} = ${N}$.`,
        `Multiply each value by its frequency and add the products: $${vals.map((v, i) => `${v} \\cdot ${freqs[i]}`).join(' + ')} = ${total}$.`,
        `Divide the total by the number of data values: $\\frac{${total}}{${N}} = ${T(ans)}$.`,
        `So the mean is $${T(ans)}$.`,
      ];
    }
    return {
      prompt: `${S.frame} The table shows how many ${S.whoPl} had each value. What is the ${stat} ${S.ask}?`,
      table: {
        caption: `${S.head} for ${N} ${S.whoPl}`,
        headers: [S.head, `Number of ${S.whoPl}`],
        rows: vals.map((v, i) => [String(v), String(freqs[i])]),
      },
      explanation: stat === 'median'
        ? `Each frequency tells how many times its value appears, so the data set has $${freqs.join(' + ')} = ${N}$ values. The median is the middle value of the data in order: ${N % 2 ? `position ${(N + 1) / 2}` : `the average of positions ${N / 2} and ${N / 2 + 1}`}. Counting up through the table, ${blocks.join('; ')}. That puts the median at $${T(ans)}$. Do not take the median of the frequency column; the frequencies say how often, not what the values are. In Desmos, enter the data as a list with each value repeated and use median(L).`
        : `Each frequency tells how many times its value appears, so the data set has $${freqs.join(' + ')} = ${N}$ values. The sum of all the values is $${vals.map((v, i) => `${v} \\cdot ${freqs[i]}`).join(' + ')} = ${total}$. The mean is the sum divided by the number of values: $\\frac{${total}}{${N}} = ${T(ans)}$. Dividing by the number of rows would ignore how often each value occurs. In Desmos, enter the data as a list with each value repeated and use mean(L).`,
      ...sp,
      steps: {
        hand,
        desmos: [
          `Type the data as a list, repeating each value as many times as its frequency: $L = [${list.join(', ')}]$.`,
          `Check the count: type $\\text{length}(L)$. Desmos should show ${N}, the total of the frequencies.`,
          `Type $\\text{${stat}}(L)$ on a new line. Desmos shows $${T(ans)}$, which is the ${stat}.`,
        ],
      },
      _params: { vals, freqs, stat },
    };
  },
  check(q) {
    const rows = q.table.rows.map(([v, f]) => [Number(v), Number(f)]);
    const list = rows.flatMap(([v, f]) => Array(f).fill(v)).sort((a, b) => a - b);
    const n = list.length;
    const stat = /\bmedian\b/.test(q.prompt) ? 'median' : /\bmean\b/.test(q.prompt) ? 'mean' : fail('prompt names no statistic');
    const want = stat === 'median' ? (n % 2 ? list[(n - 1) / 2] : (list[n / 2 - 1] + list[n / 2]) / 2) : sum(list) / n;
    if (Math.abs(want - q.answerValue) > 1e-9) fail(`${stat} of the expanded list is ${want}`);
    const mt = /for (\d+) /.exec(q.table.caption);
    if (!mt || Number(mt[1]) !== n) fail('caption total does not match the frequencies');
  },
};

/* ------------------------------------------------------ percent change */

const CHANGE_SCENARIOS = [
  { lead: (o, n) => `A ski pass cost ${o} dollars last season and costs ${n} dollars this season.`, what: 'the cost of the ski pass from last season to this season' },
  { lead: (o, n) => `A town had ${o} thousand residents in 2010 and ${n} thousand residents in 2020.`, what: 'the population of the town from 2010 to 2020' },
  { lead: (o, n) => `A gym had ${o} members in January and ${n} members in July.`, what: 'the number of gym members from January to July' },
  { lead: (o, n) => `A plant was ${o} centimeters tall on Monday and ${n} centimeters tall on Friday.`, what: 'the height of the plant from Monday to Friday' },
  { lead: (o, n) => `A store sold ${o} bicycles in May and ${n} bicycles in June.`, what: 'the number of bicycles sold from May to June' },
];

const pctChange = {
  id: 'psda-pct-change',
  lesson: {
    title: 'Find a percent increase or decrease from an old and a new value',
    idea: 'Percent change tells how big a change is compared with where you started. Subtract the old value from the new value, divide by the old value, and multiply by 100. A positive result is an increase and a negative result is a decrease.',
    trap: 'Dividing by the new value instead of the old one. The base of a percent change is always the starting value, even for a decrease.',
  },
  skill: SK.pct,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const S = pick(r, CHANGE_SCENARIOS);
    const inc = chance(r);
    const d = pick(r, [5, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75]);
    const unit = 100 / gcd(d, 100);
    const O = unit * ri(r, Math.ceil(20 / unit), Math.floor(400 / unit));
    const N = (O * (inc ? 100 + d : 100 - d)) / 100;
    if (!Number.isInteger(N) || N === O) reject();
    const word = inc ? 'increase' : 'decrease';
    const other = inc ? 'decrease' : 'increase';
    const diff = Math.abs(N - O);
    const rel = Math.round((diff / N) * 1000) / 10;
    const txt = (x, w) => `${texNum(x)}% ${w}`;
    const key = txt(d, word);
    return {
      prompt: `${S.lead(O, N)} Which of the following describes the percent change in ${S.what}?`,
      explanation: `Percent change is the change divided by the starting (old) value, times 100. The change is $${N} - ${O} = ${N - O}$, and dividing by the old value gives $\\frac{${N - O}}{${O}} = ${T((N - O) / O)}$, which is ${inc ? d : -d}%. ${inc ? 'A positive result means an increase' : 'A negative result means a decrease'}, so the change is a ${d}% ${word}. Using the new value ${N} as the base is the common slip. In Desmos, type 100(${N} - ${O})/${O} and read the result.`,
      ...mc(r,
        { p: key, note: `Correct. The change is ${N - O} (from ${O} to ${N}), and ${diff} divided by the old value ${O} is ${T(d / 100)}, a ${d}% ${word}.` },
        [
          { p: txt(d, other), note: `Right size but wrong direction: ${N} is ${N > O ? 'greater' : 'less'} than ${O}, so the quantity ${inc ? 'increased' : 'decreased'}.` },
          { p: txt(inc ? 100 + d : 100 - d, word), note: `This is the new value as a percent of the old value (${N} is ${inc ? 100 + d : 100 - d}% of ${O}), not the percent change.` },
          { p: txt(diff, word), note: `${diff} is the actual change in the amount, not a percent of the starting value.` },
          { p: txt(rel, word), note: `Used the new value ${N} as the base instead of the old value ${O}; percent change always compares with the starting value.` },
        ]),
      steps: {
        hand: [
          `Percent change compares the change with the old (starting) value. The old value is ${O} and the new value is ${N}.`,
          `Find the change: $${N} - ${O} = ${N - O}$.`,
          `Divide the change by the old value: $\\frac{${N - O}}{${O}} = ${T((N - O) / O)}$.`,
          `Multiply by 100 to write it as a percent: $${T((N - O) / O)} \\cdot 100 = ${inc ? d : -d}$.`,
          `${inc ? 'A positive result' : 'A negative result'} means the amount ${inc ? 'increased' : 'decreased'}, so the change is a ${d}% ${word}.`,
        ],
        desmos: [
          `Type $100*(${N} - ${O})/${O}$ on a new line: the change over the old value, times 100.`,
          `Desmos shows $${inc ? d : -d}$. ${inc ? 'Positive means an increase' : 'The minus sign means a decrease'}, so the change is a ${d}% ${word}.`,
        ],
      },
      _params: { O, N },
    };
  },
  check(q) {
    const { O, N } = q._params;
    if (!q.prompt.includes(String(O)) || !q.prompt.includes(String(N))) fail('prompt is missing the old or new value');
    const pct = ((N - O) / O) * 100;
    const hits = q.choices.map((txt) => {
      const mt = /^(\d+(?:\.\d+)?)% (increase|decrease)$/.exec(txt);
      if (!mt) fail(`cannot parse ${txt}`);
      return Math.abs(Number(mt[1]) - Math.abs(pct)) < 1e-9 && mt[2] === (pct > 0 ? 'increase' : 'decrease');
    });
    if (hits.filter(Boolean).length !== 1 || !hits[q.answer]) fail('key is not the unique match');
  },
};

/* ---------------------------------------------- interpreting a best-fit line */

const FIT_SCENARIOS = [
  { pre: 'A teacher recorded the number of hours each of several students studied for an exam and the score each student earned.', x: 'the number of hours a student studied', y: 'the predicted exam score, in points', xOne: 'each additional hour studied', at0: 'a student has studied for 0 hours', at1: 'a student has studied for 1 hour', yShort: 'exam score', unit: 'points', a: [3, 4, 5, 6, 7, 8], b: [35, 70], xs: [1, 9], xt: 'Hours studied', yt: 'Exam score (points)', ax: { min: 0, max: 10, step: 1 } },
  { pre: 'A taxi company recorded the length of each of several rides and the fare charged for the ride.', x: 'the length of a ride, in miles', y: 'the predicted fare, in dollars', xOne: 'each additional mile', at0: 'a ride is 0 miles long', at1: 'a ride is 1 mile long', yShort: 'fare', unit: 'dollars', a: [1.5, 2, 2.5, 3, 3.5], b: [3, 8], xs: [1, 18], xt: 'Ride length (miles)', yt: 'Fare (dollars)', ax: { min: 0, max: 20, step: 2 } },
  { pre: 'A forester measured the age and the trunk diameter of several trees of the same species.', x: 'the age of a tree, in years', y: 'the predicted trunk diameter, in centimeters', xOne: 'each additional year of age', at0: 'a tree is 0 years old', at1: 'a tree is 1 year old', yShort: 'trunk diameter', unit: 'centimeters', a: [1.5, 2, 2.5, 3, 3.5], b: [2, 9], xs: [3, 30], xt: 'Age (years)', yt: 'Trunk diameter (cm)', ax: { min: 0, max: 35, step: 5 } },
  { pre: 'A student tracked the number of weeks a savings account had been open and the balance in the account.', x: 'the number of weeks the account has been open', y: 'the predicted account balance, in dollars', xOne: 'each additional week the account is open', at0: 'the account has been open for 0 weeks', at1: 'the account has been open for 1 week', yShort: 'account balance', unit: 'dollars', a: [15, 20, 25, 30, 35, 40], b: [40, 120], xs: [1, 19], xt: 'Weeks open', yt: 'Balance (dollars)', ax: { min: 0, max: 20, step: 2 } },
];

const fitInterpret = {
  id: 'psda-scatter-interpret',
  lesson: {
    title: 'Interpret the slope or y-intercept of a line of best fit in context',
    idea: 'In a line of best fit y = mx + b, the slope m is how much the predicted y changes for each 1-unit increase in x, and the y-intercept b is the predicted y when x is 0. Match the number to the right quantity, include the units, and use the word predicted, because the line is a model.',
    trap: 'Swapping the two: describing the intercept as a change for each unit of x, or the slope as the starting value. Also watch for choices that say every data point changes by exactly the slope.',
  },
  skill: SK.scatter,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const S = pick(r, FIT_SCENARIOS);
    const a = pick(r, S.a);
    const b = ri(r, S.b[0], S.b[1]);
    if (a === b) reject();
    const kind = chance(r) ? 'slope' : 'intercept';
    const up = (v) => `For ${S.xOne}, the predicted ${S.yShort} increases by ${T(v)} ${S.unit}.`;
    const atZero = (v) => `The predicted ${S.yShort} when ${S.at0} is ${T(v)} ${S.unit}.`;
    const keyText = kind === 'slope' ? up(a) : atZero(b);
    const built = kind === 'slope'
      ? mc(r,
        { p: keyText, note: `Correct. The slope is ${T(a)}: each 1-unit increase in $x$ raises the predicted $y$ by ${T(a)} ${S.unit}.` },
        [
          { p: up(b), note: `Used the intercept ${T(b)} as the change per unit; the intercept is the predicted value at $x = 0$, not the rate of change.` },
          { p: atZero(a), note: `Described the slope ${T(a)} as the predicted value at $x = 0$; that is what the intercept ${T(b)} means.` },
          { p: `For ${S.xOne}, the predicted ${S.yShort} decreases by ${T(a)} ${S.unit}.`, note: `Used the right number but the wrong direction; the slope ${T(a)} is positive, so the prediction increases.` },
          { p: `For ${S.xOne}, the predicted ${S.yShort} increases by ${T(a)}%.`, note: `The slope is measured in ${S.unit} per unit of $x$, not in percent.` },
          { p: `The ${S.yShort} of every data point increases by exactly ${T(a)} ${S.unit} for ${S.xOne}.`, note: 'The line only models the trend; individual data points do not each change by exactly the slope.' },
        ])
      : mc(r,
        { p: keyText, note: `Correct. The $y$-intercept ${T(b)} is the predicted value of $y$ when $x = 0$.` },
        [
          { p: up(b), note: `Treated the intercept ${T(b)} as the change per unit of $x$; that is the slope's job, and the slope here is ${T(a)}.` },
          { p: atZero(a), note: `Used the slope ${T(a)} as the starting value; the predicted value when $x = 0$ is the intercept ${T(b)}.` },
          { p: `The predicted ${S.yShort} when ${S.at1} is ${T(a + b)} ${S.unit}.`, note: 'This is the prediction at $x = 1$ (slope plus intercept), not at $x = 0$.' },
          { p: `For ${S.xOne}, the predicted ${S.yShort} decreases by ${T(b)} ${S.unit}.`, note: 'Mixed up the intercept with a rate of change and also reversed the direction.' },
        ]);
    const hand = kind === 'slope'
      ? [
        `In $y = ${lin(a, b)}$, the slope is $${T(a)}$ and the $y$-intercept is $${T(b)}$.`,
        `The slope is the change in $y$ for each 1-unit increase in $x$. Here $x$ is ${S.x} and $y$ is ${S.y}.`,
        `So for ${S.xOne}, the predicted ${S.yShort} changes by ${T(a)} ${S.unit}, and the sign is positive, so it increases.`,
        `Because the line is a model, the slope describes the predicted value, not what every data point does. The best interpretation is: ${keyText}`,
      ]
      : [
        `In $y = ${lin(a, b)}$, the slope is $${T(a)}$ and the $y$-intercept is $${T(b)}$.`,
        `The $y$-intercept is the value of $y$ when $x = 0$. Here $x$ is ${S.x} and $y$ is ${S.y}, and $x = 0$ means ${S.at0}.`,
        `So the predicted ${S.yShort} in that case is ${T(b)} ${S.unit}, which is the intercept.`,
        `The best interpretation is: ${keyText}`,
      ];
    const desmos = [
      `Type $y = ${lin(a, b)}$ on a new line. Desmos graphs the line; click it to see the gray dot at the $y$-intercept $(0, ${T(b)})$.${zoomHint(kind === 'slope' ? [[0, b], [1, a + b]] : [[0, b]], 'The dot', false)}`,
      kind === 'slope'
        ? `Type $x = 1$ on the next line and click where it crosses the line: Desmos shows $(1, ${T(a + b)})$. Moving 1 unit to the right raised $y$ from ${T(b)} to ${T(a + b)}, a change of $${T(a + b)} - ${T(b)} = ${T(a)}$, which is the slope.`
        : `Click the gray dot to read $(0, ${T(b)})$. The $y$-value ${T(b)} is the predicted ${S.yShort} when ${S.at0}.`,
    ];
    return {
      prompt: `${S.pre} The scatterplot shows the data and the line of best fit, $y = ${lin(a, b)}$, where $x$ is ${S.x} and $y$ is ${S.y}. Which of the following is the best interpretation of the ${kind === 'slope' ? 'slope' : '$y$-intercept'} of the line of best fit in this context?`,
      explanation: `In $y = ${lin(a, b)}$ the slope is $${T(a)}$ and the $y$-intercept is $${T(b)}$. The slope is the change in the predicted $y$ for each 1-unit increase in $x$, so it is ${T(a)} ${S.unit} for ${S.xOne}. The $y$-intercept is the predicted $y$ when $x = 0$, so it is ${T(b)} ${S.unit} when ${S.at0}. ${kind === 'slope' ? `The slope answers "how much for each extra unit?", so the right choice is "${keyText}"` : `The intercept answers "what is the starting value?", so the right choice is "${keyText}"`} Because the line is a model, the statement must say predicted. In Desmos, graph the line and click the gray dot at the $y$-intercept.`,
      ...built,
      steps: { hand, desmos },
      figure: scatterFigure(r, S, a, b),
      _params: { kind, a, b },
    };
  },
  check(q) {
    const eq = /y = (-?[\d.]+)x \+ ([\d.]+)/.exec(q.prompt);
    if (!eq) fail('cannot read the equation from the prompt');
    const a = Number(eq[1]);
    const b = Number(eq[2]);
    const kind = /slope/.test(q.prompt.split('Which of the following')[1] || '') ? 'slope' : 'intercept';
    const re = kind === 'slope'
      ? /^For .+, the predicted .+ increases by ([\d.]+) [a-z]+\.$/
      : /^The predicted .+ when .+ is ([\d.]+) [a-z]+\.$/;
    const want = kind === 'slope' ? a : b;
    const hits = q.choices.map((txt) => { const mt = re.exec(txt); return Boolean(mt) && Math.abs(Number(mt[1]) - want) < 1e-9; });
    if (hits.filter(Boolean).length !== 1 || !hits[q.answer]) fail(`key is not the unique ${kind} statement`);
  },
};

/* --------------------------------------------------- generalizing a sample */

const GENERALIZE = [
  { members: 'students', tail: 'at Jefferson High School', measure: 'the mean number of hours students spend on homework each week', result: (r) => `the sample mean was ${ri(r, 40, 120) / 10} hours`, wider: 'All high school students in the state', side: 'All students at the other high schools in the same district' },
  { members: 'adult patients', tail: 'at Riverside Clinic', measure: 'the mean resting heart rate of adult patients', result: (r) => `the sample mean was ${ri(r, 60, 80)} beats per minute`, wider: 'All adults in the state', side: 'All adult patients at the other clinics in the state' },
  { members: 'oak trees', tail: 'in Maple Park', measure: 'the mean trunk circumference of oak trees', result: (r) => `the sample mean was ${ri(r, 80, 140)} centimeters`, wider: 'All oak trees in the county', side: 'All maple trees in Maple Park' },
  { members: 'members', tail: 'of the Eastside gym', measure: 'the mean number of visits per month by gym members', result: (r) => `the sample mean was ${ri(r, 6, 14)} visits`, wider: 'All gym members in the city', side: 'All members of the other gyms in the city' },
];

const generalize = {
  id: 'psda-claims-generalize',
  lesson: {
    title: 'Decide which population a random sample can speak for',
    idea: 'A random sample lets you generalize to the group it was randomly selected from, and only to that group. Find the exact group the sample was drawn from in the problem, and choose the choice that names it. Larger groups that contain it, and similar groups next to it, were never part of the selection.',
    trap: 'Stretching the conclusion to a bigger or similar-sounding population that the sample was not drawn from. The size of the sample does not change which group it represents.',
  },
  skill: SK.claims,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const S = pick(r, GENERALIZE);
    const n = ri(r, 4, 40) * 10;
    const key = `All ${S.members} ${S.tail}`;
    const result = S.result(r);
    const low = (t) => t.replace(/^All /, 'all ');
    return {
      prompt: `A researcher wanted to estimate ${S.measure}. The researcher randomly selected ${n} ${S.members} ${S.tail} and found that ${result}. Which of the following is the largest population to which the results of the study can be reasonably generalized?`,
      explanation: `Results from a random sample can be generalized to the population the sample was randomly selected from. The researcher randomly selected the ${n} ${S.members} from one group: ${low(key)}. So the conclusion applies to that whole group. It does not extend to ${low(S.wider)} or to ${low(S.side)}, because those people or things had no chance of being selected. The sample of ${n} is a small piece of the group it represents, so the results are not limited to just those ${n}.`,
      ...mc(r,
        { p: key, note: `Correct. The sample was randomly selected from ${low(key)}, so the results apply to that whole group and no larger one.` },
        [
          { p: S.wider, note: 'Too broad: this population is larger than the group the sample was drawn from, and the rest of it had no chance of being selected.' },
          { p: S.side, note: 'A different group. It may seem similar, but none of its members could have been selected, so the results say nothing reliable about it.' },
          { p: `Only the ${n} ${S.members} in the sample`, note: 'Too narrow. A random sample represents the whole group it was drawn from, not just the people or things measured.' },
        ]),
      steps: {
        hand: [
          `A random sample lets you generalize to the group it was randomly selected from. The researcher selected ${n} ${S.members} ${S.tail}, so that group is ${low(key)}.`,
          `Nothing in the design involves ${low(S.wider)} or ${low(S.side)}. Their members could not have been selected, so the results cannot be extended to them.`,
          `The ${n} in the sample stand for the whole group, so the results are not limited to just those ${n}.`,
          `The largest population the results can be generalized to is: ${key}`,
        ],
        desmos: [],
      },
      _params: { n },
    };
  },
  check(q) {
    const mt = /randomly selected (\d+) (.+?) ((?:at|in|of) .+?) and found/.exec(q.prompt);
    if (!mt) fail('cannot read the sampled group from the prompt');
    const want = `All ${mt[2]} ${mt[3]}`;
    const hits = q.choices.map((c) => c === want);
    if (hits.filter(Boolean).length !== 1 || !hits[q.answer]) fail('key is not the group the sample was drawn from');
  },
};

/* --------------------------------------------- rates and density with units */

const rateUnits = {
  id: 'psda-ratio-density-units',
  lesson: {
    title: 'Solve rate and density problems that need a unit conversion',
    idea: 'Density (mass per volume), flow rate, and coverage are all rates. Write the rate with its units, then decide which units the answer needs. Convert before or after you multiply, using the conversion in the problem, and remember that areas and volumes need the conversion squared or cubed: 1 m = 100 cm means 1 square meter = 10,000 square centimeters.',
    trap: 'Converting a length with the one-dimensional factor when the quantity is an area or a volume, or forgetting one of the conversions entirely so the answer is off by a power of 10.',
  },
  skill: SK.ratio,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const kind = ri(r, 1, 3);
    const v = (val, note) => ({ t: texNum(Math.round(val * 1e6) / 1e6), v: Math.round(val * 1e6) / 1e6, note });
    const twoDec = (x) => Math.abs(x * 100 - Math.round(x * 100)) < 1e-9;
    // A wrong answer that would need a repeating decimal is left out (the key never needs one).
    const exact = (val, note) => Math.abs(val * 1e4 - Math.round(val * 1e4)) < 1e-6 && v(val, note);
    if (kind === 1) {
      const L = pick(r, [5, 10, 12, 20, 25, 40]);
      const W = pick(r, [5, 10, 12, 20, 25, 40]);
      const H = pick(r, [5, 10, 12, 20, 25, 40]);
      const D = pick(r, [2.5, 4, 5, 7.5, 8, 10]);
      const V = L * W * H;
      const grams = D * V;
      const kg = grams / 1000;
      if (!twoDec(kg) || kg < 0.5 || kg > 60) reject();
      return {
        prompt: `A solid block of metal is shaped like a rectangular prism that measures ${L} centimeters by ${W} centimeters by ${H} centimeters. The metal has a density of ${D} grams per cubic centimeter. What is the mass of the block, in kilograms? (1 kilogram = 1000 grams)`,
        explanation: `Density is mass per volume, so mass is density times volume. The volume is $${L} \\cdot ${W} \\cdot ${H} = ${V}$ cubic centimeters, so the mass is $${D} \\cdot ${V} = ${T(grams)}$ grams. The question asks for kilograms and 1 kilogram is 1000 grams, so divide: $\\frac{${T(grams)}}{1000} = ${T(kg)}$ kilograms. Leaving the answer in grams is the usual slip. In Desmos, type ${D}*${L}*${W}*${H}/1000.`,
        ...mc(r,
          { ...v(kg, `Correct. $${D} \\cdot ${V} = ${T(grams)}$ grams, and dividing by 1000 gives ${T(kg)} kilograms.`) },
          [
            v(grams, 'This is the mass in grams. The question asks for kilograms, so it must be divided by 1000.'),
            v(grams / 100, 'Divided by 100 instead of 1000; there are 1000 grams in a kilogram.'),
            v(grams / 1e6, 'Divided by 1,000,000, as if the volume also had to be converted; the density is already per cubic centimeter, so only grams need converting.'),
            v(V / 1000, 'Divided the volume by 1000 and forgot to multiply by the density.'),
            exact(V / D / 1000, `Divided the volume by the density (${V} / ${D} = ${T(V / D)}) instead of multiplying, then divided by 1000; mass is density times volume.`),
            v(grams * 1000, `Multiplied the ${T(grams)} grams by 1000 instead of dividing; a kilogram is larger than a gram, so there are fewer kilograms.`),
          ]),
        steps: {
          hand: [
            `Find the volume of the block: $${L} \\cdot ${W} \\cdot ${H} = ${V}$ cubic centimeters.`,
            `Mass is density times volume: $${D} \\cdot ${V} = ${T(grams)}$ grams.`,
            `The question asks for kilograms and 1 kilogram is 1000 grams, so divide by 1000: $\\frac{${T(grams)}}{1000} = ${T(kg)}$.`,
            `So the block has a mass of $${T(kg)}$ kilograms.`,
          ],
          desmos: [
            `Type $${D}*${L}*${W}*${H}/1000$ on a new line: density times the three side lengths, divided by 1000 to change grams to kilograms.`,
            `Desmos shows $${T(kg)}$, the mass in kilograms.`,
          ],
        },
        _params: { kind, L, W, H, D },
      };
    }
    if (kind === 2) {
      const L = ri(r, 2, 8);
      const W = ri(r, 2, 8);
      const H = ri(r, 2, 8);
      const rate = pick(r, [50, 75, 100, 120, 150, 200, 250, 300, 400, 500]);
      const V = L * W * H;
      const liters = V * 1000;
      const minutes = liters / rate;
      const hrs = minutes / 60;
      if (!twoDec(hrs) || hrs < 0.5 || hrs > 40) reject();
      return {
        prompt: `A rectangular water tank is ${L} meters long, ${W} meters wide, and ${H} meters deep. Water is pumped into the empty tank at a constant rate of ${rate} liters per minute. There are 1000 liters in 1 cubic meter. How many hours will it take to fill the tank completely?`,
        explanation: `First find how much the tank holds: $${L} \\cdot ${W} \\cdot ${H} = ${V}$ cubic meters, which is $${V} \\cdot 1000 = ${liters}$ liters. At ${rate} liters per minute it takes $\\frac{${liters}}{${rate}} = ${T(minutes)}$ minutes. The question asks for hours and 1 hour is 60 minutes, so divide: $\\frac{${T(minutes)}}{60} = ${T(hrs)}$ hours. Stopping at minutes, or skipping the cubic meters to liters conversion, are the common mistakes. In Desmos, type ${V}*1000/${rate * 60}.`,
        ...mc(r,
          { ...v(hrs, `Correct. The tank holds ${liters} liters, which takes ${T(minutes)} minutes, or ${T(hrs)} hours.`) },
          [
            v(minutes, 'This is the time in minutes. The question asks for hours, so divide by 60.'),
            v((V * 100) / rate / 60, 'Used 100 liters per cubic meter instead of 1000.'),
            v((liters * 60) / rate, 'Multiplied by 60 instead of dividing; converting minutes to hours means dividing by 60.'),
            v(V / rate / 60, 'Used the volume in cubic meters without converting to liters, so the units do not match the rate.'),
            exact(minutes / 3600, `Divided the ${T(minutes)} minutes by 3600, the number of seconds in an hour; minutes become hours by dividing by 60.`),
            exact((rate * 60) / liters, `Divided the ${rate * 60} liters pumped per hour by the ${liters} liters in the tank, which flips the rate; time is the volume divided by the rate.`),
            exact((liters * rate) / 60, `Multiplied the ${liters} liters by the rate of ${rate} liters per minute instead of dividing by it, then divided by 60.`),
          ]),
        steps: {
          hand: [
            `Find the volume of the tank: $${L} \\cdot ${W} \\cdot ${H} = ${V}$ cubic meters.`,
            `There are 1000 liters in 1 cubic meter, so the tank holds $${V} \\cdot 1000 = ${liters}$ liters.`,
            `At ${rate} liters per minute, filling it takes $\\frac{${liters}}{${rate}} = ${T(minutes)}$ minutes.`,
            `Convert to hours by dividing by 60: $\\frac{${T(minutes)}}{60} = ${T(hrs)}$. So it takes $${T(hrs)}$ hours to fill the tank.`,
          ],
          desmos: [
            `Type $${V}*1000/${rate * 60}$ on a new line: liters in the tank, divided by the liters pumped per hour (${rate} liters per minute times 60 minutes is ${rate * 60}).`,
            `Desmos shows $${T(hrs)}$, the time in hours.`,
          ],
        },
        _params: { kind, L, W, H, rate },
      };
    }
    const L = pick(r, [200, 250, 300, 400, 500, 600]);
    const W = pick(r, [200, 250, 300, 400, 500, 600]);
    const cover = pick(r, [2, 4, 5, 8, 10]);
    const area = (L * W) / 10000;
    const liters = area / cover;
    if (!twoDec(liters) || liters < 0.5 || liters > 40) reject();
    return {
      prompt: `A painter will cover a rectangular wall that is ${L} centimeters wide and ${W} centimeters tall. One liter of paint covers ${cover} square meters of wall. How many liters of paint are needed to cover the wall once? (1 meter = 100 centimeters)`,
      explanation: `The paint coverage is in square meters, so first find the wall's area in square meters. The area is $${L} \\cdot ${W} = ${L * W}$ square centimeters. Because 1 meter = 100 centimeters, 1 square meter = $100 \\cdot 100 = 10000$ square centimeters, so the area is $\\frac{${L * W}}{10000} = ${T(area)}$ square meters. Each liter covers ${cover} square meters, so the paint needed is $\\frac{${T(area)}}{${cover}} = ${T(liters)}$ liters. Using 100 instead of 10000 forgets that area is squared. In Desmos, type ${L}*${W}/10000 and then divide the result by ${cover}.`,
      ...mc(r,
        { ...v(liters, `Correct. The wall is ${T(area)} square meters, and ${T(area)} divided by ${cover} is ${T(liters)} liters.`) },
        [
          v((L * W) / 100 / cover, 'Converted square centimeters to square meters with 100, but an area needs the factor squared: 1 square meter is 10000 square centimeters.'),
          v((L * W) / cover, 'Forgot to convert the area from square centimeters to square meters.'),
          v(area * cover, 'Multiplied by the coverage instead of dividing; the wall needs fewer liters when each liter covers more.'),
          v(area, 'Found the area in square meters but did not divide by the coverage of one liter.'),
          v((L * W) / 1e6 / cover, 'Divided by 1,000,000 (100 cubed), the factor for cubic units; square centimeters become square meters by dividing by 100 squared, or 10,000.'),
          exact(cover / area, `Divided the coverage ${cover} by the area ${T(area)} instead of dividing the area by the coverage.`),
        ]),
      steps: {
        hand: [
          `Find the area of the wall: $${L} \\cdot ${W} = ${L * W}$ square centimeters.`,
          `1 meter = 100 centimeters, so 1 square meter = $100 \\cdot 100 = 10000$ square centimeters. The area is $\\frac{${L * W}}{10000} = ${T(area)}$ square meters.`,
          `Each liter covers ${cover} square meters, so divide: $\\frac{${T(area)}}{${cover}} = ${T(liters)}$.`,
          `So the painter needs $${T(liters)}$ liters of paint.`,
        ],
        desmos: [
          `Type $A = ${L}*${W}/10000$ on a new line. Desmos shows $${T(area)}$, the area in square meters.`,
          `Type $A/${cover}$ on the next line. Desmos shows $${T(liters)}$, the number of liters.`,
        ],
      },
      _params: { kind, L, W, cover },
    };
  },
  check(q, h) {
    const p = q._params;
    let want;
    if (p.kind === 1) want = (p.L * p.W * p.H) * (p.D / 1000); // kilograms per cubic centimeter times volume
    else if (p.kind === 2) want = (p.L * p.W * p.H) / ((p.rate * 60) / 1000); // cubic meters per hour
    else want = ((p.L / 100) * (p.W / 100)) / p.cover; // each side in meters first
    q.choices.forEach((txt, i) => {
      if (h.approx(h.numOf(txt), want) !== (i === q.answer)) fail(`choice ${i} ${txt} vs ${want}`);
    });
  },
};

/* ----------------------------------- choosing a model from a scatterplot */

/** Least-squares slope and intercept of [[x, y], ...]. */
function leastSquares(pts) {
  const n = pts.length;
  const mx = sum(pts.map(([x]) => x)) / n;
  const my = sum(pts.map(([, y]) => y)) / n;
  const sxy = sum(pts.map(([x, y]) => (x - mx) * (y - my)));
  const sxx = sum(pts.map(([x]) => (x - mx) ** 2));
  const m = sxy / sxx;
  return { m, b: my - m * mx };
}

const MODEL_SLOPES = [0.5, 0.8, 1.2, 1.5, 2, 2.4, 3];

const modelFromPlot = {
  id: 'psda-scatter-model-from-plot',
  lesson: {
    title: 'Pick the linear model that matches a scatterplot',
    idea: 'Read two things from the picture. Do the points rise or fall from left to right? That gives the sign of the slope. If you follow the trend back to $x = 0$, does it meet the $y$-axis above or below the $x$-axis? That gives the sign of the $y$-intercept. In $y = mx + b$, $m$ is the slope and $b$ is the $y$-intercept, and the right model matches both signs.',
    trap: 'Checking only the slope and ignoring the intercept, or calling a falling trend positive because the $y$-values are large numbers.',
  },
  skill: SK.scatter,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const m = pick(r, MODEL_SLOPES) * (chance(r) ? 1 : -1);
    const span = Math.abs(m) * 10;
    const c = Math.max(2, Math.round(span * (0.3 + 0.5 * r()))) * (chance(r) ? 1 : -1);
    const S = { xs: [0.4, 9.6], ax: { min: 0, max: 10, step: 1 } };
    const sd = span * 0.05 + 0.2;
    const pts = [];
    for (let i = 0; i < 12; i += 1) {
      const x = round1(S.xs[0] + ((S.xs[1] - S.xs[0]) * (i + r())) / 12);
      pts.push([x, round1(m * x + c + (r() + r() + r() - 1.5) * 2 * sd)]);
    }
    const fit = leastSquares(pts);
    if (Math.sign(fit.m) !== Math.sign(m) || Math.sign(fit.b) !== Math.sign(c) || Math.abs(fit.b) < span * 0.15) reject();
    const eq = (mm, cc) => `y = ${lin(mm, cc)}`;
    const rises = m > 0;
    const above = c > 0;
    const keyEq = eq(m, c);
    const lo = Math.min(...pts.map(([, y]) => y), c);
    const hi = Math.max(...pts.map(([, y]) => y), c);
    const figure = {
      type: 'graph',
      alt: `Scatterplot of 12 points for x from 0 to 10. Going from left to right, the y-values go from about ${Math.round(pts[0][1])} to about ${Math.round(pts[11][1])}.`,
      x: { min: 0, max: 10, step: 1 },
      y: yAxisFor([lo, hi, 0]),
      scatter: pts,
    };
    if (figure.y.min > 0) figure.y.min = 0;
    if (figure.y.max < 0) figure.y.max = 0;
    const slopeWord = rises ? 'positive' : 'negative';
    const intWord = above ? 'positive' : 'negative';
    return {
      prompt: 'The scatterplot shows the relationship between two variables, $x$ and $y$. Which of the following equations is the most appropriate linear model for the data shown?',
      explanation: `The points ${rises ? 'rise' : 'fall'} from left to right, so the slope of the model must be ${slopeWord}. Following the trend back to $x = 0$, it meets the $y$-axis ${above ? 'above' : 'below'} the $x$-axis, near $y = ${c}$, so the $y$-intercept must be ${intWord}. In $y = mx + b$ the slope is $m$ and the $y$-intercept is $b$, so the model is $${keyEq}$. Each wrong choice gets at least one of the two signs wrong. In Desmos you can type each choice and see which line runs through the middle of the points.`,
      ...mc(r,
        { t: keyEq, note: `Correct. A ${slopeWord} slope (the points ${rises ? 'rise' : 'fall'}) and a ${intWord} $y$-intercept (the trend meets the $y$-axis ${above ? 'above' : 'below'} the $x$-axis).` },
        [
          { t: eq(-m, c), note: `This has the right intercept but a ${rises ? 'negative' : 'positive'} slope; the points ${rises ? 'rise' : 'fall'}, so the slope is ${slopeWord}.` },
          { t: eq(m, -c), note: `This has the right slope but a ${above ? 'negative' : 'positive'} $y$-intercept; the trend meets the $y$-axis ${above ? 'above' : 'below'} the $x$-axis.` },
          { t: eq(-m, -c), note: 'Both signs are reversed: check the direction of the trend and where it meets the $y$-axis.' },
        ]),
      steps: {
        hand: [
          `Look at the direction: as $x$ increases, the points ${rises ? 'rise' : 'fall'}, so the slope of the model is ${slopeWord}.`,
          `Follow the trend back to $x = 0$. It meets the $y$-axis ${above ? 'above' : 'below'} the $x$-axis, near $y = ${c}$, so the $y$-intercept is ${intWord}.`,
          `In $y = mx + b$, $m$ is the slope and $b$ is the $y$-intercept, so $m$ must be ${slopeWord} and $b$ must be ${intWord}.`,
          `Only one choice has both signs right: $${keyEq}$.`,
        ],
        desmos: [
          'Type the four choices on lines 1 to 4. Desmos draws each one as a line.',
          `Keep the lines that ${rises ? 'rise' : 'fall'} from left to right, like the points do.`,
          `Of those, keep the one that crosses the $y$-axis ${above ? 'above' : 'below'} the $x$-axis: $${keyEq}$.`,
        ],
      },
      figure,
      _params: { m, c },
    };
  },
  check(q, h) {
    const fit = leastSquares(q.figure.scatter);
    const hits = q.choices.map((txt) => {
      const e = txt.replace(/\$/g, '');
      const b0 = h.yOfX(e, 0);
      const slope = h.yOfX(e, 1) - b0;
      return Math.sign(slope) === Math.sign(fit.m) && Math.sign(b0) === Math.sign(fit.b);
    });
    if (hits.filter(Boolean).length !== 1 || !hits[q.answer]) fail(`sign match ${hits}`);
  },
};

export const DATA = [
  unitsConvert, recipeProportion, rateUnits,
  pctReverse, pctChain, pctReverseChain, pctChange,
  meanAdd, statsChange, freqTable,
  scatterPredict, scatterResidual, fitInterpret, modelFromPlot,
  probSimple, twoWayMc, twoWaySpr,
  moeInterpret, moeSampleSize,
  claimsDesign, generalize,
];
