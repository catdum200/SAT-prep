import { chromium } from 'playwright';
import fs from 'node:fs';
import { BASICS } from '../js/basics/index.js';

// Use the browser already on the machine rather than downloading one.
const CANDIDATES = [
  '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  '/opt/pw-browsers/chromium/chrome-linux/chrome',
  process.env.CHROME_PATH,
].filter(Boolean);
const executablePath = CANDIDATES.find((p) => { try { return fs.existsSync(p); } catch { return false; } });

const BASE = process.env.SAT_BASE || 'http://localhost:8123';
const errors = [];
const requests = [];

const browser = await chromium.launch(executablePath ? { executablePath } : {});
const page = await browser.newPage();

page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('request', r => requests.push(r.url()));

const step = async (name, fn) => {
  try { await fn(); console.log('  ok   ' + name); }
  catch (e) { console.log('  FAIL ' + name + ' :: ' + e.message); errors.push(name + ': ' + e.message); }
};

console.log('\n== boot ==');
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);

await step('today renders with a plan', async () => {
  await page.waitForSelector('h1:has-text("Today")', { timeout: 8000 });
  const n = await page.locator('.tasks .task').count();
  if (n < 3) throw new Error('only ' + n + ' tasks');
});
await step('main navigation marks the current page', async () => {
  const links = await page.locator('#appnav a').count();
  if (links !== 7) throw new Error(links + ' nav links');
  const current = (await page.textContent('#appnav [aria-current="page"]')).trim();
  if (!current.startsWith('Today')) throw new Error('current = ' + current);
});
await step('practice page renders', async () => {
  await page.click('#appnav a:has-text("Practice")');
  await page.waitForSelector('h1:has-text("Practice")', { timeout: 8000 });
});
await step('bank stats match the shipped bank', async () => {
  // Read the expected size from the bank itself; hardcoding it goes stale
  // every time a question is added.
  const expected = await page.evaluate(async () => {
    const res = await fetch('data/questions.json');
    const bank = await res.json();
    return String(bank.questions.length);
  });
  const t = (await page.textContent('.stat__value')).trim();
  if (t !== expected) throw new Error(`total tile = ${t}, bank has ${expected}`);
});
await step('mode cards present', async () => {
  const n = await page.locator('.mode').count();
  if (n < 4) throw new Error('only ' + n + ' mode cards');
});

