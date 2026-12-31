/**
 * Strategy guide.
 *
 * Pacing, process of elimination, guess-versus-skip, calculator strategy, and
 * the traps that recur by question type. Content is written against the
 * official test structure in docs/FRAMEWORK.md.
 */

import { el } from '../util.js';
import { renderMath } from '../mathtext.js';
import { SECTIONS, ROUTING_THRESHOLD } from '../framework.js';

const RW_SECONDS = Math.round((SECTIONS.rw.minutesPerModule * 60) / SECTIONS.rw.questionsPerModule);
const MATH_SECONDS = Math.round((SECTIONS.math.minutesPerModule * 60) / SECTIONS.math.questionsPerModule);

function m(latex) {
  const span = el('span', {});
  span.appendChild(renderMath(latex));
  return span;
}

const SECTIONS_LIST = [
  { id: 'whats-new', title: 'New for 2026–27' },
  { id: 'pacing', title: 'Pacing' },
  { id: 'elimination', title: 'Process of elimination' },
  { id: 'guessing', title: 'Guessing vs. skipping' },
  { id: 'adaptive', title: 'How adaptivity affects strategy' },
  { id: 'calculator', title: 'Calculator strategy' },
  { id: 'rw-traps', title: 'R&W traps by question type' },
  { id: 'math-traps', title: 'Math traps by question type' },
  { id: 'gridin', title: 'Grid-in mechanics' },
];

export async function renderGuide(ctx) {
  ctx.setTopbarCtx('');
  ctx.setBottombar(null);

  const nav = el('nav', { class: 'guide-nav', 'aria-label': 'Guide sections' },
    ...SECTIONS_LIST.map((s, i) => el('a', {
      href: `#${s.id}`,
      class: i === 0 ? 'is-active' : '',
      onclick: (event) => {
        event.preventDefault();
        document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    }, s.title)));

  const prose = el('article', { class: 'prose' });
  prose.append(
    ...whatsNew(),
    ...pacing(),
    ...elimination(),
    ...guessing(),
    ...adaptive(),
    ...calculator(),
    ...rwTraps(),
    ...mathTraps(),
    ...gridIn(),
  );

  const page = el('div', { class: 'page page--wide' },
    el('h1', { text: 'Strategy guide' }),
    el('p', { class: 'lede', text: 'What actually moves a digital SAT score: where the clock goes, how to eliminate, when a blank is worse than a guess, and the traps each question type is built around.' }),
    el('div', { class: 'guide-layout' }, nav, prose));

  ctx.setView(page);

  // Highlight the section currently in view.
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const a of nav.querySelectorAll('a')) {
        a.classList.toggle('is-active', a.getAttribute('href') === `#${entry.target.id}`);
      }
    }
  }, { rootMargin: '-15% 0px -70% 0px' });

  for (const s of SECTIONS_LIST) {
    const node = document.getElementById(s.id);
    if (node) observer.observe(node);
  }
  ctx.onLeave(() => observer.disconnect());
}

/* --------------------------------------------------------------- content */

function whatsNew() {
  return [
    el('h2', { id: 'whats-new', text: 'New for 2026–27' }),
    el('p', { class: 'muted small', text: 'Checked against College Board’s own pages and its Assessment Framework (version 4, September 2026) on 30 November 2026.' }),
    el('p', {}, 'The format has not changed: two Reading and Writing modules of 27 questions in 32 minutes, a 10-minute break, then two Math modules of 22 questions in 35 minutes. 98 questions in 2 hours 14 minutes.'),
    el('div', { class: 'callout callout--new' },
      el('strong', { text: 'Spring 2027: a Science Practices and Foundations score. ' }),
      'Score reports will add a separate score for science-related skills shown on the test you already take. It does not change your total or section scores and is not sent to colleges. College Board has not said exactly which questions count; the likeliest are the ones set in science, such as passages about experiments and studies and Math in scientific situations. This app tags those questions; the Science set drills them and Progress shows your accuracy on them.'),
    el('h3', { text: 'In Bluebook from fall 2026' }),
    el('ul', {},
      el('li', {}, 'The built-in Desmos calculator can be resized, so you can make the graph bigger for intersections and tables.'),
      el('li', {}, 'The reference sheet has a compressed layout, and you can zoom and pan.'),
      el('li', {}, 'Bluebook needs Windows 11 (version 24H2 or later) on Windows laptops, and Chromebooks must run in verified mode. Check your device well before test day.'),
      el('li', {}, 'Students approved for the embedded text-to-speech accommodation can take the weekend SAT at any test center. They bring wired headphones (not Bluetooth).')),
    el('h3', { text: 'Pretest questions' }),
    el('p', {}, 'Each section includes four unscored questions College Board is trying out: four of the 54 in Reading and Writing and four of the 44 in Math. They look exactly like the others and you cannot tell which they are, so treat every question as if it counts.'),
  ];
}

