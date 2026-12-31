# Digital SAT Prep

A locally-hosted digital SAT practice app. Original questions, a course that
starts from plain arithmetic and works up to every kind of question on the
test, a daily study hour that works through it, spaced repetition
for lessons, missed questions and flashcards, skill-by-skill mastery levels, timed
modules, real between-module adaptive routing, the Desmos calculator the real
test uses (with a built-in calculator for offline use), and progress tracking.
Everything runs on your own computer: the browser does the work, and
`serve.py`, a small local server, keeps your progress so a phone can share it
through Tailscale. The only thing that ever loads from another site is Desmos,
and only when you open the calculator. The one
optional exception is the **Ask tutor** panel, which sends your question to
Claude with your own Anthropic API key (see [Ask tutor](#ask-tutor-optional)).

## Running it

The app needs an `http://` origin. Browsers block ES modules over `file://`
(CORS) and treat `file://` as an opaque origin, which makes IndexedDB
unreliable. A zero-dependency server is included:

```
python3 serve.py
```

(On Windows the command is usually `python serve.py`.) Then open
<http://localhost:8000>. Pass a port as an argument if 8000 is taken.

`serve.py` also keeps your progress on the computer, in
`~/.sat-prep/progress.sqlite3`, so a phone and the PC share one record (see
[Use it on your phone](#use-it-on-your-phone-tailscale)). Two options change that:

```
python serve.py --local-progress            # progress stays in each browser, as before
python serve.py --progress-file D:/sat.db   # keep the record somewhere else
```

Any static server works — `npx serve`, `php -S localhost:8000`, whatever you
already have. Nothing is installed and nothing is fetched. Progress then stays
in that browser. The tutor and shared progress need `serve.py` itself, because
the server holds the API key and the record.

### Verifying it really is offline

Load the page once, then turn off networking (or use DevTools → Network →
Offline) and use it. Every mode works: the bank lives in IndexedDB after the
first load, and there are no CDN fonts and no analytics. The one
exception is the Desmos calculator, which is Desmos's own page from desmos.com;
offline, the calculator panel switches to the built-in calculator by itself.
The tutor needs a connection too, but only when you send it a message, and
even then the browser talks only to the local server; `serve.py` makes the
call to Anthropic. The browser smoke test fails the run if any page makes a
request to a host other than the local server (it does not open the
calculator), the tutor suite checks the same with the panel in use, and the
math suite stubs desmos.com to test the Desmos panel without the internet.

## Use it on your phone (Tailscale)

The app runs on the PC; a phone opens it through
[Tailscale](https://tailscale.com), which gives the PC a private `https://`
address that only your own devices can reach. Nothing is put on the internet.

1. Install Tailscale on the PC and on the phone, and sign in to the same
   account on both.
2. In the Tailscale admin console, under **DNS**, turn on **MagicDNS** and
   **HTTPS Certificates**. The `https://…ts.net` address needs both.
3. On the PC, run `python serve.py` and open <http://localhost:8000> once. If
   that browser already has progress, it is copied to the computer then (a
   message says so). This happens only once, while the computer's record is
   empty.
4. On the PC, run:

   ```
   tailscale serve --bg 8000
   ```

   It prints the address, something like `https://my-pc.tail1234.ts.net`.
   `serve.py` prints it too when Tailscale is running. The setting stays on
   until you remove it, across restarts. `tailscale serve status` shows it, and
   `tailscale serve --https=443 off` removes it. (`tailscale serve reset` removes
   every serve setting on the PC, not just this one.)
5. On the phone, open that address. To get an app icon, use **Add to Home
   Screen** in the browser's share menu.

The PC has to be on, with `serve.py` running, for the phone to work. Don't use
`tailscale funnel` for this: funnel puts the address on the public internet.

**What is shared.** Practice history, flashcards and review, the daily hour,
your test date and the lessons you have learned live on the PC, so both
devices show the same record. Each device keeps its own copy of the question
bank and its own settings (dark mode, the calculator). The tutor works from
the phone too, and its key stays on the PC. When you come back to the app on
one device after using the other, Today, Lessons, Skills and Progress refresh.

**On a phone-sized screen** the links move to a tab bar at the bottom: Today,
Lessons, Practice, Review and More. More holds Skills, Progress, the strategy
guide, the test date and dark mode. In practice, after you answer, the page
scrolls to a short result: the right answer, why your choice was wrong, and why
the answer is right. The full explanation and every choice's note open with a
tap, and **Ask tutor why** opens the tutor with the question typed in (it sends
nothing until you tap Send). A PC browser looks exactly as before.

**Security.** `serve.py` still listens only on the PC itself; Tailscale passes
the phone's requests to it. The progress and tutor endpoints accept requests
only from `localhost` and from this PC's own `ts.net` name, which `serve.py`
reads from Tailscale. They refuse every other address, including other
machines' `ts.net` names. If you open the app at an address it doesn't accept,
progress stays in that browser and the app says so.

## Ask tutor (optional)

The **Ask tutor** button in the top bar (or `Alt+T`) opens a chat panel beside
the page. The tutor is Claude Sonnet 5.5, running on your own Anthropic API
key. Ask it for a hint, to explain an idea, or to check your reasoning on
whatever is on screen. It answers in a few short paragraphs. It is switched off
during timed modules and full tests, as on test day, and comes back with your
results.

**What it sees.** Each message sends a snapshot of the page with it: which
page and mode you are on, the question with its passage, table and choices,
figures as pictures, the choice you picked and the ones you crossed out, what
you typed in a grid-in, and the timer. It cannot see inside the Desmos panel,
which is Desmos's own page. For that, turn on **Share my screen** in the panel:
the browser asks which tab to share, and a screenshot then goes with each
message. Each question gets its own chat. Moving to the next question starts a
fresh one, and going back brings the earlier chat back. Chats are kept only
until you reload or close the page.

**It won't tell you the answer.** Until the app has shown you the answer, three
things keep the tutor from giving it away. In practice the answer shows once
you answer; in a timed module, when you see your results. A worked example
counts once its last step is showing, and a flashcard once you answer it.

1. The answer key and explanation aren't sent to it at all.
2. It is told to coach: hints, questions, checking your steps. It must never
   name, confirm or rule out a choice, even if you say you've already submitted.
3. `serve.py` reads every reply a sentence at a time before you see it. A
   sentence that names a choice, rules one out, answers "is it B?" with yes or
   no, or states a value equal to a choice, the grid-in answer or a number you
   suggested is held back. The tutor is then asked to rewrite its reply as a
   hint. If the rewrite gives the answer away too, you get a fixed message
   instead. The check treats right and wrong guesses the same, so a blocked
   reply tells you nothing either.

Once the answer is on screen, it explains freely: why the key is right and
why each wrong choice is tempting.

**Setting it up.** The server needs the `anthropic` Python package. Install it
into a virtual environment inside the project, so no other Python is touched:

```
py -3.12 -m venv .venv                              # macOS/Linux: python3 -m venv .venv
.venv\Scripts\python -m pip install anthropic       # macOS/Linux: .venv/bin/python -m pip install anthropic
```

Start the app with `python serve.py` as usual; it finds `.venv` by itself.
Then open the panel and paste your API key (from the Anthropic Console). The
server checks the key with Anthropic, at no cost, and saves it in
`~/.sat-prep/anthropic-api-key`: outside the project folder, so it can never be
committed. An `ANTHROPIC_API_KEY` environment variable, if set, is used
instead. The key never reaches the browser, and the panel can replace or
remove it.

**Cost and privacy.** Sonnet 5.5 costs $2 per million input tokens and $10 per
million output tokens, so a typical message costs roughly 1 to 2 cents.
Figures, screen sharing and long chats cost a little more. What you send goes
to Anthropic under your API account's terms: your message, the page snapshot,
figure images, and screenshots if you share your screen. Nothing about your
work is sent until you send a message (saving a key only checks the key).

**Details.** The model runs at medium effort with adaptive thinking, streams its
reply, and caches the system prompt. Server-side fallback is on, but it only
retries refusals from the cyber and frontier-AI safety checks. Any other
refusal shows a message asking you to rephrase. To protect the key, the
`/api/tutor` endpoints accept requests only from the app itself: the right
`localhost` host, a matching Origin, a JSON body and a size limit. Another
website open in your browser can't use your key.

## What is in it

### Question bank

Original questions written to College Board's published content framework, laid
out by section → domain → difficulty. Real questions are copyrighted and none
are reproduced here.

624 original questions: 408 Reading and Writing and 216 Math, 208 at each
difficulty tier, with Math at exactly 25% grid-in (54 items). Every bucket was
written by one author and then independently re-solved and repaired by a second
pass that answered each item cold before looking at the key. 159 questions are
set in science (experiments, studies, scientific data) and tagged
`context: "science"`, the likeliest source of the Science Practices and
Foundations score that reports add in spring 2027 (College Board has not said
which questions count).

Where the real test would show a picture, the question shows one: 23 Geometry
and data items carry a diagram or scatterplot drawn to scale (`figure` in the
bucket files, drawn by `js/figure.js`). The build rejects a figure without alt
text, and `bank.test.mjs` fails if a figure draws with problems or prints the
answer. Word problems that describe their setup in words are left as words.

Answer-key positions are near-uniform in both sections (R&W 25/25/26/24%, Math
22/29/24/25%), so guessing a fixed letter gains nothing. The correct choice is
also not reliably the longest or shortest one, a common tell in practice
material; `bank.test.mjs` checks that for every R&W domain and tier. `build_bank.py` reports
this on every build and `bank.test.mjs` fails if either section skews past 10
points.

On top of the fixed bank, `js/gen/` builds fresh Math questions from 81
templates covering all 19 Math skills (23 of them grid-in), with new numbers
every time. Each template carries its own check that re-solves the question by
a different route, so a generated key is verified the same way the bank's are.
Each also carries a step-by-step solution built from the same numbers, with
Desmos and by hand, and the lesson text behind the Math lessons below.
Math drill never runs out, and a missed generated question comes back in Review
as a fresh variant rather than the one you already saw.

Generated questions list numeric choices in ascending order, as the SAT does,
and build their wrong answers from real mistakes. The key still lands evenly:
22/25/28/25% across all templates, and `gen.test.mjs` fails any template where
a letter holds under 13% or over 37% of keys. The Desmos steps were checked on
the College Board's own Desmos page. They click the grey points Desmos really
marks (a circle's top and bottom), quote numbers the way Desmos shows them
(5 decimal places on a clicked point, 6 significant figures in a regression),
set slider steps, and say how to zoom out or set the axis ranges when a point
starts off the screen. `gen.test.mjs` fails a step that skips that.

Some templates are built around a picture, as on the real test: read a line's
equation off its graph, match a parabola's graph to its function, read a
scatterplot and its line of best fit, find a residual. `gen.test.mjs` draws
every figure for every seed and fails on a label off the canvas, two labels on
top of each other, or a figure that prints the answer. Solutions that are
easier to see than to read (systems of equations, inequalities on a number line
or a grid, parallel and perpendicular lines, zeros and vertices of parabolas,
transformations, absolute value) end with a **Picture it** sketch. Shared
helpers for those sketches are in `js/gen/pics.js`.

| | Domains | Format |
|---|---|---|
| Reading & Writing | Craft and Structure · Information and Ideas · Standard English Conventions · Expression of Ideas | 100% multiple choice, 4 options |
| Math | Algebra · Advanced Math · Problem-Solving and Data Analysis · Geometry and Trigonometry | ~75% multiple choice, ~25% student-produced response (grid-in) |

Domain weightings come from College Board's *Digital SAT Suite of Assessments
Specifications Overview* rather than from guesswork; the transcribed tables are
in [`docs/FRAMEWORK.md`](docs/FRAMEWORK.md). Distribution is not even across the
four domains in either section — Algebra and Advanced Math are ~35% each of
Math, while Geometry and Trigonometry is ~15%.

Every question carries a full explanation shown whether you were right or
wrong: a worked solution for Math, and for R&W why the credited response is
right plus what specific misreading each distractor is baiting.

### Math answer keys are verified by running code, not by assertion

A wrong answer key is the most damaging bug this app could ship. Every Math item
carries a `verify` block containing Python that **re-derives** the answer from
the quantities in the stem. `tools/verify_math.py` runs each one under sympy and
checks that:

1. the code executes and produces a `result`;
2. `result` matches the declared value;
3. the credited choice actually equals that value — this is what catches a
   mis-keyed answer index;
4. no *other* choice equals it, so the distractors are genuinely distinct;
5. grid-in accepted answers all evaluate to the stated value and obey the
   Bluebook entry rules;
6. the verify code computes something rather than restating the key —
   `result = 5` is rejected as circular.

Anything that fails is quarantined out of the shipped bank rather than shipped
with a warning.

```
python3 tools/verify_math.py      # check every Math answer key
python3 tools/build_bank.py       # validate + assemble data/questions.json
```

### Studying day to day

The app opens on **Today**, which lays out **your hour**: about 60 minutes to
do every day, built from your own history. Do the steps in order. Each one ticks
itself off when you finish it, and the header counts down the minutes left.

**Review, 10 minutes, always first.** Learned lessons, missed questions and
flashcards that have come back. It counts as done once nothing is due, or after
25 items of about 24 seconds (a vocabulary word or a re-solved question counts
as two, and so does each repeat of a missed word). Flashcard sets are sized to
the time left and stop when it is used up, due cards first; the rest can wait.
Missed questions come five at a time.

The rest of the hour depends on where you are in the course (see
[Lessons](#lessons-the-whole-course)). The next lesson in the course sets
today's skill.

- **A new skill.** Its basics lessons (15 minutes each) and then its first
  SAT lesson (10 minutes), on the same day so the basics get used straight
  away. If there is room left, 25 minutes of practice on what you have been
  taught in that section, today's skill included.
- **A skill you have started.** Its next SAT lesson (10 minutes), a skill quiz
  of eight questions on it (15 minutes), then a mixed quiz of twelve questions
  across the skills you have been taught in the other section (25 minutes).
  Interleaving trains you to spot which method a question needs, the way the
  real test asks.

Nothing is quizzed before it has been taught, so on day one there are no
questions on topics you haven't met, and an hour's quiz stays locked until
that hour's lessons are done. The same rule holds outside the hour (see
[Staying on the course](#staying-on-the-course)). Quizzes are matched to your level in
each skill: mostly easy on a new skill, mostly hard near Mastered. The course
keeps the two sections level, gives every skill its first lesson before any
skill gets a second, avoids the skill of either of the last two days when it
has a choice, and holds back a harder lesson until your level in that skill
is ready for it. Once every lesson is learned, the lesson slot goes back to
your weakest skill as a refresher.

The plan is fixed for the day once it is made, so finishing the skill quiz
doesn't switch skills on you halfway through the hour.

**Once a week** (after your first three hours, once three quarters of a
section has been taught, and when you have done no timed practice for 7 days)
the hour becomes a **pacing day**: review, then one timed
module in your weaker section, then going over what you missed. "Not today"
puts the regular hour back. When the test is four weeks away or less, Today
also suggests a full adaptive test if you haven't taken one in the past week.
A week strip under the steps shows which days you finished the hour and how
many in a row, and a bar shows how far through the course you are.

**More than one hour a day.** Once the hour is done, **Keep going** offers
**Start another hour**: the next lessons in the course, set out the same way
(a new skill's basics and first SAT lesson, or an SAT lesson and quizzes on
it), never a timed module. Do as many as you like; each counts only its own
lessons and quizzes, and review done earlier in the day still counts. Stop
partway and the next day starts with the next lesson you haven't learned,
finishing a skill's unit first if you left one half done. Two hours a day
gets through the course in about two months instead of four. Keep going
also offers the next lesson on its own and another quiz on what you have
been taught.

Set your test date and the plan counts down to it; review intervals are capped
so everything comes back at least twice before test day.

**Review (spaced repetition).** Scheduling uses FSRS-4.5 with a 90% target
recall. Every question you miss on something you have been taught is scheduled to
come back: a day later, then at growing intervals while you keep getting it right.
A question you miss before its lesson has been taught is held instead: Review
lists the lessons it is waiting for, and it comes back the day after you learn
them. A right answer that was slow
(over 1.5 times the real pace) or flagged counts as Hard and comes back sooner.

**Lessons you learned** come back too, one question each, without the method on
screen: the day after you learn one, then after about 4 days, two weeks and
seven weeks while you keep getting it right. Math asks a newly generated
question, Reading and Writing one you have not answered while any are left, and
a basics lesson takes its four check questions in turn. Miss one (or press "I
guessed") and the lesson comes back tomorrow, first in line, and says "needs a
refresh" in the lesson lists until you get a later check right. It still counts
as learned, so the course does not reshuffle. At most six are offered a day.
Lessons learned before these checks existed join in at four a day.

**Flashcards** (383 of them in 8 decks: 200 Words in Context vocabulary cards,
weighted toward common words in their less common sense the way the test asks
them, plus punctuation, grammar, transitions, reading question types, Math
formulas, Desmos tricks and test-day strategy) are four-choice questions, the
way the test asks. Pick an answer and it is marked at once: the right choice in
green, yours in red if it was wrong, then the explanation. A right answer comes
back in a few days (the card says when); a miss comes back before the set ends
and again ten minutes later. If you got one right by guessing, "I guessed"
counts it as a miss. The choices are shuffled every time, so you learn the
answer rather than its position.

**A vocabulary word gets its definition first, then four questions.** The card
turns over to show what the word means and a sentence using it; a new word
turns by itself, and one you have met before waits so you can try to remember
it. Then the definition goes away and you answer four questions on that word:
what it means in a sentence, which situation is an example of it, which of
four sentences it fits, and which of four SAT-style texts it belongs in. Four
right is a pass, three brings the word back sooner, and two or fewer is a miss.
A word counts as two items toward the 25 that finish the daily review, because
it takes longer. If you stop halfway through a word, it isn't graded.

A skill's method page asks its cards the same
way, without grading them. New cards are introduced 15 a day, interleaved
across decks. The Review page lists every
deck with how much of it you have learned; open one to study only that deck.

**Skills.** All 30 skills on the test, each with four bubbles:

| Level | Needs |
|---|---|
| Attempted | 1 answer |
| Familiar | 4+ answers, 60%+ recent accuracy |
| Proficient | 8+ answers, 75%+ recent, 2+ medium or hard right |
| Mastered | 12+ answers, 85%+ recent, 3+ hard right |

"Recent" is the last 12 answers, so a level can drop as well as rise. Each
skill page lists what the next level needs and every way to practise it.

### Practice modes

**What do I know?** is the place to start if you want to see where you stand:
a full-length SAT with one question of every type, one per SAT lesson: 111 in
all, or just Reading and Writing (31) or Math (80). No timer, and you can resume
it later. After each answer you rate how well you knew it from 1 to 5, or press
"Just guessed"; "I don't know this at all" skips the answer. The results sort the
types into know, shaky and don't know yet, each linked to its lesson. It does not
change skill levels, and misses on lessons you have not learned stay on hold.
From then on the daily hour teaches the types you missed first, then ones not
checked, then shaky ones, and leaves what you know for last. What you know can
come up in quizzes without a lesson, and a mixed quiz keeps about a quarter of
its questions for it. Miss one of those later and it goes back to "don't know".

1. **Skill quiz.** Five questions on one skill, easiest first, explanation after
   each.
2. **Mixed quiz.** Ten questions across your four weakest skills in a section,
   from the skills you have been taught.
3. **Science set.** Only the science-context questions, on taught skills.
4. **Drill.** Freshly generated Math questions, on taught Math skills (or one
   skill from its page).
5. **Review.** Re-solve the missed questions that are due.
6. **Untimed by topic.** Filter by section, domain, difficulty, format and
   context. Full explanation immediately after each answer.
7. **Timed single module.** R&W 32 min / 27 questions, Math 35 min / 22
   questions, at the real question mix.
8. **Full practice test.** R&W Module 1, Module 2, 10-minute break, Math
   Module 1, Module 2. 98 questions, 2 h 14 min.
9. **Adaptive test.** Models the real mechanism: **multistage adaptive between
   modules, not per question.** Module 1 is the same mixed-difficulty form for
   everyone; overall Module 1 performance routes you to a harder or easier
   Module 2. Nothing re-adapts mid-module.

**How close the timed tests are.** The Reading and Writing skill mix and question
order were counted from College Board's eight published practice tests (4-11): for
example 9 Words in Context and exactly 1 Cross-Text question per test. Math
follows the published domain shares, spread evenly over the skills. The clock
keeps running on the review page, it cannot be hidden in the last five minutes,
and your Module 1 score and route stay hidden until the results. Questions you
have not answered come first; about three tests are mostly fresh before the
bank starts repeating, Math first.

### Staying on the course

A short quiz only asks about lessons you have been taught. A skill opens for
quizzes once you have learned one of its SAT lessons, or reached Familiar
through practice, and its quiz then keeps to questions whose lessons you have
learned (`js/taught.js` matches every question to its lessons). If you reached
Familiar without learning any of a skill's lessons, the whole skill counts as
taught. Until a skill opens, the app sends you to a lesson instead of a quiz.

What a wrong answer does depends on whether you had been taught it:

- **Taught.** Your next quizzes that cover the skill give that lesson up to three extra
  questions, until you get two in a row right. Missed lessons share at most
  half of a quiz.
- **Not taught yet.** The question goes on hold, and the answer card links the
  lesson it needs. This can only happen in practice by topic and timed tests.

- **Practice.** Mixed quiz, Science set and Math drill draw only on taught
  skills. With nothing taught in a section yet, the row reads "Learn first"
  and opens that section's next lesson in the course.
- **Skills.** "Suggested next" only suggests a quiz on a taught skill; before
  any, it offers the next lesson. An untaught skill's page lists its lessons
  and swaps the quiz, drill and flashcard rows for a link to its first
  lesson.
- **SAT lessons.** While a skill's basics lessons are unlearned, its SAT
  lessons point back to them ("New to this?").

Untimed practice by topic and the timed tests stay open, since you choose
them on purpose; both say they cover the whole test, including skills you
have not been taught yet.

### Scoring

Estimated section scores (200–800) and a combined total (400–1600), labelled as
estimates everywhere they appear. The base curve is the average of the score
tables College Board publishes for paper practice tests 4-11. College Board does
not publish how the adaptive test is scored, so the harder and easier routes are
adjusted from that curve with a simple model. It is not presented as
official-equivalent.

What the scoring *does* model faithfully is the adaptive design: the Module 2
route bounds the outcome. Routed to the easier second module, you cannot reach
the top of the scale no matter how many questions you get right. That is a real
property of the test, not a curve artefact.

### Lessons: the whole course

**Lessons** (`#/learn`) is the course: 154 lessons in all, grouped by section,
domain and skill. It assumes you know arithmetic and nothing else on the test,
so each skill opens with **basics** before its SAT lessons:

- **43 basics lessons** (13 Reading and Writing, 30 Math) teach what the SAT
  takes for granted: what makes a complete sentence, parts of speech, how to
  read a table or graph; letters that stand for numbers, solving an equation,
  slope, exponents, factoring, parabolas, percents, mean and median, area and
  volume, the Pythagorean theorem, sine, cosine and tangent, radians, and more.
- **111 SAT lessons** (31 Reading and Writing, 80 Math), one for every kind of
  question on the test.

Every skill page links to its lessons, and any lesson can be opened at any
time.

**Basics lessons** explain the idea in plain words, define each new term
(346 across the set), and work through examples one step at a time (112 in
all), with a figure where a picture helps. They end with **Check yourself**:
four questions, and three right marks the lesson learned. The choices come in
a new order each time; miss it and you reread and try again. Check answers
don't go into your question history or skill levels. How they are written
is in [docs/BASICS.md](docs/BASICS.md).

An SAT lesson counts as learned once you get one of its practice questions
right. The daily hour teaches a new skill's basics together with its first SAT
lesson, and one SAT lesson a day after that, so on its own the course takes 111
lesson days, a little over four months with the weekly pacing day off. Today
shows how far you are; with a test date set, it also says how many a day finish
the course a week before the test; another hour, or the next lesson from
**Keep going**, is where the extra ones come from.

**Reading and Writing lessons** each cover one kind of question within a skill;
Boundaries, for example, has five (joining two sentences, when no punctuation is
right, extra information, colons and lists, openers and end marks). Each has the
rule in a few sentences, the method as numbered steps, short right and wrong
sentences where they help, a worked example from the bank taken apart choice by
choice (you reveal one step at a time, the wrong choices first), the usual trap,
a link to the skill's flashcards, and practice questions from the bank, with the
ones you have not answered or got wrong coming first. Answers there go into your
history and come back in review like any other, but do not change your skill
level, which comes from quizzes and tests.

**Math lessons** are one per question generator, and they teach Desmos first.
Wherever the calculator can solve the question (77 of the 80 lessons), the idea,
the worked example and the usual trap are about what to type and what to read
off the screen, and the by-hand method is folded away under the finished
example. One-answer equations use Desmos's own solver: `3x_1+7 ~ 22` shows
`x_1 = 5`. The other three are about what a study shows, with nothing to type.
The course opens Math with **Desmos from zero**, and the other Math basics start
with a short Desmos part (js/desmos-lessons.js). Each lesson ends with a practice
question with fresh numbers, checked on the spot and followed by its own steps. The
**Picture it** sketch, where a lesson has one, appears with the last step.
Practice here is not recorded; solving one marks the lesson learned.

The steps are built from the question's own numbers, not written once for a
sample, so "Another example" and "Try another" always come with a correct
walkthrough. Generated questions in any practice mode show the same steps after
an answer, and bank questions of a known type show that type's Desmos idea with a
link to its lesson. **Show Desmos methods** (in every Math lesson) turns the Desmos
methods off everywhere for anyone who wants to learn and solve by hand.

### Calculator: real Desmos, plus an offline one

The Math section allows a calculator throughout, and the real test embeds
Desmos. Open the calculator with the **Calculator** button on any math question
or press `Alt+C`. It opens on **Desmos**: Desmos's own College Board page
(`desmos.com/testing/collegeboard/graphing`), the same calculator as test day,
shown in a draggable, resizable panel. A **Graphing / Scientific** switch in the
panel swaps to Desmos's College Board scientific calculator, which the real test
also offers; the choice is remembered. It is loaded only when you first open the
calculator, nothing from the app is sent to it, and it stays loaded between
questions so your graphs persist like they do in Bluebook. That page also
contacts Desmos's error-reporting service (bugsnag) by itself.

Desmos's terms do not allow bundling their code into the app, so it needs a
connection. The **Built-in** switch in the panel (remembered between visits)
selects an original calculator that works offline, and the panel uses it
automatically when the browser is offline. It has

- a scientific keypad with trig (DEG/RAD), logs, roots, powers, factorial,
  combinations/permutations, and a decimal-to-fraction converter;
- a graphing panel taking up to four functions, with pan, zoom, square-window,
  and a trace readout that snaps to the nearest curve;
- an expression parser that handles implicit multiplication (`2x`, `3(x+1)`),
  `sqrt16`, `|x|`, and `y = 2x + 3` form.

Expressions are *parsed*, never `eval`'d. A Math reference sheet matching the
one on the real test is at `Alt+R`.

### Bluebook-style test tools

Mark for review with an end-of-module review screen, a strikethrough tool on
answer choices, a question navigator showing answered/flagged state, and a
hideable countdown timer.

### Progress tracking

Per-domain accuracy, accuracy over a rolling window, median time per question,
automatically flagged weak domains, accuracy on science-context questions, the
state of your review queue, and score history across attempts. With
`serve.py` the record lives on the computer (SQLite, `progress_store.py`), so
every device sees the same one. Otherwise it lives in the browser's IndexedDB —
not localStorage, whose ~5–10 MB per-origin limit a real bank plus practice
history blows straight past. Exportable as JSON.

## 3D and speed

Two small [three.js](https://threejs.org) scenes: the answer sheet at the top
of Today, with one bubble per lesson, filled in as you learn them and the
pencil at your next one; and a burst of bubbles when you finish a set. They
load after the page is up, draw only while something moves, and don't appear at
all if your device asks for reduced motion or has no WebGL. Nothing moves
during a test. The vocabulary card's turn is plain CSS.

three.js is bundled in `js/vendor/three.min.js` (MIT licence beside it), so it
works offline. To rebuild it, put the classes `js/scene.js` uses in an
`entry.js` (`export { WebGLRenderer, Scene, ... } from 'three';`), then:

```
npm install three@0.188.0
npx esbuild@0.25 entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=three.min.js
```

`serve.py` compresses files and lets the browser keep its copy, checking each
time whether it has changed, so edits still show on the next load. `index.html`
lists the modules needed at the start so they load together; if you add or
remove an import, `tests/static.test.mjs` tells you what to change.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `A` `B` `C` `D` | Select that choice |
| `Shift` + letter | Cross out that choice |
| `←` `→` | Previous / next question |
| `M` | Mark for review |
| `Alt+C` | Calculator (Math only) |
| `Alt+R` | Reference sheet (Math only) |
| `Alt+T` | Open or close the tutor panel |
| `A` `B` `C` `D` or `1` `2` `3` `4` | Flashcards: pick that choice |
| `Enter` | Flashcards: next card, or the next step of a vocabulary word |

## Layout

```
index.html            shell
serve.py              local server, the tutor's endpoints (key, chat) and
                      shared progress (/api/progress)
progress_store.py     the progress record on the computer (SQLite)
tutor.py              the tutor: prompt, Claude call, giveaway check
css/styles.css        all styling; no external fonts
js/
  app.js              bootstrap + hash router
  db.js               IndexedDB
  bank.js             loading, seeding, blueprint-weighted module assembly
  framework.js        official blueprint constants
  session.js          session state machine, grading
  srs.js              FSRS-4.5 scheduling for questions, skills and flashcards
  cardquiz.js         one flashcard as a four-choice question
  vocab.js            a vocabulary word: definition, then four questions
  scene.js            the three.js scenes (loaded only when shown)
  vendor/             three.js, bundled
  mastery.js          skill levels and what to practise next
  taught.js           which lessons each question needs, and what is on hold
  check.js            "What do I know?": sorting answers and ratings into
                      know, shaky and don't know
  hour.js             the daily hour: today's plan and any extra hours,
                      which steps are done, the streak, the course order
                      and pace
  rw-lessons.js       the Reading and Writing lessons and which bank
                      questions each one uses
  basics/             the basics lessons that open each skill: index.js
                      (all of them, in course order) and one file per
                      domain
  gen/                Math question generators, each answer checked in code
  scoring.js          raw → estimated scaled score
  adaptive.js         between-module routing
  expr.js             expression parser/evaluator (no eval)
  calculator.js       calculator panel: Desmos frame + built-in scientific and
                      graphing calculator
  steps.js            step-by-step solutions and the Desmos-methods switch
  mathtext.js         LaTeX subset → MathML, with an HTML fallback; a long
                      inline formula can wrap after = or +, never inside
                      brackets
  tutor.js            the Ask tutor panel and the page snapshot sent with
                      each message
  tutor-context.js    lets question panes tell the tutor what's on them and
                      whether their answer is showing
  figure.js           declarative figures → inline SVG: geometry, graphs,
                      scatterplots, solids, bar charts, dot plots, number lines;
                      data tables, which scroll sideways on a narrow screen;
                      validateFigure() checks a figure without a DOM
  reference.js        Math reference sheet
  timer.js            countdown that survives tab throttling
  views/              today, home (practice + setup), review, skills, learn
                      (the lessons course), method (a skill's method as a
                      self-test), lessoncheck (a learned lesson back as one
                      question), check ("What do I know?"), practice, question, results, progress, guide
data/
  questions.json      the shipped bank
  flashcards.json     the flashcard deck
  vocab.json          definitions and extra questions for the vocabulary cards
  buckets/            per-domain-per-difficulty source files
  quarantine.json     items rejected by validation, with reasons
tools/
  verify_math.py      programmatic answer-key verification
  build_bank.py       validate + assemble the bank
tests/
  run-all.sh          runs every suite
  syntax.test.mjs     every module parses as ESM
  static.test.mjs     index.html's preload list matches the real imports
  grading.test.mjs    grading, scaling, routing
  expr.test.mjs       expression evaluator
  bank.test.mjs       bank structure, format mix, answer-key balance
  srs.test.mjs        spaced-repetition scheduling
  taught.test.mjs     which questions count as taught, missed lessons, holds
  taughtquiz.test.mjs quizzes keep to learned lessons (browser)
  check.test.mjs      "What do I know?": verdicts, levels, review
  knowcheck.test.mjs  the same test in the browser, PC and phone
  desmos.test.mjs     Math teaches Desmos first: steps, ideas, basics, order
  hour.test.mjs       the daily hour's plan, step status, streak, and a
                      day-by-day run of the whole course at one hour
                      a day and at two
  lessons.test.mjs    every R&W lesson is complete and every R&W question
                      belongs to exactly one lesson
  basics.test.mjs     every basics lesson is complete, its math renders,
                      its figures build, its checks are well formed, and
                      every skill's unit opens with its basics
  gen.test.mjs        every generator template, re-solved by its own check
  smoke.test.mjs      full browser walkthrough, lessons, no-outside-requests
                      assertion
  math.test.mjs       math rendering, calculator (Desmos stubbed), grid-in,
                      timing
  adaptive.test.mjs   routing, stage order, module composition
  daily.test.mjs      the daily hour in the browser: day one, basics
                      lessons and their check, another hour the same
                      day, pacing day, phone width
  recheck.test.mjs    learned lessons coming back in Review: right, missed,
                      guessed, and what Today counts
  vocab.test.mjs      a vocabulary word from card to grade, the 3D scenes,
                      and doing without them
  tutor_server.test.py  the giveaway check, prompt building, tutor endpoints
  progress_store.test.py  the progress record and its address checks
  phone.test.mjs      the phone layout: tab bar, More, quiz, short result
  shared.test.mjs     progress shared by a PC and a phone, copy-up, reset
  tutor.test.mjs      tutor panel, snapshot, answer hiding (fake mode)
docs/
  BASICS.md           the basics lessons: who they are for, their format
  FRAMEWORK.md        transcribed College Board blueprint tables
  QUESTION_SCHEMA.md  question format contract
  RESEARCH-2026.md    what changed for 2026–27 and the study research behind
                      the plan and review features
```

## Tests

```
./tests/run-all.sh
```

That runs everything and starts a server for the browser suites (reusing one
already on the port). Individually:

```
node tests/syntax.test.mjs      # every module parses as an ES module
node tests/static.test.mjs      # the preload list in index.html
node tests/expr.test.mjs        # expression evaluator
node tests/grading.test.mjs     # grading, scaling, adaptive routing
node tests/bank.test.mjs        # bank structure, format mix, key balance, flashcard choices
node tests/srs.test.mjs         # spaced-repetition scheduling
node tests/taught.test.mjs      # what counts as taught, and what is on hold
node tests/check.test.mjs       # "What do I know?" rules
node tests/hour.test.mjs        # the daily hour's plan, step status, course order
node tests/lessons.test.mjs     # Reading and Writing lessons and the course
node tests/basics.test.mjs      # every basics lesson, its math, figures and check
node tests/gen.test.mjs         # Math generators: 81 templates x 250 seeds
python3 tools/verify_math.py    # every Math answer key
python3 tools/build_bank.py --report --strict   # full validation, writes nothing
python3 tests/tutor_server.test.py  # giveaway check + tutor endpoints (fake mode)
python3 tests/progress_store.test.py  # the progress record + its address checks

python3 serve.py 8123 --local-progress &   # the browser suites need a server
node tests/smoke.test.mjs       # full walkthrough + offline assertion
node tests/math.test.mjs        # math rendering, calculator, grid-in, timing
node tests/adaptive.test.mjs    # routing, stage order, module composition
node tests/daily.test.mjs       # the daily hour, basics, another hour, pacing day, phone width
node tests/recheck.test.mjs     # learned lessons coming back in Review
node tests/taughtquiz.test.mjs  # quizzes keep to learned lessons
node tests/knowcheck.test.mjs   # "What do I know?", start to results
node tests/vocab.test.mjs       # vocabulary words and the 3D scenes
node tests/tutor.test.mjs       # tutor panel; starts its own fake-mode server
node tests/phone.test.mjs       # phone layout (390x844) and the PC view beside it
node tests/shared.test.mjs      # shared progress; starts its own server on 8131
```

The browser suites run against `--local-progress`, and `run-all.sh` refuses to
reuse a server on the port that keeps progress on the computer, so tests never
write into your real record. `shared.test.mjs` uses a throwaway record file.

The tutor suites run in fake mode (`SAT_TUTOR_FAKE=1`): canned replies, a
throwaway key file, and nothing sent to Anthropic, so they need no key and
never touch a saved one.

The browser suites need Playwright (`npm install playwright`); they use
whatever Chromium is already installed rather than downloading one.

**Current state: 624 questions (23 with figures), 0 rejected, 216/216 Math
answer keys verified programmatically, 154 lessons (43 basics, then 111 SAT
lessons: 31 Reading and Writing, 80 Math), 81 generator templates (21 with
figures) each checked on 250 seeds (20,250 generated questions, steps and
figures included), and 987 further assertions passing across twenty-one
suites.**

## Adding questions

The bank is deliberately built to grow. Each `data/buckets/*.json` file holds
one section x domain x difficulty slice, so an expansion pass is additive: write
more items into an existing bucket, or add a new bucket file, and rebuild.

Write a JSON array to `data/buckets/<section>-<domain>-<difficulty>.json`
following [`docs/QUESTION_SCHEMA.md`](docs/QUESTION_SCHEMA.md), then:

```
python3 tools/build_bank.py
```

Validation runs on every build: schema conformance, unique ids, no duplicate
choice text, no near-duplicate items, balanced `$` math delimiters in every
rendered field, R&W stimulus length, answer-position balance, and the full Math
verification pass. Rejected items land in `data/quarantine.json` with reasons
instead of silently shipping.

A new Reading and Writing question also needs a lesson: add its id to the
`questions` of the matching lesson in `js/rw-lessons.js` (easiest first), or
`lessons.test.mjs` fails. A Math generator template becomes a lesson through
its own `lesson` field (or joins another template's lesson with `sameAs`).

`.workflows/` holds the scripts used to author and audit the current bank —
`bank.js` writes and then independently re-verifies a slice of buckets,
`rebalance.js` flattens answer-key positions. They document how the bank was
produced and are the starting point for the next expansion pass; the app itself
does not read them.

## What this app does not claim

- **Scores are estimates.** The adaptive test's real scoring is not public.
- **The adaptive routing threshold is an approximation.** College Board does not
  publish it. This app routes at 65% correct on Module 1, within the commonly
  cited 60–70% range, and says so on screen.
- **No real College Board questions appear here.** Every item is original.
- **The tutor's answer check is a filter, not a proof.** It catches the usual
  ways of naming, confirming or ruling out an answer, and the tutor never has
  the key to begin with. A very indirect hint can still get through, and the
  tutor can make mistakes like any AI, so check what it tells you against the
  explanation once the answer is shown.
