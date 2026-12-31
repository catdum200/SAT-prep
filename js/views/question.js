/**
 * Renders one question into a left (stimulus) and right (prompt + answer) pane.
 *
 * Shared by the live test surface and every review screen, so a question always
 * looks the same whether you are answering it or reading the explanation.
 */

import { el, clear, LETTERS } from '../util.js';
import { setRich, renderRich } from '../mathtext.js';
import { renderFigure, renderTable } from '../figure.js';
import { parseSprInput } from '../session.js';
import { stepsDetails, showDesmosMethods } from '../steps.js';
import { lessonsForQuestion } from '../taught.js';
import { desmosTipFor } from '../desmos-lessons.js';
import { registerPane, registerStimulus } from '../tutor-context.js';

const BLANK = '______';

// Phone-sized screens get the short result card (styles.css uses the same width).
export const PHONE_QUERY = '(max-width: 620px)';

function iconFlag() {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', 'M5 3v18M5 4h11l-2 4 2 4H5');
  p.setAttribute('stroke-linejoin', 'round');
  p.setAttribute('stroke-linecap', 'round');
  s.appendChild(p);
  return s;
}

function iconCheck() {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z');
  s.appendChild(p);
  return s;
}

function iconX() {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', 'M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7l1.4-1.4 6.3 6.3 6.3-6.3z');
  s.appendChild(p);
  return s;
}

/**
 * Builds the stimulus side: passage, research notes, data table, figure.
 * Returns null when the question has nothing to show on the left, which puts
 * the test surface into single-pane layout.
 */
export function renderStimulus(question) {
  const hasText = Boolean(question.stimulus);
  const hasTable = Boolean(question.table);
  const hasFigure = Boolean(question.figure);
  if (!hasText && !hasTable && !hasFigure) return null;

  const wrap = el('div', {});

  if (question.stimulusNote) {
    wrap.appendChild(el('p', { class: 'stimulus__note' }, renderRich(question.stimulusNote)));
  }

  if (hasText) {
    const text = String(question.stimulus);
    // Rhetorical Synthesis items present their stimulus as bulleted notes.
    const lines = text.split('\n');
    const bulletLines = lines.filter((l) => /^\s*[-•*]\s+/.test(l));

    if (bulletLines.length >= 2 && bulletLines.length >= lines.filter((l) => l.trim()).length - 1) {
      const intro = lines.filter((l) => l.trim() && !/^\s*[-•*]\s+/.test(l));
      for (const line of intro) {
        wrap.appendChild(el('p', { class: 'stimulus' }, renderRich(line)));
      }
      const list = el('ul', { class: 'notes-list' });
      for (const line of bulletLines) {
        list.appendChild(el('li', {}, renderRich(line.replace(/^\s*[-•*]\s+/, ''))));
      }
      wrap.appendChild(list);
    } else {
      const body = el('div', { class: 'stimulus' });
      // Highlight the blank so the eye lands on it, as the real app does.
      const token = question.blankToken || BLANK;
      if (text.includes(token)) {
        const parts = text.split(token);
        parts.forEach((part, i) => {
          body.appendChild(renderRich(part));
          if (i < parts.length - 1) {
            body.appendChild(el('mark', { class: 'blank', text: ' '.repeat(6) }));
          }
        });
      } else {
        body.appendChild(renderRich(text));
      }
      wrap.appendChild(body);
    }
  }

  if (hasTable) {
    const table = renderTable(question.table);
    if (table) wrap.appendChild(table);
  }

  if (hasFigure) {
    const figure = renderFigure(question.figure);
    if (figure) wrap.appendChild(figure);
  }

  return registerStimulus(wrap, question);
}

/**
 * Builds the answer side.
 *
 * `opts`:
 *   index, total        position in the module (1-based index)
 *   response            stored response record, if any
 *   readOnly            review mode — choices are not clickable
 *   showFeedback        reveal correctness and the explanation
 *   next                node shown with a wrong answer: what happens with it next
 *   toolsEnabled        show the strikethrough tool
 *   onAnswer, onFlag, onStrike
 *   onCheck             grid-ins: adds a Check answer button (Enter works too),
 *                       for modes that mark each answer. onAnswer still runs on
 *                       every keystroke, so it must not mark the answer itself.
 */
