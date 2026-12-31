/**
 * The test surface.
 *
 * Drives every practice mode off the session engine: split-pane question
 * display, the module timer, mark-for-review and strikethrough, the question
 * navigator, the end-of-module review screen, the break, and adaptive routing
 * between modules.
 */

import { el, clear, formatClock, formatDuration, confirmDialog, modal, toast, LETTERS } from '../util.js';
import * as session from '../session.js';
import { STAGE } from '../session.js';
import { SECTIONS, PRACTICE_MODES } from '../framework.js';
import { renderStimulus, renderQuestionPane, PHONE_QUERY } from './question.js';
import { Timer, createTimerDisplay } from '../timer.js';
import { getCalculator } from '../calculator.js';
import { openReference } from '../reference.js';
import { lockTutor } from '../tutor.js';
import { knownNow, missNote } from './learn.js';
import { ratingPanel } from './check.js';
import { hasAnswer, isRated } from '../check.js';

export async function renderPractice(ctx, sessionId) {
  const stored = await session.loadSession(sessionId);
  if (!stored) {
    ctx.navigate('#/');
    toast('That practice session no longer exists.');
    return;
  }

  const controller = new PracticeController(ctx, stored);
  ctx.onLeave(() => controller.teardown());
  await controller.start();
}

class PracticeController {
  constructor(ctx, sess) {
    this.ctx = ctx;
    this.session = sess;
    this.timer = null;
    this.timerDisplay = null;
    this.questions = [];
    this.questionShownAt = null;
    this.navPopover = null;
    this.phase = 'question'; // 'question' | 'review' | 'break' | 'route'
    this.onKey = this.onKey.bind(this);
    this.onDocClick = this.onDocClick.bind(this);
    this.positionNav = this.positionNav.bind(this);
  }

  async start() {
    document.addEventListener('keydown', this.onKey);
    document.addEventListener('click', this.onDocClick);

    if (this.session.status === 'complete') {
      this.ctx.navigate(`#/results/${this.session.id}`);
      return;
    }
    lockTutor(Boolean(PRACTICE_MODES[this.session.mode]?.timed || this.checking));
    this.known = await knownNow().catch(() => null);
    await this.enterStage();
  }

  teardown() {
    lockTutor(false);
    this.commitTime();
    this.timer?.stop();
    document.removeEventListener('keydown', this.onKey);
    document.removeEventListener('click', this.onDocClick);
    this.closeNav();
    getCalculator().close();
    this.ctx.setTopbarCenter(null);
    this.ctx.setTopbarExtras(null);
    this.ctx.setBottombar(null);
    this.ctx.setTopbarCtx('');
  }

  /* -------------------------------------------------------------- stages */

  get stage() {
    return session.currentStage(this.session);
  }

  get state() {
    return session.stageState(this.session, this.stage);
  }

  /** "What do I know?": each question also asks how well you knew it. */
  get checking() {
    return this.session.mode === PRACTICE_MODES.check.id;
  }

  /** Answered, and in a check also rated. */
  isDone(question) {
    const response = session.getResponse(this.session, question.id);
    return this.checking ? isRated(response) : hasAnswer(response);
  }

  async enterStage() {
    const stage = this.stage;

    if (!stage) {
      await this.finish();
      return;
    }

    if (stage.kind === STAGE.break) {
      this.phase = 'break';
      this.renderBreak(stage);
      return;
    }

    if (stage.kind === STAGE.route) {
      this.phase = 'route';
      this.renderRoute(stage);
      return;
    }

    this.phase = 'question';
    this.questions = await session.stageQuestions(this.session, stage);

    if (!this.questions.length) {
      toast('That module has no questions — the bank may be too small.');
      this.ctx.navigate('#/');
      return;
    }

    const state = this.state;
    if (state.startedAt === null) state.startedAt = Date.now();

    this.startTimer(stage, state);
    this.renderQuestionView();
  }