function pacing() {
  return [
    el('h2', { id: 'pacing', text: 'Pacing' }),

    el('table', { class: 'ptable' },
      el('thead', {}, el('tr', {},
        el('th', { text: 'Module' }), el('th', { text: 'Questions' }),
        el('th', { text: 'Time' }), el('th', { text: 'Average per question' }))),
      el('tbody', {},
        el('tr', {},
          el('td', { text: 'Reading and Writing (each of 2)' }),
          el('td', { text: String(SECTIONS.rw.questionsPerModule) }),
          el('td', { text: `${SECTIONS.rw.minutesPerModule} min` }),
          el('td', { text: `${RW_SECONDS} sec` })),
        el('tr', {},
          el('td', { text: 'Math (each of 2)' }),
          el('td', { text: String(SECTIONS.math.questionsPerModule) }),
          el('td', { text: `${SECTIONS.math.minutesPerModule} min` }),
          el('td', { text: `${MATH_SECONDS} sec` })))),

    el('p', {}, 'Those averages are budgets, not targets. Nobody spends exactly ',
      String(RW_SECONDS), ' seconds on every Reading and Writing question — you spend 30 seconds on a transitions item so you can spend two minutes on a cross-text comparison.'),

    el('div', { class: 'callout' },
      el('strong', { text: 'Checkpoint pacing beats per-question pacing. ' }),
      `Reading and Writing: you want to be at question 14 with about 16 minutes left. Math: question 11 with about 17 minutes left. Check twice per module — at the halfway point and around three-quarters through. Checking the clock after every question costs you more time than it saves.`),

    el('h3', { text: 'Reading and Writing runs easiest to hardest inside each group' }),
    el('p', {}, 'College Board says questions that test similar skills are grouped together and each group runs from easiest to hardest. It does not publish the order of the groups; students and tutors usually report Craft and Structure first, then Information and Ideas, Standard English Conventions, and Expression of Ideas last. Two consequences:'),
    el('ul', {},
      el('li', {}, 'A sudden jump in difficulty usually means you have crossed into a new group, not that you are falling apart.'),
      el('li', {}, 'The last question or two of each group is where the hard items live. If you are behind schedule, those are the ones to move past, not the early items of the next group.')),

    el('h3', { text: 'Math runs easiest to hardest across the module' }),
    el('p', {}, 'In College Board’s words, across each Math module questions are arranged from easiest to hardest. The topics are mixed, so it just gets harder as you go. The early questions are worth the same as the late ones and take a third of the time. Never leave an early question unfinished because you rushed to reach the end of the module.'),

    el('div', { class: 'callout callout--warn' },
      el('strong', { text: 'The two-pass method. ' }),
      'On your first pass, answer anything you can finish inside your budget. Anything that needs longer, put an answer down anyway, mark it for review, and move on. Second pass, work only the marked items. This guarantees you see every question — the single most common avoidable loss is running out of time with easy questions still unread at the end of the module.'),
  ];
}

