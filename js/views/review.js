/**
 * Review: everything the spaced-repetition scheduler says is due.
 *
 * Lessons you learned come back as one question each (lessoncheck.js).
 * Missed questions come back as a short untimed set (Math ones as a fresh
 * generated variant where a generator exists). Flashcards are studied right
 * here as four-choice questions, like the test: pick one and it is marked at
 * once, with the explanation. A right answer counts as Good and the card comes
 * back in days; a wrong one comes back before the set ends and again in ten
 * minutes. "I guessed" treats a lucky right answer as a miss.
 *
 * A vocabulary word is more than one question: its definition, then four
 * questions on it (js/vocab.js), graded once at the end.
 *
 * Keys: A–D or 1–4 answer; Enter goes on.
 */

import { el, clear } from '../util.js';
import * as db from '../db.js';
import * as srs from '../srs.js';
import { REVIEW_ENOUGH, cardWeight, nextCardSet, reviewSpent } from '../hour.js';
import { skillBySlug, slugify } from '../framework.js';
import { cardQuestion } from '../cardquiz.js';
import { loadVocab, wordQuiz } from '../vocab.js';
import { launch } from './launch.js';
import { splitHeld, lessonsForQuestion } from '../taught.js';
import { taughtNow, knownNow, enrollLearned, findLesson, lessonLinks } from './learn.js';
import { checkLessons } from './lessoncheck.js';

/** Missed questions re-solved in one go: about four minutes with the explanations. */
const MAX_QUESTIONS = 5;

/**
 * `slug` narrows the page: a skill slug ("boundaries") or a flashcard deck
 * ("deck-words-in-context"). Deck pages show only that deck's cards.
 */
