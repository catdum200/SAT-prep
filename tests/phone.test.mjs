/**
 * Browser test of the phone layout (a 390 x 844 screen, like most phones):
 * the bottom tab bar, the More sheet (its links, the test date, dark mode), the
 * slim top bar, a Reading and Writing quiz with the passage and choices on the
 * first screen, the short result card that scrolls into view after an answer,
 * and "Ask tutor why". Then the same app on a PC-sized window, which must look
 * as it did before: all seven links, no More, the full result card.
 *
 *   node tests/phone.test.mjs        (needs serve.py running; SAT_BASE to override)
 *
 * SAT_SHOTS=<folder> also saves screenshots there.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const CANDIDATES = [
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/opt/pw-browsers/chromium/chrome-linux/chrome',
  process.env.CHROME_PATH,
].filter(Boolean);
const executablePath = CANDIDATES.find((p) => { try { return fs.existsSync(p); } catch { return false; } });

const BASE = process.env.SAT_BASE || 'http://localhost:8123';
const SHOTS = process.env.SAT_SHOTS || '';
const errors = [];
const requests = [];

const browser = await chromium.launch(executablePath ? { executablePath } : {});

async function newPage(viewport, mobile) {
  const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('request', (r) => requests.push(r.url()));
  return page;
}

const step = async (name, fn) => {
  try { await fn(); console.log('  ok   ' + name); }
  catch (e) { console.log('  FAIL ' + name + ' :: ' + e.message); errors.push(name + ': ' + e.message); }
};
const shot = async (page, name) => {
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `phone-${name}.png`) });
};

// The tab bar's visible items, left to right.
const tabs = (page) => page.evaluate(() => [...document.querySelectorAll('#appnav > *')]
  .filter((n) => n.offsetWidth > 0)
  .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
  .map((n) => n.textContent.replace(/\d+\+?/g, '').trim()));
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// An untimed Reading and Writing quiz (instant feedback), opened on its first question.
async function startEnglishQuiz(page) {
  const id = await page.evaluate(async () => {
    const session = await import('/js/session.js');
    const s = await session.createSession({ mode: 'topic', filters: { sections: ['rw'] }, limit: 6 });
    return s.id;
  });
  await page.goto(`${BASE}/#/practice/${id}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.qhead', { timeout: 10000 });
  return id;
}

// The question on screen and its key, read from the session.
const currentQuestion = (page, id) => page.evaluate(async (sid) => {
  const session = await import('/js/session.js');
  const s = await session.loadSession(sid);
  const stage = s.stages[s.stageIndex];
  const qs = await session.resolveQuestions(s, stage.questionIds);
  const q = qs[s.stageState?.[stage.id]?.index || 0] || qs[0];
  return { answer: q.answer, format: q.format, notes: (q.distractorNotes || []).filter(Boolean).length, stimulus: Boolean(q.passage || q.stimulus) };
}, id);

const phone = await newPage({ width: 390, height: 844 }, true);

console.log('\n== phone: tab bar ==');
await phone.goto(BASE + '/#/', { waitUntil: 'networkidle' });
await phone.waitForSelector('.today, .tasks, h1', { timeout: 10000 });
await phone.waitForTimeout(400);
await shot(phone, 'today');

await step('five tabs along the bottom: Today, Lessons, Practice, Review, More', async () => {
  const names = await tabs(phone);
  if (names.join(',') !== 'Today,Lessons,Practice,Review,More') throw new Error(names.join(','));
  const box = await phone.locator('#appnav').boundingBox();
  if (Math.abs(box.y + box.height - 844) > 1) throw new Error('tab bar ends at ' + (box.y + box.height));
  if (box.height > 72) throw new Error('tab bar is ' + box.height + 'px tall');
});
await step('tab bar stays put when the page scrolls', async () => {
  await phone.evaluate(() => window.scrollTo(0, 400));
  const box = await phone.locator('#appnav').boundingBox();
  if (Math.abs(box.y + box.height - 844) > 1) throw new Error('moved to ' + box.y);
  await phone.evaluate(() => window.scrollTo(0, 0));
});
await step('the top bar is one slim row, without the theme button', async () => {
  const h = (await phone.locator('#topbar').boundingBox()).height;
  if (h > 60) throw new Error('top bar is ' + h + 'px tall');
  if (await phone.locator('#themeBtn').isVisible()) throw new Error('theme button still in the top bar');
  if (!await phone.locator('#tutorBtn').isVisible()) throw new Error('no tutor button');
});
await step('Today is the current tab and nothing scrolls sideways', async () => {
  const current = (await phone.textContent('#appnav [aria-current="page"]')).trim();
  if (!current.startsWith('Today')) throw new Error('current = ' + current);
  const over = await overflow(phone);
  if (over > 0) throw new Error('overflows by ' + over + 'px');
});
await step('the end of the page is not hidden under the tab bar', async () => {
  await phone.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await phone.waitForTimeout(100);
  const gap = await phone.evaluate(() => {
    const page = document.querySelector('#view > *');
    const kids = [...page.querySelectorAll('*')].filter((n) => n.offsetHeight && !n.children.length);
    const last = Math.max(...kids.map((n) => n.getBoundingClientRect().bottom));
    return document.getElementById('appnav').getBoundingClientRect().top - last;
  });
  if (gap < 0) throw new Error('last line sits ' + -gap + 'px under the tab bar');
  await phone.evaluate(() => window.scrollTo(0, 0));
});
await step('tapping Lessons opens the lessons and marks the tab', async () => {
  await phone.tap('#appnav a[data-nav="learn"]');
  await phone.waitForFunction(() => location.hash === '#/learn');
  await phone.waitForTimeout(300);
  const current = (await phone.textContent('#appnav [aria-current="page"]')).trim();
  if (current !== 'Lessons') throw new Error('current = ' + current);
  const over = await overflow(phone);
  if (over > 0) throw new Error('lessons overflow by ' + over + 'px');
  await shot(phone, 'lessons');
});

console.log('\n== phone: More ==');
await step('More opens a sheet with Skills, Progress and the guide', async () => {
  await phone.tap('#moreBtn');
  await phone.waitForSelector('#moreSheet:not([hidden]) .moresheet__panel');
  if (await phone.getAttribute('#moreBtn', 'aria-expanded') !== 'true') throw new Error('aria-expanded not set');
  const links = await phone.locator('.moresheet__links a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  if (links.join(',') !== '#/skills,#/progress,#/guide') throw new Error(links.join(','));
  await shot(phone, 'more');
});
await step('a link in the sheet goes there, closes it, and More shows as current', async () => {
  await phone.tap('.moresheet__links a[href="#/skills"]');
  await phone.waitForFunction(() => location.hash === '#/skills');
  await phone.waitForTimeout(300);
  if (!await phone.locator('#moreSheet').isHidden()) throw new Error('sheet still open');
  if (!await phone.locator('#moreBtn.is-current').count()) throw new Error('More not marked');
  const h1 = await phone.textContent('h1');
  if (!h1.includes('Skills')) throw new Error('h1 = ' + h1);
});
await step('Escape and the dimmed backdrop both close the sheet', async () => {
  await phone.tap('#moreBtn');
  await phone.waitForSelector('#moreSheet:not([hidden])');
  await phone.keyboard.press('Escape');
  if (!await phone.locator('#moreSheet').isHidden()) throw new Error('Escape did not close it');
  const focused = await phone.evaluate(() => document.activeElement?.id);
  if (focused !== 'moreBtn') throw new Error('focus went to ' + focused);
  await phone.tap('#moreBtn');
  await phone.waitForSelector('#moreSheet:not([hidden])');
  await phone.mouse.click(195, 60);
  if (!await phone.locator('#moreSheet').isHidden()) throw new Error('backdrop did not close it');
});
await step('the test date can be set from More', async () => {
  await phone.tap('#moreBtn');
  await phone.waitForSelector('#moreDate');
  const d = new Date(Date.now() + 60 * 864e5);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  await phone.fill('#moreDate', iso);
  await phone.tap('.moresheet__date button');
  await phone.waitForSelector('.toast:has-text("Test date saved")', { timeout: 5000 });
  const saved = await phone.evaluate(async () => (await import('/js/srs.js')).getTestDate());
  const back = new Date(saved);
  if (back.getFullYear() !== d.getFullYear() || back.getMonth() !== d.getMonth() || back.getDate() !== d.getDate()) {
    throw new Error('saved ' + back.toDateString());
  }
});
await step('dark mode switches from More and is remembered', async () => {
  await phone.tap('#moreBtn');
  await phone.waitForSelector('#moreTheme');
  const before = await phone.getAttribute('html', 'data-theme');
  await phone.tap('#moreTheme');
  const after = await phone.getAttribute('html', 'data-theme');
  if (after === before) throw new Error('theme stayed ' + before);
  if (await phone.getAttribute('#moreTheme', 'aria-checked') !== String(after === 'dark')) throw new Error('switch state wrong');
  await shot(phone, 'more-dark');
  await phone.tap('#moreTheme');
  if (await phone.getAttribute('html', 'data-theme') !== before) throw new Error('did not switch back');
  await phone.keyboard.press('Escape');
});

console.log('\n== phone: an English quiz ==');
let quizId = null;
await step('the quiz hides the tab bar', async () => {
  quizId = await startEnglishQuiz(phone);
  if (await phone.locator('#appnav').isVisible()) throw new Error('tab bar visible in a quiz');
  await shot(phone, 'quiz');
});
await step('the first choice shows on the first screen', async () => {
  // Over several questions: most passages are short enough to fit with the choices.
  // About one in eight is not, and these six are drawn at random, so two may miss.
  const misses = [];
  for (let i = 0; i < 6; i++) {
    await phone.evaluate(() => window.scrollTo(0, 0));
    const r = await phone.evaluate(() => {
      const a = document.querySelector('.pane--right .choice');
      const bar = document.getElementById('bottombar');
      if (!a) return null;
      return { top: a.getBoundingClientRect().top, limit: bar.getBoundingClientRect().top };
    });
    if (r && r.top + 30 > r.limit) misses.push(Math.round(r.top + 30 - r.limit));
    const next = phone.locator('.bottombar__right button:last-child');
    if ((await next.textContent()).trim() !== 'Next') break;
    await next.tap();
    await phone.waitForTimeout(150);
  }
  if (misses.length > 2) throw new Error(`${misses.length} of 6 questions put choice A off screen (by ${misses.join(', ')}px)`);
});
await step('a wrong answer scrolls the short result card into view', async () => {
  // Back to a fresh question.
  quizId = await startEnglishQuiz(phone);
  const q = await currentQuestion(phone, quizId);
  if (q.format !== 'mc') throw new Error('first question is not multiple choice');
  const wrong = (q.answer + 1) % 4;
  await phone.locator('.pane--right .choice').nth(wrong).tap();
  await phone.waitForSelector('.feedback--compact', { timeout: 5000 });
  await phone.waitForTimeout(700);
  const r = await phone.evaluate(() => {
    const head = document.querySelector('.feedback--compact .feedback__head').getBoundingClientRect();
    const bar = document.getElementById('bottombar').getBoundingClientRect();
    return { headTop: head.top, headBottom: head.bottom, barTop: bar.top };
  });
  if (r.headTop < 40 || r.headBottom > r.barTop) throw new Error(JSON.stringify(r));
  const head = await phone.textContent('.feedback--compact .feedback__head');
  const key = 'ABCD'[q.answer];
  if (!head.includes(`The answer is ${key}.`)) throw new Error('head = ' + head);
  await shot(phone, 'result');
});
await step('the card leads with the notes on your choice and the key, the rest folded', async () => {
  const why = await phone.locator('.feedback__why').allTextContents();
  if (why.length !== 2) throw new Error(why.length + ' reasons shown');
  const folds = await phone.locator('.feedback__fold').evaluateAll((ds) => ds.map((d) => [d.querySelector('summary').textContent, d.open]));
  const names = folds.map(([t]) => t).join(',');
  if (names !== 'Full explanation,Choice by choice') throw new Error(names);
  if (folds.some(([, open]) => open)) throw new Error('a fold starts open');
  await phone.tap('.feedback__fold summary >> text=Full explanation');
  if (!await phone.locator('.feedback__fold[open] .explanation').isVisible()) throw new Error('explanation did not open');
});
await step('"Ask tutor why" opens the tutor with the question typed, not sent', async () => {
  const before = requests.length;
  await phone.tap('button:has-text("Ask tutor why")');
  await phone.waitForSelector('#tutorPanel:not([hidden])', { timeout: 5000 });
  await phone.waitForTimeout(300);
  const value = await phone.inputValue('#tutorPanel textarea');
  if (!/^Why is [A-D] the answer and not [A-D]\?$/.test(value)) throw new Error('typed: ' + value);
  const sent = requests.slice(before).filter((u) => u.includes('/api/tutor/chat'));
  if (sent.length) throw new Error('a message was sent');
  await shot(phone, 'tutor');
  await phone.keyboard.press('Escape');
});
await step('no sideways scrolling on the quiz or the result', async () => {
  const over = await overflow(phone);
  if (over > 0) throw new Error('overflows by ' + over + 'px');
});
await phone.evaluate(async (sid) => {
  const session = await import('/js/session.js');
  await session.abandonSession(await session.loadSession(sid));
}, quizId);

console.log('\n== PC window: unchanged ==');
const pc = await newPage({ width: 1280, height: 900 }, false);
await pc.goto(BASE + '/#/', { waitUntil: 'networkidle' });
await pc.waitForSelector('#appnav a', { timeout: 10000 });
await step('all seven links in the top bar, no More, no icons', async () => {
  const names = await tabs(pc);
  if (names.join(',') !== 'Today,Practice,Lessons,Review,Skills,Progress,Guide') throw new Error(names.join(','));
  const nav = await pc.locator('#appnav').boundingBox();
  const bar = await pc.locator('#topbar').boundingBox();
  if (nav.y > bar.y + bar.height) throw new Error('nav is below the top bar');
  if (await pc.locator('.appnav__icon').first().isVisible()) throw new Error('icons showing');
  if (!await pc.locator('#themeBtn').isVisible()) throw new Error('theme button missing');
});
await step('the full result card after an answer', async () => {
  const id = await startEnglishQuiz(pc);
  const q = await currentQuestion(pc, id);
  await pc.locator('.pane--right .choice').nth((q.answer + 1) % 4).click();
  await pc.waitForSelector('.feedback', { timeout: 5000 });
  if (await pc.locator('.feedback--compact').count()) throw new Error('compact card on a PC');
  const heads = await pc.locator('.feedback__h').allTextContents();
  if (!heads.includes('Explanation')) throw new Error(heads.join(','));
  const scrolled = await pc.evaluate(() => window.scrollY);
  if (scrolled !== 0) throw new Error('page scrolled to ' + scrolled);
});

const external = requests.filter((u) => !u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:'));
if (external.length) errors.push('external requests: ' + [...new Set(external)].join(', '));
else console.log('  ok   no external requests');

await browser.close();
console.log('\n' + (errors.length ? errors.length + ' FAILURES\n' + errors.join('\n') : 'ALL PHONE TESTS PASSED'));
process.exit(errors.length ? 1 : 0);
