/**
 * Learning a vocabulary word: a card that turns over to show what the word
 * means, then four questions on it, then the word is graded once.
 *
 *   1. what it most nearly means in a sentence (the card's own question)
 *   2. which situation is an example of it
 *   3. which of four sentences it fits
 *   4. which of four SAT-style texts it belongs in
 *
 * The definition leaves the screen before the questions start. All four right
 * is Good, three is Hard (it comes back sooner), fewer is a miss.
 *
 * The words' definitions and questions are in data/vocab.json, keyed by the
 * flashcard's id. The turn is CSS 3D rather than three.js so the text stays
 * sharp, selectable and readable by the tutor and by screen readers.
 */

import { el, clear } from './util.js';
import { GRADE } from './srs.js';
import { cardQuestion } from './cardquiz.js';

export const VOCAB_QUESTIONS = 4;

let words = null;

/** Map of card id to its word data. Empty if the file can't be loaded. */
export function loadVocab() {
  words ||= fetch('data/vocab.json', { cache: 'no-cache' })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => new Map(data.words.map((w) => [w.id, w])))
    .catch((error) => {
      console.warn('Vocabulary questions unavailable, using single questions:', error);
      words = null;
      return new Map();
    });
  return words;
}

/** The four questions for a word, in the shape cardQuestion() takes. */
export function wordQuestions(card, word) {
  return [
    { front: card.front, right: card.right, wrong: card.wrong, back: card.back },
    { front: `Which situation shows "${word.word}" in the meaning on its card?`, right: word.scene.right, wrong: word.scene.wrong, back: word.scene.why },
    { front: `In which sentence does "${word.fit.form || word.word}" fit the blank?`, right: word.fit.right, wrong: word.fit.wrong, back: word.fit.why },
    { front: `In which text does "${word.fit2.form || word.word}" belong?`, right: word.fit2.right, wrong: word.fit2.wrong, back: word.fit2.why },
  ];
}

export function gradeWord(right) {
  if (right >= VOCAB_QUESTIONS) return GRADE.good;
  return right === VOCAB_QUESTIONS - 1 ? GRADE.hard : GRADE.again;
}

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Runs one word. `isNew` turns the card over by itself; a word you have met
 * before waits, so you can try to remember it first.
 *
 *   onAnswer({ correct })      after each question
 *   onDone({ right, grade })   once, after the fourth
 *   onStep(done)               0 to 4, for the progress bar
 *
 * Returns { node, controls, choose, advance, stop }: `advance` is what Enter does.
 */
export function wordQuiz(card, word, { label, isNew = false, onAnswer, onDone, onStep }) {
  const questions = wordQuestions(card, word);
  const results = [];
  let question = null; // the cardQuestion on screen
  let turned = false;
  let timer = 0;

  const dots = el('ol', { class: 'wordq__dots', 'aria-hidden': 'true' },
    questions.map(() => el('li', { class: 'bubble' })));
  const count = el('span', { class: 'wordq__count', text: `New word, then ${VOCAB_QUESTIONS} questions` });
  if (!isNew) count.textContent = `${VOCAB_QUESTIONS} questions`;
  const stage = el('div', { class: 'wordq__stage' });
  const node = el('div', { class: 'wordq' },
    el('div', { class: 'wordq__head' }, count, dots), stage);
  const controls = el('div', { class: 'wordq__controls' });

  /* ---------------- the card ---------------- */

  const front = el('div', { class: 'wordcard__face wordcard__front' },
    el('div', { class: 'flash__deck', text: label }),
    el('div', { class: 'wordcard__word', text: word.word }),
    el('div', { class: 'wordcard__pos', text: word.pos }));
  const back = el('div', { class: 'wordcard__face wordcard__back', hidden: true },
    el('div', { class: 'wordcard__term' }, el('strong', { text: word.word }), ` ${word.pos}`),
    el('p', { class: 'wordcard__def', text: `${word.def[0].toUpperCase()}${word.def.slice(1)}.` }),
    el('p', { class: 'wordcard__example', text: word.example }));
  const turner = el('div', { class: 'wordcard__turner' }, front, back);
  const cardNode = el('div', { class: 'wordcard' }, turner);

  const primary = (text, onclick) => el('button', { class: 'btn btn--primary', type: 'button', onclick },
    text, ' ', el('kbd', { text: 'Enter' }));

  function turn() {
    if (turned) return;
    turned = true;
    clearTimeout(timer);
    back.hidden = false;
    front.setAttribute('aria-hidden', 'true');
    void turner.offsetWidth; // so the turn animates from the front
    cardNode.classList.add('is-turned');
    const start = primary('Start the questions', () => ask(0));
    clear(controls);
    controls.append(el('p', { class: 'cardq__hint muted small', text: 'Say it in your own words first. The definition is hidden during the questions.' }),
      el('div', { class: 'row cardq__buttons' }, start));
    start.focus({ preventScroll: true });
  }

  /* ---------------- the questions ---------------- */

  function ask(i) {
    count.textContent = `Question ${i + 1} of ${questions.length}`;
    question = cardQuestion(questions[i], {
      label: word.word,
      onAnswer: ({ correct }) => answered(i, correct),
    });
    question.node.classList.add('is-entering');
    clear(stage);
    stage.appendChild(question.node);
    clear(controls);
    controls.appendChild(el('p', { class: 'cardq__hint muted small', text: 'Pick the best answer. You can also press A, B, C or D.' }));
    node.scrollIntoView({ block: 'nearest' });
  }

  function answered(i, correct) {
    results.push(correct);
    dots.children[i].classList.add(correct ? 'is-right' : 'is-missed');
    onStep?.(results.length);
    onAnswer?.({ correct });
    if (results.length < questions.length) {
      const next = primary('Next question', () => ask(i + 1));
      clear(controls);
      controls.appendChild(el('div', { class: 'row cardq__buttons' }, next));
      reveal(next);
      return;
    }
    const right = results.filter(Boolean).length;
    count.textContent = `${right} of ${questions.length} right`;
    onDone({ right, grade: gradeWord(right) });
  }

  function reveal(button) {
    button.focus({ preventScroll: true });
    controls.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }

  stage.appendChild(cardNode);
  controls.append(el('div', { class: 'row cardq__buttons' }, primary('Show the definition', turn)));
  if (isNew) {
    if (calm()) turn();
    else timer = setTimeout(turn, 900);
  }

  return {
    node,
    controls,
    get answered() { return !question || question.answered; },
    choose(i) { question?.choose(i); },
    /** What Enter does while the word isn't finished. */
    advance() { controls.querySelector('.btn--primary')?.click(); },
    stop() { clearTimeout(timer); },
  };
}
