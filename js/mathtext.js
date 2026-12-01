/**
 * A small LaTeX-subset renderer.
 *
 * Question text mixes prose with inline math delimited by `$...$`. Shipping
 * KaTeX or MathJax would mean either a CDN request (forbidden — the app must
 * work with networking off) or vendoring a very large dependency, so instead
 * this parses the slice of LaTeX that SAT-style items actually use and emits
 * MathML. Browsers have shipped MathML Core for years; where it is missing we
 * fall back to a CSS-based HTML rendering of the same syntax tree.
 *
 * Supported: \frac \dfrac \tfrac \sqrt (with optional index) ^ _ \text \mathrm
 * \left \right, Greek letters, relations and operators, \overline, \abs bars,
 * function names (\sin \cos \tan \log \ln), \degree, \pi, \infty, \angle,
 * \triangle, \pm, \times, \div, \cdot, \le \ge \ne \approx, \to.
 */

const MATHML_NS = 'http://www.w3.org/1998/Math/MathML';

const SYMBOLS = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε',
  zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ',
  lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ',
  tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π',
  Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
};

const OPERATORS = {
  times: '×', div: '÷', cdot: '·', pm: '±', mp: '∓',
  le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠',
  approx: '≈', equiv: '≡', sim: '∼', propto: '∝',
  to: '→', rightarrow: '→', Rightarrow: '⇒', leftarrow: '←', leftrightarrow: '↔',
  infty: '∞', degree: '°', circ: '∘', angle: '∠', triangle: '△',
  parallel: '∥', perp: '⊥', cong: '≅', in: '∈', notin: '∉',
  cup: '∪', cap: '∩', emptyset: '∅', therefore: '∴',
  ldots: '…', cdots: '⋯', prime: '′', sum: '∑', int: '∫', partial: '∂',
  ell: 'ℓ', Re: 'ℜ', Im: 'ℑ', star: '⋆', ast: '∗', bullet: '∙',
};

const FUNCTIONS = new Set([
  'sin', 'cos', 'tan', 'csc', 'sec', 'cot',
  'arcsin', 'arccos', 'arctan',
  'log', 'ln', 'exp', 'min', 'max', 'lim', 'gcd', 'det', 'mod',
]);

/* ------------------------------------------------------------- tokenizer */

function tokenize(src) {
  const tokens = [];
  let i = 0;

  while (i < src.length) {
    const ch = src[i];

    if (ch === '\\') {
      // \\ is a line break; \{ \} \$ \% \& \_ are escaped literals.
      const next = src[i + 1];
      if (next === '\\') { tokens.push({ t: 'break' }); i += 2; continue; }
      if (next !== undefined && !/[A-Za-z]/.test(next)) {
        tokens.push({ t: 'char', v: next });
        i += 2;
        continue;
      }
      let j = i + 1;
      while (j < src.length && /[A-Za-z]/.test(src[j])) j += 1;
      tokens.push({ t: 'cmd', v: src.slice(i + 1, j) });
      i = j;
      continue;
    }

    if (ch === '{') { tokens.push({ t: '{' }); i += 1; continue; }
    if (ch === '}') { tokens.push({ t: '}' }); i += 1; continue; }
    if (ch === '^') { tokens.push({ t: '^' }); i += 1; continue; }
    if (ch === '_') { tokens.push({ t: '_' }); i += 1; continue; }
    if (ch === '[') { tokens.push({ t: '[' }); i += 1; continue; }
    if (ch === ']') { tokens.push({ t: ']' }); i += 1; continue; }

    if (/\s/.test(ch)) {
      // Collapse runs of whitespace; LaTeX ignores them but they can separate atoms.
      let j = i;
      while (j < src.length && /\s/.test(src[j])) j += 1;
      tokens.push({ t: 'space' });
      i = j;
      continue;
    }

    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < src.length && /[0-9]/.test(src[j])) j += 1;
      // Attach a decimal point when digits follow it.
      if (src[j] === '.' && /[0-9]/.test(src[j + 1] || '')) {
        j += 1;
        while (j < src.length && /[0-9]/.test(src[j])) j += 1;
      }
      tokens.push({ t: 'num', v: src.slice(i, j) });
      i = j;
      continue;
    }

    if (/[A-Za-z]/.test(ch)) {
      tokens.push({ t: 'ident', v: ch });
      i += 1;
      continue;
    }

    tokens.push({ t: 'char', v: ch });
    i += 1;
  }

  return tokens;
}