export async function renderReview(ctx, slug = null) {
  ctx.setTopbarCtx('');
  await enrollLearned();

  const known = await knownNow();
  const [items, deck, introduced, all, words, sessions] = await Promise.all([
    db.srsAll(),
    srs.loadDeck(),
    srs.newCardsIntroducedToday(),
    srs.stats(Date.now(), known),
    loadVocab(),
    db.completedSessions(),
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

  const now = Date.now();
  const due = items.filter((i) => i.due <= now).sort((a, b) => a.due - b.due);
  const dueLessons = srs.dueLessons(items, now)
    .map((item) => ({ item, lesson: findLesson(item.ref) }))
    .filter(({ item, lesson }) => lesson && (!skill || item.skill === skill));
  // A question you missed before its lesson was taught waits for that lesson.
  const { held, ready } = splitHeld(items, known, now);
  const offered = new Set(ready);
  const dueQuestions = due.filter((i) => (i.kind === 'question' || i.kind === 'skill') && offered.has(i) && (!skill || i.skill === skill));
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
      ? `${deckName === srs.VOCAB_DECK ? 'Each word shows its definition, then asks you four questions about it. ' : ''}Only this deck. New cards still count toward the daily limit, so the rest of your review stays short.`
      : 'Lessons you learned, questions you missed and flashcards come back here just before you would forget them. A few minutes a day beats a long session once a week.' }));

  /* ---------------- lesson checks ---------------- */

  const scheduled = items.filter((i) => i.kind === 'lesson' && (!skill || i.skill === skill)).length;
  if (!deckName) page.appendChild(el('h2', { text: 'Lessons you learned' }));
  if (deckName) {
    // Deck pages are flashcards only.
  } else if (dueLessons.length) {
    const n = dueLessons.length;
    const lessonHost = el('div', {});
    lessonHost.appendChild(el('div', { class: 'resume' },
      el('div', { class: 'resume__text' },
        el('div', { class: 'resume__title', text: `${n} ${n === 1 ? 'lesson' : 'lessons'} to check` }),
        el('div', { class: 'resume__sub', text: 'One question each, without the method on screen. Get it right and the lesson stays away longer each time.' })),
      el('button', {
        class: 'btn btn--primary', type: 'button',
        onclick: () => checkLessons(ctx, lessonHost, dueLessons, () => ctx.navigate(window.location.hash || '#/review', { reload: true })),
      }, 'Check them')));
    page.appendChild(lessonHost);
  } else {
    page.appendChild(el('p', { class: 'muted', text: scheduled
      ? `Nothing to check now. ${scheduled} learned ${scheduled === 1 ? 'lesson' : 'lessons'} will come back on later days.`
      : 'Nothing yet. Each lesson you learn comes back here the next day, then at longer and longer gaps.' }));
  }

  /* ---------------- missed questions ---------------- */

  if (!deckName) page.appendChild(el('h2', { text: 'Missed questions' }));
  if (deckName) {
    // Deck pages are flashcards only.
  } else if (dueQuestions.length) {
    const take = dueQuestions.slice(0, MAX_QUESTIONS);
    const questionIds = take.filter((i) => i.kind === 'question').map((i) => i.ref);
    const skillItems = take.filter((i) => i.kind === 'skill');
    const genSkills = skillItems.map((i) => i.ref);
    const genTemplates = Object.fromEntries(skillItems.filter((i) => i.template).map((i) => [i.ref, i.template]));
    page.appendChild(el('div', { class: 'resume' },
      el('div', { class: 'resume__text' },
        el('div', { class: 'resume__title', text: `${dueQuestions.length} ${dueQuestions.length === 1 ? 'question is' : 'questions are'} due` }),
        el('div', { class: 'resume__sub', text: dueQuestions.length > MAX_QUESTIONS
          ? `Re-solve the first ${MAX_QUESTIONS} now; the rest stay due.`
          : 'Solve each one again without looking at the old explanation first.' })),
      el('button', {
        class: 'btn btn--primary', type: 'button',
        onclick: (e) => launch(ctx, { mode: 'review', questionIds, genSkills, genTemplates, limit: MAX_QUESTIONS }, e),
      }, 'Re-solve them')));
  } else {
    const later = all.questionsScheduled - all.held;
    page.appendChild(el('p', { class: 'muted', text: later
      ? `Nothing due. ${later} missed ${later === 1 ? 'question is' : 'questions are'} scheduled to come back later.`
      : all.held ? 'Nothing due.' : 'Nothing yet. Any question you miss in practice is scheduled to come back here.' }));
  }
  if (!deckName) {
    const note = heldNote(held.filter((i) => !skill || i.skill === skill), known);
    if (note) page.appendChild(note);
  }

  /* ---------------- flashcards ---------------- */

  const newCards = fresh.filter((c) => !skill || c.skill === skill).slice(0, newLeft);
  // Counts for the deck when narrowed to one, otherwise for every card.
  const scopeTotal = deckName ? deck.filter((c) => c.deck === deckName).length : all.cardsTotal;
  const scopeLearned = deckName ? scopeTotal - unseen.length : all.cardsLearned;

  if (!deckName) page.appendChild(el('h2', { text: 'Flashcards' }));
  const host = el('div', {});
  page.appendChild(host);

  // One set fits in what is left of today's 10 minutes. Due cards come first.
  const spent = reviewSpent({ srsItems: items, sessions });
  const entries = [
    ...dueCards.map((item) => ({ item, card: cardsById.get(item.ref) })),
    ...newCards.map((card) => ({ item: srs.newCardItem(card), card, isNew: true })),
  ].map((entry) => ({ ...entry, deck: entry.card.deck, word: words.get(entry.card.id) || null }));
  const set = nextCardSet(entries, spent);
  const setSize = `${set.cards.length} ${set.cards.length === 1 ? 'card' : 'cards'}`;
  const waiting = entries.length - set.cards.length;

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
        el('div', { class: 'resume__sub', text: spent >= REVIEW_ENOUGH
          ? `Today's 10 minutes of review are done, so these can wait. If you want more, the next set is ${setSize}.`
          : `The next set is ${setSize}, sized to fit today's 10 minutes.${waiting ? ` The other ${waiting} can wait.` : ''} ${scopeLearned} of ${scopeTotal} cards learned.` })),
      el('button', {
        class: 'btn btn--primary', type: 'button',
        onclick: () => study(ctx, host, set.cards, set.budget, overviewAfter),
      }, 'Study flashcards')));
  };

  const overviewAfter = () => ctx.navigate(window.location.hash || '#/review', { reload: true });

  overview();
  if (!filtered) page.appendChild(deckList(deck, unseen, allDueCards, cardsById));
  ctx.setView(page);
}