function elimination() {
  return [
    el('h2', { id: 'elimination', text: 'Process of elimination' }),

    el('p', {}, 'On a four-choice test where three choices are wrong for identifiable reasons, finding the wrong ones is often faster and more reliable than finding the right one. The strikethrough tool exists for this — use it. In this app, click the letter button beside a choice, or press Shift plus the choice letter.'),

    el('h3', { text: 'Reading and Writing: eliminate on evidence, not on plausibility' }),
    el('ul', {},
      el('li', {}, el('strong', { text: 'Out of scope. ' }), 'The choice makes a claim the text never addresses. This is the most common wrong answer, and it is often the most reasonable-sounding statement in the set. True in the world is not the same as supported by the text.'),
      el('li', {}, el('strong', { text: 'Too strong. ' }), 'Watch for ', el('em', { text: 'proves, always, never, only, entirely, definitively' }), '. Passages that report a finding almost never support absolute language.'),
      el('li', {}, el('strong', { text: 'Half right. ' }), 'The first clause matches the text and the second contradicts it. Read every word of every choice — a choice that starts perfectly is the most dangerous kind.'),
      el('li', {}, el('strong', { text: 'Right answer, wrong question. ' }), 'A true statement about the passage that does not answer what was asked. Re-read the stem before you commit.')),

    el('h3', { text: 'Math: eliminate on structure before you compute' }),
    el('ul', {},
      el('li', {}, 'Check the sign and the rough size first. If the answer must be negative, half the choices may go immediately.'),
      el('li', {}, 'Check units and order of magnitude. An answer in the thousands when the setup implies tens is wrong without any arithmetic.'),
      el('li', {}, 'For "which expression is equivalent", substitute a convenient value — ', m('x = 2'), ' usually — into the original and into each choice. Anything that disagrees is out. Avoid 0 and 1; they make too many wrong choices agree by accident.'),
      el('li', {}, 'For "which equation models the situation", test one concrete case from the stem rather than deriving the model from scratch.')),

    el('div', { class: 'callout' },
      el('strong', { text: 'Two left and no way to decide? ' }),
      'Go back to the exact wording of the stem. In nearly every case the difference between the two survivors maps onto a specific word you skimmed — ', el('em', { text: 'primarily, in order to, most directly, best supports' }), '.'),
  ];
}

function guessing() {
  return [
    el('h2', { id: 'guessing', text: 'Guessing vs. skipping' }),

    el('div', { class: 'callout' },
      el('strong', { text: 'There is no penalty for a wrong answer. ' }),
      'A blank and a wrong answer score identically — zero. So a blank is never better than a guess, and leaving one is a pure loss of expected points.'),

    el('p', {}, 'The real decision is not whether to guess but ', el('em', { text: 'when' }), ' to stop working and guess.'),

    el('table', { class: 'ptable' },
      el('thead', {}, el('tr', {},
        el('th', { text: 'Situation' }), el('th', { text: 'Do this' }))),
      el('tbody', {},
        el('tr', {},
          el('td', { text: 'You know how to solve it but it is slow' }),
          el('td', { text: 'Mark for review, move on, come back. Do not sink three minutes into one question on the first pass.' })),
        el('tr', {},
          el('td', { text: 'You have eliminated two choices' }),
          el('td', { text: 'Guess between the survivors now. A coin flip on two is worth 0.5 points; another 90 seconds of staring is usually worth less.' })),
        el('tr', {},
          el('td', { text: 'You do not understand the question at all' }),
          el('td', { text: 'Guess immediately, mark it, and spend the time on a question you can actually finish.' })),
        el('tr', {},
          el('td', { text: 'Under two minutes left, questions still blank' }),
          el('td', { text: 'Stop solving. Fill every blank. Getting answers recorded beats finishing one more question perfectly.' })),
        el('tr', {},
          el('td', { text: 'A grid-in you cannot solve' }),
          el('td', { text: 'A blind grid-in guess is worth almost nothing — there is no choice set to land on. Spend that time on a multiple-choice question instead, but still put something plausible in the box before time ends.' })))),

    el('div', { class: 'callout callout--warn' },
      el('strong', { text: 'Guess consistently. ' }),
      'When you truly have no information, pick one letter and use it every time. It saves a genuine two or three seconds per guess and removes a decision you gain nothing from making.'),
  ];
}

function adaptive() {
  return [
    el('h2', { id: 'adaptive', text: 'How adaptivity affects strategy' }),

    el('p', {}, 'The digital SAT is ', el('strong', { text: 'multistage adaptive' }), ': it adapts between modules, not between questions. Module 1 of each section has a broad mix of easy, medium and hard questions. Your performance across that whole module — not any single answer — routes you to a harder or an easier Module 2.'),

    el('div', { class: 'callout' },
      el('strong', { text: 'What this means in practice: ' }),
      'Module 1 carries outsized weight. It decides which Module 2 you get, and the easier Module 2 is widely reported to cap the score you can reach. Treat Module 1 as the most important 32 (or 35) minutes of the test.'),

    el('h3', { text: 'Things students wrongly believe about the adaptivity' }),
    el('ul', {},
      el('li', {}, el('strong', { text: '"Getting one wrong makes the next question easier." ' }), 'No. Nothing changes inside a module. Question 12 is the same whether you got question 11 right or wrong.'),
      el('li', {}, el('strong', { text: '"I should deliberately miss questions to get an easier Module 2." ' }), 'This lowers your score. You lose the points you threw away, and the easier Module 2 is built from easier questions, which count for less.'),
      el('li', {}, el('strong', { text: '"The hard Module 2 means I am doing badly." ' }), 'The opposite. A noticeably harder second module is the signal that Module 1 went well.'),
      el('li', {}, el('strong', { text: '"The two sections interact." ' }), 'They do not. Reading and Writing routing has no effect on Math routing; each section routes on its own Module 1.')),

    el('p', {}, `This app routes at ${Math.round(ROUTING_THRESHOLD * 100)}% correct on Module 1. College Board has never published how it routes students — that figure is this app’s own stand-in, not an official value.`),
  ];
}

