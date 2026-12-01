/**
 * On-screen calculator, available for the whole Math section exactly as on the
 * real test.
 *
 * Two engines share one draggable panel:
 * - Desmos (default): Desmos's own College Board pages, the same calculator the
 *   real test embeds, shown in a frame. Like Bluebook it offers a graphing and a
 *   scientific version, switchable at any time. It loads from desmos.com, so it
 *   needs an internet connection; nothing in the app is sent to it, and each
 *   frame is kept alive between questions so its work persists like on test day.
 * - Built-in: an original implementation on the expression evaluator in
 *   expr.js (scientific keypad, graphing with pan, zoom and trace). It works
 *   offline, and the panel switches to it automatically when there is no
 *   connection. Desmos's terms do not allow bundling their code locally, which
 *   is why the offline engine is our own.
 */

import { el, clear, makeDraggable, toast } from './util.js';
import { compile, evaluateExpression, formatResult, asFraction, ExprError } from './expr.js';

const GRAPH_COLORS = ['#1b4fd8', '#c2410c', '#0f766e', '#7c3aed'];

/** Desmos's pages with the College Board test configuration. */
export const DESMOS_URL = 'https://www.desmos.com/testing/collegeboard/graphing';
export const DESMOS_SCIENTIFIC_URL = 'https://www.desmos.com/testing/collegeboard/scientific';
const DESMOS_PAGES = {
  graphing: { url: DESMOS_URL, label: 'Graphing', title: 'Desmos graphing calculator, College Board version' },
  scientific: { url: DESMOS_SCIENTIFIC_URL, label: 'Scientific', title: 'Desmos scientific calculator, College Board version' },
};
const ENGINE_KEY = 'sat-prep-calc-engine';
const DESMOS_MODE_KEY = 'sat-prep-desmos-mode';

/** 'graphing' unless the student last picked Desmos's scientific version. */
function storedDesmosMode() {
  try { return localStorage.getItem(DESMOS_MODE_KEY) === 'scientific' ? 'scientific' : 'graphing'; } catch { return 'graphing'; }
}

/** 'desmos' unless the student chose the built-in calculator. */
export function calculatorEngine() {
  try { return localStorage.getItem(ENGINE_KEY) === 'builtin' ? 'builtin' : 'desmos'; } catch { return 'desmos'; }
}

function storeEngine(engine) {
  try { localStorage.setItem(ENGINE_KEY, engine); } catch { /* private mode: keep it for this visit */ }
}

const SCI_KEYS = [
  [
    { label: 'sin', insert: 'sin(', cls: 'fn' },
    { label: 'cos', insert: 'cos(', cls: 'fn' },
    { label: 'tan', insert: 'tan(', cls: 'fn' },
    { label: 'π', insert: 'pi', cls: 'fn' },
    { label: 'AC', action: 'clear', cls: 'clr' },
  ],
  [
    { label: 'x²', insert: '^2', cls: 'fn' },
    { label: 'xʸ', insert: '^', cls: 'fn' },
    { label: '√', insert: 'sqrt(', cls: 'fn' },
    { label: 'ⁿ√', insert: 'root(', cls: 'fn' },
    { label: '⌫', action: 'back', cls: 'clr' },
  ],
  [
    { label: 'ln', insert: 'ln(', cls: 'fn' },
    { label: 'log', insert: 'log(', cls: 'fn' },
    { label: '(', insert: '(', cls: 'op' },
    { label: ')', insert: ')', cls: 'op' },
    { label: '÷', insert: '/', cls: 'op' },
  ],
  [
    { label: '7', insert: '7' },
    { label: '8', insert: '8' },
    { label: '9', insert: '9' },
    { label: '%', insert: '%', cls: 'op' },
    { label: '×', insert: '*', cls: 'op' },
  ],
  [
    { label: '4', insert: '4' },
    { label: '5', insert: '5' },
    { label: '6', insert: '6' },
    { label: 'n!', insert: '!', cls: 'op' },
    { label: '−', insert: '-', cls: 'op' },
  ],
  [
    { label: '1', insert: '1' },
    { label: '2', insert: '2' },
    { label: '3', insert: '3' },
    { label: '|x|', insert: 'abs(', cls: 'op' },
    { label: '+', insert: '+', cls: 'op' },
  ],
  [
    { label: '0', insert: '0' },
    { label: '.', insert: '.' },
    { label: 'Ans', insert: 'Ans', cls: 'op' },
    { label: '=', action: 'equals', cls: 'eq wide' },
  ],
];

