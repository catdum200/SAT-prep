/**
 * Today: the home screen. Leads with the daily hour (js/hour.js): review,
 * then the day's lessons and quizzes, picked from where you are in the
 * course. A new skill starts from its basics, nothing is quizzed before it
 * is taught, and about once a week, once a section is mostly taught, a timed
 * module takes the place of the rest. The skills sheet sits beside it. No
 * score up front: the hour is the point.
 */

import { el, formatDate, confirmDialog } from '../util.js';
import * as db from '../db.js';
import * as srs from '../srs.js';
import * as session from '../session.js';
import { isAttempted, checkResults } from '../check.js';
import { SECTIONS, PRACTICE_MODES, ALL_SKILLS, slugify } from '../framework.js';
import { skillStats, mixedQuizSkills } from '../mastery.js';
import { setRich } from '../mathtext.js';
import { skillSheet, whyNext } from './skills.js';
import { courseLessons, findLesson, solvedSet, enrollLearned, knownNow } from './learn.js';
import { launch } from './launch.js';
import * as hour from '../hour.js';

const DAY = 86_400_000;
const startOfDay = hour.startOfDay;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const SKILL_SECTION = new Map(ALL_SKILLS.map((s) => [s.skill, s.section]));

const isLessonSlot = (slot) => slot.kind === 'lesson' || slot.kind === 'method';

export async function renderToday(ctx) {
  ctx.setTopbarCtx('');
  await enrollLearned();

  const [attempts, srsStats, srsItems, active, sessions, testDate, introduced] = await Promise.all([
    db.allAttempts(),
    knownNow().then((known) => srs.stats(Date.now(), known)),
    db.srsAll(),
    session.findActiveSession(),
    db.completedSessions(),
    srs.getTestDate(),
    srs.newCardsIntroducedToday(),
  ]);
  const stats = skillStats(attempts);
  const today = startOfDay();

  const lessons = courseLessons();
  const solved = solvedSet();
  // New flashcards and quizzes stick to the skills you have been taught.
  const check = checkResults(attempts, lessons);
  const taught = hour.taughtSkills({ lessons, solved: new Set([...solved, ...check.passed]), stats });
  const [plan, unseen] = await Promise.all([
    hour.todaysPlan({
      stats,
      lessons,
      solved,
      check,
      daysSinceTimed: hour.daysSinceTimed(sessions),
    }),
    srs.unseenCards({ allowed: taught }),
  ]);
  const slots = hour.planSlots(plan);

  const dueQ = (srsStats.dueByKind.question || 0) + (srsStats.dueByKind.skill || 0);
  const dueC = srsStats.dueByKind.card || 0;
  const dueL = srsStats.dueByKind.lesson || 0;
  const newLeft = Math.max(0, Math.min(srs.NEW_CARDS_PER_DAY - introduced, unseen.length));
  const status = hour.stepStatus(plan, {
    today, sessions, srsItems, review: { due: dueL + dueQ + dueC, newLeft },
  });
  const left = hour.minutesLeft(plan, status);
  const finished = left === 0;
  const days = finished ? await hour.markDayFinished() : await hour.finishedDays();

  const page = el('div', { class: 'page page--wide' });
  // Room for the 3D answer sheet: one bubble per lesson, a pencil at the next.
  const sheet = el('div', { class: 'hero__scene', 'aria-hidden': 'true' });
  page.append(el('div', { class: 'hero' }, el('div', { class: 'hero__text' },
    el('div', { class: 'today__date', text: new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) }),
    el('h1', { text: 'Today' }),
    testDayLine(ctx, testDate)), sheet));

  if (active) page.appendChild(resumeCard(ctx, active));

  /* ---------------- the hour ---------------- */

  const total = hour.stepIds(plan).reduce((n, id) => n + hour.stepMinutes(plan, id), 0);
  const head = el('div', { class: 'hourhead' },
    el('h2', { text: plan.number > 1 ? `Hour ${plan.number} today` : 'Your hour' }),
    el('span', { class: 'hourhead__left', text: finished
      ? 'Done for today'
      : left === total ? `About ${total} minutes` : `About ${left} minutes left` }));

  const intro = el('p', { class: 'hourintro', text: introText(plan, slots) + (plan.fromTest && !plan.pacing ? ' Today’s lesson was picked because your “What do I know?” test showed you need it.' : '') });

  const steps = buildSteps(ctx, plan, status, { stats, dueL, dueQ, dueC, newLeft });
  const firstOpen = steps.find((s) => !s.done);
  const tasks = el('ol', { class: 'tasks hour', 'aria-label': 'Your hour' });
  for (const s of steps) tasks.appendChild(task({ ...s, current: s === firstOpen }));

  const leftCol = el('div', {}, head, intro, tasks);

  if (finished) {
    leftCol.appendChild(doneCard(attempts, today, plan.number || 1));
    const more = keepGoing(ctx, { plan, lessons, solved, stats, taught, check });
    if (more) leftCol.appendChild(more);
  }
  const lessonsDone = slots.filter(isLessonSlot).every((s) => status[s.step]);
  leftCol.appendChild(courseCard({ lessons, solved, testDate, stats, learnedToday: Boolean(plan.pacing) || lessonsDone }));
  leftCol.appendChild(weekCard(days));

  const extras = el('p', { class: 'muted small', style: 'margin-top:14px' });
  const fullNote = fullTestNote(testDate, sessions, today);
  if (fullNote) extras.append(fullNote, ' ');
  extras.append('Want something else? ', el('a', { href: '#/modes' }, 'See every practice mode'), '.');
  leftCol.appendChild(extras);

  const right = el('div', {},
    el('h2', { text: 'Skills', style: 'margin-top:0' }),
    skillSheet(ctx, stats, plan.focus.section, { nextSkill: plan.focus.skill, compact: true }),
    el('p', { class: 'muted small', style: 'margin-top:12px' },
      el('a', { href: '#/skills' }, 'Both sections and what each level needs')));

  page.appendChild(el('div', { class: 'today' }, leftCol, right));
  ctx.setView(page);

  const nextId = slots.find((s) => s.kind === 'lesson' && !status[s.step] && !solved.has(s.id))?.id;
  const bubbles = (section) => lessons.filter((l) => (l.section || SKILL_SECTION.get(l.skill)) === section)
    .map((l) => ({ id: l.id, learned: solved.has(l.id) }));
  let unmount = null;
  let gone = false;
  ctx.onLeave(() => { gone = true; unmount?.(); });
  import('../scene.js')
    .then((scene) => { if (!gone) unmount = scene.mountSheet(sheet, { sections: [bubbles('rw'), bubbles('math')], nextId }); })
    .catch(() => { sheet.hidden = true; });
}

