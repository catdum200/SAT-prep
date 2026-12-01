/**
 * Declarative figures: geometry diagrams, coordinate graphs, solids and data
 * plots, described as plain data and drawn as inline SVG.
 *
 * Builders never touch the DOM. Each returns a small tree of {t, a, c} nodes
 * plus the box of every text label, so `validateFigure` can run them in Node:
 * the tests build every generated figure and reject bad numbers, unknown
 * point names, labels that run off the canvas and labels that collide.
 * `renderFigure` turns the same tree into SVG elements.
 *
 * Figure types (all take `alt`, a sentence describing the figure):
 * - geom: named points in math units (y up), auto-fitted to the canvas, with
 *   polygons, segments, lines, rays, circles, arcs, angle marks, right-angle
 *   marks, equal-length ticks and free text.
 * - graph: a coordinate plane with numbered axes, curves typed as expressions
 *   in x, lines, shaded half-planes, points and scatterplots.
 * - solid: cylinder, cone, sphere, box (rectangular prism) or pyramid.
 * - bars, dotplot, numberline: data displays.
 *
 * No image files and no external assets, so figures work offline and follow
 * the light and dark themes through CSS classes.
 */

import { svg, el } from './util.js';
import { compile } from './expr.js';

/* ------------------------------------------------------- scene building */

const n = (t, a = {}, ...c) => ({
  t, a, c: c.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false && x !== ''),
});
const f = (v) => Math.round(v * 100) / 100;
const pts = (list) => list.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');

/** Rough advance width of one character at 13px, for label boxes. */
function charWidth(ch) {
  if (/[0-9]/.test(ch)) return 7.3;
  if (/[A-Z]/.test(ch)) return 8.7;
  if (/[a-z]/.test(ch)) return 6.9;
  if (ch === ' ') return 3.6;
  if (/[°′'.,:]/.test(ch)) return 4;
  return 8;
}
function textSize(str, size = 13) {
  const w = [...String(str)].reduce((s, ch) => s + charWidth(ch), 0) * (size / 13) + 2;
  return [w, size * 1.18];
}

/** Single letters (a point name or a variable, maybe with ° or ′) are set in italic. */
const IS_VAR = /^[A-Za-z][′']?$|^[a-z]°$/;

function unit(from, to) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  return len > 1e-9 ? [dx / len, dy / len] : null;
}
function norm(v) {
  const len = Math.hypot(v[0], v[1]);
  return len > 1e-9 ? [v[0] / len, v[1] / len] : null;
}
const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];

class Scene {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.nodes = [];
    this.texts = []; // drawn last, over every stroke (CSS gives them a halo)
    this.defs = [];
    this.labels = [];
    this.obstacles = [];
  }

  /** Marks the stroke from A to B so labels keep off it (ends excluded). */
  avoidLine(A, B, every = 5) {
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const k = Math.max(2, Math.ceil(len / every));
    for (let i = 1; i < k; i += 1) {
      const t = i / k;
      const p = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      if (Math.hypot(p[0] - A[0], p[1] - A[1]) > 3 && Math.hypot(p[0] - B[0], p[1] - B[1]) > 3) this.obstacles.push(p);
    }
  }

  avoidPath(list) {
    for (let i = 0; i + 1 < list.length; i += 1) this.avoidLine(list[i], list[i + 1]);
    for (const p of list) this.obstacles.push(p);
  }

  add(...nodes) {
    this.nodes.push(...nodes.flat().filter(Boolean));
  }

  overlapsText(box) {
    return this.labels.some((b) => b.x < box.x + box.w - 1 && box.x < b.x + b.w - 1
      && b.y < box.y + box.h - 1 && box.y < b.y + b.h - 1);
  }

  overlaps(box) {
    return this.overlapsText(box)
      || this.obstacles.some(([x, y]) => x > box.x - 2 && x < box.x + box.w + 2 && y > box.y - 2 && y < box.y + box.h + 2);
  }

  inside(box) {
    return box.x >= 1 && box.y >= 1 && box.x + box.w <= this.w - 1 && box.y + box.h <= this.h - 1;
  }

  /** Text centred on (x, y) unless `anchor` says otherwise. */
  /** The box a text would take up (see text()). */
  boxOf(x, y, str, { cls = 'fig-label', anchor = 'middle', size = 13, vertical = false } = {}) {
    const s = String(str);
    const italic = cls === 'fig-label' && IS_VAR.test(s);
    const [w, h] = textSize(s, italic ? 15 : size);
    if (vertical) return { x: x - h / 2, y: y - w / 2, w: h, h: w };
    return { x: anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2, y: y - h / 2, w, h };
  }

  /** Like text(), but leaves the text out if it would hit another text or leave the canvas. */
  textIfFree(x, y, str, opts = {}) {
    const box = this.boxOf(x, y, str, opts);
    if (!this.inside(box) || this.overlapsText(box)) return null;
    return this.text(x, y, str, opts);
  }

  text(x, y, str, { cls = 'fig-label', anchor = 'middle', size = 13, vertical = false } = {}) {
    const s = String(str);
    const italic = cls === 'fig-label' && IS_VAR.test(s);
    const box = this.boxOf(x, y, s, { cls, anchor, size, vertical });
    this.labels.push({ ...box, text: s, cls });
    this.texts.push(n('text', {
      x: f(x), y: f(y),
      class: italic ? `${cls} fig-var` : cls,
      'text-anchor': anchor,
      'dominant-baseline': 'central',
      transform: vertical ? `rotate(-90 ${f(x)} ${f(y)})` : undefined,
    }, s));
    return box;
  }

  /**
   * A label beside the point (x, y), pushed out along the unit vector `u` far
   * enough that its box clears the point by `gap`. When that spot is taken or
   * off the canvas it tries nearby directions and distances.
   */
  labelNear(x, y, u, str, { gap = 6, spread = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, Math.PI, 1.8, -1.8, 2.25, -2.25, 2.7, -2.7], cls } = {}) {
    const s = String(str);
    const [w, h] = textSize(s, cls === 'fig-label' || !cls ? (IS_VAR.test(s) ? 15 : 13) : 11.5);
    const base = u && Math.hypot(u[0], u[1]) > 1e-9 ? norm(u) : null;
    let first = null;
    let firstInside = null;
    let offText = null;
    let chosen = null;
    for (const extra of [0, 7, 15]) {
      for (const a of base ? spread : [0]) {
        const v = base ? rot(base, a) : [0, 0];
        const d = base ? gap + extra + (Math.abs(v[0]) * w) / 2 + (Math.abs(v[1]) * h) / 2 : 0;
        const cx = x + v[0] * d;
        const cy = y + v[1] * d;
        const box = { x: cx - w / 2, y: cy - h / 2, w, h };
        if (!first) first = [cx, cy];
        const inside = this.inside(box);
        if (inside && !firstInside) firstInside = [cx, cy];
        if (inside && !offText && !this.overlapsText(box)) offText = [cx, cy];
        if (inside && !this.overlaps(box)) { chosen = [cx, cy]; break; }
      }
      if (chosen) break;
    }
    // Nothing clear: sit on a line rather than on other text, and on other
    // text rather than off the canvas.
    const [cx, cy] = chosen || offText || firstInside || first;
    return this.text(cx, cy, s, cls ? { cls } : {});
  }

  svg() {
    return n('svg', {
      viewBox: `0 0 ${f(this.w)} ${f(this.h)}`, width: f(this.w), height: f(this.h), role: 'img', class: 'fig',
    }, this.defs.length ? n('defs', {}, this.defs) : null, this.nodes, this.texts);
  }
}

