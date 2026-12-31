/**
 * Geometry and Trigonometry templates. See algebra.js for the template
 * contract.
 */

import {
  reject, ri, pick, nz, chance, gcd, Q, qv, texNum, texQ, texPi, poly, lin, sgnStr, mc, spr, zoomHint, solverSteps,
} from './core.js';

const SK = {
  area: 'Area and volume',
  lines: 'Lines, angles, and triangles',
  trig: 'Right triangles and trigonometry',
  circles: 'Circles',
};

const fail = (msg) => { throw new Error(msg); };
const rat = (n, d, note) => {
  const q = Q(n, d);
  return { t: texQ(q), v: qv(q), note };
};
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];

/* ----------------------------------------------------------- step helpers */

/** Decimal rounded to 4 places, for "Desmos shows about ..." steps. */
const dec = (x) => texNum(Math.round(x * 1e4) / 1e4);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------------------------------------------------------------- figures */
// Question figures and "Picture it" sketches, as plain JSON specs for
// js/figure.js. They never call the random generator, so adding one does not
// change which question a seed produces. Coordinates are rounded so the spec
// stays small and stable.

const rd = (v) => Math.round(v * 1000) / 1000;
const xy = (x, y) => [rd(x), rd(y)];
const toRad = (deg) => (deg * Math.PI) / 180;
const polar = (len, deg, at = [0, 0]) => xy(at[0] + len * Math.cos(toRad(deg)), at[1] + len * Math.sin(toRad(deg)));
/** TeX from lin(), poly() or Rtex() as figure text: Unicode roots and minus signs. */
const uni = (tex) => String(tex).replace(/\\sqrt\{(\d+)\}/g, '√$1').replace(/-/g, '−');
/** An angle measure written with x, as a label: "3x°" or "(3x + 10)°". */
const degText = (tex) => (/\s/.test(tex) ? `(${uni(tex)})°` : `${uni(tex)}°`);

/**
 * The angles to draw a triangle with: the real ones, unless one is too thin
 * to read. Then thin angles are widened to `min`, the room is taken from the
 * others in proportion, and `exact` is false so the figure says it is not
 * drawn to scale.
 */
function drawAngles(angles, min = 18) {
  if (angles.every((a) => a >= min)) return { angles, exact: true };
  const need = angles.reduce((s, a) => s + Math.max(0, min - a), 0);
  const spare = angles.reduce((s, a) => s + Math.max(0, a - min), 0);
  return { angles: angles.map((a) => (a < min ? min : a - (need * (a - min)) / spare)), exact: false };
}

/** Third vertex of a triangle on base a→b, with angle ta at a and tb at b, to the left of a→b. */
function apexOf(a, b, ta, tb) {
  const base = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const side = (base * Math.sin(toRad(tb))) / Math.sin(toRad(ta + tb));
  return polar(side, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + ta, a);
}

/** Points along an ellipse from angle d0 to d1 (degrees), n pieces. */
const ellipsePts = (cx, cy, rx, ry, d0, d1, n) => Array.from({ length: n + 1 }, (_, i) => {
  const t = toRad(d0 + ((d1 - d0) * i) / n);
  return xy(cx + rx * Math.cos(t), cy + ry * Math.sin(t));
});
/** Segments joining consecutive points. */
const chain = (list, dashed = false) => list.slice(1).map((p, i) => (dashed ? { from: list[i], to: p, dashed } : { from: list[i], to: p }));

/**
 * Pixels per unit that figure.js gives a geom figure spanning these points
 * (300 wide, at most 250 high, 30 of padding on each side).
 */
function pxPerUnit(list) {
  const xs = list.map((p) => p[0]);
  const ys = list.map((p) => p[1]);
  const dx = Math.max(...xs) - Math.min(...xs);
  const dy = Math.max(...ys) - Math.min(...ys);
  return Math.min(dx > 0 ? 240 / dx : Infinity, dy > 0 ? 190 / dy : Infinity);
}

/** A length label beside the middle of segment a-b, on the side away from the point `away`. */
function sideText(a, b, text, away, gap = 4) {
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let nx = a[1] - b[1];
  let ny = b[0] - a[0];
  if (nx * (away[0] - mid[0]) + ny * (away[1] - mid[1]) > 0) { nx = -nx; ny = -ny; }
  const len = Math.hypot(nx, ny) || 1;
  return { at: xy(mid[0], mid[1]), text, dir: [rd(nx / len), rd(ny / len)], gap };
}

/** The box, in px, that figure.js reserves for a label (its own width estimate). */
function labelSize(text) {
  const t = String(text);
  const size = /^[A-Za-z][′']?$|^[a-z]°$/.test(t) ? 15 : 13;
  const w = [...t].reduce((sum, ch) => sum + (/[0-9]/.test(ch) ? 7.3 : /[A-Z]/.test(ch) ? 8.7 : /[a-z]/.test(ch) ? 6.9
    : ch === ' ' ? 3.6 : /[°′'.,:]/.test(ch) ? 4 : 8), 0);
  return [(w * size) / 13 + 2, size * 1.18];
}

const ptBox = (p, b) => Math.hypot(Math.max(b.x0 - p[0], 0, p[0] - b.x1), Math.max(b.y0 - p[1], 0, p[1] - b.y1));
const boxBox = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));

/** Distance from segment a-b to an axis-aligned box (0 when they meet). */
function segBox(a, b, box) {
  const d = [b[0] - a[0], b[1] - a[1]];
  let t0 = 0;
  let t1 = 1;
  let hit = true;
  for (const [p, q] of [[-d[0], a[0] - box.x0], [d[0], box.x1 - a[0]], [-d[1], a[1] - box.y0], [d[1], box.y1 - a[1]]]) {
    if (Math.abs(p) < 1e-12) { if (q < 0) hit = false; } else if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p);
  }
  if (hit && t0 <= t1) return 0;
  const L = d[0] ** 2 + d[1] ** 2;
  const toSeg = (p) => {
    const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / L)) : 0;
    return Math.hypot(a[0] + t * d[0] - p[0], a[1] + t * d[1] - p[1]);
  };
  const corners = [[box.x0, box.y0], [box.x1, box.y0], [box.x0, box.y1], [box.x1, box.y1]];
  return Math.min(ptBox(a, box), ptBox(b, box), ...corners.map(toSeg));
}

/**
 * Angle labels placed where they fit. figure.js sets an angle's label just
 * past its arc and only nudges it when that spot is taken, so a label like
 * (2x + 15)° in a 40° angle lands on a side. This looks inside each angle,
 * fanning out from the vertex, for the nearest spot within `reach` px of the
 * arc that is clear of the angle's sides, of `walls` (other segments, which
 * also bound the search), and of the labels placed before it. `pts` lists
 * every point that sets the figure's scale. Items are
 * { at, from, to, text, reflex } with coordinates, not names. Returns the
 * texts to add and whether every label fit within reach; one that does not
 * goes to the nearest clear spot further out.
 */
function placeAngleLabels(pts, items, walls = [], reach = 22) {
  const s = pxPerUnit(pts);
  const m = 26 / s;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const frame = { x0: Math.min(...xs) - m, x1: Math.max(...xs) + m, y0: Math.min(...ys) - m, y1: Math.max(...ys) + m };
  const fracs = [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75, 0.2, 0.8, 0.15, 0.85, 0.1, 0.9, 0.05, 0.95];
  const boxes = [];
  const texts = [];
  let ok = true;
  for (const { at: V, from: A, to: B, text, reflex } of items) {
    const a1 = Math.atan2(A[1] - V[1], A[0] - V[0]);
    let sweep = Math.atan2(B[1] - V[1], B[0] - V[0]) - a1;
    while (sweep <= -Math.PI) sweep += 2 * Math.PI;
    while (sweep > Math.PI) sweep -= 2 * Math.PI;
    // A straight angle opens clockwise from its first ray, as figure.js draws it.
    if (Math.abs(Math.abs(sweep) - Math.PI) < 1e-9) sweep = -Math.PI;
    if (reflex) sweep += sweep > 0 ? -2 * Math.PI : 2 * Math.PI;
    const arcR = Math.abs(sweep) < toRad(40) ? 30 : Math.abs(sweep) < toRad(70) ? 22 : 17; // figure.js's arc radius
    const far = 1000 / s;
    const ray = (ang) => [V, [V[0] + Math.cos(ang) * far, V[1] + Math.sin(ang) * far]];
    const lines = [ray(a1), ray(a1 + sweep), ...walls];
    const [w, h] = labelSize(text).map((v) => v / s);
    // Walls through the vertex (to within rounding) bound the angle; they do not stop the search.
    const stops = walls.filter(([a, b]) => segBox(a, b, { x0: V[0], x1: V[0], y0: V[1], y1: V[1] }) * s > 0.5);
    const dirs = fracs.map((f) => {
      const d = [Math.cos(a1 + f * sweep), Math.sin(a1 + f * sweep)];
      let tMax = Infinity; // where this direction leaves the figure through a wall
      for (const [a, b] of stops) {
        const e = [b[0] - a[0], b[1] - a[1]];
        const den = d[0] * e[1] - d[1] * e[0];
        if (Math.abs(den) < 1e-12) continue;
        const w0 = [a[0] - V[0], a[1] - V[1]];
        const t = (w0[0] * e[1] - w0[1] * e[0]) / den;
        const u = (w0[0] * d[1] - w0[1] * d[0]) / den;
        if (t > 1e-6 && u >= -1e-9 && u <= 1 + 1e-9) tMax = Math.min(tMax, t);
      }
      return { d, tMax };
    });
    const search = (limit) => {
      let best = null;
      for (let t = arcR / s; t <= (arcR + limit) / s + Math.hypot(w, h) / 2; t += 1 / s) {
        for (const { d, tMax } of dirs) {
          if (t > tMax) continue;
          const c = [V[0] + d[0] * t, V[1] + d[1] * t];
          const box = { x0: c[0] - w / 2, x1: c[0] + w / 2, y0: c[1] - h / 2, y1: c[1] + h / 2 };
          const near = ptBox(V, box) * s;
          if (near < arcR + 2 || near > arcR + limit) continue;
          if (box.x0 < frame.x0 || box.x1 > frame.x1 || box.y0 < frame.y0 || box.y1 > frame.y1) continue;
          const clear = s * Math.min(...lines.map(([a, b]) => segBox(a, b, box)), ...boxes.map((o) => boxBox(o, box)));
          if (clear >= 4) return { c, box, clear };
          if (!best || clear > best.clear) best = { c, box, clear };
        }
      }
      return best;
    };
    // Close to the arc if it fits there; if not, the nearest clear spot further out.
    let spot = search(reach);
    if (!spot || spot.clear < 4) {
      ok = false;
      const wide = search(240);
      if (wide && (!spot || wide.clear >= 4)) spot = wide;
    }
    if (!spot) {
      const t = (arcR + 6) / s + Math.hypot(w, h) / 2;
      const c = [V[0] + Math.cos(a1 + sweep / 2) * t, V[1] + Math.sin(a1 + sweep / 2) * t];
      spot = { c, box: { x0: c[0] - w / 2, x1: c[0] + w / 2, y0: c[1] - h / 2, y1: c[1] + h / 2 } };
    }
    boxes.push(spot.box);
    texts.push({ at: xy(spot.c[0], spot.c[1]), text });
  }
  return { texts, ok };
}

/** The straight strokes of a geom spec as coordinate pairs; circles become 48-gons. */
function strokesOf(fig) {
  const P = fig.points || {};
  const at = (ref) => (Array.isArray(ref) ? ref : P[ref]);
  const out = [];
  for (const sg of fig.segments || []) out.push(Array.isArray(sg) ? [at(sg[0]), at(sg[1])] : [at(sg.from), at(sg.to)]);
  for (const pg of fig.polygons || []) {
    const list = (Array.isArray(pg) ? pg : pg.pts).map(at);
    list.forEach((p, i) => out.push([p, list[(i + 1) % list.length]]));
  }
  for (const c of fig.circles || []) {
    const C = at(c.center);
    const rim = ellipsePts(C[0], C[1], c.r, c.r, 0, 360, 48);
    rim.slice(1).forEach((p, i) => out.push([rim[i], p]));
  }
  return out;
}

/**
 * A length label beside segment a-b of the finished figure `fig`, like
 * sideText, but moved along the segment or to its other side when that spot
 * would touch one of the figure's strokes or have a stroke between it and
 * a-b; `more` lists other [a, b, away]
 * edges the label may go beside, tried in order, when a-b has no clear spot.
 */
function clearText(fig, a, b, text, away, more = []) {
  return clearSpot(fig, a, b, text, away, more) || sideText(a, b, text, away);
}

/** The spot clearText picks, or null when there is no clear one. */
function clearSpot(fig, a, b, text, away, more = []) {
  const pts = Object.values(fig.points);
  for (const c of fig.circles || []) {
    const C = fig.points[c.center];
    pts.push([C[0] - c.r, C[1] - c.r], [C[0] + c.r, C[1] + c.r]);
  }
  const s = pxPerUnit(pts);
  const m = 26 / s;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const segs = strokesOf(fig);
  const [w, h] = labelSize(text).map((v) => v / s);
  const same = (p, q) => Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9;
  for (const [a1, b1, away1] of [[a, b, away], ...more]) {
    const own = ([p, q]) => (same(p, a1) && same(q, b1)) || (same(p, b1) && same(q, a1));
    const others = segs.filter((sg) => !own(sg));
    const dir = sideText(a1, b1, text, away1).dir;
    for (const sign of [1, -1]) {
      const n = [dir[0] * sign, dir[1] * sign];
      for (const f of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82]) {
        for (const gap of [4, 7, 10]) {
          const d = gap / s + (Math.abs(n[0]) * w) / 2 + (Math.abs(n[1]) * h) / 2;
          const c = [a1[0] + (b1[0] - a1[0]) * f + n[0] * d, a1[1] + (b1[1] - a1[1]) * f + n[1] * d];
          const box = { x0: c[0] - w / 2, x1: c[0] + w / 2, y0: c[1] - h / 2, y1: c[1] + h / 2 };
          if (box.x0 < Math.min(...xs) - m || box.x1 > Math.max(...xs) + m || box.y0 < Math.min(...ys) - m || box.y1 > Math.max(...ys) + m) continue;
          if (s * Math.min(...segs.map((sg) => segBox(sg[0], sg[1], box))) < 3.5) continue;
          // No other stroke may run between the label and its segment.
          const back = (gap - 0.5) / s;
          const bridge = {
            x0: Math.min(box.x0, box.x0 - n[0] * back), x1: Math.max(box.x1, box.x1 - n[0] * back),
            y0: Math.min(box.y0, box.y0 - n[1] * back), y1: Math.max(box.y1, box.y1 - n[1] * back),
          };
          if (others.some(([p, q]) => segBox(p, q, bridge) === 0)) continue;
          return { at: xy(c[0], c[1]), text };
        }
      }
    }
  }
  return null;
}

/**
 * A triangle on a horizontal base, names[0] on the left, names[1] on the
 * right and names[2] on top, with side names[0]-names[2] extended past
 * names[2]. `angles` are the true interior angles (in name order); `labels`
 * holds texts for the base angles by index, `ext` the text for the angle
 * outside the triangle at names[2]. Both labeled angles sit at the base, where
 * a wide label fits. Thin angles are widened, step by step, until the labels
 * fit, and then the figure is marked not to scale.
 */
function extTriangle({ names, angles, labels, ext, alt }) {
  const [n0, n1, n2] = names;
  const P0 = [0, 0];
  const P1 = [1, 0];
  let fig;
  for (const min of [18, 24, 30, 36, 42, 48]) {
    const { angles: [a, b], exact } = drawAngles(angles, min);
    const P2 = apexOf(P0, P1, a, b);
    const L = Math.hypot(P2[0], P2[1]);
    const D = xy(P2[0] * (1 + 0.42 / L), P2[1] * (1 + 0.42 / L));
    const items = [];
    if (labels[0]) items.push({ at: P0, from: P1, to: P2, text: labels[0] });
    if (labels[1]) items.push({ at: P1, from: P2, to: P0, text: labels[1] });
    items.push({ at: P2, from: D, to: P1, text: ext });
    const fit = placeAngleLabels([P0, P1, P2, D], items, [[P0, P1], [P1, P2], [P0, D]]);
    fig = {
      type: 'geom',
      alt,
      points: { [n0]: P0, [n1]: P1, [n2]: P2, _D: D },
      polygons: [[n0, n1, n2]],
      segments: [[n2, '_D']],
      angles: [
        ...(labels[0] ? [{ at: n0, from: n1, to: n2 }] : []),
        ...(labels[1] ? [{ at: n1, from: n2, to: n0 }] : []),
        { at: n2, from: '_D', to: n1 },
      ],
      texts: fit.texts,
    };
    if (!exact) fig.notToScale = true;
    if (fit.ok) break;
  }
  return fig;
}

/**
 * A cylinder, cone or sphere drawn to scale as a geom figure. (figure.js's
 * own solids keep their proportions inside a fixed range and cannot label a
 * diameter on a sphere or cone.) `lab` holds the text for r or d (not both)
 * and for h. A cone too thin to label is widened and marked not to scale.
 */
function roundSolid(kind, r0, h, lab, alt) {
  const r = kind === 'cone' ? Math.max(r0, 0.28 * h) : r0;
  const ry = kind === 'sphere' ? 0.28 * r : Math.min(0.3 * r, (kind === 'cone' ? 0.3 : 0.45) * h);
  const y = kind === 'cylinder' ? h : 0; // height of the face that carries r or d
  const front = chain(ellipsePts(0, 0, r, ry, 180, 360, 18));
  const back = chain(ellipsePts(0, 0, r, ry, 0, 180, 9), true);
  const pts = { _c: xy(0, y), _l: xy(-r, y), _r: xy(r, y) };
  const texts = [];
  // The r or d label sits between the radius and the rim of the ellipse when
  // there is room, otherwise just outside the rim (above a cylinder's top,
  // below a cone's base).
  const span = kind === 'sphere' ? [[-r, -r], [r, r]] : [[-r, -ry], [r, (kind === 'cone' ? h : h + ry)]];
  const roomy = kind === 'sphere' || 0.866 * ry * pxPerUnit(span) >= 24;
  const across = lab.d !== undefined ? { from: '_l', to: '_r' } : { from: '_c', to: '_r' };
  const text = lab.d !== undefined ? lab.d : lab.r;
  if (roomy) across.label = text;
  else {
    const sign = kind === 'cone' ? -1 : 1;
    texts.push({ at: xy(lab.d !== undefined ? 0 : r / 2, y + sign * (lab.d !== undefined ? ry : 0.866 * ry)), text, dir: [0, sign], gap: 3 });
  }
  const out = { type: 'geom', alt };
  if (kind === 'sphere') {
    Object.assign(out, {
      points: pts,
      circles: [{ center: '_c', r: rd(r) }],
      segments: [...back, ...front, across],
    });
  } else if (kind === 'cone') {
    Object.assign(out, {
      points: { ...pts, _v: xy(0, h), _b: xy(0, -ry) },
      segments: [...back, ...front, ['_v', '_l'], ['_v', '_r'], { from: '_c', to: '_v', dashed: true }, across],
      angles: [{ at: '_c', from: '_r', to: '_v', right: true }],
    });
  } else {
    Object.assign(out, {
      points: { ...pts, _l0: xy(-r, 0), _r0: xy(r, 0), _b: xy(0, -ry), _t: xy(0, h + ry) },
      polygons: [ellipsePts(0, h, r, ry, 0, 360, 36).slice(0, -1)],
      segments: [...back, ...front, ['_l0', '_l'], { from: '_r0', to: '_r', label: lab.h }, across],
    });
  }
  out.dots = ['_c'];
  if (kind === 'cone') texts.push(clearText(out, [0, 0], xy(0, h), lab.h, [1, 0]));
  if (texts.length) out.texts = texts;
  if (r !== r0) out.notToScale = true;
  return out;
}

