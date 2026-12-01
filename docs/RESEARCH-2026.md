# Research notes — November 2026

Collected 2026-11-29 to steer the 2026 update of this app: what changed on the
SAT, what Khan Academy's course does well, and what the evidence says about
spaced repetition. **Every claim was re-checked on 2026-11-30** against the
sources linked below, and the corrections are folded in (see "What the re-check
changed" at the end). CONFIRMED means an official College Board page or
document said it; anything else is labelled.

## 1. The digital SAT, as of late 2026

**Format — no change.** College Board's "Changes for 2026–27 Testing" page lists
no change to question counts or timing.
<https://satsuite.collegeboard.org/digital/whats-on-the-test/structure>,
<https://satsuite.collegeboard.org/k12-educators/educator-experience/in-school/start/changes>

| Section | Modules | Questions | Time |
|---|---|---|---|
| Reading and Writing | 2 × 32 min | 54 (27 per module) | 64 min |
| Break | | | 10 min |
| Math | 2 × 35 min | 44 (22 per module) | 70 min |
| Total | | 98 | 2 h 14 min |

- Multistage adaptive between modules (CONFIRMED, structure page): "The first
  module of each section contains a broad mix of easy, medium, and hard
  questions"; the second module is "more difficult or less difficult" depending
  on performance in the first. College Board does not publish the routing rule;
  the app's 65% cut-off is its own stand-in.
- **Pretest questions: four per section** (CONFIRMED, Assessment Framework for
  the Digital SAT Suite, version 4, September 2026): "Each Reading and Writing
  test form consists of fifty-four questions, four of which are pretest, while
  each Math test form consists of forty-four questions, four of which are again
  pretest questions." They are not marked.
  <https://satsuite.collegeboard.org/media/pdf/assessment-framework-for-digital-sat-suite.pdf>
- **Question order** (CONFIRMED, structure page): in Reading and Writing,
  "questions that test similar skills and knowledge are grouped together and
  arranged from easiest to hardest"; in Math, "Across each module, questions are
  arranged from easiest to hardest." College Board does not publish the order of
  the R&W groups; Craft and Structure → Information and Ideas → Standard English
  Conventions → Expression of Ideas is the order students and tutors report.
- **No guessing penalty** (CONFIRMED, framework): the scoring "is, however, not
  the same as a 'guessing penalty' such as the one imposed on the SAT Suite
  tests administered prior to the 2015–2016 academic year."
- **Calculator** (CONFIRMED, calculator policy page): allowed on the whole Math
  section. "Bluebook contains an embedded Desmos calculator with two
  options—graphing or scientific", and students "can toggle between scientific
  and graphing options at any point in the Math section". Students may bring
  their own approved calculator instead.
  <https://satsuite.collegeboard.org/digital/what-to-bring-do/calculator-policy>

**Changes in 2026 (CONFIRMED, Bluebook "new and updated features" and the
2026–27 changes page):**
- Fall 2026: "Students can resize the calculator, view reference sheets in a
  compressed layout, and use zoom and pan."
- Spring 2026: a new full-length SAT practice test was added to Bluebook.
- Fall 2026: the minimum Windows version is Windows 11 24H2; Chromebooks must
  run Bluebook in verified mode (set in the Google Workspace Admin console).
- Fall 2026: students approved for the Text-to-Speech (Embedded) accommodation
  can take weekend SAT at any test center; they bring wired, non-Bluetooth
  headphones.
- Fall 2026: new full-length PSAT/NMSQT, PSAT 10 and PSAT 8/9 practice tests
  ("in late summer").
- From 2026-11-30, educators can see students' Bluebook practice results in the
  K–12 Reporting Portal.
<https://bluebook.collegeboard.org/test-admin/new-updated-features>

**Announced for spring 2027 (CONFIRMED, 2026–27 changes page):**
- Score reports add a **Science Practices and Foundations** score. It "is not a
  section score like Math or Reading and Writing and does not count toward the
  student's total SAT score. It is also not sent to colleges." It gives "a
  fuller picture of the science-related skills they already demonstrate through
  the SAT."
- **Not stated:** which questions feed it, or its scale. That it comes from the
  science-context questions (passages about experiments and data, Math set in
  scientific situations) is this app's inference, because the SAT has no
  science section. The app tags such questions `context: "science"` and reports
  accuracy on them separately, and its text says "likeliest source".
- An enhanced Career Insights section on score reports.

**Official skill taxonomy** (CONFIRMED,
<https://satsuite.collegeboard.org/practice/content-domains> and the framework)
matches `js/framework.js`. College Board lists Command of Evidence as one skill;
this app keeps the textual/quantitative split because they are drilled
differently.

**Question banks.** College Board's Student Question Bank filters by
assessment, test, domain, skill and difficulty (sign-in required).
<https://satsuite.collegeboard.org/practice/student-question-bank>

**Could not confirm from a public page** (kept, but treat as unverified):
- Grid-in entry limits (5 characters, 6 with a negative sign). These come from
  Bluebook's on-screen directions; no public page we could load states them.
  The app's flashcard and input limit follow them.
- The exact formula list on the Math reference sheet (we list the long-standing
  one: area and circumference of a circle, rectangle and triangle area,
  Pythagorean theorem, the two special right triangles, and the volumes of a
  rectangular prism, cylinder, sphere, cone and pyramid).
- Whether Bluebook shows Math figures beside or above the question.

Note: in November 2026 College Board pages carry a banner saying new account
creation is temporarily disabled "in response to unauthorized activity". It
does not affect this app.

## 2. Khan Academy's Digital SAT course

- Khan's "Official SAT® Prep" page (khanacademy.org/test-prep/digital-sat, read
  2026-11-30) lists two courses, **SAT Math** and **SAT Reading and Writing**,
  plus "Math: Get ready courses" and free tutoring through Schoolhouse. Free.
  College Board's help page says full-length practice tests are in Bluebook,
  not Khan (not re-confirmed on 2026-11-30).
  <https://satsuite.collegeboard.org/digital/help-center/whats-included-new-digital-sat-practice-course-khan-academy>
- R&W was rebuilt into 11 units "referencing the Reading and Writing domains",
  each skill taught at **Foundations, Medium and Advanced** levels. "Instead of
  quizzes, learners will encounter unit tests that cover three to four skills."
  The **SAT Reading and Writing Challenge** unit (six exercises, free,
  mastery-enabled) was added on 2026-08-17.
  <https://blog.khanacademy.org/introducing-khan-academys-expanded-digital-sat-reading-writing-course>,
  <https://blog.khanacademy.org/?p=22037>
- Mastery: learners keep "leveling up their mastery, reviewing hints and
  explanations".
- Evidence: College Board's release of 2017-05-08 says 20 hours of Official SAT
  Practice on Khan Academy was "associated with" a 115-point average gain, and
  6–8 hours with about 90 points. Correlational, and about the redesigned paper
  SAT first given in March 2016, not the digital test.
  <https://newsroom.collegeboard.org/new-data-links-20-hours-personalized-official-sat-practice-khan-academy-115-point-average-score>

**What this app borrows (ideas, not content):** per-skill mastery tiers,
difficulty levels with a challenge tier, short mixed-skill quizzes,
explanation after every miss, and a recommended next skill.

## 3. Spaced repetition and practice design

- **FSRS-4.5** (open-spaced-repetition): retrievability
  `R(t,S) = (1 + 19/81 · t/S)^-0.5`; next interval for desired retention r is
  `I = (81/19) · S · (r^-2 − 1)`; default weights
  `0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474,
  0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755`.
  All 17 re-checked. The wiki page now leads with FSRS-7 (34 parameters, edited
  2026-11-16); FSRS-4.5 is still documented there and is what this app runs.
  <https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm>
- Anki's default desired retention is 0.90.
  <https://docs.ankiweb.net/deck-options.html>
- **Exam dates:** Cepeda, Vul, Rohrer, Wixted & Pashler (2008), Psychological
  Science: "the optimal gap declined from about 20 to 40% of a 1-week test delay
  to about 5 to 10% of a 1-year test delay". The app caps every interval so
  cards come due before test day.
  <https://pubmed.ncbi.nlm.nih.gov/19076480/> (abstract read via Europe PMC)
- **Testing effect:** Roediger & Karpicke (2006), Psychological Science: on
  delayed tests, "prior testing produced substantially greater retention than
  studying". <https://pubmed.ncbi.nlm.nih.gov/16507066/>
- **Interleaving:** Rohrer, Dedrick & Burgess (2014), Psychonomic Bulletin &
  Review: grade 7 math, n = 140, nine weeks of practice, then an unannounced
  test two weeks later: interleaved 72% vs blocked 38%, d = 1.05.
  <https://link.springer.com/article/10.3758/s13423-014-0588-3>
- **Missed problems** come back as a fresh variant of the same skill where a
  generator exists, so review practises the method rather than recalling one
  answer.

## 4. Desmos, College Board version (checked live, 2026-11-30)

Opened <https://www.desmos.com/testing/collegeboard/graphing> in Chrome and
checked every Desmos instruction the app gives:

- The header reads "Graphing Calculator | College Board Version". A scientific
  version is at `/testing/collegeboard/scientific`; the app offers both.
- It starts in **radians**. Degrees/Radians is at the bottom of the wrench
  (Graph Settings) menu, which also holds the axis ranges.
- The **+** menu offers expression, table and inference.
- Typing `y=kx^2` offers "add slider"; the slider starts at k = 1, range −10 to 10.
- `y_1 ~ mx_1 + b` regression on a table works; `mean`, `median`, `max`, `min`
  of a list work.
- Clicking a selected curve shows grey points at its intercepts, intersections
  and vertex.
- Zoom controls are **+** and **−** at the top right, plus a home button once
  you have moved the view. There is no "zoom fit" button; the one step that
  said so was fixed.

## What the re-check changed (2026-11-30)

- Pretest count: "commonly reported as 2 per module" → four per section
  (framework). Fixed in the guide and a flashcard.
- R&W order: the specific domain order is now labelled as reported by students
  and tutors, not by College Board.
- Science Practices and Foundations: "drawn from science-context questions" is
  now labelled as the likeliest source, not a fact; added "not sent to
  colleges" where it was missing (home, Progress, README, flashcard).
- Text-to-speech wording, the reference-sheet wording, and "Everyone gets the
  same Module 1" (now: every Module 1 has the same broad mix) corrected in the
  guide. The "bounded ceiling" of the easier Module 2 is now "widely reported",
  and the routing threshold is called the app's own stand-in.
- Khan: course names, the Challenge unit date, the exact study wording and
  "redesigned paper SAT", not "old SAT".
- Desmos: the "zoom-fit button" step; the app now has Desmos Scientific too.
