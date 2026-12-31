// Browser test for the tutor panel. It starts its own server in fake mode
// (SAT_TUTOR_FAKE=1), so no message leaves the machine and no key is needed;
// tests/tutor_server.test.py covers the server and the giveaway check.
//
//   node tests/tutor.test.mjs        (SAT_PY picks the Python, SAT_TUTOR_PORT the port)

import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CANDIDATES = [
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/opt/pw-browsers/chromium/chrome-linux/chrome',
  process.env.CHROME_PATH,
].filter(Boolean);
const executablePath = CANDIDATES.find((p) => { try { return fs.existsSync(p); } catch { return false; } });

const PORT = Number(process.env.SAT_TUTOR_PORT || 8125);
const BASE = `http://127.0.0.1:${PORT}`;
const keyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sat-tutor-'));
const keyFile = path.join(keyDir, 'key');

const server = spawn(process.env.SAT_PY || 'python', ['serve.py', String(PORT), '--local-progress'], {
  cwd: ROOT,
  env: { ...process.env, SAT_TUTOR_FAKE: '1', SAT_TUTOR_KEY_FILE: keyFile, ANTHROPIC_API_KEY: '' },
  stdio: 'ignore',
});
const stop = () => { try { server.kill(); } catch { /* already gone */ } fs.rmSync(keyDir, { recursive: true, force: true }); };

for (let i = 0; i < 60; i++) {
  try { if ((await fetch(BASE + '/')).ok) break; } catch { /* not up yet */ }
  await new Promise((r) => setTimeout(r, 250));
}

const errors = [];
const requests = [];
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('request', (r) => requests.push(r.url()));

const step = async (name, fn) => {
  try { await fn(); console.log('  ok   ' + name); }
  catch (e) { console.log('  FAIL ' + name + ' :: ' + e.message); errors.push(name + ': ' + e.message); }
};
const snap = () => page.evaluate(async () => (await import('/js/tutor.js')).snapshot());
const lastReply = () => page.locator('.tmsg--assistant').last();

console.log('\n== tutor panel ==');
await page.goto(BASE, { waitUntil: 'networkidle' });

await step('button sits outside the main navigation', async () => {
  await page.waitForSelector('#tutorBtn', { timeout: 8000 });
  const links = await page.locator('#appnav a').count();
  if (links !== 7) throw new Error(links + ' nav links');
});
await step('panel opens ready in fake mode', async () => {
  await page.click('#tutorBtn');
  await page.waitForSelector('#tutorPanel:not([hidden]) .tutor__compose:not([hidden])', { timeout: 5000 });
  if (await page.getAttribute('#tutorBtn', 'aria-expanded') !== 'true') throw new Error('aria-expanded not set');
  const ctx = await page.textContent('.tutor__ctx');
  if (!/Looking at: Home/.test(ctx)) throw new Error('context line: ' + ctx);
});
await step('Escape closes it and Alt+T opens it again', async () => {
  await page.focus('.tutor__input');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#tutorPanel[hidden]', { state: 'attached', timeout: 2000 });
  await page.keyboard.press('Alt+t');
  await page.waitForSelector('#tutorPanel:not([hidden])', { timeout: 2000 });
});

