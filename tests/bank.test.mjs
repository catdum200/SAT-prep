/**
 * Structural tests for the shipped question bank.
 *
 * These are the properties that make the app's modes work and its weak-area
 * tracking meaningful, so they are asserted rather than eyeballed after a
 * rebuild. Run with: node tests/bank.test.mjs
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DOMAINS, SECTIONS, SPR_TARGET_SHARE } from '../js/framework.js';
import { validateFigure, figureLabels } from '../js/figure.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const bank = JSON.parse(readFileSync(path.join(ROOT, 'data', 'questions.json'), 'utf8'));
const questions = bank.questions;

let pass = 0;
const failures = [];
const check = (name, fn) => {
  try { fn(); pass += 1; console.log('  ok   ' + name); }
  catch (e) { failures.push(`${name}: ${e.message}`); console.log('  FAIL ' + name + ' :: ' + e.message); }
};

const count = (fn) => questions.filter(fn).length;
const share = (n, total) => (total ? n / total : 0);

console.log('\n== size and coverage ==');

check('bank is large enough for every mode', () => {
  // A full test needs 54 R&W and 44 Math without repeating an item.
  const rw = count((q) => q.section === 'rw');
  const math = count((q) => q.section === 'math');
  if (rw < SECTIONS.rw.totalQuestions) throw new Error(`only ${rw} R&W questions`);
  if (math < SECTIONS.math.totalQuestions) throw new Error(`only ${math} Math questions`);
});

check('every domain x difficulty bucket is populated', () => {
  const thin = [];
  for (const section of ['rw', 'math']) {
    for (const domain of DOMAINS[section]) {
      for (const difficulty of ['easy', 'medium', 'hard']) {
        const n = count((q) => q.domain === domain.name && q.difficulty === difficulty);
        if (n < 8) thin.push(`${domain.name}/${difficulty}=${n}`);
      }
    }
  }
  if (thin.length) throw new Error('thin buckets: ' + thin.join(', '));
});

check('ids are unique', () => {
  const seen = new Set();
  const dupes = [];
  for (const q of questions) {
    if (seen.has(q.id)) dupes.push(q.id);
    seen.add(q.id);
  }
  if (dupes.length) throw new Error(dupes.slice(0, 5).join(', '));
});

console.log('\n== format ==');

check('Reading and Writing is entirely multiple choice', () => {
  const bad = questions.filter((q) => q.section === 'rw' && q.format !== 'mc');
  if (bad.length) throw new Error(bad.length + ' non-MC R&W items');
});

check('grid-in share of Math is near 25%', () => {
  const math = count((q) => q.section === 'math');
  const spr = count((q) => q.section === 'math' && q.format === 'spr');
  const s = share(spr, math);
  if (Math.abs(s - SPR_TARGET_SHARE) > 0.05) {
    throw new Error(`grid-in share is ${(s * 100).toFixed(0)}%, target ${SPR_TARGET_SHARE * 100}%`);
  }
});

check('every multiple-choice item has 4 distinct choices', () => {
  const bad = questions.filter((q) => {
    if (q.format !== 'mc') return false;
    if (!Array.isArray(q.choices) || q.choices.length !== 4) return true;
    return new Set(q.choices.map((c) => String(c).trim())).size !== 4;
  });
  if (bad.length) throw new Error(bad.slice(0, 3).map((q) => q.id).join(', '));
});

check('every grid-in item has accepted answers and a value', () => {
  const bad = questions.filter((q) => q.format === 'spr'
    && (!q.acceptedAnswers?.length || q.answerValue === undefined));
  if (bad.length) throw new Error(bad.map((q) => q.id).join(', '));
});

console.log('\n== explanations ==');

check('every question has a substantial explanation', () => {
  const bad = questions.filter((q) => !q.explanation || q.explanation.trim().length < 40);
  if (bad.length) throw new Error(bad.length + ' thin explanations, e.g. ' + bad[0].id);
});

check('every R&W item explains all four choices', () => {
  const bad = questions.filter((q) => q.section === 'rw'
    && (!Array.isArray(q.distractorNotes) || q.distractorNotes.length !== 4
        || q.distractorNotes.some((n) => !String(n || '').trim())));
  if (bad.length) throw new Error(bad.slice(0, 3).map((q) => q.id).join(', '));
});

check('every R&W item has a passage', () => {
  const bad = questions.filter((q) => q.section === 'rw' && !String(q.stimulus || '').trim());
  if (bad.length) throw new Error(bad.slice(0, 3).map((q) => q.id).join(', '));
});

console.log('\n== rendering safety ==');

check('math delimiters balance in every rendered field', () => {
  const bad = [];
  for (const q of questions) {
    const fields = ['prompt', 'explanation', 'stimulus', 'stimulusNote', 'answerNote'];
    const texts = fields.filter((f) => q[f]).map((f) => [f, String(q[f])]);
    (q.choices || []).forEach((c, i) => texts.push([`choices[${i}]`, String(c)]));
    (q.distractorNotes || []).forEach((n, i) => { if (n) texts.push([`distractorNotes[${i}]`, String(n)]); });
    for (const [field, text] of texts) {
      if ((text.replace(/\\\$/g, '').match(/\$/g) || []).length % 2 !== 0) {
        bad.push(`${q.id}.${field}`);
      }
    }
  }
  if (bad.length) throw new Error(bad.slice(0, 4).join(', '));
});

console.log('\n== answer-key balance ==');

for (const section of ['rw', 'math']) {
  check(`${section} answer positions are not exploitable by a guesser`, () => {
    const mc = questions.filter((q) => q.section === section && q.format === 'mc');
    const counts = [0, 1, 2, 3].map((i) => mc.filter((q) => q.answer === i).length);
    const shares = counts.map((n) => n / mc.length);
    const worst = Math.max(...shares.map((s) => Math.abs(s - 0.25)));
    if (worst > 0.10) {
      const label = counts.map((n, i) => `${'ABCD'[i]}=${n} (${Math.round(shares[i] * 100)}%)`).join(' ');
      throw new Error(`skewed: ${label}`);
    }
  });
}

console.log('\n== answer-length tells ==');

check('rw key is not reliably the longest or shortest choice', () => {
  // Writers tend to pack the most detail into the right answer. If "pick the
  // longest" works, students learn the trick instead of the skill. Conventions
  // keys run short more often (no punctuation is often right), hence 40%.
  const groups = new Map();
  for (const q of questions) {
    if (q.section !== 'rw' || q.format !== 'mc') continue;
    const name = `${q.domain}, ${q.difficulty}`;
    const g = groups.get(name) || { n: 0, longest: 0, shortest: 0 };
    const lens = q.choices.map((c) => String(c).length);
    const others = lens.filter((_, i) => i !== q.answer);
    g.n += 1;
    if (others.every((l) => lens[q.answer] > l)) g.longest += 1;
    if (others.every((l) => lens[q.answer] < l)) g.shortest += 1;
    groups.set(name, g);
  }
  const bad = [];
  for (const [name, g] of groups) {
    if (g.longest / g.n > 1 / 3) bad.push(`${name}: longest ${g.longest}/${g.n}`);
    if (g.shortest / g.n > 0.4) bad.push(`${name}: shortest ${g.shortest}/${g.n}`);
  }
  if (bad.length) throw new Error(bad.join('; '));
});

console.log('\n== figures ==');

const figured = questions.filter((q) => q.figure !== undefined);

/** Text as it reads on screen: no math delimiters, degree marks or {,} braces. */
const plain = (s) => String(s)
  .replace(/\$/g, '').replace(/\^\\circ|\\circ|°/g, '').replace(/\{,\}/g, '')
  .replace(/−/g, '-').replace(/\s+/g, ' ').trim();
