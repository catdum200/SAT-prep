/**
 * Review: everything the spaced-repetition scheduler says is due.
 *
 * Missed questions come back as a short untimed set (Math ones as a fresh
 * generated variant where a generator exists). Flashcards are studied right
 * here: read the front, recall, show the answer, grade yourself. The grade
 * sets when the card comes back; the buttons show that interval.
 *
 * Keys: Space or Enter shows the answer; 1–4 grade it.
 */

import { el, clear } from '../util.js';
import * as srs from '../srs.js';
import { skillBySlug, slugify } from '../framework.js';
import { setRich } from '../mathtext.js';
import { launch } from './launch.js';
import { taughtNow } from './learn.js';

const MAX_QUESTIONS = 20;

/**
 * `slug` narrows the page: a skill slug ("boundaries") or a flashcard deck
 * ("deck-words-in-context"). Deck pages show only that deck's cards.
 */
export async function renderReview(ctx, slug = null) {
  ctx.setTopbarCtx('');

  const [due, deck, introduced, all] = await Promise.all([
    srs.dueItems(),
    srs.loadDeck(),
    srs.newCardsIntroducedToday(),
    srs.stats(),
  ]);
  const deckNames = [...new Set(deck.map((c) => c.deck))];
  const deckName = slug?.startsWith('deck-')
    ? deckNames.find((name) => slugify(name) === slug.slice(5)) || null
    : null;
  const skill = slug && !deckName ? skillBySlug(slug)?.skill || null : null;
  const filtered = Boolean(skill || deckName);

  const cardsById = new Map(deck.map((c) => [c.id, c]));
  const unseen = await srs.unseenCards({ deck: deckName, skills: skill ? [skill] : [] });
  // The main page brings in new cards only for skills you have been taught, so
  // they follow the course (as the Today page counts them). A skill or deck page
  // you opened yourself shows all of its cards.
  const taught = filtered ? null : await taughtNow();
  const fresh = taught ? unseen.filter((c) => srs.taughtCard(c, taught)) : unseen;

  const dueQuestions = due.filter((i) => i.kind !== 'card' && (!skill || i.skill === skill));
  const allDueCards = due.filter((i) => i.kind === 'card' && cardsById.has(i.ref));
  const dueCards = allDueCards.filter((i) => (!skill || i.skill === skill)
    && (!deckName || cardsById.get(i.ref).deck === deckName));
  const newLeft = Math.max(0, srs.NEW_CARDS_PER_DAY - introduced);

  const page = el('div', { class: 'page' });
  if (filtered) {
    page.appendChild(el('button', {
      class: 'btn btn--ghost btn--sm',
      type: 'button',
      style: 'margin-bottom:14px;margin-left:-11px',
      onclick: () => ctx.navigate('#/review'),
    }, '← All review'));
  }
  page.append(
    el('h1', { text: deckName ? `Flashcards: ${deckName}` : skill ? `Review: ${skill}` : 'Review' }),
    el('p', { class: 'lede', text: deckName
      ? 'Only this deck. New cards still count toward the daily limit, so the rest of your review stays short.'
      : 'Questions you missed and flashcards you are learning come back here just before you would forget them. A few minutes a day beats a long session once a week.' }));

  /* ---------------- missed questions ---------------- */

  if (!deckName) page.appendChild(el('h2', { text: 'Missed questions' }));
  if (deckName) {
    // Deck pages are flashcards only.
  } else if (dueQuestions.length) {
    const take = dueQuestions.slice(0, MAX_QUESTIONS);
    const questionIds = take.filter((i) => i.kind === 'question').map((i) => i.ref);
    const genSkills = take.filter((i) => i.kind === 'skill').map((i) => i.ref);
    page.appendChild(el('div', { class: 'resume' },
      el('div', { class: 'resume__text' },
        el('div', { class: 'resume__title', text: `${dueQuestions.length} ${dueQuestions.length === 1 ? 'question is' : 'questions are'} due` }),
        el('div', { class: 'resume__sub', text: dueQuestions.length > MAX_QUESTIONS
          ? `Re-solve the first ${MAX_QUESTIONS} now; the rest stay due.`
          : 'Solve each one again without looking at the old explanation first.' })),
      el('button', {
        class: 'btn btn--primary', type: 'button',
        onclick: (e) => launch(ctx, { mode: 'review', questionIds, genSkills, limit: MAX_QUESTIONS }, e),
      }, 'Re-solve them')));
  } else {
    page.appendChild(el('p', { class: 'muted', text: all.questionsScheduled
      ? `Nothing due. ${all.questionsScheduled} missed ${all.questionsScheduled === 1 ? 'question is' : 'questions are'} scheduled to come back later.`
      : 'Nothing yet. Any question you miss in practice is scheduled to come back here.' }));
  }

  /* ---------------- flashcards ---------------- */

  const newCards = fresh.filter((c) => !skill || c.skill === skill).slice(0, newLeft);
  // Counts for the deck when narrowed to one, otherwise for every card.
  const scopeTotal = deckName ? deck.filter((c) => c.deck === deckName).length : all.cardsTotal;
  const scopeLearned = deckName ? scopeTotal - unseen.length : all.cardsLearned;

  if (!deckName) page.appendChild(el('h2', { text: 'Flashcards' }));
  const host = el('div', {});
  page.appendChild(host);

  const overview = () => {
    clear(host);
    if (!dueCards.length && !newCards.length) {
      host.appendChild(el('p', { class: 'muted', text: introduced >= srs.NEW_CARDS_PER_DAY
        ? `Done for today. You learned ${introduced} new cards; more unlock tomorrow so they do not pile up.`
        : `Nothing due. ${scopeLearned} of ${scopeTotal} cards are in your rotation.${fresh.length < unseen.length ? ' New cards for a skill open up once you learn its lesson.' : ''}` }));
      return;
    }
    host.appendChild(el('div', { class: 'resume' },
      el('div', { class: 'resume__text' },
        el('div', { class: 'resume__title', text: [
          dueCards.length ? `${dueCards.length} due` : null,
          newCards.length ? `${newCards.length} new` : null,
        ].filter(Boolean).join(' and ') }),
        el('div', { class: 'resume__sub', text: `${scopeLearned} of ${scopeTotal} cards learned. New cards are capped at ${srs.NEW_CARDS_PER_DAY} a day so reviews stay short.` })),
      el('button', {
        class: 'btn btn--primary', type: 'button',
        onclick: () => study(ctx, host, [
          ...dueCards.map((item) => ({ item, card: cardsById.get(item.ref) })).filter((x) => x.card),
          ...newCards.map((card) => ({ item: srs.newCardItem(card), card, isNew: true })),
        ], overviewAfter),
      }, 'Study flashcards')));
  };

  const overviewAfter = () => ctx.navigate(window.location.hash || '#/review', { reload: true });

  overview();
  if (!filtered) page.appendChild(deckList(deck, unseen, allDueCards, cardsById));
  ctx.setView(page);
}