function arrowHead(tip, dir, size = 8) {
  const back = [tip[0] - dir[0] * size, tip[1] - dir[1] * size];
  const perp = [-dir[1] * size * 0.5, dir[0] * size * 0.5];
  return n('polyline', {
    points: pts([[back[0] + perp[0], back[1] + perp[1]], tip, [back[0] - perp[0], back[1] - perp[1]]]),
    class: 'fig-thin',
  });
}

/** Clips the line through A and B (screen units) to a box; `ray` keeps t >= 0. */
function clipLine(A, B, box, ray = false) {
  const d = [B[0] - A[0], B[1] - A[1]];
  let t0 = ray ? 0 : -Infinity;
  let t1 = Infinity;
  const lo = [box[0], box[1]];
  const hi = [box[2], box[3]];
  for (let i = 0; i < 2; i += 1) {
    if (Math.abs(d[i]) < 1e-9) {
      if (A[i] < lo[i] || A[i] > hi[i]) return null;
    } else {
      let ta = (lo[i] - A[i]) / d[i];
      let tb = (hi[i] - A[i]) / d[i];
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta);
      t1 = Math.min(t1, tb);
    }
  }
  if (!(t0 < t1)) return null;
  return [[A[0] + d[0] * t0, A[1] + d[1] * t0], [A[0] + d[0] * t1, A[1] + d[1] * t1]];
}

/** Direction for a point's name: the middle of the widest gap between its edges. */
function gapDirection(dirs, away) {
  const awayU = norm(away) || [0, -1];
  if (!dirs.length) return awayU;
  const angs = dirs.map(([x, y]) => Math.atan2(y, x)).sort((a, b) => a - b);
  let best = null;
  angs.forEach((a, i) => {
    const b = i + 1 < angs.length ? angs[i + 1] : angs[0] + 2 * Math.PI;
    const mid = a + (b - a) / 2;
    const u = [Math.cos(mid), Math.sin(mid)];
    const score = (b - a) + 0.35 * (u[0] * awayU[0] + u[1] * awayU[1]);
    if (!best || score > best.score) best = { score, u };
  });
  return best.u;
}

/* ------------------------------------------------------------- geometry */

/**
 * spec: {
 *   points: { A: [0, 0], B: [6, 0], ... }   math units, y up; names starting
 *                                           with "_" are helpers and get no label
 *   pointLabels: { A: 'A(2, 3)' } | false   override or switch off point names
 *   hideLabels: ['O']
 *   polygons: [['A', 'B', 'C'] | { pts: [...], shade: true }]
 *   segments: [['A', 'B'] | { from, to, label, dashed, bold, ticks: 1|2, side: 'out'|'in' }]
 *   lines:    [{ through: ['A', 'B'], label }]          drawn edge to edge, with arrows
 *   rays:     [{ from: 'A', through: 'B', label }]
 *   circles:  [{ center: 'O', r: 5 } | { center: 'O', through: 'A', shade }]
 *   arcs:     [{ center: 'O', from: 'A', to: 'B', shade, bold, label }]   counterclockwise from → to
 *   angles:   [{ at: 'B', from: 'A', to: 'C', label: '40°', right, marks: 2, r }]
 *   dots:     ['O']
 *   texts:    [{ at: 'O' | [x, y], text, dir: [dx, dy] }]
 *   notToScale: true                                  adds the SAT's "not drawn to scale" note
 * }
 */