function calculator() {
  return [
    el('h2', { id: 'calculator', text: 'Calculator strategy' }),

    el('p', {}, 'A calculator is permitted for the ', el('strong', { text: 'entire' }), ' Math section — there is no no-calculator module. Bluebook embeds Desmos, with a graphing and a scientific version you can switch between at any point, and you may also bring your own approved calculator.'),

    el('div', { class: 'callout' },
      el('strong', { text: 'This app has Desmos built in, like the real test. ' }),
      'Open it with the Calculator button during any math question, or press Alt+C. It is Desmos’s own College Board version, the same calculator you get on test day, with the same Graphing and Scientific choice, so practise with it until it feels routine. It loads from desmos.com, so it needs an internet connection. Offline, or if you would rather not use Desmos, switch the panel to Built-in: a scientific keypad and a graphing panel with pan, zoom and trace that works with no connection.'),

    el('p', {}, 'Every kind of Math question is taught step by step in ',
      el('a', { href: '#/learn', text: 'Lessons' }),
      ', with Desmos first wherever it can do the problem. The by-hand method is folded away underneath. If you want to learn without Desmos, switch off “Show Desmos methods” in any Math lesson and only the by-hand method is shown, in the lessons and after every answer.'),

    el('h3', { text: 'When the calculator earns its time' }),
    el('ul', {},
      el('li', {}, el('strong', { text: 'Equations with one answer. ' }), 'Type x1 for the letter and ~ for the equals sign: 3x1+7~22 shows ', m('x_1 = 5'), '. For ', m('x^2'), ' or an absolute value, graph it, because there can be two answers.'),
      el('li', {}, el('strong', { text: 'Systems of equations. ' }), 'Graph both and read the intersection. Much faster than substitution, and it cannot go wrong by an algebra slip.'),
      el('li', {}, el('strong', { text: 'Zeros of a quadratic or polynomial. ' }), 'Graph it and read the x-intercepts instead of factoring.'),
      el('li', {}, el('strong', { text: 'Equivalent expressions. ' }), 'Graph the expression and each choice. The right one lands exactly on top.'),
      el('li', {}, el('strong', { text: 'Ugly arithmetic. ' }), 'Percent chains, rate conversions, and anything with decimals that do not terminate.'),
      el('li', {}, el('strong', { text: 'Verification. ' }), 'You solved it by hand and want ten seconds of confirmation before moving on.')),

    el('h3', { text: 'When it costs you time' }),
    el('ul', {},
      el('li', {}, 'Questions about what a study or a margin of error shows. There is nothing to type.'),
      el('li', {}, 'Typing before you know what the question asks for. Read it to the end first.')),

    el('div', { class: 'callout callout--warn' },
      el('strong', { text: 'Degrees vs. radians. ' }),
      'The single most common calculator error on this test. SAT trigonometry mixes both. Check the angle mode before any trig computation (in Desmos it is in the wrench menu; in the built-in calculator it is the DEG/RAD toggle) — ', m('\\sin(30)'), ' is 0.5 in degree mode and about ', m('-0.988'), ' in radian mode, and both look like plausible answers.'),
  ];
}

