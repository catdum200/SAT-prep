/**
 * Declarative figure rendering.
 *
 * Geometry items describe their diagram as data; this turns that into inline
 * SVG. No image files and no external assets, so figures survive with
 * networking off and re-colour automatically with the theme.
 *
 * Unknown or malformed figure specs degrade to their `alt` text rather than
 * throwing — a missing picture should never take a question out of rotation.
 */

import { svg, el } from './util.js';

const PAD = 26;

function label(x, y, text, anchor = 'middle', baseline = 'middle') {
  return svg('text', {
    x, y, class: 'fig-label', 'text-anchor': anchor, 'dominant-baseline': baseline,
  }, String(text));
}

/** Right-angle square drawn at vertex `v`, opening toward `a` and `b`. */
function rightAngleMark(v, a, b, size = 12) {
  const u1 = unit(v, a);
  const u2 = unit(v, b);
  const p1 = [v[0] + u1[0] * size, v[1] + u1[1] * size];
  const p3 = [v[0] + u2[0] * size, v[1] + u2[1] * size];
  const p2 = [p1[0] + u2[0] * size, p1[1] + u2[1] * size];
  return svg('polyline', {
    points: `${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`,
    class: 'fig-stroke',
  });
}

function unit(from, to) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  return [dx / len, dy / len];
}

function midpoint(a, b) {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

/** Offsets a side label outward, away from the shape's centroid. */
function outward(point, centroid, distance = 16) {
  const u = unit(centroid, point);
  return [point[0] + u[0] * distance, point[1] + u[1] * distance];
}

/* ------------------------------------------------------------- renderers */

function renderTriangle(spec) {
  const w = spec.width || 300;
  const h = spec.height || 220;

  // Points may be given explicitly, otherwise fall back to a generic triangle.
  const pts = spec.points || [[PAD, h - PAD], [w - PAD, h - PAD], [w * 0.38, PAD]];
  const centroid = [
    (pts[0][0] + pts[1][0] + pts[2][0]) / 3,
    (pts[0][1] + pts[1][1] + pts[2][1]) / 3,
  ];

  const children = [
    svg('polygon', {
      points: pts.map((p) => p.join(',')).join(' '),
      class: spec.filled === false ? 'fig-stroke' : 'fig-fill',
    }),
  ];

  if (spec.rightAngleAt !== undefined) {
    const i = spec.rightAngleAt;
    children.push(rightAngleMark(pts[i], pts[(i + 1) % 3], pts[(i + 2) % 3]));
  }

  (spec.vertexLabels || []).forEach((text, i) => {
    if (!text) return;
    const p = outward(pts[i], centroid, 15);
    children.push(label(p[0], p[1], text));
  });

  // sideLabels[i] labels the side from vertex i to vertex i+1.
  (spec.sideLabels || []).forEach((text, i) => {
    if (!text) return;
    const mid = midpoint(pts[i], pts[(i + 1) % 3]);
    const p = outward(mid, centroid, 15);
    children.push(label(p[0], p[1], text));
  });

  (spec.angleLabels || []).forEach((text, i) => {
    if (!text) return;
    const u = unit(pts[i], centroid);
    children.push(label(pts[i][0] + u[0] * 32, pts[i][1] + u[1] * 32, text));
  });

  return svg('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img' }, children);
}

