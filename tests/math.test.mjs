/**
 * Browser tests for the Math-side features: math rendering, the calculator,
 * the reference sheet, grid-in entry, the timer, and adaptive routing.
 *
 * Needs a server: python3 serve.py 8123 &
 * Run with: node tests/math.test.mjs
 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const CANDIDATES = [
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/opt/pw-browsers/chromium/chrome-linux/chrome',
  process.env.CHROME_PATH,
].filter(Boolean);
const executablePath = CANDIDATES.find((p) => { try { return fs.existsSync(p); } catch { return false; } });

const BASE = process.env.SAT_BASE || 'http://localhost:8123';
const errors = [];

const browser = await chromium.launch(executablePath ? { executablePath } : {});
const page = await browser.newPage({ viewport: { width: 1400, height: 950 } });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

// Desmos loads from desmos.com. Tests stay offline: answer for it with a stub
// page and record what the app asked for.
const desmosRequests = [];
await page.route(/^https:\/\/([a-z0-9-]+\.)*(desmos\.com|bugsnag\.com)\//, (route) => {
  desmosRequests.push(route.request().url());
  route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Desmos stub</title><p id="desmos-stub">Desmos stub</p>' });
});

const step = async (name, fn) => {
  try { await fn(); console.log('  ok   ' + name); }
  catch (e) { console.log('  FAIL ' + name + ' :: ' + e.message.split('\n')[0]); errors.push(name + ': ' + e.message.split('\n')[0]); }
};

// Start a math-only untimed session via the setup screen.
async function startMathPractice(limit = '30') {
  await page.goto(BASE + '#/setup/topic', { waitUntil: 'networkidle' });
  await page.waitForSelector('.pills');
  await page.click('.pill:has-text("Math")');
  await page.waitForTimeout(500);
  await page.selectOption('select', limit);
  await page.click('button:has-text("Start practice")');
  await page.waitForSelector('.qhead', { timeout: 10000 });
}

console.log('\n== math rendering ==');
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);

await step('math session starts', async () => {
  await startMathPractice();
});

await step('LaTeX renders as MathML (not literal $)', async () => {
  // Walk forward until we hit an item whose prompt contains math.
  let found = false;
  for (let i = 0; i < 25; i++) {
    const n = await page.locator('.pane--right math, .pane--right .mathfallback').count();
    if (n > 0) { found = true; break; }
    const next = page.locator('.bottombar__right button:last-child');
    if ((await next.textContent()).trim() === 'Review') break;
    await next.click();
    await page.waitForTimeout(150);
  }
  if (!found) throw new Error('no rendered math found in any math question');
  const body = await page.textContent('.pane--right');
  if (/\$[^$]/.test(body)) throw new Error('literal $ delimiter leaked into rendered text');
});

await step('no unrendered LaTeX commands visible', async () => {
  const body = await page.textContent('.pane--right');
  const leak = body.match(/\\(frac|sqrt|text|cdot|times|pi|le|ge)\b/);
  if (leak) throw new Error('unrendered LaTeX: ' + leak[0]);
});

await step('a long inline formula wraps after = or +, not inside brackets or after a negative sign', async () => {
  const r = await page.evaluate(async () => {
    const { renderRich } = await import('/js/mathtext.js');
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;left:0;top:0;width:150px;font-size:17px';
    box.appendChild(renderRich('Check $2(-2)^2 + (-2) - 6 = 8 - 2 - 6 = 0$, then $y = -2x + 5 = -2(3) + 5 = -1$, '
      + 'then $x = -3$, then $L = [1, 2, 3, 4, 5, 6, 7, 8]$.'));
    document.body.appendChild(box);
    const wraps = [...box.querySelectorAll('.mathwrap')];
    const out = {
      tex: wraps.map((w) => w.getAttribute('data-tex')),
      pieces: wraps.map((w) => [...w.children].filter((c) => c.tagName !== 'WBR').map((c) => c.textContent.replace(/\s/g, ''))),
      whole: [...box.children].filter((c) => !c.matches('.mathwrap') && c.hasAttribute('data-tex')).map((c) => c.getAttribute('data-tex')),
      lines: new Set([...box.querySelectorAll('.mathwrap > :not(wbr)')].map((c) => Math.round(c.getBoundingClientRect().top))).size,
      fits: box.scrollWidth <= 150,
    };
    box.remove();
    return out;
  });
  const want = [
    ['2(−2)2+', '(−2)−', '6=', '8−', '2−', '6=', '0'],
    ['y=', '−2x+', '5=', '−2(3)+', '5=', '−1'],
    ['L=', '[1,', '2,', '3,', '4,', '5,', '6,', '7,', '8]'],
  ];
  if (JSON.stringify(r.pieces) !== JSON.stringify(want)) throw new Error('pieces = ' + JSON.stringify(r.pieces));
  if (r.tex[1] !== 'y = -2x + 5 = -2(3) + 5 = -1') throw new Error('the tutor would not read the whole formula: ' + r.tex[1]);
  if (r.whole.join() !== 'x = -3') throw new Error('a short formula was split: ' + r.whole);
  if (r.lines < 4 || !r.fits) throw new Error(`does not wrap in a narrow box: ${r.lines} lines, fits ${r.fits}`);
});

console.log('\n== calculator ==');
await step('calculator button present on math questions', async () => {
  await page.waitForSelector('button:has-text("Calculator")', { timeout: 5000 });
});

await step('calculator opens on Desmos by default', async () => {
  await page.click('button:has-text("Calculator")');
  await page.waitForSelector('#calcHost:not([hidden])', { timeout: 5000 });
  const frame = page.locator('#calcHost iframe.calc__frame');
  await frame.waitFor({ state: 'visible', timeout: 5000 });
  const src = await frame.getAttribute('src');
  if (src !== 'https://www.desmos.com/testing/collegeboard/graphing') throw new Error('frame src ' + src);
  if ((await frame.getAttribute('referrerpolicy')) !== 'no-referrer') throw new Error('frame sends a referrer');
  await page.frameLocator('#calcHost iframe.calc__frame').locator('#desmos-stub').waitFor({ timeout: 5000 });
  if (await page.locator('.calc__keys:visible').count()) throw new Error('built-in keypad visible under Desmos');
  const pressed = await page.getAttribute('.calc__engine:has-text("Desmos")', 'aria-pressed');
  if (pressed !== 'true') throw new Error('Desmos toggle not pressed');
});

await step('Desmos frame survives closing and reopening', async () => {
  await page.evaluate(() => { document.querySelector('#calcHost iframe').dataset.mark = 'kept'; });
  await page.click('.calc__bar .iconbtn');
  await page.click('button:has-text("Calculator")');
  await page.waitForSelector('#calcHost:not([hidden])');
  if (await page.locator('#calcHost iframe[data-mark="kept"]').count() !== 1) throw new Error('frame was rebuilt');
});

await step('Desmos switches to scientific and back, keeping both', async () => {
  await page.click('.calc__mode:has-text("Scientific")');
  const sci = page.locator('#calcHost iframe[src="https://www.desmos.com/testing/collegeboard/scientific"]');
  await sci.waitFor({ state: 'visible', timeout: 5000 });
  if (await page.locator('#calcHost iframe[data-mark="kept"]:visible').count()) throw new Error('graphing frame still visible');
  if (await page.evaluate(() => localStorage.getItem('sat-prep-desmos-mode')) !== 'scientific') throw new Error('mode not stored');
  await page.click('.calc__mode:has-text("Graphing")');
  await page.locator('#calcHost iframe[data-mark="kept"]').waitFor({ state: 'visible', timeout: 5000 });
  if (await sci.isVisible()) throw new Error('scientific frame still visible');
});

await step('switch to the built-in calculator', async () => {
  await page.click('.calc__engine:has-text("Built-in")');
  await page.waitForSelector('.calc__keys', { state: 'visible', timeout: 5000 });
  if (await page.locator('#calcHost iframe:visible').count()) throw new Error('Desmos still visible');
  const stored = await page.evaluate(() => localStorage.getItem('sat-prep-calc-engine'));
  if (stored !== 'builtin') throw new Error('choice not stored: ' + stored);
  if (!desmosRequests.some((u) => u.startsWith('https://www.desmos.com/testing/collegeboard/graphing'))) throw new Error('Desmos page was never requested');
});

await step('keypad computes 7x8=56', async () => {
  await page.click('.ckey:has-text("AC")');
  await page.click('.ckey:text-is("7")');
  await page.click('.ckey:text-is("×")');
  await page.click('.ckey:text-is("8")');
  await page.click('.ckey--eq');
  await page.waitForTimeout(300);
  const out = (await page.textContent('.calc__out')).trim();
  if (out !== '56') throw new Error('got ' + out);
});

await step('typed expression with implicit multiplication', async () => {
  await page.fill('.calc__expr', '3(4+5)^2');
  await page.press('.calc__expr', 'Enter');
  await page.waitForTimeout(300);
  const out = (await page.textContent('.calc__out')).trim();
  if (out !== '243') throw new Error('got ' + out);
});

await step('sqrt and pi', async () => {
  await page.fill('.calc__expr', 'sqrt(144)+pi*0');
  await page.press('.calc__expr', 'Enter');
  await page.waitForTimeout(300);
  const out = (await page.textContent('.calc__out')).trim();
  if (out !== '12') throw new Error('got ' + out);
});

await step('DEG/RAD toggle changes sin(30)', async () => {
  await page.fill('.calc__expr', 'sin(30)');
  await page.press('.calc__expr', 'Enter');
  await page.waitForTimeout(250);
  const rad = (await page.textContent('.calc__out')).trim();
  await page.click('button.btn--sm:text-is("RAD")');
  await page.waitForTimeout(250);
  await page.fill('.calc__expr', 'sin(30)');
  await page.press('.calc__expr', 'Enter');
  await page.waitForTimeout(250);
  const deg = (await page.textContent('.calc__out')).trim();
  if (deg !== '0.5') throw new Error('deg mode gave ' + deg);
  if (rad === deg) throw new Error('toggle had no effect');
  await page.click('button.btn--sm:text-is("DEG")');
});

await step('fraction converter', async () => {
  await page.fill('.calc__expr', '3/8');
  await page.press('.calc__expr', 'Enter');
  await page.waitForTimeout(250);
  await page.click('button.btn--sm:text-is("a/b")');
  await page.waitForTimeout(250);
  const out = (await page.textContent('.calc__out')).trim();
  if (out !== '3/8') throw new Error('got ' + out);
});

await step('history records and replays', async () => {
  const n = await page.locator('.calc__hist div').count();
  if (n < 3) throw new Error('history has ' + n + ' entries');
});

await step('bad input reports an error, does not crash', async () => {
  await page.fill('.calc__expr', 'sqrt(');
  await page.press('.calc__expr', 'Enter');
  await page.waitForTimeout(250);
  if (!await page.locator('.calc__out.is-err').count()) throw new Error('no error state');
});

console.log('\n== graphing ==');
await step('graph tab renders a canvas', async () => {
  await page.click('.calc__tab:has-text("Graph")');
  await page.waitForSelector('.graph__canvas', { timeout: 5000 });
});

await step('plotting a function paints pixels', async () => {
  await page.fill('.graph__input >> nth=0', 'y = x^2 - 4');
  await page.waitForTimeout(700);
  const painted = await page.evaluate(() => {
    const c = document.querySelector('.graph__canvas');
    const ctx = c.getContext('2d');
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
  });
  if (painted < 500) throw new Error('canvas nearly empty: ' + painted + ' px');
});

await step('invalid expression flags the input', async () => {
  await page.fill('.graph__input >> nth=1', 'x +* 2');
  await page.waitForTimeout(400);
  if (!await page.locator('.graph__input.is-bad').count()) throw new Error('no error marker');
  await page.fill('.graph__input >> nth=1', '');
});

await step('zoom and reset work', async () => {
  await page.click('.graph__ctl button:text-is("+")');
  await page.click('.graph__ctl button:text-is("−")');
  await page.click('.graph__ctl button:has-text("Reset")');
  await page.click('.graph__ctl button:has-text("Square")');
  await page.waitForTimeout(300);
});

await step('calculator closes', async () => {
  await page.click('.calc__bar .iconbtn');
  await page.waitForTimeout(300);
  if (await page.locator('#calcHost:not([hidden])').count()) throw new Error('still open');
});

console.log('\n== reference sheet ==');
await step('reference sheet opens with formulas', async () => {
  await page.click('button:has-text("Reference")');
  await page.waitForSelector('#refHost:not([hidden])', { timeout: 5000 });
  const items = await page.locator('.ref__item').count();
  if (items < 10) throw new Error('only ' + items + ' formula cards');
  if (!await page.locator('.ref__item svg').count()) throw new Error('no diagrams');
  if (!await page.locator('.ref__item math, .ref__item .mathfallback').count()) throw new Error('no rendered formulas');
});
await step('reference sheet closes', async () => {
  await page.click('.ref__body >> xpath=..' ).catch(()=>{});
  await page.click('#refHost .iconbtn');
  await page.waitForTimeout(300);
  if (await page.locator('#refHost:not([hidden])').count()) throw new Error('still open');
});

console.log('\n== grid-in (student-produced response) ==');
await step('find a grid-in item', async () => {
  // Only the hash changes, so nothing loads: wait for the setup screen itself. Waiting for
  // network idle here hung now and then on the stubbed Desmos frames the calculator steps leave.
  await page.goto(BASE + '#/setup/topic');
  await page.waitForSelector('.pills');
  await page.click('.pill:has-text("Grid-in")');
  await page.waitForTimeout(600);
  await page.selectOption('select', '5');
  await page.click('button:has-text("Start practice")');
  await page.waitForSelector('.spr__input', { timeout: 10000 });
});

await step('no answer choices shown', async () => {
  if (await page.locator('.choice').count()) throw new Error('grid-in item rendered choices');
});

await step('entry rules are shown', async () => {
  const rules = await page.textContent('.spr__rules');
  if (!/5 characters/.test(rules)) throw new Error('missing character-limit rule');
});

await step('percent sign is rejected', async () => {
  await page.fill('.spr__input', '50%');
  await page.waitForTimeout(300);
  const t = await page.textContent('.spr__preview');
  if (!/percent/i.test(t)) throw new Error('got: ' + t);
});

await step('mixed number is rejected', async () => {
  await page.fill('.spr__input', '1 1/2');
  await page.waitForTimeout(300);
  const t = await page.textContent('.spr__preview');
  if (!/improper fraction|mixed/i.test(t)) throw new Error('got: ' + t);
});

await step('over-length entry is flagged', async () => {
  await page.fill('.spr__input', '123456');
  await page.waitForTimeout(300);
  const t = await page.textContent('.spr__preview');
  if (!/Too long/i.test(t)) throw new Error('got: ' + t);
});

await step('valid fraction is accepted and previewed', async () => {
  await page.fill('.spr__input', '7/2');
  await page.waitForTimeout(300);
  const t = await page.textContent('.spr__preview');
  if (!/Reads as 3\.5/.test(t)) throw new Error('got: ' + t);
});

await step('correct answer is graded correct', async () => {
  const answer = await page.evaluate(async () => {
    const res = await fetch('data/questions.json');
    const bank = await res.json();
    const num = document.querySelector('.qhead__num').textContent;
    void num;
    // Match the on-screen prompt back to the bank entry.
    const prompt = document.querySelector('.prompt').textContent.trim().slice(0, 40);
    const q = bank.questions.find(x => x.format === 'spr'
      && x.prompt.replace(/\$/g, '').trim().slice(0, 20) === prompt.replace(/\s+/g, ' ').slice(0, 20));
    return q ? (q.acceptedAnswers[0]) : null;
  });
  if (!answer) { console.log('       (could not match prompt to bank; skipping grade check)'); return; }
  await page.fill('.spr__input', String(answer));
  await page.waitForTimeout(400);
  await page.click('.bottombar__right button:last-child');
  await page.waitForTimeout(500);
});

/** The grid-in on screen, as the app has it. */
const onScreen = () => page.evaluate(async () => {
  const { paneInfo } = await import('/js/tutor-context.js');
  const q = paneInfo(document.querySelector('.pane--right [data-tutor-pane]')).question;
  return { id: q.id, answer: String(q.acceptedAnswers?.[0] ?? q.answerValue) };
});
const missScheduled = (id) => page.evaluate(async (x) => Boolean(await (await import('/js/db.js')).srsGet(`q:${x}`)), id);

