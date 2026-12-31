/**
 * The tutor: a chat panel that can see what the student is looking at.
 *
 * Each message carries a description of the screen built here: the page, the
 * question on it (from the question's own data), what the student picked or
 * crossed out, the timer, the calculator, other visible text, and the figures
 * as images. With "Share my screen" on, a screenshot of the tab goes too.
 *
 * Until the app has shown a question's answer, the description leaves the key
 * and explanation out, and the server checks every reply for giveaways (see
 * tutor.py). The browser only ever talks to this app's own server.
 */

import { el, clear, LETTERS } from './util.js';
import { renderRich } from './mathtext.js';
import { paneInfo, stimulusQuestion } from './tutor-context.js';
import { cardOnScreen } from './cardquiz.js';
import { getCalculator } from './calculator.js';

const MAX_TURNS = 20;
const MAX_PAGE_TEXT = 14000;
const MAX_FIGURES = 4;

const SUGGESTIONS = [
  ['Give me a hint', 'Give me a hint for this one, without telling me the answer.'],
  ['Explain the idea', 'What idea or skill is this question testing? Explain it simply.'],
  ['Check my thinking', 'Here is how I am thinking about it: '],
];

const PAGES = [
  [/^#\/?$/, 'Home'],
  [/^#\/modes/, 'Choosing a practice mode'],
  [/^#\/review\/./, 'Flashcard review, one deck'],
  [/^#\/review/, 'Flashcard review'],
  [/^#\/learn\/./, 'Math lesson'],
  [/^#\/learn/, 'List of Math lessons'],
  [/^#\/skills\/./, 'Skill page'],
  [/^#\/skills/, 'List of skills'],
  [/^#\/setup\/topic/, 'Setting up topic practice'],
  [/^#\/setup\/module/, 'Setting up a single timed module'],
  [/^#\/setup\/full/, 'Setting up a full practice test'],
  [/^#\/setup\/adaptive/, 'Setting up an adaptive practice test'],
  [/^#\/practice\//, 'Practice session'],
  [/^#\/results\//, 'Results and answer review'],
  [/^#\/progress/, 'Progress'],
  [/^#\/guide/, 'Guide to the Digital SAT'],
];

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'svg', 'BUTTON', 'INPUT', 'TEXTAREA', 'SELECT', 'CANVAS', 'VIDEO', 'IFRAME']);
const BLOCK_TAGS = new Set(['P', 'DIV', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'MAIN', 'ASIDE', 'NAV', 'UL', 'OL', 'LI',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'TABLE', 'TR', 'BLOCKQUOTE', 'FIGURE', 'FIGCAPTION', 'DETAILS', 'SUMMARY', 'FORM', 'LABEL', 'DL', 'DT', 'DD', 'PRE', 'HR']);

/* ------------------------------------------------------------------ state */

const threads = new Map();
let current = null;
let status = null;
let panel = null;
let ui = {};
let active = null; // the AbortController of the reply being written
let share = null; // { stream, video }

function thread(key, label) {
  if (!threads.has(key)) threads.set(key, { key, label, messages: [] });
  const t = threads.get(key);
  t.label = label;
  return t;
}

/* ---------------------------------------------------------- the screen */

function isRendered(node) {
  return node.getClientRects().length > 0;
}

function inViewport(node) {
  const r = node.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
}

function pageName() {
  const hash = window.location.hash || '#/';
  const hit = PAGES.find(([re]) => re.test(hash));
  return hit ? hit[1] : 'A page of the app';
}

function textOf(node) {
  return (node?.textContent || '').replace(/\s+/g, ' ').trim();
}

/** A row of separate controls, kept apart ("0 of 27 answered | Question 1 of 27 | Next"). */
function partsOf(node) {
  return (node?.innerText || '').split('\n').map((s) => s.trim()).filter(Boolean).join(' | ');
}

/** The question panes the student can see, with what the tutor may know about each. */
function panesOnScreen(view) {
  return [...view.querySelectorAll('[data-tutor-pane]')]
    .filter(isRendered)
    .map((node) => {
      const info = paneInfo(node);
      return info ? { node, info, revealed: Boolean(info.revealed()) } : null;
    })
    .filter(Boolean);
}

/** One conversation per question in a practice session or lesson; one per page elsewhere. */
function threadFor(view) {
  const hash = window.location.hash || '#/';
  const questions = panesOnScreen(view).filter((p) => p.info.kind === 'question');
  if (/^#\/(practice|learn)\//.test(hash) && questions.length === 1) {
    const { node, info } = questions[0];
    const num = textOf(node.querySelector('.qhead__num'));
    const label = [num ? `Question ${num}` : 'This question', info.question.domain].filter(Boolean).join(', ');
    return thread(`${hash}|${info.question.id}`, label);
  }
  return thread(hash, pageName());
}

function tableText(table) {
  if (!table) return '';
  const rows = [table.headers, ...table.rows].map((row) => row.map(String).join(' | '));
  return `${table.caption ? `Table: ${table.caption}\n` : 'Table:\n'}${rows.join('\n')}`;
}

/** Describes one question from its data; the key and explanation only once they are shown. */
function describeQuestion({ node, info, revealed }, figureNumber) {
  const q = info.question;
  const num = textOf(node.querySelector('.qhead__num'));
  const out = [];
  out.push(`=== ${info.kind === 'example' ? 'Worked example' : `Question ${num || ''}`.trim()}: ${revealed ? 'ANSWER SHOWN' : 'ANSWER HIDDEN'} ===`);
  out.push([
    q.section === 'math' ? 'Section: Math' : 'Section: Reading and Writing',
    q.domain && `Domain: ${q.domain}`,
    q.skill && `Skill: ${q.skill}`,
    q.difficulty && `Difficulty: ${q.difficulty}`,
    `Format: ${q.format === 'spr' ? 'student-produced response (grid-in)' : 'multiple choice'}`,
  ].filter(Boolean).join('. '));
  if (q.stimulusNote) out.push(`Note above the text: ${q.stimulusNote}`);
  if (q.stimulus) out.push(`Text:\n${q.stimulus}`);
  if (q.table) out.push(tableText(q.table));
  if (q.figure) {
    const fig = figureNumber(q);
    const alt = q.figure.alt ? ` Description: ${q.figure.alt}` : '';
    out.push(fig ? `Figure: attached as Figure ${fig}.${alt}` : `Figure: not attached.${alt}`);
  }
  out.push(`Question: ${q.prompt}`);

  if (q.format === 'spr') {
    const typed = node.querySelector('.spr__input')?.value?.trim();
    out.push(typed ? `Student's entry so far: ${typed}` : "Student's entry so far: nothing typed");
    const preview = textOf(node.querySelector('.spr__preview'));
    if (preview) out.push(`The app shows under the box: ${preview}`);
  } else if (info.kind === 'question') {
    const buttons = [...node.querySelectorAll('.choice')];
    out.push('Choices:');
    q.choices.forEach((choice, i) => {
      const b = buttons[i];
      const marks = [];
      if (b?.getAttribute('aria-checked') === 'true') marks.push("student's pick");
      if (b?.classList.contains('is-struck')) marks.push('crossed out by the student');
      out.push(`${LETTERS[i]}) ${choice}${marks.length ? `   [${marks.join(', ')}]` : ''}`);
    });
    const picked = buttons.findIndex((b) => b.getAttribute('aria-checked') === 'true');
    out.push(picked >= 0 ? `Student's current pick: ${LETTERS[picked]}` : "Student's current pick: none yet");
  } else {
    out.push('Choices:');
    q.choices.forEach((choice, i) => out.push(`${LETTERS[i]}) ${choice}`));
  }
  if (node.querySelector('.flagbtn[aria-pressed="true"]')) out.push('The student marked this question for review.');

  if (info.kind === 'example') {
    // The list being revealed; a folded by-hand method is not part of the count.
    const steps = [...(node.querySelector('.steps--main') || node.querySelector('.steps'))?.children ?? []];
    const shown = steps.filter((li) => !li.hidden).length;
    out.push(`Steps shown so far: ${shown} of ${steps.length} (the page text below has them).`);
  }

  if (revealed) {
    if (q.format === 'spr') {
      const accepted = q.acceptedAnswers?.length ? q.acceptedAnswers.join(', ') : String(q.answerValue);
      out.push(`Correct answer (shown to the student): ${accepted}`);
    } else {
      out.push(`Correct answer (shown to the student): ${LETTERS[q.answer]}`);
    }
    if (q.answerNote) out.push(`Answer note: ${q.answerNote}`);
    if (q.explanation) out.push(`Explanation (shown): ${q.explanation}`);
    if (Array.isArray(q.distractorNotes) && q.distractorNotes.length) {
      out.push('Choice by choice (shown):');
      q.distractorNotes.forEach((note, i) => out.push(`${LETTERS[i]}) ${note}`));
    }
    if (q.steps?.desmos?.length) out.push(`Steps with Desmos:\n${q.steps.desmos.map((s, i) => `${i + 1}. ${s}`).join('\n')}`);
    if (q.steps?.hand?.length) out.push(`Steps by hand:\n${q.steps.hand.map((s, i) => `${i + 1}. ${s}`).join('\n')}`);
  }
  return out.join('\n');
}

/**
 * The visible text of a part of the page, with maths as $LaTeX$.
 * Hidden steps, closed sections and the panes described separately are left out.
 */
function pageText(root, { skip, figureLabel }) {
  let out = '';
  const push = (s) => { out += s; };
  const newline = () => { if (out && !out.endsWith('\n')) out += '\n'; };

  const visit = (node) => {
    if (out.length > MAX_PAGE_TEXT) return;
    if (node.nodeType === Node.TEXT_NODE) {
      const t = node.nodeValue.replace(/\s+/g, ' ');
      if (t.trim()) push(out.endsWith('\n') ? t.trimStart() : t);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const elmt = /** @type {Element} */ (node);
    if (skip(elmt)) return;
    if (elmt.hidden || elmt.getAttribute('aria-hidden') === 'true') return;
    if (SKIP_TAGS.has(elmt.tagName)) return;
    const style = getComputedStyle(elmt);
    if (style.display === 'none' || style.visibility === 'hidden') return;

    if (elmt.hasAttribute('data-tex')) {
      push(` $${elmt.getAttribute('data-tex')}$ `);
      return;
    }
    if (elmt.matches('figure.figure-wrap')) {
      newline();
      push(`${figureLabel(elmt)}\n`);
      return;
    }
    if (elmt.getAttribute('data-tutor-pane') === 'example') {
      const info = paneInfo(elmt);
      newline();
      push(info?.revealed()
        ? '[Worked example, all steps shown: ANSWER SHOWN]\n'
        : '[Worked example, more steps still hidden: ANSWER HIDDEN. Coach; do not finish it for the student.]\n');
    }

    const block = BLOCK_TAGS.has(elmt.tagName);
    if (block) newline();
    if (/^H[1-6]$/.test(elmt.tagName)) push('# ');
    if (elmt.tagName === 'LI') push('- ');
    if (elmt.tagName === 'BR') { push('\n'); return; }
    if (elmt.tagName === 'TD' || elmt.tagName === 'TH') push(' | ');

    if (elmt.tagName === 'DETAILS' && !elmt.open) {
      const summary = elmt.querySelector(':scope > summary');
      if (summary) visit(summary);
      push(' (collapsed)');
      newline();
      return;
    }
    for (const child of elmt.childNodes) visit(child);
    if (elmt.classList.contains('is-key')) push('  [the key, shown]');
    if (block) newline();
  };

  visit(root);
  out = out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return out.length > MAX_PAGE_TEXT ? `${out.slice(0, MAX_PAGE_TEXT)}\n(page text cut off here)` : out;
}

const SVG_PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin',
  'stroke-opacity', 'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline',
  'visibility', 'paint-order'];

/** A figure's SVG drawn to a PNG, with the page's CSS folded in so it looks as it does on screen. */
async function rasterize(svg) {
  const rect = svg.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const clone = svg.cloneNode(true);
  const srcNodes = [svg, ...svg.querySelectorAll('*')];
  const dstNodes = [clone, ...clone.querySelectorAll('*')];
  srcNodes.forEach((src, i) => {
    const cs = getComputedStyle(src);
    const dst = dstNodes[i];
    if (!dst) return;
    dst.setAttribute('style', SVG_PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';'));
  });
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(rect.width));
  clone.setAttribute('height', String(rect.height));

  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
  await img.decode();
  const scale = Math.min(2, 1000 / rect.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(rect.width * scale);
  canvas.height = Math.round(rect.height * scale);
  const g = canvas.getContext('2d');
  g.fillStyle = getComputedStyle(svg.closest('.figure-wrap') || document.body).backgroundColor;
  if (g.fillStyle === 'rgba(0, 0, 0, 0)' || g.fillStyle === '#000000') g.fillStyle = getComputedStyle(document.body).backgroundColor;
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png').split(',')[1];
}

async function screenshot() {
  if (!share) return null;
  const { video } = share;
  if (!video.videoWidth) return null;
  const scale = Math.min(1, 1600 / video.videoWidth);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82).split(',')[1];
}

function calculatorLine() {
  const calc = getCalculator();
  if (!calc.isOpen) return null;
  if (calc.showingDesmos) {
    return share
      ? 'Calculator: the Desmos graphing calculator is open (see the screenshot).'
      : 'Calculator: the Desmos graphing calculator is open. The app cannot read what is typed in Desmos; ask the student, or suggest turning on "Share my screen".';
  }
  if (calc.tab === 'graph') {
    const exprs = (calc.exprs || []).filter((x) => String(x).trim());
    return `Calculator: the built-in graphing calculator is open. Expressions: ${exprs.length ? exprs.join('; ') : 'none yet'}.`;
  }
  const recent = (calc.history || []).slice(0, 5).map((h) => `${h.expr} = ${h.result}`);
  return `Calculator: the built-in scientific calculator is open. Recent: ${recent.length ? recent.join('; ') : 'nothing yet'}.`;
}

/** What goes with a message: the screen as text, figures and a screenshot as images, and what the server must guard. */
export async function snapshot() {
  const view = document.getElementById('view');
  const lines = [`Page: ${pageName()}`];
  const ctxText = textOf(document.getElementById('topbarCtx'));
  if (ctxText) lines.push(`Header: ${ctxText}`);
  const timer = document.querySelector('#topbarCenter .timer');
  if (timer && isRendered(timer)) lines.push(`Timer: ${textOf(timer.querySelector('.timer__time'))} left in this module`);
  const bottom = document.getElementById('bottombar');
  if (bottom && !bottom.hidden && partsOf(bottom)) lines.push(`Bottom bar: ${partsOf(bottom)}`);
  const calc = calculatorLine();
  if (calc) lines.push(calc);
  const ref = document.getElementById('refHost');
  if (ref && !ref.hidden) lines.push('The Math reference sheet is open.');

  const panes = panesOnScreen(view);
  const questions = panes.filter((p) => p.info.kind === 'question');
  const describedQuestions = new Set(questions.map((p) => p.info.question));

  // Figures: the ones in view first, then others on the page.
  const figures = [...view.querySelectorAll('figure.figure-wrap')].filter(isRendered);
  figures.sort((a, b) => Number(inViewport(b)) - Number(inViewport(a)));
  const attached = figures.slice(0, MAX_FIGURES)
    .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  const images = [];
  const figureNo = new Map();
  for (const fig of attached) {
    const svg = fig.querySelector('svg');
    try {
      const data = svg ? await rasterize(svg) : null;
      if (!data) continue;
      figureNo.set(fig, images.length + 1);
      const alt = svg.getAttribute('aria-label') || textOf(fig.querySelector('figcaption'));
      images.push({ label: `Figure ${images.length + 1}${alt ? ` (${alt.slice(0, 200)})` : ''}`, media_type: 'image/png', data });
    } catch { /* a figure that won't draw is still described in words */ }
  }
  const figureLabel = (fig) => {
    const alt = fig.querySelector('svg')?.getAttribute('aria-label') || textOf(fig.querySelector('figcaption'));
    const n = figureNo.get(fig);
    return n ? `[Figure ${n}, attached as an image${alt ? `: ${alt}` : ''}]` : `[Figure, not attached${alt ? `: ${alt}` : ''}]`;
  };
  const figureForQuestion = (q) => {
    for (const [fig, n] of figureNo) {
      const stim = fig.closest('[data-tutor-stimulus]');
      if (stim && stimulusQuestion(stim) === q) return n;
    }
    return null;
  };

  const inView = questions.filter((p) => inViewport(p.node));
  const shownQuestions = (inView.length ? inView : questions).slice(0, 3);
  for (const pane of shownQuestions) lines.push('', describeQuestion(pane, figureForQuestion));
  if (questions.length > shownQuestions.length) {
    lines.push(`(${questions.length - shownQuestions.length} more open questions on this page are not described.)`);
  }
  for (const pane of panes.filter((p) => p.info.kind === 'example')) {
    if (!pane.revealed) lines.push('', describeQuestion(pane, figureForQuestion));
  }

  // Flashcards are four-choice questions too; until one is answered its key stays hidden.
  const openCards = [...view.querySelectorAll('.cardq')]
    .filter((node) => isRendered(node) && cardOnScreen(node))
    .map((node) => ({ node, card: cardOnScreen(node) }));
  const cardsInView = openCards.filter((c) => inViewport(c.node));
  const describedCards = (cardsInView.length ? cardsInView : openCards).slice(0, 3);
  for (const { card } of describedCards) {
    lines.push('', `Flashcard question, not answered yet (ANSWER HIDDEN): ${card.front}`,
      ...card.choices.map((text, i) => `${LETTERS[i]}) ${text}`));
  }
  if (openCards.length > describedCards.length) {
    lines.push(`(${openCards.length - describedCards.length} more unanswered flashcard questions on this page are not described.)`);
  }

  const text = pageText(view, {
    figureLabel,
    skip: (node) => (node.hasAttribute('data-tutor-pane') && node.getAttribute('data-tutor-pane') === 'question')
      || (node.hasAttribute('data-tutor-stimulus') && describedQuestions.has(stimulusQuestion(node)))
      || describedCards.some((c) => c.node === node),
  });
  if (text) lines.push('', 'Other text on the page:', text);

  const shot = await screenshot();
  if (shot) images.push({ label: 'Screenshot of the browser tab right now', media_type: 'image/jpeg', data: shot });

  // The server's giveaway check needs the values it must not let through. They never go to the model.
  const hiddenPanes = panes.filter((p) => !p.revealed);
  const guard = {
    hidden: hiddenPanes.length > 0 || openCards.length > 0,
    questions: [...hiddenPanes.map(({ node, info }) => {
      const q = info.question;
      if (q.format === 'spr') {
        return {
          format: 'spr',
          answers: [...(q.acceptedAnswers || []), String(q.answerValue ?? '')].filter(Boolean),
          typed: node.querySelector('.spr__input')?.value || '',
        };
      }
      return { format: 'mc', choices: q.choices.map(String) };
    }), ...openCards.map(({ card }) => ({ format: 'mc', choices: card.choices.map(String) }))],
  };

  return { screen: lines.join('\n'), images, guard };
}

/* ---------------------------------------------------------- formatting */

function inline(text) {
  const frag = document.createDocumentFragment();
  text.split(/\*\*(.+?)\*\*/g).forEach((part, i) => {
    if (!part) return;
    if (i % 2) frag.appendChild(el('strong', {}, renderRich(part)));
    else frag.appendChild(renderRich(part));
  });
  return frag;
}

/** Paragraphs, "- " lists and "1. " lists, with **bold** and $maths$. */
function formatReply(text) {
  const frag = document.createDocumentFragment();
  let list = null;
  for (const block of text.split(/\n{2,}/)) {
    const lines = block.split('\n');
    let para = [];
    const flush = () => {
      if (para.length) frag.appendChild(el('p', {}, inline(para.join(' '))));
      para = [];
    };
    for (const line of lines) {
      const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
      const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
      if (bullet || numbered) {
        flush();
        const tag = bullet ? 'ul' : 'ol';
        if (!list || list.tagName.toLowerCase() !== tag) {
          list = el(tag, {});
          if (numbered && numbered[1] !== '1') list.setAttribute('start', numbered[1]);
          frag.appendChild(list);
        }
        list.appendChild(el('li', {}, inline(bullet ? bullet[1] : numbered[2])));
      } else if (line.trim()) {
        list = null;
        para.push(line.trim());
      }
    }
    flush();
    if (!lines.some((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l))) list = null;
  }
  return frag;
}

/* ------------------------------------------------------------- the panel */

function renderMessage(msg) {
  const node = msg.node || el('div', { class: `tmsg tmsg--${msg.role}` });
  msg.node = node;
  clear(node);
  if (msg.role === 'user') {
    node.appendChild(el('p', { text: msg.text }));
    return node;
  }
  if (msg.text) node.appendChild(formatReply(msg.text));
  if (msg.pending && !msg.text) node.appendChild(el('p', { class: 'tmsg__wait', text: 'Thinking…' }));
  if (msg.stopped) node.appendChild(el('p', { class: 'tmsg__note', text: 'Stopped.' }));
  if (msg.error) node.appendChild(el('p', { class: 'tmsg__error', text: msg.error }));
  return node;
}

function renderLog() {
  clear(ui.log);
  const t = current;
  if (!t || !t.messages.length) {
    ui.log.appendChild(el('div', { class: 'tutor__empty' },
      el('p', { text: 'Ask about whatever is on your screen. I can see the question, your choices, the timer and any figures.' }),
      el('p', { text: "Before you submit an answer I'll give hints and check your steps, but I won't tell you the answer." }),
      el('div', { class: 'tutor__suggest' }, SUGGESTIONS.map(([label, text]) => el('button', {
        class: 'btn btn--sm', type: 'button',
        onclick: () => {
          ui.input.value = text;
          ui.input.focus();
          if (!text.endsWith(': ')) submit();
        },
      }, label)))));
    return;
  }
  for (const msg of t.messages) ui.log.appendChild(renderMessage(msg));
  ui.log.scrollTop = ui.log.scrollHeight;
}

function setBusy(on) {
  ui.send.hidden = on;
  ui.stop.hidden = !on;
}

function updateContext() {
  if (!panel) return;
  const view = document.getElementById('view');
  const next = threadFor(view);
  ui.ctx.textContent = `Looking at: ${next.label}`;
  if (next !== current) {
    for (const msg of current?.messages || []) msg.node = null;
    current = next;
    renderLog();
  }
}

async function loadStatus() {
  try {
    const res = await fetch('/api/tutor/status', { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(String(res.status));
    status = await res.json();
  } catch {
    status = { ok: false };
  }
  renderSetup();
}

function keyForm(intro) {
  const input = el('input', {
    type: 'password', class: 'tutor__keyinput', autocomplete: 'off', spellcheck: 'false',
    placeholder: 'sk-ant-…', 'aria-label': 'Anthropic API key',
  });
  const msg = el('p', { class: 'tutor__keymsg', role: 'status' });
  const save = el('button', { class: 'btn btn--primary btn--sm', type: 'submit' }, 'Save key');
  const form = el('form', { class: 'tutor__keyform' },
    el('p', { text: intro }),
    input,
    el('div', { class: 'row' }, save),
    msg);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const key = input.value.trim();
    if (!key) return;
    save.disabled = true;
    msg.textContent = 'Checking the key with Anthropic…';
    try {
      const res = await fetch('/api/tutor/key', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `The server answered ${res.status}.`);
      input.value = '';
      await loadStatus();
    } catch (error) {
      msg.textContent = error.message;
      save.disabled = false;
    }
  });
  return form;
}

function renderSetup() {
  clear(ui.setup);
  clear(ui.keyInfo);
  const ready = status?.ok && status.ready;
  ui.setup.hidden = Boolean(ready);
  ui.compose.hidden = !ready;
  ui.keyInfo.hidden = !(status?.ok && status.key);

  if (!status?.ok) {
    ui.setup.append(
      el('p', { text: 'The tutor works through the app\'s own server. Start it from the project folder:' }),
      el('pre', {}, el('code', { text: 'python serve.py' })),
      el('p', { text: 'then open http://localhost:8000.' }));
    return;
  }
  if (!status.sdk) {
    ui.setup.append(
      el('p', { text: 'One-time setup: the tutor needs Anthropic\'s Python package. In the project folder, run:' }),
      el('pre', {}, el('code', { text: 'py -3.12 -m venv .venv\n.venv\\Scripts\\python -m pip install anthropic' })),
      el('p', { text: 'On macOS or Linux the second line is .venv/bin/python -m pip install anthropic. Then restart python serve.py.' }),
      el('button', { class: 'btn btn--sm', type: 'button', onclick: loadStatus }, 'Check again'));
    return;
  }
  if (!status.key && !status.fake) {
    ui.setup.append(keyForm(`Paste your Anthropic API key. It is saved on this computer in ${status.keyFile}, outside the project, and only the app's local server reads it. Each message costs about 1 to 2 cents.`));
    return;
  }

  if (status.key) {
    const where = status.key === 'env' ? 'from the ANTHROPIC_API_KEY environment variable' : `saved in ${status.keyFile}`;
    const details = el('details', { class: 'tutor__keydetails' },
      el('summary', { text: 'API key' }),
      el('p', { class: 'small', text: `Using the key ${where}. Model: Claude Sonnet 5.5.` }));
    if (status.key === 'file') {
      const replaceHost = el('div', {});
      details.append(el('div', { class: 'row' },
        el('button', {
          class: 'btn btn--sm', type: 'button',
          onclick: () => replaceHost.replaceChildren(keyForm('Paste the new key.')),
        }, 'Replace key'),
        el('button', {
          class: 'btn btn--sm', type: 'button',
          onclick: async () => {
            await fetch('/api/tutor/key', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: '{}' });
            await loadStatus();
          },
        }, 'Remove key')), replaceHost);
    }
    ui.keyInfo.appendChild(details);
  }
}

async function submit() {
  const text = ui.input.value.trim();
  if (!text || active) return;
  ui.input.value = '';
  autoGrow();
  const t = current;
  const history = t.messages
    .filter((m) => m.text && !m.pending)
    .map((m) => ({ role: m.role, text: m.text }))
    .slice(-MAX_TURNS * 2);
  const ask = { role: 'user', text };
  const reply = { role: 'assistant', text: '', pending: true };
  t.messages.push(ask, reply);
  if (t === current) {
    if (t.messages.length === 2) clear(ui.log);
    ui.log.append(renderMessage(ask), renderMessage(reply));
    ui.log.scrollTop = ui.log.scrollHeight;
  }

  const controller = new AbortController();
  active = controller;
  setBusy(true);
  let frame = 0;
  const redraw = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (reply.node && t === current) {
        renderMessage(reply);
        ui.log.scrollTop = ui.log.scrollHeight;
      }
    });
  };

  try {
    const shot = await snapshot();
    const res = await fetch('/api/tutor/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, history, ...shot }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || `The server answered ${res.status}.`);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let cut;
      while ((cut = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, cut).trim();
        buffer = buffer.slice(cut + 1);
        if (!line) continue;
        const event = JSON.parse(line);
        if (event.t === 'text') reply.text += event.v;
        else if (event.t === 'reset') reply.text = '';
        else if (event.t === 'error') reply.error = event.message;
        redraw();
      }
    }
  } catch (error) {
    if (error.name === 'AbortError') reply.stopped = true;
    else reply.error = error.message === 'Failed to fetch'
      ? 'Couldn\'t reach the app\'s server. Is python serve.py still running?'
      : error.message;
  } finally {
    reply.pending = false;
    active = null;
    setBusy(false);
    if (frame) cancelAnimationFrame(frame);
    if (reply.node && t === current) {
      renderMessage(reply);
      ui.log.scrollTop = ui.log.scrollHeight;
    }
  }
}

function autoGrow() {
  ui.input.style.height = 'auto';
  ui.input.style.height = `${Math.min(ui.input.scrollHeight, 160)}px`;
}

async function startShare(toggle) {
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: 'browser' },
      audio: false,
      preferCurrentTab: true,
      selfBrowserSurface: 'include',
      surfaceSwitching: 'exclude',
    });
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    share = { stream, video };
    stream.getVideoTracks()[0]?.addEventListener('ended', () => stopShare(toggle));
    ui.shareNote.textContent = 'Each message now includes a screenshot of the shared tab.';
  } catch {
    toggle.checked = false;
    ui.shareNote.textContent = 'Screen sharing was not started.';
  }
}

function stopShare(toggle) {
  share?.stream.getTracks().forEach((track) => track.stop());
  share = null;
  toggle.checked = false;
  ui.shareNote.textContent = '';
}

function build() {
  const close = el('button', {
    class: 'iconbtn', type: 'button', 'aria-label': 'Close the tutor', title: 'Close (Esc)',
    onclick: () => toggle(false),
  }, el('span', { 'aria-hidden': 'true', text: '×' }));

  ui.ctx = el('p', { class: 'tutor__ctx' });
  ui.setup = el('div', { class: 'tutor__setup' });
  ui.log = el('div', { class: 'tutor__log', 'aria-live': 'polite' });
  ui.input = el('textarea', {
    class: 'tutor__input', rows: '2', placeholder: 'Ask about what is on your screen',
    'aria-label': 'Message to the tutor',
  });
  ui.send = el('button', { class: 'btn btn--primary btn--sm', type: 'submit' }, 'Send');
  ui.stop = el('button', { class: 'btn btn--sm', type: 'button', hidden: true, onclick: () => active?.abort() }, 'Stop');
  const shareToggle = el('input', { type: 'checkbox' });
  shareToggle.addEventListener('change', () => (shareToggle.checked ? startShare(shareToggle) : stopShare(shareToggle)));
  ui.shareNote = el('span', { class: 'tutor__sharenote small muted', 'aria-live': 'polite' });
  const canShare = Boolean(navigator.mediaDevices?.getDisplayMedia);
  const newChat = el('button', {
    class: 'btn btn--ghost btn--sm', type: 'button', title: 'Start this conversation over',
    onclick: () => {
      if (active || !current) return;
      current.messages = [];
      renderLog();
    },
  }, 'Clear chat');

  ui.compose = el('form', { class: 'tutor__compose' },
    ui.input,
    el('div', { class: 'tutor__bar' },
      canShare ? el('label', { class: 'switch', title: 'Lets the tutor see the tab, Desmos included' }, shareToggle, el('span', { text: 'Share my screen' })) : el('span'),
      el('span', { class: 'tutor__spacer' }),
      newChat, ui.stop, ui.send),
    ui.shareNote);
  ui.compose.addEventListener('submit', (event) => { event.preventDefault(); submit(); });
  ui.input.addEventListener('input', autoGrow);
  ui.input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      submit();
    }
  });
  ui.keyInfo = el('div', { class: 'tutor__keyinfo' });

  panel = el('aside', { class: 'tutor', id: 'tutorPanel', 'aria-label': 'Tutor', hidden: true },
    el('div', { class: 'tutor__head' },
      el('h2', { class: 'tutor__title', text: 'Tutor' }),
      close),
    ui.ctx, ui.setup, ui.log, ui.compose, ui.keyInfo);

  // Typing here must not answer questions, cross out choices or close the calculator.
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') toggle(false);
    if (!(event.altKey && event.key.toLowerCase() === 't')) event.stopPropagation();
  });
  document.getElementById('tutorHost').appendChild(panel);
}

