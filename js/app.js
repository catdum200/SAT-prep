/**
 * Bootstrap and router.
 *
 * Hash-based routing, no framework and no build step. The whole app is static
 * files plus IndexedDB — open it from a local server and it works with
 * networking disabled.
 */

import { el, clear, toast } from './util.js';
import { seedBank } from './bank.js';
import { getCalculator } from './calculator.js';
import { closeReference } from './reference.js';
import { renderModes, renderSetup } from './views/home.js';
import { renderToday } from './views/today.js';
import { renderReview } from './views/review.js';
import { renderSkills, renderSkill } from './views/skills.js';
import { dueCount } from './srs.js';
import { renderPractice } from './views/practice.js';
import { renderResults } from './views/results.js';
import { renderProgress } from './views/progress.js';
import { renderGuide } from './views/guide.js';
import { renderLessons, renderLesson } from './views/learn.js';
import { renderMethod } from './views/method.js';
import { initTutor } from './tutor.js';

const view = document.getElementById('view');
const topbarCtx = document.getElementById('topbarCtx');
const topbarCenter = document.getElementById('topbarCenter');
const topbarRight = document.getElementById('topbarRight');
const bottombar = document.getElementById('bottombar');
const themeBtn = document.getElementById('themeBtn');
const brandBtn = document.getElementById('brandBtn');
const appnav = document.getElementById('appnav');
const reviewBadge = document.getElementById('reviewBadge');

let leaveHandlers = [];
let extrasHost = null;

const ctx = {
  setView(node) {
    clear(view);
    view.appendChild(node);
    view.scrollTop = 0;
    window.scrollTo(0, 0);
  },

  setTopbarCtx(text) {
    topbarCtx.textContent = text || '';
  },

  setTopbarCenter(node) {
    clear(topbarCenter);
    if (node) topbarCenter.appendChild(node);
  },

  setTopbarExtras(node) {
    if (!extrasHost) {
      extrasHost = el('div', { style: 'display:flex;gap:8px;align-items:center' });
      topbarRight.insertBefore(extrasHost, topbarRight.firstChild);
    }
    clear(extrasHost);
    if (node) extrasHost.appendChild(node);
  },

  setBottombar(node) {
    clear(bottombar);
    if (node) {
      bottombar.appendChild(node);
      bottombar.hidden = false;
    } else {
      bottombar.hidden = true;
    }
  },

  onLeave(fn) {
    leaveHandlers.push(fn);
  },

  /** Updates the due count on the Review tab. */
  async refreshBadge() {
    try {
      const n = await dueCount();
      reviewBadge.textContent = n ? String(n > 99 ? '99+' : n) : '';
      reviewBadge.setAttribute('aria-label', `${n} ${n === 1 ? 'item' : 'items'} due`);
    } catch {
      reviewBadge.textContent = '';
    }
  },

  navigate(hash, { reload = false } = {}) {
    if (reload && window.location.hash === hash) {
      route();
      return;
    }
    window.location.hash = hash;
  },
};

/* ----------------------------------------------------------------- theme */

const THEME_KEY = 'sat-prep-theme';

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private mode or blocked storage — the theme just will not persist.
  }
}

function initTheme() {
  let stored = null;
  try {
    stored = localStorage.getItem(THEME_KEY);
  } catch { /* ignore */ }

  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  applyTheme(stored || (prefersDark ? 'dark' : 'light'));

  themeBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });
}

/* ---------------------------------------------------------------- router */

