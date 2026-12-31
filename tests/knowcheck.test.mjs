/**
 * Browser test: the "What do I know?" test, from the Practice page to the
 * list of what you know, on a PC and on a phone.
 *
 *   node tests/knowcheck.test.mjs      (needs serve.py running; SAT_BASE to override)
 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const executablePath = [
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/opt/pw-browsers/chromium/chrome-linux/chrome',
  process.env.CHROME_PATH,
].filter(Boolean).find((p) => fs.existsSync(p));
const BASE = process.env.SAT_BASE || 'http://localhost:8123';
const SHOTS = process.env.SHOTS;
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
const shot = async (name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
const open = async (hash) => {
  await page.goto(`${BASE}/${hash}`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
};

const rate = (name) => page.locator('.knew').getByRole('button', { name });
const next = () => page.locator('#bottombar .btn--primary').click();
const at = () => page.locator('#navPillBtn').textContent();
const reach = (n) => page.waitForFunction((k) => document.getElementById('navPillBtn')?.textContent.startsWith(`Question ${k} `), n);
/** The question on screen, with its answer. */
const current = () => page.evaluate(async () => {
  const session = await import('/js/session.js');
  const s = await session.loadSession(location.hash.split('/').pop());
  const stage = s.stages[0];
  const n = Number(/Question (\d+)/.exec(document.getElementById('navPillBtn').textContent)[1]) - 1;
  const [q] = await session.resolveQuestions(s, [stage.questionIds[n]]);
  return { id: q.id, format: q.format, answer: q.answer, accepted: q.acceptedAnswers, skill: q.skill, title: (await import('/js/views/learn.js')).findLesson((await import('/js/taught.js')).lessonsForQuestion(q)[0]).title, response: s.responses[q.id] || null };
});
const answer = async (right) => {
  const q = await current();
  if (q.format === 'mc') await page.locator('.choice').nth(right ? q.answer : (q.answer + 1) % 4).click();
  else await page.locator('.pane--right input').first().fill(right ? q.accepted[0] : '98765');
  await page.waitForFunction(() => !document.querySelector('.knew button').disabled);
  return q;
};
const start = async (which) => {
  await open('#/setup/check');
  await page.getByRole('button', { name: which }).click();
  await page.waitForSelector('.knew');
};

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.evaluate(async () => { await (await import('/js/db.js')).resetProgress(); });

console.log('\n== starting ==');
await step('Practice lists it and opens its start page', async () => {
  await open('#/modes');
  await page.locator('.mode', { hasText: 'What do I know?' }).click();
  await page.waitForURL(/setup\/check/);
  want(/not been taught/.test(await page.locator('#view, main').first().innerText()), 'does not say it covers untaught skills');
  await shot('start');
});
await step('the whole test is one question of each of the 111 types', async () => {
  await start(/Everything/);
  const types = await page.evaluate(async () => {
    const session = await import('/js/session.js');
    const { lessonsForQuestion } = await import('/js/taught.js');
    const s = await session.loadSession(location.hash.split('/').pop());
    return (await session.resolveQuestions(s, s.stages[0].questionIds)).map((q) => lessonsForQuestion(q).join());
  });
  want(types.length === 111 && new Set(types).size === 111, `${types.length} questions, ${new Set(types).size} types`);
  await page.locator('#navPillBtn').click();
  const box = await page.locator('.navpop').boundingBox();
  want(box.y >= 0 && box.y + box.height <= 900, 'the question list runs off the screen ' + JSON.stringify(box));
  await shot('nav');
  await page.keyboard.press('Escape'); await page.locator('#navPillBtn').click();
});

