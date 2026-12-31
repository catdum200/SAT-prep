/**
 * Practice: every way to practise, as two ruled lists (short untimed sets,
 * then timed tests), plus recent attempts and what is in the question bank.
 * Also the setup screens for topic practice and the timed modes.
 */

import { el, formatDate, toast } from '../util.js';
import * as bank from '../bank.js';
import * as session from '../session.js';
import * as db from '../db.js';
import * as srs from '../srs.js';
import { DOMAINS, SECTIONS, DIFFICULTIES, ROUTING_THRESHOLD, BREAK_MINUTES, PRACTICE_MODES } from '../framework.js';
import { mixedQuizSkills } from '../mastery.js';
import { loadSkillStats } from './skills.js';
import { launch, generatorSkills } from './launch.js';
import { isTaught, questionTypes } from '../taught.js';
import { renderCheckSetup } from './check.js';
import { taughtNow, knownNow, checkNow, courseLessons, nextLessonFor } from './learn.js';
import { skillsPassed } from '../hour.js';

/* --------------------------------------------------------------- icons */

function icon(path) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', path);
  p.setAttribute('fill-rule', 'evenodd');
  s.appendChild(p);
  return s;
}

const ICONS = {
  check: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 14h2v2h-2zm1-10a4 4 0 0 1 4 4c0 2.4-3 2.8-3 5h-2c0-3.2 3-3.4 3-5a2 2 0 0 0-4 0H8a4 4 0 0 1 4-4z',
  skill: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  mixed: 'M2 6h4.5l9 10H19v-2.5l3.5 3.5-3.5 3.5V18h-4.4l-9-10H2zm0 10h3.6l2.2-2.4 1.3 1.5L6.5 18H2zm13.6-10H19V3.5L22.5 7 19 10.5V8h-2.5l-2.2 2.4-1.3-1.5z',
  science: 'M9 2h6v2h-1v5.2l5.6 9.7A2 2 0 0 1 17.9 22H6.1a2 2 0 0 1-1.7-3.1L10 9.2V4H9z',
  drill: 'M12 4a8 8 0 0 1 7.4 5H22l-3.5 4L15 9h2.2A6 6 0 0 0 6 12H4a8 8 0 0 1 8-8zm0 16a8 8 0 0 1-7.4-5H2l3.5-4L9 15H6.8A6 6 0 0 0 18 12h2a8 8 0 0 1-8 8z',
  topic: 'M3 5h18v2H3zm0 6h12v2H3zm0 6h18v2H3z',
  cards: 'M7 3h12a2 2 0 0 1 2 2v12h-2V5H7zM3 7h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z',
  module: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 10.6V6h-2v7.4l5 3 1-1.7z',
  full: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm5.6 13.4 7-7-1.4-1.4-5.6 5.6-2.8-2.8-1.4 1.4z',
  adaptive: 'M4 20V10h3v10zm6.5 0V4h3v16zM17 20v-7h3v7z',
};

/* ------------------------------------------------------------- practice */

