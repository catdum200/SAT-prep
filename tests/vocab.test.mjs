/**
 * Browser test of a vocabulary word (definition, then four questions, graded
 * once) and of the three.js scenes: there when they can be, gone without a
 * trace under "reduce motion" or without WebGL.
 *
 *   node tests/vocab.test.mjs        (needs serve.py running; SAT_BASE to override)
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const executablePath = ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium/chrome-linux/chrome', process.env.CHROME_PATH]
  .filter(Boolean).find((p) => fs.existsSync(p));
const BASE = process.env.SAT_BASE || 'http://localhost:8123';
const read = (f) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', 'data', f), 'utf8'));
const words = new Map(read('vocab.json').words.map((w) => [w.word, w]));
const cards = new Map(read('flashcards.json').cards.map((c) => [c.id, c]));
const errors = [];

// Software WebGL, so the scenes run on a machine without a graphics card too.
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function newPage(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('request', (r) => { if (!r.url().startsWith(BASE) && /^https?:/.test(r.url())) errors.push('external request: ' + r.url()); });
  page.asked = [];
  page.on('request', (r) => page.asked.push(r.url()));
  return page;
}
const step = async (name, fn) => {
  try { await fn(); console.log('  ok   ' + name); }
  catch (e) { console.log('  FAIL ' + name + ' :: ' + e.message); errors.push(name + ': ' + e.message); }
};
const is = (got, want, what) => { if (got !== want) throw new Error(`${what}: ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`); };
const text = async (page, sel) => (await page.textContent(sel)).trim();

async function openDeck(page) {
  await page.goto(BASE + '/#/review/deck-words-in-context');
  await page.reload();
  await page.click('button:has-text("Study flashcards")');
}
const savedItem = (page, id) => page.evaluate(async (ref) => {
  const db = await import('/js/db.js');
  return (await db.srsAll()).find((i) => i.kind === 'card' && i.ref === ref) || null;
}, id);

/** Answers the question on screen, right or wrong, by its text. */
async function answer(page, word, i, correct) {
  const src = i === 0 ? cards.get(word.id) : [word.scene, word.fit, word.fit2][i - 1];
  await page.waitForSelector('.cardq:not(.is-answered) .choice');
  const plain = (s) => s.replace(/_+/g, 'blank').replace(/\s+/g, ' ').trim();
  const shown = (await page.$$eval('.cardq .choice__body', (els) => els.map((e) => e.textContent))).map(plain);
  is([...shown].sort().join('|'), [src.right, ...src.wrong].map(plain).sort().join('|'), `choices of question ${i + 1}`);
  const right = shown.indexOf(plain(src.right));
  await page.keyboard.press('abcd'[correct ? right : (right + 1) % 4]);
  await page.waitForSelector('.cardq.is-answered');
}