function rwTraps() {
  return [
    el('h2', { id: 'rw-traps', text: 'R&W traps by question type' }),

    el('h3', { text: 'Words in Context' }),
    el('p', {}, 'Predict before you look. Read the sentence, decide what the blank must mean, ', el('em', { text: 'then' }), ' read the choices. The trap is the choice whose dictionary definition matches a word in the passage but whose connotation is wrong in this sentence — the test is measuring precision, not vocabulary size.'),

    el('h3', { text: 'Text Structure and Purpose' }),
    el('p', {}, 'The question asks what a sentence ', el('em', { text: 'does' }), ', not what it says. Choices that accurately summarise the content but misdescribe its function are the standard trap. Ask: is this sentence introducing, complicating, illustrating, qualifying, or concluding?'),

    el('h3', { text: 'Cross-Text Connections' }),
    el('p', {}, 'Nail down each author’s position in a few words before reading the choices. The trap is a choice that describes a real disagreement between the texts but not the specific one the question asks about, or that has the two authors’ positions the right shape but the wrong way round.'),

    el('h3', { text: 'Command of Evidence (Textual)' }),
    el('p', {}, 'The credited choice must support ', el('em', { text: 'the specific claim named in the stem' }), '. Related, interesting, and true are not enough. Restate the hypothesis in your own words first; then each choice becomes a yes-or-no test rather than a comparison.'),

    el('h3', { text: 'Command of Evidence (Quantitative)' }),
    el('p', {}, 'Two independent failure modes, and you must check both: does the choice describe the data accurately, and does that accurate description actually support the claim? The most attractive wrong answer reads the table perfectly and supports nothing. Read the axis labels, units, and any "per" wording before touching the choices.'),

    el('h3', { text: 'Inferences' }),
    el('p', {}, 'The blank must be forced by the text, not merely consistent with it. If completing the sentence requires you to bring in one outside fact, however obvious, it is wrong. Pay attention to the connective just before the blank — ', el('em', { text: 'however, therefore, because' }), ' constrains the logical shape of the answer.'),

    el('h3', { text: 'Boundaries (punctuation)' }),
    el('p', {}, 'Decide whether each side of the punctuation is an independent clause before you look at the choices. Two independent clauses need a period, a semicolon, or a comma plus a coordinating conjunction — never a bare comma. Supplementary elements need matching punctuation on both sides: you cannot open with a comma and close with a dash.'),

    el('h3', { text: 'Form, Structure, and Sense' }),
    el('p', {}, 'Strip the sentence to its skeleton. Subject-verb agreement questions almost always bury a prepositional phrase between the two — ', el('em', { text: 'the collection of samples' }), ' takes a singular verb. For verb tense, find the time marker elsewhere in the sentence; the tested verb has to match it.'),

    el('h3', { text: 'Transitions' }),
    el('p', {}, 'Cover the choices, read the two sentences around the blank, and name the relationship yourself: same direction, opposite direction, cause, example, sequence. Then take the choice that matches. Reading the four transitions first makes every one of them sound briefly plausible.'),

    el('h3', { text: 'Rhetorical Synthesis' }),
    el('p', {}, 'Read the stated goal first — it is the entire question. All four choices are normally accurate about the notes; only one accomplishes the goal. If the goal is "emphasise a similarity", a choice that accurately describes a difference is wrong no matter how well written it is.'),
  ];
}

