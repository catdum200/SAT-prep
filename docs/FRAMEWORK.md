# Digital SAT Blueprint — sourced from College Board

All figures below are transcribed from College Board's *The Digital SAT Suite of
Assessments Specifications Overview* (satsuite.collegeboard.org/media/pdf/digital-sat-test-spec-overview.pdf)
and the *Assessment Framework for the Digital SAT Suite*. They are the SAT
figures, not the PSAT-related ones.

## Structure

| | Reading & Writing | Math |
|---|---|---|
| Modules | 2 | 2 |
| Questions per module | 27 (25 operational + 2 pretest) | 22 (20 operational + 2 pretest) |
| Time per module | 32 min | 35 min |
| Section total | 54 questions / 64 min | 44 questions / 70 min |

Full test: 98 questions, 134 minutes of testing time, plus a 10-minute break
between sections. Adaptive routing happens **between modules**, not per question.

## Reading & Writing — operational question distribution

| Domain | Official count | Share | Skill/knowledge testing points |
|---|---|---|---|
| Craft and Structure | 13–15 | ~28% | Words in Context; Text Structure and Purpose; Cross-Text Connections |
| Information and Ideas | 12–14 | ~26% | Central Ideas and Details; Command of Evidence (Textual); Command of Evidence (Quantitative); Inferences |
| Standard English Conventions | 11–15 | ~26% | Boundaries; Form, Structure, and Sense |
| Expression of Ideas | 8–12 | ~20% | Rhetorical Synthesis; Transitions |

100% multiple choice, 4 options each. Within a module, questions appear in domain
order — Craft and Structure, then Information and Ideas, then Standard English
Conventions, then Expression of Ideas — and are arranged easiest to hardest
within each group.

### Skill mix and order, counted from official tests

Counted on 2026-12-27 from the paper versions of practice tests 4-11 (66 R&W
questions each; a script classified them by question wording, so counts are
approximate except Cross-Text). Average per test: Words in Context 10.3, Text
Structure and Purpose 6.9, Cross-Text 1 (every test), Central Ideas 3.8, Command
of Evidence 8.5, Inferences 4.1, Conventions 15.5, Transitions 7.4, Rhetorical
Synthesis 7.1. They run in that order in every module. `RW_MODULE_PLANS` in
`js/framework.js` scales this to 54 questions.
Source: satsuite.collegeboard.org/media/pdf/sat-practice-test-N-digital.pdf, and
scoring-sat-practice-test-N-digital.pdf for the score tables.

## Math — operational question distribution

| Domain | Official count | Share | Skill/knowledge testing points |
|---|---|---|---|
| Algebra | 13–15 | ~35% | Linear equations in 1 variable; Linear equations in 2 variables; Linear functions; Systems of two linear equations in two variables; Linear inequalities in 1 or 2 variables |
| Advanced Math | 13–15 | ~35% | Equivalent expressions; Nonlinear equations in one variable and systems of equations in two variables; Nonlinear functions |
| Problem-Solving and Data Analysis | 5–7 | ~15% | Ratios, rates, proportional relationships, and units; Percentages; One-variable data; Two-variable data; Probability and conditional probability; Inference from sample statistics and margin of error; Evaluating statistical claims |
| Geometry and Trigonometry | 5–7 | ~15% | Area and volume; Lines, angles, and triangles; Right triangles and trigonometry; Circles |

Math mixes multiple-choice with student-produced response (SPR / "grid-in")
items. The Specifications Overview confirms both formats are used but does not
publish an exact split; College Board guidance and released practice forms put
SPR at roughly 25% of Math items, which is what this app targets. A calculator
is permitted for the entire Math section.
