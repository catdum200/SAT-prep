/**
 * Lessons: every kind of SAT question in both sections, taught one at a time.
 * Together they are the course the daily hour works through (js/hour.js).
 *
 * Math: each question generator (js/gen) is one kind of problem and carries
 * the lesson text: what the problem looks like, the method, and the usual
 * trap. Its questions supply worked examples and practice with fresh numbers,
 * and every question carries its own steps, with Desmos and by hand, built
 * from the same numbers. Where Desmos can do the problem, its idea, steps and
 * trap (js/desmos-lessons.js) are the lesson, and by hand waits in a fold. A grid-in twin of a lesson (lesson.sameAs) is folded
 * into that lesson and shows up in its practice.
 *
 * Reading and Writing (js/rw-lessons.js): each lesson is one rule or method
 * and owns the bank questions that test it. The worked example goes through
 * one question choice by choice; practice serves the ones you have not
 * answered yet, easiest first.
 *
 * Basics (js/basics): the ideas a skill's SAT lessons take for granted, for
 * someone who knows arithmetic and nothing else on the test. Each is a short
 * read, words to know, worked examples and a four-question check; three right
 * marks it learned. They come right before their skill's SAT lessons.
 *
 * Practice here does not move skill levels: it is learning with the method on
 * screen. Math practice is not saved at all (its numbers are made up on the
 * spot); Reading and Writing answers are saved as lesson attempts, so quizzes
 * serve those questions last and misses come back in review. Getting one
 * right marks the lesson learned and fills its bubble on the index.
 */

import { el, LETTERS, randomSeed, shuffle, toast } from '../util.js';
import { setRich, toPlainText } from '../mathtext.js';
import { GENERATORS, MATH_SKILLS, generate } from '../gen/index.js';
import { gradeQuestion, recordLessonAnswer } from '../session.js';
import * as db from '../db.js';
import * as srs from '../srs.js';
import { getQuestions } from '../bank.js';
import { getCalculator } from '../calculator.js';
import { openReference } from '../reference.js';
import { renderStimulus, renderQuestionPane } from './question.js';
import {
  stepList, stepFigure, desmosSwitch, showDesmosMethods, mainSteps, byHandFold, openDesmosButton, NO_DESMOS_NOTE,
} from '../steps.js';
import { DESMOS_LESSONS, DESMOS_BASICS } from '../desmos-lessons.js';
import { slugify, DOMAINS, SECTIONS, SECTION_ORDER } from '../framework.js';
import { registerPane } from '../tutor-context.js';
import { noteLearned, isTodaysLearn, taughtSkills, nextLesson } from '../hour.js';
import { skillStats } from '../mastery.js';
import { knownLessons, lessonsForQuestion } from '../taught.js';
import { checkResults } from '../check.js';
import { RW_LESSONS } from '../rw-lessons.js';
import { BASICS, UNIT_ORDER, isBasics } from '../basics/index.js';
import { renderFigure } from '../figure.js';

const DOMAIN_ORDER = ['Algebra', 'Advanced Math', 'Problem-Solving and Data Analysis', 'Geometry and Trigonometry'];
const DIFF_ORDER = { easy: 0, medium: 1, hard: 2 };
const SOLVED_KEY = 'sat-prep-lessons-solved';

/* ---------------------------------------------------------------- lessons */

let cache = null;

/** Every Math lesson in teaching order: domain, then skill, then difficulty. */
export function allLessons() {
  if (cache) return cache;
  const position = new Map(GENERATORS.map((g, i) => [g.id, i]));
  cache = GENERATORS
    .filter((g) => g.lesson && !g.lesson.sameAs && g.lesson.title)
    .map((g) => ({
      id: g.id,
      section: 'math',
      domain: g.domain,
      skill: g.skill,
      difficulty: g.difficulty,
      format: g.format,
      ...g.lesson,
      templates: [g.id, ...GENERATORS.filter((t) => t.lesson?.sameAs === g.id).map((t) => t.id)],
    }))
    .sort((a, b) => (DOMAIN_ORDER.indexOf(a.domain) - DOMAIN_ORDER.indexOf(b.domain))
      || (MATH_SKILLS.indexOf(a.skill) - MATH_SKILLS.indexOf(b.skill))
      || (DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty])
      || (position.get(a.id) - position.get(b.id)));
  return cache;
}

let course = null;

/**
 * The whole course: Reading and Writing, then Math. Within a section, skills
 * come in the order a beginner meets them (UNIT_ORDER), and each skill's
 * basics come before its SAT lessons.
 */
export function courseLessons() {
  if (course) return course;
  const sat = [...RW_LESSONS, ...allLessons()];
  course = [];
  for (const section of ['rw', 'math']) {
    const skills = [...UNIT_ORDER[section]];
    // A skill missing from the unit order still gets taught, after the rest.
    for (const l of sat) if (l.section === section && !skills.includes(l.skill)) skills.push(l.skill);
    for (const skill of skills) {
      course.push(...BASICS.filter((l) => l.skill === skill), ...sat.filter((l) => l.skill === skill));
    }
  }
  return course;
}

export function findLesson(id) {
  return courseLessons().find((l) => l.id === id) || null;
}

/** What your "What do I know?" tests say about each lesson (check.js). */
export async function checkNow(attempts = null) {
  return checkResults(attempts || await db.allAttempts(), courseLessons());
}