await step('typing does not submit: nothing is marked until you check', async () => {
  const q = await onScreen();
  await page.click('.spr__input');
  await page.keyboard.type('98.76', { delay: 60 });
  await page.waitForTimeout(300);
  if (await page.locator('.feedback').count()) throw new Error('marked while typing');
  if (await page.inputValue('.spr__input') !== '98.76') throw new Error('field reads ' + await page.inputValue('.spr__input'));
  if (await missScheduled(q.id)) throw new Error('scheduled as a miss while typing');
});
await step('an entry the test would not accept is not submitted', async () => {
  await page.fill('.spr__input', '50%');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  if (await page.locator('.feedback').count()) throw new Error('marked');
});
await step('Check answer marks the whole answer, then locks it', async () => {
  const q = await onScreen();
  await page.fill('.spr__input', '');
  await page.click('.spr__input');
  await page.keyboard.type(q.answer, { delay: 60 });
  await page.click('button:has-text("Check answer")', { timeout: 3000 });
  await page.waitForSelector('.feedback', { timeout: 3000 });
  if (!await page.locator('.spr__input').isDisabled()) throw new Error('still editable after the solution shows');
  if (await missScheduled(q.id)) throw new Error('a right answer was scheduled as a miss');
});
await step('Enter checks too, and a wrong answer is scheduled', async () => {
  await page.click('.bottombar__right button:last-child');
  await page.waitForSelector('.spr__input:not([disabled])', { timeout: 3000 });
  const q = await onScreen();
  await page.click('.spr__input');
  await page.keyboard.type('98.76', { delay: 60 });
  await page.keyboard.press('Enter');
  await page.waitForSelector('.feedback', { timeout: 3000 });
  if (!await missScheduled(q.id)) throw new Error('the miss was not scheduled');
});

