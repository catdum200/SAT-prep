/**
 * Basics lessons: the start of each skill's unit, for a student who knows
 * arithmetic and nothing else on the test (js/basics, docs/BASICS.md).
 *
 * Checks the shape of every lesson, that its math renders (balanced $...$,
 * only commands js/mathtext.js draws), that its figures build, and that its
 * four check questions are well formed. Run on the whole set, it also checks
 * that every skill has basics and that they open that skill's unit in the
 * course.
 *
 * Run with: node tests/basics.test.mjs [js/basics/one-file.js]
 * With a file, only that file's lessons are checked (for writing one at a time).
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ALL_SKILLS } from '../js/framework.js';
import { isKnownCommand } from '../js/mathtext.js';
import { validateFigure } from '../js/figure.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const only = process.argv[2] ? path.resolve(process.argv[2]) : null;
const lessons = only
  ? (await import(pathToFileURL(only).href)).default
  : (await import('../js/basics/index.js')).BASICS;

let pass = 0;
const failures = [];
const check = (name, fn) => {
  try { fn(); pass += 1; console.log('  ok   ' + name); }
  catch (e) { failures.push(`${name}: ${e.message}`); console.log('  FAIL ' + name + ' :: ' + e.message); }
};
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const nonEmpty = (s) => typeof s === 'string' && s.trim().length > 0;
const words = (s) => String(s).replace(/\$[^$]*\$/g, ' x ').split(/\s+/).filter(Boolean).length;

/** Every string a lesson shows, with where it sits. */
function texts(l) {
  const out = [['title', l.title], ['idea', l.idea]];
  (l.sections || []).forEach((s, i) => {
    out.push([`sections[${i}].heading`, s.heading]);
    (s.body || []).forEach((p, j) => out.push([`sections[${i}].body[${j}]`, p]));
    (s.list || []).forEach((p, j) => out.push([`sections[${i}].list[${j}]`, p]));
  });
  (l.terms || []).forEach((t, i) => { out.push([`terms[${i}].term`, t.term], [`terms[${i}].meaning`, t.meaning]); });
  (l.examples || []).forEach((x, i) => {
    for (const k of ['problem', 'answer', 'text', 'note', 'passage']) if (x[k] !== undefined) out.push([`examples[${i}].${k}`, x[k]]);
    (x.steps || []).forEach((s, j) => out.push([`examples[${i}].steps[${j}]`, s]));
  });
  (l.check || []).forEach((q, i) => {
    out.push([`check[${i}].prompt`, q.prompt], [`check[${i}].why`, q.why]);
    if (q.passage !== undefined) out.push([`check[${i}].passage`, q.passage]);
    (q.choices || []).forEach((c, j) => out.push([`check[${i}].choices[${j}]`, c]));
  });
  return out;
}

/** Problems with the math in one string: unbalanced $, unknown commands, \%. */
function mathProblems(text) {
  const s = String(text).replace(/\\\$/g, '');
  const problems = [];
  const parts = s.split('$');
  if (parts.length % 2 === 0) problems.push('unbalanced $');
  for (let i = 1; i < parts.length; i += 2) {
    const tex = parts[i];
    let depth = 0;
    for (const ch of tex) { if (ch === '{') depth += 1; if (ch === '}') depth -= 1; if (depth < 0) break; }
    if (depth !== 0) problems.push(`unbalanced braces in $${tex}$`);
    for (const m of tex.matchAll(/\\([A-Za-z]+|.)/g)) {
      const name = m[1];
      if (/[A-Za-z]/.test(name[0])) { if (!isKnownCommand(name)) problems.push(`unknown command \\${name}`); }
      else if (!' ,;!{}'.includes(name)) problems.push(`unsupported \\${name}`);
    }
  }
  // Outside math: a stray backslash command means math left out of its $...$.
  for (let i = 0; i < parts.length; i += 2) {
    const m = parts[i].match(/\\[A-Za-z]+/);
    if (m) problems.push(`${m[0]} outside $...$`);
  }
  return problems;
}

const SKILLS = new Map(ALL_SKILLS.map((s) => [s.skill, s]));
const LETTER_REF = /\b(choice|option|answer)\s+\(?[A-D]\)?(?![a-z])|\([A-D]\)/;

console.log(`\n== basics lessons (${lessons.length}${only ? `, ${path.relative(ROOT, only)}` : ''}) ==`);

check('there are lessons', () => assert(Array.isArray(lessons) && lessons.length > 0, 'no lessons'));