/**
 * Skills you have been taught so far: an SAT lesson learned, or known from
 * "What do I know?", or Familiar or better from practice (hour.taughtSkills). New flashcards and the hour's
 * quizzes stick to these.
 */
export async function taughtNow(stats = null) {
  const attempts = await db.allAttempts();
  const { passed } = await checkNow(attempts);
  return taughtSkills({ lessons: courseLessons(), solved: new Set([...solvedSet(), ...passed]), stats: stats || skillStats(attempts) });
}

/**
 * Ids of the lessons you have been taught (taught.js), which quizzes and
 * review keep to. `also` adds lessons gone through today but not learned:
 * the hour opens its quiz after a lesson even if you missed its question.
 */
export async function knownNow({ attempts = null, also = [] } = {}) {
  const all = attempts || await db.allAttempts();
  return knownLessons({
    lessons: courseLessons(), solved: new Set([...solvedSet(), ...also]), stats: skillStats(all), check: await checkNow(all),
  });
}

/** Links to lessons, as "A, B and C". */
export function lessonLinks(ids) {
  const links = ids.map(findLesson).filter(Boolean)
    .map((l) => setRich(el('a', { href: `#/learn/${l.id}` }), l.title));
  return links.flatMap((link, i) => (i ? [i === links.length - 1 ? ' and ' : ', ', link] : [link]));
}

/** What happens next with a question you missed: on hold until its lesson, or more practice. */
export function missNote(question, known, { holdOnly = false } = {}) {
  const need = lessonsForQuestion(question);
  if (!need.length || !known) return null;
  const open = need.filter((id) => !known.has(id));
  if (!open.length && holdOnly) return null;
  return open.length
    ? el('p', { class: 'feedback__next' }, 'You have not been taught this yet, so it is on hold and will not come back until you learn ', lessonLinks(open), '.')
    : el('p', { class: 'feedback__next' }, 'Your next quizzes will give you more practice on ', lessonLinks(need), '.');
}

/**
 * Where to send you when something is not taught yet: a skill's first lesson
 * you have not learned (basics first), or else the course's next lesson, the
 * one the daily hour would teach, in one section or in both.
 */
export function nextLessonFor({ skill = null, section = null, stats = new Map(), check = null } = {}) {
  const solved = solvedSet();
  if (skill) {
    const own = lessonsForSkill(skill);
    return own.find((l) => !solved.has(l.id)) || own[0] || null;
  }
  const lessons = courseLessons().filter((l) => !section || l.section === section);
  return nextLesson({ lessons, solved, stats, check });
}

/** On an SAT lesson, a pointer back to the skill's basics while any are unlearned. */
function basicsFirst(lesson) {
  const solved = solvedSet();
  const open = lessonsForSkill(lesson.skill).find((l) => isBasics(l) && !solved.has(l.id));
  if (!open) return null;
  return el('div', { class: 'callout lesson__basics' },
    el('strong', { text: 'New to this? ' }),
    `This lesson builds on the basics of ${lesson.skill}. If the idea above is new to you, start with `,
    el('a', { href: `#/learn/${open.id}` }, setRich(el('span', {}), open.title)),
    ', then come back.');
}

/** A section's lessons in the order the lesson list shows them: domain, skill, then course order. */
function listOrder(section) {
  const lessons = courseLessons();
  return DOMAINS[section].flatMap((d) => d.skills.flatMap((skill) => lessons.filter((l) => l.skill === skill)));
}

/** A skill's lessons, in either section. */
export function lessonsForSkill(skill) {
  return courseLessons().filter((l) => l.skill === skill);
}

/** The level a lesson list shows: basics, or the SAT lesson's difficulty. */
export function lessonLevel(lesson) {
  return isBasics(lesson) ? 'basics' : lesson.difficulty;
}

/**
 * One row of a lesson list: bubble (filled once learned), title, level.
 * `refresh` holds the ids of lessons whose last check in Review was missed.
 */
export function lessonRow(lesson, solved, refresh = new Set()) {
  const learned = solved.has(lesson.id);
  const stale = learned && refresh.has(lesson.id);
  return el('a', {
    class: `lessonrow${isBasics(lesson) ? ' lessonrow--basics' : ''}`,
    href: `#/learn/${lesson.id}`,
    'aria-label': `${toPlainText(lesson.title)}, ${lessonLevel(lesson)}${learned ? ', learned' : ''}${stale ? ', needs a refresh' : ''}`,
  },
    el('span', { class: `bubble${learned ? ' is-filled' : ''}`, 'aria-hidden': 'true' }),
    setRich(el('span', { class: 'lessonrow__title' }), lesson.title),
    el('span', { class: 'lessonrow__lvl' },
      stale ? el('span', { class: 'lessonrow__refresh', text: 'needs a refresh' }) : null,
      lessonLevel(lesson)));
}

export function solvedSet() {
  try { return new Set(JSON.parse(localStorage.getItem(SOLVED_KEY) || '[]')); } catch { return new Set(); }
}

function markSolved(id) {
  const set = solvedSet();
  if (set.has(id)) return;
  set.add(id);
  try { localStorage.setItem(SOLVED_KEY, JSON.stringify([...set])); } catch { /* private mode */ }
  // With shared progress the computer keeps the list too, so a phone sees it.
  db.shareLesson(id).catch((error) => toast(`This lesson wasn't saved to your computer: ${error.message}`, 6000));
  // If this fails, Today and Review try again (enrollLearned).
  srs.enrollLessons([findLesson(id)]).catch((error) => console.warn('Could not schedule the lesson check:', error));
}

