/**
 * Multistage adaptive routing.
 *
 * The digital SAT adapts *between modules*, not question by question. Everyone
 * sees the same mixed-difficulty Module 1; performance across that whole module
 * then routes the test taker to a harder or easier Module 2. Nothing re-adapts
 * mid-module, and a single wrong answer never changes what comes next.
 *
 * College Board has never published the routing rule, so the threshold here is
 * an approximation and is labelled as one wherever it is surfaced.
 */

import { ROUTING_THRESHOLD } from './framework.js';

/**
 * Decides the Module 2 route from Module 1 performance.
 *
 * @param {number} correct  questions answered correctly in Module 1
 * @param {number} total    questions in Module 1
 * @returns {{route:'upper'|'lower', accuracy:number, threshold:number, correct:number, total:number}}
 */
export function routeFromModule1(correct, total) {
  const accuracy = total > 0 ? correct / total : 0;
  return {
    route: accuracy >= ROUTING_THRESHOLD ? 'upper' : 'lower',
    accuracy,
    threshold: ROUTING_THRESHOLD,
    correct,
    total,
  };
}

export function routeLabel(route) {
  return route === 'upper' ? 'Harder second module' : 'Easier second module';
}

/** Sentence shown on the routing screen, stating the approximation plainly. */
export function routeExplanation(decision) {
  const pct = Math.round(decision.accuracy * 100);
  const need = Math.round(decision.threshold * 100);
  const direction = decision.route === 'upper' ? 'the harder' : 'the easier';

  return (
    `You answered ${decision.correct} of ${decision.total} Module 1 questions correctly (${pct}%), ` +
    `which routes you to ${direction} second module.\n\n` +
    `The real test uses this same between-module structure, but College Board does not publish ` +
    `its routing threshold. This app routes at ${need}%, a reasonable proxy within the 60–70% range ` +
    `that is commonly inferred. Treat the specific cutoff as an approximation, not an official value.`
  );
}
