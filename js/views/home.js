/**
 * Home screen and the per-mode setup screens.
 */

import { el, formatDate, pluralize, confirmDialog, toast } from '../util.js';
import * as bank from '../bank.js';
import * as session from '../session.js';
import * as db from '../db.js';
import { DOMAINS, SECTIONS, DIFFICULTIES, ROUTING_THRESHOLD, BREAK_MINUTES } from '../framework.js';

/* --------------------------------------------------------------- icons */

function icon(path) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', path);
  s.appendChild(p);
  return s;
}

const ICONS = {
  topic: 'M3 5h18v2H3zm0 6h12v2H3zm0 6h18v2H3z',
  module: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 10.6V6h-2v7.4l5 3 1-1.7z',
  full: 'M19 3h-4.2A3 3 0 0 0 9.2 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm-1 15-4-4 1.4-1.4L11 15.2l5.6-5.6L18 11z',
  adaptive: 'M4 20V10h3v10zm6.5 0V4h3v16zM17 20v-7h3v7z',
  progress: 'M3 3h2v16h16v2H3zm5 12 4-5 3 3.5L19 7l1.6 1.2-5.6 8-3-3.5-3.4 4.3z',
  guide: 'M6 2h9l5 5v15H6zm8 1.5V8h4.5z',
};

/* ------------------------------------------------------------------ home */

export async function renderHome(ctx) {
  ctx.setTopbarCtx('');

  const [stats, capacity, active, sessions] = await Promise.all([
    bank.bankStats(),
    bank.capacityReport(),
    session.findActiveSession(),
    db.completedSessions(),
  ]);

  const page = el('div', { class: 'page' });

  page.append(
    el('h1', { text: 'Digital SAT practice' }),
    el('p', { class: 'lede', text: 'Original practice questions written to College Board’s published content framework, with timed modules, between-module adaptive routing, and a calculator. Everything runs in your browser — no account, no network.' }),
  );

  /* resume */
  if (active) {
    const stage = active.stages[active.stageIndex];
    page.appendChild(el('div', {
      class: 'card',
      style: 'margin-bottom:26px;border-color:var(--accent-line);background:var(--accent-soft)',
    },
      el('div', { style: 'display:flex;gap:14px;align-items:center;flex-wrap:wrap' },
        el('div', { style: 'flex:1 1 240px' },
          el('div', { style: 'font-weight:650', text: 'You have a session in progress' }),
          el('div', { style: 'color:var(--ink-2);font-size:14px',
            text: `${modeName(active.mode)} — ${stage ? stage.label : 'in progress'}, started ${formatDate(active.startedAt)}` })),
        el('div', { style: 'display:flex;gap:8px' },
          el('button', {
            class: 'btn', type: 'button',
            onclick: async () => {
              const yes = await confirmDialog('Discard this session?',
                'Your answers so far will not be scored or added to your progress.', 'Discard', 'danger');
              if (!yes) return;
              await session.abandonSession(active);
              ctx.navigate('#/', { reload: true });
            },
          }, 'Discard'),
          el('button', {
            class: 'btn btn--primary', type: 'button',
            onclick: () => ctx.navigate(`#/practice/${active.id}`),
          }, 'Resume')))));
  }

  /* modes */
  page.appendChild(el('h2', { text: 'Practice modes', style: 'margin-top:8px' }));

  const modeGrid = el('div', { class: 'grid grid--2' });

  modeGrid.append(
    modeCard({
      icon: ICONS.topic,
      title: 'Untimed practice by topic',
      desc: 'Filter by section, domain, and difficulty. Full explanation after every question.',
      meta: `${stats.total} questions available`,
      onClick: () => ctx.navigate('#/setup/topic'),
    }),
    modeCard({
      icon: ICONS.module,
      title: 'Timed single module',
      desc: `One module under real timing. R&W is ${SECTIONS.rw.minutesPerModule} min for ${SECTIONS.rw.questionsPerModule} questions; Math is ${SECTIONS.math.minutesPerModule} min for ${SECTIONS.math.questionsPerModule}.`,
      meta: capacity.rw.canModule || capacity.math.canModule ? 'Ready' : 'Bank too small',
      disabled: !(capacity.rw.canModule || capacity.math.canModule),
      onClick: () => ctx.navigate('#/setup/module'),
    }),
    modeCard({
      icon: ICONS.full,
      title: 'Full practice test',
      desc: `All four modules with a ${BREAK_MINUTES}-minute break: R&W 1 → R&W 2 → break → Math 1 → Math 2.`,
      meta: capacity.canFullTest ? '98 questions · 2 h 14 min' : `Needs ${SECTIONS.rw.questionsPerModule * 2} R&W and ${SECTIONS.math.questionsPerModule * 2} Math questions`,
      disabled: !capacity.canFullTest,
      onClick: () => ctx.navigate('#/setup/full'),
    }),
    modeCard({
      icon: ICONS.adaptive,
      title: 'Adaptive test',
      desc: 'Full length, plus the real routing mechanism: Module 1 performance selects a harder or easier Module 2.',
      meta: capacity.canFullTest ? 'Multistage adaptive' : 'Bank too small',
      disabled: !capacity.canFullTest,
      onClick: () => ctx.navigate('#/setup/adaptive'),
    }),
  );

  page.appendChild(modeGrid);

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
        el('div', { class: 'stat__label', text: modeName(s.mode) }),
        el('div', { class: 'stat__value', text: total ? String(total) : `${acc}%` }),
        el('div', { class: 'stat__sub', text: `${formatDate(s.finishedAt || s.startedAt)} · ${s.results?.correct ?? 0}/${s.results?.total ?? 0} correct` })));
    }
    page.appendChild(list);
  }

  /* bank composition */
  page.appendChild(el('h2', { text: 'Question bank' }));
  page.appendChild(bankSummary(stats));

  page.appendChild(el('div', { style: 'display:flex;gap:10px;margin-top:26px;flex-wrap:wrap' },
    el('button', { class: 'btn', type: 'button', onclick: () => ctx.navigate('#/progress') }, 'Progress dashboard'),
    el('button', { class: 'btn', type: 'button', onclick: () => ctx.navigate('#/guide') }, 'Strategy guide')));

  ctx.setView(page);
}