/** One row per deck: how much of it is learned and what is due, linking to that deck alone. */
function deckList(deck, unseen, dueCards, cardsById) {
  const total = new Map();
  for (const c of deck) total.set(c.deck, (total.get(c.deck) || 0) + 1);
  const unseenBy = new Map();
  for (const c of unseen) unseenBy.set(c.deck, (unseenBy.get(c.deck) || 0) + 1);
  const dueBy = new Map();
  for (const i of dueCards) {
    const name = cardsById.get(i.ref).deck;
    dueBy.set(name, (dueBy.get(name) || 0) + 1);
  }

  const list = el('ul', { class: 'decks' });
  for (const [name, n] of total) {
    const learned = n - (unseenBy.get(name) || 0);
    const dueN = dueBy.get(name) || 0;
    list.appendChild(el('li', {},
      el('a', { class: 'deckrow', href: `#/review/deck-${slugify(name)}` },
        el('span', { class: 'deckrow__name', text: name }),
        el('span', { class: 'deckrow__meta', text: `${learned} of ${n} learned${dueN ? `, ${dueN} due` : ''}` }),
        el('span', { class: 'deckrow__bar', 'aria-hidden': 'true' },
          el('span', { style: `width:${Math.round((learned / n) * 100)}%` })))));
  }
  return el('section', { class: 'decks-wrap', 'aria-labelledby': 'decks-h' },
    el('h3', { id: 'decks-h', text: 'Decks' }),
    el('p', { class: 'muted small', text: 'Study one deck on its own, for example vocabulary the week before the test.' }),
    list);
}