export async function renderModes(ctx) {
  ctx.setTopbarCtx('');

  const [stats, capacity, sessions, skillStats, gen, deck, scienceCount] = await Promise.all([
    bank.bankStats(),
    bank.capacityReport(),
    db.completedSessions(),
    loadSkillStats(),
    generatorSkills(),
    srs.loadDeck().catch(() => []),
    bank.selectByFilter({ contexts: ['science'] }).then((list) => list.length),
  ]);

  // Short sets ask only about skills you have been taught. Until a section has
  // one, its row opens the next lesson there instead of quizzing you cold.
  const taught = await taughtNow(skillStats);
  const taughtIn = (section) => new Set([...taught].filter((s) => skillStats.get(s)?.section === section));
  const drillSkills = [...taughtIn('math')].filter((s) => gen.has(s));
  const known = await knownNow();
  const check = await checkNow();
  const keep = skillsPassed(courseLessons(), check);
  const scienceTaught = taught.size
    ? (await bank.selectByFilter({ contexts: ['science'], skills: [...taught] })).filter((q) => isTaught(q, known)).length
    : 0;
  const learnFirst = ({ icon: path, title, section, then }) => {
    const lesson = nextLessonFor({ section, stats: skillStats, check });
    const where = section ? SECTIONS[section].name : 'either section';
    return modeRow({
      icon: path,
      title,
      desc: `Nothing in ${where} has been taught yet, so this opens your next ${section ? `${where} ` : ''}lesson instead. ${then}`,
      meta: 'Learn first',
      disabled: !lesson,
      onClick: lesson ? () => ctx.navigate(`#/learn/${lesson.id}`) : undefined,
    });
  };

  const page = el('div', { class: 'page' });
  page.append(
    el('h1', { text: 'Practice' }),
    el('p', { class: 'lede', text: 'Short untimed sets show the explanation after every question, apart from “What do I know?”. Timed tests work like the real one: explanations at the end, and a score.' }));

  /* short sets */
  page.appendChild(el('h2', { text: 'Short sets' }));
  const short = el('div', { class: 'modes' });
  short.append(
    modeRow({
      icon: ICONS.check,
      title: PRACTICE_MODES.check.name,
      desc: 'A full-length SAT with one question of every type, taught or not, and no timer. Rate how well you knew each one, then see what you know and what to learn next. Explanations come at the end.',
      meta: `${questionTypes().length} questions`,
      onClick: () => ctx.navigate('#/setup/check'),
    }),
    modeRow({
      icon: ICONS.skill,
      title: 'Skill quiz',
      desc: 'Five questions on one skill, easiest first. Pick the skill from the skills sheet.',
      meta: 'Choose a skill',
      onClick: () => ctx.navigate('#/skills'),
    }),
    ...['rw', 'math'].map((section) => {
      const allowed = taughtIn(section);
      const title = `Mixed quiz, ${SECTIONS[section].name}`;
      if (!allowed.size) {
        return learnFirst({ icon: ICONS.mixed, title, section, then: 'Once you have learned one, this quizzes you on what you have been taught.' });
      }
      return modeRow({
        icon: ICONS.mixed,
        title,
        desc: 'Ten questions across the skills you have been taught in this section, weakest first, shuffled so you have to work out which method each one needs.',
        meta: '10 questions',
        onClick: (e) => launch(ctx, { mode: 'mixed', skills: mixedQuizSkills(skillStats, { section, count: 4, allowed, keep }) }, e),
      });
    }),
    taught.size ? modeRow({
      icon: ICONS.science,
      title: PRACTICE_MODES.science.name,
      desc: 'Ten questions built on experiments, studies and data, from the skills you have been taught. They are the likeliest source of the Science Practices score that reports add in spring 2027.',
      meta: scienceTaught ? `${scienceTaught} ${scienceTaught === 1 ? 'question' : 'questions'} on learned lessons` : 'None on learned lessons yet',
      disabled: !scienceTaught,
      onClick: (e) => launch(ctx, { mode: 'science', skills: [...taught] }, e),
    }) : learnFirst({ icon: ICONS.science, title: PRACTICE_MODES.science.name, then: 'Once you have learned one, this asks science questions on what you have been taught.' }),
    // Never an empty skill list here: to the drill, empty means every skill.
    drillSkills.length || !gen.size ? modeRow({
      icon: ICONS.drill,
      title: PRACTICE_MODES.drill.name,
      desc: 'Ten generated questions on the Math skills you have been taught, with new numbers every time, so you can drill a method as long as you like.',
      meta: drillSkills.length ? `${drillSkills.length} ${drillSkills.length === 1 ? 'skill' : 'skills'}` : 'Not available',
      disabled: !drillSkills.length,
      onClick: (e) => launch(ctx, { mode: 'drill', skills: drillSkills }, e),
    }) : learnFirst({ icon: ICONS.drill, title: PRACTICE_MODES.drill.name, section: 'math', then: 'Once you have learned one, this drills it with new numbers every time.' }),
    modeRow({
      icon: ICONS.topic,
      title: 'Untimed practice by topic',
      desc: 'Choose any mix of section, domain, difficulty, format and science context. This draws on the whole bank, including skills you have not been taught yet.',
      meta: `${stats.total} questions`,
      onClick: () => ctx.navigate('#/setup/topic'),
    }),
    modeRow({
      icon: ICONS.cards,
      title: 'Flashcards',
      desc: 'Formulas, grammar rules, transitions and test-day tactics, spaced so each card comes back just before you forget it.',
      meta: `${deck.length} cards`,
      disabled: !deck.length,
      onClick: () => ctx.navigate('#/review'),
    }));
  page.appendChild(short);

  /* timed */
  page.appendChild(el('h2', { text: 'Timed tests' }));
  page.appendChild(el('p', { class: 'muted small modes__note', text: 'These cover every skill on the test, including any you have not been taught yet. Your daily hour starts bringing in a timed module once most of a section is taught.' }));
  const timed = el('div', { class: 'modes' });
  timed.append(
    modeRow({
      icon: ICONS.module,
      title: 'Timed single module',
      desc: `One module under real timing. Reading and Writing is ${SECTIONS.rw.questionsPerModule} questions in ${SECTIONS.rw.minutesPerModule} minutes; Math is ${SECTIONS.math.questionsPerModule} in ${SECTIONS.math.minutesPerModule}.`,
      meta: capacity.rw.canModule || capacity.math.canModule ? '32 or 35 min' : 'Bank too small',
      disabled: !(capacity.rw.canModule || capacity.math.canModule),
      onClick: () => ctx.navigate('#/setup/module'),
    }),
    modeRow({
      icon: ICONS.full,
      title: 'Full practice test',
      desc: `All four modules with a ${BREAK_MINUTES}-minute break, in test order: Reading and Writing, break, then Math.`,
      meta: capacity.canFullTest ? '2 h 14 min' : 'Bank too small',
      disabled: !capacity.canFullTest,
      onClick: () => ctx.navigate('#/setup/full'),
    }),
    modeRow({
      icon: ICONS.adaptive,
      title: 'Adaptive test',
      desc: 'Full length, with the real routing: how you do on Module 1 picks a harder or easier Module 2.',
      meta: capacity.canFullTest ? '2 h 14 min' : 'Bank too small',
      disabled: !capacity.canFullTest,
      onClick: () => ctx.navigate('#/setup/adaptive'),
    }));
  page.appendChild(timed);

  /* recent results */
  if (sessions.length) {
    page.appendChild(el('h2', { text: 'Recent attempts' }));
    const list = el('div', { class: 'grid grid--3' });
    for (const s of sessions.slice(0, 6)) {
      const total = s.results?.scoreReport?.total;
      const acc = s.results ? Math.round(s.results.accuracy * 100) : 0;
      list.appendChild(el('button', {
        class: 'mode',
        type: 'button',
        onclick: () => ctx.navigate(`#/results/${s.id}`),
      },
        el('div', { class: 'stat__label', text: PRACTICE_MODES[s.mode]?.name || 'Practice' }),
        el('div', { class: 'stat__value', text: total ? String(total) : `${acc}%` }),
        el('div', { class: 'stat__sub', text: `${s.results?.correct ?? 0} of ${s.results?.total ?? 0} right, ${formatDate(s.finishedAt || s.startedAt)}` })));
    }
    page.appendChild(list);
  }

  /* bank composition */
  page.appendChild(el('h2', { text: 'Question bank' }));
  page.appendChild(bankSummary(stats, scienceCount));

  ctx.setView(page);
}