let locked = false;

/** Turned on during timed tests: no help, as on test day. */
export function lockTutor(on) {
  if (on && panel && !panel.hidden) toggle(false);
  locked = on;
  document.body.classList.toggle('tutor-locked', on);
}

export function toggle(force) {
  if (locked) return;
  if (!panel) build();
  const open = force ?? panel.hidden;
  panel.hidden = !open;
  document.body.classList.toggle('tutor-open', open);
  const btn = document.getElementById('tutorBtn');
  btn?.setAttribute('aria-expanded', String(open));
  if (open) {
    updateContext();
    loadStatus();
    ui.input.focus({ preventScroll: true });
  } else {
    btn?.focus({ preventScroll: true });
  }
}

/**
 * Opens the panel with a question already typed in, for the student to send
 * or change. It is not sent: each message costs API credit, so that is the
 * student's tap.
 */
export function ask(text) {
  toggle(true);
  ui.input.value = text;
  autoGrow();
  ui.input.focus({ preventScroll: true });
  ui.input.setSelectionRange(text.length, text.length);
}

export function initTutor() {
  const right = document.getElementById('topbarRight');
  const btn = el('button', {
    class: 'btn btn--sm tutor-btn', id: 'tutorBtn', type: 'button',
    'aria-controls': 'tutorPanel', 'aria-expanded': 'false', title: 'Ask the tutor (Alt+T)',
    onclick: () => toggle(),
  }, 'Ask tutor');
  right.insertBefore(btn, document.getElementById('themeBtn'));

  document.addEventListener('keydown', (event) => {
    if (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 't') {
      event.preventDefault();
      toggle();
    }
  });

  let pending = 0;
  new MutationObserver(() => {
    if (!panel || panel.hidden || pending) return;
    pending = setTimeout(() => { pending = 0; updateContext(); }, 150);
  }).observe(document.getElementById('view'), { childList: true, subtree: true });
  window.addEventListener('hashchange', () => setTimeout(updateContext, 0));
}
