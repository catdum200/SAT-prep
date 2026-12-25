/**
 * index.html lists every module the app loads at the start, so the browser
 * fetches them together rather than one import at a time. This checks the list
 * against the real imports, and that three.js stays out of the first load.
 *
 *   node tests/static.test.mjs
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (file) => readFileSync(path.join(ROOT, file), 'utf8');

const graph = new Set();
(function follow(file) {
  if (graph.has(file)) return;
  graph.add(file);
  for (const [, spec] of read(file).matchAll(/^\s*(?:import(?!\s*\()|export)\b[^;'"]*?(?:from\s*)?['"](\.[^'"]+)['"]/gm)) {
    follow(path.posix.join(path.posix.dirname(file), spec));
  }
}('js/app.js'));

const listed = [...read('index.html').matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]);
const problems = [
  ...[...graph].filter((f) => !listed.includes(f)).map((f) => `missing from index.html: ${f}`),
  ...listed.filter((f) => !graph.has(f)).map((f) => `listed but not loaded at the start: ${f}`),
  ...listed.filter((f, i) => listed.indexOf(f) !== i).map((f) => `listed twice: ${f}`),
  ...['js/scene.js', 'js/vendor/three.min.js'].filter((f) => graph.has(f)).map((f) => `should load later: ${f}`),
];
for (const p of problems) console.log(`  FAIL ${p}`);
console.log(`static: ${graph.size} modules at the start, ${listed.length} preloaded, ${problems.length} problems`);
process.exit(problems.length ? 1 : 0);