/** One line on what today's hour is for. */
function introText(plan, slots) {
  if (plan.pacing) {
    return 'Pacing day. Once a week the hour swaps the lessons and quizzes for one timed module, so you practise working against the clock.';
  }
  if (plan.number > 1) {
    const what = slots.some((s) => s.basics)
      ? `a new skill, ${shortSkill(plan.focus.skill)}: the basics in plain words, then the SAT lesson that builds on them`
      : 'the next lesson, then practice that puts it to use';
    return `This hour picks up the course where you are: ${what}. Stop whenever you like; tomorrow starts from the next lesson you haven't done.`;
  }
  const mixed = slots.some((s) => s.kind === 'mixed');
  const quiz = slots.some((s) => s.kind === 'skill' || s.kind === 'mixed');
  if (slots.some((s) => s.basics)) {
    return `A new skill today: ${shortSkill(plan.focus.skill)}. Review first while you are fresh, then the basics in plain words, then the SAT lesson that builds on them${quiz ? ', then practice on what you have learned so far' : ''}. Do them in order.`;
  }
  return `Do these in order, every day. Review first while you are fresh, then learn one method and use it straight away${mixed ? ', then mix it with other skills the way the test does' : ''}.`;
}

/* ------------------------------------------------------------------ steps */

function buildSteps(ctx, plan, status, { stats, dueL, dueQ, dueC, newLeft }) {
  const out = [];
  const go = (label, onclick) => ({ label, onclick });

  // 1. Review.
  const parts = [];
  if (dueL) parts.push(`${dueL} ${dueL === 1 ? 'lesson' : 'lessons'} to check`);
  if (dueQ) parts.push(`${dueQ} missed ${dueQ === 1 ? 'question' : 'questions'} to re-solve`);
  if (dueC) parts.push(`${dueC} ${dueC === 1 ? 'flashcard' : 'flashcards'} due`);
  if (newLeft) parts.push(`${newLeft} new ${newLeft === 1 ? 'flashcard' : 'flashcards'}`);
  const stillDue = dueL + dueQ + dueC + newLeft;
  out.push({
    id: 'review',
    done: status.review,
    minutes: hour.MINUTES.review,
    title: 'Review',
    why: status.review
      ? (status.reviewedToday
        ? `${status.reviewedToday} ${status.reviewedToday === 1 ? 'item' : 'items'} reviewed today.${stillDue ? ` ${stillDue} more can wait until tomorrow.` : ''}`
        : 'Nothing is due today.')
      : `${listJoin(parts)}. Recalling things just as you start to forget them is what makes them stick.${stillDue > hour.REVIEW_ENOUGH ? ' Flashcard sets stop when the 10 minutes are up; the rest can wait.' : ''}`,
    action: status.review && !stillDue ? null : go(status.review ? 'Review more' : 'Start review', () => ctx.navigate('#/review')),
  });

  if (plan.pacing) {
    const section = SECTIONS[plan.pacing.section];
    out.push({
      id: 'timed',
      done: status.timed,
      minutes: hour.MINUTES.timed,
      title: `Timed module: ${section.name}`,
      why: status.timed
        ? 'Done. Read the explanation for every question you missed before you stop.'
        : `${section.minutesPerModule} minutes on the clock, like the real test. Then read the explanation for every question you missed.`,
      action: go(status.timed ? 'Another module' : 'Start module', (e) => launch(ctx, { mode: 'module', section: plan.pacing.section }, e)),
      extra: status.timed ? null : el('button', {
        class: 'btn btn--ghost btn--sm', type: 'button',
        onclick: async () => { await hour.skipPacing(); ctx.navigate('#/', { reload: true }); },
      }, 'Not today'),
    });
    return out;
  }

  // 2. The day's lessons and quizzes. A quiz waits until the hour's lessons are
  // done, so nothing is practised before it is taught.
  const lessonsLeft = hour.planSlots(plan).filter((s) => isLessonSlot(s) && !status[s.step]).length;
  for (const slot of hour.planSlots(plan)) out.push(slotStep(ctx, plan, slot, status, stats, lessonsLeft));
  return out;
}

