/**
 * Browser test: quizzes ask only about lessons you have been taught, give
 * more practice on the ones you miss, and hold a miss on anything else back
 * until its lesson is learned. Also that a finished quiz is saved once.
 *
 *   node tests/taughtquiz.test.mjs      (needs serve.py running; SAT_BASE to override)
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
const open = async (hash) => {
  await page.goto(`${BASE}/${hash}`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
};

const LIN = 'Linear equations in 1 variable';
const RATIO = 'Ratios, rates, proportional relationships, and units';
const PCT = 'Percentages';
/** What the user who reported this had learned that day. */
const LEARNED = ['b-lin1-expressions', 'b-lin1-solving', 'alg-lin1-value-of-expression', 'b-ratio-basics', 'psda-ratio-proportion',
  'psda-ratio-density-units', 'b-pct-basics', 'psda-pct-original-price', 'b-wic-context', 'rw-wic-precise'];

/** Starts over with lessons learned two days ago and `attempts` already given. */
const setUp = (ids, attempts = []) => page.evaluate(async ([list, given]) => {
  const db = await import('/js/db.js');
  const srs = await import('/js/srs.js');
  const learn = await import('/js/views/learn.js');
  await db.resetProgress();
  localStorage.setItem('sat-prep-lessons-solved', JSON.stringify(list));
  const now = Date.now() - 2 * 86400000;
  for (const id of list) await db.srsPut(srs.newLessonItem(learn.findLesson(id), { now, days: 9 }));
  await db.recordAttempts(given.map((a, i) => ({ sessionId: `seed-${i}`, section: 'math', mode: 'mixed', answered: true, ts: now + i, ...a })));
}, [ids, attempts]);

/** Starts a quiz the way every button does; returns its questions and the lessons they need. */
const quiz = (config) => page.evaluate(async (cfg) => {
  const { launch } = await import('/js/views/launch.js');
  const session = await import('/js/session.js');
  const { lessonsForQuestion, isTaught, knownLessons } = await import('/js/taught.js');
  const learn = await import('/js/views/learn.js');
  let id = null;
  await launch({ navigate: (h) => { id = h.split('/').pop(); } }, cfg);
  if (!id) return null;
  const s = await session.loadSession(id);
  const qs = await session.resolveQuestions(s, s.stages[0].questionIds);
  const known = knownLessons({ lessons: learn.courseLessons(), solved: learn.solvedSet() });
  await session.abandonSession(s);
  return qs.map((q) => ({ id: q.id, skill: q.skill, difficulty: q.difficulty, generated: Boolean(q.generated),
    needs: lessonsForQuestion(q), taught: isTaught(q, known), text: q.generated ? q.prompt + JSON.stringify([q.table, q.figure]) : q.id }));
}, config);
const allTaught = (qs, n) => {
  want(qs, 'no quiz started');
  want(qs.every((q) => q.taught), 'not taught: ' + qs.filter((q) => !q.taught).map((q) => q.id));
  want(new Set(qs.map((q) => q.text)).size === qs.length, 'a question appears twice');
  if (n) want(qs.length === n, `${qs.length} questions, not ${n}`);
};
const levels = { [LIN]: 1, [RATIO]: 1, [PCT]: 1 };
const mixed = { mode: 'mixed', skills: [LIN, RATIO, PCT], limit: 12, levels };

await page.goto(BASE, { waitUntil: 'networkidle' });

console.log('\n== quizzes stick to what is taught ==');
await step('a mixed Math quiz is full and all on learned lessons, across every skill', async () => {
  await setUp(LEARNED);
  for (let i = 0; i < 4; i += 1) {
    const qs = await quiz(mixed);
    allTaught(qs, 12);
    for (const s of [LIN, RATIO, PCT]) want(qs.filter((q) => q.skill === s).length >= 3, `${s}: ${qs.filter((q) => q.skill === s).length}`);
  }
});
await step('so is a skill quiz, at any level', async () => {
  for (const level of [0, 1, 2, 3]) allTaught(await quiz({ mode: 'skill', skills: [PCT], limit: 8, level }), 8);
});
await step('and a set on one difficulty, even one with nothing taught at it', async () => {
  for (const difficulty of ['easy', 'medium', 'hard']) allTaught(await quiz({ mode: 'skill', skills: [LIN], difficulty }), 5);
});
await step('and a drill', async () => { allTaught(await quiz({ mode: 'drill', skills: [LIN, RATIO, PCT] }), 10); });
await step('Reading and Writing keeps to the learned lesson too', async () => {
  const qs = await quiz({ mode: 'skill', skills: ['Words in Context'], limit: 8, level: 1 });
  allTaught(qs, 8);
  want(qs.every((q) => q.needs[0] === 'rw-wic-precise'), JSON.stringify(qs.map((q) => q.needs)));
});
await step('questions already answered come after fresh ones', async () => {
  const old = ['math-psda-easy-003', 'math-psda-easy-012', 'math-psda-medium-002'];
  await setUp(LEARNED, old.map((questionId) => ({ questionId, correct: true, skill: PCT })));
  const qs = await quiz({ mode: 'skill', skills: [PCT], limit: 8, level: 1 });
  allTaught(qs, 8);
  want(!qs.some((q) => old.includes(q.id)), 'repeats: ' + qs.map((q) => q.id));
});
await step("today's lesson counts for the quiz after it, even if its question was missed", async () => {
  await setUp([]);
  want(await quiz({ mode: 'skill', skills: [LIN], limit: 8, level: 0 }) === null, 'a quiz with nothing taught');
  errors.splice(0, errors.length, ...errors.filter((e) => !/Nothing here/.test(e)));
  const qs = await quiz({ mode: 'skill', skills: [LIN], limit: 8, level: 0, alsoTaught: ['alg-lin1-fractions'] });
  want(qs?.length === 8 && qs.every((q) => q.needs.every((id) => /^b-lin1|^alg-lin1-fractions$/.test(id))), JSON.stringify(qs));
});

