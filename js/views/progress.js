/**
 * Progress dashboard.
 *
 * Per-domain accuracy, accuracy over time, time per question, flagged weak
 * domains, and score history across attempts. Everything is computed from the
 * `attempts` and `sessions` stores in IndexedDB — nothing leaves the browser.
 */

import { el, svg, formatDuration, formatDate, groupBy, median, confirmDialog, toast } from '../util.js';
import * as db from '../db.js';
import * as srs from '../srs.js';
import { DOMAINS, SECTIONS, DIFFICULTIES } from '../framework.js';
import { barChart } from './results.js';
import { knownNow } from './learn.js';

export async function renderProgress(ctx) {
  ctx.setTopbarCtx('');
  ctx.setBottombar(null);

  const [attempts, sessions, usage, review] = await Promise.all([
    db.allAttempts(),
    db.completedSessions(),
    db.estimateUsage(),
    knownNow().then((known) => srs.stats(Date.now(), known)).catch(() => null),
  ]);

  const page = el('div', { class: 'page page--wide' });

  page.append(
    el('h1', { text: 'Progress' }),
    el('p', { class: 'lede', text: db.isShared()
      ? 'Everything here is saved on the computer that runs the app, so your phone and your PC show the same record. Export a copy now and then.'
      : 'Everything here is stored only in this browser. Clearing site data for this page erases it, so export a copy now and then.' }),
  );

  if (!attempts.length) {
    page.appendChild(el('div', { class: 'empty' },
      el('div', { class: 'empty__icon', text: '📊' }),
      el('div', { style: 'font-weight:600;margin-bottom:6px', text: 'No practice recorded yet' }),
      el('div', { text: 'Finish a practice set and your results will show up here.' }),
      el('div', { style: 'margin-top:18px' },
        el('button', { class: 'btn btn--primary', type: 'button', onclick: () => ctx.navigate('#/') }, 'Start practising'))));
    ctx.setView(page);
    return;
  }

  const answered = attempts.filter((a) => a.answered);
  const correct = answered.filter((a) => a.correct).length;
  const timed = attempts.filter((a) => a.timeMs > 0).map((a) => a.timeMs);

  /* ---------------- headline ---------------- */

  page.appendChild(el('div', { class: 'grid grid--4' },
    tile('Questions attempted', String(attempts.length)),
    tile('Overall accuracy', answered.length ? `${Math.round((correct / answered.length) * 100)}%` : '—',
      `${correct} of ${answered.length} answered`),
    tile('Median time per question', timed.length ? formatDuration(median(timed)) : '—'),
    tile('Sets finished', String(sessions.length))));

  /* ---------------- score history ---------------- */

  const scored = sessions
    .filter((s) => s.results?.scoreReport)
    .sort((a, b) => (a.finishedAt || 0) - (b.finishedAt || 0));

  if (scored.length) {
    page.appendChild(el('h2', { text: 'Score history' }));
    page.appendChild(el('div', { class: 'card' }, scoreHistory(scored, ctx)));
  }

  /* ---------------- per-domain ---------------- */

  page.appendChild(el('h2', { text: 'Accuracy by domain' }));

  const byDomain = groupBy(answered, (a) => a.domain);
  const domainRows = [];

  for (const section of ['rw', 'math']) {
    for (const domain of DOMAINS[section]) {
      const list = byDomain.get(domain.name) || [];
      if (!list.length) continue;
      const hits = list.filter((a) => a.correct).length;
      const times = list.filter((a) => a.timeMs > 0).map((a) => a.timeMs);
      domainRows.push({
        name: domain.name,
        section,
        correct: hits,
        total: list.length,
        accuracy: hits / list.length,
        medianTime: times.length ? median(times) : null,
      });
    }
  }

  for (const section of ['rw', 'math']) {
    const rows = domainRows.filter((r) => r.section === section);
    if (!rows.length) continue;
    page.appendChild(el('h3', { text: SECTIONS[section].name }));
    page.appendChild(el('div', { class: 'card' }, barChart(rows)));
  }

  /* ---------------- weak areas ---------------- */

  const weak = domainRows
    .filter((r) => r.total >= 4 && r.accuracy < 0.65)
    .sort((a, b) => a.accuracy - b.accuracy);

  if (weak.length) {
    page.appendChild(el('h2', { text: 'Weak domains' }));
    page.appendChild(el('div', { class: 'weak' },
      el('h3', { text: 'Worth drilling next' }),
      el('ul', {}, weak.map((r) => el('li', {},
        el('strong', { text: r.name }),
        `: ${Math.round(r.accuracy * 100)}% across ${r.total} questions`,
        r.medianTime ? `, median ${formatDuration(r.medianTime)} each` : ''))),
      el('div', { style: 'margin-top:12px' },
        el('button', {
          class: 'btn btn--sm',
          type: 'button',
          onclick: () => ctx.navigate('#/setup/topic'),
        }, 'Drill these in untimed practice'))));
    page.appendChild(el('p', { class: 'stat__sub', style: 'margin-top:8px',
      text: 'A domain is flagged once you have attempted at least 4 of its questions and are below 65%.' }));
  }

  /* ---------------- science practices ---------------- */

  page.appendChild(el('h2', { text: 'Science Practices' }));
  page.appendChild(scienceSummary(answered));

  /* ---------------- spaced review ---------------- */

  if (review) {
    page.appendChild(el('h2', { text: 'Spaced review' }));
    page.appendChild(el('div', { class: 'grid grid--4' },
      tile('Due now', String(review.due), review.due ? 'On the Review page' : 'All caught up'),
      tile('Coming back this week', String(review.dueNextWeek)),
      tile('Flashcards learned', `${review.cardsLearned} of ${review.cardsTotal}`),
      tile('Missed questions scheduled', String(review.questionsScheduled))));
    if (review.meanRetrievability !== null && review.meanRetrievability !== undefined) {
      page.appendChild(el('p', { class: 'stat__sub', style: 'margin-top:8px',
        text: `Estimated chance you would recall a scheduled item right now: ${Math.round(review.meanRetrievability * 100)}%. Reviews are timed to keep it near 90%.` }));
    }
  }

  /* ---------------- accuracy over time ---------------- */

  page.appendChild(el('h2', { text: 'Accuracy over time' }));
  page.appendChild(el('div', { class: 'card' }, accuracyOverTime(answered)));
  page.appendChild(el('p', { class: 'stat__sub', style: 'margin-top:8px',
    text: 'Each point is a rolling window of your last 20 answered questions, in the order you answered them.' }));

  /* ---------------- difficulty + timing ---------------- */

  page.appendChild(el('h2', { text: 'By difficulty' }));
  const byDifficulty = groupBy(answered, (a) => a.difficulty);
  const diffRows = DIFFICULTIES.map((d) => {
    const list = byDifficulty.get(d.id) || [];
    const hits = list.filter((a) => a.correct).length;
    const times = list.filter((a) => a.timeMs > 0).map((a) => a.timeMs);
    return {
      name: d.name,
      correct: hits,
      total: list.length,
      accuracy: list.length ? hits / list.length : 0,
      medianTime: times.length ? median(times) : null,
    };
  }).filter((r) => r.total);

  page.appendChild(el('div', { class: 'card' }, barChart(diffRows)));

  page.appendChild(el('h2', { text: 'Time per question' }));
  page.appendChild(el('div', { class: 'card' }, timingTable(domainRows, diffRows)));

  /* ---------------- data management ---------------- */

  page.appendChild(el('h2', { text: 'Your data' }));
  page.appendChild(el('div', { class: 'card' },
    el('p', { style: 'margin-top:0;color:var(--ink-2);font-size:14.5px',
      text: usage && usage.usage
        ? `Using about ${(usage.usage / 1024 / 1024).toFixed(1)} MB of browser storage${usage.quota ? ` of roughly ${(usage.quota / 1024 / 1024).toFixed(0)} MB available` : ''}.`
        : 'Stored only in this browser.' }),
    el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' },
      el('button', {
        class: 'btn btn--sm',
        type: 'button',
        onclick: () => exportData(attempts, sessions),
      }, 'Export progress (JSON)'),
      el('button', {
        class: 'btn btn--sm btn--danger',
        type: 'button',
        onclick: async () => {
          const yes = await confirmDialog('Reset all progress?',
            db.isShared() ? 'Every attempt and score is deleted, on your phone and your PC alike. The question bank is kept.' : 'Every attempt and score is deleted. The question bank is kept.', 'Reset progress', 'danger');
          if (!yes) return;
          await db.resetProgress();
          toast('Progress cleared.');
          ctx.navigate('#/progress', { reload: true });
        },
      }, 'Reset progress'))));

  ctx.setView(page);
}