  startTimer(stage, state) {
    this.timer?.stop();
    this.timer = null;

    if (!stage.durationMs) {
      this.timerDisplay = null;
      this.ctx.setTopbarCenter(null);
      return;
    }

    this.timerDisplay = createTimerDisplay();
    this.timerDisplay.setHidden(Boolean(this.session.config.hideTimer));

    const hideBtn = el('button', {
      class: 'iconbtn',
      type: 'button',
      title: 'Show or hide the timer',
      'aria-label': 'Show or hide the timer',
      onclick: () => {
        this.session.config.hideTimer = !this.session.config.hideTimer;
        this.timerDisplay.setHidden(this.session.config.hideTimer);
        session.save(this.session);
      },
    }, iconEye());

    this.ctx.setTopbarCenter(el('div', { style: 'display:flex;align-items:center;gap:8px' },
      this.timerDisplay.root, hideBtn));

    this.timer = new Timer(stage.durationMs, {
      onTick: (remaining, total) => {
        this.timerDisplay.update(remaining, total);
        const left = document.getElementById('reviewClock');
        if (left) left.textContent = formatClock(remaining);
      },
      onExpire: () => this.onTimeExpired(),
    });
    this.timer.start(state.elapsedMs || 0);
  }

  async onTimeExpired() {
    // Close a question that is still open, such as "Submit with blanks?".
    if (!document.getElementById('modalHost').hidden) {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    }
    this.commitTime();
    await session.save(this.session);
    await modal({
      title: 'Time is up',
      body: `Time has expired for ${this.stage.label}. Your answers have been saved.`,
      actions: [{ label: 'Continue', value: true, variant: 'primary', autofocus: true }],
      dismissible: false,
    });
    this.enterReview({ forced: true });
  }

  /* ------------------------------------------------------------ question */

  get index() {
    return Math.min(this.state.index || 0, this.questions.length - 1);
  }

  set index(value) {
    this.state.index = Math.max(0, Math.min(value, this.questions.length - 1));
  }

  get question() {
    return this.questions[this.index];
  }

  renderQuestionView() {
    const stage = this.stage;
    const question = this.question;
    const response = session.getResponse(this.session, question.id);

    this.ctx.setTopbarCtx(stage.label);
    this.ctx.setTopbarExtras(this.buildToolButtons(question));

    const stimulus = renderStimulus(question);

    const instant = Boolean(this.session.config.immediateFeedback);
    const revealed = Boolean(instant && response?.revealed);
    const typed = question.format === 'spr';

    const pane = renderQuestionPane(question, {
      index: this.index + 1,
      response,
      // A typed answer locks once its solution shows.
      readOnly: typed && revealed,
      showFeedback: revealed,
      next: revealed ? missNote(question, this.known) : null,
      toolsEnabled: this.session.config.toolsEnabled !== false,
      showMeta: !stage.durationMs && !this.checking,
      onAnswer: (value) => this.answer(value),
      onCheck: instant && typed ? (value) => this.answer(value, { check: true }) : undefined,
      onFlag: () => this.flag(),
      onStrike: (i) => this.strike(i),
    });

    this.rating = this.checking ? ratingPanel(response, (knew) => this.rate(knew)) : null;

    const body = el('div', { class: `test__body ${stimulus ? '' : 'test__body--single'}`.trim() },
      stimulus ? el('div', { class: 'pane pane--left' }, stimulus) : null,
      el('div', { class: 'pane pane--right' }, pane, this.rating?.root));

    this.ctx.setView(el('div', { class: 'test' }, body));
    this.renderBottomBar();

    this.questionShownAt = Date.now();
  }

  buildToolButtons(question) {
    const buttons = [];

    // The calculator is available for the entire Math section on the real test.
    if (question && question.section === 'math') {
      buttons.push(el('button', {
        class: 'btn btn--sm',
        type: 'button',
        title: 'Open the calculator (Alt+C)',
        onclick: () => getCalculator().toggle(),
      }, 'Calculator'));

      buttons.push(el('button', {
        class: 'btn btn--sm',
        type: 'button',
        title: 'Open the reference sheet (Alt+R)',
        onclick: () => openReference(),
      }, 'Reference'));
    }

    return buttons.length ? el('div', { style: 'display:flex;gap:8px' }, buttons) : null;
  }