/** A pyramid on a rectangular base, l across the front and w deep, drawn in oblique view. */
function figPyramid(l, w, h0) {
  // The longer side goes across the front, which leaves the most room beside the height.
  const [L, S] = l >= w ? [l, w] : [w, l];
  const k = [0.38, 0.27]; // one unit of depth
  const across = L + k[0] * S;
  let out;
  // A pyramid too tall and thin (or too flat) for the height label to sit
  // beside the height is squashed (or stretched) until it fits, and marked.
  for (const stretch of [1, 0.9, 1.15, 0.8, 1.3, 0.7, 1.5, 0.6, 1.75, 0.5, 2, 0.4]) {
    const h = h0 * stretch;
    const P = { _fl: [0, 0], _fr: [L, 0], _br: xy(across, k[1] * S), _bl: xy(k[0] * S, k[1] * S), _c: xy(across / 2, (k[1] * S) / 2) };
    P._v = xy(P._c[0], P._c[1] + h);
    P._m = xy(P._c[0] + 1, P._c[1]);
    const fig = {
      type: 'geom',
      alt: `A pyramid with a rectangular base ${l} meters by ${w} meters and a height of ${h0} meters drawn from the top to the center of the base.`,
      points: P,
      segments: [
        { from: '_fl', to: '_fr', label: `${L}` }, { from: '_fr', to: '_br', label: `${S}` },
        ['_v', '_fl'], ['_v', '_fr'], ['_v', '_br'],
        { from: '_bl', to: '_fl', dashed: true }, { from: '_bl', to: '_br', dashed: true }, { from: '_v', to: '_bl', dashed: true },
        { from: '_c', to: '_v', dashed: true },
      ],
      angles: [{ at: '_c', from: '_m', to: '_v', right: true }],
      dots: ['_c'],
    };
    const spot = clearSpot(fig, P._c, P._v, `${h0}`, P._m);
    if (!out) out = { ...fig, texts: [sideText(P._c, P._v, `${h0}`, P._m)] }; // to scale, if nothing fits
    if (spot) {
      out = { ...fig, texts: [spot] };
      if (stretch !== 1) out.notToScale = true;
      break;
    }
  }
  return out;
}

/**
 * A circle with a central angle of `deg` degrees, opening to the right. `sector`
 * shades the sector, otherwise the intercepted arc is drawn bold. Labels:
 * `radius` on one radius, `angle` in the angle, `arc` beside the arc.
 */
function sectorFig({ deg, radius, angle, arc, sector, alt }) {
  const flat = Math.abs(deg - 180) < 1e-9; // a straight angle needs its ends swapped to open rightward
  const O = [0, 0];
  const P = polar(1, -deg / 2);
  const Q = polar(1, deg / 2);
  const ang = flat ? { from: Q, to: P } : { from: P, to: Q };
  const rim = ellipsePts(0, 0, 1, 1, 0, 360, 48);
  const fit = angle
    ? placeAngleLabels([[-1, -1], [1, 1]], [{ at: O, ...ang, text: angle, reflex: deg > 180 }], rim.slice(1).map((p, i) => [rim[i], p]))
    : { texts: [] };
  const fig = {
    type: 'geom',
    alt,
    points: { _O: O, _P: P, _Q: Q },
    circles: [{ center: '_O', r: 1 }],
    arcs: [{ center: '_O', from: '_P', to: '_Q', ...(sector ? { shade: true } : { bold: true }), ...(arc ? { label: arc } : {}) }],
    segments: [radius ? { from: '_O', to: '_P', label: radius } : ['_O', '_P'], ['_O', '_Q']],
    angles: [{ at: '_O', from: flat ? '_Q' : '_P', to: flat ? '_P' : '_Q', ...(deg > 180 ? { reflex: true } : {}) }],
    dots: ['_O'],
  };
  if (fit.texts.length) fig.texts = fit.texts;
  return fig;
}

/** A right triangle with legs on the axes: the right angle at `names[0]`, `names[1]` along x, `names[2]` up the y-axis. */
function rightTri(names, along, up) {
  return {
    points: { [names[0]]: [0, 0], [names[1]]: xy(along, 0), [names[2]]: xy(0, up) },
    polygons: [names],
    angles: [{ at: names[0], from: names[1], to: names[2], right: true }],
  };
}

/** Picture it: the tank, the cube on its floor, and the layer of water the cube lifts. */
function figDisplacement({ A, B, s, rise }) {
  const dz = [0.37, 0.26]; // one unit of depth, drawn up and to the right
  const at = (x, y, z) => xy(x + dz[0] * z, y + dz[1] * z);
  const top1 = Math.max(1.3 * s, rise + 0.6 * s); // water level after
  const top0 = top1 - rise; // water level before
  const tall = 1.22 * top1;
  const x0 = 0.25 * (A - s);
  const z0 = (B - s) / 2;
  const P = {
    _f0: [0, 0], _f1: [A, 0], _t0: xy(0, tall), _t1: xy(A, tall),
    _b0: at(0, 0, B), _b1: at(A, 0, B), _u0: at(0, tall, B), _u1: at(A, tall, B),
    _w0: xy(0, top0), _w1: xy(A, top0), _w2: xy(A, top1), _w3: xy(0, top1),
    _w1b: at(A, top0, B), _w2b: at(A, top1, B), _w3b: at(0, top1, B),
    _c0: at(x0, 0, z0), _c1: at(x0 + s, 0, z0), _c2: at(x0 + s, s, z0), _c3: at(x0, s, z0),
    _c1b: at(x0 + s, 0, z0 + s), _c2b: at(x0 + s, s, z0 + s), _c3b: at(x0, s, z0 + s),
  };
  const fig = {
    type: 'geom',
    alt: `A rectangular tank ${A} by ${B} centimeters holding a cube of edge ${s} centimeters under water, with the layer of water the cube pushes up shaded.`,
    points: P,
    polygons: [
      { pts: ['_w0', '_w1', '_w2', '_w3'], shade: true },
      { pts: ['_w1', '_w1b', '_w2b', '_w2'], shade: true },
      { pts: ['_w3', '_w2', '_w2b', '_w3b'], shade: true },
      ['_c0', '_c1', '_c2', '_c3'], ['_c3', '_c2', '_c2b', '_c3b'], ['_c1', '_c1b', '_c2b', '_c2'],
      ['_f0', '_f1', '_t1', '_t0'], ['_f1', '_b1', '_u1', '_t1'],
    ],
    segments: [
      ['_t0', '_u0'], ['_u0', '_u1'],
      { from: '_f0', to: '_b0', dashed: true }, { from: '_b0', to: '_b1', dashed: true }, { from: '_b0', to: '_u0', dashed: true },
    ],
  };
  fig.texts = [
    sideText(P._f0, P._f1, `${A}`, P._t0),
    sideText(P._f1, P._b1, `${B}`, P._f0),
    // inside the cube's front face, else beside its right edge or its top
    clearText(fig, P._c0, P._c3, `${s}`, xy(P._c0[0] - 1, P._c0[1]), [[P._c1, P._c2, P._c0], [P._c3, P._c2, P._c0]]),
    clearText(fig, P._w0, P._w3, 'h', P._w1),
  ];
  return fig;
}

/** Two similar polygons of a fixed shape, with corresponding sides p and q. */
const SIMILAR_SHAPES = {
  triangle: [[0, 0], [1, 0], [0.3, 0.75]],
  quadrilateral: [[0, 0], [1, 0], [1.12, 0.62], [0.2, 0.8]],
  pentagon: [[0, 0], [1, 0], [1.25, 0.6], [0.5, 1.02], [-0.25, 0.6]],
};

function figAreaScale({ p, q, shape }) {
  const base = SIMILAR_SHAPES[shape];
  const lo = Math.min(...base.map((v) => v[0]));
  const wide = Math.max(...base.map((v) => v[0])) - lo;
  const high = Math.max(...base.map((v) => v[1]));
  const P = {};
  const texts = [];
  [[p, 0, 'a', 1], [q, wide * p + 0.3 * wide * (p + q), 'b', 2]].forEach(([k, ox, tag, num]) => {
    base.forEach(([x, y], i) => { P[`_${tag}${i}`] = xy(ox + (x - lo) * k, y * k); });
    texts.push(sideText(P[`_${tag}0`], P[`_${tag}1`], `${k}`, [P[`_${tag}0`][0], high * k]));
    texts.push({ at: xy(ox + (wide * k) / 2, high * k), text: `${shape} ${num}`, dir: [0, 1], gap: 8 });
  });
  return {
    type: 'geom',
    alt: `Two similar ${shape}s, ${shape} 1 and the larger ${shape} 2, with corresponding sides of length ${p} and ${q} marked.`,
    points: P,
    polygons: ['a', 'b'].map((tag) => base.map((_, i) => `_${tag}${i}`)),
    texts,
    notToScale: true,
  };
}

/** Two parallel lines and a transversal; the angle labeled e1 measures A1 and the other angle is placed by the relation. */
function figParallel({ A1, e1, e2, relation }) {
  let fig;
  for (const [lo, hi] of [[35, 145], [42, 138], [50, 130], [58, 122]]) {
    const phi = Math.min(hi, Math.max(lo, A1));
    const Q = xy(1 / Math.tan(toRad(phi)), 1);
    const P = {
      _P: [0, 0], _Q: Q, _p1: [1, 0], _q1: xy(Q[0] + 1, 1), _q0: xy(Q[0] - 1, 1), _qu: xy(Q[0] * 1.4, 1.4),
      _lo: xy(Math.min(0, Q[0]) - 1, -0.45), _hi: xy(Math.max(0, Q[0]) + 1, 1.45),
    };
    const second = relation === 'corresponding angles' ? ['_q1', '_qu']
      : relation === 'alternate interior angles' ? ['_q0', '_P'] : ['_q1', '_P'];
    const x0 = P._lo[0] - 1;
    const x1 = P._hi[0] + 1;
    const fit = placeAngleLabels(Object.values(P), [
      { at: P._P, from: P._p1, to: Q, text: degText(e1) },
      { at: Q, from: P[second[0]], to: P[second[1]], text: degText(e2) },
    ], [[[x0, 0], [x1, 0]], [[x0, 1], [x1, 1]], [xy(-2 * Q[0], -2), xy(3 * Q[0], 3)]]);
    fig = {
      type: 'geom',
      alt: `Two horizontal parallel lines cut by a slanted transversal, with one angle marked ${degText(e1)} at the lower line and one marked ${degText(e2)} at the upper line.`,
      points: P,
      lines: [{ through: ['_P', '_p1'] }, { through: ['_Q', '_q1'] }, { through: ['_P', '_Q'] }],
      angles: [{ at: '_P', from: '_p1', to: '_Q' }, { at: '_Q', from: second[0], to: second[1] }],
      texts: fit.texts,
    };
    if (phi !== A1) fig.notToScale = true;
    if (fit.ok) break;
  }
  return fig;
}

function figSimilar({ AB, BC, DE, EF }) {
  const ang = 70;
  const A = polar(AB, ang);
  const ox = rd(Math.max(BC, A[0]) + 0.28 * (BC + EF)); // room for the names C and E between the triangles
  const E = [ox, 0];
  const D = polar(DE, ang, E);
  const F = [rd(ox + EF), 0];
  return {
    type: 'geom',
    alt: `Triangle ABC with AB = ${AB} and BC = ${BC}, and the larger similar triangle DEF with DE = ${DE}.`,
    points: { A, B: [0, 0], C: [BC, 0], D, E, F },
    polygons: [['A', 'B', 'C'], ['D', 'E', 'F']],
    texts: [sideText([0, 0], A, `${AB}`, [BC, 0]), sideText([0, 0], [BC, 0], `${BC}`, A), sideText(E, D, `${DE}`, F)],
  };
}

function figExterior({ eA, eB, angA, angB, E }) {
  return extTriangle({
    names: ['A', 'B', 'C'],
    angles: [angA, angB, 180 - E],
    labels: { 0: degText(eA), 1: degText(eB) },
    ext: `${E}°`,
    alt: `Triangle ABC with side AC extended past C; angle A is marked ${degText(eA)}, angle B is marked ${degText(eB)}, and the exterior angle at C is marked ${E}°.`,
  });
}

function figIsosceles({ eB, eC, base }) {
  const B = [0, 0];
  const C = [1, 0];
  let fig;
  for (const [lo, hi] of [[30, 64], [36, 62], [42, 60], [46, 58], [50, 56]]) {
    const b = Math.min(hi, Math.max(lo, base));
    const A = xy(0.5, 0.5 * Math.tan(toRad(b)));
    const fit = placeAngleLabels([A, B, C], [
      { at: B, from: C, to: A, text: degText(eB) },
      { at: C, from: A, to: B, text: degText(eC) },
    ], [[A, B], [B, C], [A, C]]);
    fig = {
      type: 'geom',
      alt: `Isosceles triangle ABC with AB and AC marked equal, angle B marked ${degText(eB)} and angle C marked ${degText(eC)}.`,
      points: { A, B, C },
      polygons: [['A', 'B', 'C']],
      segments: [{ from: 'A', to: 'B', ticks: 1 }, { from: 'A', to: 'C', ticks: 1 }],
      angles: [{ at: 'B', from: 'C', to: 'A' }, { at: 'C', from: 'A', to: 'B' }],
      texts: fit.texts,
    };
    if (b !== base) fig.notToScale = true;
    if (fit.ok) break;
  }
  return fig;
}

/** Picture it: the wall or pole, the ground, and the ladder or wire as the hypotenuse. */
function figLadder({ base, height, len, what }) {
  const P = { _g: [0, 0], _t: [0, height], _f: [base, 0], _w: [0, what === 'ladder' ? rd(height * 1.15) : height], _e: [rd(base * 1.3), 0], _s: [rd(-base * 0.15), 0] };
  return {
    type: 'geom',
    alt: what === 'ladder'
      ? `A ${len}-foot ladder leaning against a vertical wall, its foot ${base} feet from the wall, with the height h up the wall marked.`
      : `A ${len}-foot wire from the top of a vertical pole of height h to the ground ${base} feet from the pole.`,
    points: P,
    segments: [['_s', '_e'], { from: '_g', to: '_w', bold: true }, { from: '_f', to: '_t', label: `${len}` }],
    angles: [{ at: '_g', from: '_f', to: '_t', right: true }],
    texts: [sideText(P._g, P._t, 'h', P._f), sideText(P._g, P._f, `${base}`, P._t)],
  };
}

/** Picture it: a right triangle, hypotenuse along the bottom, whose acute angles are k x and x + c. */
function figCofunction({ k, x, c }) {
  const kx = k === 1 ? 'x' : `${k}x`;
  const A = [0, 0];
  const B = [1, 0];
  let fig;
  for (const [lo, hi] of [[22, 68], [27, 63], [32, 58], [37, 53]]) {
    const K = Math.min(hi, Math.max(lo, k * x));
    const C = apexOf(A, B, K, 90 - K);
    const fit = placeAngleLabels([A, B, C], [
      { at: A, from: B, to: C, text: `${kx}°` },
      { at: B, from: C, to: A, text: degText(lin(1, c)) },
    ], [[A, B], [B, C], [C, A]]);
    fig = {
      type: 'geom',
      alt: `A right triangle whose two acute angles are marked ${kx}° and ${degText(lin(1, c))}.`,
      points: { _A: A, _B: B, _C: C },
      polygons: [['_A', '_B', '_C']],
      angles: [{ at: '_C', from: '_A', to: '_B', right: true }, { at: '_A', from: '_B', to: '_C' }, { at: '_B', from: '_C', to: '_A' }],
      texts: fit.texts,
    };
    if (K !== k * x) fig.notToScale = true;
    if (fit.ok) break;
  }
  return fig;
}

function figTriStraight({ tri, W, p, q2, ask, g, s, vg }) {
  const [v0, v1, v2] = tri;
  return extTriangle({
    names: tri,
    angles: [p, q2, 180 - p - q2],
    labels: ask === 'line' ? { 0: `${p}°`, 1: `${q2}°` } : { [vg === v0 ? 0 : 1]: `${g}°` },
    ext: ask === 'line' ? W : `${s}°`,
    alt: ask === 'line'
      ? `Triangle ${tri.join('')} with side ${v0}${v2} extended past ${v2}; angle ${v0} is marked ${p}°, angle ${v1} is marked ${q2}°, and the angle outside the triangle at ${v2} is marked ${W}.`
      : `Triangle ${tri.join('')} with side ${v0}${v2} extended past ${v2}; angle ${vg} is marked ${g}° and the angle outside the triangle at ${v2} is marked ${s}°.`,
  });
}

function figTangent({ rad, tan, hyp, ask, names }) {
  const [o, p, q] = names;
  const O = [0, 0]; const Pp = [0, rad]; const Q = [tan, rad];
  const texts = [];
  if (ask !== 'radius') texts.push(sideText(O, Pp, `${rad}`, Q));
  if (ask !== 'PQ') texts.push(sideText(Pp, Q, `${tan}`, O));
  if (ask !== 'OQ') texts.push(sideText(O, Q, `${hyp}`, Pp));
  return {
    type: 'geom',
    alt: `A circle with center ${o}, radius ${o}${p}, and line ${p}${q} tangent to the circle at ${p}, with segment ${o}${q} drawn.`,
    points: { [o]: O, [p]: Pp, [q]: Q, _x: [rd(tan + 0.3 * Math.max(rad, tan)), rad] },
    circles: [{ center: o, r: rad }],
    lines: [{ through: [p, q] }],
    segments: [[o, p], [o, q]],
    angles: [{ at: p, from: o, to: q, right: true }],
    texts,
    dots: [o],
  };
}

/* ------------------------------------------------------------ area/volume */

function stepsAreaCutout({ l, w, s, thing }) {
  const left = l * w - s * s;
  return {
    hand: [
      `Find the area of the whole rectangle: $${l} \\cdot ${w} = ${l * w}$ square inches.`,
      `Find the area of the square that was cut out: $${s}^{2} = ${s * s}$ square inches.`,
      `Subtract the cut-out from the whole: $${l * w} - ${s * s} = ${left}$.`,
      `The remaining ${thing} has an area of $${left}$ square inches.`,
    ],
    desmos: [
      `Type $${l} * ${w} - ${s}^{2}$ on line 1 (use the * key for multiplication).`,
      `Desmos shows $${left}$ on the right of the line.`,
      `Check that you subtracted the square's area, $${s}^{2}$, and not its perimeter or its side length.`,
    ],
  };
}

function figAreaCutout({ l, w, s }) {
  return {
    type: 'geom',
    alt: `A rectangle ${l} inches long and ${w} inches wide with a square of side ${s} inches cut from one corner; the part that remains is shaded.`,
    points: { _a: [0, 0], _b: [l, 0], _c: [l, w - s], _d: [l - s, w - s], _e: [l - s, w], _f: [0, w], _g: [l, w] },
    polygons: [{ pts: ['_a', '_b', '_c', '_d', '_e', '_f'], shade: true }],
    segments: [
      { from: '_a', to: '_b', label: `${l}` },
      { from: '_a', to: '_f', label: `${w}` },
      { from: '_d', to: '_c', label: `${s}` },
      { from: '_e', to: '_g', dashed: true },
      { from: '_g', to: '_c', dashed: true },
    ],
  };
}