function buildGeom(spec) {
  const problems = [];
  const P = {};
  for (const [k, v] of Object.entries(spec.points || {})) {
    if (Array.isArray(v) && v.length === 2 && v.every(Number.isFinite)) P[k] = v;
    else problems.push(`point ${k} is not [x, y]`);
  }
  const get = (ref) => {
    if (Array.isArray(ref) && ref.length === 2 && ref.every(Number.isFinite)) return ref;
    if (typeof ref === 'string' && P[ref]) return P[ref];
    problems.push(`unknown point ${JSON.stringify(ref)}`);
    return null;
  };
  const radiusOf = (c, C) => {
    if (Number.isFinite(c.r) && c.r > 0) return c.r;
    const T = c.through !== undefined ? get(c.through) : null;
    return C && T ? Math.hypot(T[0] - C[0], T[1] - C[1]) : null;
  };

  const xs = [];
  const ys = [];
  for (const p of Object.values(P)) { xs.push(p[0]); ys.push(p[1]); }
  for (const c of spec.circles || []) {
    const C = get(c.center);
    const r = radiusOf(c, C);
    if (C && r) { xs.push(C[0] - r, C[0] + r); ys.push(C[1] - r, C[1] + r); }
  }
  if (!xs.length) return { problems: [...problems, 'geom figure has no points'] };

  const W = spec.width || 300;
  const maxH = spec.maxHeight || 250;
  const pad = spec.pad ?? 30;
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const dx = Math.max(...xs) - x0;
  const dy = Math.max(...ys) - y0;
  let s = Infinity;
  if (dx > 1e-9) s = (W - 2 * pad) / dx;
  if (dy > 1e-9) s = Math.min(s, (maxH - 2 * pad) / dy);
  if (!Number.isFinite(s)) s = 1;
  const H = Math.max(Math.round(dy * s + 2 * pad), 80);
  const offX = (W - dx * s) / 2;
  const offY = (H - dy * s) / 2;
  const X = (x) => offX + (x - x0) * s;
  const Y = (y) => H - offY - (y - y0) * s;
  const scr = (ref) => {
    const p = get(ref);
    return p ? [X(p[0]), Y(p[1])] : null;
  };

  const sc = new Scene(W, H);
  const names = Object.keys(P);
  const centroid = [
    names.reduce((a, k) => a + X(P[k][0]), 0) / Math.max(1, names.length),
    names.reduce((a, k) => a + Y(P[k][1]), 0) / Math.max(1, names.length),
  ];
  const nbr = new Map(names.map((k) => [k, []]));
  const addDir = (name, u) => {
    if (typeof name === 'string' && nbr.has(name) && u) nbr.get(name).push(u);
  };
  const reqs = [];
  const label = (pri, x, y, u, text, opts = {}) => {
    if (text === undefined || text === null || text === '') return;
    reqs.push({ pri, x, y, u, text: String(text), opts });
  };
  const edgeBox = [5, 5, W - 5, H - 5];

  for (const poly of spec.polygons || []) {
    const refs = Array.isArray(poly) ? poly : (poly.pts || []);
    const list = refs.map(scr);
    if (list.length < 3 || list.some((p) => !p)) { problems.push('polygon needs three or more known points'); continue; }
    sc.add(n('polygon', { points: pts(list), class: poly.shade ? 'fig-shade' : 'fig-stroke' }));
    sc.avoidPath([...list, list[0]]);
    refs.forEach((r, i) => {
      addDir(r, unit(list[i], list[(i + list.length - 1) % list.length]));
      addDir(r, unit(list[i], list[(i + 1) % list.length]));
    });
  }

  for (const c of spec.circles || []) {
    const Cm = get(c.center);
    const C = scr(c.center);
    const r = radiusOf(c, Cm);
    if (!C || !r) { problems.push('circle needs a center and a radius'); continue; }
    sc.add(n('circle', { cx: f(C[0]), cy: f(C[1]), r: f(r * s), class: c.shade ? 'fig-shade' : 'fig-stroke' }));
    for (let k = 0; k < 96; k += 1) sc.obstacles.push([C[0] + r * s * Math.cos((k * Math.PI) / 48), C[1] + r * s * Math.sin((k * Math.PI) / 48)]);
    // Points on the circle get the tangents and the centre as edges, so
    // their names land outside the circle.
    for (const k of names) {
      const d = Math.hypot(P[k][0] - Cm[0], P[k][1] - Cm[1]);
      if (Math.abs(d - r) < 1e-6 * Math.max(1, r)) {
        const p = [X(P[k][0]), Y(P[k][1])];
        const inward = unit(p, C);
        addDir(k, inward);
        addDir(k, [-inward[1], inward[0]]);
        addDir(k, [inward[1], -inward[0]]);
      }
    }
    if (c.label) {
      const a = ((c.labelAngle ?? 45) * Math.PI) / 180;
      const u = [Math.cos(a), -Math.sin(a)];
      label(3, C[0] + u[0] * r * s, C[1] + u[1] * r * s, u, c.label);
    }
  }

  for (const a of spec.arcs || []) {
    const C = get(a.center);
    const F = get(a.from);
    const T = get(a.to);
    if (!C || !F || !T) continue;
    const r = Number.isFinite(a.r) ? a.r : Math.hypot(F[0] - C[0], F[1] - C[1]);
    const a1 = Math.atan2(F[1] - C[1], F[0] - C[0]);
    let sweep = Math.atan2(T[1] - C[1], T[0] - C[0]) - a1;
    while (sweep <= 1e-9) sweep += 2 * Math.PI;
    const R = r * s;
    const cx = X(C[0]);
    const cy = Y(C[1]);
    const at = (ang) => [cx + R * Math.cos(ang), cy - R * Math.sin(ang)];
    const [sx, sy] = at(a1);
    const [ex, ey] = at(a1 + sweep);
    const arcD = `A ${f(R)} ${f(R)} 0 ${sweep > Math.PI ? 1 : 0} 0 ${f(ex)} ${f(ey)}`;
    if (a.shade) sc.add(n('path', { d: `M ${f(cx)} ${f(cy)} L ${f(sx)} ${f(sy)} ${arcD} Z`, class: 'fig-shade' }));
    sc.add(n('path', { d: `M ${f(sx)} ${f(sy)} ${arcD}`, class: a.bold ? 'fig-bold' : 'fig-stroke' }));
    for (let k = 1; k < 48; k += 1) sc.obstacles.push(at(a1 + (sweep * k) / 48));
    if (a.label) {
      const mid = a1 + sweep / 2;
      const u = [Math.cos(mid), -Math.sin(mid)];
      if (a.labelInside) label(2, cx + u[0] * R * 0.55, cy + u[1] * R * 0.55, null, a.label);
      else label(2, cx + u[0] * R, cy + u[1] * R, u, a.label, { gap: 5 });
    }
  }

  const segLabel = (A, B, text, side) => {
    const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const u = unit(A, B);
    if (!u) return;
    let nrm = [-u[1], u[0]];
    const dot = nrm[0] * (mid[0] - centroid[0]) + nrm[1] * (mid[1] - centroid[1]);
    if (Math.abs(dot) < 1.5) { if (nrm[1] > 0 || (Math.abs(nrm[1]) < 1e-9 && nrm[0] < 0)) nrm = [-nrm[0], -nrm[1]]; }
    else if (dot < 0) nrm = [-nrm[0], -nrm[1]];
    if (side === 'in') nrm = [-nrm[0], -nrm[1]];
    label(2, mid[0], mid[1], nrm, text, { gap: 4, spread: [0, 0.3, -0.3, Math.PI] });
  };

  for (const sg of spec.segments || []) {
    const o = Array.isArray(sg) ? { from: sg[0], to: sg[1] } : sg;
    const A = scr(o.from);
    const B = scr(o.to);
    if (!A || !B) continue;
    sc.add(n('line', {
      x1: f(A[0]), y1: f(A[1]), x2: f(B[0]), y2: f(B[1]),
      class: o.dashed ? 'fig-dash' : o.bold ? 'fig-bold' : 'fig-stroke',
    }));
    sc.avoidLine(A, B);
    addDir(o.from, unit(A, B));
    addDir(o.to, unit(B, A));
    if (o.ticks) {
      const u = unit(A, B);
      const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      if (u) {
        for (let k = 0; k < o.ticks; k += 1) {
          const off = (k - (o.ticks - 1) / 2) * 4;
          const c = [mid[0] + u[0] * off, mid[1] + u[1] * off];
          sc.add(n('line', {
            x1: f(c[0] - u[1] * 5), y1: f(c[1] + u[0] * 5), x2: f(c[0] + u[1] * 5), y2: f(c[1] - u[0] * 5), class: 'fig-thin',
          }));
        }
      }
    }
    if (o.label !== undefined) segLabel(A, B, o.label, o.side);
  }

  const lineLike = (o, ray) => {
    const startRef = ray ? o.from : (o.through || [])[0];
    const throughRef = ray ? o.through : (o.through || [])[1];
    const A = scr(startRef);
    const B = scr(throughRef);
    if (!A || !B) return;
    const seg = clipLine(A, B, edgeBox, ray);
    if (!seg) { problems.push('line misses the figure'); return; }
    const [S, E] = seg;
    const u = unit(S, E);
    if (!u) return;
    sc.add(n('line', { x1: f(S[0]), y1: f(S[1]), x2: f(E[0]), y2: f(E[1]), class: o.dashed ? 'fig-dash' : 'fig-stroke' }));
    sc.avoidLine(S, E);
    sc.add(arrowHead(E, u));
    if (!ray) sc.add(arrowHead(S, [-u[0], -u[1]]));
    for (const ref of [startRef, throughRef]) {
      if (typeof ref !== 'string') continue;
      addDir(ref, u);
      if (!ray || ref !== startRef) addDir(ref, [-u[0], -u[1]]);
    }
    if (o.label) {
      let nrm = [-u[1], u[0]];
      if (nrm[1] > 0) nrm = [-nrm[0], -nrm[1]];
      label(3, E[0] - u[0] * 14, E[1] - u[1] * 14, nrm, o.label, { gap: 5 });
    }
  };
  for (const o of spec.lines || []) lineLike(o, false);
  for (const o of spec.rays || []) lineLike(o, true);

  for (const an of spec.angles || []) {
    const V = scr(an.at);
    const A = scr(an.from);
    const B = scr(an.to);
    if (!V || !A || !B) continue;
    const u1 = unit(V, A);
    const u2 = unit(V, B);
    if (!u1 || !u2) continue;
    let bis = norm([u1[0] + u2[0], u1[1] + u2[1]]) || [-u1[1], u1[0]];
    let reach = 14;
    if (an.right) {
      const z = 10;
      sc.add(n('polyline', {
        points: pts([[V[0] + u1[0] * z, V[1] + u1[1] * z], [V[0] + (u1[0] + u2[0]) * z, V[1] + (u1[1] + u2[1]) * z], [V[0] + u2[0] * z, V[1] + u2[1] * z]]),
        class: 'fig-thin',
      }));
    } else {
      let d = Math.atan2(u2[1], u2[0]) - Math.atan2(u1[1], u1[0]);
      while (d <= -Math.PI) d += 2 * Math.PI;
      while (d > Math.PI) d -= 2 * Math.PI;
      if (an.reflex) { bis = [-bis[0], -bis[1]]; d = d > 0 ? d - 2 * Math.PI : d + 2 * Math.PI; }
      const deg = Math.abs(d) * (180 / Math.PI);
      const r = an.r || (deg < 40 ? 30 : deg < 70 ? 22 : 17);
      const sweepFlag = d > 0 ? 1 : 0;
      const large = Math.abs(d) > Math.PI ? 1 : 0;
      for (let k = 0; k < (an.marks || 1); k += 1) {
        const rr = r + k * 4;
        sc.add(n('path', {
          d: `M ${f(V[0] + u1[0] * rr)} ${f(V[1] + u1[1] * rr)} A ${f(rr)} ${f(rr)} 0 ${large} ${sweepFlag} ${f(V[0] + u2[0] * rr)} ${f(V[1] + u2[1] * rr)}`,
          class: 'fig-thin',
        }));
      }
      reach = r + (an.marks || 1) * 4;
    }
    if (an.label) label(1, V[0], V[1], bis, an.label, { gap: reach, spread: [0, 0.18, -0.18] });
  }

  for (const ref of spec.dots || []) {
    const p = scr(ref);
    if (p) sc.add(n('circle', { cx: f(p[0]), cy: f(p[1]), r: 2.8, class: 'fig-dot' }));
  }

  const hidden = new Set(spec.hideLabels || []);
  if (spec.pointLabels !== false) {
    for (const name of names) {
      if (name.startsWith('_') || hidden.has(name)) continue;
      const text = (spec.pointLabels && spec.pointLabels[name]) ?? name;
      const p = [X(P[name][0]), Y(P[name][1])];
      const u = gapDirection(nbr.get(name), [p[0] - centroid[0], p[1] - centroid[1]]);
      label(0, p[0], p[1], u, text, { gap: 4 });
    }
  }

  for (const t of spec.texts || []) {
    const p = scr(t.at);
    if (!p) continue;
    const u = Array.isArray(t.dir) ? norm([t.dir[0], -t.dir[1]]) : null;
    label(4, p[0], p[1], u, t.text, { gap: t.gap ?? 6 });
  }

  reqs.sort((a, b) => a.pri - b.pri);
  for (const r of reqs) sc.labelNear(r.x, r.y, r.u, r.text, r.opts);

  return { node: sc.svg(), labels: sc.labels, w: W, h: H, problems };
}