console.log('\n== rating ==');
await step('1 to 5 and "Just guessed" wait for an answer; "I don\'t know" does not', async () => {
  want(await page.locator('.knew button').count() === 7, 'not seven buttons');
  for (const n of ['1', '5', 'Just guessed']) want(await rate(n).isDisabled(), `${n} is on before answering`);
  want(await rate(/don.t know/).isEnabled(), "I don't know is off");
});
await step('Next stays put until it is rated', async () => {
  await next();
  want(/Question 1 /.test(await at()), await at());
  await page.keyboard.press('ArrowRight');
  want(/Question 1 /.test(await at()), 'the arrow key skipped it');
});
let sure;
await step('answering shows nothing about right or wrong, and turns the ratings on', async () => {
  sure = await answer(false);
  await rate('5').click();
  want(await rate('5').getAttribute('aria-pressed') === 'true', '5 is not marked');
  want(await page.locator('.feedback, .choice.is-wrong, .choice.is-correct').count() === 0, 'gave the answer away');
  want((await current()).response.knew === 5, 'not saved');
  await shot('rated');
});
await step("I don't know clears the answer; answering clears it again", async () => {
  await rate(/don.t know/).click();
  let q = await current();
  want(q.response.knew === 'none' && q.response.value === null, JSON.stringify(q.response));
  await answer(false);
  q = await current();
  want(!q.response.knew && q.response.value !== null, JSON.stringify(q.response));
  await rate('5').click();
  await next();
  await reach(2);
});
const did = {};
await step('answer the next three: known, guessed right, no idea', async () => {
  did.known = await answer(true); await rate('4').click(); await next(); await reach(3);
  did.guessed = await answer(true); await rate('Just guessed').click(); await next(); await reach(4);
  did.none = await current(); await rate(/don.t know/).click(); await next(); await reach(5);
});

console.log('\n== leaving and coming back ==');
await step('another quiz does not close it, and the start page offers to resume', async () => {
  const id = page.url().split('/').pop();
  await page.evaluate(async () => {
    const { launch } = await import('/js/views/launch.js');
    const session = await import('/js/session.js');
    let other;
    await launch({ navigate: (h) => { other = h.split('/').pop(); } }, { mode: 'topic', limit: 2 });
    await session.abandonSession(await session.loadSession(other));
  });
  await open('#/setup/check');
  await page.getByRole('button', { name: 'Resume' }).click();
  await page.waitForSelector('.knew');
  want(page.url().endsWith(id), 'a different test');
  want(/Question 5 /.test(await at()), await at());
});

console.log('\n== results ==');
await step('results sort the skills into groups', async () => {
  await page.locator('#navPillBtn').click();
  await page.getByRole('button', { name: 'Go to Review Page' }).click();
  await page.getByRole('button', { name: /Finish/ }).click();
  await page.locator('#modalHost .btn--primary').click();
  await page.waitForURL(/results/);
  await page.waitForSelector('.knowgroup');
  const group = async (g) => page.locator(`.knowgroup[data-group="${g}"]`).innerText();
  want((await group('know')).includes(did.known.title), 'known');
  const dont = await group('dont');
  for (const q of [sure, did.guessed, did.none]) want(dont.includes(q.title), `missing from don't know: ${q.title}`);
  want(dont.indexOf(sure.title) < dont.indexOf(did.none.title), 'the one you were sure of is not first');
  want(await page.locator('.knowgroup[data-group="dont"] a[href^="#/learn/"]').count() >= 3, 'no lesson links');
  want(await page.locator('.knowgroup[data-group="skipped"] li').count() === 107, 'not checked');
  await shot('results');
});
await step('it is saved the right way for levels and review', async () => {
  const saved = await page.evaluate(async () => {
    const db = await import('/js/db.js');
    return { results: (await db.getSession(location.hash.split('/').pop())).results, attempts: (await db.allAttempts()).filter((a) => a.mode === 'check'), srs: (await db.srsAll()).map((i) => i.ref) };
  });
  const a = (q) => saved.attempts.find((x) => x.questionId === q.id);
  want(saved.attempts.length === 111, `${saved.attempts.length} attempts`);
  want(saved.results.answered === 4 && saved.results.accuracy === 0.5, "accuracy leaves out don't know: " + JSON.stringify(saved.results));
  want(a(did.guessed).guessed && a(did.guessed).correct, 'guess');
  want(a(did.none).answered && !a(did.none).correct, "don't know should count as a miss");
  want(saved.attempts.filter((x) => x.answered).length === 4, 'the unopened ones should be blank');
  for (const q of [sure, did.guessed, did.none]) want(saved.srs.includes(q.id), `${q.id} not scheduled`);
  want(!saved.srs.includes(did.known.id), 'a known one was scheduled');
});

