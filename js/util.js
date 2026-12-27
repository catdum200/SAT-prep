/** Small shared helpers. No dependencies, no globals beyond the DOM. */

/** Creates an element with optional class, attributes, text, and children. */
export function el(tag, options = {}, ...children) {
  const node = document.createElement(tag);
  const { class: cls, className, text, html, dataset, ...attrs } = options;

  if (cls || className) node.className = cls || className;
  if (text !== undefined) node.textContent = text;
  if (html !== undefined) node.innerHTML = html;

  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value === true) {
      node.setAttribute(key, '');
    } else {
      node.setAttribute(key, String(value));
    }
  }

  if (dataset) for (const [k, v] of Object.entries(dataset)) node.dataset[k] = String(v);

  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === 'string' || typeof child === 'number'
      ? document.createTextNode(String(child))
      : child);
  }

  return node;
}

/** Builds an inline SVG element tree. */
export function svg(tag, attrs = {}, ...children) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    node.setAttribute(key, String(value));
  }
  for (const child of children.flat()) {
    if (!child) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* ------------------------------------------------------------ formatting */

/** mm:ss, or h:mm:ss past an hour. */
export function formatClock(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** Compact human duration: "1m 24s", "48s". */
export function formatDuration(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  if (total < 60) return `${total}s`;
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m < 60) return s ? `${m}m ${s}s` : `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

export function formatPercent(value, digits = 0) {
  if (!Number.isFinite(value)) return '—';
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(ts) {
  const d = new Date(ts);
  return d.toLocaleString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

export const LETTERS = ['A', 'B', 'C', 'D'];

export function pluralize(n, one, many) {
  return `${n} ${n === 1 ? one : many || one + 's'}`;
}

/* ------------------------------------------------------------------ math */

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function sum(values) {
  return values.reduce((a, b) => a + b, 0);
}

export function mean(values) {
  return values.length ? sum(values) / values.length : 0;
}

export function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/* ------------------------------------------------------------- shuffling */

/**
 * Deterministic PRNG (mulberry32). Sessions store their seed so a paused test
 * rebuilds with the same question order it started with.
 */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed() {
  if (globalThis.crypto && globalThis.crypto.getRandomValues) {
    return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  }
  return Math.floor(Math.random() * 2 ** 32);
}

export function shuffle(array, rng = Math.random) {
  const out = [...array];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function sample(array, n, rng = Math.random) {
  return shuffle(array, rng).slice(0, n);
}

export function groupBy(items, keyFn) {
  const map = new Map();
  for (const item of items) {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
}

/* ------------------------------------------------------------------- ids */

export function makeId(prefix = 'id') {
  const rand = randomSeed().toString(36).slice(0, 6);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

/* --------------------------------------------------------------- toasts */

let toastHost = null;

export function toast(message, ms = 2400) {
  if (!toastHost) toastHost = document.getElementById('toastHost');
  if (!toastHost) return;
  const node = el('div', { class: 'toast', text: message });
  toastHost.appendChild(node);
  setTimeout(() => node.remove(), ms);
}

/* ---------------------------------------------------------------- modal */

/**
 * Promise-returning modal. `actions` is a list of
 * `{ label, value, variant, autofocus }`; resolves with the chosen value, or
 * `null` if dismissed via Escape or a backdrop click.
 */
export function modal({ title, body, actions = [], dismissible = true }) {
  const host = document.getElementById('modalHost');
  return new Promise((resolve) => {
    const finish = (value) => {
      document.removeEventListener('keydown', onKey);
      host.removeEventListener('click', onBackdrop);
      host.hidden = true;
      clear(host);
      resolve(value);
    };

    const onKey = (event) => {
      if (event.key === 'Escape' && dismissible) {
        event.preventDefault();
        finish(null);
      }
    };

    const onBackdrop = (event) => {
      if (event.target === host) finish(null);
    };

    const buttons = actions.map((action) => el('button', {
      class: `btn ${action.variant === 'primary' ? 'btn--primary' : ''} ${action.variant === 'danger' ? 'btn--danger' : ''}`.trim(),
      type: 'button',
      onclick: () => finish(action.value),
    }, action.label));

    const card = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Dialog' },
      title ? el('h2', { text: title }) : null,
      typeof body === 'string' ? el('p', { text: body }) : body,
      actions.length ? el('div', { class: 'modal__actions' }, buttons) : null);

    clear(host);
    host.appendChild(card);
    host.hidden = false;

    if (dismissible) host.addEventListener('click', onBackdrop);

    document.addEventListener('keydown', onKey);

    const focusTarget = buttons.find((_, i) => actions[i].autofocus) || buttons[buttons.length - 1];
    if (focusTarget) focusTarget.focus();
  });
}

export function confirmDialog(title, body, confirmLabel = 'Confirm', variant = 'primary') {
  return modal({
    title,
    body,
    actions: [
      { label: 'Cancel', value: false },
      { label: confirmLabel, value: true, variant, autofocus: true },
    ],
  }).then((v) => v === true);
}

/* ---------------------------------------------------------- drag windows */

/** Makes a fixed-position panel draggable by `handle`, kept inside the viewport. */
export function makeDraggable(panel, handle) {
  let startX = 0;
  let startY = 0;
  let originLeft = 0;
  let originTop = 0;
  let dragging = false;

  const onDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (event.target.closest('button, input, select, textarea')) return;
    const rect = panel.getBoundingClientRect();
    originLeft = rect.left;
    originTop = rect.top;
    startX = event.clientX;
    startY = event.clientY;
    dragging = true;
    // A frame inside the panel (Desmos) would otherwise swallow the pointer.
    panel.classList.add('is-dragging');
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
    handle.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const onMove = (event) => {
    if (!dragging) return;
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const left = clamp(originLeft + (event.clientX - startX), 4, window.innerWidth - width - 4);
    const top = clamp(originTop + (event.clientY - startY), 4, window.innerHeight - Math.min(height, 120) - 4);
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  };

  const onUp = (event) => {
    dragging = false;
    panel.classList.remove('is-dragging');
    handle.releasePointerCapture?.(event.pointerId);
  };

  handle.addEventListener('pointerdown', onDown);
  handle.addEventListener('pointermove', onMove);
  handle.addEventListener('pointerup', onUp);
  handle.addEventListener('pointercancel', onUp);
}