/* ----------------------------------------------------------------- graph */

function niceStep(raw) {
  const p = 10 ** Math.floor(Math.log10(raw || 1));
  for (const m of [1, 2, 5, 10]) if (m * p >= raw - 1e-12) return m * p;
  return 10 * p;
}

function axisOf(a = {}, dflt) {
  const min = Number.isFinite(a.min) ? a.min : dflt[0];
  const max = Number.isFinite(a.max) ? a.max : dflt[1];
  const step = a.step > 0 ? a.step : niceStep((max - min) / 10);
  return {
    min, max, step, every: a.every, title: a.title || '', numbers: a.numbers !== false, grid: a.grid !== false,
  };
}

function tickValues(ax) {
  const out = [];
  const first = Math.ceil(ax.min / ax.step - 1e-9);
  for (let k = first; k * ax.step <= ax.max + 1e-9; k += 1) out.push(Number((k * ax.step).toFixed(10)));
  return out;
}

function fmtNum(v) {
  const t = Number(Number(v).toFixed(6));
  const s = Math.abs(t) >= 10000 ? Math.abs(t).toLocaleString('en-US') : String(Math.abs(t));
  return t < 0 ? `−${s}` : s;
}

function plotter(src, problems) {
  try {
    const c = compile(String(src), { vars: ['x'] });
    return (x) => {
      try {
        const v = c.eval({ x });
        return typeof v === 'number' ? v : NaN;
      } catch {
        return NaN;
      }
    };
  } catch (e) {
    problems.push(`curve "${src}" does not parse: ${e.message}`);
    return null;
  }
}

let clipSeq = 0;

/**
 * spec: {
 *   x: { min, max, step, every, title, numbers }, y: { ... }
 *   equal: true                     same scale on both axes (default when steps match and there are no titles)
 *   curves:  [{ fn: 'x^2-4', domain: [a, b], label, labelX, dashed, tone: 2 }]
 *   lines:   [{ m, b } | { x: 3 } | { through: [[x1, y1], [x2, y2]] }, + label, labelX, dashed, tone]
 *   shade:   [{ fn | m, b, side: 'above' | 'below', dashed }]   inequality region and its boundary
 *   segments:[{ from: [x, y], to: [x, y], dashed }]
 *   points:  [{ at: [x, y], label, open, dir: [dx, dy] }]
 *   scatter: [[x, y], ...]
 *   texts:   [{ at: [x, y], text, dir }]
 * }
 */