export class Calculator {
  constructor(host) {
    this.host = host;
    this.tab = 'sci';
    this.angleMode = 'rad';
    this.input = '';
    this.answer = 0;
    this.history = [];

    // Graph state
    this.exprs = ['', '', '', ''];
    this.compiled = [null, null, null, null];
    this.view = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
    this.trace = null;

    this.built = false;
    this.engine = calculatorEngine();
    this.desmosMode = storedDesmosMode();
    this.desmosFrames = {};
    this.desmosModeBtns = null;
    this.onKeyDown = this.onKeyDown.bind(this);
  }

  /** True when the Desmos frame is what the student sees right now. */
  get showingDesmos() {
    return this.engine === 'desmos' && navigator.onLine !== false;
  }

  /* ------------------------------------------------------------- lifecycle */

  toggle() {
    if (this.host.hidden) this.open();
    else this.close();
  }

  get isOpen() {
    return !this.host.hidden;
  }

  open() {
    if (!this.built) this.build();
    this.host.hidden = false;
    // Place bottom-right on first open, then remember wherever the user drags it.
    if (!this.host.style.left) {
      this.host.style.left = `${Math.max(8, window.innerWidth - this.host.offsetWidth - 24)}px`;
      this.host.style.top = `${Math.max(8, window.innerHeight - this.host.offsetHeight - 90)}px`;
    }
    document.addEventListener('keydown', this.onKeyDown);
    this.applyEngine();
    if (!this.showingDesmos) {
      if (this.tab === 'graph') this.drawGraph();
      this.inputEl?.focus();
    }
  }

  close() {
    this.host.hidden = true;
    document.removeEventListener('keydown', this.onKeyDown);
  }

  /* ---------------------------------------------------------------- build */

  build() {
    this.built = true;
    clear(this.host);

    this.engineBtns = {
      desmos: el('button', {
        class: 'calc__engine', type: 'button', 'aria-pressed': 'false',
        title: 'Desmos, the calculator built into the real test (needs internet)',
        onclick: () => this.setEngine('desmos'),
      }, 'Desmos'),
      builtin: el('button', {
        class: 'calc__engine', type: 'button', 'aria-pressed': 'false',
        title: 'The built-in calculator, which works offline',
        onclick: () => this.setEngine('builtin'),
      }, 'Built-in'),
    };

    const bar = el('div', { class: 'calc__bar' },
      el('span', { class: 'calc__title', text: 'Calculator' }),
      el('div', { class: 'calc__engines', role: 'group', 'aria-label': 'Calculator type' },
        this.engineBtns.desmos, this.engineBtns.builtin),
      el('button', {
        class: 'iconbtn', type: 'button', title: 'Close calculator', 'aria-label': 'Close calculator',
        onclick: () => this.close(),
      }, this.iconClose()));

    this.tabSci = el('button', {
      class: 'calc__tab', type: 'button', role: 'tab', 'aria-selected': 'true',
      onclick: () => this.setTab('sci'),
    }, 'Scientific');

    this.tabGraph = el('button', {
      class: 'calc__tab', type: 'button', role: 'tab', 'aria-selected': 'false',
      onclick: () => this.setTab('graph'),
    }, 'Graph');

    const tabs = el('div', { class: 'calc__tabs', role: 'tablist' }, this.tabSci, this.tabGraph);

    this.panel = el('div', { class: 'calc__panel' });

    this.offlineNote = el('p', {
      class: 'calc__note', hidden: true,
      text: 'You are offline, so this is the built-in calculator. Desmos comes back when you reconnect.',
    });
    this.builtinWrap = el('div', { class: 'calc__builtin' }, this.offlineNote, tabs, this.panel);
    this.desmosWrap = el('div', { class: 'calc__desmos', hidden: true });

    this.host.append(bar, this.desmosWrap, this.builtinWrap);
    makeDraggable(this.host, bar);
    this.renderPanel();
    window.addEventListener('online', () => this.applyEngine());
    window.addEventListener('offline', () => this.applyEngine());
    // A panel dragged on a wide window must not end up off-screen when it narrows.
    window.addEventListener('resize', () => this.keepInView());
  }