for (const l of lessons) {
  const name = l.id || '(no id)';
  check(`${name}: shape`, () => {
    assert(/^b-[a-z0-9]+(-[a-z0-9]+)+$/.test(l.id || ''), 'id must look like b-skill-topic');
    assert(l.kind === 'basics', 'kind must be "basics"');
    const skill = SKILLS.get(l.skill);
    assert(skill, `unknown skill "${l.skill}"`);
    assert(l.section === skill.section, `section must be "${skill.section}"`);
    assert(l.domain === skill.domain, `domain must be "${skill.domain}"`);
    assert(nonEmpty(l.title) && l.title.length <= 70, 'title must be 1-70 characters');
    assert(nonEmpty(l.idea) && words(l.idea) <= 70, 'idea must be 1-70 words');
    assert(Array.isArray(l.sections) && l.sections.length >= 2 && l.sections.length <= 6, 'needs 2-6 sections');
    for (const [i, s] of l.sections.entries()) {
      assert(nonEmpty(s.heading), `sections[${i}] needs a heading`);
      assert(Array.isArray(s.body) && s.body.length && s.body.every(nonEmpty), `sections[${i}].body must be a list of paragraphs`);
      if (s.list !== undefined) assert(Array.isArray(s.list) && s.list.length && s.list.every(nonEmpty), `sections[${i}].list must be a list of strings`);
    }
    assert(Array.isArray(l.terms) && l.terms.length >= 2 && l.terms.length <= 10, 'needs 2-10 terms');
    for (const [i, t] of l.terms.entries()) assert(nonEmpty(t.term) && nonEmpty(t.meaning), `terms[${i}] needs term and meaning`);
    const termNames = l.terms.map((t) => t.term.toLowerCase());
    assert(new Set(termNames).size === termNames.length, 'a term is listed twice');
  });

  check(`${name}: length`, () => {
    const body = l.sections.flatMap((s) => [...s.body, ...(s.list || [])]).join(' ');
    const n = words(body);
    assert(n >= 150 && n <= 900, `sections hold ${n} words; aim for 250-650`);
  });

  check(`${name}: examples`, () => {
    assert(Array.isArray(l.examples) && l.examples.length >= 1 && l.examples.length <= 4, 'needs 1-4 examples');
    for (const [i, x] of l.examples.entries()) {
      if ('ok' in x) {
        assert(l.section === 'rw', `examples[${i}]: right/wrong sentences are for Reading and Writing`);
        assert(typeof x.ok === 'boolean' && nonEmpty(x.text) && nonEmpty(x.note), `examples[${i}] needs ok, text and note`);
      } else {
        assert(nonEmpty(x.problem), `examples[${i}] needs a problem`);
        assert(Array.isArray(x.steps) && x.steps.length >= 1 && x.steps.length <= 7 && x.steps.every(nonEmpty), `examples[${i}] needs 1-7 steps`);
        assert(nonEmpty(x.answer), `examples[${i}] needs an answer`);
        if (x.passage !== undefined) assert(nonEmpty(x.passage), `examples[${i}].passage is empty`);
      }
    }
  });

  check(`${name}: check questions`, () => {
    assert(Array.isArray(l.check) && l.check.length === 4, 'needs exactly 4 check questions');
    for (const [i, q] of l.check.entries()) {
      assert(nonEmpty(q.prompt), `check[${i}] needs a prompt`);
      assert(Array.isArray(q.choices) && q.choices.length === 4 && q.choices.every(nonEmpty), `check[${i}] needs 4 choices`);
      const norm = q.choices.map((c) => c.replace(/\s+/g, ' ').trim().toLowerCase());
      assert(new Set(norm).size === 4, `check[${i}] has two identical choices`);
      assert(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3, `check[${i}].answer must be 0-3`);
      assert(nonEmpty(q.why) && words(q.why) >= 8, `check[${i}].why must explain (8+ words)`);
      // Choices are shuffled on screen, so nothing may point at one by letter.
      for (const [field, text] of [['prompt', q.prompt], ['why', q.why]]) {
        assert(!LETTER_REF.test(text), `check[${i}].${field} refers to a choice by letter`);
      }
      assert(!/\b(all|none|both) of the above\b/i.test(q.choices.join(' ')), `check[${i}] uses "of the above", which breaks when choices are shuffled`);
      if (q.passage !== undefined) assert(nonEmpty(q.passage), `check[${i}].passage is empty`);
    }
    const prompts = l.check.map((q) => q.prompt.trim().toLowerCase());
    assert(new Set(prompts).size === 4, 'two check questions have the same prompt');
  });

  check(`${name}: math renders`, () => {
    const bad = [];
    for (const [where, text] of texts(l)) {
      if (typeof text !== 'string') continue;
      for (const p of mathProblems(text)) bad.push(`${where}: ${p}`);
      // A single backslash in the source turns \frac, \times, \ne, \right into
      // a form feed, tab, newline or return. Only a passage may hold line breaks.
      const stray = where.endsWith('.passage') ? /[\x00-\x09\x0b-\x1f]/ : /[\x00-\x1f]/;
      if (stray.test(text)) bad.push(`${where}: control character (a backslash written once instead of twice?)`);
    }
    assert(!bad.length, bad.slice(0, 4).join('; '));
  });

  const figures = [
    ...l.sections.map((s, i) => [`sections[${i}]`, s.figure]),
    ...(l.examples || []).map((x, i) => [`examples[${i}]`, x.figure]),
    ...(l.check || []).map((q, i) => [`check[${i}]`, q.figure]),
  ].filter(([, f]) => f !== undefined);
  if (figures.length) {
    check(`${name}: figures build`, () => {
      const bad = [];
      for (const [where, fig] of figures) {
        assert(JSON.stringify(fig) === JSON.stringify(JSON.parse(JSON.stringify(fig))), `${where}.figure is not plain data`);
        for (const p of validateFigure(fig)) bad.push(`${where}: ${p}`);
      }
      assert(!bad.length, bad.slice(0, 4).join('; '));
    });
  }
}