/* ---------------------------------------------------------------- parser */

const RELATIONS = new Set(['=', '<', '>', '≤', '≥', '≠', '≈', '≡', '∼', '→', '↔', '⇒']);
const BINARIES = new Set(['+', '-', '−', '×', '÷', '·', '±', '∓', '*', '/']);
const OPENERS = { '(': '(', '[': '[', '\\{': '{', 'lbrace': '{', 'langle': '⟨', 'lvert': '|', 'lVert': '‖' };
const CLOSERS = { ')': ')', ']': ']', '\\}': '}', 'rbrace': '}', 'rangle': '⟩', 'rvert': '|', 'rVert': '‖' };
const STRUCTURAL = new Set([
  'frac', 'dfrac', 'tfrac', 'sqrt', 'text', 'mathrm', 'mbox', 'operatorname',
  'overline', 'bar', 'left', 'right', 'abs', 'quad', 'qquad',
]);

/** Whether `\name` is a command this renderer draws; anything else shows up literally. */
export function isKnownCommand(name) {
  return STRUCTURAL.has(name) || FUNCTIONS.has(name) || name in SYMBOLS || name in OPERATORS
    || name in OPENERS || name in CLOSERS;
}

function parse(tokens) {
  let pos = 0;

  function peek() { return tokens[pos]; }
  function next() { return tokens[pos++]; }

  function parseGroup() {
    // Consumes one "argument": a braced group, or a single atom.
    skipSpace();
    const tok = peek();
    if (!tok) return { t: 'row', items: [] };
    if (tok.t === '{') {
      next();
      const items = parseUntilClose();
      return { t: 'row', items };
    }
    const atom = parseAtom();
    return atom || { t: 'row', items: [] };
  }

  function skipSpace() {
    while (peek() && peek().t === 'space') next();
  }

  function parseUntilClose() {
    const items = [];
    while (pos < tokens.length && peek().t !== '}') {
      const node = parseScripted();
      if (node) items.push(node);
    }
    if (peek() && peek().t === '}') next();
    return items;
  }

  function parseAtom() {
    const tok = next();
    if (!tok) return null;

    switch (tok.t) {
      case 'space':
        return { t: 'space' };
      case 'break':
        return { t: 'break' };
      case 'num':
        return { t: 'num', v: tok.v };
      case 'ident':
        return { t: 'ident', v: tok.v };
      case '{': {
        const items = parseUntilClose();
        return { t: 'row', items };
      }
      case '}':
        return null;
      case '[':
        return { t: 'op', v: '[', fence: true };
      case ']':
        return { t: 'op', v: ']', fence: true };
      case 'char': {
        const v = tok.v;
        if (v === '(' || v === ')' || v === '|') return { t: 'op', v, fence: true };
        if (RELATIONS.has(v)) return { t: 'op', v, rel: true };
        if (BINARIES.has(v)) return { t: 'op', v: v === '-' ? '−' : v, bin: true };
        if (v === ',') return { t: 'op', v: ',', sep: true };
        return { t: 'op', v };
      }
      case 'cmd':
        return parseCommand(tok.v);
      case '^':
      case '_':
        // A script with nothing to attach to; treat the base as empty.
        pos -= 1;
        return { t: 'row', items: [] };
      default:
        return null;
    }
  }

  function parseCommand(name) {
    if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
      const num = parseGroup();
      const den = parseGroup();
      return { t: 'frac', num, den, display: name === 'dfrac' };
    }

    if (name === 'sqrt') {
      skipSpace();
      let index = null;
      if (peek() && peek().t === '[') {
        next();
        const items = [];
        while (pos < tokens.length && peek().t !== ']') {
          const node = parseScripted();
          if (node) items.push(node);
        }
        if (peek() && peek().t === ']') next();
        index = { t: 'row', items };
      }
      const radicand = parseGroup();
      return { t: 'sqrt', radicand, index };
    }

    if (name === 'text' || name === 'mathrm' || name === 'mbox' || name === 'operatorname') {
      const raw = readRawGroup();
      return { t: 'text', v: raw };
    }

    if (name === 'overline' || name === 'bar') {
      return { t: 'over', base: parseGroup(), kind: 'bar' };
    }

    if (name === 'left' || name === 'right') {
      // Render the delimiter that follows; sizing is left to the renderer.
      skipSpace();
      const d = next();
      let ch = '';
      if (!d) ch = '';
      else if (d.t === 'char') ch = d.v;
      else if (d.t === '[') ch = '[';
      else if (d.t === ']') ch = ']';
      else if (d.t === 'cmd') ch = OPENERS[d.v] || CLOSERS[d.v] || (d.v === 'lbrace' ? '{' : '');
      else if (d.t === '{') ch = '{';
      else if (d.t === '}') ch = '}';
      if (ch === '.') return { t: 'row', items: [] };
      return { t: 'op', v: ch, fence: true, stretchy: true };
    }

    if (name === 'abs') {
      const body = parseGroup();
      return { t: 'fenced', open: '|', close: '|', body };
    }

    if (FUNCTIONS.has(name)) {
      return { t: 'func', v: name };
    }

    if (SYMBOLS[name]) {
      return { t: 'ident', v: SYMBOLS[name], symbol: true };
    }

    if (OPERATORS[name]) {
      const v = OPERATORS[name];
      return { t: 'op', v, rel: RELATIONS.has(v), bin: BINARIES.has(v) };
    }

    if (name === 'quad') return { t: 'space', wide: true };
    if (name === 'qquad') return { t: 'space', wide: true };
    if (name === ' ' || name === ',' || name === ';' || name === '!') return { t: 'space' };

    // Unknown command: show it literally rather than silently dropping content.
    return { t: 'text', v: '\\' + name };
  }

  function readRawGroup() {
    skipSpace();
    if (!peek() || peek().t !== '{') {
      const tok = next();
      if (!tok) return '';
      return tok.v || '';
    }
    next();
    let depth = 1;
    let out = '';
    while (pos < tokens.length) {
      const tok = next();
      if (tok.t === '{') { depth += 1; out += '{'; continue; }
      if (tok.t === '}') { depth -= 1; if (depth === 0) break; out += '}'; continue; }
      if (tok.t === 'space') { out += ' '; continue; }
      if (tok.t === 'cmd') { out += '\\' + tok.v; continue; }
      if (tok.t === '^') { out += '^'; continue; }
      if (tok.t === '_') { out += '_'; continue; }
      if (tok.t === '[') { out += '['; continue; }
      if (tok.t === ']') { out += ']'; continue; }
      out += tok.v || '';
    }
    return out;
  }

  function parseScripted() {
    const base = parseAtom();
    if (!base) return null;

    let sub = null;
    let sup = null;

    for (;;) {
      const tok = peek();
      if (!tok) break;
      if (tok.t === '^') { next(); sup = parseGroup(); continue; }
      if (tok.t === '_') { next(); sub = parseGroup(); continue; }
      break;
    }

    if (sub && sup) return { t: 'subsup', base, sub, sup };
    if (sup) return { t: 'sup', base, sup };
    if (sub) return { t: 'sub', base, sub };
    return base;
  }

  const items = [];
  while (pos < tokens.length) {
    const node = parseScripted();
    if (node) items.push(node);
    else if (pos < tokens.length) pos += 1;
  }
  return { t: 'row', items };
}

