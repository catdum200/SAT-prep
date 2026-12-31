/**
 * "What do I know?": its start page, the rating under each question, and the
 * list of what you know on the results page. The rules are in js/check.js.
 */

import { el, toast } from '../util.js';
import * as db from '../db.js';
import * as session from '../session.js';
import { SECTIONS } from '../framework.js';
import { KNEW_SCALE, hasAnswer, isAttempted, isRated, sortEntries, wasSure } from '../check.js';
import { lessonsForQuestion, questionTypes } from '../taught.js';
import { launch } from './launch.js';
import { lessonLinks } from './learn.js';

/* ---------------------------------------------------------- start page */

export async function renderCheckSetup(ctx, page) {
  const active = (await db.allSessions())
    .filter((s) => s.mode === 'check' && s.status === 'active')
    .sort((a, b) => b.startedAt - a.startedAt)[0];
  const count = (section) => questionTypes().filter((t) => !section || t.section === section).length;

  page.append(
    el('h1', { text: 'What do I know?' }),
    el('p', { class: 'lede', text: 'A full-length SAT with one question of every type, and no timer. After each one, say how well you knew it. At the end you get a list of what you know, what is shaky, and what you don’t know yet.' }),
    el('p', { class: 'muted', style: 'max-width:64ch', text: 'It is long, so stop whenever you like and resume from here later. It covers the whole test, so some of it will be things you have not been taught yet. That is fine: press “I don’t know this at all” and move on. Answers and explanations come at the end.' }));

  if (active) {
    const done = Object.values(active.responses || {}).filter(isRated).length;
    page.append(el('div', { class: 'resume' },
      el('div', { class: 'resume__text' },
        el('div', { class: 'resume__title', text: 'You have one in progress' }),
        el('div', { class: 'resume__sub', text: `${done} of ${session.totalQuestions(active)} done.` })),
      el('button', { class: 'btn btn--primary', type: 'button', onclick: () => ctx.navigate(`#/practice/${active.id}`) }, 'Resume')));
  }

  const begin = async (section, event) => {
    // Starting again closes the old one, keeping any answers it has.
    if (active) {
      if (Object.values(active.responses || {}).some(isAttempted)) await session.finishSession(active);
      else await session.abandonSession(active);
    }
    await launch(ctx, { mode: 'check', section }, event);
  };
  const button = (label, section, primary) => el('button', {
    class: `btn btn--lg ${primary && !active ? 'btn--primary' : ''}`.trim(),
    type: 'button',
    onclick: (event) => { const e = { currentTarget: event.currentTarget }; e.currentTarget.disabled = true; begin(section, e).catch((error) => { toast(error.message); e.currentTarget.disabled = false; }); },
  }, `${label} (${count(section)} questions)`);
  page.append(el('div', { class: 'checkstart' },
    button('Everything', null, true),
    button(`${SECTIONS.rw.name} only`, 'rw'),
    button(`${SECTIONS.math.name} only`, 'math')));
}

/* -------------------------------------------------- under each question */

/** The rating buttons. `update(response)` refreshes them without a redraw. */
export function ratingPanel(response, onRate) {
  const buttons = [];
  const make = (knew, label, cls) => {
    const b = el('button', { class: `knew__btn ${cls || ''}`.trim(), type: 'button', onclick: () => onRate(knew) }, label);
    buttons.push({ knew, b });
    return b;
  };
  const hint = el('p', { class: 'knew__hint', id: 'knewHint' });
  const root = el('div', { class: 'knew', role: 'group', 'aria-labelledby': 'knewTitle', 'aria-describedby': 'knewHint' },
    el('div', { class: 'knew__title', id: 'knewTitle', text: 'How well did you know it?' }),
    hint,
    el('div', { class: 'knew__scale' }, KNEW_SCALE.map((n) => make(n, String(n)))),
    el('div', { class: 'knew__ends', 'aria-hidden': 'true' }, el('span', { text: 'Barely' }), el('span', { text: 'Knew it cold' })),
    el('div', { class: 'knew__other' },
      make('guess', 'Just guessed'),
      make('none', 'I don’t know this at all')));

  const update = (r) => {
    const ready = hasAnswer(r);
    for (const { knew, b } of buttons) {
      b.disabled = knew !== 'none' && !ready;
      b.setAttribute('aria-pressed', String((ready || knew === 'none') && r?.knew === knew));
    }
    hint.textContent = ready ? '1 is barely, 5 is knew it cold.' : 'Answer first, then rate it. No idea? Use the last button.';
  };
  update(response);
  return { root, update };
}

/* -------------------------------------------------------------- results */

/** What you said about a question, in words. */
export function knewText(r) {
  if (r?.knew === 'none') return 'You said you don’t know it';
  if (r?.knew === 'guess') return 'You guessed';
  return r?.knew ? `You said ${r.knew} of 5` : 'Not rated';
}

const GROUPS = [
  { id: 'dont', title: 'Don’t know yet', note: 'Wrong, guessed, or “I don’t know this at all”. Start here.' },
  { id: 'shaky', title: 'Shaky', note: 'You got it right but were not sure. A little practice should fix these.' },
  { id: 'know', title: 'Know it', note: 'Right, and you rated it 4 or 5.' },
  { id: 'skipped', title: 'Not checked', note: 'You finished before getting to these.' },
];

/** `entries` are { question, response }, one per question. */
export function checkSummary(entries) {
  const groups = sortEntries(entries);
  const checked = entries.length - groups.skipped.length;
  const row = ({ question, response }, group) => {
    const types = lessonLinks(lessonsForQuestion(question));
    const said = group === 'skipped' ? null
      : wasSure(response) ? `${knewText(response)}, but it was wrong. Look at this one first.`
        : `${knewText(response)}${hasAnswer(response) ? `, and it was ${response.correct ? 'right' : 'wrong'}` : ''}.`;
    return el('li', {},
      el('strong', {}, types.length ? types : question.skill),
      types.length ? el('div', { class: 'knowgroup__said', text: question.skill }) : null,
      said ? el('div', { class: 'knowgroup__said', text: said }) : null);
  };
  return el('div', {},
    el('div', { class: 'scorehero' },
      el('div', { class: 'scorehero__label', text: 'You know' }),
      el('div', { class: 'scorehero__value', text: `${groups.know.length} of ${checked}` }),
      el('div', { class: 'scorehero__range', text: `types of question checked. ${groups.shaky.length} shaky, ${groups.dont.length} you don’t know yet.` })),
    el('p', { class: 'muted', style: 'max-width:64ch', text: 'Each one links to its lesson. This is one question per type, so treat it as a first look. Your daily hour now teaches what you don’t know first and leaves what you know for last, and your quizzes still mix in some of what you know so it stays fresh. Anything you have not been taught stays out of Review until you learn its lesson.' }),
    GROUPS.filter((g) => groups[g.id].length).map((g) => el('section', { class: 'knowgroup', dataset: { group: g.id } },
      el('h2', { text: `${g.title} (${groups[g.id].length})` }),
      el('p', { class: 'muted small', text: g.note }),
      el('ul', {}, groups[g.id].map((e) => row(e, g.id))))));
}