console.log('\n== untimed topic practice ==');
await step('open topic setup', async () => {
  await page.click('button.mode:has-text("Untimed practice by topic")');
  await page.waitForSelector('h1:has-text("Untimed practice by topic")');
});
await step('filter count shown', async () => {
  await page.waitForSelector('.stat__sub:has-text("match these filters")', { timeout: 5000 });
});
await step('format filter narrows the set', async () => {
  // The steps below use answer choices and strikethrough, so pin the set to
  // multiple choice; otherwise a grid-in can come up first at random.
  await page.click('button.pill:has-text("Multiple choice")');
  await page.waitForSelector('button.pill[aria-pressed="true"]:has-text("Multiple choice")', { timeout: 3000 });
});
await step('start practice', async () => {
  await page.click('button:has-text("Start practice")');
  await page.waitForSelector('.qhead', { timeout: 8000 });
});
await step('navigation is hidden during a test', async () => {
  if (await page.locator('#appnav').isVisible()) throw new Error('nav visible on the test screen');
});
await step('layout matches whether the question has a stimulus', async () => {
  // R&W items carry a passage and use the split pane; most math items have no
  // stimulus and correctly render single-pane. The invariant is that the two
  // agree - a left pane exists exactly when there is something to put in it.
  const single = (await page.locator('.test__body--single').count()) > 0;
  const leftPane = (await page.locator('.pane--left').count()) > 0;
  if (single && leftPane) throw new Error('single-pane layout still rendered a left pane');
  if (!single && !leftPane) throw new Error('split layout with no left pane');
  if (leftPane) {
    const content = await page.locator(
      '.pane--left .stimulus, .pane--left .notes-list, .pane--left .dtable, .pane--left .figure-wrap',
    ).count();
    if (!content) throw new Error('left pane rendered but empty');
  }
});
await step('answer control matches the question format', async () => {
  const choices = await page.locator('.choice').count();
  const spr = await page.locator('.spr__input').count();
  if (spr) {
    if (choices) throw new Error('grid-in item also rendered choices');
  } else if (choices !== 4) {
    throw new Error('multiple choice rendered ' + choices + ' choices');
  }
});
await step('answer gives instant feedback + explanation', async () => {
  await page.click('.choice >> nth=0');
  await page.waitForSelector('.feedback', { timeout: 5000 });
  const exp = await page.textContent('.explanation');
  if (!exp || exp.length < 40) throw new Error('explanation too short: ' + exp);
  if (!await page.locator('.choice.is-correct').count()) throw new Error('no correct choice marked');
});
await step('choice-by-choice notes render', async () => {
  const n = await page.locator('.dnotes li').count();
  if (n !== 4) throw new Error('got ' + n + ' distractor notes');
});
await step('strikethrough tool works', async () => {
  await page.click('.strikebtn >> nth=3');
  await page.waitForTimeout(200);
  if (!await page.locator('.choice.is-struck').count()) throw new Error('strike not applied');
});
await step('mark for review works', async () => {
  await page.click('.flagbtn');
  await page.waitForTimeout(200);
  const pressed = await page.getAttribute('.flagbtn', 'aria-pressed');
  if (pressed !== 'true') throw new Error('flag not set');
});
await step('navigator opens', async () => {
  await page.click('#navPillBtn');
  await page.waitForSelector('.navpop', { timeout: 3000 });
  const cells = await page.locator('.navcell').count();
  if (cells < 5) throw new Error('nav grid empty: ' + cells);
  if (!await page.locator('.navcell.is-flagged').count()) throw new Error('flag not shown in navigator');
  await page.keyboard.press('Escape');
  await page.click('body', { position: { x: 5, y: 300 } });
});
await step('next advances', async () => {
  await page.click('button:has-text("Next")');
  await page.waitForTimeout(400);
  const t = await page.textContent('#navPillBtn');
  if (!/Question 2 of/.test(t)) throw new Error('did not advance: ' + t);
});
await step('keyboard answer (press B)', async () => {
  await page.keyboard.press('b');
  await page.waitForTimeout(400);
  if (!await page.locator('.feedback').count()) throw new Error('keyboard answer did not register');
});

console.log('\n== persistence ==');
await step('reload resumes session', async () => {
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await page.waitForSelector('.qhead', { timeout: 8000 });
  const t = await page.textContent('#navPillBtn');
  if (!/Question 2 of/.test(t)) throw new Error('lost position: ' + t);
});

console.log('\n== finish + results ==');
await step('walk to end and submit', async () => {
  for (let i = 0; i < 40; i++) {
    const btn = page.locator('.bottombar__right button:last-child');
    const label = (await btn.textContent()).trim();
    if (label === 'Review') { await btn.click(); break; }
    await page.keyboard.press('a').catch(()=>{});
    await page.waitForTimeout(80);
    await btn.click();
    await page.waitForTimeout(120);
  }
  await page.waitForSelector('h1:has-text("Check your work")', { timeout: 8000 });
});
await step('submit to results', async () => {
  await page.click('button:has-text("Finish and see results")');
  const dlg = page.locator('.modal button:has-text("Submit anyway")');
  if (await dlg.count()) await dlg.click();
  await page.waitForSelector('.scorehero', { timeout: 10000 });
});
await step('results show accuracy + review', async () => {
  if (!await page.locator('.bars .bar__track').count()) throw new Error('no domain bars');
  if (!await page.locator('details.card').count()) throw new Error('no review cards');
});
await step('review card expands with explanation', async () => {
  await page.click('details.card summary >> nth=0');
  await page.waitForTimeout(400);
  if (!await page.locator('details.card .explanation').count()) throw new Error('no explanation in review');
});

console.log('\n== progress ==');
await step('progress dashboard renders', async () => {
  await page.click('button:has-text("Progress dashboard")');
  await page.waitForSelector('h1:has-text("Progress")', { timeout: 8000 });
  if (!await page.locator('.stat__value').count()) throw new Error('no stats');
  if (!await page.locator('.bars').count()) throw new Error('no domain bars');
});

