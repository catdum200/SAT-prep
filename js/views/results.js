/**
 * Results screen: estimated scaled score, domain breakdown, and a
 * question-by-question review with the full explanation for every item.
 */

import { el, clear, formatDuration, formatDateTime, groupBy, toast, confirmDialog } from '../util.js';
import * as session from '../session.js';
import * as db from '../db.js';
import { STAGE } from '../session.js';
import { SECTIONS, DOMAINS, PRACTICE_MODES } from '../framework.js';
import { scoreRange, routeNote } from '../scoring.js';
import { routeLabel } from '../adaptive.js';
import { renderStimulus, renderQuestionPane } from './question.js';
import { knownNow, missNote } from './learn.js';
import { checkSummary, knewText } from './check.js';

export async function renderResults(ctx, sessionId) {
  const sess = await session.loadSession(sessionId);
  if (!sess) {
    toast('That attempt no longer exists.');
    ctx.navigate('#/');
    return;
  }

  ctx.setTopbarCtx('Results');
  ctx.setBottombar(null);

  const results = sess.results || session.buildResults(sess);
  const attempts = await db.attemptsForSession(sess.id);

  const page = el('div', { class: 'page page--wide' });

  page.appendChild(el('button', {
    class: 'btn btn--ghost btn--sm',
    type: 'button',
    style: 'margin-bottom:14px;margin-left:-11px',
    onclick: () => ctx.navigate('#/'),
  }, '← Today'));

  /* ---------------- score ---------------- */

  const report = results.scoreReport;

  if (sess.mode === 'check') {
    const ids = sess.stages.flatMap((s) => s.questionIds || []);
    const questions = await session.resolveQuestions(sess, ids);
    page.appendChild(checkSummary(questions.map((question) => ({ question, response: sess.responses[question.id] || null }))));
  } else if (report && report.total !== null) {
    page.appendChild(scoreHero(report));
  } else if (report) {
    page.appendChild(sectionOnlyHero(report));
  } else {
    page.appendChild(el('div', { class: 'scorehero' },
      el('div', { class: 'scorehero__label', text: 'Accuracy' }),
      el('div', { class: 'scorehero__value', text: `${Math.round(results.accuracy * 100)}%` }),
      el('div', { class: 'scorehero__range', text: `${results.correct} of ${results.answered} answered correctly` })));
  }

  if (report) {
    page.appendChild(el('div', { class: 'disclaimer' },
      el('strong', { text: 'This is an estimate. ' }),
      'It is based on the score tables College Board publishes for its paper practice tests, adjusted for the adaptive test. College Board does not publish how the adaptive test itself is scored, so treat this as a rough band, not an official score.',
      ...Object.values(report.sections)
        .map((s) => routeNote(s.route))
        .filter(Boolean)
        .map((note) => el('div', { style: 'margin-top:8px', text: note })),
      ...(Object.values(report.sections).some((s) => s.partial)
        ? [el('div', { style: 'margin-top:8px', text: 'One section was a single module rather than a full section, so its score was projected from half the usual evidence — a wider band than a full attempt.' })]
        : [])));
  }

  /* ---------------- summary tiles ---------------- */

  page.appendChild(el('div', { class: 'grid grid--4', style: 'margin-bottom:8px' },
    tile('Correct', `${results.correct} / ${results.total}`),
    tile('Accuracy', `${Math.round(results.accuracy * 100)}%`),
    tile('Time on questions', formatDuration(results.timeSpentMs)),
    tile('Avg per question', results.answered ? formatDuration(results.timeSpentMs / Math.max(1, results.total)) : '—')));

  page.appendChild(el('p', { class: 'stat__sub', style: 'margin:0 0 26px',
    text: `${modeName(sess.mode)}, finished ${formatDateTime(sess.finishedAt || Date.now())}` }));

  /* ---------------- domain breakdown ---------------- */

  const byDomain = groupBy(attempts, (a) => a.domain);
  const domainRows = [];
  for (const section of ['rw', 'math']) {
    for (const domain of DOMAINS[section]) {
      const list = byDomain.get(domain.name) || [];
      if (!list.length) continue;
      const correct = list.filter((a) => a.correct).length;
      domainRows.push({ name: domain.name, correct, total: list.length, accuracy: correct / list.length });
    }
  }

  // One question per skill is too few for these; a check has its own list above.
  const breakdown = sess.mode !== 'check';
  if (breakdown) page.append(el('h2', { text: 'By domain' }), el('div', { class: 'card' }, barChart(domainRows)));

  const weak = domainRows.filter((r) => r.total >= 2 && r.accuracy < 0.6).sort((a, b) => a.accuracy - b.accuracy);
  if (breakdown && weak.length) {
    page.appendChild(el('div', { class: 'weak', style: 'margin-top:16px' },
      el('h3', { text: 'Weakest domains in this attempt' }),
      el('ul', {}, weak.map((r) => el('li', {
        text: `${r.name} — ${r.correct} of ${r.total} (${Math.round(r.accuracy * 100)}%)`,
      })))));
  }

  /* ---------------- difficulty breakdown ---------------- */

  const byDifficulty = groupBy(attempts, (a) => a.difficulty);
  const diffRows = ['easy', 'medium', 'hard']
    .map((d) => {
      const list = byDifficulty.get(d) || [];
      const correct = list.filter((a) => a.correct).length;
      return { name: d[0].toUpperCase() + d.slice(1), correct, total: list.length, accuracy: list.length ? correct / list.length : 0 };
    })
    .filter((r) => r.total);

  if (breakdown && diffRows.length) {
    page.appendChild(el('h2', { text: 'By difficulty' }));
    page.appendChild(el('div', { class: 'card' }, barChart(diffRows)));
  }

  /* ---------------- review ---------------- */

  page.appendChild(el('h2', { text: 'Question review' }));
  page.appendChild(el('p', { class: 'lede', style: 'margin-bottom:14px',
    text: 'Every question, with the full explanation — including the ones you got right.' }));

  const reviewHost = el('div', {});
  page.appendChild(await buildReview(sess, reviewHost));

  /* ---------------- actions ---------------- */

  const again = againAction(ctx, sess);
  page.appendChild(el('div', { style: 'display:flex;gap:10px;margin-top:34px;flex-wrap:wrap' },
    ...(again ? [again] : []),
    el('button', { class: again ? 'btn' : 'btn btn--primary', type: 'button', onclick: () => ctx.navigate('#/') }, 'Back to Today'),
    el('button', { class: 'btn', type: 'button', onclick: () => ctx.navigate('#/progress') }, 'Progress dashboard'),
    el('button', {
      class: 'btn btn--danger',
      type: 'button',
      onclick: async () => {
        const yes = await confirmDialog('Delete this attempt?',
          'It will be removed from your score history and progress statistics.', 'Delete', 'danger');
        if (!yes) return;
        await db.deleteSession(sess.id);
        ctx.navigate('#/');
      },
    }, 'Delete attempt')));

  ctx.setView(page);

  // Straight after finishing, not when an old attempt is opened from history.
  if (results.answered && Date.now() - (sess.finishedAt || 0) < 8000) {
    import('../scene.js').then((scene) => scene.burst());
  }
}