const areaComposite = {
  id: 'geo-area-cutout',
  lesson: {
    title: 'Find the area left after cutting a square out of a rectangle',
    idea: 'When a piece is removed from a shape, find the area of the whole shape and the area of the removed piece, then subtract. A rectangle has area length times width and a square has area side times side, so work each one out before you subtract.',
    trap: "Subtracting the square's side length or perimeter instead of its area, or shrinking both sides of the rectangle by the side of the square.",
  },
  skill: SK.area,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const l = ri(r, 9, 22);
    const w = ri(r, 7, 16);
    const s = ri(r, 2, 5);
    const thing = pick(r, [['metal sheet', 'sheet'], ['piece of fabric', 'piece of fabric'], ['wooden board', 'board']]);
    const v = (val, note) => ({ t: String(val), v: val, note });
    return {
      prompt: `A rectangular ${thing[0]} is ${l} inches long and ${w} inches wide. A square with side length ${s} inches is cut out of one corner of the ${thing[1]}, as shown. What is the area, in square inches, of the remaining part of the ${thing[1]}?`,
      explanation: `Find the area of the whole rectangle and subtract the area of the square that was removed. The rectangle has area $${l} \\cdot ${w} = ${l * w}$ square inches. The square has area $${s}^2 = ${s * s}$ square inches. The remaining area is $${l * w} - ${s * s} = ${l * w - s * s}$ square inches. Be careful to square the side length of the cut-out (area) rather than multiplying it by 4 (perimeter). In Desmos, you can evaluate ${l} * ${w} - ${s}^2 directly.`,
      ...mc(r,
        v(l * w - s * s, `Correct. Rectangle area minus square area: ${l * w} - ${s * s}.`),
        [
          v(l * w + s * s, `Added the area of the square instead of subtracting it, though the square was cut out.`),
          v(l * w, `Gave the area of the full rectangle and ignored the cut-out.`),
          v(l * w - 4 * s, `Subtracted the perimeter of the square (${4 * s}) instead of its area (${s * s}).`),
          v((l - s) * (w - s), `Reduced both dimensions of the rectangle by ${s}, which is not what cutting out a square does.`),
          v(l * w - s, `Subtracted the side length ${s} instead of the area ${s * s} of the square.`),
          v((l - s) * w, `Cut ${s} off the whole length, $(${l} - ${s}) \\cdot ${w}$, as if a strip had been removed instead of a corner square.`),
          v(l * (w - s), `Cut ${s} off the whole width, $${l} \\cdot (${w} - ${s})$, as if a strip had been removed instead of a corner square.`),
        ]),
      steps: stepsAreaCutout({ l, w, s, thing: thing[1] }),
      figure: figAreaCutout({ l, w, s }),
      _params: { l, w, s },
    };
  },
  check(q, h) {
    const { l, w, s } = q._params;
    let cells = 0;
    for (let i = 0; i < l; i += 1) {
      for (let j = 0; j < w; j += 1) {
        const inHole = i < s && j < s;
        if (!inHole) cells += 1;
      }
    }
    if (!h.approx(h.numOf(q.choices[q.answer]), cells)) fail(`cell count ${cells}`);
  },
};

function stepsCylinder({ rad, V }) {
  const base = rad * rad;
  const hgt = V / base;
  return {
    hand: [
      `Write the volume formula for a cylinder from the reference sheet: $V = \\pi r^{2} h$.`,
      `Substitute $V = ${V}\\pi$ and $r = ${rad}$: $${V}\\pi = \\pi(${rad})^{2} h = ${base}\\pi h$.`,
      `Divide both sides by $\\pi$: $${V} = ${base}h$.`,
      `Divide both sides by ${base}: $h = \\frac{${V}}{${base}} = ${hgt}$.`,
      `The height of the cylinder is $${hgt}$ centimeters.`,
    ],
    desmos: [
      `Put the numbers into $V = \\pi r^{2} h$ from the reference sheet, with $x_1$ for the height. Type pi for $\\pi$.`,
      ...solverSteps(`\\pi \\cdot ${rad}^{2}x`, `${V}\\pi`, hgt),
      `So the height is $${hgt}$ centimeters.`,
    ],
  };
}

const cylinderHeight = {
  id: 'geo-volume-cylinder',
  lesson: {
    title: 'Find the height of a cylinder from its volume and radius',
    idea: 'The volume of a cylinder is on the reference sheet: $V = \\pi r^{2} h$. Write the formula, substitute the volume and the radius you are given, cancel the $\\pi$ when it appears on both sides, and solve the remaining equation for $h$.',
    trap: 'Dividing by the radius instead of the radius squared, or borrowing the extra $\\frac{1}{3}$ from the cone formula.',
  },
  skill: SK.area,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const rad = ri(r, 2, 9);
    // An even height keeps h/2 a whole number. With an odd height, the choices
    // below the key (h/2, h/4, h/r) were often all fractions, which gave the
    // key away as the only whole number.
    const hgt = 2 * ri(r, 1, 7);
    const V = rad * rad * hgt;
    return {
      prompt: `A right circular cylinder has a volume of $${V}\\pi$ cubic centimeters and a base radius of ${rad} centimeters. What is the height, in centimeters, of the cylinder?`,
      explanation: `The volume of a cylinder is $V = \\pi r^2 h$. Substitute the given values: $${V}\\pi = \\pi(${rad})^2 h = ${rad * rad}\\pi h$. Divide both sides by $\\pi$ and then by ${rad * rad}: $h = \\frac{${V}}{${rad * rad}} = ${hgt}$. Note that the radius is squared, and that the $\\pi$ on both sides cancels without leaving a factor behind. In Desmos, solve $${rad * rad}h = ${V}$.`,
      ...mc(r,
        rat(V, rad * rad, `Correct. $h = \\frac{V}{\\pi r^2} = ${hgt}$.`),
        [
          rat(V, rad, `Divided by the radius ${rad} instead of by $r^2 = ${rad * rad}$.`),
          rat(V, 2 * rad, `Used the circumference formula $2\\pi r$ in place of the base area $\\pi r^2$.`),
          rat(3 * V, rad * rad, `Used the cone formula $V = \\frac{1}{3}\\pi r^2 h$ instead of the cylinder formula.`),
          rat(V * rad, 1, `Multiplied by the radius instead of dividing by $r^2$.`),
          rat(V, 4 * rad * rad, `Used the diameter ${2 * rad} in place of the radius, dividing by $${2 * rad}^2 = ${4 * rad * rad}$ instead of ${rad * rad}.`),
          rat(V, rad ** 3, `Cubed the radius, as in the sphere formula, dividing by $${rad}^3 = ${rad ** 3}$ instead of $${rad}^2 = ${rad * rad}$.`),
          rat(V, 2 * rad * rad, `Used $2\\pi r^2$, the area of both circular ends, in place of the base area $\\pi r^2$.`),
        ]),
      steps: stepsCylinder({ rad, V }),
      figure: roundSolid('cylinder', rad, hgt, { r: `${rad}`, h: 'h' }, `A right circular cylinder with base radius ${rad} centimeters and height h.`),
      _params: { rad, V },
    };
  },
  check(q, h) {
    const { rad, V } = q._params;
    const hh = h.numOf(q.choices[q.answer]);
    if (!h.approx(Math.PI * rad * rad * hh, V * Math.PI)) fail('volume mismatch');
  },
};

function stepsDisplacement({ A, B, s }) {
  const vol = s ** 3;
  const rise = vol / (A * B);
  return {
    hand: [
      `The submerged cube pushes aside its own volume of water: $${s}^{3} = ${vol}$ cubic centimeters.`,
      `That volume forms a layer over the base of the tank. The base area is $${A} \\cdot ${B} = ${A * B}$ square centimeters.`,
      `Volume equals base area times height, so with $h$ the rise in the water level: $${A * B}h = ${vol}$.`,
      `Divide both sides by ${A * B}: $h = \\frac{${vol}}{${A * B}} = ${rise}$.`,
      `The water level rises $${rise}$ centimeters.`,
    ],
    desmos: [
      `The cube pushes up its own volume of water, as a layer over the base: length times width times rise equals the volume of the cube. The rise is $x_1$.`,
      ...solverSteps(`${A} \\cdot ${B}x`, `${s}^{3}`, rise),
      `So the water level rises $${rise}$ centimeters.`,
    ],
  };
}

const displacement = {
  id: 'geo-volume-displacement',
  lesson: {
    title: 'Find the rise in water level when an object is submerged',
    idea: "When a solid sinks completely into a tank of water, the water level rises until the extra volume equals the solid's volume. Find the volume of the solid, then divide it by the area of the tank's base to get the rise in height.",
    trap: "Dividing by the tank's height or by one side of the base, or using the cube's surface area instead of its volume.",
  },
  skill: SK.area,
  difficulty: 'hard',
  format: 'spr',
  make(r) {
    const s = pick(r, [6, 8, 9, 10, 12, 15, 16, 18, 20]);
    const vol = s ** 3;
    const opts = [];
    for (let a = Math.max(4, s); a <= 40; a += 1) {
      for (let b = a; b <= 40; b += 1) {
        if (vol % (a * b) === 0) {
          const rise = vol / (a * b);
          if (rise >= 1 && rise <= 9) opts.push([a, b, rise]);
        }
      }
    }
    if (!opts.length) reject();
    const [a, b, rise] = pick(r, opts);
    const [A, B] = chance(r) ? [a, b] : [b, a];
    return {
      prompt: `A rectangular tank has a base that measures ${A} centimeters by ${B} centimeters and contains water. A solid metal cube with edge length ${s} centimeters is placed in the tank and is completely submerged, and no water spills out. By how many centimeters does the water level in the tank rise?`,
      explanation: `The volume of water displaced equals the volume of the submerged cube: $${s}^3 = ${vol}$ cubic centimeters. That extra volume spreads over the base of the tank as a thin layer of height equal to the rise in the water level. The base area is $${A} \\cdot ${B} = ${A * B}$ square centimeters, and volume equals base area times height, so $${A * B} \\cdot h = ${vol}$ and $h = \\frac{${vol}}{${A * B}} = ${rise}$. The water level rises ${rise} centimeters. In Desmos, solve $${A * B}h = ${vol}$. The height of the tank and the original water level do not matter as long as the cube is fully submerged and the water does not overflow.`,
      ...spr(rise),
      steps: { ...stepsDisplacement({ A, B, s }), figure: figDisplacement({ A, B, s, rise }) },
      _params: { A, B, s },
    };
  },
  check(q) {
    const { A, B, s } = q._params;
    if (Math.abs(A * B * q.answerValue - s ** 3) > 1e-9) fail('displaced volume mismatch');
  },
};

function stepsAreaScale({ p, q, A, shape }) {
  const k = A / (p * p);
  const B = k * q * q;
  return {
    hand: [
      `Find the ratio of corresponding side lengths, ${shape} 2 to ${shape} 1: $\\frac{${q}}{${p}}$.`,
      `Areas of similar figures scale by the square of that ratio: $\\left(\\frac{${q}}{${p}}\\right)^{2} = \\frac{${q * q}}{${p * p}}$.`,
      `Multiply the area of ${shape} 1 by this factor: $${A} \\cdot \\frac{${q * q}}{${p * p}} = ${k} \\cdot ${q * q} = ${B}$.`,
      `The area of ${shape} 2 is $${B}$ square centimeters.`,
    ],
    desmos: [
      `Type $${A} * (${q} / ${p})^{2}$ on line 1. The ratio goes in parentheses and is then squared.`,
      `Desmos shows $${B}$, so ${shape} 2 has an area of $${B}$ square centimeters.`,
    ],
  };
}

const areaScale = {
  id: 'geo-area-similar-scale',
  lesson: {
    title: 'Find the area of a similar figure from the ratio of its sides',
    idea: 'In similar figures, lengths scale by the ratio of corresponding sides, but areas scale by the square of that ratio (and volumes by its cube). Write the side ratio, square it, and multiply the known area by the result.',
    trap: 'Multiplying the area by the side ratio without squaring it, or flipping the ratio so the figure with longer sides gets the smaller area.',
  },
  skill: SK.area,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const [p, q] = pick(r, [[2, 3], [3, 4], [2, 5], [3, 5], [1, 4], [2, 7], [1, 3], [4, 5]]);
    const k = ri(r, 2, 9);
    const A = k * p * p;
    const B = k * q * q;
    const shape = pick(r, ['triangle', 'quadrilateral', 'pentagon']);
    const v = (val, note) => ({ t: texNum(val), v: val, note });
    return {
      prompt: `Two ${shape}s, ${shape} 1 and ${shape} 2, are similar. A side of ${shape} 1 has length ${p} centimeters, and the corresponding side of ${shape} 2 has length ${q} centimeters. The area of ${shape} 1 is ${A} square centimeters. What is the area, in square centimeters, of ${shape} 2?`,
      explanation: `Corresponding side lengths of similar figures are in the ratio $\\frac{${q}}{${p}}$, and areas are in the square of that ratio. So the area of ${shape} 2 is $${A} \\cdot \\left(\\frac{${q}}{${p}}\\right)^2 = ${A} \\cdot \\frac{${q * q}}{${p * p}} = ${B}$ square centimeters. Check: $${A} \\div ${p * p} = ${k}$, and $${k} \\cdot ${q * q} = ${B}$. The most common error is scaling the area by the side ratio itself (which ignores that area has two dimensions). In Desmos, evaluate ${A} * (${q}/${p})^2.`,
      ...mc(r,
        v(B, `Correct. Area scales by the square of the side ratio: $(\\frac{${q}}{${p}})^2$.`),
        [
          { t: texQ(Q(A * q, p)), v: (A * q) / p, note: `Scaled the area by the side ratio $\\frac{${q}}{${p}}$ without squaring it.` },
          { t: texQ(Q(A * q ** 3, p ** 3)), v: (A * q ** 3) / p ** 3, note: `Cubed the ratio, which applies to volumes, not areas.` },
          v(A + q - p, `Added the difference in side lengths to the area; similar figures scale by multiplication.`),
          v(A * q, `Multiplied the area by the side length ${q} without dividing by ${p} or squaring the ratio.`),
          v(A * (q - p), `Multiplied the area by the difference of the side lengths, which is not how similar figures scale.`),
          { t: texQ(Q(A * p * p, q * q)), v: (A * p * p) / (q * q), note: `Inverted the ratio, so the figure with the longer sides came out with the smaller area.` },
          v(A * q * q, `Multiplied the area by $${q}^2 = ${q * q}$ without dividing by $${p}^2 = ${p * p}$.`),
          { t: texQ(Q(A * q * q, p)), v: (A * q * q) / p, note: `Squared only the top of the ratio, using $\\frac{${q * q}}{${p}}$ instead of $\\frac{${q * q}}{${p * p}}$.` },
          { t: texQ(Q(2 * A * q, p)), v: (2 * A * q) / p, note: `Multiplied the side ratio by 2 instead of squaring it: $${A} \\cdot 2 \\cdot \\frac{${q}}{${p}}$.` },
        ]),
      steps: stepsAreaScale({ p, q, A, shape }),
      figure: figAreaScale({ p, q, shape }),
      _params: { p, q, A },
    };
  },
  check(q, h) {
    const { p, q: qq, A } = q._params;
    // Unit-square model: area of figure 1 is A with side p, so area per squared unit of side is A / p^2.
    const perUnit = A / (p * p);
    if (!h.approx(h.numOf(q.choices[q.answer]), perUnit * qq * qq)) fail('area scale mismatch');
  },
};

/* ------------------------------------------------------- lines and angles */

function stepsParallel({ mode, a, b, c, d, x, relation }) {
  const e1 = lin(a, b);
  const e2 = lin(c, d);
  const A1 = a * x + b;
  const A2 = c * x + d;
  if (mode === 'supp') {
    const cst = b + d;
    return {
      hand: [
        `Same-side interior angles between parallel lines are supplementary, so they add to $180$: $(${e1}) + (${e2}) = 180$.`,
        `Combine like terms: $${lin(a + c, cst)} = 180$.`,
        ...(cst === 0 ? [] : [`${cst < 0 ? 'Add' : 'Subtract'} ${Math.abs(cst)} ${cst < 0 ? 'to' : 'from'} both sides: $${a + c}x = ${180 - cst}$.`]),
        `Divide both sides by ${a + c}: $x = ${x}$.`,
        `So $x = ${x}$. Check: the angles are $${A1}^\\circ$ and $${A2}^\\circ$, and they add to $180^\\circ$.`,
      ],
      desmos: [
        `Same-side interior angles add to $180^\\circ$, so the two expressions add to 180.`,
        ...solverSteps(`(${e1}) + (${e2})`, 180, x),
        `So $x = ${x}$.`,
      ],
    };
  }
  return {
    hand: [
      `${cap(relation)} formed by parallel lines are equal, so $${e1} = ${e2}$.`,
      `Subtract $${lin(c, 0)}$ from both sides: $${lin(a - c, b)} = ${d}$.`,
      `Subtract ${b} from both sides: $${lin(a - c, 0)} = ${d - b}$.`,
      `Divide both sides by $${a - c}$: $x = ${x}$.`,
      `So $x = ${x}$. Check: both angles measure $${A1}^\\circ$.`,
    ],
    desmos: [
      `${cap(relation)} formed by parallel lines are equal, so set the two expressions equal.`,
      ...solverSteps(e1, e2, x),
      `So $x = ${x}$.`,
    ],
  };
}

const parallelAngles = {
  id: 'geo-lines-parallel-angles',
  lesson: {
    title: 'Solve for x using angles formed by parallel lines and a transversal',
    idea: 'When parallel lines are cut by a transversal, corresponding angles and alternate interior angles are equal, and same-side interior angles add to $180^\\circ$. Decide which pair the problem names, write that equation, and solve it for $x$.',
    trap: 'Setting same-side interior angles equal, or adding corresponding angles to 180, because the two rules look alike.',
  },
  skill: SK.lines,
  difficulty: 'easy',
  format: 'spr',
  make(r) {
    const mode = chance(r) ? 'supp' : 'equal';
    const x = ri(r, 4, 28);
    const a = ri(r, 1, 5);
    const c = ri(r, 1, 5);
    const b = ri(r, 1, 30);
    let d; let kind;
    if (mode === 'supp') {
      d = 180 - (a + c) * x - b;
      kind = 'same-side interior angles, so they are supplementary';
    } else {
      if (a === c) reject();
      d = b + (a - c) * x;
      kind = pick(r, ['corresponding angles', 'alternate interior angles']);
    }
    const A1 = a * x + b;
    const A2 = c * x + d;
    if (A1 <= 10 || A2 <= 10 || A1 >= 170 || A2 >= 170 || d === 0 || Math.abs(d) > 90) reject();
    const e1 = lin(a, b);
    const e2 = lin(c, d);
    const relation = mode === 'supp' ? 'same-side interior angles' : kind;
    return {
      prompt: `Two parallel lines are cut by a transversal. Two of the angles formed measure $(${e1})^\\circ$ and $(${e2})^\\circ$, and they are ${relation}. What is the value of $x$?`,
      explanation: mode === 'supp'
        ? `When two parallel lines are cut by a transversal, same-side interior angles are supplementary, meaning their measures add to $180^\\circ$. So $(${e1}) + (${e2}) = 180$. Combine like terms: $${a + c}x ${b + d < 0 ? '-' : '+'} ${Math.abs(b + d)} = 180$, so $${a + c}x = ${180 - b - d}$ and $x = ${x}$. Check: the angles are $${A1}^\\circ$ and $${A2}^\\circ$, and $${A1} + ${A2} = 180$. A frequent error is to set the angles equal; that is the rule for corresponding or alternate interior angles, not same-side ones.`
        : `When two parallel lines are cut by a transversal, ${relation} are congruent, so $${e1} = ${e2}$. Subtract $${c}x$ from both sides and then subtract ${b}: $${a - c}x = ${d - b}$, so $x = ${x}$. Check: both angles measure $${A1}^\\circ$ when $x = ${x}$. A frequent error is to add the angles and set the sum to 180; that rule applies only to same-side interior angles or a linear pair.`,
      ...spr(x),
      steps: stepsParallel({ mode, a, b, c, d, x, relation }),
      figure: figParallel({ A1, e1, e2, relation }),
      _params: { mode, a, b, c, d },
    };
  },
  check(q) {
    const { mode, a, b, c, d } = q._params;
    const x = q.answerValue;
    const A1 = a * x + b;
    const A2 = c * x + d;
    const ok = mode === 'supp' ? Math.abs(A1 + A2 - 180) < 1e-9 : Math.abs(A1 - A2) < 1e-9;
    if (!ok) fail(`angle relation fails: ${A1}, ${A2}`);
  },
};