await step('missed questions are scheduled for review', async () => {
  const tile = page.locator('.stat:has(.stat__label:has-text("Missed questions scheduled")) .stat__value');
  const n = Number((await tile.textContent()).trim());
  if (!(n > 0)) throw new Error('scheduled = ' + n);
});

console.log('\n== skills ==');
await step('skills sheet lists every skill', async () => {
  await page.click('#appnav a:has-text("Skills")');
  await page.waitForSelector('h1:has-text("Skills")', { timeout: 8000 });
  const n = await page.locator('.skillrow').count();
  if (n < 25) throw new Error('only ' + n + ' skill rows');
});
// A skill not taught yet (no SAT lesson learned, not Familiar from practice).
const untaught = await page.evaluate(async () => {
  const learn = await import('/js/views/learn.js');
  const { isBasics } = await import('/js/basics/index.js');
  const { skillStats } = await import('/js/mastery.js');
  const db = await import('/js/db.js');
  const stats = skillStats(await db.allAttempts());
  const taught = await learn.taughtNow(stats);
  const stat = [...stats.values()].find((s) => !taught.has(s.skill)
    && learn.lessonsForSkill(s.skill).some((l) => !isBasics(l)));
  return stat && { slug: stat.slug, lesson: learn.lessonsForSkill(stat.skill).find((l) => !isBasics(l)).id };
});
await step('skill detail opens', async () => {
  await page.click('.skillrow >> nth=0');
  await page.waitForSelector('h2:has-text("Practise it")', { timeout: 8000 });
});
await step('an untaught skill points to its lesson instead of a quiz', async () => {
  if (!untaught) throw new Error('every skill already taught');
  await page.goto(BASE + '/#/skills/' + untaught.slug, { waitUntil: 'networkidle' });
  await page.waitForSelector('.learnfirst a[href^="#/learn/"]', { timeout: 8000 });
  if (await page.locator('button.mode:has-text("Skill quiz")').count()) throw new Error('quiz offered before the skill was taught');
});
await step('skill quiz starts once its first SAT lesson is learned', async () => {
  await page.evaluate((id) => {
    const key = 'sat-prep-lessons-solved';
    const have = JSON.parse(localStorage.getItem(key) || '[]');
    localStorage.setItem(key, JSON.stringify([...new Set([...have, id])]));
  }, untaught.lesson);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('button.mode:has-text("Skill quiz")', { timeout: 8000 });
  if (await page.locator('.learnfirst').count()) throw new Error('lesson pointer still shown');
  await page.click('button.mode:has-text("Skill quiz")');
  await page.waitForSelector('.qhead', { timeout: 8000 });
  // Later steps expect a course with nothing learned yet.
  await page.evaluate((id) => {
    const key = 'sat-prep-lessons-solved';
    const have = JSON.parse(localStorage.getItem(key) || '[]');
    localStorage.setItem(key, JSON.stringify(have.filter((x) => x !== id)));
  }, untaught.lesson);
});