/* ----------------------------------------------------------------- parts */

/**
 * Accuracy on science-context questions against everything else, per section.
 * College Board has not said which questions feed the Science Practices and
 * Foundations score that reports add in spring 2027; these are the likeliest.
 */
function scienceSummary(answered) {
  const wrap = el('div', { class: 'card' });
  const pct = (list) => {
    if (!list.length) return 'None yet';
    const right = list.filter((a) => a.correct).length;
    return `${Math.round((right / list.length) * 100)}% of ${list.length}`;
  };
  const rows = ['rw', 'math'].map((section) => {
    const inSection = answered.filter((a) => a.section === section);
    return el('tr', {},
      el('td', { text: SECTIONS[section].name }),
      el('td', { text: pct(inSection.filter((a) => a.context === 'science')) }),
      el('td', { text: pct(inSection.filter((a) => a.context !== 'science')) }));
  });
  wrap.append(
    el('p', { style: 'margin-top:0', text: 'From spring 2027, score reports add a Science Practices and Foundations score. College Board has not said exactly which questions count; questions set in experiments, studies and scientific data are the likeliest, so they are tracked here. It is reported separately, does not change your total and is not sent to colleges.' }),
    el('table', { class: 'ptable', style: 'margin-bottom:0' },
      el('thead', {}, el('tr', {},
        el('th', { text: 'Section' }), el('th', { text: 'Science questions' }), el('th', { text: 'Everything else' }))),
      el('tbody', {}, rows)));
  return wrap;
}