function modeRow({ icon: path, title, desc, meta, onClick, disabled }) {
  return el('button', {
    class: 'mode',
    type: 'button',
    disabled: disabled || undefined,
    onclick: disabled ? undefined : onClick,
  },
    el('span', { class: 'mode__icon' }, icon(path)),
    el('span', { class: 'mode__title', text: title }),
    el('p', { class: 'mode__desc', text: desc }),
    el('span', { class: 'mode__meta', text: meta }));
}

function bankSummary(stats, scienceCount) {
  const wrap = el('div', { class: 'card' });

  const row = (name, count) => el('div', {},
    el('div', { class: 'bar__top' },
      el('span', { class: 'bar__name', text: name }),
      el('span', { class: 'bar__val', text: String(count) })),
    el('div', { class: 'bar__track' },
      el('div', {
        class: 'bar__fill',
        style: `width:${stats.total ? (count / stats.total) * 100 * 3 : 0}%;max-width:100%`,
      })));

  const bars = el('div', { class: 'bars' });
  for (const section of ['rw', 'math']) {
    for (const domain of DOMAINS[section]) {
      bars.appendChild(row(domain.name, stats.byDomain[domain.name] || 0));
    }
  }

  wrap.append(
    el('div', { class: 'grid grid--4', style: 'margin-bottom:18px' },
      tile('Total', String(stats.total)),
      tile('Reading and Writing', String(stats.bySection.rw || 0)),
      tile('Math', String(stats.bySection.math || 0)),
      tile('Grid-in share of Math', `${Math.round(stats.sprShareOfMath * 100)}%`),
      tile('Science contexts', String(scienceCount))),
    bars,
  );

  return wrap;
}