export function renderQuestionPane(question, opts = {}) {
  const {
    index = 1,
    response = null,
    readOnly = false,
    showFeedback = false,
    toolsEnabled = true,
    onAnswer,
    onCheck,
    onFlag,
    onStrike,
    showMeta = false,
  } = opts;

  const wrap = el('div', {});

  /* ---- header: number + flag ---- */
  const head = el('div', { class: 'qhead' },
    el('span', { class: 'qhead__num', text: String(index) }),
    el('span', { class: 'qhead__spacer' }));

  if (onFlag) {
    const flagBtn = el('button', {
      class: 'flagbtn',
      type: 'button',
      'aria-pressed': String(Boolean(response?.flagged)),
      onclick: () => onFlag(),
    }, iconFlag(), el('span', { text: 'Mark for Review' }));
    head.appendChild(flagBtn);
  } else if (response?.flagged) {
    head.appendChild(el('span', { class: 'chip', text: 'Marked for review' }));
  }

  wrap.appendChild(head);

  /* ---- prompt ---- */
  wrap.appendChild(setRich(el('div', { class: 'prompt' }), question.prompt));

  /* ---- answer area ---- */
  if (question.format === 'spr') {
    wrap.appendChild(renderSpr(question, { response, readOnly, showFeedback, onAnswer, onCheck }));
  } else {
    wrap.appendChild(renderChoices(question, {
      response, readOnly, showFeedback, toolsEnabled, onAnswer, onStrike,
    }));
  }

  /* ---- feedback ---- */
  if (showFeedback) {
    wrap.appendChild(renderFeedback(question, response, opts.next));
  }

  if (showMeta) {
    wrap.appendChild(el('div', { class: 'metaline' },
      el('span', { class: 'chip chip--accent', text: question.domain }),
      question.skill ? el('span', { class: 'chip', text: question.skill }) : null,
      el('span', { class: `chip chip--${question.difficulty}`, text: question.difficulty }),
      el('span', { class: 'chip', text: question.format === 'spr' ? 'Student-produced response' : 'Multiple choice' })));
  }

  // The tutor reads the question from here, and sees the key only once it is shown.
  return registerPane(wrap, { kind: 'question', question, revealed: () => showFeedback });
}

function renderChoices(question, { response, readOnly, showFeedback, toolsEnabled, onAnswer, onStrike }) {
  const list = el('div', { class: `choices ${toolsEnabled && !readOnly ? 'tools-on' : ''}`.trim(), role: 'radiogroup' });
  const struck = new Set(response?.struck || []);
  const selected = response?.value;

  question.choices.forEach((choiceText, i) => {
    const isSelected = selected !== null && selected !== undefined && Number(selected) === i;
    const isKey = i === question.answer;

    const button = el('button', {
      class: 'choice',
      type: 'button',
      role: 'radio',
      'aria-checked': String(isSelected),
      disabled: readOnly || undefined,
      onclick: readOnly ? undefined : () => onAnswer && onAnswer(i),
    },
      el('span', { class: 'choice__letter', text: LETTERS[i] }),
      setRich(el('span', { class: 'choice__body' }), choiceText));

    if (struck.has(i)) button.classList.add('is-struck');

    if (showFeedback) {
      if (isKey) {
        button.classList.add('is-correct');
        button.appendChild(el('span', { class: 'choice__tag', text: 'Correct' }));
      } else if (isSelected) {
        button.classList.add('is-wrong');
        button.appendChild(el('span', { class: 'choice__tag', text: 'Your answer' }));
      }
    }

    const row = el('div', { class: 'choice-row' }, button);

    if (toolsEnabled && !readOnly && onStrike) {
      row.appendChild(el('button', {
        class: 'strikebtn',
        type: 'button',
        title: `Cross out choice ${LETTERS[i]}`,
        'aria-label': `Cross out choice ${LETTERS[i]}`,
        'aria-pressed': String(struck.has(i)),
        onclick: (event) => { event.stopPropagation(); onStrike(i); },
      }, LETTERS[i]));
    }

    list.appendChild(row);
  });

  return list;
}