function renderCircle(spec) {
  const w = spec.width || 260;
  const h = spec.height || 260;
  const cx = w / 2;
  const cy = h / 2;
  const r = spec.r || Math.min(w, h) / 2 - PAD;

  const children = [
    svg('circle', { cx, cy, r, class: spec.filled ? 'fig-fill' : 'fig-stroke' }),
  ];

  if (spec.center !== false) {
    children.push(svg('circle', { cx, cy, r: 3, fill: 'currentColor', class: 'fig-label' }));
    if (spec.centerLabel) children.push(label(cx - 12, cy + 12, spec.centerLabel));
  }

  if (spec.radius) {
    const angle = ((spec.radiusAngle ?? -35) * Math.PI) / 180;
    const ex = cx + r * Math.cos(angle);
    const ey = cy + r * Math.sin(angle);
    children.push(svg('line', { x1: cx, y1: cy, x2: ex, y2: ey, class: 'fig-stroke' }));
    if (typeof spec.radius === 'string') {
      children.push(label((cx + ex) / 2, (cy + ey) / 2 - 12, spec.radius));
    }
  }

  if (spec.sector) {
    const start = ((spec.sector.from ?? 0) * Math.PI) / 180;
    const end = ((spec.sector.to ?? 90) * Math.PI) / 180;
    const x1 = cx + r * Math.cos(start);
    const y1 = cy - r * Math.sin(start);
    const x2 = cx + r * Math.cos(end);
    const y2 = cy - r * Math.sin(end);
    const large = Math.abs(end - start) > Math.PI ? 1 : 0;
    children.push(svg('path', {
      d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 0 ${x2} ${y2} Z`,
      class: 'fig-fill',
    }));
    if (spec.sector.label) {
      const mid = (start + end) / 2;
      children.push(label(cx + (r / 2.4) * Math.cos(mid), cy - (r / 2.4) * Math.sin(mid), spec.sector.label));
    }
  }

  return svg('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img' }, children);
}

function renderRect(spec) {
  const w = spec.width || 280;
  const h = spec.height || 190;
  const rw = w - PAD * 2;
  const rh = h - PAD * 2;

  const children = [
    svg('rect', { x: PAD, y: PAD, width: rw, height: rh, class: spec.filled === false ? 'fig-stroke' : 'fig-fill' }),
  ];

  if (spec.bottomLabel) children.push(label(w / 2, h - PAD + 15, spec.bottomLabel));
  if (spec.leftLabel) children.push(label(PAD - 14, h / 2, spec.leftLabel, 'end'));
  if (spec.topLabel) children.push(label(w / 2, PAD - 12, spec.topLabel));
  if (spec.rightLabel) children.push(label(w - PAD + 14, h / 2, spec.rightLabel, 'start'));

  if (spec.diagonal) {
    children.push(svg('line', { x1: PAD, y1: h - PAD, x2: w - PAD, y2: PAD, class: 'fig-dim' }));
    if (typeof spec.diagonal === 'string') children.push(label(w / 2 + 16, h / 2 - 10, spec.diagonal));
  }

  return svg('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img' }, children);
}

function renderParallelLines(spec) {
  const w = spec.width || 300;
  const h = spec.height || 210;
  const y1 = h * 0.3;
  const y2 = h * 0.72;

  const children = [
    svg('line', { x1: PAD, y1, x2: w - PAD, y2: y1, class: 'fig-stroke' }),
    svg('line', { x1: PAD, y1: y2, x2: w - PAD, y2, class: 'fig-stroke' }),
    // Transversal, drawn across both.
    svg('line', { x1: w * 0.28, y1: PAD * 0.5, x2: w * 0.72, y2: h - PAD * 0.5, class: 'fig-stroke' }),
    svg('polyline', { points: `${w - PAD - 14},${y1 - 6} ${w - PAD - 6},${y1} ${w - PAD - 14},${y1 + 6}`, class: 'fig-stroke' }),
    svg('polyline', { points: `${w - PAD - 14},${y2 - 6} ${w - PAD - 6},${y2} ${w - PAD - 14},${y2 + 6}`, class: 'fig-stroke' }),
  ];

  if (spec.lineLabels) {
    children.push(label(PAD - 10, y1, spec.lineLabels[0] || '', 'end'));
    children.push(label(PAD - 10, y2, spec.lineLabels[1] || '', 'end'));
  }

  // Angle labels are placed by quadrant around each intersection.
  const ints = [
    [w * 0.28 + (y1 - PAD * 0.5) * ((w * 0.44) / (h - PAD)), y1],
    [w * 0.28 + (y2 - PAD * 0.5) * ((w * 0.44) / (h - PAD)), y2],
  ];
  const offsets = [[-22, -14], [24, -14], [-22, 17], [24, 17]];
  (spec.angleLabels || []).forEach((text, i) => {
    if (!text) return;
    const p = ints[Math.floor(i / 4)] || ints[0];
    const o = offsets[i % 4];
    children.push(label(p[0] + o[0], p[1] + o[1], text));
  });

  return svg('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img' }, children);
}

function renderCoordPlot(spec) {
  const w = spec.width || 300;
  const h = spec.height || 300;
  const xMin = spec.xMin ?? -6;
  const xMax = spec.xMax ?? 6;
  const yMin = spec.yMin ?? -6;
  const yMax = spec.yMax ?? 6;

  const px = (x) => PAD + ((x - xMin) / (xMax - xMin)) * (w - PAD * 2);
  const py = (y) => h - PAD - ((y - yMin) / (yMax - yMin)) * (h - PAD * 2);

  const children = [];

  const step = spec.step || 1;
  for (let x = Math.ceil(xMin / step) * step; x <= xMax; x += step) {
    children.push(svg('line', { x1: px(x), y1: PAD, x2: px(x), y2: h - PAD, class: 'fig-dim', 'stroke-dasharray': '2 3' }));
  }
  for (let y = Math.ceil(yMin / step) * step; y <= yMax; y += step) {
    children.push(svg('line', { x1: PAD, y1: py(y), x2: w - PAD, y2: py(y), class: 'fig-dim', 'stroke-dasharray': '2 3' }));
  }

  children.push(svg('line', { x1: PAD, y1: py(0), x2: w - PAD, y2: py(0), class: 'fig-stroke' }));
  children.push(svg('line', { x1: px(0), y1: PAD, x2: px(0), y2: h - PAD, class: 'fig-stroke' }));
  children.push(label(w - PAD + 8, py(0), spec.xLabel || 'x'));
  children.push(label(px(0), PAD - 10, spec.yLabel || 'y'));

  for (const line of spec.lines || []) {
    // Either {m, b} or {from:[x,y], to:[x,y]}.
    let a;
    let b;
    if (line.from && line.to) {
      a = line.from;
      b = line.to;
    } else {
      a = [xMin, line.m * xMin + line.b];
      b = [xMax, line.m * xMax + line.b];
    }
    children.push(svg('line', {
      x1: px(a[0]), y1: py(a[1]), x2: px(b[0]), y2: py(b[1]),
      class: 'fig-stroke', stroke: 'var(--accent)', 'stroke-width': 2,
    }));
    if (line.label) children.push(label(px(b[0]) - 22, py(b[1]) - 10, line.label));
  }

  for (const point of spec.points || []) {
    const [x, y] = point.at || point;
    children.push(svg('circle', { cx: px(x), cy: py(y), r: 4, fill: 'var(--accent)' }));
    if (point.label) children.push(label(px(x) + 12, py(y) - 10, point.label, 'start'));
  }

  return svg('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img' }, children);
}

function renderNumberLine(spec) {
  const w = spec.width || 320;
  const h = 76;
  const min = spec.min ?? -5;
  const max = spec.max ?? 5;
  const px = (x) => PAD + ((x - min) / (max - min)) * (w - PAD * 2);

  const children = [
    svg('line', { x1: PAD - 8, y1: h / 2, x2: w - PAD + 8, y2: h / 2, class: 'fig-stroke' }),
  ];

  const step = spec.step || 1;
  for (let x = Math.ceil(min / step) * step; x <= max; x += step) {
    children.push(svg('line', { x1: px(x), y1: h / 2 - 6, x2: px(x), y2: h / 2 + 6, class: 'fig-stroke' }));
    children.push(label(px(x), h / 2 + 20, Number(x.toFixed(4))));
  }

  for (const mark of spec.marks || []) {
    const filled = mark.closed !== false;
    children.push(svg('circle', {
      cx: px(mark.at), cy: h / 2, r: 5.5,
      fill: filled ? 'var(--accent)' : 'var(--surface)',
      stroke: 'var(--accent)', 'stroke-width': 2,
    }));
  }

  for (const seg of spec.segments || []) {
    children.push(svg('line', {
      x1: px(seg.from), y1: h / 2, x2: px(seg.to), y2: h / 2,
      stroke: 'var(--accent)', 'stroke-width': 4, 'stroke-linecap': 'round',
    }));
  }

  return svg('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img' }, children);
}

function renderPolygon(spec) {
  const w = spec.width || 280;
  const h = spec.height || 240;
  const pts = spec.points || [];
  if (!pts.length) return null;

  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;

  const children = [
    svg('polygon', { points: pts.map((p) => p.join(',')).join(' '), class: spec.filled === false ? 'fig-stroke' : 'fig-fill' }),
  ];

  (spec.vertexLabels || []).forEach((text, i) => {
    if (!text || !pts[i]) return;
    const p = outward(pts[i], [cx, cy], 15);
    children.push(label(p[0], p[1], text));
  });

  (spec.sideLabels || []).forEach((text, i) => {
    if (!text) return;
    const mid = midpoint(pts[i], pts[(i + 1) % pts.length]);
    const p = outward(mid, [cx, cy], 15);
    children.push(label(p[0], p[1], text));
  });

  return svg('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img' }, children);
}

const RENDERERS = {
  triangle: renderTriangle,
  rightTriangle: (spec) => renderTriangle({ rightAngleAt: 0, ...spec }),
  circle: renderCircle,
  rect: renderRect,
  rectangle: renderRect,
  parallelLines: renderParallelLines,
  lines: renderParallelLines,
  coordplot: renderCoordPlot,
  coordinatePlane: renderCoordPlot,
  numberline: renderNumberLine,
  numberLine: renderNumberLine,
  polygon: renderPolygon,
};

/**
 * Renders a figure spec into a wrapper element, or returns null when there is
 * nothing renderable.
 */
export function renderFigure(spec) {
  if (!spec || typeof spec !== 'object') return null;

  const renderer = RENDERERS[spec.type];
  const wrap = el('div', { class: 'figure-wrap' });

  if (!renderer) {
    // Unknown type: show the description so the item is still answerable.
    if (spec.alt || spec.description) {
      return el('div', { class: 'figure-wrap' },
        el('p', { class: 'stimulus__note', text: spec.alt || spec.description }));
    }
    return null;
  }

  let node = null;
  try {
    node = renderer(spec);
  } catch {
    node = null;
  }

  if (!node) {
    return spec.alt
      ? el('div', { class: 'figure-wrap' }, el('p', { class: 'stimulus__note', text: spec.alt }))
      : null;
  }

  node.setAttribute('aria-label', spec.alt || `${spec.type} figure`);
  wrap.appendChild(node);

  if (spec.caption) {
    return el('div', {}, wrap, el('p', {
      class: 'stimulus__note',
      style: 'text-align:center;border:0;padding:0',
      text: spec.caption,
    }));
  }

  return wrap;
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
  return table;
}
