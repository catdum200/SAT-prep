/**
 * What you have been taught, lesson by lesson.
 *
 * A skill has several lessons, so "taught" has to mean the lesson a question
 * needs, not only its skill. This says which lessons each question needs,
 * which lessons you know, which of those you keep missing (quizzes give them
 * more practice) and which missed questions must wait for their lesson.
 *
 * Nothing here is stored: it is worked out from the lessons you learned and
 * the answers you gave, so learning a lesson takes effect at once.
 *
 * Kept free of DOM and database code so Node tests can import it.
 */

import { GENERATORS } from './gen/index.js';
import { RW_LESSONS, rwLessonFor } from './rw-lessons.js';

/* ------------------------------------------------ what a question needs */

const isLesson = (g) => Boolean(g.lesson?.title && !g.lesson.sameAs);
/** A question no single lesson covers: every SAT lesson in its skill comes first. */
const whole = (skill) => GENERATORS.filter((g) => g.skill === skill && isLesson(g)).map((g) => g.id).join(' ');

/**
 * Lessons (space-separated; all are needed) and the Math bank questions they
 * unlock, without the "math-" prefix. Reading and Writing lessons list their
 * own questions, and generated questions carry their lesson.
 *
 * Adding Math questions to the bank? Add each one here, or
 * tests/taught.test.mjs fails.
 */
