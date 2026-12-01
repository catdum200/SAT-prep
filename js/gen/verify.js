/**
 * Verification helpers for the generator tests (not loaded by the app).
 *
 * `evalTex` evaluates the same LaTeX subset the generators emit, so a test
 * can take the keyed choice's *text* and compare it with an answer recomputed
 * from the question's raw parameters by a different route than the generator.
 */

const WORD_CMDS = new Set(['frac', 'dfrac', 'tfrac', 'sqrt', 'pi', 'cdot', 'times', 'div', 'le', 'leq', 'ge', 'geq', 'ne', 'text', 'circ', 'degree', 'left', 'right']);

function tokenize(src) {
  const s = String(src).replace(/\$/g, '').replace(/\\(left|right)(?![A-Za-z])/g, '');
  const out = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i += 1; continue; }
    if (ch === '\\') {
      const mm = /^\\([A-Za-z]+)/.exec(s.slice(i));
      if (mm) { out.push({ t: 'cmd', v: mm[1] }); i += mm[0].length; continue; }
      out.push({ t: 'char', v: s[i + 1] }); i += 2; continue;
    }
    const num = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (num) { out.push({ t: 'num', v: Number(num[0]) }); i += num[0].length; continue; }
    if (/[A-Za-z]/.test(ch)) { out.push({ t: 'id', v: ch }); i += 1; continue; }
    out.push({ t: 'char', v: ch }); i += 1;
  }
  return out;
}

const REL = { le: '<=', leq: '<=', ge: '>=', geq: '>=', ne: '!=' };

/** Parses tokens into a function of vars. */
function compile(tokens) {
  let p = 0;
  const peek = () => tokens[p];
  const next = () => tokens[p++];
  const isChar = (v) => peek() && peek().t === 'char' && peek().v === v;

  function startsFactor(tok) {
    if (!tok) return false;
    if (tok.t === 'num' || tok.t === 'id') return true;
    if (tok.t === 'char') return tok.v === '(' || tok.v === '{';
    if (tok.t === 'cmd') return ['frac', 'dfrac', 'tfrac', 'sqrt', 'pi', 'left'].includes(tok.v);
    return false;
  }

  function expr() {
    let f = term();
    while (isChar('+') || isChar('-')) {
      const op = next().v;
      const g = term();
      const a = f;
      f = op === '+' ? (v) => a(v) + g(v) : (v) => a(v) - g(v);
    }
    return f;
  }

  function term() {
    let f = unary();
    for (;;) {
      const tok = peek();
      if (!tok) break;
      let op = null;
      if (tok.t === 'cmd' && (tok.v === 'cdot' || tok.v === 'times')) { next(); op = '*'; }
      else if (tok.t === 'cmd' && tok.v === 'div') { next(); op = '/'; }
      else if (tok.t === 'char' && tok.v === '*') { next(); op = '*'; }
      else if (tok.t === 'char' && tok.v === '/') { next(); op = '/'; }
      else if (startsFactor(tok)) op = '*';
      else break;
      const g = power();
      const a = f;
      f = op === '*' ? (v) => a(v) * g(v) : (v) => a(v) / g(v);
    }
    return f;
  }

  function unary() {
    if (isChar('-')) { next(); const f = unary(); return (v) => -f(v); }
    if (isChar('+')) { next(); return unary(); }
    return power();
  }

  function power() {
    const base = atom();
    if (isChar('^')) {
      next();
      let e;
      if (isChar('{')) { next(); e = expr(); if (!isChar('}')) throw new Error('missing }'); next(); }
      else e = atom();
      return (v) => base(v) ** e(v);
    }
    return base;
  }

  function group() {
    if (!isChar('{')) return atom();
    next();
    const f = expr();
    if (!isChar('}')) throw new Error('missing }');
    next();
    return f;
  }

  function atom() {
    const tok = next();
    if (!tok) throw new Error('unexpected end');
    if (tok.t === 'num') return () => tok.v;
    if (tok.t === 'id') return (v) => {
      if (!(tok.v in v)) throw new Error(`unbound ${tok.v}`);
      return v[tok.v];
    };
    if (tok.t === 'char' && (tok.v === '(' || tok.v === '{')) {
      const f = expr();
      const close = next();
      if (!close || close.v !== (tok.v === '(' ? ')' : '}')) throw new Error('bad group');
      return f;
    }
    if (tok.t === 'cmd') {
      if (tok.v === 'left' || tok.v === 'right') return atom();
      if (tok.v === 'pi') return () => Math.PI;
      if (tok.v === 'frac' || tok.v === 'dfrac' || tok.v === 'tfrac') {
        const a = group(); const b = group();
        return (v) => a(v) / b(v);
      }
      if (tok.v === 'sqrt') {
        const a = group();
        return (v) => Math.sqrt(a(v));
      }
    }
    throw new Error(`cannot evaluate token ${JSON.stringify(tok)}`);
  }

  const f = expr();
  if (p !== tokens.length) throw new Error(`trailing tokens at ${p}: ${JSON.stringify(tokens[p])}`);
  return f;
}

/** Numeric value of a tex expression (no relations). */
export function evalTex(src, vars = {}) {
  return compile(tokenize(src))(vars);
}

/** Splits "lhs OP rhs" at its relation; returns { op, lhs(vars), rhs(vars) }. */
export function parseRel(src) {
  const tokens = tokenize(src);
  const idx = tokens.findIndex((t) =>
    (t.t === 'cmd' && REL[t.v]) || (t.t === 'char' && ['=', '<', '>'].includes(t.v)));
  if (idx < 0) throw new Error('no relation in ' + src);
  const t = tokens[idx];
  let op = t.t === 'cmd' ? REL[t.v] : t.v;
  if (op === '=' ) op = '==';
  return { op, lhs: compile(tokens.slice(0, idx)), rhs: compile(tokens.slice(idx + 1)) };
}

/** Truth of a parsed relation at vars. */
export function relHolds(rel, vars, eps = 1e-9) {
  const a = rel.lhs(vars);
  const b = rel.rhs(vars);
  switch (rel.op) {
    case '<=': return a <= b + eps;
    case '>=': return a >= b - eps;
    case '<': return a < b - eps;
    case '>': return a > b + eps;
    case '!=': return Math.abs(a - b) > eps;
    default: return Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
  }
}

/** Parses a tex-wrapped numeric choice like "$-\frac{3}{4}$" or "$6\pi$". */
export function numOf(text) {
  return evalTex(String(text).replace(/\\%/g, ''));
}

export const approx = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

/** Right side of "y = ..." as a function of x. */
export function yOfX(text, x) {
  const rel = parseRel(text);
  return rel.rhs({ x });
}

export const ALLOWED_TEX = new Set([...WORD_CMDS, 'sin', 'cos', 'tan', 'theta', 'angle', 'triangle', 'overline', 'pm', 'text', 'mathrm']);
