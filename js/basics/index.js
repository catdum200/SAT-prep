/**
 * Basics lessons: what a student needs before a skill's SAT lessons make
 * sense, written for someone who knows arithmetic (whole numbers, fractions,
 * decimals, negatives, order of operations) and nothing else on the test.
 *
 * Every skill has one or two (the first Math skill also has "Desmos from zero",
 * which the whole Math course leans on). They come right before that skill's first SAT
 * lesson in the course, and the daily hour teaches them together, as a unit.
 * A basics lesson ends with a four-question check; three right marks it
 * learned. The format is in docs/BASICS.md and tests/basics.test.mjs checks it.
 *
 * Kept free of DOM and database code so Node tests can import it.
 */

import algebra from './math-algebra.js';
import advanced from './math-advanced.js';
import data from './math-data.js';
import geometry from './math-geometry.js';
import conventions from './rw-conventions.js';
import reading from './rw-reading.js';

export const BASICS = [...conventions, ...reading, ...algebra, ...advanced, ...data, ...geometry];

/**
 * The order a beginner meets the skills in, each section on its own. Later
 * skills build on earlier ones: equations before lines, lines before
 * scatterplots, factoring before quadratic equations, percents before
 * exponential growth. Within a skill, lessons keep their own order.
 */
export const UNIT_ORDER = {
  rw: [
    'Central Ideas and Details',
    'Words in Context',
    'Boundaries',
    'Transitions',
    'Form, Structure, and Sense',
    'Text Structure and Purpose',
    'Command of Evidence (Textual)',
    'Inferences',
    'Command of Evidence (Quantitative)',
    'Rhetorical Synthesis',
    'Cross-Text Connections',
  ],
  math: [
    'Linear equations in 1 variable',
    'Ratios, rates, proportional relationships, and units',
    'Percentages',
    'Linear equations in 2 variables',
    'Linear functions',
    'One-variable data: distributions and measures of center and spread',
    'Systems of two linear equations in two variables',
    'Linear inequalities in 1 or 2 variables',
    'Area and volume',
    'Lines, angles, and triangles',
    'Equivalent expressions',
    'Two-variable data: models and scatterplots',
    'Probability and conditional probability',
    'Nonlinear equations in one variable and systems of equations in two variables',
    'Nonlinear functions',
    'Right triangles and trigonometry',
    'Inference from sample statistics and margin of error',
    'Evaluating statistical claims: observational studies and experiments',
    'Circles',
  ],
};

export const isBasics = (lesson) => lesson?.kind === 'basics';