function tile(label, value, sub) {
  return el('div', { class: 'stat' },
    el('div', { class: 'stat__label', text: label }),
    el('div', { class: 'stat__value', text: value }),
    sub ? el('div', { class: 'stat__sub', text: sub }) : null);
}

/* ----------------------------------------------------------------- setup */

export async function renderSetup(ctx, mode) {
  ctx.setTopbarCtx('New session');
  const stats = await bank.bankStats();

  const page = el('div', { class: 'page' });
  page.appendChild(el('button', {
    class: 'btn btn--ghost btn--sm',
    type: 'button',
    style: 'margin-bottom:14px;margin-left:-11px',
    onclick: () => ctx.navigate('#/modes'),
  }, '← Practice'));

  if (mode === 'topic') renderTopicSetup(ctx, page, stats, (await bank.selectByFilter({ contexts: ['science'] })).length);
  else if (mode === 'check') await renderCheckSetup(ctx, page);
  else if (mode === 'module') renderModuleSetup(ctx, page, stats);
  else renderFullSetup(ctx, page, mode);

  ctx.setView(page);
}

function renderTopicSetup(ctx, page, stats, scienceCount) {
  const selected = {
    sections: [],
    domains: [],
    difficulties: [],
    formats: [],
    contexts: [],
  };
  let limit = 15;
  let immediate = true;

  page.append(
    el('h1', { text: 'Untimed practice by topic' }),
    el('p', { class: 'lede', text: 'Pick what you want to drill. Leaving a filter empty includes everything in it. You get the full explanation after every question, right or wrong.' }),
  );

  const countLabel = el('div', { class: 'stat__sub', style: 'margin-top:10px' });

  const updateCount = async () => {
    const pool = await bank.selectByFilter(selected);
    countLabel.textContent = `${pool.length} question${pool.length === 1 ? '' : 's'} match these filters.`;
    startBtn.disabled = pool.length === 0;
    if (pool.length && limit > pool.length) {
      limit = pool.length;
      limitSelect.value = String(limit);
    }
  };

  const togglePill = (group, value, button) => {
    const list = selected[group];
    const i = list.indexOf(value);
    if (i === -1) list.push(value);
    else list.splice(i, 1);
    button.setAttribute('aria-pressed', String(list.includes(value)));
    updateCount();
  };

  const pillGroup = (label, group, options) => {
    const pills = el('div', { class: 'pills' });
    for (const option of options) {
      const button = el('button', {
        class: 'pill',
        type: 'button',
        'aria-pressed': 'false',
        onclick: () => togglePill(group, option.value, button),
      }, option.label,
        option.count !== undefined ? el('span', { class: 'pill__count', text: String(option.count) }) : null);
      pills.appendChild(button);
    }
    return el('div', {}, el('div', { class: 'filter__label', text: label }), pills);
  };

  const filters = el('div', { class: 'filters' },
    pillGroup('Section', 'sections', [
      { label: 'Reading & Writing', value: 'rw', count: stats.bySection.rw || 0 },
      { label: 'Math', value: 'math', count: stats.bySection.math || 0 },
    ]),
    pillGroup('Domain', 'domains', [...DOMAINS.rw, ...DOMAINS.math].map((d) => ({
      label: d.short, value: d.name, count: stats.byDomain[d.name] || 0,
    }))),
    pillGroup('Difficulty', 'difficulties', DIFFICULTIES.map((d) => ({
      label: d.name, value: d.id, count: stats.byDifficulty[d.id] || 0,
    }))),
    pillGroup('Format', 'formats', [
      { label: 'Multiple choice', value: 'mc', count: stats.byFormat.mc || 0 },
      { label: 'Grid-in', value: 'spr', count: stats.byFormat.spr || 0 },
    ]),
    pillGroup('Context', 'contexts', [
      { label: 'Science passages and data', value: 'science', count: scienceCount },
    ]),
  );

  const limitSelect = el('select', {
    class: 'btn',
    style: 'padding:8px 12px',
    onchange: (e) => { limit = Number(e.target.value); },
  }, [5, 10, 15, 20, 30, 50].map((n) => el('option', { value: String(n), selected: n === 15 || undefined }, String(n))));

  const feedbackToggle = el('label', { style: 'display:flex;align-items:center;gap:9px;font-size:14.5px;cursor:pointer' },
    el('input', {
      type: 'checkbox',
      checked: true,
      onchange: (e) => { immediate = e.target.checked; },
    }),
    'Show the explanation right after each answer');

  const startBtn = el('button', {
    class: 'btn btn--primary',
    type: 'button',
    onclick: async () => {
      startBtn.disabled = true;
      try {
        const s = await session.createSession({
          mode: 'topic', filters: selected, limit, immediateFeedback: immediate,
        });
        ctx.navigate(`#/practice/${s.id}`);
      } catch (error) {
        toast(error.message);
        startBtn.disabled = false;
      }
    },
  }, 'Start practice');

  page.append(
    el('div', { class: 'card' }, filters, countLabel),
    el('div', { class: 'card', style: 'margin-top:16px;display:flex;gap:20px;align-items:center;flex-wrap:wrap' },
      el('label', { style: 'display:flex;align-items:center;gap:9px;font-size:14.5px' }, 'Questions', limitSelect),
      feedbackToggle),
    el('div', { style: 'margin-top:20px' }, startBtn),
  );

  updateCount();
}