/** Schedules a check for every learned lesson that has none, such as ones learned before checks existed. */
export async function enrollLearned() {
  const solved = solvedSet();
  try {
    await srs.enrollLessons(courseLessons().filter((l) => solved.has(l.id)));
  } catch (error) {
    console.warn('Could not schedule lesson checks:', error);
  }
}

/** Ids of the lessons whose last check was missed. */
export async function lessonsToRefresh() {
  const items = await db.srsAll().catch(() => []);
  return new Set(items.filter(srs.needsRefresh).map((i) => i.ref));
}

function formatLabel(lesson) {
  const forms = new Set(lesson.templates.map((id) => GENERATORS.find((g) => g.id === id)?.format));
  if (forms.size > 1) return 'Multiple choice and grid-in';
  return forms.has('spr') ? 'Grid-in' : 'Multiple choice';
}

export function toolButtons() {
  return el('div', { style: 'display:flex;gap:8px' },
    el('button', { class: 'btn btn--sm', type: 'button', onclick: () => getCalculator().toggle() }, 'Calculator'),
    el('button', { class: 'btn btn--sm', type: 'button', onclick: () => openReference() }, 'Reference'));
}

/* ------------------------------------------------------------------ index */

export async function renderLessons(ctx) {
  ctx.setTopbarCtx('');
  const refresh = await lessonsToRefresh();
  const course = courseLessons();
  const solved = solvedSet();

  const page = el('div', { class: 'page page--wide' });
  page.append(
    el('h1', { text: 'Lessons' }),
    el('p', { class: 'lede', text: 'Every kind of question on the test, one lesson each: the rule or method, a worked example, the usual trap, then questions to try. Each skill starts with basics lessons that teach the ideas underneath from scratch. Your daily hour teaches them in order; open any of them whenever you like.' }));

  if (!course.length) {
    page.appendChild(el('div', { class: 'empty' }, el('div', { text: 'No lessons are available yet.' })));
    ctx.setView(page);
    return;
  }

  const done = course.filter((l) => solved.has(l.id)).length;
  page.appendChild(el('div', { class: 'lessons-top' },
    el('span', { class: 'muted', text: `You have learned ${done} of ${course.length} lessons. A lesson counts as learned once you get one of its practice questions right, or three of the four check questions in a basics lesson. Learned lessons come back in Review as one question, to check you still know them.` })));

  for (const section of SECTION_ORDER) {
    const inSection = course.filter((l) => l.section === section);
    if (!inSection.length) continue;
    const learned = inSection.filter((l) => solved.has(l.id)).length;
    page.appendChild(el('div', { class: 'lesson__bar lessons__section' },
      el('h2', { text: SECTIONS[section].name }),
      el('div', { class: 'row', style: 'gap:18px' },
        el('span', { class: 'muted small', text: `${learned} of ${inSection.length} learned` }),
        section === 'math' ? desmosSwitch() : null)));

    const sheets = el('div', { class: `lessonsheets lessonsheets--${section}` });
    for (const domain of DOMAINS[section]) {
      const inDomain = inSection.filter((l) => l.domain === domain.name);
      if (!inDomain.length) continue;
      const sheet = el('section', { class: 'sheet', 'aria-label': domain.name },
        el('div', { class: 'sheet__head' }, el('h3', { class: 'sheet__title', text: domain.name })));
      for (const skill of domain.skills) {
        const rows = inDomain.filter((l) => l.skill === skill);
        if (!rows.length) continue;
        sheet.appendChild(el('h4', { class: 'sheet__group', text: skill }));
        for (const l of rows) sheet.appendChild(lessonRow(l, solved, refresh));
      }
      sheets.appendChild(sheet);
    }
    page.appendChild(sheets);
  }
  ctx.setView(page);
}

/* ----------------------------------------------------------------- lesson */

/** The way back: to the lesson list, or to Today when this is the hour's lesson. */
function lessonBack(ctx, page, lessonId) {
  const backlink = el('a', { class: 'btn btn--ghost btn--sm backlink', href: '#/learn' }, '← All lessons');
  page.appendChild(backlink);
  const hour = { active: false, back: () => ctx.navigate('#/') };
  isTodaysLearn(lessonId).then((yes) => {
    if (!yes) return;
    hour.active = true;
    backlink.href = '#/';
    backlink.textContent = '← Today';
  }).catch(() => {});
  return hour;
}

/** Previous and next lesson in the lesson list, within the lesson's section. */
function pagerFor(lesson) {
  const list = listOrder(lesson.section);
  return pager(list, list.findIndex((l) => l.id === lesson.id));
}

function pager(lessons, index) {
  const prev = lessons[index - 1];
  const next = lessons[index + 1];
  return el('nav', { class: 'lessonpager', 'aria-label': 'Other lessons' },
    prev ? el('a', { class: 'lessonpager__link', href: `#/learn/${prev.id}` },
      el('span', { class: 'lessonpager__dir', text: 'Previous lesson' }),
      setRich(el('span', {}), prev.title)) : el('span'),
    next ? el('a', { class: 'lessonpager__link lessonpager__link--next', href: `#/learn/${next.id}` },
      el('span', { class: 'lessonpager__dir', text: 'Next lesson' }),
      setRich(el('span', {}), next.title)) : el('span'));
}