function buildGraph(spec) {
  const problems = [];
  const xa = axisOf(spec.x, [-6, 6]);
  const ya = axisOf(spec.y, [-6, 6]);
  if (!(xa.max > xa.min) || !(ya.max > ya.min)) return { problems: ['graph axis range is empty'] };

  const xAt = ya.min <= 0 && ya.max >= 0 ? 0 : ya.min;
  const yAt = xa.min <= 0 && xa.max >= 0 ? 0 : xa.min;
  const xOnEdge = xAt === ya.min;
  const yOnEdge = yAt === xa.min;
  const xT = tickValues(xa);
  const yT = tickValues(ya);
  const yNumW = Math.max(0, ...yT.map((v) => textSize(fmtNum(v), 11.5)[0]));
  const names = spec.axisNames !== false && !xa.title && !ya.title;

  let left = 8 + (ya.numbers && yOnEdge ? yNumW + 6 : 0) + (ya.title ? 20 : 0);
  let bottom = 8 + (xa.numbers && xOnEdge ? 17 : 0) + (xa.title ? 20 : 0);
  const top = names ? 20 : 12;
  const right = names ? 18 : 14;
  const equal = spec.equal ?? (!xa.title && !ya.title && xa.step === ya.step);
  let W = spec.width || 300;
  let pw = W - left - right;
  let ph;
  if (equal) {
    ph = (pw * (ya.max - ya.min)) / (xa.max - xa.min);
    if (ph > 330) { ph = 330; pw = (ph * (xa.max - xa.min)) / (ya.max - ya.min); W = pw + left + right; }
  } else {
    ph = (spec.height || 250) - top - bottom;
  }
  // An axis close to the edge still needs room for its numbers.
  if (ya.numbers) {
    const roomL = left + ((yAt - xa.min) / (xa.max - xa.min)) * pw - 5 - yNumW - (ya.title ? 22 : 2);
    if (roomL < 0) { left -= roomL; W -= roomL; }
  }
  if (xa.numbers) {
    const roomB = ((xAt - ya.min) / (ya.max - ya.min)) * ph + bottom - 19 - (xa.title ? 20 : 0);
    if (roomB < 0) bottom -= roomB;
  }
  const H = ph + top + bottom;
  const X = (x) => left + ((x - xa.min) / (xa.max - xa.min)) * pw;
  const Y = (y) => top + ((ya.max - y) / (ya.max - ya.min)) * ph;
  const sc = new Scene(W, H);

  clipSeq += 1;
  const clipId = `figclip${clipSeq}`;
  sc.defs.push(n('clipPath', { id: clipId }, n('rect', { x: f(left - 1), y: f(top - 1), width: f(pw + 2), height: f(ph + 2) })));
  const clipped = (...nodes) => n('g', { 'clip-path': `url(#${clipId})` }, nodes);

  if (xa.grid) for (const v of xT) sc.add(n('line', { x1: f(X(v)), y1: f(top), x2: f(X(v)), y2: f(top + ph), class: 'fig-grid' }));
  if (ya.grid) for (const v of yT) sc.add(n('line', { x1: f(left), y1: f(Y(v)), x2: f(left + pw), y2: f(Y(v)), class: 'fig-grid' }));

  sc.add(n('line', { x1: f(left), y1: f(Y(xAt)), x2: f(left + pw + (names ? 6 : 0)), y2: f(Y(xAt)), class: 'fig-axis' }));
  sc.add(n('line', { x1: f(X(yAt)), y1: f(top + ph), x2: f(X(yAt)), y2: f(top - (names ? 6 : 0)), class: 'fig-axis' }));
  const inPlot = ([x, y]) => x >= left - 1 && x <= left + pw + 1 && y >= top - 1 && y <= top + ph + 1;
  const avoidRuns = (runs) => { for (const r of runs) sc.obstacles.push(...r.filter(inPlot)); };
  if (names) {
    sc.add(arrowHead([left + pw + 6, Y(xAt)], [1, 0], 6), arrowHead([X(yAt), top - 6], [0, -1], 6));
    sc.text(left + pw + 12, Y(xAt) + 9, 'x');
    sc.text(X(yAt) + 10, top - 10, 'y');
  }

  const every = (ax, vals, pxPerStep, horizontal) => {
    if (ax.every) return ax.every;
    const widest = Math.max(...vals.map((v) => textSize(fmtNum(v), 11.5)[horizontal ? 0 : 1]));
    let k = 1;
    while (k * pxPerStep < widest + 6 && k < 50) k += 1;
    return k;
  };
  const interiorOrigin = !xOnEdge && !yOnEdge;
  let kx = every(xa, xT, (xa.step * pw) / (xa.max - xa.min), true);
  let ky = every(ya, yT, (ya.step * ph) / (ya.max - ya.min), false);
  // Same scale on both axes: number the same ticks on both.
  if (equal && xa.step === ya.step && !xa.every && !ya.every) { kx = Math.max(kx, ky); ky = kx; }
  if (xa.numbers) {
    const k = kx;
    xT.forEach((v) => {
      const idx = Math.round(v / xa.step);
      if (idx % k !== 0 || (v === 0 && !yOnEdge)) return;
      sc.textIfFree(X(v), Y(xAt) + 10, fmtNum(v), { cls: 'fig-num', size: 11.5 });
    });
  }
  if (ya.numbers) {
    const k = ky;
    yT.forEach((v) => {
      const idx = Math.round(v / ya.step);
      if (idx % k !== 0 || (v === 0 && !xOnEdge) || (v === 0 && interiorOrigin)) return;
      sc.textIfFree(X(yAt) - 5, Y(v), fmtNum(v), { cls: 'fig-num', size: 11.5, anchor: 'end' });
    });
  }
  if (xa.title) sc.text(left + pw / 2, H - 9, xa.title, { cls: 'fig-title', size: 12 });
  if (ya.title) sc.text(10, top + ph / 2, ya.title, { cls: 'fig-title', size: 12, vertical: true });

  const reqs = [];
  const yr = ya.max - ya.min;
  const sample = (g, from, to) => {
    const N = 320;
    const runs = [];
    let run = [];
    for (let i = 0; i <= N; i += 1) {
      const x = from + ((to - from) * i) / N;
      const y = g(x);
      const ok = Number.isFinite(y) && y > ya.min - 4 * yr && y < ya.max + 4 * yr;
      const prev = run[run.length - 1];
      if (ok && prev && Math.abs(Y(y) - prev[1]) > ph * 1.5) { runs.push(run); run = []; }
      if (ok) run.push([X(x), Y(y)]);
      else if (run.length) { runs.push(run); run = []; }
    }
    if (run.length) runs.push(run);
    return runs.filter((r) => r.length > 1);
  };
  const pathD = (runs) => runs.map((r) => `M ${r.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L ')}`).join(' ');
  const curveCls = (o) => `fig-curve${o.tone === 2 ? ' fig-curve--2' : ''}${o.dashed ? ' fig-curve--dash' : ''}`;
  const toFn = (o) => {
    if (o.fn !== undefined) return plotter(o.fn, problems);
    if (Number.isFinite(o.m) && Number.isFinite(o.b)) return (x) => o.m * x + o.b;
    if (Array.isArray(o.through) && o.through.length === 2) {
      const [[x1, y1], [x2, y2]] = o.through;
      if (x1 !== x2) return (x) => y1 + ((y2 - y1) / (x2 - x1)) * (x - x1);
    }
    return null;
  };
  const curveLabel = (o, g) => {
    if (!o.label) return;
    // Default spot: the rightmost x where the curve is comfortably on screen.
    let lx = Number.isFinite(o.labelX) ? o.labelX : null;
    if (lx === null) {
      const xr = xa.max - xa.min;
      for (let t = 0.1; t <= 0.9 && lx === null; t += 0.02) {
        const x = xa.max - xr * t;
        const y = g(x);
        if (Number.isFinite(y) && y > ya.min + yr * 0.12 && y < ya.max - yr * 0.15) lx = x;
      }
    }
    if (lx === null) return;
    const ly = g(lx);
    if (!Number.isFinite(ly)) return;
    let u = Array.isArray(o.dir) ? [o.dir[0], -o.dir[1]] : null;
    if (!u) {
      const h = (xa.max - xa.min) / 400;
      const t = norm([X(lx + h) - X(lx - h), Y(g(lx + h)) - Y(g(lx - h))]) || [1, 0];
      u = t[0] >= 0 ? [t[1], -t[0]] : [-t[1], t[0]];
      if (u[1] > 0) u = [-u[0], -u[1]];
    }
    reqs.push({ x: X(lx), y: Y(ly), u, text: o.label, gap: 6 });
  };

  for (const o of spec.shade || []) {
    const g = toFn(o);
    if (!g) continue;
    const runs = sample(g, xa.min, xa.max);
    if (!runs.length) continue;
    const edge = o.side === 'below' ? Y(ya.min - yr) : Y(ya.max + yr);
    const r = runs[0];
    const poly = [[r[0][0], edge], ...r, [r[r.length - 1][0], edge]];
    sc.add(clipped(n('polygon', { points: pts(poly), class: 'fig-region' })));
    sc.add(clipped(n('path', { d: pathD(runs), class: curveCls(o) })));
    avoidRuns(runs);
  }

  for (const o of spec.curves || []) {
    const g = toFn(o);
    if (!g) continue;
    const [d0, d1] = Array.isArray(o.domain) ? o.domain : [xa.min, xa.max];
    const runs = sample(g, Math.max(xa.min, d0), Math.min(xa.max, d1));
    if (!runs.length) { problems.push(`curve ${o.fn} has no visible part`); continue; }
    sc.add(clipped(n('path', { d: pathD(runs), class: curveCls(o) })));
    avoidRuns(runs);
    curveLabel(o, g);
  }

  for (const o of spec.lines || []) {
    if (Number.isFinite(o.x)) {
      sc.add(clipped(n('line', { x1: f(X(o.x)), y1: f(top), x2: f(X(o.x)), y2: f(top + ph), class: curveCls(o) })));
      sc.avoidLine([X(o.x), top], [X(o.x), top + ph]);
      if (o.label) reqs.push({ x: X(o.x), y: top + 12, u: [1, 0], text: o.label, gap: 5 });
      continue;
    }
    const g = toFn(o);
    if (!g) { problems.push('line needs m and b, x, or two points'); continue; }
    sc.add(clipped(n('line', {
      x1: f(X(xa.min)), y1: f(Y(g(xa.min))), x2: f(X(xa.max)), y2: f(Y(g(xa.max))), class: curveCls(o),
    })));
    avoidRuns(sample(g, xa.min, xa.max));
    curveLabel(o, g);
  }

  for (const o of spec.segments || []) {
    if (!Array.isArray(o.from) || !Array.isArray(o.to)) continue;
    sc.add(clipped(n('line', {
      x1: f(X(o.from[0])), y1: f(Y(o.from[1])), x2: f(X(o.to[0])), y2: f(Y(o.to[1])),
      class: o.dashed ? 'fig-dash' : 'fig-stroke',
    })));
    sc.avoidLine([X(o.from[0]), Y(o.from[1])], [X(o.to[0]), Y(o.to[1])]);
  }

  const inRange = ([x, y]) => x >= xa.min - 1e-9 && x <= xa.max + 1e-9 && y >= ya.min - 1e-9 && y <= ya.max + 1e-9;
  for (const p of spec.scatter || []) {
    if (!Array.isArray(p) || !p.every(Number.isFinite)) { problems.push('scatter point is not [x, y]'); continue; }
    if (!inRange(p)) problems.push(`scatter point (${p}) is outside the graph`);
    sc.add(n('circle', { cx: f(X(p[0])), cy: f(Y(p[1])), r: 3.3, class: 'fig-sc' }));
    sc.obstacles.push([X(p[0]), Y(p[1])]);
  }
  for (const o of spec.points || []) {
    const p = o.at || o;
    if (!Array.isArray(p) || !p.every(Number.isFinite)) { problems.push('point is not [x, y]'); continue; }
    if (!inRange(p)) problems.push(`point (${p}) is outside the graph`);
    sc.add(n('circle', { cx: f(X(p[0])), cy: f(Y(p[1])), r: 4, class: o.open ? 'fig-pt fig-pt--open' : 'fig-pt' }));
    if (o.label) reqs.unshift({ x: X(p[0]), y: Y(p[1]), u: Array.isArray(o.dir) ? [o.dir[0], -o.dir[1]] : [0.7, -0.7], text: o.label, gap: 5 });
  }
  for (const t of spec.texts || []) {
    if (!Array.isArray(t.at)) continue;
    reqs.push({ x: X(t.at[0]), y: Y(t.at[1]), u: Array.isArray(t.dir) ? [t.dir[0], -t.dir[1]] : null, text: t.text, gap: t.gap ?? 5 });
  }
  for (const r of reqs) sc.labelNear(r.x, r.y, r.u, r.text, { gap: r.gap });

  return { node: sc.svg(), labels: sc.labels, w: W, h: H, problems };
}