/** Misses on lessons not taught yet: how many wait, and for which lessons (the first few). */
function heldNote(held, known) {
  if (!held.length) return null;
  const n = held.length;
  const lessons = [...new Set(held.flatMap((i) => lessonsForQuestion(i.kind === 'skill' ? { templateId: i.template } : { id: i.ref })))]
    .filter((id) => !known.has(id));
  const shown = lessons.slice(0, 3);
  const more = lessons.length - shown.length;
  return el('p', { class: 'muted held' },
    `${n} missed ${n === 1 ? 'question is' : 'questions are'} waiting until the day after you learn ${n === 1 ? 'its lesson' : 'their lessons'}`,
    shown.length ? [': ', ...lessonLinks(shown), more ? `, and ${more} more` : ''] : '', '.');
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

const KEY_INDEX = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 };

function study(ctx, host, queue, budget, onDone) {
  let spent = 0; // items done in this set, counted as in reviewSpent()
  let index = 0;
  let word = null; // the vocabulary word on screen, until its four questions are done
  let current = null; // the card question or word on screen
  let pending = null; // the save of the last answer
  let moving = false;
  let answered = 0;
  let right = 0;
  let count = null; // "3 of 15", which grows when a missed card is queued again

  const bar = el('div', { class: 'review__bar' });
  const slot = el('div', {});
  const controls = el('div', { class: 'cardq__after' });
  const wrap = el('div', { class: 'review' }, bar, slot, controls);
  clear(host);
  host.appendChild(wrap);
  // While studying, the rest of the page steps aside (.is-studying in styles.css).
  host.classList.add('review-host');
  const page = host.closest('.page');
  page?.classList.add('is-studying');
  window.scrollTo(0, 0);

  const onKey = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest?.('input, textarea, select')) return;
    if (!current) return;
    if (!current.answered) {
      const i = KEY_INDEX[event.key.toLowerCase()];
      if (i !== undefined) {
        event.preventDefault();
        current.choose(i);
      }
    } else if (event.key === 'Enter' && !event.target.closest?.('button, a')) {
      // A focused button handles Enter itself.
      event.preventDefault();
      if (word) word.advance();
      else next();
    }
  };
  document.addEventListener('keydown', onKey);
  let left = false;
  ctx.onLeave(() => {
    left = true;
    word?.stop();
    document.removeEventListener('keydown', onKey);
  });

  const finish = async ({ timeUp = false } = {}) => {
    const halfway = Boolean(word);
    word?.stop();
    word = null;
    current = null;
    document.removeEventListener('keydown', onKey);
    page?.classList.remove('is-studying');
    await pending;
    clear(bar);
    clear(slot);
    clear(controls);
    slot.appendChild(el('div', { class: 'resume' },
      el('div', { class: 'resume__text' },
        el('div', { class: 'resume__title', text: answered
          ? `Done: ${right} of ${answered} ${answered === 1 ? 'question' : 'questions'} right`
          : 'Stopped before the first card' }),
        el('div', { class: 'resume__sub', text: answered
          ? `${timeUp ? 'That is enough for this set. ' : ''}Each card comes back just before you would forget it; the ones you missed come back first.${halfway ? ' The word you stopped on was not graded.' : ''}`
          : 'Nothing was graded. The cards are still waiting.' })),
      el('button', { class: 'btn btn--primary', type: 'button', onclick: onDone }, 'Back to review')));
    ctx.refreshBadge?.();
    // Only for a set seen through to the end, and never after leaving the page.
    if ((timeUp || index >= queue.length) && answered && !left) import('../scene.js').then((scene) => scene.burst());
  };

  const draw = () => {
    if (index >= queue.length) {
      finish();
      return;
    }
    const entry = queue[index];
    const { card: data } = entry;

    clear(bar);
    count = el('span', { text: `${index + 1} of ${queue.length}` });
    const fill = el('div', { class: 'review__fill', style: `width:${(index / queue.length) * 100}%` });
    bar.append(
      count,
      el('div', { class: 'review__track' }, fill),
      el('button', { class: 'btn btn--ghost btn--sm', type: 'button', onclick: () => finish() }, 'Stop'));

    const label = entry.isNew ? `${data.deck}, new card` : entry.again ? `${data.deck}, again` : data.deck;
    clear(slot);
    if (entry.word) {
      word = wordQuiz(data, entry.word, {
        label: entry.isNew ? 'New word' : entry.again ? 'Again: do you remember it?' : 'Do you remember it?',
        isNew: Boolean(entry.isNew),
        onStep: (done) => { fill.style.width = `${((index + done / 4) / queue.length) * 100}%`; },
        onAnswer: ({ correct }) => { answered += 1; if (correct) right += 1; },
        onDone: ({ grade }) => {
          word = null;
          onGraded(entry, grade);
        },
      });
      current = word;
      slot.appendChild(word.node);
      clear(controls);
      controls.appendChild(word.controls);
      return;
    }

    current = cardQuestion(data, {
      label,
      onAnswer: ({ correct }) => {
        answered += 1;
        if (correct) right += 1;
        onGraded(entry, correct ? srs.GRADE.good : srs.GRADE.again);
      },
    });
    current.node.classList.add('is-entering');
    slot.appendChild(current.node);
    clear(controls);
    controls.appendChild(el('p', { class: 'cardq__hint muted small', text: 'Pick the best answer. You can also press A, B, C or D.' }));
  };

  const when = (item) => (item.ivl >= 1 ? `in ${srs.formatInterval(item.ivl)}` : 'later today');

  /** Saves the grade for the card or word just finished and offers the next one. */
  function onGraded(entry, grade) {
    const correct = grade !== srs.GRADE.again;
    const note = el('p', { class: 'cardq__when', text: correct ? 'Saving…' : `${entry.word ? 'Two or more missed, so the word' : 'It'} comes back later in this set if there is time, or in your next one.` });
    const nextButton = el('button', { class: 'btn btn--primary', type: 'button', onclick: () => next() },
      'Next card ', el('kbd', { text: 'Enter' }));
    const guessButton = correct ? el('button', {
      class: 'btn btn--ghost',
      type: 'button',
      disabled: true,
      title: 'Count it as a miss, so it comes back soon',
      onclick: () => guessed(entry, note, guessButton, nextButton),
    }, 'I guessed') : null;
    clear(controls);
    controls.append(note, el('div', { class: 'row cardq__buttons' }, nextButton, guessButton));
    nextButton.focus({ preventScroll: true });
    // Bring the explanation and Next into view, scrolling no more than needed.
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    controls.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });

    spent += cardWeight(entry.card.deck);
    const before = entry.item;
    pending = (async () => {
      if (entry.isNew) {
        await srs.noteNewCardIntroduced();
        entry.isNew = false;
      }
      entry.before = before;
      entry.item = await srs.gradeItem(before, grade);
      if (correct) {
        note.textContent = `${grade === srs.GRADE.hard ? 'One missed, so it comes back sooner:' : 'It comes back'} ${when(entry.item)}.`;
        if (guessButton) guessButton.disabled = false;
      } else {
        requeue(entry);
      }
      ctx.refreshBadge?.();
    })().catch((error) => {
      console.warn('Could not save the answer:', error);
      note.textContent = 'This answer could not be saved, so the card stays due.';
    });
  }

  function requeue(entry) {
    queue.push({ item: entry.item, card: entry.card, word: entry.word, again: true });
    if (count) count.textContent = `${index + 1} of ${queue.length}`;
  }

  async function guessed(entry, note, guessButton, nextButton) {
    guessButton.disabled = true;
    await pending;
    pending = (async () => {
      entry.item = await srs.gradeItem(entry.before, srs.GRADE.again);
      if (!entry.word) right -= 1;
      requeue(entry);
      note.textContent = 'Counted as a miss: it comes back later in this set if there is time, or in your next one.';
      guessButton.remove();
      nextButton.focus({ preventScroll: true });
    })().catch((error) => {
      console.warn('Could not save the answer:', error);
      note.textContent = 'This could not be saved.';
    });
  }

  async function next() {
    if (moving || !current?.answered) return;
    moving = true;
    try {
      await pending;
    } finally {
      moving = false;
    }
    index += 1;
    // Time is up: repeats that did not fit stay due.
    if (index < queue.length && spent >= budget) finish({ timeUp: true });
    else draw();
  }

  draw();
}