export function renderLesson(ctx, id) {
  const rw = RW_LESSONS.find((l) => l.id === id);
  if (rw) return renderRwLesson(ctx, rw);
  const basics = BASICS.find((l) => l.id === id);
  if (basics) return renderBasicsLesson(ctx, basics);

  const lessons = allLessons();
  const index = lessons.findIndex((l) => l.id === id);
  if (index < 0) {
    ctx.navigate('#/learn');
    return;
  }
  const lesson = lessons[index];
  ctx.setTopbarCtx('Lessons');
  ctx.setTopbarExtras(toolButtons());

  const page = el('div', { class: 'page lesson' });
  const hour = lessonBack(ctx, page, lesson.id);
  // The Desmos idea and trap are the lesson unless Desmos has nothing to do here or is switched off.
  const desmos = DESMOS_LESSONS[lesson.id] || null;
  const idea = el('p', { class: 'lesson__idea' });
  const trap = el('span', {});
  page.append(
    el('div', { class: 'today__date', text: `${lesson.domain}, ${lesson.skill}` }),
    setRich(el('h1', {}), lesson.title),
    el('div', { class: 'metaline lesson__meta' },
      el('span', { class: `chip chip--${lesson.difficulty}`, text: lesson.difficulty }),
      el('span', { class: 'chip', text: formatLabel(lesson) }),
      el('a', { class: 'chip chip--link', href: `#/skills/${slugify(lesson.skill)}`, text: 'Skill page' }),
      desmos ? desmosSwitch(() => drawMethod()) : null),
    idea);
  const pointer = basicsFirst(lesson);
  if (pointer) page.appendChild(pointer);

  /* ---- worked example ---- */
  const exampleHost = el('div', {});
  let exampleSeed = 1;
  const showExample = () => {
    exampleHost.replaceChildren(workedExample(lesson, exampleSeed));
  };
  page.append(
    el('div', { class: 'lesson__bar' },
      el('h2', { text: 'Worked example' }),
      el('button', {
        class: 'btn btn--sm', type: 'button',
        onclick: () => { exampleSeed += 1; showExample(); },
      }, 'Another example')),
    exampleHost);

  /* ---- the trap ---- */
  page.appendChild(el('div', { class: 'callout callout--warn lesson__trap' },
    el('strong', { text: 'Watch out. ' }), trap));

  /* ---- practice ---- */
  const tryHost = el('div', { class: 'lesson-try' });
  let turn = 0;
  const showTry = () => {
    const templateId = lesson.templates[turn % lesson.templates.length];
    turn += 1;
    let q = generate({ templateId, seed: randomSeed() });
    // Never repeat the worked example on screen.
    if (q.prompt === generate({ templateId: lesson.id, seed: exampleSeed }).prompt) q = generate({ templateId, seed: randomSeed() });
    tryHost.replaceChildren(tryOne(q, lesson, showTry, hour));
  };
  page.append(el('h2', { text: 'Try one yourself' }), tryHost);
  showTry();

  /** Fills in the idea, example and trap for the method in use; again when the switch changes. */
  function drawMethod() {
    const words = desmos && showDesmosMethods() ? desmos : lesson;
    setRich(idea, words.idea);
    setRich(trap, words.trap);
    showExample();
    tryHost.firstElementChild?.dispatchEvent(new Event('methodchange'));
  }
  drawMethod();

  page.appendChild(pagerFor(lesson));
  ctx.setView(page);
}

/* ------------------------------------------------------------- basics */

/** Three of the four check questions right marks a basics lesson learned. */
export const BASICS_PASS = 3;

/**
 * A basics lesson: the idea in short parts, words to know, worked examples
 * with their steps revealed one at a time, then a four-question check.
 */
