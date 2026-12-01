/**
 * What the tutor needs to know about the question panes on screen.
 *
 * The views register each pane as they build it, so the tutor can describe a
 * question from its data (prompt, choices, table) instead of scraping the
 * page, and can tell whether the app has shown the answer yet. Kept apart from
 * tutor.js so the question views don't import the whole panel.
 */

const panes = new WeakMap();
const stimuli = new WeakMap();

/**
 * kind 'question': an answerable question; `revealed()` is true once the app shows the key.
 * kind 'example': a lesson's worked example, revealed once its last step is shown.
 */
export function registerPane(node, info) {
  panes.set(node, info);
  node.setAttribute('data-tutor-pane', info.kind || 'question');
  return node;
}

export function paneInfo(node) {
  return panes.get(node) || null;
}

/** The passage, table or figure shown beside a question. */
export function registerStimulus(node, question) {
  if (!node) return node;
  stimuli.set(node, question);
  node.setAttribute('data-tutor-stimulus', '');
  return node;
}

export function stimulusQuestion(node) {
  return stimuli.get(node) || null;
}