const ROUTES = [
  { pattern: /^#?\/?$/, nav: 'today', handler: () => renderToday(ctx) },
  { pattern: /^#\/modes$/, nav: 'practice', handler: () => renderModes(ctx) },
  { pattern: /^#\/review$/, nav: 'review', handler: () => renderReview(ctx) },
  { pattern: /^#\/review\/([\w-]+)$/, nav: 'review', handler: (m) => renderReview(ctx, m[1]) },
  { pattern: /^#\/learn$/, nav: 'learn', handler: () => renderLessons(ctx) },
  { pattern: /^#\/learn\/([\w-]+)$/, nav: 'learn', handler: (m) => renderLesson(ctx, m[1]) },
  { pattern: /^#\/skills$/, nav: 'skills', handler: () => renderSkills(ctx) },
  { pattern: /^#\/skills\/([\w-]+)$/, nav: 'skills', handler: (m) => renderSkill(ctx, m[1]) },
  { pattern: /^#\/method\/([\w-]+)$/, nav: 'learn', handler: (m) => renderMethod(ctx, m[1]) },
  { pattern: /^#\/setup\/(topic|module|full|adaptive)$/, nav: 'practice', handler: (m) => renderSetup(ctx, m[1]) },
  { pattern: /^#\/practice\/([\w-]+)$/, handler: (m) => renderPractice(ctx, m[1]) },
  { pattern: /^#\/results\/([\w-]+)$/, handler: (m) => renderResults(ctx, m[1]) },
  { pattern: /^#\/progress$/, nav: 'progress', handler: () => renderProgress(ctx) },
  { pattern: /^#\/guide$/, nav: 'guide', handler: () => renderGuide(ctx) },
];

let routing = false;
let rerouteQueued = false;

function markNav(key) {
  for (const link of appnav.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === key) {
      link.setAttribute('aria-current', 'page');
      // On narrow screens the nav scrolls sideways; keep the current link in sight.
      link.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else link.removeAttribute('aria-current');
  }
}

async function route() {
  // A hash change while a view is still loading runs once that view is done.
  if (routing) {
    rerouteQueued = true;
    return;
  }
  routing = true;
  rerouteQueued = false;

  // Let the outgoing view tear down its timers and listeners first.
  for (const fn of leaveHandlers) {
    try { fn(); } catch { /* a broken teardown must not block navigation */ }
  }
  leaveHandlers = [];

  ctx.setTopbarCenter(null);
  ctx.setTopbarExtras(null);
  ctx.setBottombar(null);
  closeReference();
  getCalculator().close();

  const hash = window.location.hash || '#/';
  // The test screen hides the main navigation, as the real test app does.
  document.body.classList.toggle('is-testing', /^#\/practice\//.test(hash));

  try {
    const match = ROUTES.find((r) => r.pattern.test(hash));
    if (match) {
      markNav(match.nav || null);
      await match.handler(match.pattern.exec(hash));
    } else {
      window.location.hash = '#/';
    }
  } catch (error) {
    console.error(error);
    ctx.setView(el('div', { class: 'page' },
      el('h1', { text: 'Something went wrong' }),
      el('p', { class: 'lede', text: error.message || String(error) }),
      el('button', {
        class: 'btn btn--primary',
        type: 'button',
        onclick: () => { window.location.hash = '#/'; window.location.reload(); },
      }, 'Back to Today')));
  } finally {
    routing = false;
  }
  if (rerouteQueued) {
    route();
    return;
  }
  ctx.refreshBadge();
}

/* --------------------------------------------------------------- startup */

function showLoading(message) {
  ctx.setView(el('div', { class: 'page' },
    el('div', { class: 'empty' },
      el('div', { class: 'spinner' }),
      el('div', { text: message }))));
}

function showFatal(error) {
  ctx.setView(el('div', { class: 'page' },
    el('h1', { text: 'Could not start' }),
    el('p', { class: 'lede', text: error.message || String(error) }),
    el('div', { class: 'card' },
      el('h3', { style: 'margin-top:0', text: 'Most likely cause' }),
      el('p', { style: 'margin-bottom:10px', text: 'This app needs to be served over http:// — opening index.html directly with a file:// URL blocks both ES modules and IndexedDB.' }),
      el('p', { style: 'margin-bottom:6px', text: 'From the project folder, run:' }),
      el('pre', {
        style: 'background:var(--surface-2);padding:12px;border-radius:8px;overflow-x:auto;font-size:13px',
        text: 'python serve.py',
      }),
      el('p', { style: 'margin-bottom:0', text: 'then open http://localhost:8000.' }))));
}

// The nav moves to its own row when the bar can't hold everything on one line.
// A media query can't decide this: the tutor panel narrows the app without
// changing the window, and pages add their own buttons on the right.
function fitTopbar() {
  const bar = document.getElementById('topbar');
  const left = bar.querySelector('.topbar__left');
  const nav = document.getElementById('appnav');
  const links = [...nav.querySelectorAll('.appnav__link')];
  const fit = () => {
    if (!nav.offsetParent) { bar.classList.remove('topbar--stacked'); return; }
    const barStyle = getComputedStyle(bar);
    const gap = parseFloat(barStyle.columnGap) || 0;
    const linksWidth = links.reduce((sum, a) => sum + a.getBoundingClientRect().width, 0)
      + (parseFloat(getComputedStyle(nav).columnGap) || 0) * (links.length - 1);
    const need = parseFloat(barStyle.paddingLeft) + parseFloat(barStyle.paddingRight)
      + left.scrollWidth + gap + 18 + linksWidth + gap + topbarRight.getBoundingClientRect().width + 8;
    bar.classList.toggle('topbar--stacked', need > bar.clientWidth);
  };
  const observer = new ResizeObserver(fit);
  for (const node of [bar, topbarRight, ...links]) observer.observe(node);
}

async function start() {
  initTheme();
  initTutor();
  fitTopbar();

  brandBtn.addEventListener('click', () => { window.location.hash = '#/'; });
  window.addEventListener('hashchange', route);

  showLoading('Loading question bank…');

  try {
    const result = await seedBank();
    if (result.seeded) {
      toast(`Loaded ${result.count} questions into local storage.`);
    }
    if (result.count === 0) {
      throw new Error('The question bank is empty.');
    }
  } catch (error) {
    console.error(error);
    showFatal(error);
    return;
  }

  await route();
}

// Warn before leaving mid-module; answers are saved, but the timer is not.
window.addEventListener('beforeunload', (event) => {
  if (!/^#\/practice\//.test(window.location.hash)) return;
  event.preventDefault();
  event.returnValue = '';
});

start();