/* ---------------------------------------------------------------- solids */

/**
 * spec: { shape: 'cylinder' | 'cone' | 'sphere' | 'box' | 'pyramid',
 *         dims: { r, h, l, w } (numbers, for proportions only),
 *         labels: { r, d, h, l, w, s } (text to print) }
 */
function buildSolid(spec) {
  const problems = [];
  const L = spec.labels || {};
  const d = spec.dims || {};
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lines = [];
  const reqs = [];
  const segs = [];
  const line = (A, B, cls = 'fig-stroke') => {
    segs.push([A, B]);
    lines.push(n('line', { x1: f(A[0]), y1: f(A[1]), x2: f(B[0]), y2: f(B[1]), class: cls }));
  };
  const halfEllipse = (cx, cy, rx, ry, front) => n('path', {
    d: `M ${f(cx - rx)} ${f(cy)} A ${f(rx)} ${f(ry)} 0 0 ${front ? 0 : 1} ${f(cx + rx)} ${f(cy)}`,
    class: front ? 'fig-stroke' : 'fig-dash',
  });
  const say = (x, y, u, key, gap = 5) => { if (L[key] !== undefined && L[key] !== '') reqs.push({ x, y, u, text: L[key], gap }); };
  let W;
  let H;

  switch (spec.shape) {
    case 'cylinder': {
      const ratio = d.h > 0 && d.r > 0 ? clamp(d.h / (2 * d.r), 0.45, 2.2) : 1.1;
      const rx = ratio > 1.6 ? 52 : 64;
      const ry = rx * 0.32;
      const hp = clamp(2 * rx * ratio, 70, 190);
      W = 2 * rx + 110;
      const cx = 55 + rx;
      const top = 18 + ry;
      const bot = top + hp;
      H = bot + ry + 16;
      lines.push(n('ellipse', { cx: f(cx), cy: f(top), rx: f(rx), ry: f(ry), class: 'fig-stroke' }));
      lines.push(halfEllipse(cx, bot, rx, ry, true), halfEllipse(cx, bot, rx, ry, false));
      line([cx - rx, top], [cx - rx, bot]);
      line([cx + rx, top], [cx + rx, bot]);
      lines.push(n('circle', { cx: f(cx), cy: f(top), r: 2.5, class: 'fig-dot' }));
      if (L.d !== undefined) { line([cx - rx, top], [cx + rx, top]); say(cx, top, [0, -1], 'd', 2); } else {
        line([cx, top], [cx + rx, top]);
        say(cx + rx / 2, top, [0, -1], 'r', 2);
      }
      say(cx + rx, (top + bot) / 2, [1, 0], 'h', 7);
      break;
    }
    case 'cone': {
      const rx = 66;
      const ry = rx * 0.32;
      const hp = d.h > 0 && d.r > 0 ? clamp(rx * (d.h / d.r), 70, 190) : 120;
      W = 2 * rx + 110;
      const cx = 55 + rx;
      const apex = [cx, 16];
      const base = apex[1] + hp;
      H = base + ry + 16;
      lines.push(halfEllipse(cx, base, rx, ry, true), halfEllipse(cx, base, rx, ry, false));
      line(apex, [cx - rx, base]);
      line(apex, [cx + rx, base]);
      line(apex, [cx, base], 'fig-dash');
      lines.push(n('polyline', { points: pts([[cx + 8, base], [cx + 8, base - 8], [cx, base - 8]]), class: 'fig-thin' }));
      line([cx, base], [cx + rx, base], L.r !== undefined ? 'fig-stroke' : 'fig-dash');
      lines.push(n('circle', { cx: f(cx), cy: f(base), r: 2.5, class: 'fig-dot' }));
      say(cx, apex[1] + hp / 2, [-1, 0], 'h', 6);
      say(cx + rx / 2, base, [0, 1], 'r', 2);
      say((apex[0] + cx + rx) / 2, (apex[1] + base) / 2, norm([hp, rx]), 's', 6);
      break;
    }
    case 'sphere': {
      const R = 82;
      W = 2 * R + 60;
      const cx = 30 + R;
      const cy = 14 + R;
      H = 2 * R + 28;
      lines.push(n('circle', { cx: f(cx), cy: f(cy), r: R, class: 'fig-stroke' }));
      lines.push(halfEllipse(cx, cy, R, R * 0.28, true), halfEllipse(cx, cy, R, R * 0.28, false));
      lines.push(n('circle', { cx: f(cx), cy: f(cy), r: 2.5, class: 'fig-dot' }));
      line([cx, cy], [cx + R, cy]);
      say(cx + R / 2, cy, [0, -1], 'r', 2);
      break;
    }
    case 'box':
    case 'pyramid': {
      const l = d.l > 0 ? d.l : 6;
      const w = d.w > 0 ? d.w : 4;
      const h = d.h > 0 ? d.h : (spec.shape === 'box' ? 3 : 6);
      const k = Math.min(190 / (l + 0.42 * w), 160 / (h + 0.35 * w));
      const fw = clamp(l * k, spec.shape === 'pyramid' ? 130 : 40, 190);
      const fh = clamp(h * k, 30, 170);
      const dd = clamp(w * k * 0.55, 22, 90);
      const ddx = dd * Math.cos(0.7);
      const ddy = dd * Math.sin(0.7);
      const x0 = 34;
      W = x0 + fw + ddx + 46;
      if (spec.shape === 'box') {
        const y0 = 14 + ddy + fh;
        H = y0 + 30;
        const FBL = [x0, y0]; const FBR = [x0 + fw, y0]; const FTR = [x0 + fw, y0 - fh]; const FTL = [x0, y0 - fh];
        const off = (p) => [p[0] + ddx, p[1] - ddy];
        lines.push(n('polygon', { points: pts([FBL, FBR, FTR, FTL]), class: 'fig-stroke' }));
        lines.push(n('polyline', { points: pts([FTL, off(FTL), off(FTR), off(FBR), FBR]), class: 'fig-stroke' }));
        line(FTR, off(FTR));
        line(off(FBL), FBL, 'fig-dash');
        line(off(FBL), off(FTL), 'fig-dash');
        line(off(FBL), off(FBR), 'fig-dash');
        say(x0 + fw / 2, y0, [0, 1], 'l', 4);
        say(off(FBR)[0], (off(FBR)[1] + off(FTR)[1]) / 2, [1, 0], 'h', 7);
        say((FBR[0] + off(FBR)[0]) / 2, (FBR[1] + off(FBR)[1]) / 2, norm([ddy, ddx]), 'w', 4);
      } else {
        const hp = clamp(h * k, 60, 170);
        const yb = 16 + hp + ddy;
        H = yb + 30;
        const FL = [x0, yb]; const FR = [x0 + fw, yb];
        const BR = [FR[0] + ddx, yb - ddy]; const BL = [x0 + ddx, yb - ddy];
        const C = [(FL[0] + BR[0]) / 2, (FL[1] + BR[1]) / 2];
        const apex = [C[0], C[1] - hp];
        line(FL, FR); line(FR, BR);
        line(apex, FL); line(apex, FR); line(apex, BR);
        line(BL, FL, 'fig-dash'); line(BL, BR, 'fig-dash'); line(apex, BL, 'fig-dash');
        line(apex, C, 'fig-dash');
        lines.push(n('polyline', { points: pts([[C[0] + 7, C[1]], [C[0] + 7, C[1] - 7], [C[0], C[1] - 7]]), class: 'fig-thin' }));
        lines.push(n('circle', { cx: f(C[0]), cy: f(C[1]), r: 2.3, class: 'fig-dot' }));
        say(x0 + fw / 2, yb, [0, 1], 'l', 4);
        say((FR[0] + BR[0]) / 2, (FR[1] + BR[1]) / 2, norm([ddy, ddx]), 'w', 4);
        say(C[0], (apex[1] + C[1]) / 2, [-1, 0], 'h', 6);
      }
      break;
    }
    default:
      return { problems: [`unknown solid "${spec.shape}"`] };
  }

  const sc = new Scene(W, H);
  sc.add(lines);
  for (const [A, B] of segs) sc.avoidLine(A, B);
  for (const r of reqs) sc.labelNear(r.x, r.y, r.u, r.text, { gap: r.gap, spread: [0, 0.3, -0.3, Math.PI] });
  return { node: sc.svg(), labels: sc.labels, w: W, h: H, problems };
}