function mathTraps() {
  return [
    el('h2', { id: 'math-traps', text: 'Math traps by question type' }),

    el('h3', { text: 'Answering the wrong quantity' }),
    el('p', {}, 'The most common wrong answer on the Math section is a correct value for something the question did not ask about. It solves for ', m('x'), ' when the question wants ', m('2x + 1'), ', or gives one root when it asks for the sum. Underline what is being asked before you start, and check it again before you answer — the distractor for that exact mistake is always present.'),

    el('h3', { text: 'Linear equations and functions' }),
    el('p', {}, 'For a word problem, name the variable in units before writing anything: "', m('c'), ' = cost in dollars". Interpretation questions ask what the slope or intercept ', el('em', { text: 'means' }), ', with units — the trap swaps the two, or gives the right number attached to the wrong quantity.'),

    el('h3', { text: 'Systems of equations' }),
    el('p', {}, 'A system with no solution means parallel lines: same slope, different intercept. Infinitely many solutions means the same line — one equation is a multiple of the other. These come up constantly at the hard tier and are checkable in a few seconds by comparing coefficient ratios.'),

    el('h3', { text: 'Quadratics and nonlinear functions' }),
    el('ul', {},
      el('li', {}, 'Vertex form ', m('y = a(x - h)^2 + k'), ' gives the vertex ', m('(h, k)'), ' — and the sign of ', m('h'), ' flips. ', m('(x - 3)^2'), ' has vertex at ', m('x = 3'), ', not ', m('-3'), '.'),
      el('li', {}, 'The discriminant ', m('b^2 - 4ac'), ' decides how many real solutions exist: positive means two, zero means one, negative means none.'),
      el('li', {}, 'Radical equations can produce extraneous solutions. Squaring both sides is not reversible — substitute back into the original.'),
      el('li', {}, 'In exponential models ', m('y = a \\cdot b^x'), ', ', m('a'), ' is the starting amount and ', m('b'), ' is the growth factor. A 7% ', el('em', { text: 'increase' }), ' means ', m('b = 1.07'), ', not ', m('0.07'), '.')),

    el('h3', { text: 'Percentages' }),
    el('p', {}, 'Percent change is always relative to the ', el('em', { text: 'original' }), ' value. Successive changes do not add: a 20% rise followed by a 20% fall lands at ', m('0.96'), ' of where you started, not back at the start. And a 20% decrease means multiplying by ', m('0.8'), ' — the single most frequent arithmetic slip in this domain.'),

    el('h3', { text: 'Statistics and data' }),
    el('ul', {},
      el('li', {}, 'Mean shifts with outliers; median does not. Questions about "which measure changes" hinge on exactly this.'),
      el('li', {}, 'A larger sample narrows the margin of error. It does not change the point estimate.'),
      el('li', {}, 'Only a randomised ', el('em', { text: 'experiment' }), ' supports a causal conclusion. An observational study supports association only. Choices that leap to cause from an observational design are the standard trap.'),
      el('li', {}, 'Conclusions generalise only to the population that was actually sampled.')),

    el('h3', { text: 'Geometry and trigonometry' }),
    el('ul', {},
      el('li', {}, 'Radius versus diameter. Read which one you were given, every time.'),
      el('li', {}, 'Scaling: multiplying every length by ', m('k'), ' multiplies area by ', m('k^2'), ' and volume by ', m('k^3'), '.'),
      el('li', {}, 'The complementary-angle identity ', m('\\sin(x) = \\cos(90^\\circ - x)'), ' is tested regularly and is nearly free once you recognise it.'),
      el('li', {}, 'The circle equation ', m('(x-h)^2 + (y-k)^2 = r^2'), ' stores ', m('r^2'), ', not ', m('r'), '. Given ', m('= 25'), ', the radius is 5.'),
      el('li', {}, 'Figures are not necessarily drawn to scale unless the question says so. Never measure off the picture.')),

    el('div', { class: 'callout' },
      el('strong', { text: 'Plugging in answer choices. ' }),
      'When the choices are plain numbers and the algebra looks unpleasant, work backwards. Start with B or C — the choices are usually in order, so a single test often tells you which direction to go and settles the question in two tries.'),
  ];
}

function gridIn() {
  return [
    el('h2', { id: 'gridin', text: 'Grid-in mechanics' }),

    el('p', {}, 'About a quarter of Math questions are student-produced response items: you type the answer instead of choosing one. There are no choices to eliminate and no partial credit, so the mechanical rules matter.'),

    el('ul', {},
      el('li', {}, 'Answers fit in ', el('strong', { text: '5 characters' }), ', or 6 if the answer is negative.'),
      el('li', {}, 'Fractions and decimals are both accepted. ', m('7/2'), ' and ', m('3.5'), ' are the same answer — enter whichever is shorter.'),
      el('li', {}, el('strong', { text: 'No mixed numbers. ' }), m('1\\tfrac{1}{2}'), ' would be read as ', m('11/2'), '. Enter ', m('3/2'), ' or ', m('1.5'), '.'),
      el('li', {}, 'No commas, no percent signs, no units, no dollar signs.'),
      el('li', {}, 'For a repeating decimal, fill the whole field. For ', m('2/3'), ', enter ', m('.6666'), ' or ', m('.6667'), ' — ', m('.66'), ' is marked wrong. Entering the fraction avoids the issue entirely.'),
      el('li', {}, 'If more than one value satisfies the question, enter just one of them.'),
      el('li', {}, 'Answers are non-negative unless the question makes clear that negatives are in play.')),

    el('div', { class: 'callout callout--warn' },
      el('strong', { text: 'Guessing on a grid-in is close to worthless. ' }),
      'With no choices, a blind guess has essentially no chance. If a grid-in is beyond you, that time is better spent on a multiple-choice question where elimination gives you real odds — then put something in the box before the module ends, since a blank and a wrong answer score the same.'),

    el('p', {}, 'This app applies the same rules: the entry box warns you about mixed numbers, commas, percent signs, and over-length entries, and grades any equivalent form as correct, exactly as the real test does.'),
  ];
}
