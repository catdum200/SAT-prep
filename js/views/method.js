/**
 * How to answer one skill: the method and rule flashcards for it, laid out as
 * a short self-test. Each card shows its question; you answer in your head,
 * then open it. This is the Learn step of the daily hour for Reading and
 * Writing skills (Math skills get a full lesson instead).
 *
 * Opening cards here does not grade them or change when they come back in
 * review: it is reading with recall, not a review session.
 */

import { el } from '../util.js';
import * as srs from '../srs.js';
import { skillBySlug, SECTIONS } from '../framework.js';
import { setRich } from '../mathtext.js';
import { noteLearned, isTodaysLearn } from '../hour.js';

/** The vocabulary deck is studied in review; only a handful show here. */
const VOCAB_DECK = 'Words in context';
const VOCAB_HERE = 10;

export async function renderMethod(ctx, slug) {
  const meta = skillBySlug(slug);
  if (!meta) {
    ctx.navigate('#/skills');
    return;
  }
  ctx.setTopbarCtx('');

  const [deck, inHour] = await Promise.all([srs.loadDeck(), isTodaysLearn(slug)]);
  const cards = deck.filter((c) => c.skill === meta.skill && c.deck !== VOCAB_DECK);
  // Method cards first, then the rules they rely on.
  cards.sort((a, b) => (a.deck === 'Reading question types' ? 0 : 1) - (b.deck === 'Reading question types' ? 0 : 1));

  let words = [];
  if (meta.skill === 'Words in Context') {
    const unseen = await srs.unseenCards({ deck: VOCAB_DECK });
    words = (unseen.length ? unseen : deck.filter((c) => c.deck === VOCAB_DECK)).slice(0, VOCAB_HERE);
  }

  const page = el('div', { class: 'page' });
  page.appendChild(el('a', { class: 'btn btn--ghost btn--sm backlink', href: inHour ? '#/' : `#/skills/${slug}` },
    inHour ? '← Today' : '← Skill page'));
  page.append(
    el('div', { class: 'today__date', text: `${SECTIONS[meta.section].name}, ${meta.domain}` }),
    el('h1', { text: `How to answer ${meta.skill}` }),
    el('p', { class: 'lede', text: 'Read each question and answer it in your head before you open it. Testing yourself like this sticks far better than rereading.' }));

  if (!cards.length && !words.length) {
    page.appendChild(el('p', { class: 'muted', text: 'There are no method cards for this skill yet. Its skill page has quizzes and, for Math, step-by-step lessons.' }));
  } else {
    page.appendChild(cardList(cards, 'The method'));
    if (words.length) page.appendChild(cardList(words, 'Words to know', 'These come from the vocabulary deck. Review brings each one back before you forget it.'));
  }

  page.appendChild(el('p', { class: 'muted small', style: 'margin-top:18px' },
    'Traps for every question type are in the ',
    el('a', { href: '#/guide' }, 'guide'),
    '. Stuck on why a rule works? Ask the tutor (Alt+T).'));

  const done = el('button', {
    class: 'btn btn--primary',
    type: 'button',
    onclick: async () => {
      done.disabled = true;
      const wasHour = await noteLearned(slug);
      ctx.navigate(wasHour ? '#/' : `#/skills/${slug}`);
    },
  }, inHour ? 'Done, back to my hour' : 'Done, back to the skill');
  page.appendChild(el('div', { class: 'row', style: 'margin-top:22px' }, done));

  ctx.setView(page);
}

function cardList(cards, title, note = null) {
  const wrap = el('section', { class: 'method' },
    el('h2', { text: title }),
    note ? el('p', { class: 'muted small', text: note }) : null);
  const list = el('ol', { class: 'method__list' });
  for (const card of cards) {
    const answer = el('div', { class: 'method__back' });
    setRich(answer, card.back);
    list.appendChild(el('li', {},
      el('details', { class: 'method__card' },
        setRich(el('summary', { class: 'method__front' }), card.front),
        answer,
        card.example ? setRich(el('div', { class: 'method__example' }), card.example) : null)));
  }
  wrap.appendChild(list);
  return wrap;
}