check('ids are unique', () => {
  const ids = lessons.map((l) => l.id);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert(!dup.length, `duplicated: ${dup.join(', ')}`);
});

if (!only) {
  console.log('\n== basics in the course ==');
  const { courseLessons } = await import('../js/views/learn.js');
  const { UNIT_ORDER } = await import('../js/basics/index.js');
  const course = courseLessons();

  // "Desmos from zero" is for the whole Math course; it just has to sit in its first skill.
  check('every skill has one or two basics lessons, besides the Desmos one', () => {
    const bad = ALL_SKILLS.map((s) => [s.skill, lessons.filter((l) => l.skill === s.skill && l.id !== 'b-lin1-desmos').length])
      .filter(([, n]) => n < 1 || n > 2);
    assert(!bad.length, bad.map(([s, n]) => `${s}: ${n}`).join('; '));
  });

  check('the unit order lists every skill once, in its section', () => {
    for (const [section, list] of Object.entries(UNIT_ORDER)) {
      const want = ALL_SKILLS.filter((s) => s.section === section).map((s) => s.skill).sort();
      assert(JSON.stringify([...list].sort()) === JSON.stringify(want), `${section} order does not match the skills`);
    }
  });

  check('every basics lesson is in the course', () => {
    const ids = new Set(course.map((l) => l.id));
    const missing = lessons.filter((l) => !ids.has(l.id)).map((l) => l.id);
    assert(!missing.length, missing.join(', '));
  });

  check('each skill opens with its basics, then its SAT lessons', () => {
    const bad = [];
    for (const s of ALL_SKILLS) {
      const kinds = course.filter((l) => l.skill === s.skill).map((l) => (l.kind === 'basics' ? 'b' : 's')).join('');
      if (!/^b+s+$/.test(kinds)) bad.push(`${s.skill}: ${kinds}`);
    }
    assert(!bad.length, bad.join('; '));
  });

  check('each section follows the unit order', () => {
    for (const [section, order] of Object.entries(UNIT_ORDER)) {
      const seen = course.filter((l) => l.section === section).map((l) => order.indexOf(l.skill));
      assert(seen.every((v, i) => i === 0 || v >= seen[i - 1]), `${section} lessons are out of unit order`);
    }
  });

  check('a skill\'s lessons sit together in the course', () => {
    const order = course.map((l) => l.skill);
    const broken = [...new Set(order)].filter((skill) => {
      const first = order.indexOf(skill);
      const last = order.lastIndexOf(skill);
      return order.slice(first, last + 1).some((s) => s !== skill);
    });
    assert(!broken.length, broken.join(', '));
  });

  check('check answers are spread over the four positions', () => {
    const counts = [0, 0, 0, 0];
    for (const l of lessons) for (const q of l.check) counts[q.answer] += 1;
    const total = counts.reduce((a, b) => a + b, 0);
    assert(counts.every((c) => c / total <= 0.4), `answer positions ${counts.join('/')}`);
  });
}

console.log(`\n${pass} passed, ${failures.length} failed`);
if (failures.length) {
  console.log(failures.map((f) => '  - ' + f).join('\n'));
  process.exit(1);
}