  /* --------------------------------------------------------------- engine */

  setEngine(engine) {
    if (engine === this.engine) return;
    this.engine = engine;
    storeEngine(engine);
    // Each engine has its own natural size; drop any size from a manual resize.
    this.host.style.width = '';
    this.host.style.height = '';
    this.applyEngine();
    if (!this.showingDesmos) this.inputEl?.focus();
  }

  applyEngine() {
    if (!this.built) return;
    const desmos = this.showingDesmos;
    this.engineBtns.desmos.setAttribute('aria-pressed', String(this.engine === 'desmos'));
    this.engineBtns.builtin.setAttribute('aria-pressed', String(this.engine === 'builtin'));
    if (desmos && !this.desmosModeBtns) {
      this.desmosModeBtns = {};
      for (const [mode, page] of Object.entries(DESMOS_PAGES)) {
        this.desmosModeBtns[mode] = el('button', {
          class: 'calc__mode', type: 'button', role: 'tab', 'aria-selected': 'false',
          onclick: () => this.setDesmosMode(mode),
        }, page.label);
      }
      this.desmosFrameHost = el('div', { class: 'calc__frames' });
      this.desmosWrap.append(
        el('div', { class: 'calc__modes', role: 'tablist', 'aria-label': 'Desmos calculator' },
          this.desmosModeBtns.graphing, this.desmosModeBtns.scientific),
        this.desmosFrameHost,
        el('p', { class: 'calc__note' },
          'Desmos loads from desmos.com. Not loading? ',
          el('button', { class: 'calc__link', type: 'button', onclick: () => this.setEngine('builtin') },
            'Use the built-in calculator')));
    }
    if (desmos) this.showDesmosMode();
    this.desmosWrap.hidden = !desmos;
    this.builtinWrap.hidden = desmos;
    this.offlineNote.hidden = !(this.engine === 'desmos' && !desmos);
    this.host.classList.toggle('calc-host--desmos', desmos);
    if (!desmos && this.tab === 'graph' && !this.host.hidden) requestAnimationFrame(() => this.drawGraph());
    this.keepInView();
  }

  /** Switch between Desmos's graphing and scientific versions, as Bluebook allows. */
  setDesmosMode(mode) {
    if (!DESMOS_PAGES[mode] || mode === this.desmosMode) return;
    this.desmosMode = mode;
    try { localStorage.setItem(DESMOS_MODE_KEY, mode); } catch { /* private mode: keep it for this visit */ }
    this.showDesmosMode();
  }

  showDesmosMode() {
    const mode = this.desmosMode;
    if (!this.desmosFrames[mode]) {
      // Created on first use only, so nothing loads from desmos.com until the
      // student opens that version. Then kept, so work survives between questions.
      const page = DESMOS_PAGES[mode];
      this.desmosFrames[mode] = el('iframe', {
        class: 'calc__frame', src: page.url, title: page.title, referrerpolicy: 'no-referrer',
      });
      this.desmosFrameHost.append(this.desmosFrames[mode]);
    }
    for (const [m, frame] of Object.entries(this.desmosFrames)) frame.hidden = m !== mode;
    for (const [m, btn] of Object.entries(this.desmosModeBtns)) btn.setAttribute('aria-selected', String(m === mode));
  }

  /** After a size change, pull the panel back inside the window. */
  keepInView() {
    if (this.host.hidden || !this.host.style.left) return;
    const r = this.host.getBoundingClientRect();
    const left = Math.min(Math.max(4, r.left), Math.max(4, window.innerWidth - r.width - 4));
    const top = Math.min(Math.max(4, r.top), Math.max(4, window.innerHeight - r.height - 4));
    this.host.style.left = `${left}px`;
    this.host.style.top = `${top}px`;
  }