console.log('\n== more practice on what you miss ==');
await step('a missed lesson you were taught gets extra questions, up to three', async () => {
  const on = (qs, id) => qs.filter((q) => q.needs.includes(id)).length;
  await setUp(LEARNED, [{ questionId: 'gen-psda-ratio-density-units-5', correct: false, skill: RATIO }]);
  for (let i = 0; i < 3; i += 1) {
    const qs = await quiz(mixed);
    allTaught(qs, 12);
    want(on(qs, 'psda-ratio-density-units') >= 3, 'only ' + on(qs, 'psda-ratio-density-units'));
  }
});
await step('and no more than that while the skill has another lesson to ask about', async () => {
  // With the bank's ratio questions used up, the generated ones have to fill the skill's share.
  const used = await page.evaluate(async (skill) => (await (await import('/js/bank.js')).selectByFilter({ skills: [skill] })).map((q) => q.id), RATIO);
  await setUp(LEARNED, [...used.map((questionId) => ({ questionId, correct: true, skill: RATIO })),
    { questionId: 'gen-psda-ratio-proportion-5', correct: false, skill: RATIO }]);
  for (let i = 0; i < 4; i += 1) {
    const qs = await quiz({ ...mixed, levels: {} });
    allTaught(qs, 12);
    const n = qs.filter((q) => q.generated && q.needs[0] === 'psda-ratio-proportion').length;
    want(n <= 3, `${n} questions on one lesson`);
  }
});
await step('several missed lessons share at most half the quiz', async () => {
  const all = await page.evaluate(async () => (await import('/js/views/learn.js')).allLessons().filter((l) => l.domain === 'Algebra').map((l) => l.id));
  const skill = 'Linear equations in 2 variables';
  await setUp(all, ['alg-lin2-two-points', 'alg-lin2-standard-form', 'alg-lin2-slope-from-standard']
    .map((t) => ({ questionId: `gen-${t}-5`, correct: false, skill })));
  const qs = await quiz({ mode: 'mixed', skills: [LIN, skill], limit: 12, levels: {} });
  allTaught(qs, 12);
  want(qs.filter((q) => q.skill === LIN).length >= 3, 'the other skill was crowded out');
});