const TABLE = [
  /* Linear equations in 1 variable */
  ['b-lin1-solving', 'alg-easy-001 alg-easy-002'],
  ['alg-lin1-fee-plus-rate', 'alg-easy-011 alg-medium-002'],
  ['alg-lin1-fractions', 'alg-hard-001 alg-medium-001 alg-medium-011'],
  ['alg-lin1-no-solution alg-lin1-fractions', 'alg-hard-002'],
  ['alg-lin1-infinitely-many', 'alg-hard-011'],
  /* Linear equations in 2 variables */
  ['b-lin2-slope', 'alg-easy-003 alg-easy-008 alg-medium-013'],
  ['alg-lin2-standard-form', 'alg-easy-012 alg-easy-013 alg-easy-017 alg-medium-012 alg-hard-010'],
  ['alg-lin2-slope-from-standard', 'alg-medium-003'],
  ['alg-lin2-two-points', 'alg-hard-018'],
  ['alg-lin2-parallel-perpendicular alg-lin2-slope-from-standard', 'alg-hard-003 alg-hard-012'],
  /* Linear functions */
  ['b-func-notation', 'alg-easy-005 alg-easy-014'],
  ['alg-func-from-table', 'alg-easy-004'],
  ['alg-func-interpret', 'alg-medium-004'],
  ['alg-func-values', 'alg-hard-009 alg-medium-005 alg-medium-014'],
  ['alg-func-increment', 'alg-hard-004'],
  ['alg-func-values alg-lin2-parallel-perpendicular', 'alg-hard-013'],
  /* Systems of two linear equations */
  ['alg-sys-solve-elimination', 'alg-easy-006 alg-hard-015'],
  ['alg-sys-solve-substitution', 'alg-easy-015 alg-medium-007'],
  ['alg-sys-solve-substitution alg-lin1-fractions', 'alg-medium-016'],
  ['alg-sys-word-problem', 'alg-medium-006 alg-medium-015'],
  ['alg-sys-solve-elimination alg-sys-word-problem', 'alg-hard-006'],
  ['alg-sys-parameter-k', 'alg-easy-007 alg-hard-005 alg-hard-014 alg-medium-008'],
  /* Linear inequalities */
  ['b-ineq-basics', 'alg-easy-009'],
  ['alg-ineq-word-problem', 'alg-easy-010 alg-easy-016 alg-easy-018 alg-hard-007 alg-medium-009 alg-medium-010 alg-medium-017 alg-medium-018'],
  ['alg-ineq-word-problem alg-ineq-greatest-integer', 'alg-hard-017'],
  ['alg-ineq-system-point', 'alg-hard-008 alg-hard-016'],
  /* Equivalent expressions */
  ['b-equiv-polynomials', 'adv-easy-003'],
  ['b-nl-roots-abs', 'adv-easy-011 adv-easy-004'],
  ['adv-equiv-expand', 'adv-easy-001'],
  ['adv-equiv-exponent-rules', 'adv-easy-002 adv-easy-012 adv-easy-013 adv-hard-012 adv-medium-002 adv-medium-011 adv-medium-012'],
  ['adv-equiv-factor-monic', 'adv-hard-011 adv-medium-010'],
  ['adv-equiv-factor-leading', 'adv-medium-001'],
  ['adv-equiv-factor-leading adv-equiv-remainder-factor', 'adv-hard-001'],
  ['adv-equiv-exponent-rules adv-fn-exponential-interpret', 'adv-hard-003'],
  [whole('Equivalent expressions'), 'adv-hard-002'],
  /* Nonlinear equations and systems */
  ['b-nl-quadratics', 'adv-easy-005 adv-easy-010 adv-easy-014 adv-medium-009'],
  ['adv-equiv-exponent-rules', 'adv-easy-015 adv-medium-013 adv-hard-014'],
  ['adv-nl-line-parabola', 'adv-easy-016 adv-medium-004 adv-medium-014 adv-hard-007'],
  ['adv-nl-radical-extraneous', 'adv-hard-004 adv-medium-003 adv-hard-015'],
  ['adv-nl-one-real-solution adv-nl-line-parabola', 'adv-hard-005'],
  ['adv-nl-sum-of-solutions', 'adv-hard-013'],
  [whole('Nonlinear equations in one variable and systems of equations in two variables'), 'adv-hard-006 adv-medium-015'],
  /* Nonlinear functions */
  ['b-func-notation b-nlf-parabolas', 'adv-easy-008'],
  ['adv-fn-exponential-model', 'adv-easy-006 adv-medium-018'],
  ['adv-fn-extreme-value', 'adv-easy-007 adv-medium-005 adv-medium-016 adv-medium-017 adv-hard-017'],
  ['adv-fn-exponential-interpret', 'adv-easy-009 adv-easy-017 adv-medium-007'],
  ['adv-fn-graph-to-function', 'adv-easy-018'],
  ['adv-fn-graph-to-function adv-fn-extreme-value', 'adv-hard-010 adv-hard-016'],
  ['adv-fn-transformation-vertex adv-fn-extreme-value', 'adv-hard-008'],
  ['adv-fn-zeros', 'adv-medium-008'],
  ['adv-fn-zeros adv-equiv-remainder-factor', 'adv-hard-009'],
  ['adv-fn-exponential-solve', 'adv-hard-018'],
  [whole('Nonlinear functions'), 'adv-medium-006'],
  /* Ratios, rates, proportional relationships, and units */
  ['psda-ratio-proportion', 'psda-easy-001 psda-easy-008 psda-easy-011 psda-medium-009'],
  ['psda-units-convert', 'psda-medium-001 psda-medium-011'],
  ['psda-ratio-density-units psda-units-convert', 'psda-hard-001'],
  [whole('Ratios, rates, proportional relationships, and units'), 'psda-hard-010'],
  /* Percentages */
  ['b-pct-basics', 'psda-easy-003 psda-easy-012 psda-medium-002'],
  ['psda-pct-change', 'psda-easy-002 psda-medium-008'],
  ['psda-pct-successive-change', 'psda-hard-002'],
  ['psda-pct-successive-change psda-pct-change', 'psda-hard-003'],
  ['psda-pct-reverse-chain', 'psda-medium-012'],
  /* One-variable data */
  ['b-stats-center', 'psda-easy-005'],
  ['psda-stats-mean-new-value', 'psda-easy-004 psda-medium-013 psda-hard-005'],
  ['psda-stats-effect-of-change', 'psda-easy-013 psda-hard-011 psda-medium-003'],
  ['psda-stats-freq-table psda-stats-effect-of-change', 'psda-hard-004'],
  /* Two-variable data */
  ['psda-scatter-predict', 'psda-easy-006 psda-medium-015 psda-hard-006'],
  ['psda-scatter-residual', 'psda-easy-014 psda-medium-007'],
  ['psda-scatter-interpret', 'psda-hard-012'],
  ['b-scatter-basics adv-fn-exponential-model', 'psda-medium-014'],
  /* Probability */
  ['psda-prob-two-way-table', 'psda-easy-007 psda-easy-015 psda-easy-018 psda-hard-007 psda-hard-013 psda-medium-004 psda-medium-010 psda-medium-016'],
  [whole('Probability and conditional probability'), 'psda-hard-014'],
  /* Inference */
  ['psda-moe-interpret', 'psda-easy-009 psda-easy-016 psda-medium-005 psda-hard-008 psda-hard-015'],
  ['psda-moe-sample-size', 'psda-medium-017 psda-hard-016'],
  /* Statistical claims */
  ['psda-claims-generalize', 'psda-easy-010 psda-easy-017 psda-medium-006'],
  ['psda-claims-study-design', 'psda-hard-009 psda-hard-017 psda-hard-018 psda-medium-018'],
  /* Area and volume */
  ['b-volume-solids', 'geo-easy-011 geo-easy-012'],
  ['geo-area-cutout', 'geo-easy-001'],
  ['geo-volume-cylinder', 'geo-easy-002 geo-medium-001 geo-medium-007 geo-hard-012'],
  ['geo-area-similar-scale', 'geo-medium-011'],
  ['geo-volume-sphere-cone-pyramid', 'geo-hard-007'],
  ['geo-volume-sphere-cone-pyramid geo-area-similar-scale', 'geo-hard-002'],
  ['geo-volume-sphere-cone-pyramid geo-right-triangle-word', 'geo-hard-011 geo-medium-012'],
  /* Lines, angles, and triangles */
  ['geo-lines-parallel-angles', 'geo-easy-003 geo-medium-002'],
  ['geo-similar-triangles-side', 'geo-easy-004 geo-easy-014 geo-medium-008'],
  ['geo-triangle-exterior-angle', 'geo-easy-013'],
  ['geo-triangle-straight-angle', 'geo-hard-004'],
  ['geo-similar-triangles-side geo-area-similar-scale', 'geo-hard-009 geo-hard-014 geo-medium-014'],
  ['geo-isosceles-vertex-angle geo-similar-triangles-side', 'geo-hard-013'],
  ['geo-isosceles-vertex-angle geo-triangle-straight-angle', 'geo-medium-013'],
  /* Right triangles and trigonometry */
  ['geo-right-triangle-word', 'geo-easy-005 geo-hard-010'],
  ['geo-special-right-triangles', 'geo-easy-006 geo-easy-016'],
  ['geo-trig-cofunction', 'geo-easy-007 geo-medium-006'],
  ['geo-trig-cofunction geo-trig-ratio', 'geo-medium-016'],
  ['geo-trig-ratio', 'geo-easy-015 geo-medium-003 geo-hard-003 geo-medium-015'],
  ['geo-trig-find-hypotenuse', 'geo-medium-010'],
  ['b-trig-pythagorean geo-similar-triangles-side', 'geo-hard-006'],
  ['geo-trig-find-hypotenuse geo-trig-ratio', 'geo-hard-015'],
  ['geo-trig-find-hypotenuse geo-trig-ratio geo-special-right-triangles', 'geo-hard-016'],
  /* Circles */
  ['geo-circle-arc-sector', 'geo-easy-009 geo-easy-017'],
  ['geo-radians-arc-length', 'geo-easy-008 geo-hard-005 geo-hard-018 geo-medium-004 geo-medium-018'],
  ['geo-circle-equation-center', 'geo-easy-010'],
  ['geo-circle-tangent-radius', 'geo-easy-018 geo-medium-009'],
  ['geo-circle-complete-square', 'geo-hard-001 geo-medium-005 geo-medium-017'],
  ['geo-circle-tangent-radius geo-circle-arc-sector', 'geo-hard-008'],
  ['geo-circle-complete-square geo-circle-tangent-radius', 'geo-hard-017'],
];