/* ------------------------------------------------------- MathML renderer */

function mel(tag, text, attrs) {
  const el = document.createElementNS(MATHML_NS, tag);
  if (text !== undefined && text !== null) el.textContent = text;
  if (attrs) for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function toMathML(node) {
  switch (node.t) {
    case 'row': {
      const row = mel('mrow');
      for (const child of node.items) row.appendChild(toMathML(child));
      return row;
    }
    case 'num':
      return mel('mn', node.v);
    case 'ident':
      return mel('mi', node.v);
    case 'text':
      return mel('mtext', node.v);
    case 'func':
      return mel('mi', node.v, { mathvariant: 'normal' });
    case 'op': {
      const attrs = {};
      if (node.fence) attrs.fence = 'true';
      if (node.stretchy) attrs.stretchy = 'true';
      if (node.sep) attrs.separator = 'true';
      return mel('mo', node.v, attrs);
    }
    case 'space':
      return mel('mspace', null, { width: node.wide ? '1em' : '0.25em' });
    case 'break':
      return mel('mspace', null, { width: '0' });
    case 'frac': {
      const f = mel('mfrac');
      f.appendChild(toMathML(node.num));
      f.appendChild(toMathML(node.den));
      return f;
    }
    case 'sqrt': {
      if (node.index) {
        const r = mel('mroot');
        r.appendChild(toMathML(node.radicand));
        r.appendChild(toMathML(node.index));
        return r;
      }
      const s = mel('msqrt');
      s.appendChild(toMathML(node.radicand));
      return s;
    }
    case 'sup': {
      const e = mel('msup');
      e.appendChild(toMathML(node.base));
      e.appendChild(toMathML(node.sup));
      return e;
    }
    case 'sub': {
      const e = mel('msub');
      e.appendChild(toMathML(node.base));
      e.appendChild(toMathML(node.sub));
      return e;
    }
    case 'subsup': {
      const e = mel('msubsup');
      e.appendChild(toMathML(node.base));
      e.appendChild(toMathML(node.sub));
      e.appendChild(toMathML(node.sup));
      return e;
    }
    case 'over': {
      const e = mel('mover');
      e.appendChild(toMathML(node.base));
      e.appendChild(mel('mo', '‾', { stretchy: 'true' }));
      return e;
    }
    case 'fenced': {
      const row = mel('mrow');
      row.appendChild(mel('mo', node.open, { fence: 'true', stretchy: 'true' }));
      row.appendChild(toMathML(node.body));
      row.appendChild(mel('mo', node.close, { fence: 'true', stretchy: 'true' }));
      return row;
    }
    default:
      return mel('mrow');
  }
}

/* --------------------------------------------------------- HTML fallback */

function hel(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined && text !== null) el.textContent = text;
  return el;
}

