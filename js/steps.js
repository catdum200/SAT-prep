/**
 * Step-by-step solutions for generated Math questions.
 *
 * Every generated question carries `steps: { hand: [...], desmos: [...] }`,
 * built from the same numbers as the question. Some also carry
 * `steps.figure`, a sketch of the solution ("Picture it") drawn by figure.js. The Math lessons page and the
 * feedback after an answer both show them. Students who would rather not use
 * Desmos can hide the Desmos methods everywhere with one switch.
 */

import { el } from './util.js';
import { setRich } from './mathtext.js';
import { renderFigure } from './figure.js';

const SHOW_DESMOS_KEY = 'sat-prep-show-desmos';

export const NO_DESMOS_NOTE = 'Desmos does not save time on this kind of question, so solve it by hand.';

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

/** A numbered list of steps; `revealed` limits how many are visible. */
export function stepList(steps, { revealed = steps.length, desmos = false } = {}) {
  const list = el('ol', { class: `steps${desmos ? ' steps--desmos' : ''}` });
  steps.forEach((text, i) => {
    // One wrapper so text and maths flow inline next to the step number.
    const item = el('li', {}, setRich(el('span', { class: 'steps__text' }), text));
    if (!desmos && i === steps.length - 1) item.classList.add('is-answer');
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
  const withDesmos = showDesmosMethods();
  const box = el('details', { class: 'stepsbox', open: open || undefined },
    el('summary', { text: withDesmos ? 'Step by step, by hand and with Desmos' : 'Step by step' }),
    el('div', { class: 'stepsbox__h', text: 'By hand' }),
    stepList(question.steps.hand));
  const pic = stepFigure(question);
  if (pic) box.append(pic);
  if (withDesmos) {
    const desmos = question.steps.desmos || [];
    box.append(
      el('div', { class: 'stepsbox__h', text: 'With Desmos' }),
      desmos.length ? stepList(desmos, { desmos: true }) : el('p', { class: 'muted small', text: NO_DESMOS_NOTE }));
  }
  return box;
}