/** One lesson or quiz of the hour, as a step. */
function slotStep(ctx, plan, slot, status, stats, lessonsLeft = 0) {
  const done = Boolean(status[slot.step]);
  const base = { id: slot.step, done, minutes: slot.minutes };
  const go = (label, onclick, disabled = false) => ({ label, onclick, disabled });
  const locked = !done && lessonsLeft > 0;
  const wait = locked ? ` Opens once you have done today's ${lessonsLeft === 1 ? 'lesson' : 'lessons'} above.` : '';

  if (isLessonSlot(slot)) {
    const lesson = slot.kind === 'lesson' ? findLesson(slot.id) : null;
    if (lesson?.kind === 'basics') {
      return {
        ...base,
        title: 'Basics: ',
        richTitle: lesson.title,
        why: `${lesson.skill} from the beginning: the idea in plain words, worked examples, then a four-question check. Three right and it counts as learned.`,
        action: go(done ? 'Open again' : 'Open lesson', () => ctx.navigate(`#/learn/${lesson.id}`)),
      };
    }
    if (lesson) {
      const level = `${lesson.difficulty[0].toUpperCase()}${lesson.difficulty.slice(1)}`;
      return {
        ...base,
        title: 'Learn: ',
        richTitle: lesson.title,
        why: `${level} lesson on ${lesson.skill}: the method, a worked example, the usual trap, then one to try yourself.`,
        action: go(done ? 'Open again' : 'Open lesson', () => ctx.navigate(`#/learn/${lesson.id}`)),
      };
    }
    const slug = slot.kind === 'method' && slot.id ? slot.id : slugify(plan.focus.skill);
    return {
      ...base,
      title: `Learn: how to answer ${plan.focus.skill}`,
      why: 'The method and the rules behind it, as a quick self-test: answer each one in your head, then check.',
      action: go(done ? 'Open again' : 'Open', () => ctx.navigate(`#/method/${slug}`)),
    };
  }

  // Lessons gone through today count as taught for the quizzes after them.
  const alsoTaught = hour.planSlots(plan).filter((s) => s.kind === 'lesson' && status[s.step]).map((s) => s.id);

  if (slot.kind === 'skill') {
    const stat = stats.get(slot.skill);
    const level = stat?.level ?? 0;
    return {
      ...base,
      title: `Practise: ${slot.skill}`,
      why: `${slot.size} questions pitched at your level, easiest first, with the explanation after each.${stat ? ` ${whyNext(stat)}` : ''}${wait}`,
      action: go(done ? 'Another set' : 'Start quiz',
        (e) => launch(ctx, { mode: 'skill', skills: [slot.skill], limit: slot.size, level, alsoTaught }, e), locked),
    };
  }

  const levels = Object.fromEntries(slot.skills.map((s) => [s, stats.get(s)?.level ?? 0]));
  return {
    ...base,
    title: `Mixed quiz: ${SECTIONS[slot.section].name}`,
    why: `${slot.size} questions across ${listJoin(slot.skills.map(shortSkill))}, each pitched at your level in that skill. Mixing skills trains you to spot which method a question needs, the way the real test does.${wait}`,
    action: go(done ? 'Another set' : 'Start quiz',
      (e) => launch(ctx, { mode: 'mixed', skills: slot.skills, limit: slot.size, levels, alsoTaught }, e), locked),
  };
}