/* ---------------------------------------------------------- data displays */

/** spec: { categories: [...], values: [...], x: { title }, y: { title, step, max }, histogram, edges } */
function buildBars(spec) {
  const problems = [];
  const cats = spec.categories || [];
  const vals = spec.values || [];
  if (!cats.length || cats.length !== vals.length || !vals.every(Number.isFinite)) {
    return { problems: ['bars need matching categories and numeric values'] };
  }
  const top0 = Math.max(...vals);
  const ya = axisOf({ min: 0, ...(spec.y || {}) }, [0, top0 * 1.1 || 1]);
  if (!(spec.y && Number.isFinite(spec.y.max))) ya.max = Math.ceil((top0 * 1.08) / ya.step) * ya.step || ya.step;
  const xt = (spec.x && spec.x.title) || '';
  const yT = tickValues(ya);
  const yNumW = Math.max(...yT.map((v) => textSize(fmtNum(v), 11.5)[0]));
  const left = 10 + yNumW + 6 + (ya.title ? 20 : 0);
  const bottom = 10 + 17 + (xt ? 20 : 0);
  const top = 12;
  const right = 12;
  const W = spec.width || 320;
  const H = spec.height || 240;
  const pw = W - left - right;
  const ph = H - top - bottom;
  const Y = (v) => top + ((ya.max - v) / (ya.max - ya.min)) * ph;
  const sc = new Scene(W, H);
  for (const v of yT) {
    sc.add(n('line', { x1: f(left), y1: f(Y(v)), x2: f(left + pw), y2: f(Y(v)), class: 'fig-grid' }));
    sc.text(left - 5, Y(v), fmtNum(v), { cls: 'fig-num', size: 11.5, anchor: 'end' });
  }
  const slot = pw / cats.length;
  const bw = spec.histogram ? slot : slot * 0.6;
  cats.forEach((c, i) => {
    const x = left + slot * i + (slot - bw) / 2;
    sc.add(n('rect', { x: f(x), y: f(Y(vals[i])), width: f(bw), height: f(Y(0) - Y(vals[i])), class: 'fig-bar' }));
    if (!spec.edges) sc.text(left + slot * (i + 0.5), top + ph + 10, c, { cls: 'fig-num', size: 11.5 });
  });
  if (Array.isArray(spec.edges)) {
    spec.edges.forEach((e, i) => sc.text(left + slot * i, top + ph + 10, fmtNum(e), { cls: 'fig-num', size: 11.5 }));
  }
  sc.add(n('line', { x1: f(left), y1: f(top + ph), x2: f(left + pw), y2: f(top + ph), class: 'fig-axis' }));
  sc.add(n('line', { x1: f(left), y1: f(top), x2: f(left), y2: f(top + ph), class: 'fig-axis' }));
  if (xt) sc.text(left + pw / 2, H - 9, xt, { cls: 'fig-title', size: 12 });
  if (ya.title) sc.text(10, top + ph / 2, ya.title, { cls: 'fig-title', size: 12, vertical: true });
  return { node: sc.svg(), labels: sc.labels, w: W, h: H, problems };
}

/** spec: { min, max, step, values: [...], title } — one dot per value, stacked. */
function buildDotplot(spec) {
  const vals = spec.values || [];
  const step = spec.step > 0 ? spec.step : 1;
  const min = Number.isFinite(spec.min) ? spec.min : Math.min(...vals);
  const max = Number.isFinite(spec.max) ? spec.max : Math.max(...vals);
  if (!vals.length || !vals.every(Number.isFinite) || !(max > min)) return { problems: ['dot plot needs numeric values and a range'] };
  const counts = new Map();
  for (const v of vals) counts.set(v, (counts.get(v) || 0) + 1);
  const most = Math.max(...counts.values());
  const W = spec.width || 320;
  const X = (v) => 20 + ((v - min) / (max - min)) * (W - 40);
  const axisY = 14 + most * 13 + 6;
  const H = axisY + 22 + (spec.title ? 20 : 0);
  const sc = new Scene(W, H);
  sc.add(n('line', { x1: 12, y1: f(axisY), x2: f(W - 12), y2: f(axisY), class: 'fig-axis' }));
  const ticks = tickValues({ min, max, step });
  const pxStep = (step * (W - 40)) / (max - min);
  let k = 1;
  const widest = Math.max(...ticks.map((v) => textSize(fmtNum(v), 11.5)[0]));
  while (k * pxStep < widest + 6) k += 1;
  ticks.forEach((v, i) => {
    sc.add(n('line', { x1: f(X(v)), y1: f(axisY - 4), x2: f(X(v)), y2: f(axisY + 4), class: 'fig-thin' }));
    if (i % k === 0) sc.text(X(v), axisY + 13, fmtNum(v), { cls: 'fig-num', size: 11.5 });
  });
  for (const [v, c] of counts) {
    for (let j = 0; j < c; j += 1) sc.add(n('circle', { cx: f(X(v)), cy: f(axisY - 10 - j * 13), r: 5, class: 'fig-sc' }));
  }
  if (spec.title) sc.text(W / 2, H - 9, spec.title, { cls: 'fig-title', size: 12 });
  return { node: sc.svg(), labels: sc.labels, w: W, h: H, problems: [] };
}