function stepsSimilar({ AB, BC, DE, EF }) {
  return {
    hand: [
      `Match corresponding sides using the letter order: $AB$ goes with $DE$, and $BC$ goes with $EF$.`,
      `Write a proportion with matching sides in the same positions: $\\frac{EF}{${BC}} = \\frac{${DE}}{${AB}}$.`,
      `Multiply both sides by ${BC}: $EF = \\frac{${BC} \\cdot ${DE}}{${AB}} = \\frac{${BC * DE}}{${AB}}$.`,
      `Divide: $EF = ${EF}$.`,
    ],
    desmos: [
      `Write two equal fractions of matching sides, with triangle $DEF$ on top in both: $EF$ over $BC$, and $DE$ over $AB$. $EF$ is $x_1$.`,
      ...solverSteps(`\\frac{x}{${BC}}`, `\\frac{${DE}}{${AB}}`, EF),
      `So $EF = ${EF}$.`,
    ],
  };
}

const similarSide = {
  id: 'geo-similar-triangles-side',
  lesson: {
    title: 'Find a missing side length of similar triangles',
    idea: 'Corresponding sides of similar triangles are proportional. Use the letter order in the similarity statement to match the sides, write a proportion with the matching sides in the same positions, and cross-multiply to solve for the unknown.',
    trap: 'Matching the wrong pairs of sides, or adding the difference between two sides instead of multiplying by the scale factor.',
  },
  skill: SK.lines,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const [p0, q0] = pick(r, [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [3, 7]]);
    const t = ri(r, 2, 6);
    const u = ri(r, 2, 9);
    if (t === u) reject();
    const AB = p0 * t; const DE = q0 * t; const BC = p0 * u; const EF = q0 * u;
    const v = (val, note) => ({ t: texNum(val), v: val, note });
    return {
      prompt: `Triangle $ABC$ is similar to triangle $DEF$, where $A$, $B$, and $C$ correspond to $D$, $E$, and $F$. In triangle $ABC$, $AB = ${AB}$ and $BC = ${BC}$. In triangle $DEF$, $DE = ${DE}$. What is the length of $EF$?`,
      explanation: `Corresponding sides of similar triangles are proportional. Side $AB$ corresponds to $DE$, and $BC$ corresponds to $EF$, so $\\frac{EF}{BC} = \\frac{DE}{AB}$, that is $\\frac{EF}{${BC}} = \\frac{${DE}}{${AB}}$. Cross-multiplying gives $EF = \\frac{${BC} \\cdot ${DE}}{${AB}} = ${EF}$. Notice that the scale factor from triangle $ABC$ to triangle $DEF$ is $\\frac{${DE}}{${AB}} = \\frac{${q0}}{${p0}}$, so every side of $DEF$ is $\\frac{${q0}}{${p0}}$ times the matching side of $ABC$. In Desmos, solve $\\frac{x}{${BC}} = \\frac{${DE}}{${AB}}$.`,
      ...mc(r,
        v(EF, `Correct. The scale factor $\\frac{${DE}}{${AB}}$ applied to $BC = ${BC}$ gives ${EF}.`),
        [
          v(BC + (DE - AB), `Added the difference between $DE$ and $AB$ to $BC$; similar triangles are related by a scale factor, not by addition.`),
          { t: texQ(Q(AB * BC, DE)), v: (AB * BC) / DE, note: `Inverted the scale factor, using $\\frac{${AB}}{${DE}}$ instead of $\\frac{${DE}}{${AB}}$.` },
          v(DE, `Assumed $EF$ equals $DE$; the triangles are not equilateral or isosceles in any way the problem states.`),
          v(BC + DE, `Added the two lengths $BC$ and $DE$ instead of setting up the proportion.`),
          v(BC * DE, `Cross-multiplied to get $${BC} \\cdot ${DE} = ${BC * DE}$ but did not divide by $AB = ${AB}$.`),
          { t: texQ(Q(BC * DE * DE, AB * AB)), v: (BC * DE * DE) / (AB * AB), note: `Squared the scale factor $\\frac{${DE}}{${AB}}$, which is the rule for areas, not side lengths.` },
          v(BC, `Assumed $EF$ equals its corresponding side $BC = ${BC}$, as if the triangles were congruent rather than similar.`),
        ]),
      steps: stepsSimilar({ AB, BC, DE, EF }),
      figure: figSimilar({ AB, BC, DE, EF }),
      _params: { AB, BC, DE },
    };
  },
  check(q, h) {
    const { AB, BC, DE } = q._params;
    if (!h.approx(h.numOf(q.choices[q.answer]), (BC * DE) / AB)) fail('EF mismatch');
  },
};

function stepsExterior({ al, be, k, E, x }) {
  const eA = lin(1, al);
  const eB = lin(k, be);
  return {
    hand: [
      `An exterior angle of a triangle equals the sum of the two remote interior angles, here $A$ and $B$: $(${eA}) + (${eB}) = ${E}$.`,
      `Combine like terms: $${lin(1 + k, al + be)} = ${E}$.`,
      `Subtract ${al + be} from both sides: $${1 + k}x = ${E - al - be}$.`,
      `Divide both sides by ${1 + k}: $x = ${x}$.`,
      `So $x = ${x}$. Check: angle $A$ is $${x + al}^\\circ$ and angle $B$ is $${k * x + be}^\\circ$, and together they make $${E}^\\circ$.`,
    ],
    desmos: [
      `The exterior angle equals the two far inside angles added together, $A$ and $B$.`,
      ...solverSteps(`(${eA}) + (${eB})`, E, x),
      `So $x = ${x}$.`,
    ],
  };
}

const exteriorAngle = {
  id: 'geo-triangle-exterior-angle',
  lesson: {
    title: 'Use the exterior angle of a triangle to solve for x',
    idea: 'An exterior angle of a triangle equals the sum of the two remote interior angles, the two that are not next to it. Set the sum of those two expressions equal to the exterior angle, combine like terms, and solve for $x$.',
    trap: 'Setting the two remote angles equal to 180, which is the sum of all three interior angles, not of two.',
  },
  skill: SK.lines,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const x = ri(r, 6, 30);
    const k = ri(r, 1, 3);
    const al = ri(r, 0, 25);
    // The constants add to a multiple of 1 + k, so the wrong answers that divide by 1 + k
    // come out whole numbers like x itself (a lone integer among fractions gives x away).
    const be0 = ri(r, 0, 25);
    const be = be0 - ((al + be0) % (1 + k));
    if (be < 0) reject();
    const E = (1 + k) * x + al + be;
    // An obtuse exterior angle, as SAT figures draw it; it also keeps the
    // "sum is 90" and "A + B + E = 180" errors below the key, so x can be D.
    if (E >= 172 || E <= 90 || al + be === 0) reject();
    const eA = lin(1, al);
    const eB = lin(k, be);
    const v = (val, note) => ({ t: texQ(Q(val[0], val[1])), v: val[0] / val[1], note });
    return {
      prompt: `In triangle $ABC$, the measure of angle $A$ is $(${eA})^\\circ$ and the measure of angle $B$ is $(${eB})^\\circ$. The exterior angle at vertex $C$ measures $${E}^\\circ$. What is the value of $x$?`,
      explanation: `An exterior angle of a triangle equals the sum of the two remote interior angles, which here are angles $A$ and $B$. So $(${eA}) + (${eB}) = ${E}$. Combine like terms: $${1 + k}x ${al + be === 0 ? '' : `+ ${al + be}`} = ${E}$, so $${1 + k}x = ${E - al - be}$ and $x = ${x}$. Check using the interior angles instead: angle $C$ is $180 - ${E} = ${180 - E}$ degrees, and angles $A$, $B$, $C$ should sum to 180: $${x + al} + ${k * x + be} + ${180 - E} = 180$. Using 180 as the sum of angles $A$ and $B$ is the usual mistake; 180 is the sum of all three interior angles.`,
      ...mc(r,
        v([E - al - be, 1 + k], `Correct. The exterior angle equals the sum of the two remote interior angles.`),
        [
          v([180 - al - be, 1 + k], `Set the sum of angles $A$ and $B$ equal to 180 instead of to the exterior angle ${E}.`),
          v([90 - al - be, 1 + k], `Set the sum of angles $A$ and $B$ equal to 90, as if they were complementary, instead of to the exterior angle ${E}.`),
          v([E - al - be, k], `Divided by ${k}, the coefficient of $x$ in angle $B$ only, instead of the combined coefficient ${1 + k}.`),
          v([E - al - be, 1], `Forgot to divide by the coefficient of $x$ after combining the terms.`),
          v([E + al + be, 1 + k], `Added the constants ${al + be} to the exterior angle instead of subtracting them.`),
          180 - E - al - be > 0 && v([180 - E - al - be, 1 + k], `Used the interior angle at $C$ ($${180 - E}^\\circ$) as if it were the sum of angles $A$ and $B$.`),
          E - (1 + k) * (al + be) > 0 && v([E - (1 + k) * (al + be), 1 + k], `Divided ${E} by ${1 + k} before subtracting the constants, so the ${al + be} was never divided by ${1 + k}.`),
          v([x + al, 1], `This is the measure of angle $A$ in degrees, not the value of $x$.`),
          v([k * x + be, 1], `This is the measure of angle $B$ in degrees, not the value of $x$.`),
          v([180 - E, 1], `This is the measure of the interior angle at $C$, not the value of $x$.`),
        ]),
      steps: stepsExterior({ al, be, k, E, x }),
      figure: figExterior({ eA, eB, angA: x + al, angB: k * x + be, E }),
      _params: { al, be, k, E },
    };
  },
  check(q, h) {
    const { al, be, k, E } = q._params;
    const x = h.numOf(q.choices[q.answer]);
    const A = x + al; const B = k * x + be; const C = 180 - E;
    if (!h.approx(A + B + C, 180)) fail('interior angles do not sum to 180');
    q.choices.forEach((txt, i) => {
      const xx = h.numOf(txt);
      const ok = h.approx(xx + al + k * xx + be + (180 - E), 180);
      if (ok !== (i === q.answer)) fail(`choice ${i} satisfies=${ok}`);
    });
  },
};

function stepsIsosceles({ a, b, c, d, x, base, apex }) {
  return {
    hand: [
      `Because $AB = AC$, the angles opposite those sides are equal, so angle $B$ = angle $C$: $${lin(a, b)} = ${lin(c, d)}$.`,
      `Collect the $x$ terms on one side and the numbers on the other: $${lin(a - c, 0)} = ${d - b}$.`,
      `Divide both sides by $${a - c}$: $x = ${x}$.`,
      `Find a base angle: $${lin(a, b)} = ${a === 1 ? x : `${a} \\cdot ${x}`}${b ?` + ${b}` : ''} = ${base}$, so angles $B$ and $C$ each measure $${base}^\\circ$.`,
      `The angles of a triangle add to $180^\\circ$, so angle $A$ is $180 - 2(${base}) = ${apex}$.`,
      `Angle $A$ measures $${apex}^\\circ$.`,
    ],
    desmos: [
      `Sides $AB$ and $AC$ are equal, so the angles across from them, $B$ and $C$, are equal too.`,
      ...solverSteps(lin(a, b), lin(c, d), x),
      `The question asks for angle $A$. Type $180 - 2(${lin(a, b).replace('x', 'x_1')})$ on the next line: 180 minus the two equal angles. Desmos shows $${apex}$.`,
      `So angle $A$ measures $${apex}^\\circ$.`,
    ],
  };
}

const isosceles = {
  id: 'geo-isosceles-vertex-angle',
  lesson: {
    title: 'Find the vertex angle of an isosceles triangle from algebraic base angles',
    idea: 'In an isosceles triangle the angles opposite the equal sides are equal. Set the two base-angle expressions equal and solve for $x$, evaluate a base angle, then subtract both base angles from $180^\\circ$ to get the vertex angle.',
    trap: 'Answering with $x$ or with a base angle, or subtracting only one base angle from 180.',
  },
  skill: SK.lines,
  difficulty: 'hard',
  format: 'mc',
  make(r) {
    const x = ri(r, 4, 20);
    const a = ri(r, 1, 6);
    const c = ri(r, 1, 6);
    if (a === c) reject();
    const b = ri(r, 0, 30);
    const d = b + (a - c) * x;
    const base = a * x + b;
    if (base < 25 || base > 80 || Math.abs(d) > 70 || d === 0) reject();
    const apex = 180 - 2 * base;
    const v = (val, note) => ({ t: String(val), v: val, note });
    return {
      prompt: `In triangle $ABC$, $AB = AC$. The measure of angle $B$ is $(${lin(a, b)})^\\circ$ and the measure of angle $C$ is $(${lin(c, d)})^\\circ$. What is the measure, in degrees, of angle $A$?`,
      explanation: `Because $AB = AC$, the angles opposite those sides are equal: angle $B$ equals angle $C$. Set the expressions equal: $${lin(a, b)} = ${lin(c, d)}$. Subtract $${c}x$ and ${b} from both sides: $${a - c}x = ${d - b}$, so $x = ${x}$. Then each base angle measures $${a}(${x}) ${b === 0 ? '' : `+ ${b} `}= ${base}$ degrees. The three angles of a triangle sum to 180, so angle $A$ is $180 - 2(${base}) = ${apex}$ degrees. The question asks for angle $A$ (the angle between the equal sides), not for $x$ and not for a base angle.`,
      ...mc(r,
        v(apex, `Correct. $180 - 2(${base}) = ${apex}$.`),
        [
          v(base, `This is the measure of each base angle, not angle $A$.`),
          v(x, `This is the value of $x$, not the measure of angle $A$.`),
          v(180 - base, `Subtracted only one base angle from 180, instead of both.`),
          v(2 * base, `This is the sum of the two base angles, not angle $A$.`),
          v(180 - 2 * x, `Used $x = ${x}$ as the measure of each base angle: $180 - 2(${x})$, instead of the base angle ${base}.`),
          v(90 - base, `This is $90 - ${base}$, half of angle $A$ (the altitude from $A$ splits it in two), not all of angle $A$.`),
        ]),
      steps: stepsIsosceles({ a, b, c, d, x, base, apex }),
      figure: figIsosceles({ eB: lin(a, b), eC: lin(c, d), base }),
      _params: { a, b, c, d, x },
    };
  },
  check(q, h) {
    const { a, b, c, d } = q._params;
    // Brute force the unique x making the base angles equal, then use the angle sum.
    let xs = null;
    for (let x = 1; x <= 90; x += 1) if (a * x + b === c * x + d) xs = x;
    if (xs === null) fail('no x equalizes the base angles');
    const apex = 180 - (a * xs + b) - (c * xs + d);
    if (!h.approx(h.numOf(q.choices[q.answer]), apex)) fail('apex mismatch');
  },
};

/* --------------------------------------------------------------- trig */

function stepsTrigRatio({ AB, BC, AC, fn, key, rule }) {
  const g = gcd(key[0], key[1]);
  const kt = texQ(Q(key[0], key[1]));
  return {
    hand: [
      `Find the hypotenuse $AC$ with the Pythagorean theorem: $AC = \\sqrt{${AB}^{2} + ${BC}^{2}} = \\sqrt{${AB * AB + BC * BC}} = ${AC}$.`,
      `Label the sides for angle $C$: $AB$ is the opposite side, $BC$ is the adjacent side, and $AC$ is the hypotenuse.`,
      `Use SOH-CAH-TOA: $\\${fn} C$ is ${rule}.`,
      g === 1
        ? `Substitute the side lengths: $\\${fn} C = ${kt}$.`
        : `Substitute the side lengths: $\\${fn} C = \\frac{${key[0]}}{${key[1]}}$.`,
      ...(g === 1 ? [] : [`Divide the top and bottom by ${g} to reduce: $\\${fn} C = ${kt}$.`]),
    ],
    desmos: [
      `Type $\\sqrt{${AB}^{2} + ${BC}^{2}}$ on line 1 (press the right arrow after each exponent). Desmos shows the hypotenuse, $AC = ${AC}$.`,
      `Label the sides by hand for angle $C$: $\\${fn} C$ is ${rule}, which is $\\frac{${key[0]}}{${key[1]}}$.`,
      `Type $${key[0]} / ${key[1]}$ on line 2. Desmos shows about $${dec(key[0] / key[1])}$.`,
      `Type each answer choice as a fraction on its own line. The choice that shows the same decimal is $${kt}$.`,
    ],
  };
}

const trigRatio = {
  id: 'geo-trig-ratio',
  lesson: {
    title: 'Find sine, cosine, or tangent from the sides of a right triangle',
    idea: 'Find the hypotenuse with the Pythagorean theorem if you need it, then label the sides as opposite, adjacent, or hypotenuse from the point of view of the angle you are asked about. Sine is opposite over hypotenuse, cosine is adjacent over hypotenuse, and tangent is opposite over adjacent.',
    trap: 'Labeling opposite and adjacent from the wrong angle, or writing a ratio upside down.',
  },
  skill: SK.trig,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const [a, b, c] = pick(r, TRIPLES);
    const t = ri(r, 1, 4);
    const fn = pick(r, ['sin', 'cos', 'tan']);
    const [AB, BC, AC] = [a * t, b * t, c * t];
    const key = fn === 'sin' ? [AB, AC] : fn === 'cos' ? [BC, AC] : [AB, BC];
    const ratios = [[AB, AC], [BC, AC], [AB, BC], [AC, AB], [AC, BC], [BC, AB]];
    const names = ['\\sin C', '\\cos C', '\\tan C', 'the reciprocal of $\\sin C$', 'the reciprocal of $\\cos C$', 'the reciprocal of $\\tan C$'];
    const fnIdx = { sin: 0, cos: 1, tan: 2 }[fn];
    const wrongs = ratios
      .map((rt, i) => ({ rt, i }))
      .filter(({ rt, i }) => i !== fnIdx && Math.abs(rt[0] / rt[1] - key[0] / key[1]) > 1e-9)
      .map(({ rt, i }) => rat(rt[0], rt[1], i < 3
        ? `This is $${names[i]}$, not $\\${fn} C$; each ratio uses a different pair of sides.`
        : `This is ${names[i]}; the sides are written in the reversed order (adjacent or opposite over the wrong side).`));
    if (fn !== 'tan') {
      wrongs.push(rat(key[0], AB + BC, `Found the hypotenuse by adding the legs, $${AB} + ${BC} = ${AB + BC}$, instead of using the Pythagorean theorem.`));
      wrongs.push(rat(key[0], AB * AB + BC * BC, `Left out the square root when finding the hypotenuse, so used $${AB * AB + BC * BC}$ for $AC$ instead of $${AC}$.`));
    }
    wrongs.push(rat(key[0] ** 2, key[1] ** 2, `Used the squares of the sides, $\\frac{${key[0]}^2}{${key[1]}^2}$, carried over from the Pythagorean theorem, instead of the sides themselves.`));
    const rule = { sin: 'opposite over hypotenuse', cos: 'adjacent over hypotenuse', tan: 'opposite over adjacent' }[fn];
    return {
      prompt: `Triangle $ABC$ is a right triangle with its right angle at $B$. The length of $AB$ is ${AB} and the length of $BC$ is ${BC}. What is the value of $\\${fn} C$?`,
      explanation: `First find the hypotenuse $AC$ with the Pythagorean theorem: $AC = \\sqrt{${AB}^2 + ${BC}^2} = \\sqrt{${AB * AB + BC * BC}} = ${AC}$. Relative to angle $C$, side $AB$ is the opposite side, side $BC$ is the adjacent side, and $AC$ is the hypotenuse. Sine is ${'opposite over hypotenuse'}, cosine is adjacent over hypotenuse, and tangent is opposite over adjacent (SOH-CAH-TOA). Here $\\${fn} C$ is ${rule}, so $\\${fn} C = \\frac{${key[0]}}{${key[1]}}${gcd(key[0], key[1]) > 1 ? ` = ${texQ(Q(key[0], key[1]))}` : ''}$. Always reduce the ratio if the answer choices are reduced.`,
      ...mc(r, rat(key[0], key[1], `Correct. $\\${fn} C$ is ${rule}.`), wrongs),
      steps: stepsTrigRatio({ AB, BC, AC, fn, key, rule }),
      figure: {
        type: 'geom',
        alt: `Right triangle ABC with the right angle at B, AB = ${AB} and BC = ${BC}.`,
        ...rightTri(['B', 'C', 'A'], BC, AB),
        segments: [{ from: 'B', to: 'A', label: `${AB}` }, { from: 'B', to: 'C', label: `${BC}` }],
      },
      _params: { AB, BC, fn },
    };
  },
  check(q, h) {
    const { AB, BC, fn } = q._params;
    // Coordinates: B at origin, A on the y-axis, C on the x-axis.
    const A = [0, AB]; const C = [BC, 0];
    const ang = Math.atan2(A[1] - C[1], A[0] - C[0]); // direction C -> A
    const angleC = Math.atan2(Math.abs(Math.sin(ang)), Math.abs(Math.cos(ang))) ; // interior angle at C
    const val = Math[fn](angleC);
    q.choices.forEach((txt, i) => {
      if (h.approx(h.numOf(txt), val, 1e-9) !== (i === q.answer)) fail(`choice ${i} vs ${val}`);
    });
  },
};

