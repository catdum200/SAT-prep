/**
 * Shared helpers for the procedural question generators.
 *
 * Everything here is pure (no DOM, no globals) so the generators run under
 * Node for testing exactly as they do in the browser.
 *
 * Conventions
 * - A template's `make(r)` may call `reject()` at any point (a degenerate
 *   draw, a choice set that cannot be made distinct). The wrapper in index.js
 *   simply draws again from the same seeded stream, so output stays
 *   deterministic for a given seed.
 * - Only LaTeX that js/mathtext.js renders is produced: \frac \sqrt ^ _ \pi
 *   \le \ge \ne \cdot \times \circ \theta \text \left \right \sin \cos \tan.
 */

export class Reject extends Error {}
export const reject = (why = 'retry') => { throw new Reject(why); };

/* ------------------------------------------------------------------- rng */

export const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
export const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
export const chance = (r, p = 0.5) => r() < p;

/** Non-zero integer in [a, b]. */
export function nz(r, a, b) {
  for (let i = 0; i < 40; i += 1) {
    const v = ri(r, a, b);
    if (v !== 0) return v;
  }
  return reject('nz');
}

export function shuffle(r, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ------------------------------------------------------------ arithmetic */

export const gcd = (a, b) => {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};
export const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);

/** Reduced rational {n, d} with d > 0. */
export function Q(n, d = 1) {
  if (d === 0) return reject('div0');
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
}
export const qv = (q) => q.n / q.d;
export const qadd = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
export const qsub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
export const qmul = (a, b) => Q(a.n * b.n, a.d * b.d);
export const qdiv = (a, b) => Q(a.n * b.d, a.d * b.n);
export const qneg = (a) => Q(-a.n, a.d);
export const qint = (a) => a.d === 1;

/* -------------------------------------------------------------------- tex */

export const m = (s) => `$${s}$`;

/** Decimal rendering with trailing zeros trimmed. */
export function texNum(x) {
  if (Number.isInteger(x)) return String(x);
  return String(Math.round(x * 1e6) / 1e6);
}

/**
 * The label CB Desmos shows on a clicked grey point: 5 decimal places at every zoom,
 * e.g. (-1.16667, -4.08333) and (0.06667, 2).
 */
export function desmosPoint(x) {
  return texNum(Math.round(x * 1e5) / 1e5);
}

/**
 * A value in CB Desmos's regression panel: the longer of 6 significant figures and
 * 5 decimal places, e.g. 0.0666667, 0.666667, 2.33333, -133.33333.
 */
export function desmosRegression(x) {
  if (x === 0 || Number.isInteger(x)) return String(x);
  const places = Math.max(5, 5 - Math.floor(Math.log10(Math.abs(x))));
  return String(Number(x.toFixed(places)));
}

/**
 * Desmos steps that let the calculator solve an equation with one answer. With
 * ~ for the equals sign and a subscript on the unknown, Desmos fits the value
 * that makes the two sides equal and prints it under the line, so nothing has
 * to be rearranged or found on a graph. Only for one-answer equations: given a
 * quadratic it reports one solution and says nothing about the other.
 */
export function solverSteps(left, right, value) {
  const named = (side) => String(side).replace(/x/g, 'x_1');
  const shown = desmosRegression(value);
  const arrow = /\\frac|\^/.test(`${left}${right}`) ? ' Press the right arrow to leave a fraction or an exponent.' : '';
  return [
    `Type $${named(left)} \\sim ${named(right)}$ on line 1. Type x1 for $x_1$, and ~ (Shift and the key left of 1) in place of the equals sign.${arrow}`,
    `Desmos solves it: under the line it shows $x_1 ${Number(shown) === value ? '=' : '\\approx'} ${shown}$.`,
  ];
}

/** Reduced fraction as tex: 3, -3, \frac{3}{4}, -\frac{3}{4}. */
export function texQ(q) {
  if (q.d === 1) return String(q.n);
  return `${q.n < 0 ? '-' : ''}\\frac{${Math.abs(q.n)}}{${q.d}}`;
}

/** Unreduced fraction (used when the counts themselves matter). */
export const texFrac = (n, d) => `\\frac{${n}}{${d}}`;

/** Coefficient times monomial: coef 1 / -1 drop the 1. mono '' means constant. */
function termStr(c, mono) {
  const a = Math.abs(c);
  if (mono === '') return texNum(a);
  return (a === 1 ? '' : texNum(a)) + mono;
}

/** Sum of [coef, mono] terms, e.g. poly([[3,'x'],[-5,'']]) -> "3x - 5". Zero terms vanish. */
export function poly(terms) {
  let out = '';
  for (const [c, mono] of terms) {
    if (c === 0) continue;
    const body = termStr(c, mono);
    if (out === '') out = (c < 0 ? '-' : '') + body;
    else out += (c < 0 ? ' - ' : ' + ') + body;
  }
  return out || '0';
}