function renderBasicsLesson(ctx, lesson) {
  ctx.setTopbarCtx('Lessons');
  if (lesson.section === 'math') ctx.setTopbarExtras(toolButtons());

  const page = el('div', { class: 'page lesson lesson--basics' });
  const hour = lessonBack(ctx, page, lesson.id);
  const desmos = DESMOS_BASICS[lesson.id] || null;
  const desmosPart = desmos ? basicsPart({ heading: 'The Desmos way', ...desmos }, 'basics__desmos') : null;
  if (desmosPart) {
    desmosPart.appendChild(openDesmosButton());
    desmosPart.hidden = !showDesmosMethods();
  }
  // lesson-try hides the pane's own number; the check shows "Question n of 4" itself.
  const checkHost = el('div', { class: 'basicscheck lesson-try' });
  page.append(
    el('div', { class: 'today__date', text: `${lesson.domain}, ${lesson.skill}` }),
    setRich(el('h1', {}), lesson.title),
    el('div', { class: 'metaline lesson__meta' },
      el('span', { class: 'chip chip--basics', text: 'Basics' }),
      el('button', {
        class: 'chip chip--link', type: 'button',
        onclick: () => checkHost.scrollIntoView({ block: 'start' }),
      }, 'Go to the check'),
      el('a', { class: 'chip chip--link', href: `#/skills/${slugify(lesson.skill)}`, text: 'Skill page' }),
      desmos ? desmosSwitch((on) => { desmosPart.hidden = !on; }) : null),
    setRich(el('p', { class: 'lesson__idea' }), lesson.idea));
  if (desmosPart) page.appendChild(desmosPart);

  for (const part of lesson.sections) {
    const block = basicsPart(part);
    const fig = part.figure ? renderFigure(part.figure) : null;
    if (fig) block.appendChild(fig);
    page.appendChild(block);
  }

  page.append(
    el('h2', { text: 'Words to know' }),
    el('dl', { class: 'terms' }, lesson.terms.map((t) => el('div', { class: 'terms__row' },
      setRich(el('dt', {}), t.term),
      setRich(el('dd', {}), t.meaning)))));

  /* ---- worked examples: right/wrong sentences together, problems one by one ---- */
  page.appendChild(el('h2', { text: lesson.examples.length > 1 ? 'Worked examples' : 'Worked example' }));
  let sentences = null;
  for (const x of lesson.examples) {
    if ('ok' in x) {
      if (!sentences) {
        sentences = el('ul', { class: 'rwex' });
        page.appendChild(sentences);
      }
      sentences.appendChild(el('li', { class: `rwex__item ${x.ok ? 'is-ok' : 'is-bad'}` },
        el('span', { class: 'rwex__mark', text: x.ok ? 'Right' : 'Wrong' }),
        el('span', { class: 'rwex__body' },
          setRich(el('span', { class: 'rwex__text' }), x.text),
          x.note ? setRich(el('span', { class: 'rwex__note' }), x.note) : null)));
    } else {
      sentences = null;
      page.appendChild(basicsExample(x, lesson));
    }
  }

  /* ---- the check ---- */
  page.append(
    el('h2', { text: 'Check yourself' }),
    el('p', { class: 'muted', text: `Four questions on this lesson. Get ${BASICS_PASS} right and it counts as learned. The choices come in a new order each time you take it.` }),
    checkHost);
  basicsCheck(checkHost, lesson, hour);

  page.appendChild(pagerFor(lesson));
  ctx.setView(page);
}

/** One headed part of a basics lesson: paragraphs, then an optional list. */
function basicsPart(part, cls = 'basics__part') {
  const block = el('section', { class: cls }, setRich(el('h2', {}), part.heading));
  for (const para of part.body) block.appendChild(setRich(el('p', {}), para));
  if (part.list?.length) block.appendChild(el('ul', { class: 'basics__list' }, part.list.map((item) => setRich(el('li', {}), item))));
  return block;
}

/** The shape the question pane and the tutor expect, built from a lesson's own data. */
function basicsQuestion(lesson, extra) {
  return {
    section: lesson.section,
    domain: lesson.domain,
    skill: lesson.skill,
    difficulty: 'easy',
    ...extra,
  };
}

/** A worked problem: try it, then reveal the steps one at a time, then the answer. */
function basicsExample(x, lesson) {
  const q = basicsQuestion(lesson, {
    format: 'spr',
    prompt: x.problem,
    stimulus: x.passage || null,
    figure: x.figure || null,
    acceptedAnswers: [x.answer],
    steps: { hand: x.steps },
  });
  const steps = [...x.steps, `Answer: ${x.answer}`];
  let shown = 0;

  const wrap = el('div', { class: 'example' });
  // Until the answer is shown, the tutor coaches instead of solving it.
  registerPane(wrap, { kind: 'example', question: q, revealed: () => shown >= steps.length });

  const problem = el('div', { class: 'example__problem' });
  const stimulus = renderStimulus(q);
  if (stimulus) problem.appendChild(stimulus);
  problem.appendChild(setRich(el('div', { class: 'prompt' }), x.problem));
  wrap.appendChild(problem);

  const list = stepList(steps, { revealed: 0 });
  const nextBtn = el('button', { class: 'btn btn--primary btn--sm', type: 'button' }, 'Show next step');
  const allBtn = el('button', { class: 'btn btn--sm', type: 'button' }, 'Show all steps');
  const counter = el('span', { class: 'muted small', 'aria-live': 'polite' });
  const sync = () => {
    [...list.children].forEach((li, i) => { li.hidden = i >= shown; });
    counter.textContent = shown ? `Step ${Math.min(shown, x.steps.length)} of ${x.steps.length}` : 'Try it yourself first.';
    const done = shown >= steps.length;
    nextBtn.hidden = done;
    allBtn.hidden = done;
  };
  nextBtn.addEventListener('click', () => { shown = Math.min(steps.length, shown + 1); sync(); });
  allBtn.addEventListener('click', () => { shown = steps.length; sync(); });

  wrap.append(list, el('div', { class: 'row example__controls' }, nextBtn, allBtn, counter));
  sync();
  return wrap;
}

/** Question `i` of a basics lesson's check, its choices in a new order. */
export function basicsCheckQuestion(lesson, i) {
  const c = lesson.check[i];
  const order = shuffle(c.choices.map((_, k) => k));
  return basicsQuestion(lesson, {
    id: `${lesson.id}-check-${i + 1}`,
    format: 'mc',
    prompt: c.prompt,
    stimulus: c.passage || null,
    figure: c.figure || null,
    choices: order.map((k) => c.choices[k]),
    answer: order.indexOf(c.answer),
    explanation: c.why,
  });
}