function stepsLadder({ base, len, height, what }) {
  const item = what === 'ladder' ? 'ladder' : 'wire';
  return {
    hand: [
      `The ${item} is the hypotenuse ($${len}$ feet) of a right triangle, the distance along the ground is one leg ($${base}$ feet), and the height $h$ is the other leg.`,
      `Use the Pythagorean theorem, $a^{2} + b^{2} = c^{2}$: $${base}^{2} + h^{2} = ${len}^{2}$.`,
      `Square the numbers: $${base * base} + h^{2} = ${len * len}$.`,
      `Subtract ${base * base} from both sides: $h^{2} = ${height * height}$.`,
      `Take the positive square root: $h = \\sqrt{${height * height}} = ${height}$, so the height is $${height}$ feet.`,
    ],
    desmos: [
      `Type $\\sqrt{${len}^{2} - ${base}^{2}}$ on line 1 (press the right arrow after each exponent). This is the hypotenuse squared minus the known leg squared, under a square root.`,
      `Desmos shows $${height}$, so the height is $${height}$ feet.`,
    ],
  };
}

const ladder = {
  id: 'geo-right-triangle-word',
  lesson: {
    title: 'Use the Pythagorean theorem in a ladder or wire word problem',
    idea: 'Draw the right triangle the story describes. The ladder or wire is the hypotenuse, and the ground and the vertical object are the legs. Put the lengths into $a^{2} + b^{2} = c^{2}$, solve for the unknown leg, and take the square root.',
    trap: 'Adding the two given lengths or subtracting them instead of squaring, and forgetting that the hypotenuse is the longest side.',
  },
  skill: SK.trig,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const [leg, hgt, hyp] = pick(r, TRIPLES);
    const t = ri(r, 1, 4);
    const [base, height, len] = [leg * t, hgt * t, hyp * t];
    const sc = pick(r, [
      { text: `A ${len}-foot ladder leans against a vertical wall. The bottom of the ladder is ${base} feet from the base of the wall, on level ground. How many feet above the ground does the top of the ladder touch the wall?`, what: 'ladder' },
      { text: `A ${len}-foot wire is attached to the top of a vertical pole and to a point on level ground ${base} feet from the base of the pole. How many feet tall is the pole?`, what: 'wire' },
    ]);
    const v = (val, note) => ({ t: String(val), v: val, note });
    return {
      prompt: sc.text,
      explanation: `The ${sc.what === 'ladder' ? 'wall, the ground, and the ladder' : 'pole, the ground, and the wire'} form a right triangle. The ${sc.what === 'ladder' ? 'ladder' : 'wire'} is the hypotenuse (${len} feet), and the distance along the ground, ${base} feet, is one leg. The height is the other leg, so $${base}^2 + h^2 = ${len}^2$. Then $h^2 = ${len * len} - ${base * base} = ${height * height}$ and $h = ${height}$ feet. Note that the hypotenuse is the longest side and is never one of the values you add in the Pythagorean theorem's left side. In Desmos, evaluate $\\sqrt{${len}^2 - ${base}^2}$.`,
      ...mc(r,
        v(height, `Correct. $h = \\sqrt{${len}^2 - ${base}^2} = ${height}$.`),
        [
          v(len - base, `Subtracted the two lengths instead of using the Pythagorean theorem.`),
          v(len + base, `Added the two lengths; the height is a leg of a right triangle, and the hypotenuse is the longest side.`),
          v(len * len - base * base, `Found $${len}^2 - ${base}^2$ but did not take the square root to get $h$ itself.`),
          root(len * len + base * base, `Added the squares (${len * len} + ${base * base}) as if the hypotenuse were unknown, then took the square root.`),
          root(len - base, `Left out the squares: $\\sqrt{${len} - ${base}}$ instead of $\\sqrt{${len}^2 - ${base}^2}$.`),
          t > 1 && v(hgt, `Spotted the ${leg}-${hgt}-${hyp} pattern but did not multiply by ${t} to match the given lengths.`),
        ]),
      steps: { ...stepsLadder({ base, len, height, what: sc.what }), figure: figLadder({ base, height, len, what: sc.what }) },
      _params: { base, len },
    };
  },
  check(q, h) {
    const { base, len } = q._params;
    const hh = h.numOf(q.choices[q.answer]);
    if (!h.approx(hh * hh + base * base, len * len)) fail('Pythagorean relation fails');
  },
};

function stepsCofunction({ k, c, x }) {
  const kx = k === 1 ? 'x' : `${k}x`;
  const cs = c < 0 ? '-' : '+';
  const ca = Math.abs(c);
  return {
    hand: [
      `The sine of one acute angle equals the cosine of another exactly when the angles are complementary, so they add to $90^\\circ$: $${kx} + (x ${cs} ${ca}) = 90$.`,
      `Combine like terms: $${k + 1}x ${cs} ${ca} = 90$.`,
      `${c < 0 ? 'Add' : 'Subtract'} ${ca} ${c < 0 ? 'to' : 'from'} both sides: $${k + 1}x = ${90 - c}$.`,
      `Divide both sides by ${k + 1}: $x = ${x}$.`,
      `So $x = ${x}$. Check: the angles are $${k * x}^\\circ$ and $${x + c}^\\circ$, which add to $90^\\circ$.`,
    ],
    desmos: [
      `When the sine of one acute angle equals the cosine of another, the two angles add to $90^\\circ$.`,
      ...solverSteps(`${kx} + (x ${cs} ${ca})`, 90, x),
      `So $x = ${x}$. You never type sin or cos, so degrees or radians does not matter.`,
    ],
  };
}

const cofunction = {
  id: 'geo-trig-cofunction',
  lesson: {
    title: 'Use the cofunction identity when sine equals cosine',
    idea: 'For acute angles, $\\sin A = \\cos B$ exactly when $A + B = 90^\\circ$. Add the two angle expressions, set the sum equal to $90$, and solve for $x$.',
    trap: 'Setting the two angle expressions equal to each other, which is the rule for $\\sin A = \\sin B$, not for $\\sin A = \\cos B$.',
  },
  skill: SK.trig,
  difficulty: 'medium',
  format: 'spr',
  make(r) {
    const x = ri(r, 4, 28);
    const k = ri(r, 1, 4);
    const c = 90 - (k + 1) * x;
    if (c === 0 || Math.abs(c) > 45 || x + c <= 5 || k * x >= 85) reject();
    const kx = k === 1 ? 'x' : `${k}x`;
    return {
      prompt: `If $\\sin(${kx}^\\circ) = \\cos((x ${c < 0 ? '-' : '+'} ${Math.abs(c)})^\\circ)$, where $${kx}$ and $x ${c < 0 ? '-' : '+'} ${Math.abs(c)}$ are the measures, in degrees, of acute angles, what is the value of $x$?`,
      explanation: `Sine and cosine are cofunctions: $\\sin\\theta = \\cos(90^\\circ - \\theta)$ for acute angles, so two angles with $\\sin A = \\cos B$ must add to $90^\\circ$. Here that means $${kx} + (x ${c < 0 ? '-' : '+'} ${Math.abs(c)}) = 90$. Combine like terms: $${k + 1}x ${c < 0 ? '-' : '+'} ${Math.abs(c)} = 90$, so $${k + 1}x = ${90 - c}$ and $x = ${x}$. Check: the angles are $${k * x}^\\circ$ and $${x + c}^\\circ$, which add to $${k * x + x + c} = 90$. In Desmos, graph $y = \\sin(${kx}^\\circ) - \\cos((x ${c < 0 ? '-' : '+'} ${Math.abs(c)})^\\circ)$ in degree mode and find where it crosses zero.`,
      ...spr(x),
      steps: { ...stepsCofunction({ k, c, x }), figure: figCofunction({ k, x, c }) },
      _params: { k, c },
    };
  },
  check(q) {
    const { k, c } = q._params;
    const x = q.answerValue;
    const rad = (d) => (d * Math.PI) / 180;
    if (Math.abs(Math.sin(rad(k * x)) - Math.cos(rad(x + c))) > 1e-9) fail('sin != cos');
    if (k * x <= 0 || k * x >= 90 || x + c <= 0 || x + c >= 90) fail('angles not acute');
  },
};

function stepsTrigHard({ p, q, t, BC, AB }) {
  return {
    hand: [
      `Angle $C$ is the right angle, so $AB$ is the hypotenuse. For angle $A$, side $BC$ is opposite and side $AC$ is adjacent.`,
      `Tangent is opposite over adjacent: $\\tan A = \\frac{BC}{AC} = \\frac{${p}}{${q}}$.`,
      `Since $BC = ${BC} = ${p} \\cdot ${t}$, the triangle is the ${p}-${q} triangle scaled by ${t}, so $AC = ${q} \\cdot ${t} = ${q * t}$.`,
      `Use the Pythagorean theorem for the hypotenuse: $AB = \\sqrt{${BC}^{2} + ${q * t}^{2}} = \\sqrt{${BC * BC + q * q * t * t}} = ${AB}$.`,
      `So $AB = ${AB}$.`,
    ],
    desmos: [
      `Type $${BC} * ${q} / ${p}$ on line 1. This is $AC$, because $\\frac{BC}{AC} = \\frac{${p}}{${q}}$. Desmos shows $${q * t}$.`,
      `Type $\\sqrt{${BC}^{2} + ${q * t}^{2}}$ on line 2 (press the right arrow after each exponent). Desmos shows $${AB}$.`,
      `So $AB = ${AB}$.`,
    ],
  };
}

const trigHard = {
  id: 'geo-trig-find-hypotenuse',
  lesson: {
    title: 'Find the hypotenuse from a tangent ratio and one leg',
    idea: 'Tangent is opposite over adjacent, so a given $\\tan A$ tells you the ratio of the two legs. Scale that ratio to match the leg you know to get the other leg, then use the Pythagorean theorem to find the hypotenuse.',
    trap: 'Giving the length of the other leg instead of the hypotenuse, or putting the tangent ratio upside down.',
  },
  skill: SK.trig,
  difficulty: 'hard',
  format: 'spr',
  make(r) {
    const [a, b, c] = pick(r, TRIPLES);
    const t = ri(r, 2, 9);
    const swap = chance(r);
    const [p, q] = swap ? [b, a] : [a, b];
    // tan A = p/q, BC (opposite A) = p t, AB (hypotenuse) = c t.
    const BC = p * t;
    const AB = c * t;
    return {
      prompt: `In triangle $ABC$, angle $C$ is a right angle, $\\tan A = \\frac{${p}}{${q}}$, and $BC = ${BC}$. What is the length of $AB$?`,
      explanation: `Tangent is opposite over adjacent. For angle $A$, side $BC$ is opposite and side $AC$ is adjacent, so $\\frac{BC}{AC} = \\frac{${p}}{${q}}$. Since $BC = ${BC} = ${p} \\cdot ${t}$, the triangle is a scaled copy of a triangle with legs ${p} and ${q}, scaled by ${t}, and $AC = ${q} \\cdot ${t} = ${q * t}$. Now use the Pythagorean theorem, because $AB$ is the hypotenuse: $AB = \\sqrt{${BC}^2 + ${q * t}^2} = \\sqrt{${BC * BC + q * q * t * t}} = ${AB}$. The ${p}-${q}-${c} right triangle is one of the common Pythagorean triples, which gives the same result: $${c} \\cdot ${t} = ${AB}$. Do not answer ${q * t}; that is the length of the other leg, $AC$.`,
      ...spr(AB),
      steps: stepsTrigHard({ p, q, t, BC, AB }),
      figure: {
        type: 'geom',
        alt: `Right triangle ABC with the right angle at C and BC = ${BC}.`,
        ...rightTri(['C', 'A', 'B'], q * t, BC),
        segments: [{ from: 'C', to: 'B', label: `${BC}` }],
      },
      _params: { p, q, BC },
    };
  },
  check(q) {
    const { p, q: qq, BC } = q._params;
    // C at origin, B on the y-axis, A on the x-axis so that tan A = BC / AC.
    const AC = BC / (p / qq);
    const AB = Math.hypot(BC, AC);
    if (Math.abs(AB - q.answerValue) > 1e-9) fail(`AB computes to ${AB}`);
  },
};

/* ---------------------------------------------------------------- circles */

function stepsCircleCenter({ h, k, rad }) {
  const ex = lin(1, -h);
  const ey = lin(1, -k, 'y');
  return {
    hand: [
      `Compare the equation with the standard form $(x - h)^{2} + (y - k)^{2} = r^{2}$, where $(h, k)$ is the center.`,
      `Compare $(${ex})^{2}$ with $(x - h)^{2}$: $h = ${h}$.`,
      `Compare $(${ey})^{2}$ with $(y - k)^{2}$: $k = ${k}$.`,
      `The center is $(${h}, ${k})$.`,
    ],
    desmos: [
      `Type $(${ex})^{2} + (${ey})^{2} = ${rad * rad}$ on line 1 (press the right arrow after each exponent).${zoomHint([[h, k + rad], [h, k - rad]], 'The top and bottom of the circle')}`,
      `Click the circle. Desmos marks its top and bottom points with grey dots. Click each one: they read $(${h}, ${k + rad})$ and $(${h}, ${k - rad})$.`,
      `The center sits on the line between them, halfway up. Both points have $x = ${h}$, and halfway between $${k + rad}$ and $${k - rad}$ is $${k}$.`,
      `The center is $(${h}, ${k})$.`,
    ],
  };
}

const circleCenter = {
  id: 'geo-circle-equation-center',
  lesson: {
    title: 'Find the center of a circle from its equation',
    idea: 'A circle with center $(h, k)$ and radius $r$ has the equation $(x - h)^{2} + (y - k)^{2} = r^{2}$. Compare each squared factor in the given equation with this form to read off $h$ and $k$.',
    trap: 'Copying the signs from inside the parentheses instead of reversing them, or swapping the $x$- and $y$-coordinates.',
  },
  skill: SK.circles,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const h = nz(r, -9, 9);
    const k = nz(r, -9, 9);
    if (Math.abs(h) === Math.abs(k)) reject();
    const rad = ri(r, 2, 9);
    const pt = (x, y) => `(${x}, ${y})`;
    return {
      prompt: `$$(${lin(1, -h)})^{2} + (${lin(1, -k, 'y')})^{2} = ${rad * rad}$$ In the $xy$-plane, the graph of the equation above is a circle. What are the coordinates of the center of the circle?`,
      explanation: `The standard form of a circle is $(x - h)^2 + (y - k)^2 = r^2$, where $(h, k)$ is the center and $r$ is the radius. Compare each factor with the standard form: $x ${h < 0 ? '+' : '-'} ${Math.abs(h)}$ matches $x - h$ with $h = ${h}$, and $y ${k < 0 ? '+' : '-'} ${Math.abs(k)}$ matches $y - k$ with $k = ${k}$. The center is $${pt(h, k)}$. The signs inside the parentheses are the opposite of the coordinates. The radius is $\\sqrt{${rad * rad}} = ${rad}$. In Desmos, graph the equation and click the center point.`,
      ...mc(r,
        { t: pt(h, k), note: `Correct. Each coordinate is the opposite of the number added inside its parentheses.` },
        [
          { t: pt(-h, -k), note: `Copied the signs inside the parentheses instead of reversing them.` },
          { t: pt(-h, k), note: `Reversed the sign for $x$ correctly in the wrong direction: the $x$-coordinate has the wrong sign.` },
          { t: pt(h, -k), note: `The $y$-coordinate has the wrong sign; it is the opposite of the number added to $y$.` },
          { t: pt(k, h), note: `Swapped the $x$- and $y$-coordinates.` },
        ]),
      steps: stepsCircleCenter({ h, k, rad }),
      _params: { h, k, rad },
    };
  },
  check(q, h) {
    const { h: ch, k: ck, rad } = q._params;
    const onCircle = (x, y) => (x - ch) ** 2 + (y - ck) ** 2 === rad * rad;
    q.choices.forEach((txt, i) => {
      const [x0, y0] = (txt.match(/-?\d+/g) || []).map(Number);
      const isCenter = onCircle(x0 + rad, y0) && onCircle(x0 - rad, y0) && onCircle(x0, y0 + rad) && onCircle(x0, y0 - rad);
      if (isCenter !== (i === q.answer)) fail(`choice ${i} isCenter=${isCenter}`);
    });
    if (!h) fail('missing helpers');
  },
};

function stepsArcSector({ mode, theta, rad, key }) {
  const arc = mode === 'arc';
  const kt = texPi(key);
  const whole = arc ? 2 * rad : rad * rad;
  const approx = qv(key) * Math.PI;
  return {
    hand: [
      `${arc ? 'An arc' : 'A sector'} is the fraction $\\frac{${theta}}{360}$ of the whole circle's ${arc ? 'circumference' : 'area'}, because a full turn is $360^\\circ$.`,
      arc
        ? `The circumference is $C = 2\\pi r = 2\\pi(${rad}) = ${whole}\\pi$.`
        : `The area of the whole circle is $A = \\pi r^{2} = \\pi(${rad})^{2} = ${whole}\\pi$.`,
      `Multiply: $\\frac{${theta}}{360} \\cdot ${whole}\\pi = ${kt}$.`,
      `The ${arc ? 'arc length' : 'sector area'} is $${kt}$ ${arc ? 'centimeters' : 'square centimeters'}.`,
    ],
    desmos: [
      `Type $(${theta} / 360) * ${arc ? `2 * \\pi * ${rad}` : `\\pi * ${rad}^{2}`}$ on line 1 (type pi for $\\pi$). Desmos shows about $${dec(approx)}$.`,
      `Type each answer choice on its own line, typing pi for $\\pi$. The choice that shows the same decimal is $${kt}$.`,
    ],
  };
}

