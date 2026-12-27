/**
 * Browser test of lesson re-checks: a lesson you pass comes back in Review on
 * a later day as one question. Covers all three kinds of lesson, a right
 * answer, a miss ("needs a refresh"), a guess, lessons learned before
 * re-checks existed, and the counts on Today.
 *
 *   node tests/recheck.test.mjs      (needs serve.py running; SAT_BASE to override)
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import { RW_LESSONS } from '../js/rw-lessons.js';
import { BASICS } from '../js/basics/index.js';

const CANDIDATES = [
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/opt/pw-browsers/chromium/chrome-linux/chrome',
  process.env.CHROME_PATH,
].filter(Boolean);
const executablePath = CANDIDATES.find((p) => { try { return fs.existsSync(p); } catch { return false; } });
const BASE = process.env.SAT_BASE || 'http://localhost:8123';
const errors = [];
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.setDefaultTimeout(8000);
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const step = async (name, fn) => {
  try { await fn(); console.log('  ok   ' + name); }
  catch (e) { console.log('  FAIL ' + name + ' :: ' + e.message); errors.push(name + ': ' + e.message); }
};
const want = (cond, msg) => { if (!cond) throw new Error(msg); };

const items = () => page.evaluate(async () => (await (await import('/js/db.js')).srsAll()).filter((i) => i.kind === 'lesson'));
const itemFor = async (id) => (await items()).find((i) => i.ref === id);
const open = async (hash) => {
  await page.goto(`${BASE}/${hash}`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
};
/** Starts over with `ids` learned; with `due`, their checks are already waiting. */
const setUp = async (ids, due = true) => {
  await page.evaluate(async ([list, isDue]) => {
    const db = await import('/js/db.js');
    await db.resetProgress();
    localStorage.setItem('sat-prep-lessons-solved', JSON.stringify(list));
    if (!isDue) return;
    const srs = await import('/js/srs.js');
    const learn = await import('/js/views/learn.js');
    const now = Date.now() - 2 * 86400000;
    for (const id of list) await db.srsPut(srs.newLessonItem(learn.findLesson(id), { now }));
  }, [ids, due]);
};
/** The right (or a wrong) answer to the check on screen, given through the page. */
const answer = async (right) => {
  await page.waitForSelector('.lessoncheck .prompt');
  const key = await page.evaluate(async () => {
    const { paneInfo } = await import('/js/tutor-context.js');
    const q = paneInfo(document.querySelector('.lessoncheck [data-tutor-pane]')).question;
    return { format: q.format, answer: q.answer, text: q.acceptedAnswers?.[0] ?? String(q.answerValue) };
  });
  if (key.format === 'mc') await page.click(`.lessoncheck .choice >> nth=${right ? key.answer : (key.answer + 1) % 4}`);
  else {
    await page.locator('.lessoncheck input').first().fill(right ? String(key.text) : '98765');
    await page.click('.lessoncheck button:has-text("Check answer")');
  }
  await page.waitForFunction(() => { const t = document.querySelector('.cardq__when')?.textContent; return t && !/Saving/.test(t); });
  want(await page.locator('.lessoncheck .explanation, .lessoncheck .feedback').count(), 'no explanation after answering');
};
const start = async () => { await open('#/review'); await page.click('button:has-text("Check them")'); };

await page.goto(BASE, { waitUntil: 'networkidle' });
const basics = BASICS.find((l) => l.section === 'math').id;
const rw = RW_LESSONS[0].id;
const math = await page.evaluate(async () => (await import('/js/views/learn.js')).allLessons()[0].id);