function modeCard({ icon: path, title, desc, meta, onClick, disabled }) {
  return el('button', {
    class: 'mode',
    type: 'button',
    disabled: disabled || undefined,
    style: disabled ? 'opacity:.55;cursor:not-allowed' : '',
    onclick: disabled ? undefined : onClick,
  },
    el('div', { class: 'mode__top' },
      el('span', { class: 'mode__icon' }, icon(path)),
      el('span', { class: 'mode__title', text: title })),
    el('p', { class: 'mode__desc', text: desc }),
    el('div', { class: 'mode__meta', text: meta }));
}

function bankSummary(stats) {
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
      tile('Reading & Writing', String(stats.bySection.rw || 0)),
      tile('Math', String(stats.bySection.math || 0)),
      tile('Grid-in share of Math', `${Math.round(stats.sprShareOfMath * 100)}%`)),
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

function modeName(mode) {
  return {
    topic: 'Untimed practice',
    module: 'Timed module',
    full: 'Full practice test',
    adaptive: 'Adaptive test',
  }[mode] || mode;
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
    onclick: () => ctx.navigate('#/'),
  }, '← Back'));

  if (mode === 'topic') renderTopicSetup(ctx, page, stats);
  else if (mode === 'module') renderModuleSetup(ctx, page, stats);
  else renderFullSetup(ctx, page, mode);

  ctx.setView(page);
}

function renderTopicSetup(ctx, page, stats) {
  const selected = {
    sections: [],
    domains: [],
    difficulties: [],
    formats: [],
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
        detail.textContent = `${SECTIONS[id].questionsPerModule} questions · ${SECTIONS[id].minutesPerModule} minutes`;
      },
    }, spec.name, el('span', { class: 'pill__count', text: String(stats.bySection[id] || 0) }));
    buttons[id] = button;
    sectionPills.appendChild(button);
  }

  const detail = el('div', { class: 'stat__sub', style: 'margin-top:12px',
    text: `${SECTIONS.rw.questionsPerModule} questions · ${SECTIONS.rw.minutesPerModule} minutes` });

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
      el('tr', {}, el('td', { text: 'Reading and Writing — Module 1' }), el('td', { text: '27' }), el('td', { text: '32 min' })),
      el('tr', {}, el('td', { text: 'Reading and Writing — Module 2' }), el('td', { text: '27' }), el('td', { text: '32 min' })),
      el('tr', {}, el('td', { text: 'Break' }), el('td', { text: '—' }), el('td', { text: '10 min' })),
      el('tr', {}, el('td', { text: 'Math — Module 1' }), el('td', { text: '22' }), el('td', { text: '35 min' })),
      el('tr', {}, el('td', { text: 'Math — Module 2' }), el('td', { text: '22' }), el('td', { text: '35 min' })),
      el('tr', {}, el('th', { text: 'Total' }), el('th', { text: '98' }), el('th', { text: '2 h 14 min' }))));

  const breakToggle = el('label', { style: 'display:flex;align-items:center;gap:9px;font-size:14.5px;cursor:pointer' },
    el('input', { type: 'checkbox', checked: true, onchange: (e) => { withBreak = e.target.checked; } }),
    `Include the ${BREAK_MINUTES}-minute break between sections`);

  page.append(
    el('div', { class: 'card' }, structure, breakToggle),
    adaptive ? el('div', { class: 'callout callout--warn', style: 'margin-top:18px' },
      `College Board does not publish its routing threshold. This app routes to the harder Module 2 at ${Math.round(ROUTING_THRESHOLD * 100)}% correct on Module 1 — a reasonable proxy in the commonly cited 60–70% range, not an official value. Scoring reflects the real design in which the easier route bounds the highest attainable section score.`) : null,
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

export { pluralize };