function renderSpr(question, { response, readOnly, showFeedback, onAnswer, onCheck }) {
  const wrap = el('div', { class: 'spr' });

  wrap.appendChild(el('div', { class: 'spr__label', text: 'Enter your answer:' }));

  const preview = el('div', { class: 'spr__preview' });

  const input = el('input', {
    class: 'spr__input',
    type: 'text',
    inputmode: 'text',
    autocomplete: 'off',
    spellcheck: 'false',
    'aria-label': 'Your answer',
    value: response?.value ?? '',
    disabled: readOnly || undefined,
    placeholder: '—',
  });

  const updatePreview = () => {
    const raw = input.value;
    if (!raw.trim()) { preview.textContent = ''; preview.classList.remove('is-bad'); return; }

    const parsed = parseSprInput(raw);
    if (!parsed.ok) {
      preview.classList.add('is-bad');
      preview.textContent = {
        percent: 'Do not use a percent sign — enter the number itself.',
        comma: 'Do not use commas.',
        mixed: 'Enter an improper fraction or a decimal, not a mixed number.',
        divzero: 'The denominator cannot be zero.',
        format: 'Enter a number, or a fraction like 7/2.',
        empty: '',
      }[parsed.reason] || 'That entry is not in an accepted form.';
      return;
    }

    preview.classList.toggle('is-bad', parsed.overLimit);
    preview.textContent = parsed.overLimit
      ? 'Too long — answers fit 5 characters (6 if negative).'
      : `Reads as ${parsed.value}`;
  };

  if (!readOnly && onAnswer) {
    input.addEventListener('input', () => {
      updatePreview();
      onAnswer(input.value);
    });
  }

  updatePreview();

  wrap.append(input, preview);

  if (!readOnly && onCheck) {
    const check = () => {
      // An entry the real test would not take is not marked; the line above says why.
      const parsed = parseSprInput(input.value);
      if (parsed.ok && !parsed.overLimit) onCheck(input.value);
      else input.focus();
    };
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      check();
    });
    wrap.appendChild(el('button', {
      class: 'btn btn--primary spr__check', type: 'button', onclick: check,
    }, 'Check answer'));
  }

  if (showFeedback) {
    const correctText = (question.acceptedAnswers && question.acceptedAnswers[0]) ?? String(question.answerValue);
    const alternates = (question.acceptedAnswers || []).slice(1);
    wrap.appendChild(el('div', {
      class: 'spr__rules',
      style: 'margin-top:12px;border-color:var(--good-line)',
    },
      el('strong', { text: `Correct answer: ${correctText}` }),
      alternates.length ? el('div', { text: `Also credited: ${alternates.join(', ')}` }) : null,
      question.answerNote ? setRich(el('div'), question.answerNote) : null));
  } else if (!readOnly) {
    wrap.appendChild(el('div', { class: 'spr__rules' },
      el('strong', { text: 'Entry rules' }),
      el('ul', {},
        el('li', { text: 'Answers fit in 5 characters (6 if negative).' }),
        el('li', { text: 'Fractions and decimals are both accepted — 7/2 or 3.5.' }),
        el('li', { text: 'No mixed numbers, commas, percent signs, or units.' }),
        el('li', { text: 'For a repeating decimal, fill the whole field: 2/3 as .6666 or .6667.' }))));
  }

  return wrap;
}

function renderFeedback(question, response, next = null) {
  if (globalThis.matchMedia?.(PHONE_QUERY).matches) return renderCompactFeedback(question, response, next);
  const answered = response && response.value !== null && response.value !== undefined && response.value !== '';
  const correct = Boolean(response?.correct);

  const card = el('div', {
    class: `feedback ${answered ? (correct ? 'feedback--good' : 'feedback--bad') : ''}`.trim(),
  });

  const headText = !answered ? 'Not answered' : correct ? 'Correct' : 'Incorrect';
  card.appendChild(el('div', { class: 'feedback__head' },
    answered ? (correct ? iconCheck() : iconX()) : null,
    el('span', { text: headText })));

  const body = el('div', { class: 'feedback__body' });
  if (next && answered && !correct) body.appendChild(next);

  // Math: the steps come first, with Desmos where it can do the question.
  const steps = stepsDetails(question, { open: showDesmosMethods() }) || desmosTip(question);
  if (steps) body.appendChild(el('div', { class: 'feedback__section' }, steps));

  body.appendChild(el('div', { class: 'feedback__section' },
    el('div', { class: 'feedback__h', text: question.section === 'math' ? 'Worked solution' : 'Explanation' }),
    setRich(el('div', { class: 'explanation' }), question.explanation)));

  // Per-choice notes: why the key works and what each distractor is baiting.
  if (question.format === 'mc' && Array.isArray(question.distractorNotes) && question.distractorNotes.length) {
    const list = el('ul', { class: 'dnotes' });
    question.distractorNotes.forEach((note, i) => {
      if (!note) return;
      const item = el('li', { class: i === question.answer ? 'is-key' : '' },
        el('span', { class: 'dnotes__k', text: LETTERS[i] }),
        setRich(el('span', {}), note));
      list.appendChild(item);
    });
    if (list.children.length) {
      body.appendChild(el('div', { class: 'feedback__section' },
        el('div', { class: 'feedback__h', text: 'Choice by choice' }),
        list));
    }
  }

  card.appendChild(body);
  return card;
}

