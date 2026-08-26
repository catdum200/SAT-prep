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
 * The anchor points below approximate the shape of released digital SAT
 * practice-test conversions: near-linear through the middle, compressed at both
 * ends. Treat any single estimate as ±30–40 points.
 */

import { SECTIONS } from './framework.js';
import { clamp } from './util.js';

/** [rawCorrect, scaledScore] anchors for a full section, upper (harder) route. */
const CURVE_UPPER = {
  rw: [
    [0, 350], [10, 400], [15, 440], [20, 490], [25, 540],
    [30, 590], [35, 640], [40, 690], [45, 740], [50, 780], [54, 800],
  ],
  math: [
    [0, 330], [6, 380], [10, 430], [14, 480], [18, 530],
    [22, 580], [26, 630], [30, 680], [34, 730], [38, 770], [41, 790], [44, 800],
  ],
};

/** Lower (easier) route. Ceiling is bounded — this is the adaptive design. */
const CURVE_LOWER = {
  rw: [
    [0, 200], [10, 250], [15, 290], [20, 330], [25, 370],
    [30, 410], [35, 450], [40, 490], [45, 530], [50, 570], [54, 600],
  ],
  math: [
    [0, 200], [6, 250], [10, 290], [14, 330], [18, 370],
    [22, 410], [26, 450], [30, 490], [34, 530], [38, 570], [41, 590], [44, 610],
  ],
};

/**
 * Non-adaptive curve, used when a practice run has no routing decision (a
 * single timed module, or a full test taken with adaptive routing off). Spans
 * the whole scale since there is no route bounding the result.
 */
const CURVE_FLAT = {
  rw: [
    [0, 200], [5, 240], [10, 290], [15, 350], [20, 410], [25, 460],
    [30, 510], [35, 560], [40, 620], [45, 680], [50, 740], [54, 800],
  ],
  math: [
    [0, 200], [3, 240], [6, 280], [9, 330], [12, 380], [15, 430],
    [18, 480], [21, 520], [24, 560], [27, 600], [30, 640], [33, 680],
    [36, 720], [39, 760], [42, 790], [44, 800],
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