  renderBottomBar() {
    const stage = this.stage;
    const answered = this.questions.filter((q) => this.isDone(q)).length;
    const total = this.questions.length;

    const navBtn = el('button', {
      class: 'navpill',
      type: 'button',
      id: 'navPillBtn',
      'aria-haspopup': 'dialog',
      onclick: (event) => { event.stopPropagation(); this.toggleNav(); },
    }, `Question ${this.index + 1} of ${total}`, iconChevron());

    const backBtn = el('button', {
      class: 'btn',
      type: 'button',
      disabled: this.index === 0 || undefined,
      onclick: () => this.go(this.index - 1),
    }, 'Back');

    const isLast = this.index === total - 1;
    const nextBtn = el('button', {
      class: 'btn btn--primary',
      type: 'button',
      onclick: () => this.goNext(),
    }, isLast ? 'Review' : 'Next');

    this.ctx.setBottombar(el('div', { style: 'display:contents' },
      el('div', { class: 'bottombar__left', text: `${answered} of ${total} ${this.checking ? 'done' : 'answered'}` }),
      navBtn,
      el('div', { class: 'bottombar__right' }, backBtn, nextBtn)));
  }

  /** The next question, or the review page. A check waits until this one is rated. */
  goNext() {
    if (this.checking && !this.isDone(this.question)) {
      toast(hasAnswer(session.getResponse(this.session, this.question.id))
        ? 'Say how well you knew it first: 1 to 5, or “Just guessed”.'
        : 'Answer it, or press “I don’t know this at all”.');
      this.rating.root.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (this.index === this.questions.length - 1) this.enterReview({});
    else this.go(this.index + 1);
  }

  commitTime() {
    if (this.timer && (this.phase === 'question' || this.phase === 'review')) {
      this.state.elapsedMs = this.timer.elapsedMs;
    }
    if (this.phase !== 'question' || !this.questionShownAt || !this.question) return;
    const elapsed = Date.now() - this.questionShownAt;
    this.questionShownAt = Date.now();

    const question = this.question;
    const existing = this.session.responses[question.id];
    if (existing) {
      existing.timeMs = (existing.timeMs || 0) + elapsed;
    } else {
      this.session.responses[question.id] = {
        questionId: question.id,
        value: null,
        correct: false,
        timeMs: elapsed,
        flagged: false,
        struck: [],
      };
    }
  }

  async go(index) {
    this.commitTime();
    this.index = index;
    await session.save(this.session);
    this.renderQuestionView();
    document.querySelector('.pane--right')?.scrollTo(0, 0);
    document.querySelector('.pane--left')?.scrollTo(0, 0);
  }

  /**
   * Saves an answer. With instant feedback a clicked choice is marked at once,
   * but a typed answer only when you check it: every keystroke comes through
   * here, and half an answer is not a wrong answer.
   */
  async answer(value, { check = false } = {}) {
    const question = this.question;
    this.commitTime();
    await session.recordResponse(this.session, question, value);

    if (this.session.config.immediateFeedback && (check || question.format === 'mc')) {
      await session.markRevealed(this.session, question.id);
      this.renderQuestionView();
      this.showResultOnPhone();
    } else {
      // Re-render just the selection state; a full re-render would steal focus
      // from the grid-in field mid-typing.
      if (question.format !== 'mc') {
        this.renderBottomBar();
        this.rating?.update(session.getResponse(this.session, question.id));
      } else if (this.checking) this.redrawInPlace();
      else this.renderQuestionView();
    }
  }

  /** Saves how well you knew it. "Don't know" clears the answer, so the question is redrawn. */
  async rate(knew) {
    this.commitTime();
    const saved = session.recordKnew(this.session, this.question.id, knew);
    if (knew === 'none') this.redrawInPlace();
    else {
      this.rating.update(session.getResponse(this.session, this.question.id));
      this.renderBottomBar();
    }
    await saved;
  }

  /** Redraws the question without jumping to the top, then brings the rating into view. */
  redrawInPlace() {
    const y = window.scrollY;
    const panes = ['.pane--left', '.pane--right'];
    const tops = panes.map((p) => document.querySelector(p)?.scrollTop || 0);
    this.renderQuestionView();
    panes.forEach((p, i) => { const pane = document.querySelector(p); if (pane) pane.scrollTop = tops[i]; });
    window.scrollTo(0, y);
    this.rating?.root.scrollIntoView({ block: 'nearest' });
  }

  /**
   * On a phone the result card sits below the passage and the choices, off the
   * first screen, and re-rendering jumps back to the top. Scroll so its head
   * and first lines show above the Back/Next bar.
   */
  showResultOnPhone() {
    if (!globalThis.matchMedia?.(PHONE_QUERY).matches) return;
    const card = document.querySelector('.pane--right .feedback');
    if (!card) return;
    const top = card.getBoundingClientRect().top + window.scrollY;
    const topbar = document.getElementById('topbar')?.getBoundingClientRect().height || 0;
    const bottombar = document.getElementById('bottombar')?.getBoundingClientRect().height || 0;
    const want = top + 220 - (window.innerHeight - bottombar);
    const y = Math.max(0, Math.min(want, top - topbar - 8));
    if (y <= 0) return;
    const smooth = !globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' });
  }

  async flag() {
    await session.toggleFlag(this.session, this.question.id);
    this.renderQuestionView();
  }

  async strike(i) {
    const struck = await session.toggleStrike(this.session, this.question.id, i);
    // Crossing out the choice you had selected clears the selection, as in Bluebook.
    const response = session.getResponse(this.session, this.question.id);
    if (response && struck.includes(Number(response.value))) {
      await session.clearResponse(this.session, this.question.id);
    }
    this.renderQuestionView();
  }

  /* -------------------------------------------------------- navigator UI */

  toggleNav() {
    if (this.navPopover) { this.closeNav(); return; }

    const stage = this.stage;
    const grid = el('div', { class: 'navgrid' });

    this.questions.forEach((question, i) => {
      const response = session.getResponse(this.session, question.id);
      const answered = this.isDone(question);

      const cell = el('button', {
        class: 'navcell',
        type: 'button',
        'aria-label': `Question ${i + 1}${answered ? ', answered' : ', not answered'}${response?.flagged ? ', marked for review' : ''}`,
        onclick: () => { this.closeNav(); this.go(i); },
      }, String(i + 1));

      if (answered) cell.classList.add('is-answered');
      if (i === this.index) cell.classList.add('is-current');
      if (response?.flagged) cell.classList.add('is-flagged');
      grid.appendChild(cell);
    });

    const pop = el('div', {
      class: 'navpop',
      role: 'dialog',
      'aria-label': 'Question navigator',
      onclick: (event) => event.stopPropagation(),
    },
      el('div', { class: 'navpop__title', text: stage.label }),
      el('div', { class: 'navpop__legend' },
        el('span', {}, el('span', { class: 'lg lg--cur' }), 'Current'),
        el('span', {}, el('span', { class: 'lg lg--ans' }), 'Answered'),
        el('span', {}, el('span', { class: 'lg lg--flag' }), 'For review')),
      grid,
      el('div', { class: 'navpop__foot' },
        el('button', {
          class: 'btn btn--primary',
          type: 'button',
          onclick: () => { this.closeNav(); this.enterReview({}); },
        }, 'Go to Review Page')));

    document.body.appendChild(pop);
    this.navPopover = pop;
    this.positionNav();
    pop.querySelector('.is-current')?.scrollIntoView({ block: 'nearest' });
    window.addEventListener('resize', this.positionNav);
  }

  positionNav() {
    if (!this.navPopover) return;
    const anchor = document.getElementById('navPillBtn');
    const rect = anchor?.getBoundingClientRect();
    const popRect = this.navPopover.getBoundingClientRect();
    const left = rect
      ? Math.max(12, Math.min(rect.left + rect.width / 2 - popRect.width / 2, window.innerWidth - popRect.width - 12))
      : 12;
    const top = rect ? Math.max(12, rect.top - popRect.height - 12) : 12;
    this.navPopover.style.left = `${left}px`;
    this.navPopover.style.top = `${top}px`;
  }

  closeNav() {
    if (!this.navPopover) return;
    window.removeEventListener('resize', this.positionNav);
    this.navPopover.remove();
    this.navPopover = null;
  }

  onDocClick() {
    if (this.navPopover) this.closeNav();
  }

  /* --------------------------------------------------------- review page */

  async enterReview({ forced = false } = {}) {
    this.commitTime();
    await session.save(this.session);
    this.phase = 'review'; // the clock keeps running, as on the real test

    const stage = this.stage;
    const total = this.questions.length;
    const unanswered = [];
    const flagged = [];

    this.questions.forEach((question, i) => {
      const response = session.getResponse(this.session, question.id);
      const answered = this.isDone(question);
      if (!answered) unanswered.push(i);
      if (response?.flagged) flagged.push(i);
    });

    const grid = el('div', { class: 'navgrid', style: 'max-width:520px' });
    this.questions.forEach((question, i) => {
      const response = session.getResponse(this.session, question.id);
      const answered = this.isDone(question);
      const cell = el('button', {
        class: 'navcell',
        type: 'button',
        disabled: forced || undefined,
        onclick: () => { this.questionShownAt = null; this.phase = 'question'; this.go(i); },
      }, String(i + 1));
      if (answered) cell.classList.add('is-answered');
      if (response?.flagged) cell.classList.add('is-flagged');
      grid.appendChild(cell);
    });

    const isLastStage = this.session.stageIndex >= this.session.stages.length - 1;

    const page = el('div', { class: 'page' },
      el('h1', { text: forced ? 'Time expired' : 'Check your work' }),
      el('p', { class: 'lede', text: forced
        ? `Time ran out on ${stage.label}. Here is where you finished.`
        : `You have reached the end of ${stage.label}. Review anything you marked, then submit.` }),

      el('div', { class: 'grid grid--3', style: 'margin-bottom:24px' },
        statTile('Answered', `${total - unanswered.length} / ${total}`),
        statTile('Marked for review', String(flagged.length)),
        statTile('Time remaining', this.timer ? formatClock(this.timer.remainingMs) : '—', null, 'reviewClock')),

      unanswered.length
        ? el('div', { class: 'weak', style: 'margin-bottom:22px' },
            el('h3', { text: `${unanswered.length} question${unanswered.length === 1 ? '' : 's'} ${this.checking ? 'not finished' : 'left blank'}` }),
            el('p', { style: 'margin:0;font-size:14px',
              text: this.checking
                ? 'Answer and rate them, or press “I don’t know this at all”. Any you leave are listed as not checked.'
                : 'There is no penalty for a wrong answer on the SAT, so a guess is always worth more than a blank.' }))
        : null,

      el('div', { class: 'card' },
        el('div', { class: 'navpop__legend' },
          el('span', {}, el('span', { class: 'lg lg--ans' }), 'Answered'),
          el('span', {}, el('span', { class: 'lg' }), 'Unanswered'),
          el('span', {}, el('span', { class: 'lg lg--flag' }), 'Marked for review')),
        grid));

    this.ctx.setView(page);
    this.ctx.setTopbarExtras(null);

    this.ctx.setBottombar(el('div', { style: 'display:contents' },
      el('div', { class: 'bottombar__left', text: stage.label }),
      el('div', { class: 'bottombar__right' },
        forced ? null : el('button', {
          class: 'btn',
          type: 'button',
          onclick: () => { this.phase = 'question'; this.renderQuestionView(); },
        }, 'Back to questions'),
        el('button', {
          class: 'btn btn--primary',
          type: 'button',
          onclick: () => this.submitStage({ forced }),
        }, isLastStage ? 'Finish and see results' : 'Submit module'))));
  }

  async submitStage({ forced = false } = {}) {
    const stage = this.stage;
    const unanswered = this.questions.filter((q) => !this.isDone(q)).length;

    if (unanswered > 0 && !forced) {
      const proceed = await confirmDialog(
        this.checking ? 'Finish early?' : 'Submit with blanks?',
        `${unanswered} question${unanswered === 1 ? ' is' : 's are'} ${this.checking ? 'not finished' : 'still blank'}. Once you submit ${stage.label} you cannot return to it.`,
        this.checking ? 'Finish' : 'Submit anyway',
      );
      if (!proceed) return;
    }

    this.timer?.stop();
    this.timer = null;
    const next = await session.advanceStage(this.session);
    if (!next) {
      await this.finish();
      return;
    }
    await this.enterStage();
  }

  async finish() {
    await session.finishSession(this.session);
    this.ctx.navigate(`#/results/${this.session.id}`);
  }

  /* --------------------------------------------------------------- break */

  renderBreak(stage) {
    this.ctx.setTopbarCtx('Break');
    this.ctx.setTopbarCenter(null);
    this.ctx.setTopbarExtras(null);

    const clock = el('div', { class: 'break__clock', text: formatClock(stage.durationMs) });

    const timer = new Timer(stage.durationMs, {
      onTick: (remaining) => { clock.textContent = formatClock(remaining); },
      onExpire: () => { this.timer = null; this.continueFromBreak(); },
    });
    timer.start(0);
    this.timer = timer;

    this.ctx.setView(el('div', { class: 'break' },
      el('div', {},
        el('div', { class: 'stat__label', text: 'Break' }),
        clock,
        el('p', { class: 'lede', style: 'max-width:44ch;margin:14px auto 24px',
          text: 'The real test gives you a 10-minute break between the Reading and Writing section and the Math section. Step away — then come back and start Math.' }),
        el('button', {
          class: 'btn btn--primary',
          type: 'button',
          onclick: () => this.continueFromBreak(),
        }, 'Resume now'))));

    this.ctx.setBottombar(null);
  }

  async continueFromBreak() {
    this.timer?.stop();
    this.timer = null;
    await session.advanceStage(this.session);
    await this.enterStage();
  }

  /* ------------------------------------------------------------- routing */

  /** Module 2 is already chosen, but the real test never says which, so neither does this. */
  renderRoute(stage) {
    this.ctx.setTopbarCtx(SECTIONS[stage.section].name);
    this.ctx.setTopbarCenter(null);
    this.ctx.setTopbarExtras(null);

    this.ctx.setView(el('div', { class: 'page' },
      el('h1', { text: 'Module 1 is over' }),
      el('p', { class: 'lede', text: 'Your answers are saved, and you can no longer change them. The clock starts when you start Module 2. Your results come at the end of the test.' }),
      el('button', {
        class: 'btn btn--primary',
        type: 'button',
        onclick: async (event) => {
          event.target.disabled = true;
          await session.advanceStage(this.session);
          await this.enterStage();
        },
      }, 'Start Module 2')));

    this.ctx.setBottombar(null);
  }

  /* ------------------------------------------------------------ keyboard */

  onKey(event) {
    if (event.target.matches('input, textarea')) {
      if (event.key === 'Escape') event.target.blur();
      return;
    }
    if (document.getElementById('modalHost')?.hidden === false) return;

    if (event.altKey && event.key.toLowerCase() === 'c') {
      event.preventDefault();
      if (this.question?.section === 'math') getCalculator().toggle();
      return;
    }
    if (event.altKey && event.key.toLowerCase() === 'r') {
      event.preventDefault();
      if (this.question?.section === 'math') openReference();
      return;
    }

    if (this.phase !== 'question') return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.goNext();
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (this.index > 0) this.go(this.index - 1);
      return;
    }
    if (event.key.toLowerCase() === 'm') {
      event.preventDefault();
      this.flag();
      return;
    }

    const letter = event.key.toUpperCase();
    const choiceIndex = LETTERS.indexOf(letter);
    if (choiceIndex !== -1 && this.question?.format === 'mc') {
      event.preventDefault();
      if (event.shiftKey) this.strike(choiceIndex);
      else this.answer(choiceIndex);
    }
  }
}

/* ------------------------------------------------------------------ bits */

function statTile(label, value, sub, id) {
  return el('div', { class: 'stat' },
    el('div', { class: 'stat__label', text: label }),
    el('div', { class: 'stat__value', text: value, ...(id ? { id } : {}) }),
    sub ? el('div', { class: 'stat__sub', text: sub }) : null);
}

function iconEye() {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', 'M12 5c-5 0-9 4.5-10 7 1 2.5 5 7 10 7s9-4.5 10-7c-1-2.5-5-7-10-7zm0 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-2.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z');
  s.appendChild(p);
  return s;
}

function iconChevron() {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', 'M12 8 6 14h12z');
  s.appendChild(p);
  return s;
}

export { formatDuration, clear };