function tile(label, value, sub) {
  return el('div', { class: 'stat' },
    el('div', { class: 'stat__label', text: label }),
    el('div', { class: 'stat__value', text: value }),
    sub ? el('div', { class: 'stat__sub', text: sub }) : null);
}

/** Line chart of total score across attempts. */
function scoreHistory(sessions, ctx) {
  const points = sessions
    .map((s) => ({
      session: s,
      score: s.results.scoreReport.total,
      partial: s.results.scoreReport.total === null,
      at: s.finishedAt,
    }))
    .filter((p) => p.score !== null && p.score !== undefined);

  if (points.length < 1) {
    return el('div', { class: 'stat__sub', text: 'Finish a full test to start a score history.' });
  }

  if (points.length === 1) {
    return el('div', {},
      el('div', { class: 'stat__value', text: String(points[0].score) }),
      el('div', { class: 'stat__sub', text: `${formatDate(points[0].at)}: one attempt so far. A second gives you a trend.` }));
  }

  const W = 720;
  const H = 220;
  const padL = 46;
  const padR = 16;
  const padT = 16;
  const padB = 34;

  const min = 400;
  const max = 1600;
  const px = (i) => padL + (i / Math.max(1, points.length - 1)) * (W - padL - padR);
  const py = (v) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);

  const children = [];

  for (const gridValue of [400, 700, 1000, 1300, 1600]) {
    children.push(svg('line', {
      x1: padL, y1: py(gridValue), x2: W - padR, y2: py(gridValue), class: 'grid-line',
    }));
    children.push(svg('text', {
      x: padL - 8, y: py(gridValue), 'text-anchor': 'end', 'dominant-baseline': 'middle',
    }, String(gridValue)));
  }

  children.push(svg('polyline', {
    class: 'series',
    points: points.map((p, i) => `${px(i)},${py(p.score)}`).join(' '),
  }));

  points.forEach((p, i) => {
    children.push(svg('circle', { cx: px(i), cy: py(p.score), r: 5, class: 'dot' }));
    children.push(svg('text', {
      x: px(i), y: py(p.score) - 14, 'text-anchor': 'middle', 'font-weight': '600',
    }, String(p.score)));
    children.push(svg('text', {
      x: px(i), y: H - padB + 16, 'text-anchor': 'middle',
    }, formatDate(p.at)));
  });

  const chart = svg('svg', {
    class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img',
    'aria-label': `Score history across ${points.length} attempts`,
  }, children);

  const wrap = el('div', { style: 'overflow-x:auto' }, chart);

  const latest = points[points.length - 1];
  const first = points[0];
  const delta = latest.score - first.score;

  wrap.appendChild(el('div', { class: 'stat__sub', style: 'margin-top:10px' },
    `Latest ${latest.score}. ${delta === 0 ? 'No change' : `${delta > 0 ? '+' : ''}${delta} points`} since your first scored attempt.`,
    ' ',
    el('button', {
      class: 'btn btn--ghost btn--sm',
      type: 'button',
      onclick: () => ctx.navigate(`#/results/${latest.session.id}`),
    }, 'Open latest')));

  return wrap;
}