function task({ id, done, current, minutes, title, richTitle, why, action, extra }) {
  const titleNode = el('div', { class: 'task__title' }, title);
  if (richTitle) titleNode.appendChild(setRich(el('span', {}), richTitle));
  titleNode.appendChild(el('span', { class: 'task__min', text: `${minutes} min` }));
  const button = action ? el('button', {
    class: current ? 'btn btn--primary' : done ? 'btn btn--ghost btn--sm' : 'btn',
    type: 'button',
    disabled: action.disabled || undefined,
    onclick: action.onclick,
  }, action.label) : null;
  return el('li', { class: `task${done ? ' is-done' : ''}${current ? ' is-current' : ''}`, 'data-step': id },
    titleNode,
    el('div', { class: 'task__why', text: why }),
    button || extra ? el('div', { class: 'task__go' }, button, extra || null) : null);
}

/* ---------------------------------------------------------- after the hour */

function doneCard(attempts, today, hours = 1) {
  const todays = attempts.filter((a) => (a.ts || 0) >= today && a.answered !== false);
  const right = todays.filter((a) => a.correct).length;
  return el('div', { class: 'hourdone' },
    el('strong', { text: hours > 1 ? `That is ${hours} hours today.` : 'That is your hour.' }),
    el('span', { text: todays.length
      ? ` You answered ${todays.length} ${todays.length === 1 ? 'question' : 'questions'} today and got ${right} right. Anything you missed comes back in review in a day or so, or once you have learned its lesson.`
      : ' Anything you miss in practice comes back in review in a day or so, or once you have learned its lesson.' }),
    el('span', { text: ' Still unsure about one? Open it from the results page and ask the tutor why.' }));
}

/**
 * More once the hour is done: another whole hour, the course's next lesson
 * on its own (the one another hour would open with), and another quiz on
 * what you have been taught in today's skill's section.
 */
function keepGoing(ctx, { plan, lessons, solved, stats, taught, check }) {
  const first = hour.planSlots(hour.anotherHour(plan, { lessons, solved, stats, check }))[0];
  const next = first?.kind === 'lesson' && !solved.has(first.id) ? findLesson(first.id) : null;
  const section = plan.focus.section;
  const allowed = new Set([...taught].filter((s) => stats.get(s)?.section === section));
  const skills = allowed.size ? mixedQuizSkills(stats, { section, allowed, keep: hour.skillsPassed(lessons, check) }) : [];
  const levels = Object.fromEntries(skills.map((s) => [s, stats.get(s)?.level ?? 0]));

  const rows = el('ul', { class: 'keepgoing__list' });
  const another = el('button', {
    class: 'btn btn--sm btn--primary', type: 'button',
    onclick: async () => {
      another.disabled = true;
      try {
        await hour.startAnotherHour({ lessons, solved, stats, check });
        ctx.navigate('#/', { reload: true });
      } catch (error) {
        console.warn('Could not start another hour:', error);
        another.disabled = false;
      }
    },
  }, 'Start another hour');
  rows.appendChild(el('li', { class: 'keepgoing__another' }, another,
    el('span', { text: `${next ? 'The next lesson in the course' : 'A refresher on your weakest skill'}, then practice on it, set out like this hour. Stop whenever you like: tomorrow starts from the next lesson you haven't done.` })));
  if (next) {
    rows.appendChild(el('li', {},
      el('a', { class: 'btn btn--sm', href: `#/learn/${next.id}` }, next.kind === 'basics' ? 'Next basics lesson' : 'Next lesson'),
      el('span', {}, setRich(el('span', {}), next.title), el('span', { class: 'muted', text: `, ${next.skill}` }))));
  }
  if (skills.length > 1) {
    rows.appendChild(el('li', {},
      el('button', {
        class: 'btn btn--sm', type: 'button',
        onclick: (e) => launch(ctx, { mode: 'mixed', skills, limit: hour.MIXED_QUIZ_SIZE, levels }, e),
      }, 'Mixed quiz'),
      el('span', { text: `${hour.MIXED_QUIZ_SIZE} more ${SECTIONS[section].name} questions across ${listJoin(skills.map(shortSkill))}.` })));
  } else if (skills.length === 1) {
    rows.appendChild(el('li', {},
      el('button', {
        class: 'btn btn--sm', type: 'button',
        onclick: (e) => launch(ctx, { mode: 'skill', skills, limit: hour.SKILL_QUIZ_SIZE, level: levels[skills[0]] }, e),
      }, 'Skill quiz'),
      el('span', { text: `${hour.SKILL_QUIZ_SIZE} more questions on ${shortSkill(skills[0])}.` })));
  }
  return el('section', { class: 'keepgoing', 'aria-label': 'Keep going' },
    el('h3', { text: 'Keep going' }),
    el('p', { class: 'muted small', text: 'Time for more? Each lesson you learn now is one fewer later, and every question you answer feeds your review.' }),
    rows);
}

