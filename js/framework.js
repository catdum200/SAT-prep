/**
 * Official digital SAT blueprint constants.
 *
 * Every number here is transcribed from College Board's "Digital SAT Suite of
 * Assessments Specifications Overview" and the "Assessment Framework for the
 * Digital SAT Suite". See docs/FRAMEWORK.md for the source tables.
 */

export const SECTIONS = {
  rw: {
    id: 'rw',
    name: 'Reading and Writing',
    short: 'R&W',
    questionsPerModule: 27,
    minutesPerModule: 32,
    totalQuestions: 54,
  },
  math: {
    id: 'math',
    name: 'Math',
    short: 'Math',
    questionsPerModule: 22,
    minutesPerModule: 35,
    totalQuestions: 44,
  },
};

export const SECTION_ORDER = ['rw', 'math'];

/** Minutes of break between the R&W and Math sections on the real test. */
export const BREAK_MINUTES = 10;

/**
 * Operational question distribution per section.
 *
 * `count` is College Board's published operational range for a full section
 * (both modules). `weight` is that range's midpoint as a share of the section,
 * and is what drives question selection when we build a module.
 */
export const DOMAINS = {
  rw: [
    { id: 'craft-and-structure',          name: 'Craft and Structure',                 short: 'Craft & Structure', count: [13, 15], weight: 0.28,
      skills: ['Words in Context', 'Text Structure and Purpose', 'Cross-Text Connections'] },
    { id: 'information-and-ideas',        name: 'Information and Ideas',               short: 'Info & Ideas',      count: [12, 14], weight: 0.26,
      skills: ['Central Ideas and Details', 'Command of Evidence (Textual)', 'Command of Evidence (Quantitative)', 'Inferences'] },
    { id: 'standard-english-conventions', name: 'Standard English Conventions',        short: 'Conventions',       count: [11, 15], weight: 0.26,
      skills: ['Boundaries', 'Form, Structure, and Sense'] },
    { id: 'expression-of-ideas',          name: 'Expression of Ideas',                 short: 'Expression',        count: [8, 12],  weight: 0.20,
      skills: ['Rhetorical Synthesis', 'Transitions'] },
  ],
  math: [
    { id: 'algebra',                            name: 'Algebra',                            short: 'Algebra',    count: [13, 15], weight: 0.35,
      skills: ['Linear equations in 1 variable', 'Linear equations in 2 variables', 'Linear functions', 'Systems of two linear equations in two variables', 'Linear inequalities in 1 or 2 variables'] },
    { id: 'advanced-math',                      name: 'Advanced Math',                      short: 'Advanced',   count: [13, 15], weight: 0.35,
      skills: ['Equivalent expressions', 'Nonlinear equations in one variable and systems of equations in two variables', 'Nonlinear functions'] },
    { id: 'problem-solving-and-data-analysis',  name: 'Problem-Solving and Data Analysis',  short: 'Data',       count: [5, 7],   weight: 0.15,
      skills: ['Ratios, rates, proportional relationships, and units', 'Percentages', 'One-variable data: distributions and measures of center and spread', 'Two-variable data: models and scatterplots', 'Probability and conditional probability', 'Inference from sample statistics and margin of error', 'Evaluating statistical claims: observational studies and experiments'] },
    { id: 'geometry-and-trigonometry',          name: 'Geometry and Trigonometry',          short: 'Geometry',   count: [5, 7],   weight: 0.15,
      skills: ['Area and volume', 'Lines, angles, and triangles', 'Right triangles and trigonometry', 'Circles'] },
  ],
};

/**
 * Reading and Writing questions per skill in each module.
 *
 * College Board publishes counts per domain only. These come from counting the
 * questions in its eight published practice tests (4-11, paper versions, 66 R&W
 * questions each) and scaling to 54. Every one of them has exactly one
 * Cross-Text question, in either module, so the two plans can run in either
 * order: `a` holds the Cross-Text question and `b` does not.
 */
export const RW_MODULE_PLANS = {
  a: {
    'Words in Context': 4, 'Text Structure and Purpose': 3, 'Cross-Text Connections': 1,
    'Central Ideas and Details': 2, 'Command of Evidence (Textual)': 2, 'Command of Evidence (Quantitative)': 1, Inferences: 2,
    Boundaries: 3, 'Form, Structure, and Sense': 3,
    Transitions: 3, 'Rhetorical Synthesis': 3,
  },
  b: {
    'Words in Context': 5, 'Text Structure and Purpose': 3, 'Cross-Text Connections': 0,
    'Central Ideas and Details': 1, 'Command of Evidence (Textual)': 1, 'Command of Evidence (Quantitative)': 2, Inferences: 2,
    Boundaries: 4, 'Form, Structure, and Sense': 3,
    Transitions: 3, 'Rhetorical Synthesis': 3,
  },
};

