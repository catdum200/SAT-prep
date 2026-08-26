/**
 * Parses every source module as an ES module.
 *
 * `node --check` on a .js file does not reliably surface module-syntax errors,
 * which let an unbalanced paren in a view file reach the browser once. Dynamic
 * import gives the real parse: a SyntaxError is a failure, while a runtime
 * error (a module that touches `document` at load time) means it parsed fine.
 *
 * Run with: node tests/syntax.test.mjs
 */
import { readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

async function collect(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await collect(full));
    else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) out.push(full);
  }
  return out;
}

const files = await collect(path.join(ROOT, 'js'));
let pass = 0;
const failures = [];

for (const file of files) {
  const rel = path.relative(ROOT, file);
  try {
    await import(pathToFileURL(file).href);
    pass += 1;
  } catch (error) {
    if (error instanceof SyntaxError) {
      failures.push(`${rel}: ${error.message}`);
    } else {
      // Parsed fine; it just needs a browser to actually run.
      pass += 1;
    }
  }
}

for (const f of failures) console.log('FAIL:', f);
console.log(`\nsyntax: ${pass}/${files.length} modules parse`);
process.exit(failures.length ? 1 : 0);
