/**
 * A flashcard as a four-choice question, the way the SAT asks. Pick a choice
 * and it is marked at once: yours in red if it was wrong, the right one in
 * green, then the card's back as the explanation. Review grades the answer;
 * the method page doesn't.
 *
 * Cards carry `right` (the answer) and `wrong` (three tempting wrong answers);
 * `back` stays the explanation. The order is shuffled every time a card is
 * shown, so you learn the answer rather than its letter. Choices that are all
 * plain numbers go smallest first, as on the test.
 */

import { el, LETTERS } from './util.js';
import { setRich } from './mathtext.js';

/** What the tutor may see of an unanswered card: its front and choices, never which is right. */
const shown = new WeakMap();

export function cardOnScreen(node) {
  return shown.get(node) || null;
}

export function hasChoices(card) {
  return typeof card?.right === 'string' && Array.isArray(card.wrong) && card.wrong.length === 3;
}

function numberValue(text) {
  const t = String(text).replace(/\$/g, '').replace(/,/g, '').trim();
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

const BLANK = '______';

/** Card text, with a fill-in blank highlighted the way questions show it. */
function setText(node, text) {
  const parts = String(text).split(BLANK);
  if (parts.length === 1) return setRich(node, text);
  parts.forEach((part, i) => {
    if (part) node.appendChild(setRich(el('span', {}), part));
    if (i < parts.length - 1) node.appendChild(el('mark', { class: 'blank' }, el('span', { class: 'sr-only', text: 'blank' })));
  });
  return node;
}

/** The four choices in the order to show them: [{ text, right }]. */
export function cardChoices(card, random = Math.random) {
  const options = [{ text: card.right, right: true }, ...card.wrong.map((text) => ({ text, right: false }))];
  for (let i = options.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  if (options.every((o) => numberValue(o.text) !== null)) {
    options.sort((a, b) => numberValue(a.text) - numberValue(b.text));
  }
  return options;
}

/**
 * Builds one card question. `onAnswer({ correct })` runs once, when a choice is
 * picked. Returns the node and `choose(index)` so keys can answer it too.
 */
export function cardQuestion(card, { label = null, compact = false, onAnswer = null } = {}) {
  const options = cardChoices(card);
  const rightIndex = options.findIndex((o) => o.right);
  let picked = null;

  const node = el('div', { class: `flash cardq${compact ? ' flash--compact' : ''}` });
  if (label) node.appendChild(el('div', { class: 'flash__deck', text: label }));
  const front = setRich(el('div', { class: 'flash__front' }), card.front);
  const buttons = options.map((option, i) => el('button', {
    class: 'choice',
    type: 'button',
    onclick: () => choose(i),
  },
    el('span', { class: 'choice__letter', text: LETTERS[i] }),
    setText(el('span', { class: 'choice__body' }), option.text)));
  const list = el('div', { class: 'choices cardq__choices', role: 'group', 'aria-label': 'Answer choices' }, ...buttons);
  const result = el('div', { class: 'cardq__result', 'aria-live': 'polite' });
  node.append(front, list, result);
  shown.set(node, { front: card.front, choices: options.map((o) => o.text) });

  function choose(i) {
    if (picked !== null || !options[i]) return;
    picked = i;
    const correct = i === rightIndex;
    node.classList.add('is-answered', correct ? 'is-right' : 'is-missed');
    shown.delete(node);
    buttons.forEach((button, j) => {
      button.disabled = true;
      if (j === rightIndex) {
        button.classList.add('is-correct');
        button.appendChild(el('span', { class: 'choice__tag', text: 'Correct' }));
      } else if (j === i) {
        button.classList.add('is-wrong');
        button.appendChild(el('span', { class: 'choice__tag', text: 'Your answer' }));
      }
    });
    const verdict = el('p', {
      class: `cardq__verdict ${correct ? 'is-right' : 'is-missed'}`,
      tabindex: '-1',
      text: correct ? 'Right.' : `Not this time. The answer is ${LETTERS[rightIndex]}.`,
    });
    result.append(verdict, setRich(el('div', { class: 'flash__back' }), card.back));
    if (card.example) result.appendChild(setRich(el('div', { class: 'flash__example' }), card.example));
    // The clicked button is now disabled, so keep keyboard focus on the card.
    verdict.focus({ preventScroll: true });
    onAnswer?.({ correct });
  }

  return {
    node,
    choose,
    get answered() { return picked !== null; },
  };
}