function toHTML(node) {
  switch (node.t) {
    case 'row': {
      const row = hel('span', 'mf-row');
      for (const child of node.items) row.appendChild(toHTML(child));
      return row;
    }
    case 'num': return hel('span', 'mf-n', node.v);
    case 'ident': return hel('i', 'mf-i', node.v);
    case 'text': return hel('span', 'mf-t', node.v);
    case 'func': return hel('span', 'mf-t', node.v);
    case 'op': return hel('span', 'mf-o', node.v);
    case 'space': return hel('span', node.wide ? 'mf-sp-w' : 'mf-sp', ' ');
    case 'break': return hel('br');
    case 'frac': {
      const f = hel('span', 'mf-frac');
      const n = hel('span', 'mf-num');
      n.appendChild(toHTML(node.num));
      const d = hel('span', 'mf-den');
      d.appendChild(toHTML(node.den));
      f.append(n, d);
      return f;
    }
    case 'sqrt': {
      const s = hel('span', 'mf-sqrt');
      if (node.index) {
        const idx = hel('sup', 'mf-root-idx');
        idx.appendChild(toHTML(node.index));
        s.appendChild(idx);
      }
      s.appendChild(hel('span', 'mf-radical', '√'));
      const body = hel('span', 'mf-radicand');
      body.appendChild(toHTML(node.radicand));
      s.appendChild(body);
      return s;
    }
    case 'sup': {
      const w = hel('span', 'mf-row');
      w.appendChild(toHTML(node.base));
      const s = hel('sup');
      s.appendChild(toHTML(node.sup));
      w.appendChild(s);
      return w;
    }
    case 'sub': {
      const w = hel('span', 'mf-row');
      w.appendChild(toHTML(node.base));
      const s = hel('sub');
      s.appendChild(toHTML(node.sub));
      w.appendChild(s);
      return w;
    }
    case 'subsup': {
      const w = hel('span', 'mf-row');
      w.appendChild(toHTML(node.base));
      const s = hel('sub');
      s.appendChild(toHTML(node.sub));
      const p = hel('sup');
      p.appendChild(toHTML(node.sup));
      w.append(s, p);
      return w;
    }
    case 'over': {
      const w = hel('span', 'mf-over');
      w.appendChild(toHTML(node.base));
      return w;
    }
    case 'fenced': {
      const w = hel('span', 'mf-row');
      w.appendChild(hel('span', 'mf-o', node.open));
      w.appendChild(toHTML(node.body));
      w.appendChild(hel('span', 'mf-o', node.close));
      return w;
    }
    default:
      return hel('span');
  }
}