console.log('\n== review ==');
await step('flashcards: a four-choice question marked as soon as you pick', async () => {
  await page.goto(BASE + '#/review/deck-transitions-and-logic', { waitUntil: 'networkidle' });
  await page.waitForSelector('h1:has-text("Flashcards: Transitions and logic")', { timeout: 8000 });
  await page.click('button:has-text("Study flashcards")');
  await page.waitForSelector('.cardq .flash__front', { timeout: 5000 });
  if (await page.locator('.cardq .choice').count() !== 4) throw new Error('not four choices');
  if (await page.locator('.cardq .flash__back').count()) throw new Error('the explanation shows before you answer');
  const before = (await page.textContent('.review__bar span')).trim();
  await page.keyboard.press('a');
  await page.waitForSelector('.cardq.is-answered', { timeout: 5000 });
  if (await page.locator('.cardq .choice.is-correct').count() !== 1) throw new Error('the right answer is not marked');
  if (await page.locator('.cardq .choice:not([disabled])').count()) throw new Error('choices still clickable after answering');
  if (!(await page.textContent('.cardq__verdict')).trim()) throw new Error('no verdict');
  if (!(await page.textContent('.cardq__result .flash__back')).trim()) throw new Error('no explanation');
  await page.waitForFunction(() => !/Saving/.test(document.querySelector('.cardq__when')?.textContent || 'Saving'), null, { timeout: 5000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction((b) => {
    const bar = document.querySelector('.review__bar span');
    return bar && bar.textContent.trim().split(' ')[0] !== b.split(' ')[0] && !document.querySelector('.cardq.is-answered');
  }, before, { timeout: 5000 });
});
await step('decks list links to a single deck', async () => {
  await page.goto(BASE + '#/review', { waitUntil: 'networkidle' });
  await page.waitForSelector('.decks .deckrow', { timeout: 8000 });
  const n = await page.locator('.decks .deckrow').count();
  if (n < 8) throw new Error('only ' + n + ' decks listed');
  await page.click('.deckrow:has-text("Words in context")');
  await page.waitForSelector('h1:has-text("Flashcards: Words in context")', { timeout: 8000 });
  if (await page.locator('.decks').count()) throw new Error('deck page still lists every deck');
});
await step('today offers to resume the open quiz', async () => {
  await page.click('#appnav a:has-text("Today")');
  await page.waitForSelector('.resume:has-text("in progress")', { timeout: 8000 });
});

console.log('\n== lessons ==');
await step('lessons index lists both sections', async () => {
  await page.click('#appnav a:has-text("Lessons")');
  await page.waitForSelector('h1:has-text("Lessons")', { timeout: 8000 });
  const rw = await page.locator('.lessonsheets--rw .lessonrow').count();
  const math = await page.locator('.lessonsheets--math .lessonrow').count();
  if (rw < 25 || math < 20) throw new Error(`only ${rw} R&W and ${math} Math lessons`);
  if (await page.locator('.lessonsheets--rw .sheet').count() !== 4) throw new Error('R&W not grouped by its four domains');
  if (await page.locator('.lessonsheets--math .sheet').count() < 2) throw new Error('Math not grouped by domain');
  if (!/learned 0 of \d+ lessons/.test(await page.textContent('.lessons-top'))) throw new Error('no course count');
});
await step('lesson reveals its steps one at a time', async () => {
  await page.click('.lessonsheets--math .lessonrow:not(.lessonrow--basics) >> nth=0');
  await page.waitForSelector('.example .steps li', { timeout: 8000 });
  // Desmos can do this one, so its steps are the worked example and by hand waits, folded.
  const main = page.locator('.example .steps--main > li');
  if (!await page.locator('.example .steps--main.steps--desmos').count()) throw new Error('Desmos is not the main method');
  if (await page.locator('.example .byhand:visible').count()) throw new Error('by hand is offered before the example is finished');
  const total = await main.count();
  const before = await page.locator('.example .steps--main > li:visible').count();
  if (total < 2 || before !== 1) throw new Error(`visible ${before} of ${total}`);
  await page.click('.example button:has-text("Show next step")');
  const after = await page.locator('.example .steps--main > li:visible').count();
  if (after !== 2) throw new Error('after one click ' + after + ' visible');
  await page.click('.example button:has-text("Show all steps")');
  await page.waitForSelector('.example .steps--main li.is-answer:visible', { timeout: 3000 });
  if (!await page.locator('.example .byhand:visible').count()) throw new Error('no by-hand fold at the end');
  if (await page.locator('.example .byhand .steps li:visible').count()) throw new Error('by hand is not folded');
  await page.click('.example .byhand > summary');
  await page.waitForSelector('.example .byhand .steps li:visible', { timeout: 3000 });
});
await step('Desmos methods can be switched off', async () => {
  const desmosSteps = () => page.locator('.lesson .steps--desmos li').count();
  const idea = () => page.textContent('.lesson__idea');
  const hadDesmos = await desmosSteps();
  const withIdea = await idea();
  if (!hadDesmos) throw new Error('no Desmos steps to hide');
  await page.uncheck('.lesson .switch input');
  if (await desmosSteps()) throw new Error('Desmos steps still shown');
  if (!await page.locator('.example .steps--main > li:visible').count()) throw new Error('no by-hand steps');
  if (await idea() === withIdea) throw new Error('the idea is still the Desmos one');
  await page.check('.lesson .switch input');
  if (await desmosSteps() !== hadDesmos || await idea() !== withIdea) throw new Error('Desmos did not come back');
});
await step('try one: answering shows feedback and the steps', async () => {
  if (await page.locator('.lesson-try .choice').count()) await page.click('.lesson-try .choice >> nth=0');
  else {
    await page.locator('.lesson-try input').first().fill('1');
    await page.click('.lesson-try button:has-text("Check answer")');
  }
  await page.waitForSelector('.lesson-try .feedback', { timeout: 5000 });
  await page.waitForSelector('.lesson-try .stepsbox[open] .steps--main.steps--desmos li', { timeout: 3000 });
  if (await page.locator('.lesson-try .byhand .steps li:visible').count()) throw new Error('by hand is not folded');
  await page.click('.lesson-try button:has-text("Try another")');
  await page.waitForSelector('.lesson-try .feedback', { state: 'detached', timeout: 3000 });
});
// A basics lesson whose worked problems and check choices are plain words,
// so the test can find the keyed choice by its text after the shuffle.
const plainText = (t) => !/[$\\*_]/.test(t);
const basics = BASICS.find((l) => l.examples.some((x) => 'problem' in x)
  && l.check.every((c) => !c.figure && c.choices.every(plainText)));
const squash = (t) => t.replace(/[^a-z0-9]/gi, '').toLowerCase();
await step('basics lesson: its parts, words to know and worked problems render', async () => {
  if (!basics) throw new Error('no plain-text basics lesson to test with');
  await page.goto(BASE + '#/learn/' + basics.id, { waitUntil: 'networkidle' });
  await page.waitForSelector('.lesson--basics .basics__part h2', { timeout: 8000 });
  const parts = await page.locator('.basics__part').count();
  if (parts !== basics.sections.length) throw new Error(`${parts} parts for ${basics.sections.length} sections`);
  const terms = await page.locator('.terms__row').count();
  if (terms !== basics.terms.length) throw new Error(`${terms} words for ${basics.terms.length}`);
  if (!(await page.locator('.chip--basics').count())) throw new Error('no Basics chip');
});
await step('basics worked problem: steps come one at a time, then the answer', async () => {
  const ex = page.locator('.lesson--basics .example').first();
  const visible = () => ex.locator('.steps li:visible').count();
  if (await visible() !== 0) throw new Error('steps shown before asking');
  await ex.locator('button:has-text("Show next step")').click();
  if (await visible() !== 1) throw new Error('one click did not show one step');
  await ex.locator('button:has-text("Show all steps")').click();
  const x = basics.examples.find((e) => 'problem' in e);
  if (await visible() !== x.steps.length + 1) throw new Error('"Show all" did not reach the answer');
  if (await ex.locator('button:has-text("Show next step")').isVisible()) throw new Error('buttons stay after the answer');
});
await step('basics check: one question at a time; 3 of 4 right marks the lesson learned', async () => {
  for (let i = 0; i < basics.check.length; i += 1) {
    const c = basics.check[i];
    const head = await page.textContent('.basicscheck__head');
    if (!head.includes(`Question ${i + 1} of ${basics.check.length}`)) throw new Error('head says ' + head);
    // Miss the first question on purpose, then get the rest right.
    const want = squash(c.choices[i === 0 ? (c.answer + 1) % c.choices.length : c.answer]);
    const bodies = await page.locator('.basicscheck .choice .choice__body').allTextContents();
    const at = bodies.findIndex((b) => squash(b) === want);
    if (at < 0) throw new Error(`question ${i + 1}: choice not found`);
    await page.click(`.basicscheck .choice >> nth=${at}`);
    await page.waitForSelector('.basicscheck .feedback, .basicscheck .explanation', { timeout: 3000 });
    const last = i === basics.check.length - 1;
    await page.click(`.basicscheck button:has-text("${last ? 'See how you did' : 'Next question'}")`);
  }
  await page.waitForSelector('.basicscheck__result.is-pass', { timeout: 3000 });
  const result = await page.textContent('.basicscheck__result');
  if (!result.includes(`3 of ${basics.check.length} right`)) throw new Error('result says ' + result);
  const solved = await page.evaluate(() => localStorage.getItem('sat-prep-lessons-solved') || '');
  if (!solved.includes(basics.id)) throw new Error('lesson not marked learned');
  await page.click('.basicscheck button:has-text("Take the check again")');
  const head = await page.textContent('.basicscheck__head');
  if (!head.includes('Question 1 of') || !head.includes('0 right')) throw new Error('retake did not restart: ' + head);
});
await step('graph lesson: figure, "Picture it" after the last step, figure in try one', async () => {
  await page.goto(BASE + '#/learn/alg-lin2-graph-equation', { waitUntil: 'networkidle' });
  await page.waitForSelector('.example .example__problem .figure-wrap svg', { timeout: 8000 });
  if (await page.locator('.example .stepfig:visible').count()) throw new Error('"Picture it" shown before the last step');
  await page.click('.example button:has-text("Show all steps")');
  await page.waitForSelector('.example .stepfig .figure-wrap svg', { state: 'visible', timeout: 3000 });
  // The practice question refers to "the graph shown", so the graph has to be there.
  if (!await page.locator('.lesson-try .figure-wrap svg').count()) throw new Error('try-one question has no graph');
  await page.click('.lesson-try .choice >> nth=0');
  await page.waitForSelector('.lesson-try .stepsbox[open] .stepfig svg', { timeout: 3000 });
  if (!await page.locator('.lesson-try .figure-wrap svg').count()) throw new Error('graph lost after answering');
});
await step('a reading question has no Desmos way and says so', async () => {
  await page.goto(BASE + '#/learn/psda-moe-interpret', { waitUntil: 'networkidle' });
  await page.waitForSelector('.example .steps--main:not(.steps--desmos) li', { timeout: 8000 });
  if (!/nothing to type/i.test(await page.textContent('.example'))) throw new Error('no note');
});
await step('Math basics show their Desmos part first, and the switch hides it', async () => {
  await page.goto(BASE + '#/learn/b-sys-basics', { waitUntil: 'networkidle' });
  await page.waitForSelector('.basics__desmos:visible', { timeout: 8000 });
  const first = await page.evaluate(() => !!(document.querySelector('.basics__desmos').compareDocumentPosition(document.querySelector('.basics__part')) & 4));
  if (!first) throw new Error('Desmos part is not first');
  await page.uncheck('.lesson .switch input');
  if (await page.locator('.basics__desmos:visible').count()) throw new Error('still shown');
  await page.check('.lesson .switch input');
});
await step('math skill page links to its lessons', async () => {
  await page.goto(BASE + '#/skills/linear-equations-in-1-variable', { waitUntil: 'networkidle' });
  await page.waitForSelector('h2:has-text("Learn it step by step")', { timeout: 8000 });
  if (await page.locator('.lessonrow').count() < 1) throw new Error('no lesson links');
});

console.log('\n== guide ==');
await step('strategy guide renders', async () => {
  await page.goto(BASE + '#/guide', { waitUntil: 'networkidle' });
  await page.waitForSelector('h1:has-text("Strategy guide")', { timeout: 8000 });
  const h2 = await page.locator('.prose h2').count();
  if (h2 < 8) throw new Error('only ' + h2 + ' guide sections');
  if (!await page.locator('.prose math, .prose .mathfallback').count()) throw new Error('no math rendered in guide');
});

console.log('\n== theme ==');
await step('theme toggle', async () => {
  await page.click('#themeBtn');
  await page.waitForTimeout(200);
  const t = await page.getAttribute('html', 'data-theme');
  if (t !== 'dark') throw new Error('theme = ' + t);
  await page.click('#themeBtn');
});

console.log('\n== network isolation ==');
const external = requests.filter(u => !u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:'));
if (external.length) { console.log('  FAIL external requests:', external); errors.push('external requests: ' + external.join(', ')); }
else console.log('  ok   no external requests (' + requests.length + ' local)');

await browser.close();
console.log('\n' + (errors.length ? errors.length + ' FAILURES\n' + errors.join('\n') : 'ALL SMOKE TESTS PASSED'));
process.exit(errors.length ? 1 : 0);