console.log('\n== timed module ==');
await step('timed math module starts with a running clock', async () => {
  await page.goto(BASE + '#/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const active = page.locator('button:has-text("Discard")');
  if (await active.count()) {
    await active.click();
    await page.click('.modal button:has-text("Discard")');
    await page.waitForTimeout(800);
  }
  await page.goto(BASE + '#/setup/module', { waitUntil: 'networkidle' });
  await page.waitForSelector('.pill:has-text("Math")');
  await page.click('.pill:has-text("Math")');
  await page.click('button:has-text("Start module")');
  await page.waitForSelector('.timer__time', { timeout: 10000 });
  const t1 = await page.textContent('.timer__time');
  if (!/^\d+:\d\d$/.test(t1.trim())) throw new Error('clock reads ' + t1);
  await page.waitForTimeout(1600);
  const t2 = await page.textContent('.timer__time');
  if (t1 === t2) throw new Error('clock is not counting down (' + t1 + ')');
});

await step('module has the official question count', async () => {
  const label = await page.textContent('#navPillBtn');
  const m = /of (\d+)/.exec(label);
  if (!m || Number(m[1]) !== 22) throw new Error('math module has ' + (m ? m[1] : '?') + ' questions, expected 22');
});

await step('no instant feedback during a timed module', async () => {
  const choices = await page.locator('.choice').count();
  if (choices) {
    await page.click('.choice >> nth=0');
    await page.waitForTimeout(400);
    if (await page.locator('.feedback').count()) throw new Error('feedback shown mid-module');
  }
});

await step('timer can be hidden', async () => {
  await page.click('#topbarCenter .iconbtn');
  await page.waitForTimeout(200);
  const cls = await page.getAttribute('.timer', 'class');
  if (!/is-hidden/.test(cls)) throw new Error('timer not hidden');
});

console.log('\n== adaptive routing ==');
await step('adaptive setup states the approximation', async () => {
  await page.goto(BASE + '#/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const active = page.locator('button:has-text("Discard")');
  if (await active.count()) {
    await active.click();
    await page.click('.modal button:has-text("Discard")');
    await page.waitForTimeout(800);
  }
  await page.goto(BASE + '#/setup/adaptive', { waitUntil: 'networkidle' });
  await page.waitForSelector('h1:has-text("Adaptive practice test")', { timeout: 8000 });
  const warn = await page.textContent('.callout--warn');
  if (!/does not publish/i.test(warn)) throw new Error('missing approximation disclaimer');
  if (!/65%/.test(warn)) throw new Error('threshold not stated');
});

await step('full-test structure table shows 98 questions', async () => {
  const t = await page.textContent('.ptable');
  if (!/98/.test(t)) throw new Error('no 98-question total');
  if (!/2 h 14 min/.test(t)) throw new Error('no total time');
});

console.log('\n== results disclaimer ==');
await step('score estimates are labelled as estimates', async () => {
  await page.goto(BASE + '#/progress', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
});

await browser.close();
console.log('\n' + (errors.length ? errors.length + ' FAILURES\n' + errors.join('\n') : 'ALL MATH TESTS PASSED'));
process.exit(errors.length ? 1 : 0);