/**
 * The result card on a phone: what was right, the app's note on the choice you
 * picked (and on the key), then the full explanation and every choice's note
 * one tap away, and a button that opens the tutor with the question typed in.
 */
function renderCompactFeedback(question, response, next = null) {
  const answered = response && response.value !== null && response.value !== undefined && response.value !== '';
  const correct = Boolean(response?.correct);
  const mc = question.format === 'mc';
  const key = mc ? LETTERS[question.answer] : '';
  const picked = mc && answered ? Number(response.value) : null;

  const card = el('div', {
    class: `feedback feedback--compact ${answered ? (correct ? 'feedback--good' : 'feedback--bad') : ''}`.trim(),
  });
  let headText = 'Correct';
  if (!correct) headText = `${answered ? 'Not quite.' : 'Not answered.'}${mc ? ` The answer is ${key}.` : ''}`;
  card.appendChild(el('div', { class: 'feedback__head' },
    answered ? (correct ? iconCheck() : iconX()) : null,
    el('span', { text: headText })));

  const body = el('div', { class: 'feedback__body' });
  const notes = mc && Array.isArray(question.distractorNotes) ? question.distractorNotes : [];
  const reasons = [];
  if (picked !== null && picked !== question.answer && notes[picked]) reasons.push(picked);
  if (notes[question.answer]) reasons.push(question.answer);
  const explanation = setRich(el('div', { class: 'explanation' }), question.explanation);

  if (reasons.length) {
    for (const i of reasons) {
      body.appendChild(el('p', { class: 'feedback__why' },
        el('strong', { text: `${LETTERS[i]}. ` }),
        setRich(el('span', {}), notes[i])));
    }
    body.appendChild(fold(question.section === 'math' ? 'Worked solution' : 'Full explanation', explanation));
  } else {
    // No notes to lead with: the explanation is the reason.
    body.appendChild(explanation);
  }

  if (notes.some(Boolean)) {
    const list = el('ul', { class: 'dnotes' });
    notes.forEach((note, i) => {
      if (note) list.appendChild(el('li', { class: i === question.answer ? 'is-key' : '' },
        el('span', { class: 'dnotes__k', text: LETTERS[i] }),
        setRich(el('span', {}), note)));
    });
    body.appendChild(fold('Choice by choice', list));
  }

  const steps = stepsDetails(question) || desmosTip(question);
  if (steps) body.appendChild(el('div', { class: 'feedback__steps' }, steps));
  if (next && answered && !correct) body.appendChild(next);

  let ask = 'Can you walk me through how to get the answer to this question?';
  if (mc && picked !== null && !correct) ask = `Why is ${key} the answer and not ${LETTERS[picked]}?`;
  else if (mc) ask = `Why is ${key} the answer?`;
  body.appendChild(el('div', { class: 'feedback__actions' },
    el('button', {
      class: 'btn btn--sm', type: 'button',
      // Loaded on tap: the question views don't import the tutor panel.
      onclick: () => import('../tutor.js').then((tutor) => tutor.ask(ask)),
    }, 'Ask tutor why')));

  card.appendChild(body);
  return card;
}

/** For a Math question without steps of its own: how to do it, or its type, in Desmos. */
function desmosTip(question) {
  if (question.steps || !showDesmosMethods()) return null;
  const tip = desmosTipFor(question, lessonsForQuestion(question));
  if (!tip) return null;
  return el('div', { class: 'desmostip' },
    el('div', { class: 'feedback__h', text: tip.lesson ? 'Desmos on questions like this one' : 'How to do this one in Desmos' }),
    setRich(el('p', {}), tip.idea),
    tip.lesson ? el('a', { href: `#/learn/${tip.lesson}`, text: 'See the steps in the lesson' }) : null);
}

function fold(title, content) {
  return el('details', { class: 'feedback__fold' }, el('summary', { text: title }), content);
}

/** Convenience: builds both panes at once. */
export function renderQuestion(question, opts = {}) {
  return {
    stimulus: renderStimulus(question),
    pane: renderQuestionPane(question, opts),
  };
}

export { clear };