/** A plain number, a/b or \frac{a}{b} as a number; NaN for anything else. */
const asNumber = (s) => {
  const t = plain(s).replace(/,/g, '');
  if (/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return Number(t);
  const m = t.match(/^(-?)(?:(\d+)\/(\d+)|\\[dt]?frac\{(\d+)\}\{(\d+)\})$/);
  if (!m) return NaN;
  const [num, den] = m[2] ? [m[2], m[3]] : [m[4], m[5]];
  return (m[1] ? -1 : 1) * Number(num) / Number(den);
};

check(`figures survive the build (${figured.length} items)`, () => {
  if (!figured.length) throw new Error('no item carries a figure');
});

check('every figure is a plain object with a type and alt text', () => {
  // The bank is parsed JSON, so the values are already plain data; what can
  // go wrong is the shape.
  const bad = figured.filter((q) => {
    const fig = q.figure;
    return !fig || typeof fig !== 'object' || Array.isArray(fig)
      || typeof fig.type !== 'string' || typeof fig.alt !== 'string';
  });
  if (bad.length) throw new Error(bad.map((q) => q.id).join(', '));
});

check('every figure draws with no problems', () => {
  // The real builder: bad numbers, unknown points, labels off the canvas or
  // on top of each other.
  const bad = [];
  for (const q of figured) {
    const problems = validateFigure(q.figure);
    if (problems.length) bad.push(`${q.id} (${problems.slice(0, 2).join('; ')})`);
  }
  if (bad.length) throw new Error(bad.slice(0, 4).join(', '));
});

check('no figure prints the answer', () => {
  const bad = [];
  for (const q of figured) {
    const texts = q.format === 'mc' ? [q.choices[q.answer]] : (q.acceptedAnswers || []);
    const values = texts.map(asNumber);
    if (q.format === 'mc') values.push(asNumber(q.verify?.choiceValues?.[q.answer] ?? ''), asNumber(q.verify?.expect ?? ''));
    else values.push(Number(q.answerValue));
    const keyTexts = new Set(texts.map(plain));
    const keyValues = values.filter(Number.isFinite);
    for (const label of figureLabels(q.figure)) {
      const v = asNumber(label);
      if (keyTexts.has(plain(label)) || (Number.isFinite(v) && keyValues.some((k) => Math.abs(k - v) < 1e-9))) {
        bad.push(`${q.id} labels "${label}"`);
      }
    }
  }
  if (bad.length) throw new Error(bad.slice(0, 4).join(', '));
});

console.log('\n== flashcards ==');

// Every card is studied as a four-choice question, so its choices get the same
// care as the bank's: one right answer, three distinct wrong ones, nothing the
// renderer would choke on, and no "pick the longest" shortcut.
const deck = JSON.parse(readFileSync(path.join(ROOT, 'data', 'flashcards.json'), 'utf8'));
const cards = deck.cards;
const cardText = (s) => String(s).replace(/\$/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

check(`every flashcard has a right answer and three wrong ones (${cards.length} cards)`, () => {
  const bad = cards.filter((c) => typeof c.right !== 'string' || !Array.isArray(c.wrong) || c.wrong.length !== 3
    || [c.right, ...c.wrong].some((t) => typeof t !== 'string' || !t.trim()));
  if (bad.length) throw new Error(bad.slice(0, 4).map((c) => c.id).join(', '));
});

check('flashcard choices are four different answers', () => {
  const bad = cards.filter((c) => new Set([c.right, ...(c.wrong || [])].map(cardText)).size !== 4);
  if (bad.length) throw new Error(bad.slice(0, 4).map((c) => c.id).join(', '));
});

check('flashcard ids are unique', () => {
  const seen = new Set();
  const dupes = cards.filter((c) => seen.has(c.id) || !seen.add(c.id));
  if (dupes.length) throw new Error(dupes.slice(0, 4).map((c) => c.id).join(', '));
});

check('flashcard choices are short and their math delimiters balance', () => {
  const bad = [];
  for (const c of cards) {
    for (const t of [c.front, c.back, c.example, c.right, ...(c.wrong || [])]) {
      if (t === undefined) continue;
      if ((String(t).replace(/\\\$/g, '').match(/\$/g) || []).length % 2 !== 0) bad.push(`${c.id} unbalanced $`);
    }
    for (const t of [c.right, ...(c.wrong || [])]) {
      if (String(t).length > 130) bad.push(`${c.id} choice over 130 characters`);
    }
  }
  if (bad.length) throw new Error(bad.slice(0, 4).join(', '));
});

check('flashcard answer is not reliably the longest choice', () => {
  const byDeck = new Map();
  for (const c of cards) {
    const g = byDeck.get(c.deck) || { n: 0, longest: 0 };
    g.n += 1;
    if (c.wrong.every((w) => cardText(c.right).length > cardText(w).length)) g.longest += 1;
    byDeck.set(c.deck, g);
  }
  const bad = [...byDeck].filter(([, g]) => g.longest / g.n > 1 / 3).map(([name, g]) => `${name}: ${g.longest}/${g.n}`);
  if (bad.length) throw new Error(bad.join('; '));
});

// A vocabulary card is a definition and four questions: the card's own, and
// these three from data/vocab.json (js/vocab.js puts them together).
const vocab = JSON.parse(readFileSync(path.join(ROOT, 'data', 'vocab.json'), 'utf8')).words;
const PARTS = ['scene', 'fit', 'fit2'];
const blanks = (t) => (t.match(/_+/g) || []).filter((m) => m === '______').length === 1 && (t.match(/_/g) || []).length === 6;
const firstFew = (bad) => { if (bad.length) throw new Error(`${bad.length}: ${bad.slice(0, 5).join('; ')}`); };

check(`every vocabulary card has its word data, and nothing else does (${vocab.length} words)`, () => {
  const want = cards.filter((c) => c.deck === 'Words in context').map((c) => c.id).sort();
  const have = vocab.map((w) => w.id).sort();
  if (want.join() !== have.join()) throw new Error(`${have.length} words for ${want.length} cards`);
});

check('words have a definition, an example and three complete questions', () => {
  firstFew(vocab.flatMap((w) => [
    ...['word', 'pos', 'def', 'example'].filter((k) => typeof w[k] !== 'string' || !w[k].trim()).map((k) => `${w.id} ${k}`),
    ...PARTS.filter((k) => !w[k] || w[k].wrong?.length !== 3 || [w[k].right, w[k].why, ...w[k].wrong].some((t) => typeof t !== 'string' || !t.trim())
      || new Set([w[k].right, ...w[k].wrong].map(cardText)).size !== 4).map((k) => `${w.id} ${k}`),
  ]));
});

check('sentence questions have one blank per choice; other text has none, and no math', () => {
  firstFew(vocab.flatMap((w) => [
    ...['fit', 'fit2'].flatMap((k) => [w[k].right, ...w[k].wrong].filter((t) => !blanks(t)).map(() => `${w.id} ${k}`)),
    ...[w.def, w.example, w.scene.right, ...w.scene.wrong, ...PARTS.map((k) => w[k].why)].filter((t) => /_/.test(t)).map(() => `${w.id} stray blank`),
    ...(JSON.stringify(w).includes('$') ? [`${w.id} has a $`] : []),
  ]));
});

check('a word is not printed in its own choices, and its definition does not use it', () => {
  firstFew(vocab.flatMap((w) => {
    const re = new RegExp(`\\b${w.word}\\b`, 'i');
    return [w.def, ...PARTS.flatMap((k) => [w[k].right, ...w[k].wrong])].filter((t) => re.test(t)).map((t) => `${w.id}: ${t.slice(0, 50)}`);
  }));
});

// The card teaches one meaning, so its question can only ask for that one.
check('a word question asks for one meaning, in a sentence', () => {
  firstFew(cards.filter((c) => c.deck === 'Words in context').flatMap((c) => [
    ...(/two uses|What would it mean|\?.*\?/.test(c.front) ? [`${c.id} asks for two meanings`] : []),
    ...([c.right, ...c.wrong].some((t) => /[;,]/.test(t)) ? [`${c.id} has a choice with two meanings`] : []),
  ]));
});

check('the right choice is not reliably the longest in any word question', () => {
  firstFew(PARTS.map((k) => [k, vocab.filter((w) => w[k].wrong.every((t) => w[k].right.length > t.length)).length / vocab.length])
    .filter(([, share]) => share > 0.36).map(([k, share]) => `${k} ${Math.round(share * 100)}%`));
});

console.log(`\nbank: ${pass} passed, ${failures.length} failed  (${questions.length} questions, version ${bank.version}; ${cards.length} flashcards)`);
process.exit(failures.length ? 1 : 0);