/**
 * The four-question check, one question at a time, each with its reason once
 * answered. Choices are shuffled every time it starts, so a retry tests the
 * idea, not where the answer sat.
 */
function basicsCheck(host, lesson, hour) {
  let questions = [];
  let at = 0;
  let right = 0;

  const start = () => {
    questions = lesson.check.map((_, i) => basicsCheckQuestion(lesson, i));
    at = 0;
    right = 0;
    ask();
  };

  const ask = () => {
    const q = questions[at];
    const stimulus = renderStimulus(q);
    let picked = null;
    const draw = () => {
      const answered = picked !== null;
      const pane = renderQuestionPane(q, {
        index: at + 1,
        response: answered ? { value: picked, correct: picked === q.answer } : null,
        readOnly: answered,
        showFeedback: answered,
        toolsEnabled: false,
        onAnswer: (v) => {
          if (picked !== null) return;
          picked = v;
          if (v === q.answer) right += 1;
          draw();
        },
      });
      const last = at === questions.length - 1;
      const actions = answered ? el('div', { class: 'row lesson-try__actions' },
        el('button', {
          class: 'btn btn--primary', type: 'button',
          onclick: () => {
            if (last) { finish(); return; }
            at += 1;
            ask();
            host.scrollIntoView?.({ block: 'start' });
          },
        }, last ? 'See how you did' : 'Next question')) : null;
      host.replaceChildren(
        el('div', { class: 'basicscheck__head muted small', 'aria-live': 'polite' },
          `Question ${at + 1} of ${questions.length}. ${right} right so far.`),
        ...[stimulus, pane, actions].filter(Boolean));
    };
    draw();
  };

  const finish = () => {
    const passed = right >= BASICS_PASS;
    const unit = lessonsForSkill(lesson.skill);
    const next = unit[unit.findIndex((l) => l.id === lesson.id) + 1] || null;
    const drawResult = () => {
      const buttons = el('div', { class: 'row lesson-try__actions' });
      if (passed && hour.active) buttons.appendChild(el('button', { class: 'btn btn--primary', type: 'button', onclick: hour.back }, 'Back to my hour'));
      if (passed && next) {
        buttons.appendChild(el('a', { class: `btn${hour.active ? '' : ' btn--primary'}`, href: `#/learn/${next.id}` },
          isBasics(next) ? 'Next basics lesson' : 'On to the SAT lesson'));
      }
      buttons.appendChild(el('button', {
        class: passed ? 'btn btn--ghost' : 'btn btn--primary', type: 'button', onclick: start,
      }, passed ? 'Take the check again' : 'Try the check again'));
      host.replaceChildren(el('div', { class: `basicscheck__result ${passed ? 'is-pass' : 'is-retry'}`, role: 'status' },
        el('strong', { text: `${right} of ${questions.length} right. ` }),
        el('span', { text: passed
          ? 'This lesson is learned.'
          : `You need ${BASICS_PASS}. Reread the parts the questions you missed came from, then try again.` })),
      buttons);
    };
    if (passed) {
      markSolved(lesson.id);
      // Passing completes this lesson's step in today's hour, if it has one.
      noteLearned(lesson.id).then((wasHour) => { if (wasHour && !hour.active) { hour.active = true; drawResult(); } }).catch(() => {});
    }
    drawResult();
  };

  start();
}

/* ------------------------------------------------- Reading and Writing */

/** Your latest attempt at each question, by question id. */
export function lastAttempts(attempts) {
  const last = new Map();
  for (const a of attempts) {
    const prev = last.get(a.questionId);
    if (!prev || a.ts > prev.ts) last.set(a.questionId, a);
  }
  return last;
}