/* ------------------------------------------------------------------ bits */

function scoreHero(report) {
  const rw = report.sections.rw;
  const math = report.sections.math;

  return el('div', { class: 'scorehero' },
    el('div', { class: 'scorehero__label', text: 'Estimated total score' }),
    el('div', { class: 'scorehero__value', text: String(report.total) }),
    el('div', { class: 'scorehero__range', text: `Likely range ${scoreRange(report.total, report.margin)} on the 400–1600 scale` }),
    el('div', { class: 'scorehero__split' },
      rw ? el('div', { class: 'scorehero__part' },
        el('div', { class: 'n', text: String(rw.scaled) }),
        el('div', { class: 'l', text: 'Reading & Writing' })) : null,
      math ? el('div', { class: 'scorehero__part' },
        el('div', { class: 'n', text: String(math.scaled) }),
        el('div', { class: 'l', text: 'Math' })) : null));
}

function sectionOnlyHero(report) {
  const part = Object.values(report.sections)[0];
  return el('div', { class: 'scorehero' },
    el('div', { class: 'scorehero__label', text: `Estimated ${SECTIONS[part.section].name} score` }),
    el('div', { class: 'scorehero__value', text: String(part.scaled) }),
    el('div', { class: 'scorehero__range',
      text: `Likely range ${scoreRange(part.scaled, part.margin)} on the 200–800 scale${part.route ? `. ${routeLabel(part.route)}.` : ''}` }));
}