  setTab(tab) {
    this.tab = tab;
    this.tabSci.setAttribute('aria-selected', String(tab === 'sci'));
    this.tabGraph.setAttribute('aria-selected', String(tab === 'graph'));
    this.renderPanel();
    if (tab === 'graph') requestAnimationFrame(() => this.drawGraph());
  }

  renderPanel() {
    clear(this.panel);
    if (this.tab === 'sci') this.renderScientific();
    else this.renderGraph();
  }

  /* ----------------------------------------------------------- scientific */

  renderScientific() {
    this.inputEl = el('input', {
      class: 'calc__expr',
      type: 'text',
      value: this.input,
      spellcheck: 'false',
      autocomplete: 'off',
      'aria-label': 'Calculator expression',
      style: 'background:transparent;border:0;outline:none;font-family:inherit;color:inherit',
      oninput: (e) => { this.input = e.target.value; this.livePreview(); },
    });

    this.outEl = el('div', { class: 'calc__out', text: this.input ? '' : '0' });

    const screen = el('div', { class: 'calc__screen' }, this.inputEl, this.outEl);

    const modeBtn = el('button', {
      class: 'btn btn--sm', type: 'button',
      title: 'Toggle between degrees and radians',
      onclick: () => {
        this.angleMode = this.angleMode === 'rad' ? 'deg' : 'rad';
        modeBtn.textContent = this.angleMode.toUpperCase();
        this.livePreview();
      },
    }, this.angleMode.toUpperCase());

    const fracBtn = el('button', {
      class: 'btn btn--sm', type: 'button',
      title: 'Show the last answer as a fraction',
      onclick: () => this.showFraction(),
    }, 'a/b');

    const modeRow = el('div', {
      style: 'display:flex;gap:6px;align-items:center;margin-bottom:8px',
    }, modeBtn, fracBtn,
      el('span', { style: 'font-size:11.5px;color:var(--ink-3);margin-left:auto', text: 'Enter = evaluate' }));

    const keys = el('div', { class: 'calc__keys' });
    for (const row of SCI_KEYS) {
      for (const key of row) {
        const classes = ['ckey'];
        for (const c of (key.cls || '').split(' ').filter(Boolean)) classes.push(`ckey--${c}`);
        keys.appendChild(el('button', {
          class: classes.join(' '),
          type: 'button',
          onclick: () => this.pressKey(key),
        }, key.label));
      }
    }

    this.histEl = el('div', { class: 'calc__hist' });
    this.renderHistory();

    this.panel.append(modeRow, screen, keys, this.histEl);
    this.livePreview();
  }

  pressKey(key) {
    if (key.action === 'clear') {
      this.input = '';
      this.setOutput('0');
    } else if (key.action === 'back') {
      this.input = this.input.slice(0, -1);
      this.livePreview();
    } else if (key.action === 'equals') {
      this.evaluate();
    } else {
      this.input += key.insert;
      this.livePreview();
    }
    if (this.inputEl) {
      this.inputEl.value = this.input;
      this.inputEl.focus();
      this.inputEl.setSelectionRange(this.input.length, this.input.length);
    }
  }

  scope() {
    return { Ans: this.answer, ans: this.answer };
  }

  /** Shows a dimmed running result while typing, without committing it. */
  livePreview() {
    if (!this.outEl) return;
    const text = this.input.trim();
    if (!text) { this.setOutput('0'); return; }
    try {
      const value = evaluateExpression(text, {
        scope: this.scope(),
        angleMode: this.angleMode,
        vars: ['Ans', 'ans'],
      });
      this.setOutput(formatResult(value));
    } catch {
      // Mid-typing input is usually incomplete; stay quiet until Enter.
      this.setOutput('');
    }
  }

  setOutput(text, isError = false) {
    if (!this.outEl) return;
    this.outEl.textContent = text;
    this.outEl.classList.toggle('is-err', isError);
  }

  evaluate() {
    const text = this.input.trim();
    if (!text) return;
    try {
      const value = evaluateExpression(text, {
        scope: this.scope(),
        angleMode: this.angleMode,
        vars: ['Ans', 'ans'],
      });
      this.answer = value;
      const shown = formatResult(value);
      this.setOutput(shown);
      this.history.unshift({ expr: text, result: shown });
      this.history = this.history.slice(0, 24);
      this.renderHistory();
    } catch (error) {
      this.setOutput(error instanceof ExprError ? error.message : 'Error', true);
    }
  }