function renderModuleSetup(ctx, page, stats) {
  let section = 'rw';

  page.append(
    el('h1', { text: 'Timed single module' }),
    el('p', { class: 'lede', text: 'One module, real timing, real question mix. Explanations come at the end, as they would on the real test.' }),
  );

  const sectionPills = el('div', { class: 'pills' });
  const buttons = {};

  for (const id of ['rw', 'math']) {
    const spec = SECTIONS[id];
    const enough = (stats.bySection[id] || 0) >= spec.questionsPerModule;
    const button = el('button', {
      class: 'pill',
      type: 'button',
      'aria-pressed': String(id === section),
      disabled: !enough || undefined,
      onclick: () => {
        section = id;
        for (const [key, b] of Object.entries(buttons)) b.setAttribute('aria-pressed', String(key === id));
        detail.textContent = moduleDetail(id);
      },
    }, spec.name, el('span', { class: 'pill__count', text: String(stats.bySection[id] || 0) }));
    buttons[id] = button;
    sectionPills.appendChild(button);
  }

  const detail = el('div', { class: 'stat__sub', style: 'margin-top:12px',
    text: moduleDetail('rw') });

  page.append(
    el('div', { class: 'card' },
      el('div', { class: 'filter__label', text: 'Section' }),
      sectionPills,
      detail),
    el('div', { style: 'margin-top:20px' },
      el('button', {
        class: 'btn btn--primary',
        type: 'button',
        onclick: async (event) => {
          event.target.disabled = true;
          try {
            const s = await session.createSession({ mode: 'module', section, immediateFeedback: false });
            ctx.navigate(`#/practice/${s.id}`);
          } catch (error) {
            toast(error.message);
            event.target.disabled = false;
          }
        },
      }, 'Start module')),
  );
}

