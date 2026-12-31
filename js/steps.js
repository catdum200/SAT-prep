/**
 * Step-by-step solutions for generated Math questions.
 *
 * Every generated question carries `steps: { hand: [...], desmos: [...] }`,
 * built from the same numbers as the question. Some also carry
 * `steps.figure`, a sketch of the solution ("Picture it") drawn by figure.js. The Math lessons page and the
 * feedback after an answer both show them. Desmos comes first: where it can do
 * a question, its steps are the main ones and by hand waits in a fold. Students
 * who would rather not use Desmos can hide its methods everywhere with one
 * switch, and then the by-hand steps are the main ones.
 */

import { el, LETTERS } from './util.js';
import { setRich } from './mathtext.js';
import { renderFigure } from './figure.js';
import { getCalculator } from './calculator.js';

const SHOW_DESMOS_KEY = 'sat-prep-show-desmos';

export const NO_DESMOS_NOTE = 'There is nothing to type into Desmos here. This kind of question is about what a study shows, so read it through step by step.';

export function showDesmosMethods() {
  try { return localStorage.getItem(SHOW_DESMOS_KEY) !== 'off'; } catch { return true; }
}

export function setShowDesmosMethods(on) {
  try { localStorage.setItem(SHOW_DESMOS_KEY, on ? 'on' : 'off'); } catch { /* private mode */ }
}

/** A labelled switch for the Desmos methods; `onChange` runs after it is stored. */
export function desmosSwitch(onChange) {
  const input = el('input', { type: 'checkbox', checked: showDesmosMethods() || undefined });
  input.addEventListener('change', () => {
    setShowDesmosMethods(input.checked);
    if (onChange) onChange(input.checked);
  });
  return el('label', { class: 'switch' }, input, el('span', { text: 'Show Desmos methods' }));
}

export function hasSteps(question) {
  return Boolean(question?.steps && Array.isArray(question.steps.hand) && question.steps.hand.length);
}

/** The last line of a Desmos method: which answer the calculator's result is. */
function answerLine(question) {
  if (question.format === 'mc') return `Answer: choice ${LETTERS[question.answer]}, ${question.choices[question.answer]}`;
  return `Answer: ${question.acceptedAnswers?.[0] ?? question.answerValue}`;
}

/**
 * The steps to teach a question with: Desmos where it can do the job (and the
 * student has not switched it off), by hand otherwise.
 */
export function mainSteps(question, desmosOn = showDesmosMethods()) {
  const desmos = question?.steps?.desmos || [];
  if (desmosOn && desmos.length) return { steps: [...desmos, answerLine(question)], desmos: true };
  return { steps: question?.steps?.hand || [], desmos: false };
}

/** Opens the calculator panel on Desmos. */
export function openDesmosButton() {
  return el('button', {
    class: 'btn btn--sm', type: 'button',
    onclick: () => { const calc = getCalculator(); calc.open(); calc.setEngine('desmos'); },
  }, 'Open Desmos');
}

/** The by-hand method, folded away behind the Desmos one. `extra` can add the lesson's idea and trap. */
export function byHandFold(question, { idea = null, trap = null } = {}) {
  return el('details', { class: 'byhand' },
    el('summary', { text: 'How to do it by hand' }),
    idea ? setRich(el('p', {}), idea) : null,
    stepList(question.steps.hand),
    trap ? el('p', {}, el('strong', { text: 'Watch out. ' }), setRich(el('span', {}), trap)) : null);
}

/**
 * A numbered list of steps; `revealed` limits how many are visible. `main`
 * marks the list being taught, which ends on the answer.
 */
export function stepList(steps, { revealed = steps.length, desmos = false, main = false } = {}) {
  const list = el('ol', { class: `steps${main ? ' steps--main' : ''}${desmos ? ' steps--desmos' : ''}` });
  steps.forEach((text, i) => {
    // One wrapper so text and maths flow inline next to the step number.
    const item = el('li', {}, setRich(el('span', { class: 'steps__text' }), text));
    if (i === steps.length - 1) item.classList.add('is-answer');
    if (i >= revealed) item.hidden = true;
    list.appendChild(item);
  });
  return list;
}

/** The "Picture it" sketch a solution may carry, or null. */
export function stepFigure(question) {
  const spec = question?.steps?.figure;
  const fig = spec ? renderFigure(spec) : null;
  if (!fig) return null;
  return el('div', { class: 'stepfig' }, el('div', { class: 'stepsbox__h', text: 'Picture it' }), fig);
}

/** The collapsible "Step by step" block shown with an answer's feedback. */
export function stepsDetails(question, { open = false } = {}) {
  if (!hasSteps(question)) return null;
  const main = mainSteps(question);
  const box = el('details', { class: 'stepsbox', open: open || undefined },
    el('summary', { text: main.desmos ? 'Step by step with Desmos' : 'Step by step' }));
  if (!main.desmos && showDesmosMethods()) box.append(el('p', { class: 'muted small', text: NO_DESMOS_NOTE }));
  box.append(stepList(main.steps, { main: true, desmos: main.desmos }));
  const pic = stepFigure(question);
  if (pic) box.append(pic);
  if (main.desmos) box.append(byHandFold(question));
  return box;
}
