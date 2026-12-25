/**
 * Browser test of the daily hour on the Today page, starting the way a new
 * student does: day one teaches a skill from its basics, then its first SAT
 * lesson, then practises it. Covers the plan's slots and minutes, the basics
 * check (pass and fail), the SAT lesson's try-one, the quizzes, a plan saved
 * before slots existed, finishing the hour, Keep going, the streak, another
 * hour the same day and the next day after it, a pacing day, the phone
 * layout, and reset.
 *
 *   node tests/daily.test.mjs        (needs serve.py running; SAT_BASE to override)
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import { BASICS } from '../js/basics/index.js';
import { RW_LESSONS } from '../js/rw-lessons.js';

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
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('request', (r) => requests.push(r.url()));

const step = async (name, fn) => {
  try { await fn(); console.log('  ok   ' + name); }
  catch (e) { console.log('  FAIL ' + name + ' :: ' + e.message); errors.push(name + ': ' + e.message); }
};

// Runs inside the page with the app's own modules (same instances the app uses).
const inApp = (fn, arg) => page.evaluate(fn, arg);
const getPlan = () => inApp(async () => (await import('/js/db.js')).getMeta('hourPlan'));
const setPlan = (patch) => inApp(async (p) => {
  const db = await import('/js/db.js');
  const plan = await db.getMeta('hourPlan');
  await db.setMeta('hourPlan', { ...plan, ...p });
}, patch);
const addSolved = (ids) => inApp((more) => {
  const key = 'sat-prep-lessons-solved';
  const have = JSON.parse(localStorage.getItem(key) || '[]');
  localStorage.setItem(key, JSON.stringify([...new Set([...have, ...more])]));
}, ids);
// Already on #/ a goto changes nothing (same hash, no re-render), so reload instead.
const gotoToday = async () => {
  if (/#\/$/.test(page.url())) await page.reload({ waitUntil: 'networkidle' });
  else await page.goto(BASE + '/#/', { waitUntil: 'networkidle' });
  await page.waitForSelector('.tasks.hour .task', { timeout: 10000 });
};
const stepIds = () => page.$$eval('.tasks.hour .task', (els) => els.map((e) => e.dataset.step));
const stepState = (id) => page.getAttribute(`.task[data-step="${id}"]`, 'class');
const headText = () => page.textContent('.hourhead__left');

/** Finishes the session that is in progress, answering every question right. */
const finishActive = () => inApp(async () => {
  const session = await import('/js/session.js');
  const active = await session.findActiveSession();
  const s = await session.loadSession(active.id);
  const ids = s.stages.flatMap((st) => st.questionIds || []);
  for (const id of ids) s.responses[id] = { value: 'A', correct: true, timeMs: 30000 };
  await session.finishSession(s);
  return { mode: s.mode, count: ids.length, skills: s.config.skills, section: s.stages[0].section };
});

/** Answers a try-one question on a lesson page, whatever its format. */
const answerTryOne = async () => {
  if (await page.locator('.lesson-try .choice').count()) await page.click('.lesson-try .choice >> nth=0');
  else {
    await page.locator('.lesson-try input').first().fill('1');
    await page.click('.lesson-try button:has-text("Check answer")');
  }
};

/**
 * Takes a basics lesson's four-question check, missing the questions listed in
 * `miss`. Choices are shuffled on the page, so the keyed one is found by its
 * text (letters and digits only, which survives the rich-text rendering).
 */
const squash = (t) => t.replace(/[^a-z0-9]/gi, '').toLowerCase();
const takeCheck = async (lesson, miss = []) => {
  for (let i = 0; i < lesson.check.length; i += 1) {
    const c = lesson.check[i];
    await page.waitForFunction((n) => document.querySelector('.basicscheck__head')?.textContent.includes(`Question ${n} of`), i + 1, { timeout: 4000 });
    const want = squash(c.choices[miss.includes(i) ? (c.answer + 1) % c.choices.length : c.answer]);
    const bodies = await page.locator('.basicscheck .choice .choice__body').allTextContents();
    const at = bodies.findIndex((b) => squash(b) === want);
    if (at < 0) throw new Error(`${lesson.id} question ${i + 1}: keyed choice not found on the page`);
    await page.click(`.basicscheck .choice >> nth=${at}`);
    const last = i === lesson.check.length - 1;
    await page.click(`.basicscheck button:has-text("${last ? 'See how you did' : 'Next question'}")`);
  }
};
const basicsById = (id) => BASICS.find((l) => l.id === id);