/** Where the course stands, and the pace that finishes it before the test. */
function courseCard({ lessons, solved, testDate, stats, learnedToday }) {
  // Once today's lessons are done, the next ones count from tomorrow.
  const now = learnedToday ? Date.now() + DAY : Date.now();
  const p = hour.courseProgress({ lessons, solved, testDate, now, stats });
  const mastered = `${p.mastered} of ${p.skills} skills Mastered.`;
  const text = [];
  if (!p.left) {
    text.push(`You have learned all ${p.total} lessons. ${mastered} From here the hour works toward Mastered in every skill: review, then quizzes on your weakest skills, harder as your level rises.`);
  } else {
    text.push(`${p.learned} of ${p.total} lessons learned: Reading and Writing ${p.rw.learned} of ${p.rw.total}, Math ${p.math.learned} of ${p.math.total}. ${mastered}`);
    const [y, m, d] = p.finishDay.split('-').map(Number);
    const finish = formatDate(new Date(y, m - 1, d).getTime());
    if (p.perDay && p.perDay > 1) {
      // The hour teaches about left / lessonDays lessons a day; the rest come from extra hours.
      const extra = Math.max(1, Math.ceil(((p.perDay - 1) * p.left) / p.lessonDays));
      // Counted from today, to match the test-day line above.
      const days = Math.ceil((testDate - startOfDay()) / DAY);
      text.push(`Your test is ${days} ${days === 1 ? 'day' : 'days'} away. To learn them all ${days > 7 ? 'with a week to spare' : 'before it'}, learn about ${extra} more ${extra === 1 ? 'lesson' : 'lessons'} a day: once your hour is done, start another or take the next lesson from Keep going.`);
    } else if (p.daysToTest !== null && p.daysToTest > 0) {
      text.push(`At the hour's pace you will have learned them all around ${finish}, with time before your test for review and full practice tests. After that, the hour is practice until every skill is Mastered.`);
    } else {
      text.push(`At the hour's pace you will have learned them all around ${finish}. After that, the hour is practice until every skill is Mastered.`);
    }
  }
  return el('div', { class: 'course' },
    el('div', { class: 'course__bar', role: 'img', 'aria-label': `${p.learned} of ${p.total} lessons learned` },
      el('span', { class: 'course__fill', style: `width:${p.total ? Math.round((100 * p.learned) / p.total) : 0}%` })),
    el('p', { class: 'course__text' }, text.join(' '), ' ', el('a', { href: '#/learn' }, 'All lessons'), '.'));
}

function weekCard(days) {
  const strip = hour.weekStrip(days);
  const count = hour.streak(days);
  return el('div', { class: 'week', role: 'group', 'aria-label': 'This week' },
    el('ol', { class: 'week__days' }, strip.map((d, i) => el('li', {
      class: `week__day${d.isToday ? ' is-today' : ''}`,
      'aria-label': `${WEEKDAYS[i]}: ${d.done ? 'hour done' : d.isFuture ? 'still to come' : 'not done'}`,
    },
      el('span', { class: `bubble${d.done ? ' is-filled' : ''}`, 'aria-hidden': 'true' }),
      el('span', { class: 'week__name', text: WEEKDAYS[i], 'aria-hidden': 'true' })))),
    el('span', { class: 'week__streak', text: count
      ? `${count} ${count === 1 ? 'day' : 'days'} in a row`
      : 'Finish today’s hour to start a streak' }));
}