/** The order question types appear in, the same in both modules of all eight tests. */
export const RW_SKILL_GROUPS = [
  ['Words in Context'],
  ['Text Structure and Purpose'],
  ['Cross-Text Connections'],
  ['Central Ideas and Details'],
  ['Command of Evidence (Textual)', 'Command of Evidence (Quantitative)'],
  ['Inferences'],
  ['Boundaries', 'Form, Structure, and Sense'],
  ['Transitions'],
  ['Rhetorical Synthesis'],
];

/** Flat list of every domain across both sections. */
export const ALL_DOMAINS = [...DOMAINS.rw, ...DOMAINS.math];

const DOMAIN_BY_NAME = new Map(ALL_DOMAINS.map((d) => [d.name, d]));
const DOMAIN_BY_ID = new Map(ALL_DOMAINS.map((d) => [d.id, d]));

export function domainByName(name) {
  return DOMAIN_BY_NAME.get(name) || null;
}

export function domainById(id) {
  return DOMAIN_BY_ID.get(id) || null;
}

export const DIFFICULTIES = [
  { id: 'easy',   name: 'Easy',   rank: 1 },
  { id: 'medium', name: 'Medium', rank: 2 },
  { id: 'hard',   name: 'Hard',   rank: 3 },
];

export const DIFFICULTY_RANK = { easy: 1, medium: 2, hard: 3 };

/**
 * Module 1 difficulty mix. Module 1 is the same mixed-difficulty form for every
 * test taker — it is the routing instrument, so it deliberately spans the range.
 */
export const MODULE1_MIX = { easy: 0.35, medium: 0.45, hard: 0.20 };

/**
 * Module 2 difficulty mixes for the two routes.
 *
 * College Board does not publish the composition of its two second-stage
 * modules. These mixes are a reasonable approximation: the upper module skews
 * hard, the lower module skews easy, and both retain some spread.
 */
export const MODULE2_MIX = {
  upper: { easy: 0.05, medium: 0.35, hard: 0.60 },
  lower: { easy: 0.60, medium: 0.33, hard: 0.07 },
};

/**
 * Routing threshold: share of Module 1 answered correctly that sends a test
 * taker to the harder second module.
 *
 * College Board has never published its actual routing rule. 0.65 sits in the
 * middle of the commonly cited 60–70% range and is labelled throughout the UI
 * as an approximation.
 */
export const ROUTING_THRESHOLD = 0.65;

/** Target share of Math items that are student-produced response (grid-in). */
export const SPR_TARGET_SHARE = 0.25;

export const PRACTICE_MODES = {
  topic:    { id: 'topic',    name: 'Untimed practice',   timed: false },
  module:   { id: 'module',   name: 'Timed module',       timed: true },
  full:     { id: 'full',     name: 'Full practice test', timed: true },
  adaptive: { id: 'adaptive', name: 'Adaptive test',      timed: true },
  skill:    { id: 'skill',    name: 'Skill quiz',         timed: false },
  mixed:    { id: 'mixed',    name: 'Mixed quiz',         timed: false },
  science:  { id: 'science',  name: 'Science set',        timed: false },
  drill:    { id: 'drill',    name: 'Math drill',         timed: false },
  review:   { id: 'review',   name: 'Review',             timed: false },
  // Untimed, but a test: answers wait for the end, and it can be resumed later.
  check:    { id: 'check',    name: 'What do I know?',    timed: false, test: true },
};

/** Modes that estimate a 200–800 score. Short untimed sets cannot support one. */
export const SCORED_MODES = new Set(['module', 'full', 'adaptive']);

/**
 * Every skill as a flat list, in blueprint order. `weight` is the skill's
 * share of its section (domain weight split evenly across the domain's skills),
 * used to rank what to study next.
 */
export const ALL_SKILLS = Object.entries(DOMAINS).flatMap(([section, domains]) =>
  domains.flatMap((d) => d.skills.map((skill) => ({
    section,
    domain: d.name,
    domainId: d.id,
    domainShort: d.short,
    skill,
    slug: slugify(skill),
    weight: d.weight / d.skills.length,
  }))));

export function slugify(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function skillBySlug(slug) {
  return ALL_SKILLS.find((s) => s.slug === slug) || null;
}