const arcSector = {
  id: 'geo-circle-arc-sector',
  lesson: {
    title: 'Find an arc length or sector area from a central angle in degrees',
    idea: 'A central angle of $\\theta$ degrees cuts off the fraction $\\frac{\\theta}{360}$ of the circle. Multiply that fraction by the circumference $2\\pi r$ for the arc length, or by the area $\\pi r^{2}$ for the sector area.',
    trap: 'Using the area formula for an arc (or the circumference for a sector), or forgetting to square the radius for the sector.',
  },
  skill: SK.circles,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const theta = pick(r, [30, 45, 60, 90, 120, 135, 150, 180, 240, 270]);
    const rad = ri(r, 2, 12);
    const mode = chance(r) ? 'arc' : 'sector';
    const val = (n, d) => { const q = Q(n, d); return { t: texPi(q), v: qv(q) * Math.PI }; };
    const key = mode === 'arc' ? Q(2 * rad * theta, 360) : Q(rad * rad * theta, 360);
    if (key.d > 4 || key.n === 0) reject();
    const o = (n, d, note) => ({ ...val(n, d), note });
    const noPi = (n, d, note) => { const q = Q(n, d); return { t: texQ(q), v: qv(q), note }; };
    const ask = mode === 'arc' ? 'the length of the arc' : 'the area of the sector';
    return {
      prompt: `A circle has a radius of ${rad} centimeters. A central angle of $${theta}^\\circ$ intercepts an arc of the circle. What is ${ask}${mode === 'arc' ? ', in centimeters' : ', in square centimeters'}?`,
      explanation: mode === 'arc'
        ? `An arc is the fraction $\\frac{${theta}}{360}$ of the whole circle's circumference. The circumference is $2\\pi r = 2\\pi(${rad}) = ${2 * rad}\\pi$. The arc length is $\\frac{${theta}}{360} \\cdot ${2 * rad}\\pi = ${texPi(key)}$ centimeters. The central angle is out of 360 degrees (a full turn), and the formula uses the circumference with $2\\pi r$, not the area formula $\\pi r^2$. In Desmos, evaluate $\\frac{${theta}}{360} \\cdot 2\\pi \\cdot ${rad}$ and compare with each choice's decimal value.`
        : `A sector is the fraction $\\frac{${theta}}{360}$ of the whole circle's area. The area of the circle is $\\pi r^2 = \\pi(${rad})^2 = ${rad * rad}\\pi$. The sector area is $\\frac{${theta}}{360} \\cdot ${rad * rad}\\pi = ${texPi(key)}$ square centimeters. Use the area formula $\\pi r^2$ (radius squared), not the circumference $2\\pi r$. In Desmos, evaluate $\\frac{${theta}}{360} \\cdot \\pi \\cdot ${rad}^2$ and compare with each choice's decimal value.`,
      ...mc(r,
        { ...val(key.n, key.d), note: `Correct. ${mode === 'arc' ? 'Arc length' : 'Sector area'} is $\\frac{${theta}}{360}$ of the ${mode === 'arc' ? 'circumference' : 'area'}.` },
        mode === 'arc'
          ? [
            o(rad * theta, 360, `Used $\\pi r$ for the circumference, forgetting the factor of 2 (the circumference is $2\\pi r$).`),
            o(rad * rad * theta, 360, `Used the area formula $\\pi r^2$ instead of the circumference $2\\pi r$.`),
            o(2 * rad, 1, `Gave the circumference of the whole circle, ignoring the fraction $\\frac{${theta}}{360}$.`),
            o(2 * rad * theta, 180, `Divided by 180 instead of 360 (a half-turn instead of a full turn).`),
            noPi(2 * rad * theta, 360, `Left out the $\\pi$, using $2r = ${2 * rad}$ for the circumference instead of $2\\pi r = ${2 * rad}\\pi$.`),
            o(2 * theta, 360, `Converted $${theta}^\\circ$ to radians but did not multiply by the radius ${rad}.`),
            o(2 * rad * (360 - theta), 360, `Found the major arc, the other $${360 - theta}^\\circ$ of the circle, instead of the arc the $${theta}^\\circ$ angle intercepts.`),
          ]
          : [
            o(2 * rad * theta, 360, `Found the arc length (using $2\\pi r$) instead of the sector's area.`),
            o(rad * rad, 1, `Gave the area of the whole circle, ignoring the fraction $\\frac{${theta}}{360}$.`),
            o(rad * theta, 360, `Used $\\pi r$ instead of $\\pi r^2$, forgetting to square the radius.`),
            o(rad * rad * theta, 180, `Divided by 180 instead of 360.`),
            noPi(rad * rad * theta, 360, `Left out the $\\pi$, using $r^2 = ${rad * rad}$ for the area of the circle instead of $\\pi r^2 = ${rad * rad}\\pi$.`),
            o(rad * rad * (360 - theta), 360, `Found the area of the larger sector, the other $${360 - theta}^\\circ$ of the circle, instead of the sector with the $${theta}^\\circ$ angle.`),
          ]),
      steps: stepsArcSector({ mode, theta, rad, key }),
      figure: sectorFig({
        deg: theta,
        radius: `${rad}`,
        angle: `${theta}°`,
        sector: mode === 'sector',
        alt: `A circle with a radius of ${rad} and a central angle of ${theta}°, with the ${mode === 'arc' ? 'intercepted arc drawn bold' : 'sector shaded'}.`,
      }),
      _params: { mode, theta, rad },
    };
  },
  check(q, h) {
    const { mode, theta, rad } = q._params;
    // Sum thin slices (1 degree each) rather than using the fraction formula.
    let total = 0;
    for (let deg = 0; deg < theta; deg += 1) total += mode === 'arc' ? (2 * Math.PI * rad) / 360 : (Math.PI * rad * rad) / 360;
    if (!h.approx(h.evalTex(q.choices[q.answer]), total, 1e-9)) fail(`slice total ${total}`);
    q.choices.forEach((txt, i) => {
      if (i !== q.answer && h.approx(h.evalTex(txt), total, 1e-9)) fail('distractor equals key');
    });
  },
};

function stepsCircleRadius({ h, k, rad, A, B, C }) {
  const ex = `x ${h < 0 ? '+' : '-'} ${Math.abs(h)}`;
  const ey = `y ${k < 0 ? '+' : '-'} ${Math.abs(k)}`;
  return {
    hand: [
      `Complete the square in $x$ and in $y$ to reach the standard form $(x - h)^{2} + (y - k)^{2} = r^{2}$.`,
      `For $x$: half of $${A}$ is $${-h}$, and its square is $${h * h}$. For $y$: half of $${B}$ is $${-k}$, and its square is $${k * k}$.`,
      `Add ${h * h} and ${k * k} to both sides: $(${ex})^{2} + (${ey})^{2} = ${C} + ${h * h} + ${k * k} = ${rad * rad}$.`,
      `The right side is $r^{2}$, so $r^{2} = ${rad * rad}$.`,
      `Take the square root: $r = ${rad}$.`,
    ],
    desmos: [
      `Type $${poly([[1, 'x^2'], [1, 'y^2'], [A, 'x'], [B, 'y']])} = ${C}$ on line 1, exactly as written (press the right arrow after each exponent).${zoomHint([[h, k + rad], [h, k - rad]], 'The top and bottom of the circle')}`,
      `Click the circle. Desmos marks its top and bottom points with grey dots. Click each one: they read $(${h}, ${k + rad})$ and $(${h}, ${k - rad})$.`,
      `Those points are the ends of a vertical diameter. Their $y$-coordinates, $${k + rad}$ and $${k - rad}$, are $${2 * rad}$ apart, so the diameter is $${2 * rad}$.`,
      `The radius is half the diameter: $r = ${rad}$.`,
    ],
  };
}

const circleRadius = {
  id: 'geo-circle-complete-square',
  lesson: {
    title: 'Find the radius of a circle by completing the square',
    idea: 'When the equation of a circle is expanded, with $x^{2}$, $y^{2}$, and $x$ and $y$ terms, complete the square for $x$ and for $y$. Add the same amounts to both sides until the equation looks like $(x - h)^{2} + (y - k)^{2} = r^{2}$, then take the square root of the right side.',
    trap: 'Stopping at $r^{2}$ and giving that as the radius, or forgetting to add the completing-the-square terms to the right side.',
  },
  skill: SK.circles,
  difficulty: 'hard',
  format: 'spr',
  make(r) {
    const h = nz(r, -8, 8);
    const k = nz(r, -8, 8);
    const rad = ri(r, 2, 9);
    const A = -2 * h;
    const B = -2 * k;
    const C = rad * rad - h * h - k * k;
    if (C === 0) reject();
    return {
      prompt: `The equation $${poly([[1, 'x^{2}'], [1, 'y^{2}'], [A, 'x'], [B, 'y']])} = ${C}$ defines a circle in the $xy$-plane. What is the radius of the circle?`,
      explanation: `Rewrite the equation in the standard form $(x - h)^2 + (y - k)^2 = r^2$ by completing the square in each variable. For the $x$ terms, take half of the coefficient ${A}, which is ${-h}, and add its square, $${h * h}$, to both sides; for the $y$ terms, half of ${B} is ${-k}, and its square is $${k * k}$. The equation becomes $(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2 + (y ${k < 0 ? '+' : '-'} ${Math.abs(k)})^2 = ${C} + ${h * h} + ${k * k} = ${rad * rad}$. So the center is $(${h}, ${k})$ and $r^2 = ${rad * rad}$, which means $r = ${rad}$. The right side of the standard form is $r^2$, so you must take a square root; stopping at ${rad * rad} is the most common mistake, and so is forgetting to add the two completing-the-square terms to the right side. In Desmos, graph the equation and read the distance from the center to any point on the circle.`,
      ...spr(rad),
      steps: stepsCircleRadius({ h, k, rad, A, B, C }),
      _params: { A, B, C },
    };
  },
  check(q) {
    const { A, B, C } = q._params;
    const cx = -A / 2; const cy = -B / 2; const rr = q.answerValue;
    const on = (x, y) => Math.abs(x * x + y * y + A * x + B * y - C) < 1e-9;
    if (!(on(cx + rr, cy) && on(cx - rr, cy) && on(cx, cy + rr) && on(cx, cy - rr))) fail('points at distance r from center are not on the circle');
  },
};

/* ------------------------------------------------ special right triangles */

/** Radicals (n/d) * sqrt(r) kept in simplest form. */
const squareFree = (r) => {
  let out = 1;
  let rest = r;
  for (let f = 2; f * f <= rest; f += 1) {
    while (rest % (f * f) === 0) { out *= f; rest /= f * f; }
  }
  return [out, rest];
};
const R = (n, d = 1, r = 1) => {
  const [o, s] = squareFree(r);
  const q = Q(n * o, d);
  return { n: q.n, d: q.d, r: s };
};
const Rmul = (x, y) => R(x.n * y.n, x.d * y.d, x.r * y.r);
const Rdiv = (x, y) => R(x.n * y.d, x.d * y.n * y.r, x.r * y.r);
const Rval = (x) => (x.n / x.d) * Math.sqrt(x.r);
function Rtex(x) {
  if (x.r === 1) return texQ(Q(x.n, x.d));
  const top = `${x.n === 1 ? '' : x.n}\\sqrt{${x.r}}`;
  return x.d === 1 ? top : `\\frac{${top}}{${x.d}}`;
}
/** A choice for the square root of n in simplest radical form (a whole number when n is a perfect square). */
const root = (n, note) => { const x = R(1, 1, n); return { t: Rtex(x), v: Rval(x), note }; };

const specialTriangles = {
  id: 'geo-special-right-triangles',
  lesson: {
    title: 'Use the side ratios of 30-60-90 and 45-45-90 triangles',
    idea: 'The reference sheet gives the side ratios of the two special right triangles: $x$, $x\\sqrt{3}$, $2x$ for a 30-60-90 triangle and $x$, $x$, $x\\sqrt{2}$ for a 45-45-90 triangle. Work out which side is opposite which angle, match the length you are given to its ratio to find $x$, then put $x$ into the ratio for the side you want.',
    trap: 'Mixing up the shorter leg, the longer leg and the hypotenuse, or using $\\sqrt{2}$ in a 30-60-90 triangle (or $\\sqrt{3}$ in a 45-45-90 triangle).',
  },
  skill: SK.trig,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const A = pick(r, [30, 45, 60]);
    const a = ri(r, 2, 12);
    const is45 = A === 45;
    const roles = is45 ? { S: R(a), H: R(a, 1, 2) } : { S: R(a), L: R(a, 1, 3), H: R(2 * a) };
    const nm = is45 ? { S: 'leg', H: 'hypotenuse' } : { S: 'shorter leg', L: 'longer leg', H: 'hypotenuse' };
    const form = is45 ? { S: 'x', H: 'x\\sqrt{2}' } : { S: 'x', L: 'x\\sqrt{3}', H: '2x' };
    const subs = is45
      ? { S: `${a}`, H: `${a}\\sqrt{2}` }
      : { S: `${a}`, L: `${a}\\sqrt{3}`, H: `2(${a}) = ${2 * a}` };
    const tForm = is45 ? { S: 't', H: 't\\sqrt{2}' } : { S: 't', L: 't\\sqrt{3}', H: '2t' };
    const tDef = is45
      ? { S: `${a}`, H: `${a}\\sqrt{2} / \\sqrt{2}` }
      : { S: `${a}`, L: `${a}\\sqrt{3} / \\sqrt{3}`, H: `${2 * a} / 2` };
    const sideRole = is45
      ? { AB: 'S', BC: 'S', AC: 'H' }
      : { AB: A === 30 ? 'L' : 'S', BC: A === 30 ? 'S' : 'L', AC: 'H' };
    const pairs = is45
      ? [['AB', 'AC'], ['BC', 'AC'], ['AC', 'AB'], ['AC', 'BC']]
      : [['AB', 'BC'], ['AB', 'AC'], ['BC', 'AB'], ['BC', 'AC'], ['AC', 'AB'], ['AC', 'BC']];
    const [gs, ks] = pick(r, pairs);
    const rg = sideRole[gs];
    const rk = sideRole[ks];
    const G = roles[rg];
    const K = roles[rk];
    const opt = (x, note) => ({ t: Rtex(x), v: Rval(x), note });

    const wrongs = Object.keys(roles).filter((o) => o !== rk).map((o) => opt(roles[o], o === rg
      ? `Repeated the given length of $${gs}$; side $${ks}$ is the ${nm[rk]}, which has a different length.`
      : `This is the length of the ${nm[o]}, not of the ${nm[rk]} $${ks}$.`));
    wrongs.push(opt(Rmul(G, R(1, 1, is45 ? 3 : 2)), is45
      ? 'Used the factor $\\sqrt{3}$ from a 30-60-90 triangle in a 45-45-90 triangle.'
      : 'Used the factor $\\sqrt{2}$ from a 45-45-90 triangle in a 30-60-90 triangle.'));
    wrongs.push(opt(Rmul(G, Rdiv(G, K)), 'Used the ratio upside down: multiplied by the reciprocal of the correct scale factor.'));
    wrongs.push(opt(Rmul(K, R(2)), 'Doubled the correct length.'));
    wrongs.push(opt(Rmul(K, R(1, 2)), 'Halved the correct length.'));
    // The root mistakes depend on which side carries the root: undoing it
    // (given side) or applying it (wanted side).
    const root = is45 ? 2 : 3;
    const rootRole = is45 ? 'H' : 'L';
    if (rg === rootRole) {
      wrongs.push(opt(Rdiv(K, R(1, 1, root)), `Divided $${gs}$ by $${root}$ instead of by $\\sqrt{${root}}$ when finding $x$.`));
    }
    if (rk === rootRole) {
      wrongs.push(opt(Rmul(K, R(1, root)), `Divided by $\\sqrt{${root}}$ instead of multiplying by it.`));
    }
    // Each role's multiple of x, and the same with the other triangle's root swapped in.
    const f = is45 ? { S: R(1), H: R(1, 1, 2) } : { S: R(1), L: R(1, 1, 3), H: R(2) };
    const fSwap = is45 ? { S: R(1), H: R(1, 1, 3) } : { S: R(1), L: R(1, 1, 2), H: R(2) };
    if (is45 || rg === 'L' || rk === 'L') {
      wrongs.push(opt(Rmul(G, Rdiv(fSwap[rk], fSwap[rg])), is45
        ? `Used $x\\sqrt{3}$ for the hypotenuse, from a 30-60-90 triangle, instead of $x\\sqrt{2}$.`
        : `Used $x\\sqrt{2}$ for the longer leg, from a 45-45-90 triangle, instead of $x\\sqrt{3}$.`));
    }
    if (!is45) {
      const other = ['S', 'L', 'H'].find((o) => o !== rg && o !== rk);
      wrongs.push(opt(Rmul(G, Rdiv(f[rk], f[other])), `Took $${gs}$ to be the ${nm[other]} ($${form[other]}$) instead of the ${nm[rg]}, so matched it to the wrong part of the ratio.`));
    }
    if (is45 && rk === 'H') {
      wrongs.push(opt(R(1, 1, 2 * a), `Used the Pythagorean theorem but left out the squares: $\\sqrt{${a} + ${a}}$ instead of $\\sqrt{${a}^2 + ${a}^2}$.`));
    }

    const triName = is45 ? '45-45-90' : '30-60-90';
    const ratioText = is45
      ? 'The reference sheet gives the side lengths of a 45-45-90 triangle as $x$, $x$, and $x\\sqrt{2}$ (leg, leg, hypotenuse).'
      : 'The reference sheet gives the side lengths of a 30-60-90 triangle as $x$, $x\\sqrt{3}$, and $2x$ (shorter leg, longer leg, hypotenuse).';
    const matchText = is45
      ? 'Sides $AB$ and $BC$ are the equal legs, and $AC$ is the hypotenuse.'
      : `The shorter leg is opposite the $30^\\circ$ angle and the longer leg is opposite the $60^\\circ$ angle. So $BC$ is the ${nm[sideRole.BC]}, $AB$ is the ${nm[sideRole.AB]}, and $AC$ is the hypotenuse.`;

    return {
      prompt: `In right triangle $ABC$, the right angle is at $B$ and angle $A$ measures $${A}^\\circ$. $${gs} = ${Rtex(G)}$. What is the length of $${ks}$?`,
      explanation: `Angle $A$ measures $${A}^\\circ$ and the right angle is at $B$, so angle $C$ measures $${90 - A}^\\circ$ and this is a ${triName} triangle. ${ratioText} Side $${gs}$ is the ${nm[rg]} and side $${ks}$ is the ${nm[rk]}. Match the given length to its form to find $x = ${a}$, then substitute into the form for $${ks}$ to get $${ks} = ${Rtex(K)}$. The most common error is mixing up which side is the shorter leg, the longer leg, and the hypotenuse.`,
      ...mc(r, opt(K, `Correct. The ${nm[rk]} is $${form[rk]}$ and $x = ${a}$.`), wrongs),
      figure: (() => {
        const ends = { AB: ['B', 'A'], BC: ['B', 'C'], AC: ['A', 'C'] }[gs];
        const fig = {
          type: 'geom',
          alt: `Right triangle ABC with the right angle at B, angle A marked ${A}°, and side ${gs} marked ${uni(Rtex(G))}.`,
          ...rightTri(['B', 'A', 'C'], Math.cos(toRad(A)), Math.sin(toRad(A))),
          segments: [{ from: ends[0], to: ends[1], label: uni(Rtex(G)) }],
        };
        fig.angles.push({ at: 'A', from: 'C', to: 'B', label: `${A}°` });
        return fig;
      })(),
      steps: {
        hand: [
          `Angle $A$ is $${A}^\\circ$ and angle $B$ is $90^\\circ$, so angle $C$ is $${90 - A}^\\circ$. That makes this a ${triName} triangle.`,
          ratioText,
          matchText,
          rg === 'S'
            ? `Side $${gs} = ${Rtex(G)}$ is ${is45 ? 'a' : 'the'} ${nm.S}, so $x = ${a}$.`
            : `Side $${gs} = ${Rtex(G)}$ is the ${nm[rg]}, which is $${form[rg]}$. So $${form[rg]} = ${Rtex(G)}$ and $x = ${a}$.`,
          rk === 'S'
            ? `Side $${ks}$ is ${is45 ? 'a' : 'the'} ${nm.S}, so it equals $x = ${a}$.`
            : `Side $${ks}$ is the ${nm[rk]}, which is $${form[rk]}$. With $x = ${a}$, that is $${subs[rk]}$.`,
          `So $${ks} = ${Rtex(K)}$.`,
        ],
        desmos: [
          rg === 'S'
            ? `The given side is ${is45 ? 'a' : 'the'} ${nm.S}, so it is the $x$ in the ratio. Desmos keeps $x$ for the graph, so type $t = ${a}$ on line 1.`
            : `Use $t$ for the $x$ in the ratio, because Desmos keeps $x$ for the graph. Type $t = ${tDef[rg]}$ on line 1. Desmos shows $t = ${a}$.`,
          `Type $${tForm[rk]}$ on line 2 for the ${nm[rk]}. Desmos shows about $${dec(Rval(K))}$.`,
          `Type each answer choice on its own line (type sqrt for the root). The choice with the same decimal is $${Rtex(K)}$.`,
        ],
      },
      _params: { A, gs, ks, g: Rval(G) },
    };
  },
  check(q, h) {
    const { A, gs, ks, g } = q._params;
    const th = (A * Math.PI) / 180;
    // Each side as a fraction of the hypotenuse, from the sine and cosine of angle A.
    const frac = { AC: 1, BC: Math.sin(th), AB: Math.cos(th) };
    const want = (g / frac[gs]) * frac[ks];
    if (!h.approx(h.numOf(q.choices[q.answer]), want, 1e-9)) fail(`${ks} should be ${want}`);
    q.choices.forEach((txt, i) => {
      if (i !== q.answer && h.approx(h.numOf(txt), want, 1e-9)) fail(`distractor ${i} equals the key`);
    });
  },
};

