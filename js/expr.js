/**
 * Expression parser and evaluator for the on-screen calculator.
 *
 * Recursive-descent over a small grammar, compiled to a closure. Deliberately
 * does not use `eval` or `new Function` — user input is parsed, not executed.
 *
 * Grammar (loosest to tightest):
 *   expr    := cmp
 *   cmp     := add (('=' | '<' | '>' | '<=' | '>=') add)?     // graphing only
 *   add     := mul (('+' | '-') mul)*
 *   mul     := unary (('*' | '/' | '%' | implicit) unary)*
 *   unary   := ('-' | '+') unary | postfix
 *   postfix := power ('!' | '%')*
 *   power   := atom ('^' unary)?                              // right-associative
 *   atom    := number | constant | variable | call | '(' expr ')' | '|' expr '|'
 */

const CONSTANTS = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
  infinity: Infinity,
};

/** Functions taking a single argument in the current angle mode. */
const TRIG = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot']);
const INVERSE_TRIG = new Set(['asin', 'acos', 'atan', 'arcsin', 'arccos', 'arctan']);

const FUNCTIONS = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  sec: (x) => 1 / Math.cos(x),
  csc: (x) => 1 / Math.sin(x),
  cot: (x) => 1 / Math.tan(x),
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  arcsin: Math.asin,
  arccos: Math.acos,
  arctan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  ln: Math.log,
  log: (x) => Math.log10(x),
  log10: (x) => Math.log10(x),
  log2: Math.log2,
  exp: Math.exp,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  sign: Math.sign,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
  trunc: Math.trunc,
};

const MULTI_ARG = {
  min: (...args) => Math.min(...args),
  max: (...args) => Math.max(...args),
  mod: (a, b) => ((a % b) + b) % b,
  gcd: (a, b) => {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y) [x, y] = [y, x % y];
    return x;
  },
  lcm: (a, b) => {
    const g = MULTI_ARG.gcd(a, b);
    return g ? Math.abs(Math.round(a) * Math.round(b)) / g : 0;
  },
  nCr: (n, r) => factorial(n) / (factorial(r) * factorial(n - r)),
  nPr: (n, r) => factorial(n) / factorial(n - r),
  root: (x, n) => (x < 0 && Math.round(n) % 2 === 1 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n)),
  atan2: Math.atan2,
};

function factorial(n) {
  if (n < 0 || !Number.isInteger(n)) return NaN;
  if (n > 170) return Infinity;
  let out = 1;
  for (let i = 2; i <= n; i += 1) out *= i;
  return out;
}

export class ExprError extends Error {}

/* ------------------------------------------------------------- tokenizer */

function tokenize(input) {
  const tokens = [];
  const src = input
    .replace(/−/g, '-')      // unicode minus
    .replace(/[×∙]/g, '*')
    .replace(/÷/g, '/')
    .replace(/√/g, 'sqrt')
    .replace(/π/g, 'pi');

  let i = 0;
  while (i < src.length) {
    const ch = src[i];

    if (/\s/.test(ch)) { i += 1; continue; }

    if (/[0-9.]/.test(ch)) {
      let j = i;
      let seenDot = false;
      while (j < src.length && (/[0-9]/.test(src[j]) || (src[j] === '.' && !seenDot))) {
        if (src[j] === '.') seenDot = true;
        j += 1;
      }
      // Scientific notation: 1.2e-3
      if ((src[j] === 'e' || src[j] === 'E') && /[0-9+-]/.test(src[j + 1] || '')) {
        let k = j + 1;
        if (src[k] === '+' || src[k] === '-') k += 1;
        if (/[0-9]/.test(src[k] || '')) {
          while (k < src.length && /[0-9]/.test(src[k])) k += 1;
          j = k;
        }
      }
      const raw = src.slice(i, j);
      const value = Number(raw);
      if (!Number.isFinite(value)) throw new ExprError(`Bad number "${raw}"`);
      tokens.push({ type: 'num', value });
      i = j;
      continue;
    }

    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j += 1;
      tokens.push({ type: 'name', value: src.slice(i, j) });
      i = j;
      continue;
    }

    if ('+-*/^%!(),|<>='.includes(ch)) {
      if ((ch === '<' || ch === '>') && src[i + 1] === '=') {
        tokens.push({ type: 'op', value: ch + '=' });
        i += 2;
        continue;
      }
      if (ch === '*' && src[i + 1] === '*') {
        tokens.push({ type: 'op', value: '^' });
        i += 2;
        continue;
      }
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    if (ch === '[') { tokens.push({ type: 'op', value: '(' }); i += 1; continue; }
    if (ch === ']') { tokens.push({ type: 'op', value: ')' }); i += 1; continue; }

    throw new ExprError(`Unexpected character "${ch}"`);
  }

  return tokens;
}