function tile(label, value, sub) {
  return el('div', { class: 'stat' },
    el('div', { class: 'stat__label', text: label }),
    el('div', { class: 'stat__value', text: value }),
    sub ? el('div', { class: 'stat__sub', text: sub }) : null);
}

export function barChart(rows) {
  const bars = el('div', { class: 'bars' });
  for (const row of rows) {
    const pct = Math.round(row.accuracy * 100);
    const tone = pct >= 80 ? 'good' : pct >= 60 ? '' : pct >= 40 ? 'warn' : 'bad';
    bars.appendChild(el('div', {},
      el('div', { class: 'bar__top' },
        el('span', { class: 'bar__name', text: row.name }),
        el('span', { class: 'bar__val', text: `${pct}% (${row.correct} of ${row.total})` })),
      el('div', { class: 'bar__track' },
        el('div', { class: `bar__fill ${tone ? `bar__fill--${tone}` : ''}`.trim(), style: `width:${pct}%` }))));
  }
  return bars;
}

async function buildReview(sess, host) {
  const wrap = el('div', {});

  let filter = 'all';
  const listHost = el('div', {});

  const stages = sess.stages.filter((s) => s.kind === STAGE.module && s.questionIds);
  const known = await knownNow().catch(() => null);
  const entries = [];

  for (const stage of stages) {
    const questions = await session.resolveQuestions(sess, stage.questionIds);
    const byId = new Map(questions.map((q) => [q.id, q]));
    stage.questionIds.forEach((id, i) => {
      const question = byId.get(id);
      if (!question) return;
      entries.push({ stage, question, index: i + 1, response: sess.responses[id] || null });
    });
  }

  const counts = {
    all: entries.length,
    wrong: entries.filter((e) => !e.response?.correct).length,
    flagged: entries.filter((e) => e.response?.flagged).length,
  };

  const filterPills = el('div', { class: 'pills', style: 'margin-bottom:16px' },
    ...[
      { id: 'all', label: 'All', count: counts.all },
      { id: 'wrong', label: 'Missed and blank', count: counts.wrong },
      { id: 'flagged', label: 'Marked for review', count: counts.flagged },
    ].map((option) => el('button', {
      class: 'pill',
      type: 'button',
      'aria-pressed': String(option.id === 'all'),
      onclick: (event) => {
        filter = option.id;
        for (const p of filterPills.querySelectorAll('.pill')) p.setAttribute('aria-pressed', 'false');
        event.currentTarget.setAttribute('aria-pressed', 'true');
        draw();
      },
    }, option.label, el('span', { class: 'pill__count', text: String(option.count) }))));

  const draw = () => {
    clear(listHost);
    const shown = entries.filter((e) => {
      if (filter === 'wrong') return !e.response?.correct;
      if (filter === 'flagged') return Boolean(e.response?.flagged);
      return true;
    });

    if (!shown.length) {
      listHost.appendChild(el('div', { class: 'empty' },
        el('div', { class: 'empty__icon', text: '✓' }),
        el('div', { text: filter === 'wrong' ? 'Nothing missed here.' : 'Nothing marked for review.' })));
      return;
    }

    let currentStageId = null;
    for (const entry of shown) {
      if (entry.stage.id !== currentStageId) {
        currentStageId = entry.stage.id;
        listHost.appendChild(el('h3', { text: entry.stage.label, style: 'margin-top:26px' }));
      }
      listHost.appendChild(reviewCard(entry, known));
    }
  };

  wrap.append(filterPills, listHost);
  draw();
  host.appendChild(wrap);
  return host;
}

