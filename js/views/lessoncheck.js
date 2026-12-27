/**
 * Lesson checks: a lesson you learned, back on a later day as one question,
 * to see whether you still know it without the method on screen.
 *
 * Math asks a freshly generated question. Reading and Writing asks one of the
 * lesson's bank questions, unanswered ones first. A basics lesson has only its
 * four check questions, so it takes them in turn.
 *
 * Right pushes the lesson's next check further away; a miss brings it back
 * tomorrow and marks it as needing a refresh (srs.needsRefresh).
 */

import { el, clear, randomSeed } from '../util.js';
import { setRich } from '../mathtext.js';
import * as db from '../db.js';
import * as srs from '../srs.js';
import { generate } from '../gen/index.js';
import { getQuestions } from '../bank.js';
import { isBasics } from '../basics/index.js';
import { gradeQuestion, recordLessonAnswer } from '../session.js';
import { renderStimulus, renderQuestionPane } from './question.js';
import { basicsCheckQuestion, lastAttempts, toolButtons } from './learn.js';

const DIFF_ORDER = { easy: 0, medium: 1, hard: 2 };

/** Picks the question for one check, and the item with what it asked noted. */
async function pickQuestion(lesson, item) {
  if (isBasics(lesson)) {
    const asked = item.asked || [];
    // Never asked comes first (-1), then the one asked longest ago.
    const i = lesson.check.map((_, k) => k).sort((a, b) => asked.lastIndexOf(a) - asked.lastIndexOf(b))[0];
    return { q: basicsCheckQuestion(lesson, i), item: { ...item, asked: [...asked, i].slice(-lesson.check.length) } };
  }
  if (lesson.section === 'math') {
    const templateId = lesson.templates[Math.floor(Math.random() * lesson.templates.length)];
    return { q: generate({ templateId, seed: randomSeed() }), item };
  }
  const [questions, attempts] = await Promise.all([getQuestions(lesson.questions), db.allAttempts()]);
  const last = lastAttempts(attempts);
  const when = (q) => last.get(q.id)?.ts || 0;
  const [q] = [...questions].sort((a, b) => when(a) - when(b) || DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty]);
  return { q, item, record: true };
}

/** Runs the checks in `host`, one lesson at a time. `queue` is [{ item, lesson }]. */
export function checkLessons(ctx, host, queue, onDone) {
  let index = 0;
  let right = 0;
  let answered = 0;
  let pending = null; // the save of the last answer
  let stopped = false;
  let moving = false;
  const missed = new Set();

  const bar = el('div', { class: 'review__bar' });
  const slot = el('div', { class: 'lessoncheck lesson-try' });
  clear(host);
  host.appendChild(el('div', { class: 'review' }, bar, slot));
  // While studying, the rest of the page steps aside (.is-studying in styles.css).
  host.classList.add('review-host');
  const page = host.closest('.page');
  page?.classList.add('is-studying');
  if (queue.some(({ lesson }) => lesson.section === 'math')) ctx.setTopbarExtras(toolButtons());
  window.scrollTo(0, 0);

  const lessonLink = (lesson) => el('a', { href: `#/learn/${lesson.id}` }, setRich(el('span', {}), lesson.title));

  const finish = async () => {
    stopped = true;
    await pending;
    page?.classList.remove('is-studying');
    clear(bar);
    slot.replaceChildren(
      el('div', { class: 'resume' },
        el('div', { class: 'resume__text' },
          el('div', { class: 'resume__title', text: answered
            ? `Done: you still knew ${right} of ${answered} ${answered === 1 ? 'lesson' : 'lessons'}`
            : 'Stopped before the first question' }),
          el('div', { class: 'resume__sub', text: missed.size
            ? 'The ones you missed come back tomorrow. Reread them first:'
            : answered ? 'Each one comes back later, after a longer gap than last time.' : 'The lessons are still waiting.' })),
        el('button', { class: 'btn btn--primary', type: 'button', onclick: onDone }, 'Back to review')),
      missed.size ? el('ul', {}, [...missed].map((lesson) => el('li', {}, lessonLink(lesson)))) : '');
    ctx.refreshBadge?.();
  };

  const next = async () => {
    if (moving) return;
    moving = true;
    await pending;
    moving = false;
    index += 1;
    if (index >= queue.length) finish();
    else ask();
  };

  const ask = async () => {
    const { lesson } = queue[index];
    clear(bar);
    bar.append(
      el('span', { text: `${index + 1} of ${queue.length}` }),
      el('div', { class: 'review__track' }, el('div', { class: 'review__fill', style: `width:${(index / queue.length) * 100}%` })),
      el('button', { class: 'btn btn--ghost btn--sm', type: 'button', onclick: finish }, 'Stop'));
    clear(slot);

    const { q, item, record } = await pickQuestion(lesson, queue[index].item);
    if (stopped) return;
    const stimulus = renderStimulus(q);
    let value = null;
    let checked = false;
    const after = el('div', { class: 'cardq__after' });

    const draw = () => {
      const correct = checked && gradeQuestion(q, value).correct;
      const pane = renderQuestionPane(q, {
        response: checked ? { value, correct } : value === null ? null : { value },
        readOnly: checked,
        showFeedback: checked,
        toolsEnabled: false,
        onAnswer: (v) => {
          if (checked) return;
          value = v;
          if (q.format === 'mc') submit();
        },
      });
      // The skill, not the lesson's title: a title often gives the method away.
      slot.replaceChildren(...[el('p', { class: 'muted small', text: lesson.skill }), stimulus, pane, after].filter(Boolean));
    };

    const submit = () => {
      if (checked || value === null || !String(value).trim()) return;
      checked = true;
      const { correct } = gradeQuestion(q, value);
      answered += 1;
      if (correct) right += 1;
      else missed.add(lesson);
      if (record) recordLessonAnswer(q, value).catch((error) => console.warn('Could not save the answer:', error));

      const note = el('p', { class: 'cardq__when', role: 'status', text: 'Saving…' });
      const nextButton = el('button', { class: 'btn btn--primary', type: 'button', onclick: next },
        index === queue.length - 1 ? 'See how you did' : 'Next lesson');
      const guessButton = correct && q.format === 'mc' ? el('button', {
        class: 'btn btn--ghost', type: 'button', disabled: true,
        title: 'Count it as a miss, so it comes back soon',
        onclick: () => {
          right -= 1;
          missed.add(lesson);
          guessButton.remove();
          save(srs.GRADE.again);
        },
      }, 'I guessed') : null;

      const save = (grade) => {
        pending = srs.gradeItem(item, grade).then((saved) => {
          if (grade === srs.GRADE.again) {
            note.replaceChildren('This lesson needs a refresh, so it comes back tomorrow. Reread it: ', lessonLink(lesson), '.');
          } else {
            note.textContent = saved.ivl === 1 ? 'This lesson comes back tomorrow.' : `This lesson comes back in ${srs.formatInterval(saved.ivl)}.`;
            if (guessButton) guessButton.disabled = false;
          }
          ctx.refreshBadge?.();
        }).catch((error) => {
          console.warn('Could not save the answer:', error);
          note.textContent = 'This answer could not be saved, so the lesson stays due.';
        });
      };
      after.replaceChildren(note, el('div', { class: 'row cardq__buttons' }, nextButton, guessButton));
      draw();
      save(correct ? srs.GRADE.good : srs.GRADE.again);
      nextButton.focus({ preventScroll: true });
    };

    if (q.format === 'spr') {
      after.appendChild(el('button', { class: 'btn btn--primary', type: 'button', onclick: submit }, 'Check answer'));
    }
    draw();
  };

  ask();
}