/* ---------------------------------------------------------------- parser */

/**
 * Splits a run of letters into known names where possible, so `2xy` reads as
 * `2 * x * y` and `sinx` reads as `sin(x)`, while `theta` stays one variable.
 */
function splitName(name, knownVars) {
  if (CONSTANTS[name] !== undefined) return [name];
  if (FUNCTIONS[name] || MULTI_ARG[name]) return [name];
  if (knownVars.has(name)) return [name];

  const parts = [];
  let rest = name;
  while (rest.length) {
    // A digit run inside a name is a literal factor: `sqrt16`, `2x` after a
    // function name, `x1`. The tokenizer swallows digits into the name token,
    // so they have to be split back out here.
    const digits = /^[0-9]+(?:\.[0-9]+)?/.exec(rest);
    if (digits) {
      parts.push({ num: Number(digits[0]) });
      rest = rest.slice(digits[0].length);
      continue;
    }

    let matched = null;
    // Prefer the longest known prefix.
    for (let len = Math.min(rest.length, 8); len >= 1; len -= 1) {
      const head = rest.slice(0, len);
      if (FUNCTIONS[head] || MULTI_ARG[head] || CONSTANTS[head] || knownVars.has(head)) {
        matched = head;
        break;
      }
    }
    if (!matched) {
      // Unknown letter: treat each remaining character as its own variable.
      matched = rest[0];
    }
    parts.push(matched);
    rest = rest.slice(matched.length);
  }
  return parts;
}