function moduleDetail(id) {
  return `${SECTIONS[id].questionsPerModule} questions in ${SECTIONS[id].minutesPerModule} minutes.`;
}

function renderFullSetup(ctx, page, mode) {
  const adaptive = mode === 'adaptive';
  let withBreak = true;

  page.append(
    el('h1', { text: adaptive ? 'Adaptive practice test' : 'Full practice test' }),
    el('p', { class: 'lede', text: adaptive
      ? 'Full length, with the real routing mechanism in place. Module 1 of each section is the same mixed-difficulty form for everyone; how you do across that whole module selects a harder or easier Module 2.'
      : 'All four modules at real timing and real question mix, without adaptive routing. Every module is drawn from the same mixed-difficulty pool, so nothing bounds your score.' }),
  );

  const structure = el('table', { class: 'ptable' },
    el('thead', {}, el('tr', {},
      el('th', { text: 'Stage' }), el('th', { text: 'Questions' }), el('th', { text: 'Time' }))),
    el('tbody', {},
      el('tr', {}, el('td', { text: 'Reading and Writing, Module 1' }), el('td', { text: '27' }), el('td', { text: '32 min' })),
      el('tr', {}, el('td', { text: 'Reading and Writing, Module 2' }), el('td', { text: '27' }), el('td', { text: '32 min' })),
      el('tr', {}, el('td', { text: 'Break' }), el('td', { text: '—' }), el('td', { text: '10 min' })),
      el('tr', {}, el('td', { text: 'Math, Module 1' }), el('td', { text: '22' }), el('td', { text: '35 min' })),
      el('tr', {}, el('td', { text: 'Math, Module 2' }), el('td', { text: '22' }), el('td', { text: '35 min' })),
      el('tr', {}, el('th', { text: 'Total' }), el('th', { text: '98' }), el('th', { text: '2 h 14 min' }))));

  const breakToggle = el('label', { style: 'display:flex;align-items:center;gap:9px;font-size:14.5px;cursor:pointer' },
    el('input', { type: 'checkbox', checked: true, onchange: (e) => { withBreak = e.target.checked; } }),
    `Include the ${BREAK_MINUTES}-minute break between sections`);

  page.append(
    el('div', { class: 'card' }, structure, breakToggle),
    adaptive ? el('div', { class: 'callout callout--warn', style: 'margin-top:18px' },
      `College Board does not publish its routing threshold. This app routes to the harder Module 2 at ${Math.round(ROUTING_THRESHOLD * 100)}% correct on Module 1, a reasonable proxy in the commonly cited 60–70% range, not an official value. Scoring reflects the real design in which the easier route bounds the highest attainable section score.`) : null,
    el('div', { style: 'margin-top:20px' },
      el('button', {
        class: 'btn btn--primary',
        type: 'button',
        onclick: async (event) => {
          event.target.disabled = true;
          try {
            const s = await session.createSession({ mode, withBreak, immediateFeedback: false });
            ctx.navigate(`#/practice/${s.id}`);
          } catch (error) {
            toast(error.message);
            event.target.disabled = false;
          }
        },
      }, adaptive ? 'Start adaptive test' : 'Start full test')),
  );
}

