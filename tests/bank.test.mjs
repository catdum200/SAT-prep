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

console.log(`\nbank: ${pass} passed, ${failures.length} failed  (${questions.length} questions, version ${bank.version})`);
process.exit(failures.length ? 1 : 0);