function parse(tokens, knownVars) {
  let pos = 0;

  const peek = () => tokens[pos];
  const atOp = (...values) => {
    const tok = peek();
    return tok && tok.type === 'op' && values.includes(tok.value);
  };
  const eat = (value) => {
    if (!atOp(value)) throw new ExprError(`Expected "${value}"`);
    pos += 1;
  };

  function parseExpr() {
    return parseCmp();
  }

  function parseCmp() {
    let left = parseAdd();
    if (atOp('=', '<', '>', '<=', '>=')) {
      const op = tokens[pos].value;
      pos += 1;
      const right = parseAdd();
      return { type: 'cmp', op, left, right };
    }
    return left;
  }

  function parseAdd() {
    let node = parseMul();
    while (atOp('+', '-')) {
      const op = tokens[pos].value;
      pos += 1;
      node = { type: 'bin', op, left: node, right: parseMul() };
    }
    return node;
  }

  function startsAtom() {
    const tok = peek();
    if (!tok) return false;
    if (tok.type === 'num' || tok.type === 'name') return true;
    return tok.type === 'op' && (tok.value === '(' || tok.value === '|');
  }

  function parseMul() {
    let node = parseUnary();
    for (;;) {
      if (atOp('*', '/')) {
        const op = tokens[pos].value;
        pos += 1;
        node = { type: 'bin', op, left: node, right: parseUnary() };
        continue;
      }
      // Implicit multiplication: 2x, 3(x+1), (a)(b), 2sin(x).
      // A bare `|` is ambiguous (open or close), so it never starts an implicit product.
      if (startsAtom() && !atOp('|')) {
        node = { type: 'bin', op: '*', left: node, right: parseUnary(), implicit: true };
        continue;
      }
      break;
    }
    return node;
  }

  function parseUnary() {
    if (atOp('-')) { pos += 1; return { type: 'neg', operand: parseUnary() }; }
    if (atOp('+')) { pos += 1; return parseUnary(); }
    return parsePostfix();
  }

  function parsePostfix() {
    let node = parsePower();
    for (;;) {
      if (atOp('!')) { pos += 1; node = { type: 'fact', operand: node }; continue; }
      if (atOp('%')) { pos += 1; node = { type: 'pct', operand: node }; continue; }
      break;
    }
    return node;
  }

  function parsePower() {
    const base = parseAtom();
    if (atOp('^')) {
      pos += 1;
      // Right-associative, and the exponent may carry its own unary minus.
      return { type: 'bin', op: '^', left: base, right: parseUnary() };
    }
    return base;
  }

  function parseArgs() {
    eat('(');
    const args = [];
    if (!atOp(')')) {
      args.push(parseExpr());
      while (atOp(',')) { pos += 1; args.push(parseExpr()); }
    }
    eat(')');
    return args;
  }

  function parseAtom() {
    const tok = peek();
    if (!tok) throw new ExprError('Unexpected end of expression');

    if (tok.type === 'num') { pos += 1; return { type: 'num', value: tok.value }; }

    if (tok.type === 'op' && tok.value === '(') {
      pos += 1;
      const inner = parseExpr();
      eat(')');
      return inner;
    }

    if (tok.type === 'op' && tok.value === '|') {
      pos += 1;
      const inner = parseExpr();
      eat('|');
      return { type: 'call', name: 'abs', args: [inner] };
    }

    if (tok.type === 'name') {
      pos += 1;
      const parts = splitName(tok.value, knownVars);

      // Build left-to-right: each part is a constant, variable, or function call.
      const partNode = (part) => {
        if (typeof part === 'object') return { type: 'num', value: part.num };
        if (CONSTANTS[part] !== undefined) return { type: 'num', value: CONSTANTS[part] };
        return { type: 'var', name: part };
      };

      let node = null;
      for (let idx = 0; idx < parts.length; idx += 1) {
        const part = parts[idx];
        let piece;

        if (typeof part === 'string' && (FUNCTIONS[part] || MULTI_ARG[part])) {
          let args;
          if (atOp('(')) {
            args = parseArgs();
          } else if (idx < parts.length - 1) {
            // `sinx` / `sqrt16` — the rest of the name token is the argument.
            const restParts = parts.slice(idx + 1);
            let arg = partNode(restParts[0]);
            for (let k = 1; k < restParts.length; k += 1) {
              arg = { type: 'bin', op: '*', left: arg, right: partNode(restParts[k]) };
            }
            idx = parts.length - 1;
            args = [arg];
          } else {
            // A function name applied to whatever follows, e.g. `sqrt 9` or `sin -x`.
            args = [parseUnary()];
          }
          piece = { type: 'call', name: part, args };
        } else {
          piece = partNode(part);
        }

        node = node ? { type: 'bin', op: '*', left: node, right: piece, implicit: true } : piece;
      }

      return node;
    }

    throw new ExprError(`Unexpected "${tok.value}"`);
  }

  const ast = parseExpr();
  if (pos < tokens.length) {
    throw new ExprError(`Unexpected "${tokens[pos].value}" at position ${pos}`);
  }
  return ast;
}

/* -------------------------------------------------------------- compiler */

const DEG = Math.PI / 180;

function evaluate(node, scope, angleMode) {
  switch (node.type) {
    case 'num':
      return node.value;

    case 'var': {
      const name = node.name;
      if (Object.prototype.hasOwnProperty.call(scope, name)) return scope[name];
      if (CONSTANTS[name] !== undefined) return CONSTANTS[name];
      throw new ExprError(`Unknown variable "${name}"`);
    }

    case 'neg':
      return -evaluate(node.operand, scope, angleMode);

    case 'fact':
      return factorial(evaluate(node.operand, scope, angleMode));

    case 'pct':
      return evaluate(node.operand, scope, angleMode) / 100;

    case 'bin': {
      const a = evaluate(node.left, scope, angleMode);
      const b = evaluate(node.right, scope, angleMode);
      switch (node.op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': return a / b;
        case '^':
          // Real odd roots of negatives: (-8)^(1/3) = -2 rather than NaN.
          if (a < 0 && !Number.isInteger(b)) {
            const inv = 1 / b;
            if (Number.isInteger(inv) && Math.abs(inv) % 2 === 1) {
              return -Math.pow(-a, b);
            }
          }
          return Math.pow(a, b);
        default:
          throw new ExprError(`Unknown operator "${node.op}"`);
      }
    }

    case 'cmp': {
      const a = evaluate(node.left, scope, angleMode);
      const b = evaluate(node.right, scope, angleMode);
      switch (node.op) {
        case '=': return Math.abs(a - b) < 1e-12 ? 1 : 0;
        case '<': return a < b ? 1 : 0;
        case '>': return a > b ? 1 : 0;
        case '<=': return a <= b ? 1 : 0;
        case '>=': return a >= b ? 1 : 0;
        default: return 0;
      }
    }

    case 'call': {
      const name = node.name;
      const args = node.args.map((a) => evaluate(a, scope, angleMode));

      if (FUNCTIONS[name]) {
        if (args.length !== 1) throw new ExprError(`${name}() takes 1 argument`);
        let x = args[0];
        if (angleMode === 'deg' && TRIG.has(name)) x *= DEG;
        const out = FUNCTIONS[name](x);
        if (angleMode === 'deg' && INVERSE_TRIG.has(name)) return out / DEG;
        return out;
      }

      if (MULTI_ARG[name]) return MULTI_ARG[name](...args);

      throw new ExprError(`Unknown function "${name}"`);
    }

    default:
      throw new ExprError('Malformed expression');
  }
}