/* ----------------------------------------------- sphere, cone, pyramid volume */

const volumeSolids = {
  id: 'geo-volume-sphere-cone-pyramid',
  lesson: {
    title: 'Find the volume of a sphere, cone, or pyramid from the reference sheet',
    idea: 'The reference sheet gives these volumes: a sphere is $\\frac{4}{3}\\pi r^{3}$, a cone is $\\frac{1}{3}\\pi r^{2} h$, and a pyramid is one third of length times width times height. Write the formula, change a diameter to a radius if needed, substitute, and simplify. If the volume is given, substitute it and solve for the missing dimension.',
    trap: 'Leaving out the $\\frac{1}{3}$ for a cone or pyramid, squaring where the formula cubes (or the reverse), or using the diameter where the formula needs the radius.',
  },
  skill: SK.area,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const mode = pick(r, ['sphere', 'cone', 'pyramid', 'cone-height']);
    const useDiam = chance(r);
    const piOpt = (n, d, note) => ({ t: texPi(Q(n, d)), v: (n / d) * Math.PI, note });
    const plain = (n, d, note) => { const qq = Q(n, d); return { t: texQ(qq), v: qv(qq), note }; };
    let prompt; let explanation; let key; let wrongs; let hand; let desmos; let params; let figure;

    if (mode === 'sphere') {
      const rad = pick(r, [2, 3, 4, 5, 6, 9]);
      prompt = `A sphere has a ${useDiam ? `diameter of ${2 * rad}` : `radius of ${rad}`} centimeters. What is the volume, in cubic centimeters, of the sphere?`;
      key = piOpt(4 * rad ** 3, 3, `Correct. $V = \\frac{4}{3}\\pi r^{3}$ with $r = ${rad}$.`);
      wrongs = [
        piOpt(4 * rad * rad, 3, 'Squared the radius instead of cubing it.'),
        piOpt(4 * rad ** 3, 1, 'Left out the division by 3: used $4\\pi r^{3}$.'),
        piOpt(rad ** 3, 3, 'Used $\\frac{1}{3}\\pi r^{3}$ instead of $\\frac{4}{3}\\pi r^{3}$.'),
        piOpt(4 * rad * rad, 1, 'Used $4\\pi r^{2}$, the surface area of a sphere, instead of its volume.'),
        useDiam && piOpt(4 * (2 * rad) ** 3, 3, `Used the diameter ${2 * rad} as if it were the radius.`),
      ];
      explanation = `The volume of a sphere is $V = \\frac{4}{3}\\pi r^{3}$, which is given on the reference sheet. ${useDiam ? `The diameter is ${2 * rad}, so the radius is ${rad}. ` : ''}Substitute $r = ${rad}$: $V = \\frac{4}{3}\\pi(${rad})^{3} = \\frac{4}{3}\\pi \\cdot ${rad ** 3} = ${key.t}$ cubic centimeters. Remember that the radius is cubed, not squared, and that the factor is $\\frac{4}{3}$.`;
      hand = [
        ...(useDiam ? [`The diameter is ${2 * rad}, so the radius is half of it: $r = ${rad}$.`] : []),
        'Write the volume formula for a sphere from the reference sheet: $V = \\frac{4}{3}\\pi r^{3}$.',
        `Substitute $r = ${rad}$: $V = \\frac{4}{3}\\pi(${rad})^{3}$.`,
        `Cube the radius: $${rad}^{3} = ${rad ** 3}$, so $V = \\frac{4}{3}\\pi \\cdot ${rad ** 3} = \\frac{${4 * rad ** 3}}{3}\\pi$.`,
        `Simplify: $V = ${key.t}$ cubic centimeters.`,
      ];
      desmos = [
        `Type $(4 / 3) * \\pi * ${rad}^{3}$ on line 1 (type pi for $\\pi$). Desmos shows about $${dec(key.v)}$.`,
        `Type each answer choice on its own line, typing pi for $\\pi$. The choice that shows the same value is $${key.t}$.`,
      ];
      params = { mode, rad };
      figure = roundSolid('sphere', rad, 0, useDiam ? { d: `${2 * rad}` } : { r: `${rad}` },
        `A sphere with its ${useDiam ? `diameter of ${2 * rad}` : `radius of ${rad}`} centimeters marked.`);
    } else if (mode === 'cone') {
      const rad = ri(r, 2, 9);
      const hgt = ri(r, 3, 15);
      prompt = `A right circular cone has a base ${useDiam ? `diameter of ${2 * rad}` : `radius of ${rad}`} centimeters and a height of ${hgt} centimeters. What is the volume, in cubic centimeters, of the cone?`;
      key = piOpt(rad * rad * hgt, 3, `Correct. $V = \\frac{1}{3}\\pi r^{2} h$ with $r = ${rad}$ and $h = ${hgt}$.`);
      wrongs = [
        piOpt(rad * rad * hgt, 1, 'Left out the factor of $\\frac{1}{3}$, which gives the volume of a cylinder.'),
        piOpt(rad * hgt, 3, 'Did not square the radius.'),
        piOpt(rad * rad, 3, 'Left out the height.'),
        piOpt(rad * rad * hgt, 2, 'Used $\\frac{1}{2}$ in place of $\\frac{1}{3}$.'),
        piOpt(2 * rad * hgt, 3, 'Used $2\\pi r$, the circumference, in place of the base area $\\pi r^{2}$.'),
        useDiam && piOpt(4 * rad * rad * hgt, 3, `Used the diameter ${2 * rad} as if it were the radius.`),
      ];
      explanation = `The volume of a cone is $V = \\frac{1}{3}\\pi r^{2} h$, which is given on the reference sheet. ${useDiam ? `The diameter is ${2 * rad}, so the radius is ${rad}. ` : ''}Substitute $r = ${rad}$ and $h = ${hgt}$: $V = \\frac{1}{3}\\pi(${rad})^{2}(${hgt}) = \\frac{${rad * rad * hgt}}{3}\\pi = ${key.t}$ cubic centimeters. Do not forget the factor of $\\frac{1}{3}$, which is what separates a cone from a cylinder.`;
      hand = [
        ...(useDiam ? [`The diameter is ${2 * rad}, so the radius is half of it: $r = ${rad}$.`] : []),
        'Write the volume formula for a cone from the reference sheet: $V = \\frac{1}{3}\\pi r^{2} h$.',
        `Substitute $r = ${rad}$ and $h = ${hgt}$: $V = \\frac{1}{3}\\pi(${rad})^{2}(${hgt})$.`,
        `Multiply: $V = \\frac{1}{3}\\pi \\cdot ${rad * rad} \\cdot ${hgt} = \\frac{${rad * rad * hgt}}{3}\\pi$.`,
        `Simplify: $V = ${key.t}$ cubic centimeters.`,
      ];
      desmos = [
        `Type $(1 / 3) * ${hgt} * \\pi * ${rad}^{2}$ on line 1 (type pi for $\\pi$). Desmos shows about $${dec(key.v)}$.`,
        `Type each answer choice on its own line, typing pi for $\\pi$. The choice that shows the same value is $${key.t}$.`,
      ];
      params = { mode, rad, hgt };
      figure = roundSolid('cone', rad, hgt, { ...(useDiam ? { d: `${2 * rad}` } : { r: `${rad}` }), h: `${hgt}` },
        `A right circular cone with base ${useDiam ? `diameter ${2 * rad}` : `radius ${rad}`} centimeters and height ${hgt} centimeters.`);
    } else if (mode === 'pyramid') {
      const l = ri(r, 3, 14);
      const w = ri(r, 3, 14);
      const hgt = ri(r, 3, 14);
      if ((l * w * hgt) % 3 !== 0 || l === w) reject();
      prompt = `A pyramid has a rectangular base that measures ${l} meters by ${w} meters. The height of the pyramid is ${hgt} meters. What is the volume, in cubic meters, of the pyramid?`;
      key = plain(l * w * hgt, 3, `Correct. $V = \\frac{1}{3} \\cdot ${l} \\cdot ${w} \\cdot ${hgt}$.`);
      wrongs = [
        plain(l * w * hgt, 1, 'Left out the factor of $\\frac{1}{3}$, which gives the volume of a box.'),
        plain(l * w * hgt, 2, 'Used $\\frac{1}{2}$ in place of $\\frac{1}{3}$.'),
        plain((l + w) * hgt, 3, 'Added the length and width instead of multiplying them.'),
        plain(l * w, 3, 'Left out the height.'),
        plain(l * w * hgt, 6, 'Divided by 6 instead of 3.'),
        plain(3 * l * w * hgt, 1, 'Multiplied by 3 instead of dividing by 3.'),
      ];
      explanation = `The volume of a pyramid is one third of the base area times the height, and the reference sheet writes it as $V = \\frac{1}{3} \\cdot \\text{length} \\cdot \\text{width} \\cdot \\text{height}$. The base area is $${l} \\cdot ${w} = ${l * w}$ square meters. Then $V = \\frac{1}{3} \\cdot ${l * w} \\cdot ${hgt} = \\frac{${l * w * hgt}}{3} = ${key.t}$ cubic meters. The factor of $\\frac{1}{3}$ is what separates a pyramid from a box with the same base and height.`;
      hand = [
        'Write the volume formula for a pyramid from the reference sheet: $V = \\frac{1}{3} \\cdot (\\text{length}) \\cdot (\\text{width}) \\cdot (\\text{height})$.',
        `Substitute the length ${l}, the width ${w}, and the height ${hgt}: $V = \\frac{1}{3} \\cdot ${l} \\cdot ${w} \\cdot ${hgt}$.`,
        `Multiply the three numbers: $${l} \\cdot ${w} \\cdot ${hgt} = ${l * w * hgt}$, so $V = \\frac{${l * w * hgt}}{3}$.`,
        `Divide by 3: $V = ${key.t}$ cubic meters.`,
      ];
      desmos = [
        `Type $${l} * ${w} * ${hgt} / 3$ on line 1. Desmos shows $${key.t}$.`,
        `So the volume is $${key.t}$ cubic meters.`,
      ];
      params = { mode, l, w, hgt };
      figure = figPyramid(l, w, hgt);
    } else {
      const rad = ri(r, 2, 9);
      const hgt = ri(r, 3, 15);
      if ((rad * rad * hgt) % 3 !== 0) reject();
      const Vn = (rad * rad * hgt) / 3;
      prompt = `A right circular cone has a volume of $${Vn}\\pi$ cubic centimeters and a base radius of ${rad} centimeters. What is the height, in centimeters, of the cone?`;
      key = plain(hgt, 1, `Correct. $h = \\frac{3V}{\\pi r^{2}} = ${hgt}$.`);
      wrongs = [
        plain(Vn, rad * rad, 'Used the cylinder formula $V = \\pi r^{2} h$ and left out the factor of $\\frac{1}{3}$.'),
        plain(3 * Vn, rad, 'Did not square the radius.'),
        plain(9 * Vn, rad * rad, 'Multiplied by 3 twice instead of once.'),
        plain(3 * Vn, 2 * rad, 'Used $2\\pi r$, the circumference, in place of the base area $\\pi r^{2}$.'),
        plain(Vn, 3 * rad * rad, 'Divided the volume by 3 instead of multiplying by 3 to undo the $\\frac{1}{3}$.'),
        plain(3 * Vn, rad ** 3, 'Cubed the radius, as in the sphere formula, instead of squaring it.'),
      ];
      explanation = `The volume of a cone is $V = \\frac{1}{3}\\pi r^{2} h$, which is given on the reference sheet. Substitute $V = ${Vn}\\pi$ and $r = ${rad}$: $${Vn}\\pi = \\frac{1}{3}\\pi(${rad})^{2} h = \\frac{${rad * rad}}{3}\\pi h$. Divide both sides by $\\pi$ and multiply by 3 to get $${3 * Vn} = ${rad * rad}h$, so $h = \\frac{${3 * Vn}}{${rad * rad}} = ${hgt}$. The $\\frac{1}{3}$ in the formula means you multiply the volume by 3 to solve for $h$, not divide it.`;
      hand = [
        'Write the volume formula for a cone from the reference sheet: $V = \\frac{1}{3}\\pi r^{2} h$.',
        `Substitute $V = ${Vn}\\pi$ and $r = ${rad}$: $${Vn}\\pi = \\frac{1}{3}\\pi(${rad})^{2} h = \\frac{${rad * rad}}{3}\\pi h$.`,
        `Divide both sides by $\\pi$ and multiply both sides by 3: $${3 * Vn} = ${rad * rad}h$.`,
        `Divide both sides by ${rad * rad}: $h = \\frac{${3 * Vn}}{${rad * rad}} = ${hgt}$.`,
        `The height of the cone is $${hgt}$ centimeters.`,
      ];
      desmos = [
        `The $\\pi$ cancels, so $h = \\frac{3V}{r^{2}}$ with $V = ${Vn}$ (the part in front of the $\\pi$). Type $3 * ${Vn} / ${rad}^{2}$ on line 1.`,
        `Desmos shows $${hgt}$, so the height is $${hgt}$ centimeters.`,
      ];
      params = { mode, rad, hgt, Vn };
      figure = roundSolid('cone', rad, hgt, { r: `${rad}`, h: 'h' }, `A right circular cone with base radius ${rad} centimeters and height h.`);
    }

    return {
      prompt,
      explanation,
      ...mc(r, key, wrongs),
      steps: { hand, desmos },
      figure,
      _params: params,
    };
  },
  check(q, h) {
    const { mode, rad, hgt, l, w, Vn } = q._params;
    const N = 4000;
    // Add up N thin slices of area areaAt(z) from z0 to z0 + H.
    const slices = (H, areaAt, z0 = 0) => {
      let s = 0;
      for (let i = 0; i < N; i += 1) s += areaAt(z0 + ((i + 0.5) * H) / N) * (H / N);
      return s;
    };
    const keyV = h.numOf(q.choices[q.answer]);
    let want; let got;
    if (mode === 'sphere') { want = slices(2 * rad, (z) => Math.PI * (rad * rad - z * z), -rad); got = keyV; }
    else if (mode === 'cone') { want = slices(hgt, (z) => Math.PI * ((rad * z) / hgt) ** 2); got = keyV; }
    else if (mode === 'pyramid') { want = slices(hgt, (z) => ((l * z) / hgt) * ((w * z) / hgt)); got = keyV; }
    else { want = Vn * Math.PI; got = slices(keyV, (z) => Math.PI * ((rad * z) / keyV) ** 2); }
    if (Math.abs(want - got) > 1e-5 * Math.max(1, want)) fail(`${mode}: slices give ${want}, key gives ${got}`);
    q.choices.forEach((txt, i) => {
      if (i !== q.answer && Math.abs(h.numOf(txt) - keyV) < 1e-9) fail('distractor equals key');
    });
  },
};

/* -------------------------------------------------- degrees, radians, arcs */

const radianArc = {
  id: 'geo-radians-arc-length',
  lesson: {
    title: 'Convert between degrees and radians and find arc length in radians',
    idea: 'A half turn is $180^\\circ$, which is $\\pi$ radians, so multiply degrees by $\\frac{\\pi}{180}$ to get radians and radians by $\\frac{180}{\\pi}$ to get degrees. When the central angle $\\theta$ is in radians, the arc length is $s = r\\theta$, so any one of $s$, $r$, and $\\theta$ follows from the other two.',
    trap: 'Using 360 instead of 180 in the conversion, or multiplying by the wrong conversion factor so the $\\pi$ lands in the wrong place.',
  },
  skill: SK.circles,
  difficulty: 'medium',
  format: 'spr',
  make(r) {
    const mode = pick(r, ['deg-to-rad', 'rad-to-deg', 'arc', 'angle']);
    const DEGS = [30, 45, 60, 90, 120, 135, 150, 210, 225, 240, 270, 300, 315, 330];
    let prompt; let explanation; let hand; let desmos; let params; let sp; let figure;

    if (mode === 'deg-to-rad') {
      const deg = pick(r, DEGS);
      const kq = Q(deg, 180);
      sp = spr(kq.n, kq.d);
      prompt = `An angle measures $${deg}^\\circ$. The same angle measures $k\\pi$ radians. What is the value of $k$?`;
      explanation = `Since $180^\\circ$ equals $\\pi$ radians, multiply the degree measure by $\\frac{\\pi}{180}$. Then $${deg}^\\circ = ${deg} \\cdot \\frac{\\pi}{180} = \\frac{${deg}}{180}\\pi = ${texPi(kq)}$ radians, so $k = ${texQ(kq)}$. A common mistake is to divide by 360 instead of 180, or to multiply by $\\frac{180}{\\pi}$, which converts in the other direction. In Desmos, evaluate $\\frac{${deg}}{180}$ and enter the fraction or its decimal.`;
      hand = [
        'A half turn is $180^\\circ$ and also $\\pi$ radians, so $1^\\circ = \\frac{\\pi}{180}$ radians.',
        `Multiply the degree measure by $\\frac{\\pi}{180}$: $${deg} \\cdot \\frac{\\pi}{180} = \\frac{${deg}}{180}\\pi$.`,
        `Reduce the fraction: $\\frac{${deg}}{180} = ${texQ(kq)}$, so the angle is $${texPi(kq)}$ radians.`,
        `So $k = ${texQ(kq)}$. Enter it as ${sp.acceptedAnswers[0]}.`,
      ];
      desmos = [
        `Type $${deg} / 180$ on line 1. Desmos shows about $${dec(deg / 180)}$. That number is $k$, because the $\\pi$ stays outside.`,
        `The exact value is $k = ${texQ(kq)}$. Enter it in the grid as ${sp.acceptedAnswers[0]}.`,
      ];
      params = { mode, deg };
    } else if (mode === 'rad-to-deg') {
      const deg = pick(r, DEGS);
      const kq = Q(deg, 180);
      const radTex = kq.d === 1 ? `${kq.n}\\pi` : kq.n === 1 ? `\\frac{\\pi}{${kq.d}}` : `\\frac{${kq.n}\\pi}{${kq.d}}`;
      sp = spr(deg);
      prompt = `An angle measures $${radTex}$ radians. What is the measure of the angle, in degrees?`;
      explanation = `Since $\\pi$ radians equals $180^\\circ$, multiply the radian measure by $\\frac{180}{\\pi}$. The $\\pi$ cancels: $${radTex} \\cdot \\frac{180}{\\pi} = \\frac{${kq.n} \\cdot 180}{${kq.d}} = ${deg}$ degrees. A common mistake is to multiply by $\\frac{\\pi}{180}$, which converts in the other direction. In Desmos, evaluate $${kq.n} * 180 / ${kq.d}$ because the $\\pi$ cancels.`;
      hand = [
        'Since $\\pi$ radians equals $180^\\circ$, multiply the radian measure by $\\frac{180}{\\pi}$.',
        `The $\\pi$ cancels: $${radTex} \\cdot \\frac{180}{\\pi} = \\frac{${kq.n} \\cdot 180}{${kq.d}} = \\frac{${kq.n * 180}}{${kq.d}} = ${deg}$.`,
        `The angle measures $${deg}^\\circ$.`,
      ];
      desmos = [
        `The $\\pi$ cancels, so type $${kq.n} * 180 / ${kq.d}$ on line 1.`,
        `Desmos shows $${deg}$, so the angle measures $${deg}^\\circ$.`,
      ];
      params = { mode, deg, kn: kq.n, kd: kq.d };
    } else if (mode === 'arc') {
      const rr = ri(r, 4, 24);
      const th = pick(r, [0.5, 0.75, 1.25, 1.5, 2, 2.5, 3, 3.5]);
      const s = rr * th;
      if (!Number.isInteger(s)) reject();
      sp = spr(s);
      prompt = `A circle has a radius of ${rr} centimeters. A central angle of the circle measures $${th}$ radians. What is the length, in centimeters, of the arc that the angle intercepts?`;
      explanation = `When the central angle $\\theta$ is measured in radians, the arc length is $s = r\\theta$. This comes from the arc being the fraction $\\frac{\\theta}{2\\pi}$ of the circumference $2\\pi r$, in which the $2\\pi$ cancels. So $s = ${rr} \\cdot ${th} = ${s}$ centimeters. Do not convert the angle to degrees or multiply by $\\pi$ again; radians already include the $\\pi$.`;
      hand = [
        'When the central angle $\\theta$ is in radians, the arc length is $s = r\\theta$.',
        `Substitute $r = ${rr}$ and $\\theta = ${th}$: $s = ${rr} \\cdot ${th}$.`,
        `Multiply: $s = ${s}$, so the arc is $${s}$ centimeters long.`,
      ];
      desmos = [
        `Type $${rr} * ${th}$ on line 1. Desmos shows $${s}$.`,
        `The arc length is $${s}$ centimeters.`,
      ];
      params = { mode, rr, th, s };
      figure = sectorFig({
        deg: (th * 180) / Math.PI, radius: `${rr}`, angle: `${th} rad`,
        alt: `A circle with a radius of ${rr} and a central angle of ${th} radians, with the intercepted arc drawn bold.`,
      });
    } else {
      const rr = ri(r, 4, 20);
      const s = ri(r, 3, 40);
      const kq = Q(s, rr);
      if (qv(kq) < 0.4 || qv(kq) > 6 || kq.d === 1) reject();
      sp = spr(kq.n, kq.d);
      prompt = `In a circle with a radius of ${rr} centimeters, a central angle intercepts an arc that is ${s} centimeters long. What is the measure of the central angle, in radians?`;
      explanation = `When the central angle $\\theta$ is in radians, the arc length is $s = r\\theta$, so $\\theta = \\frac{s}{r}$. Substitute $s = ${s}$ and $r = ${rr}$: $\\theta = \\frac{${s}}{${rr}} = ${texQ(kq)}$ radians. The answer is a pure number of radians, so it does not contain $\\pi$ here, and you should not convert to degrees. In Desmos, evaluate $${s} / ${rr}$ and enter the fraction or the decimal.`;
      hand = [
        'When the central angle $\\theta$ is in radians, the arc length is $s = r\\theta$, so $\\theta = \\frac{s}{r}$.',
        `Substitute $s = ${s}$ and $r = ${rr}$: $\\theta = \\frac{${s}}{${rr}}$.`,
        `Write the fraction in lowest terms: $\\theta = ${texQ(kq)}$ radians. Enter it as ${sp.acceptedAnswers[0]}.`,
      ];
      desmos = [
        `Type $${s} / ${rr}$ on line 1. Desmos shows about $${dec(s / rr)}$.`,
        `That decimal is $\\theta$ in radians. The exact value is $${texQ(kq)}$, which you can enter as ${sp.acceptedAnswers[0]}.`,
      ];
      params = { mode, rr, s };
      figure = sectorFig({
        deg: ((s / rr) * 180) / Math.PI, radius: `${rr}`, arc: `${s}`,
        alt: `A circle with a radius of ${rr} and a central angle that intercepts an arc of length ${s}, drawn bold.`,
      });
    }

    return { prompt, explanation, ...sp, steps: { hand, desmos }, ...(figure ? { figure } : {}), _params: params };
  },
  check(q) {
    const { mode, deg, kn, kd, rr, th, s } = q._params;
    const v = q.answerValue;
    const near = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));
    if (mode === 'deg-to-rad') {
      // v * pi radians out of a full 2*pi turn is the same fraction of 360 degrees.
      if (!near((v * Math.PI) / (2 * Math.PI) * 360, deg)) fail(`k = ${v} is not ${deg} degrees`);
    } else if (mode === 'rad-to-deg') {
      if (!near(((kn * Math.PI) / kd / (2 * Math.PI)) * 360, v) || v !== deg) fail(`${kn}pi/${kd} radians is not ${v} degrees`);
    } else if (mode === 'arc') {
      // Fraction of the circumference: (theta / 2pi) * 2 pi r.
      if (!near((th / (2 * Math.PI)) * (2 * Math.PI * rr), v) || v !== s) fail(`arc length is not ${v}`);
    } else if (!near((v / (2 * Math.PI)) * (2 * Math.PI * rr), s)) fail(`theta = ${v} does not give arc ${s}`);
  },
};