/** Math bank question id to the ids of the lessons it needs. */
export const MATH_QUESTION_LESSONS = Object.fromEntries(TABLE.flatMap(
  ([lessons, questions]) => questions.split(' ').map((id) => [`math-${id}`, lessons.split(' ')]),
));

const TEMPLATES = new Map(GENERATORS.map((g) => [g.id, g]));
/** The lesson a template belongs to: its own, or the one it is a twin of. */
const lessonOfTemplate = (id) => (TEMPLATES.has(id) ? TEMPLATES.get(id).lesson?.sameAs || id : null);

/** A lesson's question templates (none for basics or Reading and Writing). */
export function lessonTemplates(lessonId) {
  return GENERATORS.filter((g) => lessonOfTemplate(g.id) === lessonId);
}

/** Ids of the lessons a question needs, from the question or just its { id }. */
export function lessonsForQuestion({ id, templateId = null }) {
  const template = templateId || /^gen-(.+)-\d+$/.exec(id || '')?.[1];
  if (template) return [lessonOfTemplate(template)].filter(Boolean);
  if (MATH_QUESTION_LESSONS[id]) return MATH_QUESTION_LESSONS[id];
  const rw = rwLessonFor(id);
  return rw ? [rw.id] : [];
}

/**
 * Every type of question on the test: one per SAT lesson, as { id, section, skill }.
 * Basics are left out, since the SAT never asks them on their own.
 */