/* ---------------------------------------------------------------- public */

let mathmlSupported = null;

function supportsMathML() {
  if (mathmlSupported !== null) return mathmlSupported;
  try {
    // MathML Core gives <mspace> a real, measurable width. HTML-only engines
    // collapse the unknown element to zero.
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;left:-9999px;font-size:20px';
    const math = document.createElementNS(MATHML_NS, 'math');
    const space = document.createElementNS(MATHML_NS, 'mspace');
    space.setAttribute('width', '20px');
    math.appendChild(space);
    probe.appendChild(math);
    document.body.appendChild(probe);
    const w = space.getBoundingClientRect().width;
    document.body.removeChild(probe);
    mathmlSupported = w > 10;
  } catch {
    mathmlSupported = false;
  }
  return mathmlSupported;
}

const OPEN_FENCES = new Set(['(', '[', '{', '⟨']);
const CLOSE_FENCES = new Set([')', ']', '}', '⟩']);
/**
 * An inline formula this many characters long or shorter always stays on one
 * line: at about 19px a character, it fits the 288px of text on a 320px phone.
 */
const UNBROKEN_CHARS = 12;

/**
 * Where a long inline formula may wrap onto the next line, as TeX and KaTeX
 * allow: after a relation (=, <, ≤ ...) or a binary operator (+, −, × ...)
 * outside any brackets, but not after a minus that makes a number negative;
 * and after each comma of a bracketed list of four or more items. Brackets
 * are flat tokens in this parser, so depth is tracked here. Returns the
 * indexes of the top-level items a break may follow.
 */
function breakPoints(items) {
  const points = [];
  const open = []; // one { v, commas } per bracket still open
  // In (x - 1)^2 the exponent belongs to the closing bracket, so look through scripts.
  const opOf = (node) => (node.t === 'op' ? node : node.base?.t === 'op' ? node.base : null);
  // Spaces typed in the source are items too: look past them, and keep them before the break.
  const solid = (node) => node.t !== 'space';
  const after = (k) => { while (items[k + 1]?.t === 'space') k += 1; return k; };
  items.forEach((item, i) => {
    const node = opOf(item);
    if (!node) return;
    if (node.fence) {
      const closes = CLOSE_FENCES.has(node.v) || (node.v === '|' && open.at(-1)?.v === '|');
      if (!closes && (OPEN_FENCES.has(node.v) || node.v === '|')) {
        open.push({ v: node.v, commas: [] });
        return;
      }
      if (closes) {
        const group = open.pop();
        if (group && !open.length && group.commas.length >= 3) points.push(...group.commas.map(after));
        return;
      }
    }
    if (node.sep && open.length) { open.at(-1).commas.push(i); return; }
    if (open.length || !items.slice(i + 1).some(solid)) return;
    if (node.rel) { points.push(after(i)); return; }
    const before = items.slice(0, i).reverse().find(solid);
    const prev = before && opOf(before);
    const unary = !before || (prev && (prev.rel || prev.bin || prev.sep || OPEN_FENCES.has(prev.v)));
    if (node.bin && !unary) points.push(after(i));
  });
  return points.sort((a, b) => a - b);
}

