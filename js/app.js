/**
 * Bootstrap and router.
 *
 * Hash-based routing, no framework and no build step. The whole app is static
 * files plus IndexedDB — open it from a local server and it works with
 * networking disabled. When serve.py keeps progress on the computer (so a
 * phone and the PC share it), js/db.js reads and writes it there instead.
 */

import { el, clear, toast } from './util.js';
import { prefetchBank, seedBank } from './bank.js';
import { initStorage, isShared, refreshLessons } from './db.js';
import { getCalculator } from './calculator.js';
import { closeReference } from './reference.js';
import { renderModes, renderSetup } from './views/home.js';
import { renderToday } from './views/today.js';
import { renderReview } from './views/review.js';
import { renderSkills, renderSkill } from './views/skills.js';
import { dueCount, getTestDate, loadDeck, setTestDate } from './srs.js';
import { renderPractice } from './views/practice.js';
import { renderResults } from './views/results.js';
import { renderProgress } from './views/progress.js';
import { renderGuide } from './views/guide.js';
import { renderLessons, renderLesson, knownNow } from './views/learn.js';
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
const moreBtn = document.getElementById('moreBtn');
const moreSheet = document.getElementById('moreSheet');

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
      const n = await dueCount(Date.now(), await knownNow());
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
  // The phone browser's own bar takes the colour of the top bar.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#23262a' : '#fcfdfb');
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
  { pattern: /^#\/setup\/(topic|module|full|adaptive|check)$/, nav: 'practice', handler: (m) => renderSetup(ctx, m[1]) },
  { pattern: /^#\/practice\/([\w-]+)$/, handler: (m) => renderPractice(ctx, m[1]) },
  { pattern: /^#\/results\/([\w-]+)$/, handler: (m) => renderResults(ctx, m[1]) },
  { pattern: /^#\/progress$/, nav: 'progress', handler: () => renderProgress(ctx) },
  { pattern: /^#\/guide$/, nav: 'guide', handler: () => renderGuide(ctx) },
];

let routing = false;
let rerouteQueued = false;

function markNav(key) {
  const scrolls = appnav.scrollWidth > appnav.clientWidth + 1;
  for (const link of appnav.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === key) {
      link.setAttribute('aria-current', 'page');
      // On narrow screens the nav scrolls sideways; keep the current link in sight.
      if (scrolls) link.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else link.removeAttribute('aria-current');
  }
  // On a phone these pages live under More, so More shows as the current tab.
  moreBtn.classList.toggle('is-current', MORE_LINKS.some((item) => item.nav === key));
}

/* ------------------------------------------------- More (phone tab bar) */

const MORE_LINKS = [
  { href: '#/skills', nav: 'skills', label: 'Skills', hint: 'Every skill, and how sure you are on each' },
  { href: '#/progress', nav: 'progress', label: 'Progress', hint: 'Scores, history, export and reset' },
  { href: '#/guide', nav: 'guide', label: 'Strategy guide', hint: 'Timing, guessing and the usual traps' },
];
let moreReturnFocus = true;

function isoDate(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function openMore() {
  const current = appnav.querySelector('[aria-current="page"]')?.dataset.nav;
  let testDate = null;
  try { testDate = await getTestDate(); } catch { /* shown empty; saving reports the problem */ }

  const dateInput = el('input', { class: 'input', type: 'date', id: 'moreDate', min: isoDate(Date.now()) });
  if (testDate && testDate >= new Date().setHours(0, 0, 0, 0)) dateInput.value = isoDate(testDate);
  const saveDate = async () => {
    if (!dateInput.value) { dateInput.focus(); return; }
    const [y, m, d] = dateInput.value.split('-').map(Number);
    try {
      await setTestDate(new Date(y, m - 1, d).getTime());
    } catch (error) {
      toast(error.message || String(error), 6000);
      return;
    }
    toast('Test date saved.');
    closeMore();
    if (/^#?\/?$/.test(window.location.hash)) route();
  };

  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const themeSwitch = el('button', {
    class: 'themeswitch', type: 'button', role: 'switch', id: 'moreTheme',
    'aria-checked': String(dark), 'aria-labelledby': 'moreThemeLabel',
    onclick: () => {
      const next = themeSwitch.getAttribute('aria-checked') !== 'true';
      applyTheme(next ? 'dark' : 'light');
      themeSwitch.setAttribute('aria-checked', String(next));
    },
  });

  const panel = el('div', { class: 'moresheet__panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'moreTitle' },
    el('div', { class: 'moresheet__head' },
      el('h2', { id: 'moreTitle', text: 'More' }),
      el('button', { class: 'btn btn--ghost btn--sm', type: 'button', onclick: () => closeMore() }, 'Close')),
    el('ul', { class: 'moresheet__links' }, MORE_LINKS.map((item) => el('li', {},
      el('a', {
        href: item.href,
        'aria-current': item.nav === current ? 'page' : null,
        onclick: () => { moreReturnFocus = false; },
      }, item.label, el('small', { text: item.hint }))))),
    el('div', { class: 'moresheet__row' },
      el('label', { class: 'moresheet__label', for: 'moreDate' }, 'Test date',
        el('small', { text: 'Reviews are spaced to finish before it.' })),
      el('div', { class: 'moresheet__date' },
        dateInput,
        el('button', { class: 'btn btn--sm', type: 'button', onclick: saveDate }, 'Save'))),
    el('div', { class: 'moresheet__row' },
      el('span', { class: 'moresheet__label', id: 'moreThemeLabel', text: 'Dark mode' }),
      themeSwitch));

  moreSheet.replaceChildren(el('div', { class: 'moresheet__scrim', onclick: () => closeMore() }), panel);
  moreSheet.hidden = false;
  moreBtn.setAttribute('aria-expanded', 'true');
  moreReturnFocus = true;
  panel.querySelector('a')?.focus({ preventScroll: true });
}

function closeMore() {
  if (moreSheet.hidden) return;
  moreSheet.hidden = true;
  moreSheet.replaceChildren();
  moreBtn.setAttribute('aria-expanded', 'false');
  if (moreReturnFocus) moreBtn.focus({ preventScroll: true });
}

function initMore() {
  moreBtn.addEventListener('click', () => (moreSheet.hidden ? openMore() : closeMore()));
  moreSheet.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { event.stopPropagation(); closeMore(); return; }
    if (event.key !== 'Tab') return;
    // Keep Tab inside the sheet while it is open.
    const items = [...moreSheet.querySelectorAll('a, button, input')];
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  window.addEventListener('hashchange', () => closeMore());
  // Widen the window past phone size and the More button disappears; so does the sheet.
  window.matchMedia('(max-width: 620px)').addEventListener?.('change', (event) => {
    if (!event.matches) { moreReturnFocus = false; closeMore(); }
  });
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

function showStorageError(error) {
  ctx.setView(el('div', { class: 'page' },
    el('h1', { text: 'Could not load your progress' }),
    el('p', { class: 'lede', text: error.message || String(error) }),
    el('p', { text: 'Your progress is kept on the computer that runs serve.py. Check that it is on and serve.py is running, then try again.' }),
    el('button', { class: 'btn btn--primary', type: 'button', onclick: () => window.location.reload() }, 'Try again')));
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
  // Both files are needed on every page, so fetch them while storage opens.
  prefetchBank();
  loadDeck();

  initTheme();
  initTutor();
  initMore();
  fitTopbar();

  brandBtn.addEventListener('click', () => { window.location.hash = '#/'; });
  window.addEventListener('hashchange', route);

  showLoading('Loading your progress…');

  // Shared progress first: the bank's seeding reads this browser's own meta.
  try {
    const storage = await initStorage();
    if (storage.copied) toast('Your progress is now saved on this computer, so your other devices see it too.', 6000);
    if (storage.problem) {
      toast('Your progress is saved in this browser only. The computer shares it at localhost or its '
        + `Tailscale address, not this one (${storage.problem})`, 8000);
    }
  } catch (error) {
    console.error(error);
    showStorageError(error);
    return;
  }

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

  // Coming back to the app after using it on another device: pick up what
  // changed there. Pages mid-task (a quiz, a lesson, a review deck) are left alone.
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || !isShared()) return;
    try { await refreshLessons(); } catch { return; }
    if (/^(#?\/?|#\/(modes|learn|skills|progress))$/.test(window.location.hash)) route();
    else ctx.refreshBadge();
  });
}

// Warn before leaving mid-module; answers are saved, but the timer is not.
window.addEventListener('beforeunload', (event) => {
  if (!/^#\/practice\//.test(window.location.hash)) return;
  event.preventDefault();
  event.returnValue = '';
});

start();