/* ------------------------------------------- triangle and a straight line */

const triStraight = {
  id: 'geo-triangle-straight-angle',
  lesson: {
    title: 'Find a missing angle using a triangle and a straight line',
    idea: 'The three angles of a triangle add to $180^\\circ$, and two angles that together form a straight line also add to $180^\\circ$. Use the straight line to find the angle inside the triangle, then use the angle sum of the triangle to find the angle you want.',
    trap: 'Treating the angle on the line as if it were inside the triangle, or using 90 or 360 where the sum should be 180.',
  },
  skill: SK.lines,
  difficulty: 'easy',
  format: 'mc',
  make(r) {
    const tri = pick(r, [['A', 'B', 'C'], ['P', 'Q', 'R'], ['X', 'Y', 'Z'], ['D', 'E', 'F']]);
    const W = pick(r, ['W', 'M', 'N']);
    const [v0, v1, v2] = tri;
    const p = ri(r, 25, 80);
    const q2 = ri(r, 25, 80);
    if (p === q2) reject();
    const R3 = 180 - p - q2;
    const s = p + q2;
    const ask = chance(r) ? 'other' : 'line';
    const flip = chance(r);
    const g = flip ? q2 : p;
    const t = flip ? p : q2;
    const vg = flip ? v1 : v0;
    const vt = flip ? v0 : v1;
    const v = (val, note) => ({ t: String(val), v: val, note });
    const name = tri.join('');
    let prompt; let explanation; let key; let wrongs; let hand; let desmos;

    if (ask === 'other') {
      prompt = `In triangle $${name}$, angle $${vg}$ measures $${g}^\\circ$. Angle $${v2}$ and angle $${W}$ are adjacent and together form a straight line, and angle $${W}$ measures $${s}^\\circ$. What is the measure, in degrees, of angle $${vt}$?`;
      explanation = `Angle $${v2}$ and angle $${W}$ together form a straight line, so they add to $180^\\circ$ and angle $${v2}$ measures $180 - ${s} = ${R3}$ degrees. The three angles of the triangle add to $180^\\circ$, so $${g} + x + ${R3} = 180$, where $x$ is angle $${vt}$. That gives $x = 180 - ${g + R3} = ${t}$. A shortcut is that angle $${W}$ equals the sum of the other two angles of the triangle: $${s} - ${g} = ${t}$.`;
      key = v(t, `Correct. Angle $${v2}$ is $180 - ${s} = ${R3}$ degrees, and $180 - ${g} - ${R3} = ${t}$.`);
      wrongs = [
        v(R3, `This is the measure of angle $${v2}$ ($${R3}^\\circ$), not angle $${vt}$.`),
        180 - g - s > 0 && v(180 - g - s, `Treated the $${s}^\\circ$ angle as if it were angle $${v2}$ inside the triangle.`),
        v(180 - g, `Subtracted only the given angle from 180 and ignored angle $${v2}$.`),
        v(s, `This is the measure of angle $${W}$ on the line, not of angle $${vt}$.`),
        s + g < 180 && v(s + g, 'Added the two given angles instead of subtracting.'),
        v(g, `Assumed angle $${vt}$ equals angle $${vg}$, as if the triangle were isosceles.`),
        2 * s - 180 > 0 && v(2 * s - 180, `Subtracted angle $${v2}$ ($${R3}^\\circ$) from angle $${W}$, but angle $${W}$ equals the sum of the two angles not next to it, $${vg}$ and $${vt}$.`),
      ];
      hand = [
        `Angle $${v2}$ and angle $${W}$ form a straight line, so they are supplementary: $${v2} + ${s} = 180$.`,
        `Subtract: angle $${v2}$ is $180 - ${s} = ${R3}$ degrees.`,
        `The three angles of a triangle add to $180^\\circ$. Let $x$ be angle $${vt}$: $${g} + x + ${R3} = 180$.`,
        `Combine: $x + ${g + R3} = 180$, so $x = 180 - ${g + R3} = ${t}$.`,
        `Angle $${vt}$ measures $${t}^\\circ$.`,
      ];
      desmos = [
        `Angles $${v2}$ and $${W}$ make a straight line, so type $180 - ${s}$ on line 1. Desmos shows $${R3}$, which is angle $${v2}$.`,
        `The three angles of the triangle add to $180^\\circ$, so type $180 - ${g} - ${R3}$ on line 2. Desmos shows $${t}$.`,
        `So angle $${vt}$ measures $${t}^\\circ$.`,
      ];
    } else {
      prompt = `In triangle $${name}$, angle $${v0}$ measures $${p}^\\circ$ and angle $${v1}$ measures $${q2}^\\circ$. Angle $${v2}$ and angle $${W}$ are adjacent and together form a straight line. What is the measure, in degrees, of angle $${W}$?`;
      explanation = `The three angles of the triangle add to $180^\\circ$, so angle $${v2}$ measures $180 - ${p} - ${q2} = ${R3}$ degrees. Angle $${v2}$ and angle $${W}$ together form a straight line, so angle $${W}$ measures $180 - ${R3} = ${s}$ degrees. A shortcut is that angle $${W}$ equals the sum of the two other angles of the triangle: $${p} + ${q2} = ${s}$. Be careful not to stop at angle $${v2}$, which is inside the triangle, because the question asks about angle $${W}$.`;
      key = v(s, `Correct. Angle $${v2}$ is $${R3}^\\circ$, and $180 - ${R3} = ${s}$.`);
      wrongs = [
        v(R3, `This is the measure of angle $${v2}$ inside the triangle, not of angle $${W}$.`),
        v(180 - p, `Subtracted only angle $${v0}$ from 180.`),
        v(180 - q2, `Subtracted only angle $${v1}$ from 180.`),
        v(p, `This repeats the measure of angle $${v0}$.`),
        v(q2, `This repeats the measure of angle $${v1}$.`),
        v(180, 'Gave the full straight angle instead of subtracting angle $' + v2 + '$.'),
      ];
      hand = [
        `The three angles of a triangle add to $180^\\circ$: $${p} + ${q2} + ${v2} = 180$.`,
        `Subtract: angle $${v2}$ is $180 - ${p} - ${q2} = ${R3}$ degrees.`,
        `Angle $${v2}$ and angle $${W}$ form a straight line, so they add to $180^\\circ$: $${R3} + ${W} = 180$.`,
        `Subtract: angle $${W}$ is $180 - ${R3} = ${s}$ degrees.`,
        `Angle $${W}$ measures $${s}^\\circ$.`,
      ];
      desmos = [
        `The three angles of the triangle add to $180^\\circ$, so type $180 - ${p} - ${q2}$ on line 1. Desmos shows $${R3}$, which is angle $${v2}$.`,
        `Angles $${v2}$ and $${W}$ make a straight line, so type $180 - ${R3}$ on line 2. Desmos shows $${s}$.`,
        `So angle $${W}$ measures $${s}^\\circ$.`,
      ];
    }
    return {
      prompt,
      explanation,
      ...mc(r, key, wrongs),
      steps: { hand, desmos },
      figure: figTriStraight({ tri, W, p, q2, ask, g, s, vg }),
      _params: { ask, g, p, q2, s },
    };
  },
  check(q, h) {
    const { ask, g, p, q2, s } = q._params;
    q.choices.forEach((txt, i) => {
      const c = h.numOf(txt);
      // A choice is right only if the triangle's three angles (using the straight line) add to 180.
      const ok = ask === 'other'
        ? Math.abs(g + c + (180 - s) - 180) < 1e-9
        : Math.abs(p + q2 + (180 - c) - 180) < 1e-9;
      if (ok !== (i === q.answer)) fail(`choice ${i} (${c}) satisfies=${ok}`);
    });
  },
};

/* ---------------------------------------------------- tangent and radius */

const tangentRadius = {
  id: 'geo-circle-tangent-radius',
  lesson: {
    title: 'Use a tangent line and the radius to find a length',
    idea: 'A line tangent to a circle is perpendicular to the radius drawn to the point of tangency. That makes a right triangle whose legs are the radius and the tangent segment, and whose hypotenuse runs from the center to the outside point, so the Pythagorean theorem finds the missing length.',
    trap: 'Treating the radius or the tangent segment as the hypotenuse, or adding the lengths instead of squaring them.',
  },
  skill: SK.circles,
  difficulty: 'medium',
  format: 'mc',
  make(r) {
    const [a, b, c] = pick(r, TRIPLES);
    const t = ri(r, 1, 4);
    const [l1, l2, hyp] = [a * t, b * t, c * t];
    const [rad, tan] = chance(r) ? [l1, l2] : [l2, l1];
    const ask = pick(r, ['OQ', 'PQ', 'radius']);
    const [pO, pP, pQ] = pick(r, [['O', 'P', 'Q'], ['C', 'T', 'S'], ['O', 'A', 'B']]);
    const OQ = `${pO}${pQ}`; const PQ = `${pP}${pQ}`;
    const v = (val, note) => ({ t: texNum(val), v: val, note });
    const lead = `Line $${PQ}$ is tangent to a circle with center $${pO}$ at point $${pP}$.`;
    let prompt; let key; let wrongs; let eq; let sub; let finish;

    if (ask === 'OQ') {
      prompt = `${lead} The radius of the circle is ${rad} and $${PQ} = ${tan}$. What is the length of $${OQ}$?`;
      key = v(hyp, `Correct. $${OQ} = \\sqrt{${rad}^2 + ${tan}^2} = ${hyp}$.`);
      wrongs = [
        v(rad + tan, 'Added the radius and the tangent segment instead of using the Pythagorean theorem.'),
        v(Math.abs(tan - rad), 'Subtracted the two lengths instead of using the Pythagorean theorem.'),
        v(rad * rad + tan * tan, 'Added the squares but did not take the square root.'),
        v(rad * tan, 'Multiplied the two lengths.'),
        v(rad, 'Gave the radius, which is a leg of the triangle, not the hypotenuse.'),
        v(tan, 'Gave the tangent segment, which is a leg of the triangle, not the hypotenuse.'),
      ];
      eq = `${rad}^{2} + ${tan}^{2} = ${OQ}^{2}`;
      sub = `$${rad * rad} + ${tan * tan} = ${hyp * hyp}$, so $${OQ}^{2} = ${hyp * hyp}$.`;
      finish = `Take the square root: $${OQ} = \\sqrt{${hyp * hyp}} = ${hyp}$.`;
    } else if (ask === 'PQ') {
      prompt = `${lead} The radius of the circle is ${rad} and $${OQ} = ${hyp}$. What is the length of $${PQ}$?`;
      key = v(tan, `Correct. $${PQ} = \\sqrt{${hyp}^2 - ${rad}^2} = ${tan}$.`);
      wrongs = [
        v(hyp - rad, 'Subtracted the radius from the hypotenuse instead of using the Pythagorean theorem.'),
        v(hyp + rad, 'Added the radius and the hypotenuse.'),
        v(hyp * hyp - rad * rad, 'Subtracted the squares but did not take the square root.'),
        root(hyp * hyp + rad * rad, 'Added the squares instead of subtracting: the hypotenuse is the longest side.'),
        root(hyp - rad, `Left out the squares: $\\sqrt{${hyp} - ${rad}}$ instead of $\\sqrt{${hyp}^2 - ${rad}^2}$.`),
        v(rad, 'Gave the radius, which is the other leg, not the tangent segment.'),
        v(hyp, 'Gave the length of the hypotenuse, not the tangent segment.'),
      ];
      eq = `${rad}^{2} + ${PQ}^{2} = ${hyp}^{2}`;
      sub = `$${rad * rad} + ${PQ}^{2} = ${hyp * hyp}$, so $${PQ}^{2} = ${hyp * hyp} - ${rad * rad} = ${tan * tan}$.`;
      finish = `Take the square root: $${PQ} = \\sqrt{${tan * tan}} = ${tan}$.`;
    } else {
      prompt = `${lead} The length of $${PQ}$ is ${tan} and $${OQ} = ${hyp}$. What is the radius of the circle?`;
      key = v(rad, `Correct. $r = \\sqrt{${hyp}^2 - ${tan}^2} = ${rad}$.`);
      wrongs = [
        v(hyp - tan, 'Subtracted the tangent segment from the hypotenuse instead of using the Pythagorean theorem.'),
        v(hyp + tan, 'Added the tangent segment and the hypotenuse.'),
        v(hyp * hyp - tan * tan, 'Subtracted the squares but did not take the square root.'),
        root(hyp - tan, `Left out the squares: $\\sqrt{${hyp} - ${tan}}$ instead of $\\sqrt{${hyp}^2 - ${tan}^2}$.`),
        v(tan, 'Gave the length of the tangent segment, not the radius.'),
        v(hyp, 'Gave the length of the hypotenuse, not the radius.'),
      ];
      eq = `r^{2} + ${tan}^{2} = ${hyp}^{2}`;
      sub = `$r^{2} + ${tan * tan} = ${hyp * hyp}$, so $r^{2} = ${hyp * hyp} - ${tan * tan} = ${rad * rad}$.`;
      finish = `Take the square root: $r = \\sqrt{${rad * rad}} = ${rad}$.`;
    }
    const answer = ask === 'OQ' ? hyp : ask === 'PQ' ? tan : rad;
    const desmosExpr = ask === 'OQ' ? `${rad}^{2} + ${tan}^{2}` : ask === 'PQ' ? `${hyp}^{2} - ${rad}^{2}` : `${hyp}^{2} - ${tan}^{2}`;
    return {
      prompt,
      explanation: `A tangent line is perpendicular to the radius drawn to the point of tangency, so angle $${pO}${pP}${pQ}$ is a right angle. That makes triangle $${pO}${pP}${pQ}$ a right triangle whose legs are the radius $${pO}${pP}$ and the tangent segment $${PQ}$, and whose hypotenuse is $${OQ}$. The Pythagorean theorem gives $${eq}$. ${sub} The answer is ${answer}. The hypotenuse is the segment from the center to the outside point, never the radius or the tangent segment.`,
      ...mc(r, key, wrongs),
      steps: {
        hand: [
          `A tangent line is perpendicular to the radius at the point of tangency, so angle $${pO}${pP}${pQ}$ is a right angle.`,
          `Triangle $${pO}${pP}${pQ}$ is a right triangle. The radius $${pO}${pP}$ and the tangent segment $${PQ}$ are the legs, and $${OQ}$ is the hypotenuse.`,
          `Use the Pythagorean theorem: $${eq}$.`,
          sub,
          finish,
        ],
        desmos: [
          `Type $\\sqrt{${desmosExpr}}$ on line 1 (press the right arrow after each exponent). It is the square root of ${ask === 'OQ' ? 'the sum' : 'the difference'} of the squares of the two known lengths.`,
          `Desmos shows $${answer}$.`,
        ],
      },
      figure: figTangent({ rad, tan, hyp, ask, names: [pO, pP, pQ] }),
      _params: { ask, rad, tan, hyp },
    };
  },
  check(q, h) {
    const { ask, rad, tan, hyp } = q._params;
    // O at the origin and P = (rad, 0): the tangent line is x = rad, perpendicular to the radius OP.
    let want;
    if (ask === 'OQ') want = Math.hypot(rad, tan); // Q = (rad, tan)
    else if (ask === 'PQ') want = rad * Math.tan(Math.acos(rad / hyp)); // angle at O from cos = rad / hyp
    else want = hyp * Math.cos(Math.asin(tan / hyp)); // angle at O from sin = tan / hyp
    if (!h.approx(h.numOf(q.choices[q.answer]), want, 1e-9)) fail(`${ask} should be ${want}`);
  },
};

export const GEOMETRY = [
  areaComposite, cylinderHeight, displacement, areaScale,
  parallelAngles, similarSide, exteriorAngle, isosceles,
  trigRatio, ladder, cofunction, trigHard,
  circleCenter, arcSector, circleRadius,
  specialTriangles, volumeSolids, radianArc, triStraight, tangentRadius,
];
