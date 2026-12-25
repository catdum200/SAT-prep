/**
 * Browser test of progress shared between devices. serve.py keeps the record
 * in a temporary file here, never the real ~/.sat-prep/progress.sqlite3.
 *
 *  1. A "PC" browser builds up progress while serve.py keeps it per browser
 *     (--local-progress), the way it worked before.
 *  2. serve.py restarts keeping progress itself. The PC's next visit copies its
 *     progress up, once.
 *  3. A "phone" (a fresh browser, its own question bank) sees all of it, and
 *     what either device does next shows on the other.
 *  4. Reset on one clears both. If serve.py stops, a save says what went wrong.
 *  5. An address serve.py doesn't accept keeps progress in that browser and says so.
 *
 *   node tests/shared.test.mjs     (starts its own serve.py; SAT_PY picks the
 *                                   Python, SAT_SHARED_PORT the port)
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CANDIDATES = [
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/opt/pw-browsers/chromium/chrome-linux/chrome',
  process.env.CHROME_PATH,
].filter(Boolean);
const executablePath = CANDIDATES.find((p) => { try { return fs.existsSync(p); } catch { return false; } });

const PORT = Number(process.env.SAT_SHARED_PORT || 8131);
const BASE = `http://localhost:${PORT}`;
const OTHER = `http://other.test:${PORT}`;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'sat-shared-'));
const PROGRESS_FILE = path.join(TMP, 'progress.sqlite3');
const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')));
const errors = [];

let server = null;
async function startServer(args) {
  server = spawn(process.env.SAT_PY || 'python', ['serve.py', String(PORT), ...args], {
    cwd: ROOT,
    env: { ...process.env, SAT_TUTOR_FAKE: '1', SAT_TAILNET_NAME: 'pc.tail1234.ts.net' },
    stdio: 'ignore',
  });
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(BASE + '/')).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('serve.py did not start on ' + PORT);
}
async function stopServer() {
  if (!server) return;
  const done = new Promise((r) => server.once('exit', r));
  server.kill();
  await done;
  server = null;
}
// What serve.py holds, asked the way the app asks.
async function onComputer(op, body = {}) {
  const res = await fetch(BASE + '/api/progress', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE },
    body: JSON.stringify({ op, ...body }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data.result;
}

const step = async (name, fn) => {
  try { await fn(); console.log('  ok   ' + name); }
  catch (e) { console.log('  FAIL ' + name + ' :: ' + e.message); errors.push(name + ': ' + e.message); }
};

const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : {}),
  // other.test reaches this computer too, but it is not an address serve.py accepts.
  args: [`--host-resolver-rules=MAP other.test 127.0.0.1`],
});
async function newDevice(name, viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const toasts = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`${name} console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`${name} pageerror: ${e.message}`));
  await page.exposeFunction('__toast', (text) => toasts.push(text));
  await page.addInitScript(() => {
    new MutationObserver((records) => {
      for (const r of records) for (const n of r.addedNodes) if (n.classList?.contains('toast')) window.__toast(n.textContent);
    }).observe(document, { childList: true, subtree: true });
  });
  return { page, context, toasts };
}
// A real page load each time (going to the same URL with a hash would not reload).
async function open(device, base = BASE) {
  await device.page.goto('about:blank');
  await device.page.goto(base + '/#/', { waitUntil: 'networkidle' });
  await device.page.waitForFunction(async () => (await import('/js/db.js')).questionCount().then((n) => n > 0), null, { timeout: 20000 });
  await device.page.waitForSelector('#view h1', { timeout: 10000 });
}
const inApp = (device, fn, arg) => device.page.evaluate(fn, arg);
const attempts = (device) => inApp(device, async () => (await import('/js/db.js')).allAttempts().then((a) => a.length));
const lessons = (device) => inApp(device, () => JSON.parse(localStorage.getItem('sat-prep-lessons-solved') || '[]').sort());
const testDate = (device) => inApp(device, async () => (await import('/js/srs.js')).getTestDate());

const DATE = new Date(new Date().getFullYear() + 1, 2, 14).getTime();

try {
  console.log('\n== before: progress kept in each browser ==');
  await startServer(['--local-progress']);
  const pc = await newDevice('pc', { width: 1280, height: 900 });
  await open(pc);
  await step('the PC builds up progress in its own browser', async () => {
    const shared = await inApp(pc, async () => (await import('/js/db.js')).isShared());
    if (shared) throw new Error('shared with --local-progress');
    await inApp(pc, async (date) => {
      const db = await import('/js/db.js');
      await (await import('/js/srs.js')).setTestDate(date);
      await db.saveSession({ id: 's-seed', mode: 'topic', status: 'complete', startedAt: Date.now() - 6e4 });
      await db.recordAttempts([
        { sessionId: 's-seed', questionId: 'q1', section: 'rw', domain: 'SEC', ts: Date.now() - 5e4, correct: true },
        { sessionId: 's-seed', questionId: 'q2', section: 'rw', domain: 'SEC', ts: Date.now() - 4e4, correct: false },
      ]);
      await db.srsPut({ id: 'card:seed', kind: 'card', due: Date.now() - 1000, interval: 1 });
      localStorage.setItem('sat-prep-lessons-solved', JSON.stringify(['lesson-a']));
    }, DATE);
    if (await attempts(pc) !== 2) throw new Error('attempts not saved');
  });
  await stopServer();

  console.log('\n== serve.py keeps progress: the PC copies its own up ==');
  await startServer(['--progress-file', PROGRESS_FILE]);
  await step('the record on the computer starts empty', async () => {
    const info = await onComputer('info');
    if (!info.shared || !info.empty) throw new Error(JSON.stringify(info));
  });
  await open(pc);
  await step('the PC copies its progress up and says so', async () => {
    await pc.page.waitForTimeout(300);
    if (!pc.toasts.some((t) => t.includes('now saved on this computer'))) throw new Error('toasts: ' + pc.toasts.join(' | '));
    if ((await onComputer('getAll', { store: 'attempts', range: null })).length !== 2) throw new Error('attempts not copied');
    if ((await onComputer('get', { store: 'meta', key: 'testDate' }))?.value !== DATE) throw new Error('test date not copied');
    if (!(await onComputer('get', { store: 'srs', key: 'card:seed' }))) throw new Error('flashcard not copied');
    if ((await onComputer('lessons')).join() !== 'lesson-a') throw new Error('lessons not copied');
  });
  await step("the PC's question bank stays in its browser", async () => {
    const meta = (await onComputer('getAll', { store: 'meta', range: null })).map((m) => m.key);
    if (meta.includes('bankVersion') || meta.includes('bankSeededAt')) throw new Error('bank meta copied: ' + meta.join());
  });
  await step('a second visit does not copy again', async () => {
    pc.toasts.length = 0;
    await open(pc);
    await pc.page.waitForTimeout(300);
    if (pc.toasts.some((t) => t.includes('now saved'))) throw new Error('copied twice');
    if (await attempts(pc) !== 2) throw new Error('PC sees ' + await attempts(pc));
  });

  console.log('\n== the phone sees the same record ==');
  const phone = await newDevice('phone', { width: 390, height: 844 });
  await open(phone);
  await step('the phone loads its own question bank and sees the PC\'s progress', async () => {
    if (await attempts(phone) !== 2) throw new Error('attempts: ' + await attempts(phone));
    if (await testDate(phone) !== DATE) throw new Error('test date: ' + await testDate(phone));
    if ((await lessons(phone)).join() !== 'lesson-a') throw new Error('lessons: ' + (await lessons(phone)).join());
    if (phone.toasts.some((t) => t.includes('now saved'))) throw new Error('the phone copied up as well');
  });
  await step('the Progress page says the record is shared', async () => {
    await phone.page.goto(BASE + '/#/progress', { waitUntil: 'networkidle' });
    await phone.page.waitForSelector('.lede');
    const lede = await phone.page.textContent('.lede');
    if (!lede.includes('your phone and your PC show the same record')) throw new Error(lede);
  });
  await step('what the phone does shows on the PC', async () => {
    await inApp(phone, async () => {
      const db = await import('/js/db.js');
      await db.recordAttempt({ sessionId: 's-seed', questionId: 'q3', section: 'rw', domain: 'SEC', ts: Date.now(), correct: true });
      await db.shareLesson('lesson-b');
    });
    if (await attempts(pc) !== 3) throw new Error('PC sees ' + await attempts(pc) + ' attempts');
    // The PC picks up lessons when it comes back to the tab.
    await pc.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await pc.page.waitForFunction(() => (localStorage.getItem('sat-prep-lessons-solved') || '').includes('lesson-b'), null, { timeout: 5000 });
  });
  await step('what the PC does shows on the phone', async () => {
    const later = DATE + 7 * 864e5;
    await inApp(pc, async (d) => (await import('/js/srs.js')).setTestDate(d), later);
    if (await testDate(phone) !== later) throw new Error('phone sees ' + new Date(await testDate(phone)).toDateString());
    const ids = await inApp(phone, async () => (await import('/js/db.js')).srsAll().then((rows) => rows.map((r) => r.id)));
    if (!ids.includes('card:seed')) throw new Error('flashcards: ' + ids.join());
  });
  await step('the phone\'s keys never collide with the PC\'s', async () => {
    await Promise.all([
      inApp(pc, async () => (await import('/js/db.js')).recordAttempt({ sessionId: 's-seed', questionId: 'q4', ts: Date.now() })),
      inApp(phone, async () => (await import('/js/db.js')).recordAttempt({ sessionId: 's-seed', questionId: 'q5', ts: Date.now() })),
    ]);
    const rows = await onComputer('getAll', { store: 'attempts', range: null });
    if (rows.length !== 5 || new Set(rows.map((r) => r.id)).size !== 5) throw new Error(JSON.stringify(rows.map((r) => r.id)));
  });

  console.log('\n== reset, and a stopped server ==');
  await step('resetting progress on the phone clears it for the PC too', async () => {
    await inApp(phone, async () => (await import('/js/db.js')).resetProgress());
    if (await attempts(pc) !== 0) throw new Error('PC still sees attempts');
    if ((await onComputer('lessons')).length) throw new Error('lessons left on the computer');
    if ((await lessons(phone)).length) throw new Error('lessons left on the phone');
    const bank = await inApp(pc, async () => (await import('/js/db.js')).questionCount());
    if (!bank) throw new Error("the PC's question bank went too");
  });
  await stopServer();
  await step('with serve.py stopped, saving says what went wrong', async () => {
    const message = await inApp(phone, async () => {
      try { await (await import('/js/db.js')).setMeta('probe', 1); return 'saved'; } catch (e) { return e.message; }
    });
    if (!message.includes('Could not reach the computer')) throw new Error(message);
  });
  await pc.context.close();
  await phone.context.close();

  console.log('\n== an address serve.py does not accept ==');
  await startServer(['--progress-file', PROGRESS_FILE]);
  const stranger = await newDevice('stranger', { width: 390, height: 844 });
  await step('progress stays in that browser, and the app says why', async () => {
    await open(stranger, OTHER);
    await stranger.page.waitForTimeout(300);
    const shared = await inApp(stranger, async () => (await import('/js/db.js')).isShared());
    if (shared) throw new Error('shared through other.test');
    if (!stranger.toasts.some((t) => t.includes('saved in this browser only'))) throw new Error('toasts: ' + stranger.toasts.join(' | '));
    const own = DATE + 30 * 864e5;
    await inApp(stranger, async (d) => (await import('/js/srs.js')).setTestDate(d), own);
    if (await testDate(stranger) !== own) throw new Error('not saved in the browser');
    if ((await onComputer('get', { store: 'meta', key: 'testDate' }))?.value === own) throw new Error('reached the computer');
  });
  await stranger.context.close();
} finally {
  await browser.close();
  await stopServer();
  for (let i = 0; i < 20; i++) {
    try { fs.rmSync(TMP, { recursive: true, force: true }); break; } catch { await new Promise((r) => setTimeout(r, 250)); }
  }
}

console.log('\n' + (errors.length ? errors.length + ' FAILURES\n' + errors.join('\n') : 'ALL SHARED PROGRESS TESTS PASSED'));
process.exit(errors.length ? 1 : 0);
