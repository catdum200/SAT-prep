/**
 * The Math reference sheet.
 *
 * Mirrors the reference panel available throughout the Math section of the real
 * test: area and volume formulas, the Pythagorean theorem, the two special
 * right triangles, and the three facts about degrees, radians, and triangle
 * angle sums. Drawn as inline SVG so it works offline and follows the theme.
 */

import { el, clear, svg, makeDraggable } from './util.js';
import { renderMath } from './mathtext.js';

function formula(latex) {
  const span = el('span', {});
  span.appendChild(renderMath(latex));
  return span;
}

function item(diagram, ...formulas) {
  return el('div', { class: 'ref__item' },
    el('figure', {}, diagram),
    ...formulas.map((f) => el('div', {}, formula(f))));
}

const S = { class: 'fig-stroke' };
const F = { class: 'fig-fill' };
const L = { class: 'fig-label', 'text-anchor': 'middle', 'dominant-baseline': 'middle' };

function circleFig() {
  return svg('svg', { viewBox: '0 0 100 70' },
    svg('circle', { cx: 50, cy: 35, r: 26, ...F }),
    svg('line', { x1: 50, y1: 35, x2: 76, y2: 35, ...S }),
    svg('circle', { cx: 50, cy: 35, r: 2, fill: 'currentColor' }),
    svg('text', { x: 63, y: 29, ...L }, 'r'));
}

function rectFig() {
  return svg('svg', { viewBox: '0 0 100 70' },
    svg('rect', { x: 22, y: 16, width: 56, height: 38, ...F }),
    svg('text', { x: 50, y: 62, ...L }, 'ℓ'),
    svg('text', { x: 14, y: 35, ...L }, 'w'));
}

function triangleFig() {
  return svg('svg', { viewBox: '0 0 100 70' },
    svg('polygon', { points: '20,56 80,56 52,14', ...F }),
    svg('line', { x1: 52, y1: 14, x2: 52, y2: 56, class: 'fig-dim' }),
    svg('text', { x: 50, y: 65, ...L }, 'b'),
    svg('text', { x: 60, y: 35, ...L }, 'h'));
}

function rightTriangleFig() {
  return svg('svg', { viewBox: '0 0 100 70' },
    svg('polygon', { points: '24,56 78,56 24,18', ...F }),
    svg('polyline', { points: '24,47 33,47 33,56', ...S }),
    svg('text', { x: 50, y: 65, ...L }, 'b'),
    svg('text', { x: 16, y: 37, ...L }, 'a'),
    svg('text', { x: 56, y: 31, ...L }, 'c'));
}

function tri306090() {
  return svg('svg', { viewBox: '0 0 100 70' },
    svg('polygon', { points: '24,56 76,56 24,26', ...F }),
    svg('polyline', { points: '24,47 33,47 33,56', ...S }),
    svg('text', { x: 50, y: 65, ...L }, 'x√3'),
    svg('text', { x: 15, y: 41, ...L }, 'x'),
    svg('text', { x: 56, y: 34, ...L }, '2x'),
    svg('text', { x: 66, y: 50, ...L, 'font-size': 9 }, '30°'),
    svg('text', { x: 31, y: 32, ...L, 'font-size': 9 }, '60°'));
}

function tri454590() {
  return svg('svg', { viewBox: '0 0 100 70' },
    svg('polygon', { points: '26,56 74,56 26,18', ...F }),
    svg('polyline', { points: '26,47 35,47 35,56', ...S }),
    svg('text', { x: 50, y: 65, ...L }, 's'),
    svg('text', { x: 18, y: 37, ...L }, 's'),
    svg('text', { x: 56, y: 32, ...L }, 's√2'),
    svg('text', { x: 64, y: 50, ...L, 'font-size': 9 }, '45°'));
}

function boxFig() {
  return svg('svg', { viewBox: '0 0 100 70' },
    svg('polygon', { points: '20,24 62,24 62,56 20,56', ...F }),
    svg('polyline', { points: '20,24 34,12 76,12 62,24', ...S }),
    svg('polyline', { points: '76,12 76,44 62,56', ...S }),
    svg('text', { x: 41, y: 64, ...L }, 'ℓ'),
    svg('text', { x: 12, y: 40, ...L }, 'h'),
    svg('text', { x: 74, y: 55, ...L }, 'w'));
}