  showFraction() {
    const frac = asFraction(this.answer);
    if (!frac) {
      toast(Number.isInteger(this.answer) ? 'Already a whole number' : 'No simple fraction found');
      return;
    }
    this.setOutput(`${frac.n}/${frac.d}`);
  }

  renderHistory() {
    if (!this.histEl) return;
    clear(this.histEl);
    if (!this.history.length) {
      this.histEl.appendChild(el('div', { text: 'No calculations yet', style: 'opacity:.6' }));
      return;
    }
    for (const item of this.history) {
      this.histEl.appendChild(el('div', {
        title: 'Click to reuse this expression',
        onclick: () => {
          this.input = item.expr;
          if (this.inputEl) this.inputEl.value = this.input;
          this.livePreview();
        },
      }, `${item.expr} = ${item.result}`));
    }
  }

  onKeyDown(event) {
    if (this.host.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }
    if (this.tab !== 'sci') return;
    const active = document.activeElement;
    if (active !== this.inputEl) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      this.evaluate();
    }
  }

  /* ---------------------------------------------------------------- graph */

  renderGraph() {
    const rows = el('div', { class: 'graph__rows' });
    this.rowInputs = [];

    for (let i = 0; i < this.exprs.length; i += 1) {
      const input = el('input', {
        class: 'graph__input',
        type: 'text',
        value: this.exprs[i],
        spellcheck: 'false',
        autocomplete: 'off',
        placeholder: i === 0 ? 'y = 2x + 3' : `y${i + 1} = …`,
        'aria-label': `Graph expression ${i + 1}`,
        oninput: (e) => {
          this.exprs[i] = e.target.value;
          this.compileRow(i);
          this.drawGraph();
        },
      });
      this.rowInputs.push(input);
      rows.appendChild(el('div', { class: 'graph__row' },
        el('span', { class: 'graph__swatch', style: `background:${GRAPH_COLORS[i]}` }),
        input));
      this.compileRow(i);
    }

    this.canvas = el('canvas', { class: 'graph__canvas' });
    this.readout = el('span', { class: 'graph__readout', text: '' });

    const ctl = el('div', { class: 'graph__ctl' },
      el('button', { class: 'btn btn--sm', type: 'button', onclick: () => this.zoom(1 / 1.6) }, '+'),
      el('button', { class: 'btn btn--sm', type: 'button', onclick: () => this.zoom(1.6) }, '−'),
      el('button', { class: 'btn btn--sm', type: 'button', onclick: () => this.resetView() }, 'Reset'),
      el('button', { class: 'btn btn--sm', type: 'button', onclick: () => this.squareView() }, 'Square'),
      this.readout);

    this.panel.append(rows, this.canvas, ctl);
    this.attachGraphEvents();
    requestAnimationFrame(() => this.drawGraph());
  }

  compileRow(i) {
    const raw = (this.exprs[i] || '').trim();
    if (!raw) { this.compiled[i] = null; this.rowInputs?.[i]?.classList.remove('is-bad'); return; }

    // Accept "y = ...", "f(x) = ...", or a bare expression in x.
    const body = raw.replace(/^\s*(?:y\s*\d*|f\s*\(\s*x\s*\)|g\s*\(\s*x\s*\))\s*=\s*/i, '');

    try {
      const fn = compile(body, { vars: ['x'] });
      const extra = fn.variables.filter((v) => v !== 'x');
      if (extra.length) throw new ExprError(`Unknown variable "${extra[0]}"`);
      this.compiled[i] = fn;
      this.rowInputs?.[i]?.classList.remove('is-bad');
    } catch {
      this.compiled[i] = null;
      this.rowInputs?.[i]?.classList.add('is-bad');
    }
  }

  attachGraphEvents() {
    const canvas = this.canvas;
    let dragging = false;
    let last = null;

    canvas.addEventListener('pointerdown', (event) => {
      dragging = true;
      last = { x: event.offsetX, y: event.offsetY };
      canvas.setPointerCapture(event.pointerId);
    });

    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;

      if (dragging && last) {
        const { xMin, xMax, yMin, yMax } = this.view;
        const dx = ((px - last.x) / rect.width) * (xMax - xMin);
        const dy = ((py - last.y) / rect.height) * (yMax - yMin);
        this.view = { xMin: xMin - dx, xMax: xMax - dx, yMin: yMin + dy, yMax: yMax + dy };
        last = { x: px, y: py };
        this.drawGraph();
        return;
      }

      this.trace = { px, py };
      this.updateReadout(px, py, rect);
    });

    const endDrag = (event) => {
      dragging = false;
      last = null;
      canvas.releasePointerCapture?.(event.pointerId);
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', () => {
      this.trace = null;
      if (this.readout) this.readout.textContent = '';
    });

    canvas.addEventListener('wheel', (event) => {
      event.preventDefault();
      this.zoom(event.deltaY > 0 ? 1.14 : 1 / 1.14, event.offsetX, event.offsetY);
    }, { passive: false });
  }

  updateReadout(px, py, rect) {
    const { xMin, xMax, yMin, yMax } = this.view;
    const x = xMin + (px / rect.width) * (xMax - xMin);

    // Prefer reporting the curve value under the cursor over the raw y position.
    for (let i = 0; i < this.compiled.length; i += 1) {
      const fn = this.compiled[i];
      if (!fn) continue;
      try {
        const y = fn.eval({ x }, 'rad');
        if (Number.isFinite(y)) {
          const yPix = rect.height - ((y - yMin) / (yMax - yMin)) * rect.height;
          if (Math.abs(yPix - py) < 14) {
            this.readout.textContent = `(${fmtCoord(x)}, ${fmtCoord(y)})`;
            return;
          }
        }
      } catch { /* function undefined here */ }
    }

    const y = yMin + ((rect.height - py) / rect.height) * (yMax - yMin);
    this.readout.textContent = `x = ${fmtCoord(x)}, y = ${fmtCoord(y)}`;
  }

  zoom(factor, px, py) {
    const { xMin, xMax, yMin, yMax } = this.view;
    const rect = this.canvas.getBoundingClientRect();

    // Zoom about the cursor when there is one, otherwise about the centre.
    const cx = px === undefined ? (xMin + xMax) / 2 : xMin + (px / rect.width) * (xMax - xMin);
    const cy = py === undefined ? (yMin + yMax) / 2 : yMin + ((rect.height - py) / rect.height) * (yMax - yMin);

    this.view = {
      xMin: cx + (xMin - cx) * factor,
      xMax: cx + (xMax - cx) * factor,
      yMin: cy + (yMin - cy) * factor,
      yMax: cy + (yMax - cy) * factor,
    };
    this.drawGraph();
  }

  resetView() {
    this.view = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
    this.drawGraph();
  }

  /** Matches the y scale to the x scale so circles look like circles. */
  squareView() {
    const rect = this.canvas.getBoundingClientRect();
    const { xMin, xMax, yMin, yMax } = this.view;
    const unitsPerPixel = (xMax - xMin) / rect.width;
    const halfHeight = (unitsPerPixel * rect.height) / 2;
    const cy = (yMin + yMax) / 2;
    this.view = { xMin, xMax, yMin: cy - halfHeight, yMax: cy + halfHeight };
    this.drawGraph();
  }

  drawGraph() {
    const canvas = this.canvas;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const cssWidth = canvas.clientWidth || 340;
    const cssHeight = canvas.clientHeight || 268;
    if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    const styles = getComputedStyle(document.body);
    const inkFaint = styles.getPropertyValue('--line').trim() || '#ddd';
    const inkAxis = styles.getPropertyValue('--ink-3').trim() || '#888';
    const inkText = styles.getPropertyValue('--ink-2').trim() || '#555';

    const { xMin, xMax, yMin, yMax } = this.view;
    const toPx = (x) => ((x - xMin) / (xMax - xMin)) * cssWidth;
    const toPy = (y) => cssHeight - ((y - yMin) / (yMax - yMin)) * cssHeight;

    const xStep = niceStep((xMax - xMin) / 10);
    const yStep = niceStep((yMax - yMin) / 8);

    // Grid
    ctx.strokeStyle = inkFaint;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
      const px = Math.round(toPx(x)) + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, cssHeight);
    }
    for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
      const py = Math.round(toPy(y)) + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(cssWidth, py);
    }
    ctx.stroke();

    // Axes
    ctx.strokeStyle = inkAxis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (yMin <= 0 && yMax >= 0) {
      const py = Math.round(toPy(0)) + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(cssWidth, py);
    }
    if (xMin <= 0 && xMax >= 0) {
      const px = Math.round(toPx(0)) + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, cssHeight);
    }
    ctx.stroke();

    // Tick labels along whichever edge the axis is nearest.
    ctx.fillStyle = inkText;
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const axisY = Math.min(Math.max(toPy(0), 0), cssHeight - 12);
    for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
      if (Math.abs(x) < xStep / 1000) continue;
      const px = toPx(x);
      // A label centred on the edge renders half-cut ("10" reading as "1").
      const halfWidth = ctx.measureText(fmtTick(x)).width / 2;
      if (px - halfWidth < 1 || px + halfWidth > cssWidth - 1) continue;
      ctx.fillText(fmtTick(x), px, axisY + 3);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const axisX = Math.min(Math.max(toPx(0), 22), cssWidth - 2);
    for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
      if (Math.abs(y) < yStep / 1000) continue;
      const py = toPy(y);
      if (py < 7 || py > cssHeight - 7) continue;
      ctx.fillText(fmtTick(y), axisX - 4, py);
    }

    // Curves — sample once per pixel, breaking the path across poles and gaps.
    const yRange = yMax - yMin;
    for (let i = 0; i < this.compiled.length; i += 1) {
      const fn = this.compiled[i];
      if (!fn) continue;

      ctx.strokeStyle = GRAPH_COLORS[i];
      ctx.lineWidth = 2;
      ctx.beginPath();

      let penDown = false;
      let prevY = null;

      for (let px = 0; px <= cssWidth; px += 1) {
        const x = xMin + (px / cssWidth) * (xMax - xMin);
        let y;
        try {
          y = fn.eval({ x }, 'rad');
        } catch {
          y = NaN;
        }

        if (!Number.isFinite(y)) { penDown = false; prevY = null; continue; }

        // A jump of more than a full viewport between neighbouring pixels is an
        // asymptote, not a line worth drawing.
        if (prevY !== null && Math.abs(y - prevY) > yRange * 2) { penDown = false; }

        const py = toPy(y);
        const clamped = Math.max(-1e5, Math.min(1e5, py));

        if (!penDown) { ctx.moveTo(px, clamped); penDown = true; }
        else ctx.lineTo(px, clamped);

        prevY = y;
      }
      ctx.stroke();
    }
  }

  iconClose() {
    const ns = 'http://www.w3.org/2000/svg';
    const svgEl = document.createElementNS(ns, 'svg');
    svgEl.setAttribute('viewBox', '0 0 24 24');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7l1.4-1.4 6.3 6.3 6.3-6.3z');
    svgEl.appendChild(path);
    return svgEl;
  }
}

/* ------------------------------------------------------------- formatting */

function niceStep(raw) {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const exp = Math.floor(Math.log10(raw));
  const base = Math.pow(10, exp);
  const norm = raw / base;
  if (norm <= 1) return base;
  if (norm <= 2) return 2 * base;
  if (norm <= 5) return 5 * base;
  return 10 * base;
}

function fmtTick(value) {
  const abs = Math.abs(value);
  if (abs >= 1e5 || (abs > 0 && abs < 1e-3)) return value.toExponential(0);
  return String(Number(value.toPrecision(6)));
}

function fmtCoord(value) {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs >= 1e5) return value.toExponential(2);
  return String(Number(value.toFixed(abs < 1 ? 4 : 3)));
}

/** Singleton wired to the `#calcHost` element in index.html. */
let instance = null;

export function getCalculator() {
  if (!instance) instance = new Calculator(document.getElementById('calcHost'));
  return instance;
}