console.log('\n== day one ==');
await page.goto(BASE, { waitUntil: 'networkidle' });
await gotoToday();

let plan;
let slots = [];
let total = 0;
let lessonSlots = [];
await step('day one: review, then a new skill’s basics and SAT lesson, then practice, in an hour', async () => {
  plan = await getPlan();
  slots = plan.slots;
  if (!Array.isArray(slots)) throw new Error('plan has no slots: ' + JSON.stringify(plan));
  lessonSlots = slots.filter((s) => s.kind === 'lesson');
  if (!lessonSlots[0]?.basics) throw new Error('day one does not start with basics: ' + JSON.stringify(slots));
  const ids = await stepIds();
  if (ids.join() !== ['review', ...slots.map((s) => s.step)].join()) throw new Error('steps = ' + ids);
  const mins = [10, ...slots.map((s) => s.minutes)];
  const shown = await page.$$eval('.task__min', (els) => els.map((e) => e.textContent));
  if (shown.join() !== mins.map((m) => `${m} min`).join()) throw new Error('minutes = ' + shown);
  total = mins.reduce((a, b) => a + b, 0);
  if (total < 45 || total > 60) throw new Error('the day is ' + total + ' minutes');
  if ((await headText()) !== `About ${total} minutes`) throw new Error('head = ' + await headText());
  if (!/A new skill today/.test(await page.textContent('.hourintro'))) throw new Error('intro = ' + await page.textContent('.hourintro'));
  if (!/^Basics: /.test(await page.textContent('.task[data-step="learn"] .task__title'))) throw new Error('the first step is not labelled Basics');
});
await step('the first step is the current one', async () => {
  if (!(await stepState('review')).includes('is-current')) throw new Error('review is not current');
  if (!await page.locator('.task[data-step="review"] .btn--primary').count()) throw new Error('no primary button');
  if (await page.locator('.task.is-current').count() !== 1) throw new Error('more than one current step');
});
await step('the week strip has seven days and no streak yet', async () => {
  if (await page.locator('.week__day').count() !== 7) throw new Error('days');
  if (await page.locator('.week__day.is-today').count() !== 1) throw new Error('today not marked');
  const s = await page.textContent('.week__streak');
  if (!/start a streak/.test(s)) throw new Error('streak = ' + s);
});
await step('the plan is saved for today and teaches the course’s next unit', async () => {
  const d = new Date();
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (plan?.day !== key) throw new Error('plan day = ' + plan?.day);
  const unit = await inApp(async () => {
    const hour = await import('/js/hour.js');
    const learn = await import('/js/views/learn.js');
    const { skillStats } = await import('/js/mastery.js');
    const db = await import('/js/db.js');
    const lessons = learn.courseLessons();
    const next = hour.nextLesson({ lessons, stats: skillStats(await db.allAttempts()) });
    return { skill: next.skill, ids: hour.unitLessons(lessons, next.skill).map((l) => l.id) };
  });
  if (plan.focus.skill !== unit.skill) throw new Error(`focus ${plan.focus.skill}, next unit ${unit.skill}`);
  if (lessonSlots.map((s) => s.id).join() !== unit.ids.slice(0, 3).join()) throw new Error(`lessons ${lessonSlots.map((s) => s.id)}, unit ${unit.ids}`);
});
await step('nothing is quizzed before it is taught', async () => {
  const taught = await inApp(async (ids) => {
    const hour = await import('/js/hour.js');
    const learn = await import('/js/views/learn.js');
    return [...hour.taughtSkills({ lessons: learn.courseLessons(), solved: new Set(ids) })];
  }, lessonSlots.map((s) => s.id));
  const quizzed = slots.flatMap((s) => (s.kind === 'skill' ? [s.skill] : s.kind === 'mixed' ? s.skills : []));
  if (!quizzed.length) throw new Error('day one has no practice');
  const early = quizzed.filter((k) => !taught.includes(k));
  if (early.length) throw new Error('quizzed before taught: ' + early);
});
await step('Today shows how far through the course you are', async () => {
  const text = await page.textContent('.course__text');
  if (!/^0 of \d{3} lessons learned: Reading and Writing 0 of \d+, Math 0 of \d+\./.test(text)) throw new Error(text);
  if (!/0 of 30 skills Mastered/.test(text)) throw new Error('no mastered count: ' + text);
  if (!/hour.s pace/.test(text)) throw new Error('no pace: ' + text);
});
await step('the hour’s quiz waits until its lessons are done', async () => {
  const quiz = slots[slots.length - 1];
  if (!await page.locator(`.task[data-step="${quiz.step}"] button`).isDisabled()) throw new Error('quiz open before the lessons');
  const why = await page.textContent(`.task[data-step="${quiz.step}"] .task__why`);
  if (!/Opens once you have done today.s lessons? above/.test(why)) throw new Error('no reason given: ' + why);
});
await step('Practice: before anything is taught, short sets open a lesson instead of a quiz', async () => {
  await page.goto(BASE + '/#/modes', { waitUntil: 'networkidle' });
  await page.waitForSelector('button.mode:has-text("Mixed quiz, Math")', { timeout: 8000 });
  for (const title of ['Mixed quiz, Reading and Writing', 'Mixed quiz, Math', 'Science set', 'Math drill']) {
    const meta = await page.textContent(`button.mode:has-text("${title}") .mode__meta`);
    if (meta !== 'Learn first') throw new Error(`${title}: ${meta}`);
  }
  await page.click('button.mode:has-text("Mixed quiz, Math")');
  await page.waitForURL(/#\/learn\//, { timeout: 8000 });
  const r = await inApp(async () => {
    const learn = await import('/js/views/learn.js');
    const session = await import('/js/session.js');
    return { section: learn.findLesson(location.hash.split('/').pop())?.section, active: Boolean(await session.findActiveSession()) };
  });
  if (r.section !== 'math' || r.active) throw new Error(JSON.stringify(r));
});
await step('Skills: nothing to quiz yet, so it suggests the next lesson', async () => {
  await page.goto(BASE + '/#/skills', { waitUntil: 'networkidle' });
  await page.waitForSelector('.resume a:has-text("Open lesson")', { timeout: 8000 });
  if (await page.locator('button:has-text("Start skill quiz")').count()) throw new Error('quiz suggested before anything was taught');
  await gotoToday();
});

console.log('\n== day one: the basics lesson ==');
const firstBasics = basicsById(lessonSlots[0]?.id);
await step('the first Learn step opens the basics lesson, with the way back to Today', async () => {
  if (!firstBasics) throw new Error('first slot is not a basics lesson: ' + lessonSlots[0]?.id);
  await page.click('.task[data-step="learn"] button');
  await page.waitForSelector('.lesson--basics .basics__part', { timeout: 8000 });
  await page.waitForFunction(() => document.querySelector('.backlink')?.textContent.includes('Today'), null, { timeout: 4000 });
});
await step('three of four on the check: learned, the step ticked, nothing added to the practice record', async () => {
  await takeCheck(firstBasics, [0]);
  await page.waitForSelector('.basicscheck__result.is-pass', { timeout: 4000 });
  if (!(await page.textContent('.basicscheck__result')).includes('3 of 4 right')) throw new Error(await page.textContent('.basicscheck__result'));
  if (!await page.locator('.basicscheck a:has-text("On to the SAT lesson"), .basicscheck a:has-text("Next basics lesson")').count()) throw new Error('no link to the next lesson in the unit');
  const record = await inApp(async (id) => {
    const db = await import('/js/db.js');
    const { solvedSet } = await import('/js/views/learn.js');
    return { attempts: (await db.allAttempts()).length, solved: solvedSet().has(id) };
  }, firstBasics.id);
  if (record.attempts !== 0 || !record.solved) throw new Error(JSON.stringify(record));
  await page.click('.basicscheck button:has-text("Back to my hour")');
  await page.waitForSelector('.tasks.hour', { timeout: 8000 });
  if (!(await stepState('learn')).includes('is-done')) throw new Error('learn not done');
  const left = total - slots[0].minutes;
  if ((await headText()) !== `About ${left} minutes left`) throw new Error('head = ' + await headText());
});
const otherBasics = BASICS.find((l) => !lessonSlots.some((s) => s.id === l.id)
  && l.check.every((c) => !c.figure && c.choices.every((t) => !/[$\\]/.test(t))));
await step('two of four is not enough: the check offers a retry and the lesson stays open', async () => {
  await page.goto(BASE + '/#/learn/' + otherBasics.id, { waitUntil: 'networkidle' });
  await page.waitForSelector('.basicscheck__head', { timeout: 8000 });
  await takeCheck(otherBasics, [0, 1]);
  await page.waitForSelector('.basicscheck__result.is-retry', { timeout: 4000 });
  if (!(await page.textContent('.basicscheck__result')).includes('2 of 4 right')) throw new Error(await page.textContent('.basicscheck__result'));
  if (!await page.locator('.basicscheck button:has-text("Try the check again")').count()) throw new Error('no retry');
  const solved = await inApp(async (id) => (await import('/js/views/learn.js')).solvedSet().has(id), otherBasics.id);
  if (solved) throw new Error('a failed check marked the lesson learned');
});

console.log('\n== day one: the SAT lesson and practice ==');
const satSlot = lessonSlots.find((s) => !s.basics);
await step('the next Learn step opens the SAT lesson', async () => {
  await gotoToday();
  if (!satSlot) throw new Error('no SAT lesson today');
  if (!/^Learn: /.test(await page.textContent(`.task[data-step="${satSlot.step}"] .task__title`))) throw new Error('not labelled Learn');
  await page.click(`.task[data-step="${satSlot.step}"] button`);
  await page.waitForSelector('.lesson-try', { timeout: 8000 });
  await page.waitForFunction(() => document.querySelector('.backlink')?.textContent.includes('Today'), null, { timeout: 4000 });
});
await step('a try-one answer is saved as a lesson attempt and ticks the step', async () => {
  await answerTryOne();
  await page.waitForSelector('.lesson-try button:has-text("Back to my hour")', { timeout: 5000 });
  // The save runs in the background so feedback is instant; wait for it to land.
  await page.waitForFunction(async () => {
    const db = await import('/js/db.js');
    return (await db.allAttempts()).some((a) => a.mode === 'lesson');
  }, null, { polling: 100, timeout: 5000 }).catch(() => {});
  const saved = await inApp(async ({ id, skill }) => {
    const db = await import('/js/db.js');
    const { skillStats } = await import('/js/mastery.js');
    const { solvedSet } = await import('/js/views/learn.js');
    const attempts = await db.allAttempts();
    const lesson = attempts.filter((a) => a.mode === 'lesson');
    return {
      n: lesson.length,
      ids: lesson.map((a) => a.questionId),
      correct: lesson[0]?.correct,
      solved: solvedSet().has(id),
      level: skillStats(attempts).get(skill)?.attempts ?? 0,
    };
  }, { id: satSlot.id, skill: plan.focus.skill });
  if (saved.n !== 1) throw new Error(JSON.stringify(saved));
  const rw = RW_LESSONS.find((l) => l.id === satSlot.id);
  if (rw && !saved.ids.every((q) => rw.questions.includes(q))) throw new Error('attempt is not from the lesson: ' + saved.ids);
  if (saved.solved !== saved.correct) throw new Error('learned should follow a right answer: ' + JSON.stringify(saved));
  if (saved.level !== 0) throw new Error('a lesson answer moved the skill level');
  await page.click('.lesson-try button:has-text("Back to my hour")');
  await page.waitForSelector('.tasks.hour', { timeout: 8000 });
  if (!(await stepState(satSlot.step)).includes('is-done')) throw new Error('SAT lesson step not done');
});
await step('the practice quiz is the planned size, on what was taught', async () => {
  const quiz = slots[slots.length - 1];
  await page.click(`.task[data-step="${quiz.step}"] button`);
  await page.waitForURL(/#\/practice\//, { timeout: 10000 });
  const r = await finishActive();
  const want = quiz.kind === 'skill'
    ? r.mode === 'skill' && r.skills.join() === quiz.skill
    : r.mode === 'mixed' && r.section === quiz.section;
  if (!want || r.count !== quiz.size) throw new Error(`${JSON.stringify(r)} for ${JSON.stringify(quiz)}`);
  await gotoToday();
  if (!(await stepState(quiz.step)).includes('is-done')) throw new Error('quiz step not done');
});

console.log('\n== a Reading and Writing lesson page ==');
await step('a lesson page has the method, right and wrong examples, and a worked example', async () => {
  await page.goto(BASE + '/#/learn/rw-bnd-join', { waitUntil: 'networkidle' });
  await page.waitForSelector('h1:has-text("Joining two complete sentences")', { timeout: 8000 });
  if (await page.locator('.steps--method li').count() < 3) throw new Error('no method steps');
  if (!await page.locator('.rwex__item.is-ok').count() || !await page.locator('.rwex__item.is-bad').count()) throw new Error('no right/wrong examples');
  if (!(await page.textContent('.backlink')).includes('All lessons')) throw new Error('not today’s lesson, so back should go to the lessons');
});
await step('the worked example goes choice by choice to the answer', async () => {
  const visible = () => page.locator('.example .steps--choices li:visible').count();
  if (await visible() !== 0) throw new Error('steps shown before asking');
  await page.click('.example button:has-text("Show next step")');
  if (await visible() !== 1) throw new Error('one click showed ' + await visible());
  if (await page.locator('.example .exchoices li.is-key').count()) throw new Error('key marked too early');
  await page.click('.example button:has-text("Show all steps")');
  if (await visible() !== 4) throw new Error('all steps: ' + await visible());
  await page.waitForSelector('.example .steps--choices li.is-answer:visible', { timeout: 3000 });
  if (await page.locator('.example .exchoices li.is-key').count() !== 1) throw new Error('key not marked');
});
await step('"Try another" serves a different question from the lesson', async () => {
  await page.waitForSelector('.lesson-try .choice', { timeout: 8000 });
  const firstPrompt = await page.textContent('.lesson-try');
  await page.click('.lesson-try .choice >> nth=1');
  await page.click('.lesson-try button:has-text("Try another")');
  await page.waitForFunction((t) => document.querySelector('.lesson-try')?.textContent !== t && !document.querySelector('.lesson-try .feedback'), firstPrompt, { timeout: 4000 });
});

console.log('\n== a plan saved before slots: the method page ==');
await setPlan({
  slots: null, learned: {}, learnedAt: null,
  focus: { skill: 'Boundaries', section: 'rw' },
  learn: { kind: 'method', id: 'boundaries', title: 'How to answer Boundaries' },
  mix: { section: 'math', skills: ['Linear functions'] },
});
await gotoToday();
await step('an older saved plan still shows learn, skill quiz and mixed quiz', async () => {
  if ((await stepIds()).join() !== 'review,learn,skill,mixed') throw new Error('steps = ' + await stepIds());
  const mins = await page.$$eval('.task__min', (els) => els.map((e) => e.textContent));
  if (mins.join() !== '10 min,10 min,15 min,25 min') throw new Error('minutes = ' + mins);
});
await step('a method-page Learn step opens the method page', async () => {
  const title = await page.textContent('.task[data-step="learn"] .task__title');
  if (!/how to answer Boundaries/.test(title)) throw new Error('title = ' + title);
  await page.click('.task[data-step="learn"] button');
  await page.waitForSelector('h1:has-text("How to answer Boundaries")', { timeout: 8000 });
});
await step('method cards are four-choice questions that mark themselves', async () => {
  const n = await page.locator('.method__card').count();
  if (n < 10) throw new Error('only ' + n + ' cards');
  if (await page.locator('.method__card .cardq.is-answered').count()) throw new Error('a card starts answered');
  if (await page.locator('.method__card .flash__back').count()) throw new Error('an explanation shows before answering');
  const first = page.locator('.method__card').nth(0);
  if (await first.locator('.choice').count() !== 4) throw new Error('not four choices');
  await first.locator('.choice').nth(0).click();
  if (await page.locator('.method__card .cardq.is-answered').count() !== 1) throw new Error('not exactly one card marked');
  if (await first.locator('.choice.is-correct').count() !== 1) throw new Error('the right answer is not shown');
  if (!(await first.locator('.cardq__result .flash__back').textContent()).trim()) throw new Error('empty explanation');
  const back = await page.getAttribute('.backlink', 'href');
  if (back !== '#/') throw new Error('back link = ' + back);
});
await step('"Done" ticks the Learn step and returns to the hour', async () => {
  await page.click('button:has-text("Done, back to my hour")');
  await page.waitForSelector('.tasks.hour', { timeout: 8000 });
  if (!(await stepState('learn')).includes('is-done')) throw new Error('learn not done');
  if ((await headText()) !== 'About 50 minutes left') throw new Error('head = ' + await headText());
});
await step('Words in Context adds vocabulary to its method page', async () => {
  await page.goto(BASE + '/#/method/words-in-context', { waitUntil: 'networkidle' });
  await page.waitForSelector('h2:has-text("Words to know")', { timeout: 8000 });
  const n = await page.locator('.method').nth(1).locator('.method__card').count();
  if (n !== 10) throw new Error(n + ' words');
  if (await page.getAttribute('.backlink', 'href') !== '#/skills/words-in-context') throw new Error('not today’s step, so back should go to the skill');
});

console.log('\n== a regular day: Math lesson, skill quiz, mixed quiz ==');
const mathDay = await inApp(async () => {
  const learn = await import('/js/views/learn.js');
  const { ALL_SKILLS } = await import('/js/framework.js');
  return {
    lessonId: learn.lessonsForSkill('Linear functions').find((l) => l.kind !== 'basics').id,
    rwSkills: ALL_SKILLS.filter((s) => s.section === 'rw').slice(0, 4).map((s) => s.skill),
  };
});
const mathSlots = [
  { step: 'learn', kind: 'lesson', id: mathDay.lessonId, title: 'x', difficulty: 'easy', basics: false, minutes: 10 },
  { step: 'skill', kind: 'skill', skill: 'Linear functions', section: 'math', size: 8, minutes: 15 },
  { step: 'mixed', kind: 'mixed', section: 'rw', skills: mathDay.rwSkills, size: 12, minutes: 25 },
];
await setPlan({ focus: { skill: 'Linear functions', section: 'math' }, slots: mathSlots, learn: mathSlots[0], mix: undefined, learned: {}, learnedAt: null });
await gotoToday();
await step('the Learn step opens the lesson', async () => {
  await page.click('.task[data-step="learn"] button');
  await page.waitForSelector('.lesson-try', { timeout: 8000 });
  await page.waitForFunction(() => document.querySelector('.backlink')?.textContent.includes('Today'), null, { timeout: 4000 });
});
await step('checking a try-one answer offers the way back and ticks the step', async () => {
  await answerTryOne();
  await page.waitForSelector('.lesson-try button:has-text("Back to my hour")', { timeout: 5000 });
  await page.click('.lesson-try button:has-text("Back to my hour")');
  await page.waitForSelector('.tasks.hour', { timeout: 8000 });
  if (!(await stepState('learn')).includes('is-done')) throw new Error('learn not done');
});
await step('the skill quiz has eight questions on the focus skill', async () => {
  await page.click('.task[data-step="skill"] button');
  await page.waitForURL(/#\/practice\//, { timeout: 10000 });
  const r = await finishActive();
  if (r.mode !== 'skill' || r.count !== 8 || r.skills.join() !== 'Linear functions') throw new Error(JSON.stringify(r));
});
await step('the plan does not change after the quiz raises the level', async () => {
  await gotoToday();
  const after = await getPlan();
  if (after.focus.skill !== 'Linear functions') throw new Error('focus moved to ' + after.focus.skill);
  if (!(await stepState('skill')).includes('is-done')) throw new Error('skill step not done');
  // Review still has new cards waiting, so it stays the current step.
  if (!(await stepState('review')).includes('is-current')) throw new Error('review is not current');
  if ((await headText()) !== 'About 35 minutes left') throw new Error('head = ' + await headText());
});
await step('the mixed quiz has twelve questions in the planned section', async () => {
  await page.click('.task[data-step="mixed"] button');
  await page.waitForURL(/#\/practice\//, { timeout: 10000 });
  const r = await finishActive();
  if (r.mode !== 'mixed' || r.count !== 12 || r.section !== 'rw') throw new Error(JSON.stringify(r));
  await gotoToday();
  if (!(await stepState('mixed')).includes('is-done')) throw new Error('mixed step not done');
});

console.log('\n== finishing ==');
await step('reviewing enough cards finishes the hour', async () => {
  // Grade 25 new flashcards, as the review page would.
  await inApp(async () => {
    const srs = await import('/js/srs.js');
    const deck = await srs.loadDeck();
    for (const card of deck.slice(0, 25)) await srs.gradeItem(srs.newCardItem(card), srs.GRADE.good);
  });
  await gotoToday();
  if (!(await stepState('review')).includes('is-done')) throw new Error('review not done');
  if ((await headText()) !== 'Done for today') throw new Error('head = ' + await headText());
  if (!await page.locator('.hourdone').count()) throw new Error('no done card');
  if (await page.locator('.task.is-current').count()) throw new Error('a step is still current');
});
await step('"Keep going" offers the next lesson and a quiz on what is taught', async () => {
  // The try-one above may have been answered wrong; make the Math lesson learned either way.
  await addSolved([mathDay.lessonId]);
  await gotoToday();
  const href = await page.getAttribute('.keepgoing a:has-text("Next")', 'href');
  if (!/^#\/learn\/[\w-]+$/.test(href || '') || mathSlots.some((s) => href === `#/learn/${s.id}`)) throw new Error('next lesson = ' + href);
  const taughtMath = await inApp(async () => {
    const hour = await import('/js/hour.js');
    const learn = await import('/js/views/learn.js');
    const { skillStats } = await import('/js/mastery.js');
    const { ALL_SKILLS } = await import('/js/framework.js');
    const db = await import('/js/db.js');
    const taught = hour.taughtSkills({ lessons: learn.courseLessons(), solved: learn.solvedSet(), stats: skillStats(await db.allAttempts()) });
    return ALL_SKILLS.filter((s) => s.section === 'math' && taught.has(s.skill)).map((s) => s.skill);
  });
  const label = taughtMath.length >= 2 ? 'Mixed quiz' : 'Skill quiz';
  if (!taughtMath.includes('Linear functions')) throw new Error('Linear functions not taught: ' + taughtMath);
  await page.click(`.keepgoing button:has-text("${label}")`);
  await page.waitForURL(/#\/practice\//, { timeout: 10000 });
  const r = await finishActive();
  const fine = label === 'Mixed quiz'
    ? r.mode === 'mixed' && r.section === 'math' && r.skills.every((k) => taughtMath.includes(k))
    : r.mode === 'skill' && r.skills.join() === taughtMath[0];
  if (!fine) throw new Error(`${label}: ${JSON.stringify(r)}`);
  await gotoToday();
});
await step('the day counts toward the streak', async () => {
  const s = await page.textContent('.week__streak');
  if (s !== '1 day in a row') throw new Error('streak = ' + s);
  if (!await page.locator('.week__day.is-today .bubble.is-filled').count()) throw new Error('today not filled');
});

console.log('\n== another hour ==');
// The pacing day below builds on the first hour's plan, so it is put back at the end.
const firstHour = await getPlan();
let secondHour = null;
await step('"Start another hour" sets out hour 2, opening with the next lesson', async () => {
  const nextHref = await page.getAttribute('.keepgoing a:has-text("Next")', 'href');
  await page.click('.keepgoing button:has-text("Start another hour")');
  await page.waitForFunction(() => /^Hour 2 today$/.test(document.querySelector('.hourhead h2')?.textContent || ''), null, { timeout: 8000 });
  secondHour = await getPlan();
  const p = secondHour;
  if (p.number !== 2 || !p.startedAt || p.day !== firstHour.day || p.pacing) {
    throw new Error(JSON.stringify({ number: p.number, startedAt: p.startedAt, day: p.day, pacing: p.pacing }));
  }
  const lessonIds = p.slots.filter((s) => s.kind === 'lesson').map((s) => s.id);
  if (`#/learn/${lessonIds[0]}` !== nextHref) throw new Error(`opens with ${lessonIds[0]}; Keep going offered ${nextHref}`);
  if (lessonIds.some((id) => firstHour.slots.some((s) => s.id === id))) throw new Error('repeats a lesson from hour 1');
  if (!/^This hour picks up the course/.test(await page.textContent('.hourintro'))) throw new Error('intro = ' + await page.textContent('.hourintro'));
});
await step('hour 2 counts only its own work: earlier quizzes leave its steps open', async () => {
  if (!(await stepState('review')).includes('is-done')) throw new Error('review done earlier today should still count');
  for (const s of secondHour.slots) {
    if ((await stepState(s.step)).includes('is-done')) throw new Error(`${s.step} (${s.kind}) is already ticked`);
  }
  if (/Done/.test(await headText())) throw new Error('head = ' + await headText());
  if (!await page.locator('.task.is-current').count()) throw new Error('no current step');
  if (await page.textContent('.week__streak') !== '1 day in a row') throw new Error('streak = ' + await page.textContent('.week__streak'));
});
await step('the next day opens with the lesson the extra hour left', async () => {
  await setPlan({ day: await inApp(async () => { const hour = await import('/js/hour.js'); return hour.addDays(hour.dayKey(), -1); }) });
  await gotoToday();
  const t = await getPlan();
  if (t.number || t.startedAt) throw new Error('a new day should start at hour 1');
  if (t.slots[0].id !== secondHour.slots[0].id) throw new Error(`opens with ${t.slots[0].id}; the extra hour had ${secondHour.slots[0].id}`);
  if (await page.textContent('.hourhead h2') !== 'Your hour') throw new Error('heading = ' + await page.textContent('.hourhead h2'));
});
await inApp(async (plan) => (await import('/js/db.js')).setMeta('hourPlan', plan), firstHour);

console.log('\n== pacing day ==');
await step('after three hours, a section that is mostly taught gets a timed module', async () => {
  // Whole units, as a real record would be: a lone SAT lesson without its basics
  // is a half unit, which the planner finishes first even on the next day.
  await addSolved(await inApp(async () => {
    const learn = await import('/js/views/learn.js');
    const hour = await import('/js/hour.js');
    const { ALL_SKILLS } = await import('/js/framework.js');
    const lessons = learn.courseLessons();
    const rw = new Set(ALL_SKILLS.filter((s) => s.section === 'rw').map((s) => s.skill));
    return [
      ...lessons.filter((l) => rw.has(l.skill)).map((l) => l.id),
      ...hour.unitLessons(lessons, 'Linear functions').map((l) => l.id),
    ];
  }));
  await inApp(async () => {
    const db = await import('/js/db.js');
    const hour = await import('/js/hour.js');
    const today = hour.dayKey();
    await db.setMeta('hourDays', [-3, -2, -1].map((n) => hour.addDays(today, n)));
    const plan = await db.getMeta('hourPlan');
    await db.setMeta('hourPlan', { ...plan, day: hour.addDays(today, -1) });
  });
  await gotoToday();
  if ((await stepIds()).join() !== 'review,timed') throw new Error('steps = ' + await stepIds());
  if (!/Pacing day/.test(await page.textContent('.hourintro'))) throw new Error('no pacing intro');
  if (!/Timed module/.test(await page.textContent('.task[data-step="timed"]'))) throw new Error('no timed step');
  const p = await getPlan();
  if (p.pacing?.section !== 'rw') throw new Error('pacing = ' + JSON.stringify(p.pacing));
  if (p.recentFocus[0] !== 'Linear functions') throw new Error('recent focus = ' + p.recentFocus);
  if (p.focus.skill === 'Linear functions') throw new Error('yesterday’s focus repeated');
});
await step('"Not today" swaps it for a regular hour', async () => {
  await page.click('.task[data-step="timed"] button:has-text("Not today")');
  await page.waitForFunction(() => document.querySelectorAll('.tasks.hour .task').length >= 3
    && !document.querySelector('.task[data-step="timed"]'), null, { timeout: 8000 });
});

await step('Practice: a mixed quiz asks only about skills already taught', async () => {
  await page.goto(BASE + '/#/modes', { waitUntil: 'networkidle' });
  await page.waitForSelector('button.mode:has-text("Mixed quiz, Math")', { timeout: 8000 });
  const meta = await page.textContent('button.mode:has-text("Mixed quiz, Math") .mode__meta');
  if (meta !== '10 questions') throw new Error('no taught Math skills by now: ' + meta);
  await page.click('button.mode:has-text("Mixed quiz, Math")');
  await page.waitForURL(/#\/practice\//, { timeout: 10000 });
  const r = await inApp(async () => {
    const session = await import('/js/session.js');
    const learn = await import('/js/views/learn.js');
    const taught = await learn.taughtNow();
    const s = await session.loadSession((await session.findActiveSession()).id);
    const qs = await session.resolveQuestions(s, s.stages.flatMap((st) => st.questionIds || []));
    await session.abandonSession(s);
    return { n: qs.length, untaught: [...new Set(qs.filter((q) => !taught.has(q.skill)).map((q) => q.skill))] };
  });
  if (!r.n || r.untaught.length) throw new Error(JSON.stringify(r));
});

console.log('\n== phone ==');
await step('Today, lessons, basics and the method page fit a phone screen', async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const hash of ['#/', '#/method/transitions', '#/learn', '#/learn/rw-fss-modifier', '#/learn/rw-syn-goal',
    '#/learn/b-cid-reading', '#/learn/b-lin2-plane', '#/learn/b-stats-displays', '#/learn/b-trig-sohcahtoa',
    // Long inline formulas: these scrolled sideways before formulas could wrap.
    '#/learn/b-nlf-parabolas', '#/learn/psda-stats-freq-table']) {
    await page.goto(BASE + '/' + hash, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) throw new Error(`${hash} overflows by ${over}px`);
  }
});

console.log('\n== reset ==');
await step('resetting progress forgets the hour', async () => {
  const left = await inApp(async () => {
    const db = await import('/js/db.js');
    localStorage.setItem('sat-prep-lessons-solved', '["rw-bnd-join"]');
    await db.resetProgress();
    return [await db.getMeta('hourPlan'), await db.getMeta('hourDays'), localStorage.getItem('sat-prep-lessons-solved')];
  });
  if (left.some((v) => v !== null && v !== undefined)) throw new Error(JSON.stringify(left));
});

const external = requests.filter((u) => !u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:'));
if (external.length) errors.push('external requests: ' + external.join(', '));
else console.log('  ok   no external requests');

await browser.close();
console.log('\n' + (errors.length ? errors.length + ' FAILURES\n' + errors.join('\n') : 'ALL DAILY HOUR TESTS PASSED'));
process.exit(errors.length ? 1 : 0);