console.log('\n== what it changes ==');
await step('today is rebuilt around what you missed, and known types join the quizzes', async () => {
  const made = await page.evaluate(async () => {
    const db = await import('/js/db.js');
    const session = await import('/js/session.js');
    const { lessonsForQuestion } = await import('/js/taught.js');
    const { knownNow, checkNow, courseLessons } = await import('/js/views/learn.js');
    // A finished test: everything known in Math but the last type.
    const last = courseLessons().filter((l) => l.section === 'math' && l.kind !== 'basics').at(-1).id;
    const s = await session.createSession({ mode: 'check' });
    const qs = await session.resolveQuestions(s, s.stages[0].questionIds);
    await db.recordAttempts(qs.map((q) => {
      const known = lessonsForQuestion(q)[0] !== last;
      return { sessionId: s.id, questionId: q.id, section: q.section, skill: q.skill, domain: q.domain, difficulty: q.difficulty, mode: 'check', answered: true, correct: known, knew: known ? 5 : 'none', guessed: false, ts: Date.now() };
    }));
    await session.abandonSession(s);
    const check = await checkNow();
    const quiz = await session.createSession({ mode: 'mixed', skills: ['Circles', 'Percentages', 'Linear functions', 'Area and volume'], limit: 12, known: await knownNow(), weak: [], warm: [...check.passed] });
    const asked = (await session.resolveQuestions(quiz, quiz.stages[0].questionIds)).map(lessonsForQuestion);
    await session.abandonSession(quiz);
    return { last, asked, passed: [...check.passed] };
  });
  want(made.asked.length === 12, `${made.asked.length} questions`);
  want(!made.asked.flat().includes(made.last), 'asked about the missed type before its lesson');
  want(made.asked.filter((ids) => ids.every((id) => made.passed.includes(id))).length >= 3, 'too few on what you know');
  await open('#/');
  await page.waitForSelector('.hour');
  const plan = await page.evaluate(async () => (await import('/js/db.js')).getMeta('hourPlan'));
  want(plan.slots[0].id === made.last, `today teaches ${plan.slots[0].id}`);
  want(/What do I know/.test(await page.locator('.hourintro').innerText()), 'does not say why');
  await shot('today');
  // Once a lesson is under way, a new test must not swap the plan.
  const after = await page.evaluate(async (id) => {
    const hour = await import('/js/hour.js');
    const { courseLessons } = await import('/js/views/learn.js');
    const { skillStats } = await import('/js/mastery.js');
    await hour.noteLearned(id);
    const p = await hour.todaysPlan({ stats: skillStats([]), lessons: courseLessons(), solved: new Set(), check: { ts: Date.now() + 1e6, passed: new Set(), verdicts: new Map() } });
    return p.slots[0].id;
  }, made.last);
  want(after === made.last, 'the plan changed after a lesson was started');
});

console.log('\n== typed answers ==');
await step('a typed answer turns the ratings on without losing your place', async () => {
  await start(/Math only/);
  let q = await current();
  for (let i = 0; i < 79 && q.format !== 'spr'; i += 1) { await rate(/don.t know/).click(); await next(); await reach(i + 2); q = await current(); }
  if (q.format !== 'spr') { console.log('       (no typed question this time)'); return; }
  const box = page.locator('.pane--right input').first();
  await box.click();
  await page.keyboard.type('12');
  want(await box.inputValue() === '12', 'lost what was typed');
  await rate('2').click();
  want(await page.locator('.pane--right input').first().inputValue() === '12', 'the rating cleared the answer');
  want((await current()).response.knew === 2, 'not saved');
});

console.log('\n== phone ==');
await step('buttons fit, are big enough, and stay on screen after answering', async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(/Reading and Writing only/);
  await page.locator('#navPillBtn').click();
  const nav = await page.locator('.navpop').boundingBox();
  want(nav.y >= 0 && nav.y + nav.height <= 844, 'the question list runs off the phone ' + JSON.stringify(nav));
  await page.locator('#navPillBtn').click();
  await page.locator('.choice').nth(3).click();
  await page.waitForTimeout(200);
  const view = await page.evaluate(() => {
    const bar = document.getElementById('bottombar').getBoundingClientRect().top;
    const boxes = [...document.querySelectorAll('.knew button')].map((b) => b.getBoundingClientRect());
    return { wide: document.documentElement.scrollWidth, small: boxes.filter((b) => b.height < 44).length,
      right: Math.max(...boxes.map((b) => b.right)), top: Math.min(...boxes.map((b) => b.top)), bottom: Math.max(...boxes.map((b) => b.bottom)), bar };
  });
  want(view.wide <= 390 && view.right <= 390, 'too wide ' + JSON.stringify(view));
  want(view.small === 0, 'buttons under 44px');
  want(view.top >= 0 && view.bottom <= view.bar, 'ratings are off screen ' + JSON.stringify(view));
  await shot('phone');
});

await browser.close();
console.log(errors.length ? `\n${errors.length} problem(s):\n` + errors.join('\n') : '\nAll good.');
process.exit(errors.length ? 1 : 0);
