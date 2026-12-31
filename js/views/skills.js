/**
 * Skills: every official skill as a row on a bubble sheet. Each skill has four
 * bubbles, one per mastery level, filled in as you level up. A skill's own
 * page shows what the next level needs and how to practise it.
 */

import { el, formatDate } from '../util.js';
import * as db from '../db.js';
import * as srs from '../srs.js';
import { DOMAINS, SECTIONS, skillBySlug } from '../framework.js';
import { skillStats, rankSkills, LEVELS } from '../mastery.js';
import { setRich } from '../mathtext.js';
import { launch, generatorSkills } from './launch.js';
import { lessonsForSkill, lessonRow, solvedSet, taughtNow, nextLessonFor, lessonsToRefresh, checkNow } from './learn.js';

/* ------------------------------------------------------------ shared bits */

export function bubbles(level, { large = false } = {}) {
  const wrap = el('span', { class: 'bubbles', role: 'img', 'aria-label': `${LEVELS[level]}` });
  for (let l = 1; l <= 4; l++) {
    const cls = ['bubble'];
    if (large) cls.push('bubble--lg');
    if (level >= l) cls.push(level === 4 ? 'is-mastered' : 'is-filled');
    wrap.appendChild(el('span', { class: cls.join(' ') }));
  }
  return wrap;
}

function legend() {
  return el('div', { class: 'sheet__legend', 'aria-hidden': 'true' },
    LEVELS.slice(1).map((name, i) => el('span', {}, `${i + 1} ${name}`)));
}

function pctText(stat) {
  if (!stat.attempts) return '';
  return `${Math.round((stat.recentAccuracy ?? 0) * 100)}%`;
}

/**
 * One section of the bubble sheet. `compact` drops the legend and the
 * per-row percentage for the Today sidebar.
 */
export function skillSheet(ctx, stats, section, { nextSkill = null, compact = false } = {}) {
  const sheet = el('section', { class: `sheet${compact ? ' sheet--compact' : ''}`, 'aria-label': `${SECTIONS[section].name} skills` });
  sheet.appendChild(el('div', { class: 'sheet__head' },
    el('div', { class: 'sheet__title', text: SECTIONS[section].name }),
    compact ? null : legend()));

  for (const domain of DOMAINS[section]) {
    sheet.appendChild(el('div', { class: 'sheet__group', text: domain.name }));
    for (const skill of domain.skills) {
      const stat = stats.get(skill);
      const label = `${skill}: ${LEVELS[stat.level]}${stat.attempts ? `, ${pctText(stat)} on recent answers` : ''}`;
      sheet.appendChild(el('button', {
        class: `skillrow${skill === nextSkill ? ' is-next' : ''}`,
        type: 'button',
        title: skill,
        'aria-label': label,
        onclick: () => ctx.navigate(`#/skills/${stat.slug}`),
      },
        el('span', { class: 'skillrow__name', text: skill }),
        bubbles(stat.level),
        compact ? null : el('span', { class: 'skillrow__pct', text: pctText(stat) })));
    }
  }
  return sheet;
}

export async function loadSkillStats() {
  return skillStats(await db.allAttempts());
}

/* ------------------------------------------------------------- overview */

export async function renderSkills(ctx) {
  ctx.setTopbarCtx('');
  const stats = await loadSkillStats();
  // Only a skill you have been taught is suggested for a quiz; before any, the next lesson is.
  const taught = await taughtNow(stats);
  const next = rankSkills(stats).find((s) => taught.has(s.skill)) || null;

  const page = el('div', { class: 'page page--wide' });
  page.append(
    el('h1', { text: 'Skills' }),
    el('p', { class: 'lede', text: 'Every skill on the test, with one bubble per level: Attempted, Familiar, Proficient, Mastered. Levels are based on your last 12 answers, so they can drop as well as rise. Pick a skill to practise it.' }));

  if (next) {
    page.appendChild(el('div', { class: 'resume' },
      el('div', { class: 'resume__text' },
        el('div', { class: 'resume__title', text: `Suggested next: ${next.skill}` }),
        el('div', { class: 'resume__sub', text: whyNext(next) })),
      el('button', {
        class: 'btn btn--primary',
        type: 'button',
        onclick: (e) => launch(ctx, { mode: 'skill', skills: [next.skill] }, e),
      }, 'Start skill quiz')));
  } else {
    const lesson = nextLessonFor({ stats, check: await checkNow() });
    if (lesson) {
      page.appendChild(el('div', { class: 'resume' },
        el('div', { class: 'resume__text' },
          el('div', { class: 'resume__title' }, 'Start with a lesson: ', setRich(el('span', {}), lesson.title)),
          el('div', { class: 'resume__sub', text: `Nothing has been taught yet, so there is nothing to quiz you on. A skill's quizzes open up once you have learned its first lesson. This one comes next in the course, on ${lesson.skill}.` })),
        el('a', { class: 'btn btn--primary', href: `#/learn/${lesson.id}` }, 'Open lesson')));
    }
  }

  page.appendChild(el('div', { class: 'grid grid--2', style: 'align-items:start' },
    skillSheet(ctx, stats, 'rw', { nextSkill: next?.skill }),
    skillSheet(ctx, stats, 'math', { nextSkill: next?.skill })));

  ctx.setView(page);
}

export function whyNext(stat) {
  const share = `${Math.round(stat.weight * 100)}% of the ${SECTIONS[stat.section].name} section`;
  if (!stat.level) return `Not started yet, and worth about ${share}.`;
  const needs = stat.needs.length ? ` To reach ${LEVELS[stat.level + 1]}: ${stat.needs.join(', ')}.` : '';
  return `${LEVELS[stat.level]}, ${pctText(stat)} on your recent answers.${needs}`;
}

