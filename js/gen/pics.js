/**
 * Helpers for the "Picture it" sketches (`steps.figure`) that some templates
 * attach to their worked solution. Everything here returns plain JSON for
 * js/figure.js, so a question can still be rebuilt from its seed.
 */

/** A round step (1, 2, 2.5 or 5 times a power of ten) that splits `span` into about `parts` pieces. */
export function niceStep(span, parts = 8, mults = [1, 2, 2.5, 5, 10]) {
  const raw = span / parts;
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of mults) if (m * p >= raw - 1e-9) return m * p;
  return 10 * p;
}

/**
 * An axis covering lo..hi with a margin and a round step (1, 2 or 5 times a
 * power of ten, so whole-number answers land on numbered ticks). If 0 is
 * close to the range it is pulled in, so the other axis shows.
 */
export function axisFor(lo, hi, { pad = 0.12, parts = 8 } = {}) {
  let a = Math.min(lo, hi);
  let b = Math.max(lo, hi);
  if (b - a < 1) { a -= 0.5; b += 0.5; }
  if (a > 0 && a < (b - a) * 0.6) a = 0;
  if (b < 0 && -b < (b - a) * 0.6) b = 0;
  const span = b - a;
  a -= span * pad;
  b += span * pad;
  const step = niceStep(b - a, parts, [1, 2, 5, 10]);
  return { min: Math.floor(a / step + 1e-9) * step, max: Math.ceil(b / step - 1e-9) * step, step };
}

/**
 * The same units on both axes (so slopes and right angles look right),
 * covering every point and the origin with `pad` units to spare.
 */
export function squareWindow(points, { pad = 3, min = 10 } = {}) {
  const xs = [0, ...points.map((p) => p[0])];
  const ys = [0, ...points.map((p) => p[1])];
  const x0 = Math.min(...xs) - pad;
  const x1 = Math.max(...xs) + pad;
  const y0 = Math.min(...ys) - pad;
  const y1 = Math.max(...ys) + pad;
  const span = Math.max(x1 - x0, y1 - y0, min);
  const step = span <= 16 ? 1 : span <= 32 ? 2 : span <= 80 ? 5 : 10;
  const fit = (a, b) => {
    const lo = Math.floor(((a + b) / 2 - span / 2) / step) * step;
    let hi = lo + Math.ceil(span / step) * step;
    while (hi < b) hi += step;
    return { min: lo, max: hi, step };
  };
  return { x: fit(x0, x1), y: fit(y0, y1) };
}

/** A number written with a real minus sign, for figure labels. */
export const neg = (v) => String(v).replace(/-/g, '−');

/** "(2, −3)" */
export const ptLabel = (x, y) => `(${neg(x)}, ${neg(y)})`;

/** The line Ax + By = C as a graph `lines` entry: { m, b } or { x }. */
export function lineOfABC([A, B, C]) {
  return B === 0 ? { x: C / A } : { m: -A / B, b: C / B };
}