function cylinderFig() {
  return svg('svg', { viewBox: '0 0 100 70' },
    svg('ellipse', { cx: 50, cy: 18, rx: 22, ry: 7, ...F }),
    svg('path', { d: 'M28 18 V52 A22 7 0 0 0 72 52 V18', ...F }),
    svg('ellipse', { cx: 50, cy: 18, rx: 22, ry: 7, ...S }),
    svg('line', { x1: 50, y1: 18, x2: 72, y2: 18, class: 'fig-dim' }),
    svg('text', { x: 61, y: 12, ...L }, 'r'),
    svg('text', { x: 80, y: 35, ...L }, 'h'));
}

function sphereFig() {
  return svg('svg', { viewBox: '0 0 100 70' },
    svg('circle', { cx: 50, cy: 35, r: 25, ...F }),
    svg('ellipse', { cx: 50, cy: 35, rx: 25, ry: 8, class: 'fig-dim' }),
    svg('line', { x1: 50, y1: 35, x2: 75, y2: 35, ...S }),
    svg('text', { x: 62, y: 29, ...L }, 'r'));
}

function coneFig() {
  return svg('svg', { viewBox: '0 0 100 70' },
    svg('path', { d: 'M50 10 L72 52 A22 7 0 0 1 28 52 Z', ...F }),
    svg('ellipse', { cx: 50, cy: 52, rx: 22, ry: 7, ...S }),
    svg('line', { x1: 50, y1: 52, x2: 72, y2: 52, class: 'fig-dim' }),
    svg('line', { x1: 50, y1: 10, x2: 50, y2: 52, class: 'fig-dim' }),
    svg('text', { x: 62, y: 61, ...L }, 'r'),
    svg('text', { x: 43, y: 32, ...L }, 'h'));
}

function pyramidFig() {
  return svg('svg', { viewBox: '0 0 100 70' },
    svg('polygon', { points: '50,10 24,50 62,58', ...F }),
    svg('polygon', { points: '50,10 62,58 78,42', ...F }),
    svg('polyline', { points: '24,50 40,38 78,42', class: 'fig-dim' }),
    svg('line', { x1: 50, y1: 10, x2: 50, y2: 47, class: 'fig-dim' }),
    svg('text', { x: 43, y: 33, ...L }, 'h'));
}

let built = false;

function build(host) {
  built = true;
  clear(host);

  const bar = el('div', { class: 'calc__bar' },
    el('span', { class: 'calc__title', text: 'Reference sheet' }),
    el('button', {
      class: 'iconbtn',
      type: 'button',
      title: 'Close reference sheet',
      'aria-label': 'Close reference sheet',
      onclick: () => { host.hidden = true; },
    }, closeIcon()));

  const grid = el('div', { class: 'ref__grid' },
    item(circleFig(), 'A = \\pi r^2', 'C = 2\\pi r'),
    item(rectFig(), 'A = \\ell w'),
    item(triangleFig(), 'A = \\tfrac{1}{2} b h'),
    item(rightTriangleFig(), 'c^2 = a^2 + b^2'),
    item(tri306090(), '30^\\circ\\text{-}60^\\circ\\text{-}90^\\circ'),
    item(tri454590(), '45^\\circ\\text{-}45^\\circ\\text{-}90^\\circ'),
    item(boxFig(), 'V = \\ell w h'),
    item(cylinderFig(), 'V = \\pi r^2 h'),
    item(sphereFig(), 'V = \\tfrac{4}{3}\\pi r^3'),
    item(coneFig(), 'V = \\tfrac{1}{3}\\pi r^2 h'),
    item(pyramidFig(), 'V = \\tfrac{1}{3} \\ell w h'));

  const facts = el('ul', { class: 'ref__facts' },
    el('li', { text: 'The number of degrees of arc in a circle is 360.' }),
    el('li', { text: 'The number of radians of arc in a circle is 2π.' }),
    el('li', { text: 'The sum of the measures in degrees of the angles of a triangle is 180.' }));

  const body = el('div', { class: 'ref__body' }, grid, facts);

  host.append(bar, body);
  makeDraggable(host, bar);
}

function closeIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', 'M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7l1.4-1.4 6.3 6.3 6.3-6.3z');
  s.appendChild(p);
  return s;
}

export function openReference() {
  const host = document.getElementById('refHost');
  if (!built) build(host);

  if (!host.hidden) { host.hidden = true; return; }

  host.hidden = false;
  if (!host.style.left) {
    host.style.left = '24px';
    host.style.top = `${Math.max(70, window.innerHeight / 2 - host.offsetHeight / 2)}px`;
  }
}

export function closeReference() {
  const host = document.getElementById('refHost');
  if (host) host.hidden = true;
}