/** Renders one LaTeX fragment (no `$` delimiters) to a DOM node. */
export function renderMath(latex, { display = false } = {}) {
  const ast = parse(tokenize(latex));
  const mathml = supportsMathML();
  const build = (node) => {
    if (mathml) {
      const math = document.createElementNS(MATHML_NS, 'math');
      if (display) math.setAttribute('display', 'block');
      math.appendChild(toMathML(node));
      return math;
    }
    const span = document.createElement('span');
    span.className = display ? 'mathfallback mathfallback--block' : 'mathfallback';
    span.appendChild(toHTML(node));
    return span;
  };

  // data-tex lets the tutor read the maths back as the LaTeX it came from.
  const whole = build(ast);
  const points = display ? [] : breakPoints(ast.items);
  if (!points.length || whole.textContent.replace(/\s/g, '').length <= UNBROKEN_CHARS) {
    whole.setAttribute('data-tex', latex);
    return whole;
  }

  // A long inline formula cannot wrap inside one <math>, so it becomes one
  // <math> per piece, with a line-break chance between pieces.
  const wrap = document.createElement('span');
  wrap.className = 'mathwrap';
  wrap.setAttribute('data-tex', latex);
  let from = 0;
  for (const end of [...points, ast.items.length - 1]) {
    const piece = build({ t: 'row', items: ast.items.slice(from, end + 1) });
    if (end !== ast.items.length - 1) {
      // Keep the trailing operator's spacing: as the last child it would otherwise count as postfix.
      if (mathml) [...piece.firstElementChild.children].reverse().find((c) => c.localName === 'mo')?.setAttribute('form', 'infix');
      wrap.append(piece, document.createElement('wbr'));
    } else {
      wrap.append(piece);
    }
    from = end + 1;
  }
  return wrap;
}

/**
 * Renders mixed prose + `$math$` into a fragment.
 *
 * `$$...$$` produces a centred display row. A literal dollar sign is written
 * `\$`. Newlines become real line breaks so multi-step explanations keep their
 * shape.
 */
export function renderRich(source) {
  const frag = document.createDocumentFragment();
  if (source === undefined || source === null) return frag;
  const text = String(source);

  let i = 0;
  let buffer = '';

  const flush = () => {
    if (!buffer) return;
    const parts = buffer.split('\n');
    parts.forEach((part, idx) => {
      if (idx > 0) frag.appendChild(document.createElement('br'));
      if (part) frag.appendChild(document.createTextNode(part));
    });
    buffer = '';
  };

  while (i < text.length) {
    const ch = text[i];

    if (ch === '\\' && text[i + 1] === '$') {
      buffer += '$';
      i += 2;
      continue;
    }

    if (ch === '$') {
      const display = text[i + 1] === '$';
      const delim = display ? '$$' : '$';
      const start = i + delim.length;
      let end = -1;
      let j = start;
      while (j < text.length) {
        if (text[j] === '\\') { j += 2; continue; }
        if (text.startsWith(delim, j)) { end = j; break; }
        j += 1;
      }
      if (end === -1) {
        // Unterminated delimiter — treat it as a literal character.
        buffer += ch;
        i += 1;
        continue;
      }
      flush();
      const latex = text.slice(start, end);
      if (display) {
        const row = document.createElement('span');
        row.className = 'mathrow';
        row.appendChild(renderMath(latex, { display: true }));
        frag.appendChild(row);
      } else {
        frag.appendChild(renderMath(latex));
      }
      i = end + delim.length;
      continue;
    }

    buffer += ch;
    i += 1;
  }

  flush();
  return frag;
}

/** Replaces the contents of `el` with rendered rich text. */
export function setRich(el, source) {
  el.textContent = '';
  el.appendChild(renderRich(source));
  return el;
}

/** Strips math delimiters for plain-text contexts (aria-labels, exports). */
export function toPlainText(source) {
  if (!source) return '';
  return String(source)
    .replace(/\$\$?/g, '')
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)')
    .replace(/\\text\{([^{}]*)\}/g, '$1')
    .replace(/\\left|\\right/g, '')
    .replace(/\\([A-Za-z]+)/g, (m, name) => SYMBOLS[name] || OPERATORS[name] || name)
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