export const lin = (a, b, v = 'x') => poly([[a, v], [b, '']]);

/** Slope-intercept line with rational slope and integer intercept. */
export function lineQ(mq, b) {
  let slope;
  if (mq.n === 0) slope = '';
  else if (mq.d === 1) slope = (mq.n === 1 ? '' : mq.n === -1 ? '-' : String(mq.n)) + 'x';
  else slope = `${mq.n < 0 ? '-' : ''}\\frac{${Math.abs(mq.n)}}{${mq.d}}x`;
  let out = 'y = ' + slope;
  if (slope === '') out += String(b);
  else if (b !== 0) out += (b < 0 ? ' - ' : ' + ') + Math.abs(b);
  return out;
}

/** Coefficient of pi: 3 -> 3\pi, 1 -> \pi, 5/2 -> \frac{5}{2}\pi. */
export function texPi(q) {
  if (q.n === 0) return '0';
  if (q.d === 1 && q.n === 1) return '\\pi';
  if (q.d === 1 && q.n === -1) return '-\\pi';
  return `${texQ(q)}\\pi`;
}

export const sgnStr = (n) => (n < 0 ? ` - ${-n}` : ` + ${n}`);

/* ---------------------------------------------------------- choice builders */

const show = (c) => (c.p !== undefined ? c.p : `$${c.t}$`);

/**
 * Which slot (0-3, A-D) the key should take in a sorted numeric choice set,
 * or null for any slot the distractors allow (picked at random). index.js
 * sets it around each question it builds.
 */
let keySlot = null;
export function setKeySlot(slot) {
  keySlot = slot === null || slot === undefined ? null : slot;
}

/**
 * Builds the four choices.
 *
 * key / wrongs: { t | p, v?, note }. `t` is tex (wrapped in $...$ for display),
 * `p` is prose shown as-is, `v` is the numeric value if there is one, `note`
 * explains the choice. `wrongs` may hold more than 3 candidates (and falsy
 * entries): duplicates of the key or of each other, by display text or by
 * numeric value, are skipped, and 3 of the survivors are kept at random so the
 * error types vary from seed to seed.
 *
 * When every choice has a numeric `v` they are listed in ascending order, as
 * on the SAT. The key's place in that order is then set by picking how many
 * distractors sit below it: build() in index.js asks for a slot (A-D) once
 * per seed, and a draw whose distractors cannot fill that slot is rejected and
 * drawn again. So each template needs plausible wrong answers on both sides of
 * the key, or its answer letter becomes predictable (gen.test checks this).
 * Other choice sets are shuffled.
 */
export function mc(r, key, wrongs) {
  const seenText = new Set([show(key)]);
  const seenVal = key.v !== undefined ? [key.v] : [];
  const chosen = [];

  // Prefer distractors of the same kind as the key (integer vs non-integer),
  // so the one odd-looking choice does not give the answer away.
  const kind = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? 'int' : 'frac');
  const pool = shuffle(r, wrongs.filter(Boolean));
  const alike = (w) => key.v === undefined || w.v === undefined || kind(w.v) === kind(key.v);
  const ordered = [...pool.filter(alike), ...pool.filter((w) => !alike(w))];

  // Every usable distractor, best first (not just the first three).
  for (const w of ordered) {
    const s = show(w);
    if (seenText.has(s)) continue;
    if (w.v !== undefined) {
      if (!Number.isFinite(w.v)) continue;
      if (seenVal.some((x) => Math.abs(x - w.v) < 1e-9)) continue;
      seenVal.push(w.v);
    }
    seenText.add(s);
    chosen.push(w);
  }
  const numbered = key.v !== undefined ? chosen.filter((w) => w.v !== undefined) : [];
  const numeric = numbered.length >= 3;
  let items;
  let slots = null;
  if (numeric) {
    const below = numbered.filter((w) => w.v < key.v);
    const above = numbered.filter((w) => w.v > key.v);
    slots = [0, 1, 2, 3].map((k) => below.length >= k && above.length >= 3 - k);
    let k = keySlot;
    if (k === null) {
      const open = [0, 1, 2, 3].filter((i) => slots[i]);
      k = open[Math.floor(r() * open.length)];
    } else if (!slots[k]) {
      reject('distractors cannot put the key in the requested slot');
    }
    items = [...below.slice(0, k), { ...key, isKey: true }, ...above.slice(0, 3 - k)].sort((a, b) => a.v - b.v);
  } else {
    if (chosen.length < 3) reject('too few distinct distractors');
    items = shuffle(r, [{ ...key, isKey: true }, ...chosen.slice(0, 3)]);
  }

  const out = {
    format: 'mc',
    choices: items.map(show),
    answer: items.findIndex((c) => c.isKey),
    distractorNotes: items.map((c) => c.note),
  };
  if (numeric) {
    out._sortedNumeric = true;
    out._slots = slots;
  }
  return out;
}