console.log('\n== lesson checks ==');
await step('passing a lesson schedules a check for tomorrow', async () => {
  await setUp([], false);
  await open(`#/learn/${rw}`);
  for (let i = 0; i < 25 && !(await page.evaluate((id) => localStorage.getItem('sat-prep-lessons-solved')?.includes(id), rw)); i += 1) {
    if (i) await page.click('.lesson-try button:has-text("Try another")');
    await page.click('.lesson-try .choice >> nth=' + (i % 4));
  }
  await page.waitForFunction(async (id) => (await (await import('/js/db.js')).srsAll()).some((x) => x.id === `l:${id}`), rw);
  const it = await itemFor(rw);
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1);
  want(it.due === d.getTime(), 'due ' + new Date(it.due));
});
await step('lessons learned earlier get a check too, none of them today', async () => {
  await setUp([basics, rw, math], false);
  await open('#/');
  await page.waitForSelector('.task[data-step="review"]');
  const all = await items();
  want(all.length === 3 && all.every((i) => i.due > Date.now()), JSON.stringify(all.map((i) => i.due)));
});
await step('Today counts the checks that are due, apart from missed questions', async () => {
  await setUp([basics, rw, math]);
  await open('#/');
  const t = await page.textContent('.task[data-step="review"] .task__why');
  want(/3 lessons to check/.test(t) && !/missed/.test(t), t);
});
await step('Review asks one question per lesson; right answers push it days away', async () => {
  await start();
  for (let i = 0; i < 3; i += 1) {
    want(!await page.locator('.lessoncheck .explanation, .lessoncheck .feedback').count(), 'the answer shows before you answer');
    await answer(true);
    want(/comes back in \d+ days/.test(await page.textContent('.cardq__when')), await page.textContent('.cardq__when'));
    await page.click('.cardq__buttons .btn--primary');
  }
  await page.waitForSelector('.resume__title:has-text("3 of 3")');
  const all = await items();
  want(all.every((i) => i.ivl >= 2 && i.lastGrade === 3), JSON.stringify(all));
  await open('#/review');
  want(!await page.locator('button:has-text("Check them")').count(), 'still due');
});
await step('a miss marks the lesson, links back to it and returns tomorrow', async () => {
  await setUp([math]);
  await start();
  await answer(false);
  want(await page.locator(`.lessoncheck a[href="#/learn/${math}"]`).count(), 'no link to the lesson');
  await page.click('.cardq__buttons .btn--primary');
  await page.waitForSelector('.resume__title:has-text("0 of 1")');
  const it = await itemFor(math);
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1);
  want(it.due === d.getTime(), 'due ' + new Date(it.due));
  await open('#/learn');
  const row = page.locator(`.lessonrow[href="#/learn/${math}"]`);
  want(/needs a refresh/.test(await row.textContent()), 'not marked');
  want(await row.locator('.bubble.is-filled').count(), 'no longer learned');
});
await step('"I guessed" counts a lucky answer as a miss', async () => {
  await setUp([basics]);
  await start();
  await answer(true);
  await page.click('button:has-text("I guessed")');
  await page.waitForSelector('.cardq__when:has-text("tomorrow")');
  want((await itemFor(basics)).lastGrade === 1, 'still counted right');
});
await step('a basics lesson asks a different question the next time', async () => {
  const first = (await itemFor(basics)).asked;
  await page.evaluate(async (id) => {
    const db = await import('/js/db.js');
    await db.srsPut({ ...(await db.srsGet(`l:${id}`)), due: Date.now() - 1000, history: [] });
  }, basics);
  await start();
  await answer(true);
  const asked = (await itemFor(basics)).asked;
  want(first.length === 1 && asked.length === 2 && asked[0] !== asked[1], JSON.stringify([first, asked]));
});
await step('the check fits a phone', async () => {
  await setUp([rw]);
  await page.setViewportSize({ width: 390, height: 844 });
  await start();
  await page.waitForSelector('.lessoncheck .prompt');
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT.replace('.png', '-before.png') });
  await answer(false);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  want(over <= 0, `${over}px too wide`);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
});

await browser.close();
console.log(errors.length ? `\n${errors.length} problem(s):\n${errors.join('\n')}` : '\nrecheck: all passed');
process.exit(errors.length ? 1 : 0);