/* ------------------------------------------------------------------ study */

function study(ctx, host, queue, onDone) {
  let index = 0;
  let revealed = false;
  let busy = false;
  let reviewed = 0;

  const bar = el('div', { class: 'review__bar' });
  const card = el('div', { class: 'flash', 'aria-live': 'polite' });
  const controls = el('div', {});
  const wrap = el('div', { class: 'review' }, bar, card, controls);
  clear(host);
  host.appendChild(wrap);

  const onKey = (event) => {
    if (event.target.closest?.('input, textarea, select')) return;
    if (!revealed && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault();
      reveal();
    } else if (revealed && ['1', '2', '3', '4'].includes(event.key)) {
      event.preventDefault();
      grade(Number(event.key));
    }
  };
  document.addEventListener('keydown', onKey);
  ctx.onLeave(() => document.removeEventListener('keydown', onKey));

  const finish = () => {
    document.removeEventListener('keydown', onKey);
    clear(host);
    host.appendChild(el('div', { class: 'resume' },
      el('div', { class: 'resume__text' },
        el('div', { class: 'resume__title', text: `Done: ${reviewed} ${reviewed === 1 ? 'card' : 'cards'} reviewed` }),
        el('div', { class: 'resume__sub', text: 'Each one is scheduled to come back when you are about to forget it.' })),
      el('button', { class: 'btn btn--primary', type: 'button', onclick: onDone }, 'Back to review')));
    ctx.refreshBadge?.();
  };

  const draw = async () => {
    if (index >= queue.length) {
      finish();
      return;
    }
    const { card: data, isNew } = queue[index];
    revealed = false;

    clear(bar);
    bar.append(
      el('span', { text: `${index + 1} of ${queue.length}` }),
      el('div', { class: 'review__track' },
        el('div', { class: 'review__fill', style: `width:${(index / queue.length) * 100}%` })),
      el('button', { class: 'btn btn--ghost btn--sm', type: 'button', onclick: finish }, 'Stop'));

    clear(card);
    card.append(
      el('div', { class: 'flash__deck', text: isNew ? `${data.deck}, new card` : data.deck }),
      setRich(el('div', { class: 'flash__front' }), data.front));

    clear(controls);
    controls.appendChild(el('div', { class: 'reveal' },
      el('button', { class: 'btn btn--primary btn--lg', type: 'button', onclick: reveal },
        'Show answer ', el('kbd', { text: 'Space' }))));
  };

  async function reveal() {
    if (revealed || index >= queue.length) return;
    revealed = true;
    const { item, card: data } = queue[index];

    const back = setRich(el('div', { class: 'flash__back' }), data.back);
    card.appendChild(back);
    if (data.example) card.appendChild(setRich(el('div', { class: 'flash__example' }), data.example));

    const preview = await srs.previewFor(item);
    clear(controls);
    controls.appendChild(el('div', { class: 'grades', role: 'group', 'aria-label': 'How well did you remember it?' },
      [1, 2, 3, 4].map((g) => el('button', {
        class: `grade${g === 1 ? ' grade--again' : ''}`,
        type: 'button',
        onclick: () => grade(g),
      },
        el('span', { class: 'grade__name', text: srs.GRADE_NAMES[g] }),
        el('span', { class: 'grade__ivl', text: g === 1 ? 'in 10 min' : srs.formatInterval(preview[g]) }),
        el('kbd', { text: String(g) })))));
    controls.querySelector('.grade:nth-child(3)')?.focus({ preventScroll: true });
  }

  async function grade(g) {
    if (!revealed || busy || index >= queue.length) return;
    busy = true;
    const entry = queue[index];
    try {
      if (entry.isNew) {
        await srs.noteNewCardIntroduced();
        entry.isNew = false;
      }
      const next = await srs.gradeItem(entry.item, g);
      entry.item = next;
      reviewed += 1;
      // A forgotten card comes back later in this same sitting.
      if (g === srs.GRADE.again) queue.push({ ...entry });
    } finally {
      busy = false;
    }
    index += 1;
    ctx.refreshBadge?.();
    draw();
  }

  draw();
}