/** A weekly full test on top of the hour once the test is under four weeks away. */
function fullTestNote(testDate, sessions, today) {
  if (!testDate) return null;
  const daysLeft = Math.ceil((testDate - today) / DAY);
  if (daysLeft > 28 || daysLeft <= 2) return null;
  const lastFull = sessions.filter((s) => s.mode === 'full' || s.mode === 'adaptive')
    .reduce((t, s) => Math.max(t, s.finishedAt || 0), 0);
  if (lastFull && today - startOfDay(lastFull) < 7 * DAY) return null;
  return el('span', {},
    `Your test is ${daysLeft} days away. Once a week, on top of your hour, take a `,
    el('a', { href: '#/setup/adaptive' }, 'full adaptive practice test'),
    ': 2 hours 14 minutes of testing plus a 10-minute break.');
}

/* ------------------------------------------------------------------ parts */

function testDayLine(ctx, testDate) {
  const wrap = el('div', { class: 'testday' });
  const input = el('input', {
    class: 'input',
    type: 'date',
    'aria-label': 'Test date',
    style: 'width:auto;padding:6px 10px',
    min: localIsoDate(Date.now()),
  });

  const save = async () => {
    if (!input.value) return;
    const [y, m, d] = input.value.split('-').map(Number);
    await srs.setTestDate(new Date(y, m - 1, d).getTime());
    ctx.navigate('#/', { reload: true });
  };

  if (testDate && testDate >= startOfDay()) {
    const days = Math.ceil((testDate - startOfDay()) / DAY);
    wrap.append(
      el('span', {}, 'Test day ', el('strong', { text: formatDate(testDate) }), `, ${days === 0 ? 'today' : `${days} ${days === 1 ? 'day' : 'days'} away`}.`),
      el('button', {
        class: 'btn btn--ghost btn--sm', type: 'button',
        onclick: () => { wrap.replaceChildren(input, saveBtn(save)); input.focus(); },
      }, 'Change'));
  } else {
    wrap.append(
      el('span', { text: 'When is your SAT? Reviews are spaced to finish before it.' }),
      input,
      saveBtn(save));
  }
  return wrap;
}

function localIsoDate(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function saveBtn(save) {
  return el('button', { class: 'btn btn--sm', type: 'button', onclick: save }, 'Save date');
}

function resumeCard(ctx, active) {
  const stage = active.stages[active.stageIndex];
  const answered = Object.values(active.responses || {}).filter(isAttempted).length;
  const total = session.totalQuestions(active);
  return el('div', { class: 'resume' },
    el('div', { class: 'resume__text' },
      el('div', { class: 'resume__title', text: `${PRACTICE_MODES[active.mode]?.name || 'Practice'} in progress` }),
      el('div', { class: 'resume__sub', text: `${stage ? stage.label : 'In progress'}, ${answered} of ${total} answered, started ${formatDate(active.startedAt)}.` })),
    el('button', {
      class: 'btn', type: 'button',
      onclick: async () => {
        const yes = await confirmDialog('Discard this session?',
          'Your answers so far will not be scored or added to your progress.', 'Discard', 'danger');
        if (!yes) return;
        await session.abandonSession(active);
        ctx.navigate('#/', { reload: true });
      },
    }, 'Discard'),
    el('button', {
      class: 'btn btn--primary', type: 'button',
      onclick: () => ctx.navigate(`#/practice/${active.id}`),
    }, 'Resume'));
}

/** Shortens the long official Math skill names for running text. */
// Capitalised like the full names on the skills list, so a list mixing both reads evenly.
function shortSkill(name) {
  const short = name
    .replace(/^Nonlinear equations in one variable and systems of equations in two variables$/, 'nonlinear equations')
    .replace(/^One-variable data: .*/, 'one-variable data')
    .replace(/^Two-variable data: .*/, 'scatterplots and models')
    .replace(/^Evaluating statistical claims: .*/, 'statistical claims')
    .replace(/^Inference from sample statistics and margin of error$/, 'margin of error')
    .replace(/^Ratios, rates, proportional relationships, and units$/, 'ratios and rates')
    .replace(/^Systems of two linear equations in two variables$/, 'linear systems')
    .replace(/^Probability and conditional probability$/, 'probability')
    // Its own commas would break the list it sits in.
    .replace(/^Form, Structure, and Sense$/, 'grammar');
  return short.charAt(0).toUpperCase() + short.slice(1);
}

function listJoin(items) {
  if (items.length <= 1) return items.join('');
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}