console.log('\n== a vocabulary word ==');
const page = await newPage();
let first;
await step('a new word turns over by itself and shows its definition', async () => {
  await openDeck(page);
  await page.waitForSelector('.wordcard:not(.is-turned) .wordcard__word');
  first = words.get(await text(page, '.wordcard__word'));
  await page.waitForSelector('.wordcard.is-turned', { timeout: 4000 });
  is((await text(page, '.wordcard__def')).toLowerCase(), `${first.def}.`.toLowerCase(), 'definition');
  is(await page.locator('.cardq').count(), 0, 'questions beside the definition');
});
await step('then asks four questions on that word, with the definition gone', async () => {
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Enter');
    await page.waitForSelector('.cardq:not(.is-answered)');
    is(await text(page, '.wordq__count'), `Question ${i + 1} of 4`, 'counter');
    is(await page.locator('.wordcard__def').count(), 0, 'definitions on screen');
    if (i) is(await savedItem(page, first.id), null, 'saved before the last question');
    await answer(page, first, i, i !== 2);
  }
  is(await page.locator('.wordq__dots .is-right').count(), 3, 'green dots');
  is(await page.locator('.wordq__dots .is-missed').count(), 1, 'red dots');
});
await step('three of four right is graded once, as Hard', async () => {
  await page.waitForFunction(() => /sooner/.test(document.querySelector('.cardq__when')?.textContent));
  const item = await savedItem(page, first.id);
  is(item.lastGrade, 2, 'grade (2 is Hard)');
  is(item.reps, 1, 'times graded');
});
await step('stopping halfway through a word leaves it ungraded', async () => {
  await page.keyboard.press('Enter');
  await page.waitForSelector('.wordcard.is-turned');
  const second = words.get(await text(page, '.wordcard__term strong'));
  await page.keyboard.press('Enter');
  await answer(page, second, 0, true);
  await page.click('button:has-text("Stop")');
  await page.waitForSelector('.resume__title:has-text("Done: 4 of 5 questions right")');
  is(await savedItem(page, second.id), null, 'saved');
});
await step('a word you know waits for you, and two misses bring it back', async () => {
  await page.evaluate(async (id) => {
    const db = await import('/js/db.js');
    const item = (await db.srsAll()).find((i) => i.ref === id);
    await db.srsPut({ ...item, due: Date.now() - 1000 });
  }, first.id);
  await openDeck(page);
  await page.waitForSelector('.wordcard__word');
  is(await text(page, '.wordcard__word'), first.word, 'due word first');
  await page.waitForTimeout(1300);
  is(await page.locator('.wordcard.is-turned').count(), 0, 'cards turned');
  is(await page.locator('.wordcard__def:visible').count(), 0, 'definitions visible');
  const before = await text(page, '.review__bar span');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.wordcard.is-turned');
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Enter');
    await answer(page, first, i, i < 2);
  }
  const total = (s) => Number(s.split(' of ')[1]);
  await page.waitForFunction((n) => document.querySelector('.review__bar span').textContent.endsWith(` of ${n}`), total(before) + 1);
});
await step('a set stops when the 10 minutes of review are used up', async () => {
  // Ten words done today leave room for two more and one repeat.
  await page.evaluate(async () => {
    const db = await import('/js/db.js');
    const srs = await import('/js/srs.js');
    await db.resetProgress();
    const deck = (await srs.loadDeck()).filter((c) => c.deck === 'Words in context');
    const t = Date.now();
    for (const [i, c] of deck.slice(0, 14).entries()) {
      await db.srsPut(i < 10
        ? { ...srs.newCardItem(c), last: t, reps: 1, S: 3, D: 5, due: t + 3 * 86400000, history: [{ t, g: 3 }] }
        : { ...srs.newCardItem(c), last: t - 3 * 86400000, reps: 1, S: 1, D: 5, due: t - 1000, history: [{ t: t - 3 * 86400000, g: 3 }] });
    }
  });
  await openDeck(page);
  is(await text(page, '.review__bar span'), '1 of 2', 'set size');
  for (let run = 0; run < 3; run++) {
    await page.waitForSelector('.wordcard__word');
    const word = words.get(await text(page, '.wordcard__word'));
    await page.keyboard.press('Enter');
    await page.waitForSelector('.wordcard.is-turned');
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Enter');
      await answer(page, word, i, false);
    }
    await page.waitForSelector('.cardq__when');
    await page.keyboard.press('Enter');
  }
  await page.waitForSelector('.resume__sub:has-text("enough for this set")');
  await page.click('button:has-text("Back to review")');
  await page.waitForSelector('.resume__sub:has-text("10 minutes of review are done")');
});
await step('without data/vocab.json the cards are single questions, as before', async () => {
  const p = await newPage();
  await p.route('**/data/vocab.json', (r) => r.abort());
  await openDeck(p);
  await p.waitForSelector('.cardq .choice');
  is(await p.locator('.wordq').count(), 0, 'word cards');
  await p.context().close();
});

console.log('\n== scenes ==');
await step('Today draws the answer sheet, after the page is up', async () => {
  await page.goto(BASE + '/#/');
  await page.reload();
  await page.waitForSelector('.hero__scene.is-ready canvas', { timeout: 20000 });
  is(await page.locator('.hero__scene[aria-hidden="true"]').count(), 1, 'hidden from screen readers');
});
await step('the burst cleans up after itself', async () => {
  await page.evaluate(async () => { (await import('/js/scene.js')).burst(); }); // not awaited: it lasts two seconds
  await page.waitForSelector('.burst canvas', { state: 'attached', timeout: 8000 });
  await page.waitForSelector('.burst', { state: 'detached', timeout: 8000 });
});
await step('reduce motion: no scene, no three.js, and the card is simply turned', async () => {
  const p = await newPage({ reducedMotion: 'reduce' });
  await p.goto(BASE + '/#/');
  await p.waitForSelector('.hero h1');
  await p.waitForTimeout(1800);
  is(await p.locator('canvas:visible').count(), 0, 'canvases');
  is(await p.locator('.hero__scene:visible').count(), 0, 'empty scene boxes');
  is(p.asked.some((u) => u.includes('three')), false, 'three.js fetched');
  await openDeck(p);
  await p.waitForSelector('.wordcard.is-turned', { timeout: 500 });
  await p.context().close();
});
await step('no WebGL: Today works and leaves no gap', async () => {
  const p = await newPage();
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); };
  });
  await p.goto(BASE + '/#/');
  await p.waitForSelector('.hero h1');
  await p.waitForSelector('.hero__scene', { state: 'hidden', timeout: 20000 });
  await p.context().close();
});

await browser.close();
console.log('\n' + (errors.length ? errors.length + ' FAILURES\n' + errors.join('\n') : 'ALL WORD AND SCENE TESTS PASSED'));
process.exit(errors.length ? 1 : 0);