async function renderRwLesson(ctx, lesson) {
  ctx.setTopbarCtx('Lessons');
  const [questions, attempts] = await Promise.all([
    getQuestions(lesson.questions),
    db.allAttempts().catch(() => []),
  ]);

  // Questions you have not answered first, then ones you missed, then the
  // rest; easiest first within each.
  const last = lastAttempts(attempts);
  const tier = (q) => { const a = last.get(q.id); return a ? (a.correct ? 2 : 1) : 0; };
  const pool = questions.sort((a, b) => tier(a) - tier(b) || DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty]);

  const page = el('div', { class: 'page lesson' });
  const hour = lessonBack(ctx, page, lesson.id);
  page.append(
    el('div', { class: 'today__date', text: `${lesson.domain}, ${lesson.skill}` }),
    el('h1', { text: lesson.title }),
    el('div', { class: 'metaline lesson__meta' },
      el('span', { class: `chip chip--${lesson.difficulty}`, text: lesson.difficulty }),
      el('span', { class: 'chip', text: `${lesson.questions.length} practice questions` }),
      el('a', { class: 'chip chip--link', href: `#/skills/${slugify(lesson.skill)}`, text: 'Skill page' })),
    el('p', { class: 'lesson__idea', text: lesson.idea }),
    basicsFirst(lesson) || '',
    el('h2', { text: 'The method' }),
    el('ol', { class: 'steps steps--method' }, lesson.steps.map((s) => el('li', {}, el('span', { class: 'steps__text', text: s })))));

  if (lesson.examples?.length) {
    page.append(
      el('h3', { class: 'example__h', text: 'In a sentence' }),
      el('ul', { class: 'rwex' }, lesson.examples.map((x) => el('li', { class: `rwex__item ${x.ok ? 'is-ok' : 'is-bad'}` },
        el('span', { class: 'rwex__mark', text: x.ok ? 'Right' : 'Wrong' }),
        el('span', { class: 'rwex__body' },
          el('span', { class: 'rwex__text', text: x.text }),
          x.note ? el('span', { class: 'rwex__note', text: x.note }) : null)))));
  }

  /* ---- worked example ---- */
  let exampleAt = 0;
  const exampleHost = el('div', {});
  const showExample = () => exampleHost.replaceChildren(pool.length
    ? rwWorkedExample(pool[exampleAt % pool.length])
    : el('p', { class: 'muted', text: 'This lesson has no questions in the bank yet.' }));
  page.append(
    el('div', { class: 'lesson__bar' },
      el('h2', { text: 'Worked example' }),
      pool.length > 2 ? el('button', {
        class: 'btn btn--sm', type: 'button',
        onclick: () => { exampleAt += 1; showExample(); },
      }, 'Another example') : null),
    exampleHost);
  showExample();

  page.append(
    el('div', { class: 'callout callout--warn lesson__trap' },
      el('strong', { text: 'Watch out. ' }), el('span', { text: lesson.trap })),
    el('p', { class: 'muted small', style: 'margin-top:12px' },
      'Test yourself on the rules behind it: ',
      el('a', { href: `#/method/${slugify(lesson.skill)}`, text: `flashcards for ${lesson.skill}` }),
      '.'));

  /* ---- practice ---- */
  // Walks the pool in order (unanswered first), skipping the worked example.
  const tryHost = el('div', { class: 'lesson-try' });
  let tryAt = 0;
  const showTry = (scroll = true) => {
    const exampleId = pool.length ? pool[exampleAt % pool.length].id : null;
    let q = null;
    for (let k = 0; k < pool.length; k += 1) {
      const candidate = pool[(tryAt + k) % pool.length];
      if (candidate.id === exampleId) continue;
      q = candidate;
      tryAt = (tryAt + k + 1) % pool.length;
      break;
    }
    tryHost.replaceChildren(q
      ? tryOne(q, lesson, () => showTry(), hour, { record: true })
      : el('p', { class: 'muted', text: 'No other questions to try yet.' }));
    if (scroll) tryHost.scrollIntoView?.({ block: 'start' });
  };
  page.append(el('h2', { text: 'Try one yourself' }), tryHost);
  showTry(false);

  page.appendChild(pagerFor(lesson));
  ctx.setView(page);
}

/**
 * A bank question worked through choice by choice: each wrong choice and why
 * it fails, then the right one. Answer it in your head before you start.
 */
function rwWorkedExample(q) {
  const notes = q.distractorNotes || [];
  const order = q.choices.map((_, i) => i).filter((i) => i !== q.answer);
  order.push(q.answer);
  let shown = 0;

  const wrap = el('div', { class: 'example' });
  // Until the right choice is shown, the tutor coaches instead of answering.
  registerPane(wrap, { kind: 'example', question: q, revealed: () => shown >= order.length });

  const problem = el('div', { class: 'example__problem' });
  const stimulus = renderStimulus(q);
  if (stimulus) problem.appendChild(stimulus);
  problem.appendChild(setRich(el('div', { class: 'prompt' }), q.prompt));
  const choices = el('ol', { class: 'exchoices' }, q.choices.map((c, i) => el('li', {},
    el('span', { class: 'dnotes__k', text: LETTERS[i] }),
    setRich(el('span', {}), c))));
  problem.appendChild(choices);
  wrap.appendChild(problem);

  const plain = (note) => String(note || '').replace(/^(Correct|Incorrect)\.\s*/, '');
  const list = el('ol', { class: 'steps steps--choices' }, order.map((i) => el('li', { class: i === q.answer ? 'is-answer' : '' },
    el('span', { class: 'steps__text' },
      el('strong', { text: i === q.answer ? `${LETTERS[i]} is right. ` : `Not ${LETTERS[i]}. ` }),
      setRich(el('span', {}), plain(notes[i]) || (i === q.answer ? q.explanation : ''))))));

  const nextBtn = el('button', { class: 'btn btn--primary btn--sm', type: 'button' }, 'Show next step');
  const allBtn = el('button', { class: 'btn btn--sm', type: 'button' }, 'Show all steps');
  const counter = el('span', { class: 'muted small', 'aria-live': 'polite' });
  const sync = () => {
    [...list.children].forEach((li, i) => { li.hidden = i >= shown; });
    counter.textContent = shown ? `Step ${shown} of ${order.length}` : 'Pick an answer in your head first.';
    const done = shown >= order.length;
    nextBtn.hidden = done;
    allBtn.hidden = done;
    choices.children[q.answer]?.classList.toggle('is-key', done);
  };
  nextBtn.addEventListener('click', () => { shown = Math.min(order.length, shown + 1); sync(); });
  allBtn.addEventListener('click', () => { shown = order.length; sync(); });

  wrap.append(
    el('h3', { class: 'example__h', text: 'Choice by choice' }),
    list,
    el('div', { class: 'row example__controls' }, nextBtn, allBtn, counter));
  sync();
  return wrap;
}

/**
 * The example problem with its steps revealed one at a time: the Desmos ones
 * where Desmos can do it, with the by-hand method in a fold once it is solved.
 */