console.log('\n== what it sees in practice ==');
await step('start untimed multiple-choice practice', async () => {
  await page.click('#appnav a:has-text("Practice")');
  await page.click('button.mode:has-text("Untimed practice by topic")');
  await page.click('button.pill:has-text("Multiple choice")');
  await page.click('button:has-text("Start practice")');
  await page.waitForSelector('.qhead', { timeout: 8000 });
  await page.waitForFunction(() => /Question 1/.test(document.querySelector('.tutor__ctx')?.textContent || ''), null, { timeout: 3000 });
});
await step('before answering: question described, key withheld', async () => {
  const s = await snap();
  const q = await page.evaluate(async () => {
    const { paneInfo } = await import('/js/tutor-context.js');
    const info = paneInfo(document.querySelector('[data-tutor-pane="question"]'));
    return { explanation: info.question.explanation, prompt: info.question.prompt };
  });
  if (!s.screen.includes('ANSWER HIDDEN')) throw new Error('not marked hidden');
  if (!s.screen.includes(q.prompt.slice(0, 40))) throw new Error('prompt missing');
  if (!/^A\) /m.test(s.screen) || !/^D\) /m.test(s.screen)) throw new Error('choices missing');
  if (s.screen.includes('Correct answer')) throw new Error('key leaked');
  if (s.screen.includes(q.explanation.slice(0, 60))) throw new Error('explanation leaked');
  if (!s.guard.hidden || s.guard.questions.length !== 1) throw new Error('guard wrong: ' + JSON.stringify(s.guard));
  if (!/^Bottom bar: .+ \| .+/m.test(s.screen)) throw new Error('bottom bar run together: ' + (s.screen.match(/^Bottom bar.*$/m) || ['none'])[0]);
});
await step('crossed-out choice and flag show up', async () => {
  await page.click('.strikebtn >> nth=3');
  await page.click('.flagbtn');
  await page.waitForTimeout(150);
  const s = await snap();
  if (!/^D\) .*crossed out by the student/m.test(s.screen)) throw new Error('strike not described');
  if (!s.screen.includes('marked this question for review')) throw new Error('flag not described');
  if (!s.screen.includes("Student's current pick: none yet")) throw new Error('pick wrong');
});
await step('typing in the panel does not touch the question', async () => {
  await page.fill('.tutor__input', 'a b c d 1 2 3');
  await page.waitForTimeout(100);
  if (await page.locator('.choice[aria-checked="true"]').count()) throw new Error('a choice got selected');
  await page.fill('.tutor__input', '');
});
await step('a message streams back a reply', async () => {
  await page.fill('.tutor__input', 'How should I start?');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => /Fake tutor reply/.test(document.querySelector('.tmsg--assistant')?.textContent || ''), null, { timeout: 8000 });
  const text = await lastReply().textContent();
  if (!text.includes('Page: Practice session')) throw new Error('reply did not see the screen: ' + text);
  if (await page.locator('.tmsg--user').count() !== 1) throw new Error('user message not shown once');
});
await step('after answering: key and explanation included', async () => {
  await page.click('.choice >> nth=0');
  await page.waitForSelector('.feedback', { timeout: 5000 });
  const s = await snap();
  if (!s.screen.includes('ANSWER SHOWN')) throw new Error('not marked shown');
  if (!/Correct answer \(shown to the student\): [A-D]/.test(s.screen)) throw new Error('key missing');
  if (!s.screen.includes("Student's current pick: A")) throw new Error('pick missing');
  if (s.guard.hidden) throw new Error('guard still on');
});
await step('the next question starts its own chat; Back returns to the old one', async () => {
  await page.click('button:has-text("Next")');
  await page.waitForFunction(() => /Question 2/.test(document.querySelector('.tutor__ctx')?.textContent || ''), null, { timeout: 3000 });
  if (await page.locator('.tmsg').count()) throw new Error('old messages still shown');
  if (!await page.locator('.tutor__empty').count()) throw new Error('no empty state');
  await page.click('button:has-text("Back")');
  await page.waitForFunction(() => /Question 1/.test(document.querySelector('.tutor__ctx')?.textContent || ''), null, { timeout: 3000 });
  if (await page.locator('.tmsg').count() !== 2) throw new Error('old chat not restored');
});

console.log('\n== lessons and figures ==');
await step('worked example is guarded until its last step; figures go as PNGs', async () => {
  await page.goto(BASE + '#/learn/alg-lin2-graph-equation', { waitUntil: 'networkidle' });
  await page.waitForSelector('.example .figure-wrap svg', { timeout: 8000 });
  await page.waitForSelector('#tutorPanel', { state: 'attached', timeout: 3000 }).catch(() => {});
  let s = await snap();
  if (!s.screen.includes('Worked example, more steps still hidden: ANSWER HIDDEN')) throw new Error('example not guarded');
  if (!s.guard.hidden) throw new Error('guard off on an unfinished example');
  if (!s.images.length) throw new Error('no figure images');
  for (const img of s.images) {
    if (img.media_type !== 'image/png' || !img.data.startsWith('iVBOR')) throw new Error('bad image ' + img.label);
  }
  if (!/\[Figure \d, attached as an image/.test(s.screen) && !/Figure: attached as Figure \d/.test(s.screen)) {
    throw new Error('figures not referenced in the text');
  }
  if (!/Steps shown so far: 1 of [2-9]/.test(s.screen)) throw new Error('wrong step count');
  await page.click('.example button:has-text("Show next step")');
  s = await snap();
  if (!s.guard.hidden || !/Steps shown so far: 2 of [2-9]/.test(s.screen)) throw new Error('step count did not follow the Desmos steps');
  if (/Answer: choice/.test(s.screen)) throw new Error('the answer line leaked');
  await page.click('.example button:has-text("Show all steps")');
  s = await snap();
  if (s.screen.indexOf('Steps with Desmos:') > s.screen.indexOf('Steps by hand:')) throw new Error('Desmos steps should come first');
  if (!s.screen.includes('Worked example, all steps shown: ANSWER SHOWN')) throw new Error('example not released');
});
await step('maths comes through as LaTeX', async () => {
  const s = await snap();
  if (!/\$[^$\n]+\$/.test(s.screen)) throw new Error('no $...$ maths in the snapshot');
});
await step('top bar items never overlap beside the open panel', async () => {
  // The panel narrows the app without changing the window, so a media query
  // can't move the nav to its own row; fitTopbar() in app.js has to.
  const clash = async () => page.evaluate(() => {
    const bar = document.getElementById('topbar');
    const items = [...bar.querySelectorAll('.brand, .appnav__link, #topbarRight button')]
      .filter((n) => n.offsetParent).map((n) => n.getBoundingClientRect());
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) return true;
      }
    }
    return false;
  });
  await page.evaluate(async () => (await import('/js/tutor.js')).toggle(true));
  if (!await page.locator('#tutorPanel:not([hidden])').count()) throw new Error('panel did not open');
  for (const width of [1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(100);
    if (await clash()) throw new Error('overlap at ' + width + 'px');
  }
  await page.setViewportSize({ width: 1400, height: 900 });
});