console.log('\n== misses on untaught lessons wait ==');
const UNTAUGHT = 'math-alg-hard-011'; // infinitely many solutions
const TAUGHT = 'math-psda-easy-003';
const miss = (ids) => page.evaluate(async (list) => {
  const db = await import('/js/db.js');
  const srs = await import('/js/srs.js');
  const bank = await import('/js/bank.js');
  for (const q of await bank.getQuestions(list)) {
    const item = await srs.noteQuestionOutcome(q, { value: 'x', correct: false });
    await db.srsPut({ ...item, due: Date.now() - 1000 });
  }
}, ids);
const missedText = () => page.evaluate(() => {
  const h = [...document.querySelectorAll('h2')].find((x) => x.textContent === 'Missed questions');
  let out = '';
  for (let n = h.nextElementSibling; n && n.tagName !== 'H2'; n = n.nextElementSibling) out += n.textContent + ' ';
  return out;
});
await step('Review, Today and the badge offer only the taught miss', async () => {
  await setUp(LEARNED);
  await miss([UNTAUGHT, TAUGHT]);
  await open('#/review');
  const t = await missedText();
  want(/1 question is due/.test(t) && /1 missed question is waiting/.test(t), t);
  want(await page.locator('.held a[href="#/learn/alg-lin1-infinitely-many"]').count(), 'no link to the lesson');
  want((await page.getAttribute('#reviewBadge', 'aria-label')) === '1 item due', await page.getAttribute('#reviewBadge', 'aria-label'));
  await open('#/');
  want(/1 missed question/.test(await page.textContent('.task[data-step="review"] .task__why')), await page.textContent('.task[data-step="review"] .task__why'));
});
await step('it comes back once its lesson has been learned', async () => {
  await setUp([...LEARNED, 'alg-lin1-infinitely-many']);
  await miss([UNTAUGHT, TAUGHT]);
  await open('#/review');
  const t = await missedText();
  want(/2 questions are due/.test(t) && !/waiting/.test(t), t);
});
await step('a missed generated question comes back as the same kind of question', async () => {
  await setUp(LEARNED);
  await page.evaluate(async () => {
    const db = await import('/js/db.js');
    const srs = await import('/js/srs.js');
    const { generate } = await import('/js/gen/index.js');
    const q = { ...generate({ templateId: 'psda-ratio-density-units', seed: 4 }), generated: true };
    await db.srsPut({ ...await srs.noteQuestionOutcome(q, { value: 'x', correct: false }), due: Date.now() - 1000 });
  });
  await open('#/review');
  await page.click('button:has-text("Re-solve them")');
  await page.waitForURL(/#\/practice\//);
  const ids = await page.evaluate(async () => (await (await import('/js/session.js')).findActiveSession()).stages[0].questionIds);
  want(ids.length === 1 && ids[0].startsWith('gen-psda-ratio-density-units-'), ids.join());
});

console.log('\n== what the answer card says ==');
const missInTopic = async (id) => {
  await page.evaluate(async (qid) => {
    const session = await import('/js/session.js');
    const bank = await import('/js/bank.js');
    const [q] = await bank.getQuestions([qid]);
    const s = await session.createSession({ mode: 'topic', filters: { skills: [q.skill] }, limit: 1 });
    s.stages[0].questionIds = [qid];
    await session.save(s);
    window.location.hash = `#/practice/${s.id}`;
  }, id);
  await page.waitForSelector('.qpane, .choice, .spr__input, input');
  const q = await page.evaluate(async (qid) => (await (await import('/js/bank.js')).getQuestions([qid]))[0], id);
  if (q.format === 'mc') await page.click(`.choice >> nth=${(q.answer + 1) % 4}`);
  else {
    await page.locator('.test input').first().fill('98765');
    await page.click('button:has-text("Check answer")');
  }
  await page.waitForSelector('.feedback--bad');
  return page.evaluate(() => document.querySelector('.feedback__next')?.textContent || '');
};
await step('an untaught miss is on hold and links its lesson', async () => {
  await setUp(LEARNED);
  const t = await missInTopic(UNTAUGHT);
  want(/on hold/.test(t), t || 'no line');
  want(await page.locator('.feedback__next a[href="#/learn/alg-lin1-infinitely-many"]').count(), 'no link');
});
await step('a taught miss promises more practice', async () => {
  await setUp(LEARNED);
  const t = await missInTopic(TAUGHT);
  want(/more practice/i.test(t) && !/on hold/.test(t), t || 'no line');
});
await step('the results page says so as well', async () => {
  await setUp(LEARNED);
  await missInTopic(UNTAUGHT);
  const id = page.url().split('/').pop();
  await page.evaluate(async (sid) => {
    const session = await import('/js/session.js');
    await session.finishSession(await session.loadSession(sid));
  }, id);
  await open(`#/results/${id}`);
  await page.click('details.card summary');
  want(/on hold/.test(await page.textContent('.feedback__next')), 'no line');
});

console.log('\n== saved once ==');
await step('finishing a quiz on the page saves each answer once', async () => {
  await setUp(LEARNED);
  const n = await page.evaluate(async () => {
    const db = await import('/js/db.js');
    const session = await import('/js/session.js');
    const s = await session.createSession({ mode: 'topic', limit: 3 });
    for (const id of s.stages[0].questionIds) s.responses[id] = { value: 0, correct: true, timeMs: 9 };
    await session.advanceStage(s); // the page does both of these
    await session.finishSession(s);
    const store = (await db.getAll('attempts'));
    return [store.length, (await db.attemptsForSession(s.id)).length];
  });
  want(n.join() === '3,3', n.join());
});
await step('answers saved twice before the fix count once; lesson answers all count', async () => {
  const n = await page.evaluate(async () => {
    const db = await import('/js/db.js');
    await db.resetProgress();
    const row = { sessionId: 's-x', questionId: 'q1', correct: true, answered: true, mode: 'mixed' };
    await db.recordAttempts([{ ...row, ts: 1 }, { ...row, ts: 2 }, { ...row, questionId: 'q2', ts: 2 },
      { ...row, sessionId: null, mode: 'lesson', ts: 3 }, { ...row, sessionId: null, mode: 'lesson', ts: 4 }]);
    return [(await db.allAttempts()).length, (await db.attemptsForSession('s-x')).length];
  });
  want(n.join() === '4,2', n.join());
});

await browser.close();
console.log(errors.length ? `\n${errors.length} problem(s):\n${errors.join('\n')}` : '\ntaught quizzes: all passed');
process.exit(errors.length ? 1 : 0);