/**
 * Student-produced response fields for the exact value n/d.
 * Lists the integer, or the reduced fraction plus every decimal form that fits
 * the Bluebook entry width (5 characters, 6 with a minus sign).
 */
export function spr(n, d = 1) {
  const q = Q(n, d);
  const value = q.n / q.d;
  const limit = value < 0 ? 6 : 5;
  const acc = [];
  const add = (s) => { if (s.length <= limit && !acc.includes(s)) acc.push(s); };
  const bare = (s) => s.replace(/^(-?)0\./, '$1.');

  if (q.d === 1) {
    add(String(q.n));
  } else {
    add(`${q.n}/${q.d}`);
    let den = q.d;
    while (den % 2 === 0) den /= 2;
    while (den % 5 === 0) den /= 5;
    if (den === 1) {
      const s = String(value);
      add(s);
      add(bare(s));
    } else {
      for (const k of [3, 4]) {
        const f = 10 ** k;
        const trunc = (Math.sign(value) * Math.trunc(Math.abs(value) * f) / f).toFixed(k);
        const rnd = value.toFixed(k);
        for (const s of [trunc, rnd]) { add(s); add(bare(s)); }
      }
    }
  }
  if (!acc.length) reject('answer does not fit the grid-in');
  // A clean answer can be entered exactly: an integer, a fraction that fits, or a terminating decimal.
  const exact = acc.some((s) => (s.includes('/') ? true : Math.abs(Number(s) - value) < 1e-12));
  if (!exact) reject('answer cannot be entered exactly');
  return { format: 'spr', acceptedAnswers: acc, answerValue: value };
}

/**
 * Desmos (the College Board page the app embeds) opens on x from -10 to 10;
 * the y-range follows the panel's shape (-9.375 to 9.375 on a square-ish
 * panel). Each click of its zoom-out button doubles both ranges, and the
 * wrench menu has editable axis ranges. For a Desmos step that has the student
 * look at, type or click points, zoomHint returns a sentence that gets those
 * points on screen, or '' when they are all inside the starting view.
 */
const NICE = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
function niceUp(v) {
  const p = 10 ** Math.floor(Math.log10(v));
  return NICE.find((m) => m * p >= v - 1e-9) * p;
}
function axisRange(vals, letter) {
  const hi = Math.max(0, ...vals);
  const lo = Math.min(0, ...vals);
  let top = hi > 0 ? niceUp(hi * 1.25) : 0;
  let bottom = lo < 0 ? -niceUp(-lo * 1.25) : 0;
  if (!top) top = niceUp(-bottom / 10);
  if (!bottom) bottom = -niceUp(top / 10);
  return `${texNum(bottom)} \\le ${letter} \\le ${texNum(top)}`;
}
export function zoomHint(points, subject = 'It', plural = points.length > 1) {
  const need = Math.max(...points.map(([x, y]) => Math.max(Math.abs(x) / 9.5, Math.abs(y) / 9)));
  if (need <= 1) return '';
  const clicks = Math.ceil(Math.log2(need));
  const pronoun = plural ? 'them' : 'it';
  if (clicks <= 2) {
    return ` ${subject} may be off the screen at first: click the − button at the top right of the graph to zoom out until you see ${pronoun} (about ${clicks === 1 ? 'one click' : 'two clicks'}; each click doubles the view).`;
  }
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const ranges = [];
  if (xs.some((x) => Math.abs(x) > 9.5)) ranges.push(axisRange(xs, 'x'));
  if (ys.some((y) => Math.abs(y) > 9)) ranges.push(axisRange(ys, 'y'));
  return ` ${subject} ${plural ? 'are' : 'is'} far off the screen at first, so click the wrench at the top right of the graph and type the axis range${ranges.length > 1 ? 's' : ''} $${ranges.join('$ and $')}$.`;
}

/**
 * Desmos step text for the slider Desmos made for `name` when the student
 * clicked "add slider": it starts at 1 with range -10 to 10 and no step, so
 * dragging lands on long decimals. Clicking a number at either end opens
 * "min <= k <= max  Step:"; a step of 1 lands on whole numbers. When `value`
 * (a whole number) lies outside -10 to 10, the text says what a student would
 * see without knowing the answer: the slider runs out at that end first.
 */
export function sliderSetup(name, value) {
  const base = `Click the number at either end of the slider to open its settings, and type $1$ in the Step box so $${name}$ moves in whole numbers.`;
  if (Math.abs(value) <= 10) return base;
  const end = value < 0 ? -10 : 10;
  const wider = Math.sign(value) * niceUp(Math.abs(value) * 1.25);
  return `${base} The slider stops at $${end}$; if the graphs have not lined up by then, change that end to $${texNum(wider)}$.`;
}

/** Joins sentences, dropping falsy entries. */
export const prose = (...parts) => parts.filter(Boolean).join(' ');