function workedExample(lesson, seed) {
  const q = generate({ templateId: lesson.id, seed });
  const main = mainSteps(q);
  const total = main.steps.length;
  let shown = Math.min(1, total);
  const wrap = el('div', { class: 'example' });
  // Until the last step is shown, the tutor coaches instead of solving it.
  registerPane(wrap, { kind: 'example', question: q, revealed: () => shown >= total });

  const problem = el('div', { class: 'example__problem' });
  const stimulus = renderStimulus(q);
  if (stimulus) problem.appendChild(stimulus);
  problem.appendChild(setRich(el('div', { class: 'prompt' }), q.prompt));

  let choices = null;
  let sprAnswer = null;
  if (q.format === 'mc') {
    choices = el('ol', { class: 'exchoices' }, q.choices.map((c, i) => el('li', {},
      el('span', { class: 'dnotes__k', text: LETTERS[i] }),
      setRich(el('span', {}), c))));
    problem.appendChild(choices);
  } else {
    const answer = (q.acceptedAnswers && q.acceptedAnswers[0]) ?? String(q.answerValue);
    sprAnswer = el('p', { class: 'example__spr', text: 'Grid-in: you type the answer.' });
    sprAnswer.dataset.answer = answer;
    problem.appendChild(sprAnswer);
  }
  wrap.appendChild(problem);

  const list = stepList(main.steps, { revealed: shown, main: true, desmos: main.desmos });
  const nextBtn = el('button', { class: 'btn btn--primary btn--sm', type: 'button' }, 'Show next step');
  const allBtn = el('button', { class: 'btn btn--sm', type: 'button' }, 'Show all steps');
  const counter = el('span', { class: 'muted small', 'aria-live': 'polite' });
  // The sketch of the solution and the by-hand method appear with the last step.
  const pic = stepFigure(q);
  const byHand = main.desmos ? byHandFold(q, lesson) : null;

  const sync = () => {
    [...list.children].forEach((li, i) => { li.hidden = i >= shown; });
    counter.textContent = `Step ${shown} of ${total}`;
    const done = shown >= total;
    nextBtn.hidden = done;
    allBtn.hidden = done;
    if (pic) pic.hidden = !done;
    if (byHand) byHand.hidden = !done;
    if (done) {
      if (choices) choices.children[q.answer]?.classList.add('is-key');
      if (sprAnswer) sprAnswer.textContent = `Grid-in answer: ${sprAnswer.dataset.answer}`;
    }
  };
  nextBtn.addEventListener('click', () => {
    shown = Math.min(total, shown + 1);
    sync();
  });
  allBtn.addEventListener('click', () => { shown = total; sync(); });

  wrap.append(...[
    el('h3', { class: 'example__h', text: main.desmos ? 'With Desmos' : 'Step by step' }),
    !main.desmos && showDesmosMethods() ? el('p', { class: 'muted small', text: NO_DESMOS_NOTE }) : null,
    list,
    pic,
    el('div', { class: 'row example__controls' }, nextBtn, allBtn, main.desmos ? openDesmosButton() : null, counter),
    byHand,
  ].filter(Boolean));
  sync();
  return wrap;
}

/**
 * One practice question, answered in place, with the steps afterwards.
 * `record` saves the answer as a lesson attempt (bank questions only).
 */
function tryOne(q, lesson, onNext, hour = { active: false }, { record = false } = {}) {
  const host = el('div', {});
  // The graph or table the question refers to. Built once; each redraw moves it back in.
  const stimulus = renderStimulus(q);
  let value = null;
  let checked = false;

  const draw = () => {
    const response = checked ? { value, correct: gradeQuestion(q, value).correct } : (value === null ? null : { value });
    const pane = renderQuestionPane(q, {
      response,
      readOnly: checked,
      showFeedback: checked,
      toolsEnabled: false,
      onAnswer: (v) => {
        value = v;
        if (q.format === 'mc') { checked = true; finish(); }
      },
    });
    // Steps open by default here: this is where the method is being learned.
    pane.querySelector('.stepsbox')?.setAttribute('open', '');
    const actions = el('div', { class: 'row lesson-try__actions' });
    if (!checked && q.format === 'spr') {
      actions.appendChild(el('button', {
        class: 'btn btn--primary', type: 'button',
        onclick: () => { if (value !== null && String(value).trim()) { checked = true; finish(); } },
      }, 'Check answer'));
    }
    if (!checked && mainSteps(q).desmos) actions.appendChild(openDesmosButton());
    if (checked) {
      actions.appendChild(el('button', { class: 'btn btn--primary', type: 'button', onclick: onNext }, 'Try another'));
      if (hour.active) actions.appendChild(el('button', { class: 'btn', type: 'button', onclick: hour.back }, 'Back to my hour'));
    }
    host.replaceChildren(...[stimulus, pane, actions].filter(Boolean));
  };

  const finish = () => {
    if (gradeQuestion(q, value).correct) markSolved(lesson.id);
    if (record) recordLessonAnswer(q, value).catch((error) => console.warn('Could not save the answer:', error));
    draw();
    // Working one through, right or wrong, completes the hour's Learn step.
    noteLearned(lesson.id).then((wasHour) => { if (wasHour && !hour.active) { hour.active = true; draw(); } }).catch(() => {});
  };

  draw();
  host.addEventListener('methodchange', draw);
  return host;
}
