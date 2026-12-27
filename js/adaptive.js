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
