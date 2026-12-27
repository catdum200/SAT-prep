/**
 * Estimated scaled scoring.
 *
 * College Board does not publish the equating tables that turn raw scores into
 * the 200–800 section scale, and those tables differ from form to form. So this
 * cannot be exact and is labelled as an estimate everywhere it surfaces.
 *
 * What it does model, because these are structural rather than statistical:
 *
 *  - Each section scales 200–800; the total is their sum, 400–1600.
 *  - Scores are reported in multiples of 10.
 *  - The test is multistage adaptive, so the Module 2 route bounds the outcome.
 *    A test taker routed to the lower module cannot reach the top of the scale
 *    no matter how many Module 2 questions they get right, and one routed to
 *    the upper module starts from a higher floor. That is a real property of
 *    the design, not a curve artefact.
 *
 * Where the numbers come from. CURVE_FLAT is the average midpoint of the score
 * ranges College Board publishes for its paper practice tests 4-11, read at the
 * same share of questions correct. Those forms are not adaptive. CURVE_UPPER and
 * CURVE_LOWER adjust it for a harder or easier second module with a simple
 * item-response model of this app's difficulty mixes: the same raw score is
 * worth more on harder questions. The easier route's ceiling (about 600) is
 * what tutors report, not a College Board figure. Treat any single estimate as
 * ±30–40 points.
 */

import { SECTIONS } from './framework.js';
import { clamp } from './util.js';

/** [rawCorrect, scaledScore] anchors for a full section, upper (harder) route. */
const CURVE_UPPER = {
  rw: [
    [0, 200], [8, 270], [12, 320], [16, 370], [20, 420], [24, 470], [28, 520],
    [32, 570], [36, 620], [40, 665], [44, 705], [48, 745], [52, 780], [54, 800],
  ],
  math: [
    [0, 200], [4, 235], [8, 310], [12, 375], [16, 425], [20, 485], [24, 545],
    [28, 600], [32, 655], [36, 715], [40, 765], [42, 785], [44, 800],
  ],
};

/** Lower (easier) route. Ceiling is bounded — this is the adaptive design. */
const CURVE_LOWER = {
  rw: [
    [0, 200], [8, 240], [12, 290], [16, 345], [20, 375], [24, 405], [28, 445],
    [32, 480], [36, 525], [40, 565], [44, 600], [54, 600],
  ],
  math: [
    [0, 200], [4, 220], [8, 280], [12, 345], [16, 375], [20, 410], [24, 450],
    [28, 505], [32, 565], [36, 610], [44, 610],
  ],
};

/**
 * Non-adaptive curve, used when a practice run has no routing decision (a
 * single timed module, or a full test taken with adaptive routing off). Spans
 * the whole scale since there is no route bounding the result.
 */
const CURVE_FLAT = {
  rw: [
    [0, 200], [4, 215], [8, 250], [12, 295], [16, 355], [20, 390], [24, 430], [28, 465],
    [32, 510], [36, 560], [40, 610], [44, 660], [48, 715], [52, 770], [54, 800],
  ],
  math: [
    [0, 200], [4, 225], [8, 295], [12, 355], [16, 395], [20, 430], [24, 485],
    [28, 540], [32, 595], [36, 660], [40, 740], [43, 785], [44, 800],
  ],
};

function interpolate(anchors, raw) {
  const x = clamp(raw, anchors[0][0], anchors[anchors.length - 1][0]);
  for (let i = 0; i < anchors.length - 1; i += 1) {
    const [x0, y0] = anchors[i];
    const [x1, y1] = anchors[i + 1];
    if (x >= x0 && x <= x1) {
      if (x1 === x0) return y0;
      return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return anchors[anchors.length - 1][1];
}

const roundToTen = (n) => Math.round(n / 10) * 10;

function curveFor(section, route) {
  if (route === 'upper') return CURVE_UPPER[section];
  if (route === 'lower') return CURVE_LOWER[section];
  return CURVE_FLAT[section];
}

/**
 * Scales a full section.
 *
 * @param {'rw'|'math'} section
 * @param {number} rawCorrect number correct across both modules
 * @param {'upper'|'lower'|null} route Module 2 route, or null when not adaptive
 */
export function scaleSection(section, rawCorrect, route = null) {
  const anchors = curveFor(section, route);
  const raw = clamp(rawCorrect, 0, SECTIONS[section].totalQuestions);
  const score = roundToTen(interpolate(anchors, raw));
  return clamp(score, 200, 800);
}

/**
 * Scales a single module by projecting it onto a full section.
 *
 * One module is half a section, so the raw count is doubled before the curve is
 * applied. Half the evidence means a materially wider band — reported as ±50.
 */
export function scaleSingleModule(section, rawCorrect, total) {
  const perSection = SECTIONS[section].totalQuestions;
  const projected = total > 0 ? (rawCorrect / total) * perSection : 0;
  const score = scaleSection(section, projected, null);
  return { score, margin: 50, projectedRaw: Math.round(projected) };
}

/** Combined 400–1600 total. */
export function combineScores(rwScore, mathScore) {
  return clamp(roundToTen(rwScore + mathScore), 400, 1600);
}

/**
 * Full score report for a finished attempt.
 *
 * `sections` is `{ rw: {correct, total, route}, math: {...} }`; either may be
 * absent for a single-section run.
 */
export function buildScoreReport(sections) {
  const report = { sections: {}, total: null, margin: 30, estimate: true };

  for (const [key, data] of Object.entries(sections)) {
    if (!data || !data.total) continue;

    const isFullSection = data.total >= SECTIONS[key].totalQuestions - 4;
    const scaled = isFullSection
      ? scaleSection(key, data.correct, data.route || null)
      : scaleSingleModule(key, data.correct, data.total).score;

    report.sections[key] = {
      section: key,
      name: SECTIONS[key].name,
      correct: data.correct,
      total: data.total,
      accuracy: data.total ? data.correct / data.total : 0,
      route: data.route || null,
      scaled,
      partial: !isFullSection,
      margin: isFullSection ? 30 : 50,
    };
  }

  const parts = Object.values(report.sections);
  if (parts.length === 2) {
    report.total = combineScores(parts[0].scaled, parts[1].scaled);
    report.margin = Math.round(Math.hypot(parts[0].margin, parts[1].margin));
  } else if (parts.length === 1) {
    report.margin = parts[0].margin;
  }

  return report;
}

/** Human-readable band, e.g. "600–660". */
export function scoreRange(score, margin) {
  const low = clamp(roundToTen(score - margin), 200, 1600);
  const high = clamp(roundToTen(score + margin), 200, 1600);
  return `${low}–${high}`;
}

/**
 * Plain-language note explaining what bounded this estimate. Shown next to the
 * score so a capped result never looks like an unexplained low ceiling.
 */
export function routeNote(route) {
  if (route === 'upper') {
    return 'Routed to the harder second module, so the full range of the scale was reachable.';
  }
  if (route === 'lower') {
    return 'Routed to the easier second module. On the real adaptive test that route bounds the highest attainable section score — this estimate reflects that.';
  }
  return null;
}