/* --------------------------------------------------------------- detail */

export async function renderSkill(ctx, slug) {
  const meta = skillBySlug(slug);
  if (!meta) {
    ctx.navigate('#/skills');
    return;
  }
  ctx.setTopbarCtx('Skills');

  const [stats, gen, cards, attempts] = await Promise.all([
    loadSkillStats(), generatorSkills(), srs.loadDeck(), db.allAttempts(),
  ]);
  const stat = stats.get(meta.skill);
  const skillCards = cards.filter((c) => c.skill === meta.skill);
  const hasGen = gen.has(meta.skill);

  const page = el('div', { class: 'page' });
  page.appendChild(el('button', {
    class: 'btn btn--ghost btn--sm',
    type: 'button',
    style: 'margin-bottom:14px;margin-left:-11px',
    onclick: () => ctx.navigate('#/skills'),
  }, '← All skills'));

  page.append(
    el('div', { class: 'today__date', text: `${SECTIONS[meta.section].name}, ${meta.domain}` }),
    el('h1', { text: meta.skill }),
    el('div', { class: 'row', style: 'gap:14px;margin:6px 0 10px' },
      bubbles(stat.level, { large: true }),
      el('strong', { text: LEVELS[stat.level] })),
    el('p', { class: 'lede', text: stat.level >= 4
      ? 'Mastered. It will keep coming up in mixed quizzes so it stays that way.'
      : `To reach ${LEVELS[stat.level + 1]}: ${stat.needs.join(', ')}.` }));

  page.appendChild(el('div', { class: 'grid grid--4', style: 'margin-bottom:26px' },
    tile('Answered', String(stat.attempts)),
    tile('Last 12', stat.attempts ? pctText(stat) : '—'),
    tile('Medium or hard right', String(stat.midHardCorrect)),
    tile('Hard right', String(stat.hardCorrect))));

  const modes = el('div', { class: 'modes' });
  const row = (title, desc, meta2, onClick, disabled = false) => el('button', {
    class: 'mode', type: 'button', disabled: disabled || undefined, onclick: disabled ? undefined : onClick,
  },
    el('span', { class: 'mode__icon', 'aria-hidden': 'true' }, el('span', { class: 'bubble' })),
    el('span', { class: 'mode__title', text: title }),
    el('p', { class: 'mode__desc', text: desc }),
    el('span', { class: 'mode__meta', text: meta2 }));

  modes.append(
    row('Skill quiz', 'Five questions, easiest first, with the explanation after each one.', '5 questions',
      (e) => launch(ctx, { mode: 'skill', skills: [meta.skill] }, e)),
    row('Hard set', 'Five hard questions. This is what Mastered asks for.', 'Hard only',
      (e) => launch(ctx, { mode: 'skill', skills: [meta.skill], difficulty: 'hard' }, e)),
    row('Easier set', 'Five easy questions to rebuild the basics.', 'Easy only',
      (e) => launch(ctx, { mode: 'skill', skills: [meta.skill], difficulty: 'easy' }, e)));

  if (hasGen) {
    modes.appendChild(row('Math drill', 'Ten freshly generated questions with new numbers each time, so you practise the method rather than remember an answer.',
      'Unlimited', (e) => launch(ctx, { mode: 'drill', skills: [meta.skill] }, e)));
  }
  if (skillCards.length) {
    modes.appendChild(row('Flashcards', `${skillCards.length} cards on the rules and facts behind this skill.`,
      `${skillCards.length} cards`, () => ctx.navigate(`#/review/${meta.slug}`)));
  }
  const lessons = lessonsForSkill(meta.skill);
  if (lessons.length) {
    const solved = solvedSet();
    const refresh = await lessonsToRefresh();
    page.append(
      el('h2', { text: 'Learn it step by step' }),
      el('div', { class: 'sheet sheet--lessons' }, lessons.map((l) => lessonRow(l, solved, refresh))));
  }

  // Nothing is quizzed before it is taught: until then this points to the first lesson.
  const first = (await taughtNow(stats)).has(meta.skill) ? null : nextLessonFor({ skill: meta.skill });
  if (first) {
    page.append(el('h2', { text: 'Practise it' }),
      el('div', { class: 'callout learnfirst' },
        el('p', {},
          'You have not been taught this skill yet. Its quizzes, drills and flashcards open up once you have learned its first SAT lesson, so start with the lessons above. Next up: ',
          el('strong', {}, setRich(el('span', {}), first.title)), '.'),
        el('a', { class: 'btn btn--primary btn--sm', href: `#/learn/${first.id}` }, 'Open lesson')));
  } else {
    page.append(el('h2', { text: 'Practise it' }), modes);
  }

  const recent = attempts.filter((a) => a.skill === meta.skill && a.answered !== false)
    .sort((a, b) => b.ts - a.ts).slice(0, 12);
  if (recent.length) {
    page.appendChild(el('h2', { text: 'Your last answers' }));
    page.appendChild(el('ol', { class: 'duelist', style: 'list-style:none;padding:0;margin:0' },
      recent.map((a) => el('li', { class: 'row', style: 'gap:12px' },
        el('span', { class: `bubble${a.correct ? ' is-filled' : ''}`, 'aria-hidden': 'true' }),
        el('span', { text: `${a.correct ? 'Right' : 'Missed'}, ${a.difficulty}` }),
        el('span', { class: 'muted small', text: formatDate(a.ts) })))));
  }

  ctx.setView(page);
}

function tile(label, value) {
  return el('div', { class: 'stat' },
    el('div', { class: 'stat__label', text: label }),
    el('div', { class: 'stat__value', text: value }));
}