/** Rolling accuracy over the sequence of answered questions. */
function accuracyOverTime(answered) {
  const ordered = [...answered].sort((a, b) => (a.ts || 0) - (b.ts || 0));
  const windowSize = Math.min(20, Math.max(5, Math.floor(ordered.length / 4)));

  if (ordered.length < windowSize) {
    return el('div', { class: 'stat__sub',
      text: `Answer at least ${windowSize} questions to see a trend. You are at ${ordered.length}.` });
  }

  const series = [];
  for (let i = windowSize - 1; i < ordered.length; i += 1) {
    const window = ordered.slice(i - windowSize + 1, i + 1);
    const hits = window.filter((a) => a.correct).length;
    series.push({ x: i + 1, y: hits / window.length });
  }

  const W = 720;
  const H = 200;
  const padL = 42;
  const padR = 16;
  const padT = 14;
  const padB = 30;

  const px = (i) => padL + (i / Math.max(1, series.length - 1)) * (W - padL - padR);
  const py = (v) => padT + (1 - v) * (H - padT - padB);

  const children = [];
  for (const gridValue of [0, 0.25, 0.5, 0.75, 1]) {
    children.push(svg('line', { x1: padL, y1: py(gridValue), x2: W - padR, y2: py(gridValue), class: 'grid-line' }));
    children.push(svg('text', {
      x: padL - 8, y: py(gridValue), 'text-anchor': 'end', 'dominant-baseline': 'middle',
    }, `${Math.round(gridValue * 100)}%`));
  }

  children.push(svg('polyline', {
    class: 'series',
    points: series.map((p, i) => `${px(i)},${py(p.y)}`).join(' '),
  }));

  children.push(svg('text', { x: padL, y: H - padB + 16 }, 'earlier'));
  children.push(svg('text', { x: W - padR, y: H - padB + 16, 'text-anchor': 'end' }, 'most recent'));

  return el('div', { style: 'overflow-x:auto' }, svg('svg', {
    class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img',
    'aria-label': 'Rolling accuracy over time',
  }, children));
}

function timingTable(domainRows, diffRows) {
  const table = el('table', { class: 'ptable' },
    el('thead', {}, el('tr', {},
      el('th', { text: 'Group' }),
      el('th', { text: 'Questions' }),
      el('th', { text: 'Accuracy' }),
      el('th', { text: 'Median time' }))),
    el('tbody', {},
      ...diffRows.map((r) => el('tr', {},
        el('td', { text: r.name }),
        el('td', { text: String(r.total) }),
        el('td', { text: `${Math.round(r.accuracy * 100)}%` }),
        el('td', { text: r.medianTime ? formatDuration(r.medianTime) : '—' }))),
      ...domainRows.map((r) => el('tr', {},
        el('td', { text: r.name }),
        el('td', { text: String(r.total) }),
        el('td', { text: `${Math.round(r.accuracy * 100)}%` }),
        el('td', { text: r.medianTime ? formatDuration(r.medianTime) : '—' })))));

  return el('div', { style: 'overflow-x:auto' }, table,
    el('p', { class: 'stat__sub', style: 'margin-top:6px',
      text: 'Median rather than mean, so one interrupted question does not distort the figure. Real pacing targets: about 71 seconds per Reading and Writing question and 95 seconds per Math question.' }));
}

function exportData(attempts, sessions) {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'digital-sat-prep',
    attempts,
    sessions: sessions.map((s) => ({
      id: s.id, mode: s.mode, startedAt: s.startedAt, finishedAt: s.finishedAt, results: s.results,
    })),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sat-progress-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