/** Collects the free variable names an AST references. */
function collectVars(node, out = new Set()) {
  if (!node || typeof node !== 'object') return out;
  if (node.type === 'var') out.add(node.name);
  for (const key of ['left', 'right', 'operand']) {
    if (node[key]) collectVars(node[key], out);
  }
  if (node.args) for (const arg of node.args) collectVars(arg, out);
  return out;
}

/**
 * Parses `source` into a reusable compiled expression.
 *
 * `vars` lists names that should be treated as single variables rather than
 * being split into implicit products (pass `['x']` for graphing).
 */
export function compile(source, { vars = [] } = {}) {
  const text = String(source || '').trim();
  if (!text) throw new ExprError('Empty expression');

  const known = new Set(vars);
  const ast = parse(tokenize(text), known);
  const free = collectVars(ast);

  return {
    ast,
    variables: [...free],
    /** @param {Record<string, number>} scope */
    eval(scope = {}, angleMode = 'rad') {
      return evaluate(ast, scope, angleMode);
    },
  };
}

/** One-shot evaluation. Throws `ExprError` on bad input. */
export function evaluateExpression(source, { scope = {}, angleMode = 'rad', vars = [] } = {}) {
  return compile(source, { vars }).eval(scope, angleMode);
}

/**
 * Formats a result for the calculator display: trims float noise, switches to
 * exponent form at the extremes, and recognises exact-looking fractions.
 */
export function formatResult(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return 'Undefined';
  if (!Number.isFinite(value)) return value > 0 ? '∞' : '−∞';
  if (value === 0) return '0';

  const abs = Math.abs(value);
  if (abs >= 1e12 || abs < 1e-9) {
    return value.toExponential(6).replace(/e([+-])(\d)$/, 'e$10$2').replace('-', '−');
  }

  // 12 significant digits removes binary-float noise (0.30000000000000004).
  let out = Number(value.toPrecision(12));
  let str = String(out);

  if (str.includes('e')) {
    return out.toExponential(6).replace('-', '−');
  }

  if (str.length > 14) {
    str = out.toFixed(Math.max(0, 12 - String(Math.trunc(abs)).length));
    str = str.replace(/\.?0+$/, '');
  }

  return str.replace('-', '−');
}

/** Best rational approximation with denominator ≤ `maxDen`, or null. */
export function asFraction(value, maxDen = 10000) {
  if (!Number.isFinite(value) || Number.isInteger(value)) return null;

  const sign = value < 0 ? -1 : 1;
  const x = Math.abs(value);

  let [h0, h1] = [0, 1];
  let [k0, k1] = [1, 0];
  let b = x;

  for (let i = 0; i < 32; i += 1) {
    const a = Math.floor(b);
    const h2 = a * h1 + h0;
    const k2 = a * k1 + k0;
    if (k2 > maxDen) break;
    [h0, h1] = [h1, h2];
    [k0, k1] = [k1, k2];
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }

  if (k1 === 0 || k1 === 1) return null;
  if (Math.abs(h1 / k1 - x) > 1e-10) return null;
  return { n: sign * h1, d: k1 };
}