function reviewCard(entry, known) {
  const { question, response, index } = entry;
  const answered = response && response.value !== null && response.value !== undefined && response.value !== '';

  const summary = el('summary', {
    style: 'cursor:pointer;padding:12px 16px;display:flex;align-items:center;gap:12px;list-style:none',
  },
    el('span', {
      class: 'qhead__num',
      style: answered
        ? (response.correct ? 'background:var(--good)' : 'background:var(--bad)')
        : 'background:var(--ink-3)',
      text: String(index),
    }),
    el('span', { style: 'flex:1 1 auto;min-width:0;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap',
      text: summaryText(question) }),
    el('span', { class: `chip chip--${question.difficulty}`, text: question.difficulty }),
    el('span', { class: 'chip', text: shortDomain(question.domain) }),
    response?.timeMs ? el('span', { class: 'chip', text: formatDuration(response.timeMs) }) : null,
    response?.knew ? el('span', { class: 'chip', text: knewText(response) }) : null,
    el('span', { class: 'chip', text: answered ? (response.correct ? 'Correct' : 'Incorrect') : 'Blank' }));

  const details = el('details', {
    class: 'card',
    style: 'padding:0;margin-bottom:10px;overflow:hidden',
  }, summary);

  let filled = false;
  details.addEventListener('toggle', () => {
    if (!details.open || filled) return;
    filled = true;

    const stimulus = renderStimulus(question);
    const pane = renderQuestionPane(question, {
      index,
      response,
      readOnly: true,
      showFeedback: true,
      next: missNote(question, known, { holdOnly: true }),
      toolsEnabled: false,
      showMeta: true,
    });

    details.appendChild(el('div', {
      style: `padding:0 16px 18px;display:grid;gap:24px;${stimulus ? 'grid-template-columns:1fr 1fr' : ''}`,
      class: 'review-body',
    },
      stimulus ? el('div', { style: 'border-right:1px solid var(--line);padding-right:22px' }, stimulus) : null,
      el('div', {}, pane)));
  });

  return details;
}

function summaryText(question) {
  const source = question.prompt || question.stimulus || '';
  const plain = String(source).replace(/\$[^$]*\$/g, '…').replace(/\s+/g, ' ').trim();
  return plain.length > 110 ? `${plain.slice(0, 110)}…` : plain;
}

function shortDomain(name) {
  const all = [...DOMAINS.rw, ...DOMAINS.math];
  return all.find((d) => d.name === name)?.short || name;
}

function modeName(mode) {
  return PRACTICE_MODES[mode]?.name || mode;
}

/** "Do another one" for the short untimed modes, with the same settings. */
function againAction(ctx, sess) {
  if (sess.mode === 'review') {
    return el('button', { class: 'btn btn--primary', type: 'button', onclick: () => ctx.navigate('#/review') },
      'Back to review');
  }
  if (!['skill', 'mixed', 'science', 'drill'].includes(sess.mode)) return null;
  return el('button', {
    class: 'btn btn--primary',
    type: 'button',
    onclick: async (event) => {
      event.currentTarget.disabled = true;
      try {
        const next = await session.createSession({
          mode: sess.mode,
          skills: sess.config.skills || undefined,
          difficulty: sess.config.difficulty || undefined,
          limit: sess.config.limit || undefined,
        });
        ctx.navigate(`#/practice/${next.id}`);
      } catch (error) {
        toast(error.message);
        event.currentTarget.disabled = false;
      }
    },
  }, 'Practice another set');
}