console.log('\n== flashcards ==');
await step('an unanswered flashcard is guarded; answering it releases the explanation', async () => {
  await page.goto(BASE + '#/review/deck-transitions-and-logic', { waitUntil: 'networkidle' });
  await page.click('button:has-text("Study flashcards")');
  await page.waitForSelector('.cardq .choice', { timeout: 8000 });
  const before = await snap();
  if (!before.screen.includes('Flashcard question, not answered yet (ANSWER HIDDEN)')) throw new Error('card not marked hidden');
  if (!before.guard.hidden) throw new Error('guard off on an unanswered card');
  const choices = await page.$$eval('.cardq .choice__body', (els) => els.map((e) => e.textContent.trim()));
  const q = before.guard.questions.find((g) => g.format === 'mc' && g.choices.length === 4);
  if (!q || q.choices.join('|') !== choices.join('|')) throw new Error('guard lacks the card choices: ' + JSON.stringify(before.guard));
  await page.click('.cardq .choice >> nth=0');
  await page.waitForSelector('.cardq.is-answered .flash__back', { timeout: 5000 });
  const back = (await page.textContent('.cardq .flash__back')).trim();
  if (before.screen.includes(back)) throw new Error('explanation was visible to the tutor before answering');
  const after = await snap();
  if (after.screen.includes('Flashcard question, not answered yet')) throw new Error('answered card still hidden');
  if (after.guard.hidden) throw new Error('guard still on after answering');
  if (!after.screen.includes(back)) throw new Error('explanation not passed on after answering');
});

await step('a vocabulary word: the tutor sees the definition on the card, not during its questions', async () => {
  await page.goto(BASE + '#/review/deck-words-in-context', { waitUntil: 'networkidle' });
  await page.click('button:has-text("Study flashcards")');
  await page.waitForSelector('.wordcard.is-turned .wordcard__def', { timeout: 8000 });
  const def = (await page.textContent('.wordcard__def')).trim();
  const card = await snap();
  if (!card.screen.includes(def)) throw new Error('definition on screen but not passed on');
  await page.click('button:has-text("Start the questions")');
  await page.waitForSelector('.cardq .choice', { timeout: 5000 });
  const asked = await snap();
  if (asked.screen.includes(def)) throw new Error('definition still passed on during the questions');
  if (!asked.guard.hidden) throw new Error('guard off during a word question');
});

console.log('\n== key handling ==');
await step('a malformed key is refused; a saved key is reported, then removed', async () => {
  const result = await page.evaluate(async () => {
    const post = (body) => fetch('/api/tutor/key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const bad = await post({ key: 'nope' });
    const good = await post({ key: 'sk-ant-test-0123456789abcdefghij' });
    const status1 = await (await fetch('/api/tutor/status')).json();
    const del = await fetch('/api/tutor/key', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const status2 = await (await fetch('/api/tutor/status')).json();
    return { bad: bad.status, good: good.status, key1: status1.key, del: del.status, key2: status2.key, raw: JSON.stringify(status1) };
  });
  if (result.bad !== 400) throw new Error('bad key status ' + result.bad);
  if (result.good !== 200 || result.key1 !== 'file') throw new Error('save failed: ' + JSON.stringify(result));
  if (result.raw.includes('0123456789abcdefghij')) throw new Error('status echoes the key');
  if (result.del !== 200 || result.key2 !== null) throw new Error('delete failed: ' + JSON.stringify(result));
});

await step('no console errors', async () => {
  // The malformed-key check above gets a 400 on purpose, and Chrome logs it.
  const own = errors.filter((e) => (e.startsWith('console:') || e.startsWith('pageerror:'))
    && !e.includes('status of 400 (Bad Request)'));
  errors.splice(0, errors.length, ...errors.filter((e) => !e.includes('status of 400 (Bad Request)')));
  if (own.length) throw new Error(own.join(' | '));
});
await step('no requests leave this server', async () => {
  const outside = requests.filter((u) => !u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:'));
  if (outside.length) throw new Error(outside.slice(0, 3).join(', '));
});

await browser.close();
stop();
const failed = errors.length > 0;
console.log(failed ? `\n${errors.length} problem(s).` : '\nTutor browser test passed.');
process.exit(failed ? 1 : 0);