export function questionTypes() {
  return [
    ...RW_LESSONS.map((l) => ({ id: l.id, section: 'rw', skill: l.skill })),
    ...GENERATORS.filter(isLesson).map((g) => ({ id: g.id, section: 'math', skill: g.skill })),
  ];
}

/* -------------------------------------------------------- what you know */

const isBasics = (lesson) => lesson.kind === 'basics';

/**
 * Ids of the lessons that count as taught: the ones you learned, plus
 *  - a skill's basics, once you have learned one of its SAT lessons;
 *  - all of a skill you are Familiar with (level 2) without having learned
 *    any SAT lesson there: you knew it already. Once you do learn one, only
 *    learned lessons count, or doing well on what you were taught would bring
 *    in what you were not.
 *  - with `check` (check.js, checkResults), the lessons your "What do I
 *    know?" test says you know. Those too switch off the rule above for their
 *    skill, and a type you missed there is never let in by it.
 */
export function knownLessons({ lessons, solved, stats = new Map(), check = null }) {
  const known = new Set();
  const bySkill = new Map();
  for (const l of lessons) bySkill.set(l.skill, [...(bySkill.get(l.skill) || []), l]);
  for (const [skill, own] of bySkill) {
    const satLearned = own.some((l) => !isBasics(l) && solved.has(l.id));
    const passedOne = own.some((l) => !isBasics(l) && check?.passed.has(l.id));
    const testedOut = !satLearned && !passedOne && (stats?.get(skill)?.level ?? 0) >= 2;
    for (const l of own) {
      const missed = check?.verdicts.has(l.id) && !check.passed.has(l.id);
      if (solved.has(l.id) || check?.passed.has(l.id) || (testedOut && !missed) || (satLearned && isBasics(l))) known.add(l.id);
    }
  }
  return known;
}

export function isTaught(question, known) {
  return lessonsForQuestion(question).every((id) => known.has(id));
}

/** Ids of the question templates that belong to known lessons. */
export function knownTemplates(known) {
  return new Set(GENERATORS.filter((g) => known.has(lessonOfTemplate(g.id))).map((g) => g.id));
}

/** Right answers in a row that end the extra practice on a lesson. */
const RECOVERED = 2;

/**
 * Known lessons that need more practice: you missed a question on them and
 * have not had two right in a row since. Latest miss first. Answers on lesson
 * pages do not count, since the method was on screen, nor do lucky guesses.
 * Right but shaky in "What do I know?" asks for practice too, after the misses.
 */
export function weakLessons(attempts, known) {
  const run = new Map(); // lesson id -> { missedAt, right }
  const inOrder = attempts
    .filter((a) => a.answered !== false && a.mode !== 'lesson')
    .sort((a, b) => (a.ts || 0) - (b.ts || 0));
  for (const a of inOrder) {
    const question = { id: a.questionId };
    if (!isTaught(question, known)) continue;
    for (const id of lessonsForQuestion(question)) {
      if (!a.correct) run.set(id, { missedAt: a.ts || 0, right: 0, shaky: false });
      else if (a.guessed || a.knew <= 3) {
        if (!run.has(id)) run.set(id, { missedAt: a.ts || 0, right: 0, shaky: true });
      }
      else if (run.has(id)) run.get(id).right += 1;
    }
  }
  return [...run]
    .filter(([, r]) => r.right < RECOVERED)
    .sort((a, b) => a[1].shaky - b[1].shaky || b[1].missedAt - a[1].missedAt)
    .map(([id]) => id);
}

/* -------------------------------------------------------- held misses */

/**
 * Splits review items into the ones to offer and the missed questions held
 * back because their lesson is not known yet. A miss comes back the day after
 * its lesson is learned, so learning one does not reopen that day's review.
 */
export function splitHeld(items, known, now = Date.now()) {
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  const learnedToday = new Set(items
    .filter((i) => i.kind === 'lesson' && (i.created || 0) >= midnight)
    .map((i) => i.ref));
  const templates = knownTemplates(known);
  const waits = (item) => {
    if (item.kind === 'skill' && !item.template) {
      // Saved before the lesson was noted: any known lesson in the skill will do.
      return !GENERATORS.some((g) => g.skill === item.ref && templates.has(g.id));
    }
    if (item.kind !== 'question' && item.kind !== 'skill') return false;
    const need = lessonsForQuestion(item.kind === 'skill' ? { templateId: item.template } : { id: item.ref });
    return need.some((id) => !known.has(id) || learnedToday.has(id));
  };
  const held = [];
  const ready = [];
  for (const item of items) (waits(item) ? held : ready).push(item);
  return { held, ready };
}