/** spec: { min, max, step, marks: [{ at, open }], segments: [{ from, to }], rays: [{ from, dir: 'left'|'right', open }] } */
function buildNumberLine(spec) {
  const min = spec.min ?? -5;
  const max = spec.max ?? 5;
  if (!(max > min)) return { problems: ['number line range is empty'] };
  const step = spec.step > 0 ? spec.step : 1;
  const W = spec.width || 320;
  const H = 64;
  const X = (v) => 22 + ((v - min) / (max - min)) * (W - 44);
  const y = 26;
  const sc = new Scene(W, H);
  sc.add(n('line', { x1: 8, y1: y, x2: f(W - 8), y2: y, class: 'fig-axis' }));
  sc.add(arrowHead([W - 6, y], [1, 0], 7), arrowHead([6, y], [-1, 0], 7));
  for (const v of tickValues({ min, max, step })) {
    sc.add(n('line', { x1: f(X(v)), y1: y - 5, x2: f(X(v)), y2: y + 5, class: 'fig-thin' }));
    sc.text(X(v), y + 18, fmtNum(v), { cls: 'fig-num', size: 11.5 });
  }
  for (const sg of spec.segments || []) sc.add(n('line', { x1: f(X(sg.from)), y1: y, x2: f(X(sg.to)), y2: y, class: 'fig-bold' }));
  for (const r of spec.rays || []) {
    const end = r.dir === 'left' ? 8 : W - 8;
    sc.add(n('line', { x1: f(X(r.from)), y1: y, x2: f(end), y2: y, class: 'fig-bold' }));
    sc.add(arrowHead([end, y], [r.dir === 'left' ? -1 : 1, 0], 9));
  }
  const marks = [...(spec.marks || []), ...(spec.rays || []).map((r) => ({ at: r.from, open: r.open }))];
  for (const m of marks) sc.add(n('circle', { cx: f(X(m.at)), cy: y, r: 5, class: m.open ? 'fig-pt fig-pt--open' : 'fig-pt' }));
  for (const m of marks) if (m.label) sc.labelNear(X(m.at), y, [0, -1], m.label, { gap: 7, spread: [0, 0.6, -0.6] });
  const problems = marks.filter((m) => !(m.at >= min && m.at <= max)).map((m) => `mark ${m.at} is off the number line`);
  return { node: sc.svg(), labels: sc.labels, w: W, h: H, problems };
}

const BUILDERS = {
  geom: buildGeom,
  graph: buildGraph,
  solid: buildSolid,
  bars: buildBars,
  dotplot: buildDotplot,
  numberline: buildNumberLine,
};

export const FIGURE_TYPES = Object.keys(BUILDERS);

/* --------------------------------------------------------------- output */

function toDom(node) {
  if (typeof node === 'string') return node;
  return svg(node.t, node.a, ...node.c.map(toDom));
}

/** The caption a figure gets under it, if any. */
function captionOf(spec) {
  return spec.caption || (spec.notToScale ? 'Note: Figure not drawn to scale.' : '');
}

/**
 * Renders a figure spec into a <figure>, or returns null when there is
 * nothing to show. A spec that cannot be drawn falls back to its alt text, so
 * a broken picture never takes a question out of rotation.
 */
export function renderFigure(spec) {
  if (!spec || typeof spec !== 'object') return null;
  const fallback = () => (spec.alt
    ? el('div', { class: 'figure-wrap' }, el('p', { class: 'stimulus__note', text: spec.alt }))
    : null);
  const build = BUILDERS[spec.type];
  if (!build) return fallback();
  let out;
  try {
    out = build(spec);
  } catch {
    return fallback();
  }
  if (!out || !out.node) return fallback();
  const node = toDom(out.node);
  node.setAttribute('aria-label', spec.alt || 'Figure');
  const fig = el('figure', { class: 'figure-wrap' }, node);
  // The drawn width, so CSS can scale a figure up where there is room for it.
  fig.style.setProperty('--fig-w', `${node.getAttribute('width')}px`);
  const caption = captionOf(spec);
  if (caption) fig.appendChild(el('figcaption', { class: 'figure-cap', text: caption }));
  return fig;
}

/**
 * Problems with a figure spec, as a list of strings (empty when it is fine).
 * Runs the real builder without a DOM, then checks every number it produced,
 * that every label sits on the canvas, and that no two labels overlap.
 */
export function validateFigure(spec) {
  if (!spec || typeof spec !== 'object') return ['figure is not an object'];
  const problems = [];
  if (typeof spec.alt !== 'string' || spec.alt.trim().length < 12) problems.push('figure needs alt text (a sentence describing it)');
  const build = BUILDERS[spec.type];
  if (!build) return [...problems, `unknown figure type "${spec.type}"`];
  let out;
  try {
    out = build(spec);
  } catch (e) {
    return [...problems, `figure builder threw: ${e.message}`];
  }
  problems.push(...(out.problems || []));
  if (!out.node) return [...new Set(problems)];
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    for (const [k, v] of Object.entries(node.a || {})) {
      if (typeof v === 'number' && !Number.isFinite(v)) problems.push(`<${node.t}> ${k} is ${v}`);
      else if (typeof v === 'string' && /NaN|Infinity|undefined/.test(v)) problems.push(`<${node.t}> ${k} has a bad number`);
    }
    (node.c || []).forEach(walk);
  };
  walk(out.node);
  const { labels, w, h } = out;
  labels.forEach((b, i) => {
    if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > w + 0.5 || b.y + b.h > h + 0.5) problems.push(`label "${b.text}" runs off the figure`);
    for (let j = i + 1; j < labels.length; j += 1) {
      const o = labels[j];
      const ix = Math.min(b.x + b.w, o.x + o.w) - Math.max(b.x, o.x);
      const iy = Math.min(b.y + b.h, o.y + o.h) - Math.max(b.y, o.y);
      if (ix > 2 && iy > 2) problems.push(`labels "${b.text}" and "${o.text}" overlap`);
    }
  });
  return [...new Set(problems)];
}

/**
 * The labels a figure prints (not axis numbers or axis titles), for tests
 * that check a figure does not give the answer away.
 */
export function figureLabels(spec) {
  const build = spec && BUILDERS[spec.type];
  if (!build) return [];
  try {
    return (build(spec).labels || []).filter((b) => b.cls === 'fig-label').map((b) => b.text);
  } catch {
    return [];
  }
}

/** Renders a question's data table (Command of Evidence, statistics items). */
export function renderTable(spec) {
  if (!spec || !Array.isArray(spec.headers) || !Array.isArray(spec.rows)) return null;

  const table = el('table', { class: 'dtable' });
  if (spec.caption) table.appendChild(el('caption', { text: spec.caption }));

  const thead = el('thead');
  const hrow = el('tr');
  for (const head of spec.headers) hrow.appendChild(el('th', { scope: 'col', text: String(head) }));
  thead.appendChild(hrow);

  const tbody = el('tbody');
  for (const row of spec.rows) {
    const tr = el('tr');
    row.forEach((cell, i) => {
      tr.appendChild(i === 0
        ? el('th', { scope: 'row', text: String(cell) })
        : el('td', { text: String(cell) }));
    });
    tbody.appendChild(tr);
  }

  table.append(thead, tbody);
  // A table too wide for a phone scrolls inside its own box instead of pushing
  // the page sideways; the region label and tabindex let a keyboard scroll it.
  const scroll = el('div', { class: 'dtable-scroll', role: 'region', tabindex: '0', 'aria-label': spec.caption || 'Data table' });
  scroll.appendChild(table);
  return scroll;
}
