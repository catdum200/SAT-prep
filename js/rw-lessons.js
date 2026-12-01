/**
 * Reading and Writing lessons: every kind of question in the section, split
 * the way the questions themselves split (Boundaries has five, for example:
 * joining sentences, no punctuation, extra information, colons and lists,
 * openers and end marks).
 *
 * Each lesson teaches one rule or method and owns the bank questions that test
 * it. Those supply the worked example, where each choice's note is shown one
 * at a time, and the practice. Every Reading and Writing question in the bank
 * belongs to exactly one lesson; tests/lessons.test.mjs checks that.
 *
 * Kept free of DOM and database code so Node tests can import it.
 *
 * Adding questions to the bank? Add each new Reading and Writing id to the
 * `questions` list of the lesson it tests, or the lessons test fails.
 */

export const RW_LESSONS = [
  /* ------------------------------------------------ Craft and Structure */
  {
    id: 'rw-wic-precise',
    skill: 'Words in Context',
    difficulty: 'easy',
    title: 'Pick the most precise word',
    idea: 'Most Words in Context questions put a blank in a sentence and ask for "the most logical and precise word or phrase." The text always holds the clue that pins the blank down: a restatement, a contrast, or a cause.',
    steps: [
      'Cover the choices. Read the whole text, not only the sentence with the blank.',
      'Find the clue. A colon, "that is," or an example after the blank restates it; "although," "but," and "yet" reverse it.',
      'Say your own word for the blank, even a plain one such as "rare" or "careful."',
      'Pick the choice closest to your word, then reread the sentence with it in place. It has to fit the logic and the tone.',
    ],
    examples: [
      { ok: true, text: 'Though the film\'s premise is familiar, its execution is entirely original.', note: '"Though ... entirely original" means the blank is the opposite of original.' },
      { ok: false, text: 'Though the film\'s premise is innovative, its execution is entirely original.', note: 'On topic, but it breaks the contrast "though" sets up.' },
    ],
    trap: 'Words that fit the topic but not the logic. All four choices may suit a sentence about science; only one goes in the direction the clue requires (positive or negative, more or less).',
    questions: [
      'rw-cs-easy-001', 'rw-cs-easy-002', 'rw-cs-easy-003', 'rw-cs-easy-004', 'rw-cs-easy-011',
      'rw-cs-easy-012', 'rw-cs-easy-013', 'rw-cs-easy-014', 'rw-cs-easy-023', 'rw-cs-easy-025',
      'rw-cs-medium-001', 'rw-cs-medium-002', 'rw-cs-medium-003', 'rw-cs-medium-004', 'rw-cs-medium-011',
      'rw-cs-medium-012', 'rw-cs-medium-013', 'rw-cs-medium-014', 'rw-cs-medium-023', 'rw-cs-medium-025',
      'rw-cs-hard-001', 'rw-cs-hard-002', 'rw-cs-hard-003', 'rw-cs-hard-004', 'rw-cs-hard-011',
      'rw-cs-hard-012', 'rw-cs-hard-013', 'rw-cs-hard-014', 'rw-cs-hard-023', 'rw-cs-hard-025',
    ],
  },
  {
    id: 'rw-wic-meaning',
    skill: 'Words in Context',
    difficulty: 'medium',
    title: 'What a word most nearly means',
    idea: 'Some questions quote a common word from the text and ask what it "most nearly means" as used there. These words have several meanings, and the one the sentence uses is often not the first that comes to mind.',
    steps: [
      'Find the word in the text and reread its whole sentence.',
      'Replace the word with your own word or short phrase that keeps the sentence\'s meaning.',
      'Pick the choice that matches your replacement, then put it into the sentence to check it reads naturally and means the same.',
    ],
    examples: [
      { ok: true, text: 'The rich soil of the delta = fertile soil.' },
      { ok: false, text: 'The rich soil of the delta = wealthy soil.', note: 'A real meaning of "rich," just not this one.' },
    ],
    trap: 'The word\'s most familiar meaning. Every wrong choice is a real meaning of the word, only not the one this sentence uses.',
    questions: [
      'rw-cs-easy-024', 'rw-cs-easy-026', 'rw-cs-medium-024', 'rw-cs-medium-026', 'rw-cs-hard-024',
      'rw-cs-hard-026',
    ],
  },
  {
    id: 'rw-tsp-purpose',
    skill: 'Text Structure and Purpose',
    difficulty: 'easy',
    title: 'The main purpose of a text',
    idea: 'A purpose question asks why the author wrote the whole text: to explain, argue, describe, compare, or challenge a view. Each answer starts with a verb, and the verb has to be right before anything else matters.',
    steps: [
      'After reading, say in a few words what the text does as a whole, such as "it describes a find and explains why it surprised researchers."',
      'Check each choice\'s verb against the text. Does the text argue, or only describe? Does it criticize, or only mention?',
      'Check that the rest of the choice covers the whole text, not one sentence of it.',
    ],
    trap: 'A choice that names a real detail but covers only part of the text, or a verb that is too strong ("refute," "criticize") for a text that only reports.',
    questions: [
      'rw-cs-easy-007', 'rw-cs-easy-015', 'rw-cs-easy-017', 'rw-cs-easy-027', 'rw-cs-easy-030',
      'rw-cs-medium-029', 'rw-cs-hard-028',
    ],
  },
  {
    id: 'rw-tsp-function',
    skill: 'Text Structure and Purpose',
    difficulty: 'medium',
    title: 'What one sentence does',
    idea: 'A function question points at one sentence and asks what job it does: introduces a claim, gives an example, presents an opposing view, explains a cause, or draws a conclusion. The answer is about its role, not its content.',
    steps: [
      'Read the whole text and find its main point.',
      'Look at the sentences just before and just after the one asked about.',
      'Ask how it connects: does it support the point before it, turn against it, give an example of it, or explain why?',
      'Pick the choice with that role, and check that what it says the sentence relates to is right.',
    ],
    trap: 'A choice that restates what the sentence says but gives it the wrong job, or ties it to the wrong part of the text.',
    questions: [
      'rw-cs-easy-005', 'rw-cs-easy-016', 'rw-cs-easy-028', 'rw-cs-medium-005', 'rw-cs-medium-007',
      'rw-cs-medium-016', 'rw-cs-medium-017', 'rw-cs-medium-028', 'rw-cs-hard-005', 'rw-cs-hard-007',
      'rw-cs-hard-015', 'rw-cs-hard-017', 'rw-cs-hard-027', 'rw-cs-hard-030',
    ],
  },
  {
    id: 'rw-tsp-structure',
    skill: 'Text Structure and Purpose',
    difficulty: 'medium',
    title: 'The overall structure of a text',
    idea: 'A structure answer lists the text\'s moves in order, such as "It introduces a puzzle, describes a proposed explanation, and then notes a problem with it." Every move has to happen, in that order.',
    steps: [
      'Label each sentence or two in a word: background, claim, example, objection, result.',
      'Join your labels in order into a short description of your own.',
      'Check each choice part by part. One wrong part, or the right parts in the wrong order, rules it out.',
    ],
    trap: 'A choice whose first half is perfect. Read to the end: the second half often adds a move the text never makes, such as "proposes a solution" or "rejects the theory."',
    questions: [
      'rw-cs-easy-006', 'rw-cs-easy-018', 'rw-cs-easy-029', 'rw-cs-medium-006', 'rw-cs-medium-015',
      'rw-cs-medium-018', 'rw-cs-medium-027', 'rw-cs-medium-030', 'rw-cs-hard-006', 'rw-cs-hard-016',
      'rw-cs-hard-018', 'rw-cs-hard-029',
    ],
  },
  {
    id: 'rw-ctc-respond',
    skill: 'Cross-Text Connections',
    difficulty: 'easy',
    title: 'How would one author respond to the other?',
    idea: 'Two short texts discuss one topic. Most questions ask how the author of Text 2 would respond to a specific claim or finding in Text 1. Answer from what Text 2 actually says, nothing more.',
    steps: [
      'Find the exact claim in Text 1 that the question names, and put it in your own words.',
      'Sum up Text 2\'s position in a sentence. Look for its turn, often at "but," "however," or "yet."',
      'Decide whether Text 2\'s author would agree, disagree, or agree only with a condition.',
      'Pick the choice that states that reaction and that Text 2 supports.',
    ],
    trap: 'Choices that respond to the general topic instead of the specific claim, and choices that are too extreme. Text 2 often limits Text 1 ("only in some conditions") rather than calling it wrong.',
    questions: [
      'rw-cs-easy-008', 'rw-cs-easy-010', 'rw-cs-easy-019', 'rw-cs-easy-020', 'rw-cs-easy-022',
      'rw-cs-easy-031', 'rw-cs-easy-032', 'rw-cs-medium-008', 'rw-cs-medium-009', 'rw-cs-medium-022',
      'rw-cs-medium-031', 'rw-cs-medium-034', 'rw-cs-hard-008', 'rw-cs-hard-010', 'rw-cs-hard-020',
      'rw-cs-hard-022', 'rw-cs-hard-033',
    ],
  },
  {
    id: 'rw-ctc-relation',
    skill: 'Cross-Text Connections',
    difficulty: 'medium',
    title: 'How the two texts relate',
    idea: 'Other paired-text questions ask about both texts at once: how they relate, what both authors would agree with, or how one author would describe the other\'s view.',
    steps: [
      'Sum up each text in a few words before you read the choices.',
      'Name the relationship: Text 2 supports, challenges, qualifies (accepts with limits), or extends (applies to a new case) Text 1.',
      'For "both would agree," pick a statement that each text supports on its own. Sharing a topic is not enough.',
    ],
    trap: 'Choices that are true of one text only. Check every choice against both texts.',
    questions: [
      'rw-cs-easy-009', 'rw-cs-easy-021', 'rw-cs-easy-033', 'rw-cs-easy-034', 'rw-cs-medium-010',
      'rw-cs-medium-019', 'rw-cs-medium-020', 'rw-cs-medium-021', 'rw-cs-medium-032', 'rw-cs-medium-033',
      'rw-cs-hard-009', 'rw-cs-hard-019', 'rw-cs-hard-021', 'rw-cs-hard-031', 'rw-cs-hard-032',
      'rw-cs-hard-034',
    ],
  },

  /* --------------------------------------------- Information and Ideas */
  {
    id: 'rw-cid-main',
    skill: 'Central Ideas and Details',
    difficulty: 'easy',
    title: 'The main idea',
    idea: 'The main idea is the one claim the whole text exists to make. Every other sentence is background, an example, or support for it. It often sits in the last sentence or right after a turn such as "however."',
    steps: [
      'Read the whole text once, watching for a turn ("but," "however," "in fact") or a closing sentence that sums up.',
      'Say the point in one sentence of your own before you look at the choices.',
      'Pick the choice that matches it and covers the whole text.',
    ],
    trap: 'Too narrow (a true detail from one sentence), too broad (more than the text claims), or a view the text mentions only to reject.',
    questions: [
      'rw-ii-easy-001', 'rw-ii-easy-003', 'rw-ii-easy-011', 'rw-ii-easy-013', 'rw-ii-easy-023',
      'rw-ii-medium-001', 'rw-ii-medium-003', 'rw-ii-medium-011', 'rw-ii-medium-013', 'rw-ii-medium-023',
      'rw-ii-medium-024', 'rw-ii-hard-001', 'rw-ii-hard-002', 'rw-ii-hard-003', 'rw-ii-hard-011',
      'rw-ii-hard-012', 'rw-ii-hard-013', 'rw-ii-hard-023', 'rw-ii-hard-024',
    ],
  },
  {
    id: 'rw-cid-detail',
    skill: 'Central Ideas and Details',
    difficulty: 'easy',
    title: 'Find the stated detail',
    idea: 'Questions that begin "According to the text" ask for something the text states directly. The answer paraphrases one specific part of it; no inference is needed.',
    steps: [
      'Find the thing the question asks about in the text.',
      'Read that sentence and the one after it closely.',
      'Pick the choice that restates what the text says there. You should be able to point to the line.',
    ],
    trap: 'Choices that reuse the text\'s own words but connect them wrongly, such as swapping which thing caused which.',
    questions: [
      'rw-ii-easy-002', 'rw-ii-easy-012', 'rw-ii-easy-024', 'rw-ii-easy-025', 'rw-ii-medium-002',
      'rw-ii-medium-012', 'rw-ii-medium-025', 'rw-ii-hard-025',
    ],
  },
  {
    id: 'rw-coe-support',
    skill: 'Command of Evidence (Textual)',
    difficulty: 'easy',
    title: 'Findings that support or weaken a claim',
    idea: 'The text states a hypothesis or claim, and the question asks which finding, "if true," would most strongly support or weaken it. You do not judge whether the finding is likely, only what it would mean for the claim.',
    steps: [
      'Find the exact claim and turn it into a prediction: "if this is right, we should see ..."',
      'Note whether the question wants support or weakening.',
      'For support, pick the finding that matches the prediction. For weakening, pick the one that contradicts it.',
      'Check the finding is about the same things as the claim: the same group, cause, and result.',
    ],
    trap: 'A finding on the right topic that does not test the claim\'s specific link, and mixing up support with weaken.',
    questions: [
      'rw-ii-easy-004', 'rw-ii-easy-005', 'rw-ii-easy-014', 'rw-ii-easy-015', 'rw-ii-easy-016',
      'rw-ii-easy-026', 'rw-ii-easy-028', 'rw-ii-medium-004', 'rw-ii-medium-005', 'rw-ii-medium-014',
      'rw-ii-medium-016', 'rw-ii-medium-026', 'rw-ii-medium-028', 'rw-ii-hard-004', 'rw-ii-hard-005',
      'rw-ii-hard-014', 'rw-ii-hard-016', 'rw-ii-hard-026', 'rw-ii-hard-028',
    ],
  },
  {
    id: 'rw-coe-quote',
    skill: 'Command of Evidence (Textual)',
    difficulty: 'medium',
    title: 'The quotation that shows a claim',
    idea: 'The text makes a claim about a poem, novel, or historical document, and the choices are quotations from it. The right one shows exactly what the claim says, every part of it.',
    steps: [
      'Split the claim into its parts. "The speaker admires the city but feels uneasy in it" has two.',
      'Read each quotation and ask whether it shows every part.',
      'Reject quotations that show only one part, or the opposite.',
    ],
    trap: 'A vivid quotation about the right subject that does not show the claim\'s particular point, or shows only half of it.',
    questions: [
      'rw-ii-easy-027', 'rw-ii-medium-015', 'rw-ii-medium-027', 'rw-ii-hard-015', 'rw-ii-hard-027',
    ],
  },
  {
    id: 'rw-coeq-data',
    skill: 'Command of Evidence (Quantitative)',
    difficulty: 'easy',
    title: 'Use the table or graph',
    idea: 'A text makes a claim and a table or graph gives data. The answer describes the data accurately and supports, or completes, that specific claim.',
    steps: [
      'Read the claim first. What comparison or trend does it need?',
      'Read the graphic\'s title, labels, units, and key.',
      'Check each choice twice: is it accurate to the data, and does it support the claim? Many choices pass only the first check.',
      'Pick the one that passes both.',
    ],
    trap: 'True statements about the data that do not address the claim, and choices that compare the wrong rows, years, or groups.',
    questions: [
      'rw-ii-easy-006', 'rw-ii-easy-007', 'rw-ii-easy-017', 'rw-ii-easy-018', 'rw-ii-easy-019',
      'rw-ii-easy-029', 'rw-ii-easy-030', 'rw-ii-easy-031', 'rw-ii-medium-006', 'rw-ii-medium-007',
      'rw-ii-medium-017', 'rw-ii-medium-018', 'rw-ii-medium-019', 'rw-ii-medium-029', 'rw-ii-medium-030',
      'rw-ii-medium-031', 'rw-ii-hard-006', 'rw-ii-hard-007', 'rw-ii-hard-017', 'rw-ii-hard-018',
      'rw-ii-hard-019', 'rw-ii-hard-029', 'rw-ii-hard-030', 'rw-ii-hard-031',
    ],
  },
  {
    id: 'rw-inf-complete',
    skill: 'Inferences',
    difficulty: 'easy',
    title: 'Complete the text logically',
    idea: 'The text ends with a blank, and you choose the conclusion that follows most logically. The right answer is the one the text forces, with the smallest step beyond what it says.',
    steps: [
      'Follow the reasoning: what has been set up? Often a finding and a limit on it, or two facts that combine.',
      'Predict the ending in your own words before reading the choices.',
      'Pick the choice that must be true given the text. Drop any you can justify only with outside knowledge or an extra assumption.',
    ],
    trap: 'Choices that go further than the evidence, that reverse a relationship, or that bring in something the text never mentions.',
    questions: [
      'rw-ii-easy-008', 'rw-ii-easy-009', 'rw-ii-easy-010', 'rw-ii-easy-020', 'rw-ii-easy-021',
      'rw-ii-easy-022', 'rw-ii-easy-032', 'rw-ii-easy-033', 'rw-ii-easy-034', 'rw-ii-medium-008',
      'rw-ii-medium-009', 'rw-ii-medium-010', 'rw-ii-medium-020', 'rw-ii-medium-021', 'rw-ii-medium-022',
      'rw-ii-medium-032', 'rw-ii-medium-033', 'rw-ii-medium-034', 'rw-ii-hard-008', 'rw-ii-hard-009',
      'rw-ii-hard-010', 'rw-ii-hard-020', 'rw-ii-hard-021', 'rw-ii-hard-022', 'rw-ii-hard-032',
      'rw-ii-hard-033', 'rw-ii-hard-034',
    ],
  },

  /* ---------------------------------------- Standard English Conventions */
  {
    id: 'rw-bnd-join',
    skill: 'Boundaries',
    difficulty: 'easy',
    title: 'Joining two complete sentences',
    idea: 'When two complete sentences (independent clauses) meet, only a few joins are allowed: a period, a semicolon, a comma plus a FANBOYS word (for, and, nor, but, or, yet, so), or a colon when the second explains the first. A comma alone is a comma splice.',
    steps: [
      'Read the words on each side of the blank.',
      'Ask whether the part before could stand alone as a sentence, and whether the part after could.',
      'If both can, use a period, a semicolon, or a comma plus FANBOYS. If one cannot, none of those work; usually a comma or nothing fits.',
      'Make sure the choice does not join twice: a semicolon plus "and" is wrong.',
    ],
    examples: [
      { ok: true, text: 'The tide rose; the boats floated free.' },
      { ok: true, text: 'The tide rose, and the boats floated free.' },
      { ok: false, text: 'The tide rose, the boats floated free.', note: 'A comma splice.' },
      { ok: false, text: 'The tide rose, however, the boats stayed put.', note: '"However" is not a FANBOYS word: use "rose; however, the boats".' },
    ],
    trap: 'A comma alone between two complete sentences, including before "however" or "therefore," which are not joining words.',
    questions: [
      'rw-sec-easy-001', 'rw-sec-easy-011', 'rw-sec-medium-002', 'rw-sec-medium-011', 'rw-sec-medium-026',
      'rw-sec-hard-014', 'rw-sec-hard-026',
    ],
  },
  {
    id: 'rw-bnd-none',
    skill: 'Boundaries',
    difficulty: 'easy',
    title: 'When no punctuation is right',
    idea: 'Many Boundaries answers have no punctuation at all. A single comma must never split a subject from its verb, a verb from its object, a preposition from its object, or a noun from a clause that says which one is meant.',
    steps: [
      'Find the subject and its verb near the blank.',
      'If the blank falls between them, or between a verb and what it acts on, use no punctuation.',
      'If a phrase sits between subject and verb, it takes two commas (extra) or none (needed), never one.',
    ],
    examples: [
      { ok: true, text: 'The ferries that cross the strait each morning carry mail.' },
      { ok: false, text: 'The ferries that cross the strait each morning, carry mail.', note: 'One comma splits the subject from its verb.' },
    ],
    trap: 'Adding a comma where you would pause aloud. Long subjects make you want to pause before the verb, but a comma there is wrong.',
    questions: [
      'rw-sec-easy-009', 'rw-sec-easy-016', 'rw-sec-easy-023', 'rw-sec-easy-024', 'rw-sec-medium-004',
      'rw-sec-medium-014', 'rw-sec-hard-002', 'rw-sec-hard-016',
    ],
  },
  {
    id: 'rw-bnd-extra',
    skill: 'Boundaries',
    difficulty: 'medium',
    title: 'Setting off extra information',
    idea: 'Extra information, a phrase you could remove without changing which thing the sentence means, is set off by a matching pair: two commas, two dashes, or two parentheses. Information needed to say which one is meant takes no marks.',
    steps: [
      'Find where the extra phrase starts and ends. One of its marks is usually already in the sentence.',
      'Match it: a phrase opened with a dash closes with a dash; one opened with a comma closes with a comma.',
      'To test whether it is extra, remove it. If the sentence still says which thing is meant, it is extra and needs the pair.',
      'Names after a noun: "the poet Rita Dove" takes no commas (which poet?); "her mentor, Rita Dove," takes commas when she had one mentor.',
    ],
    examples: [
      { ok: true, text: 'The bridge, built in 1887, still carries trains.' },
      { ok: false, text: 'The bridge, built in 1887 — still carries trains.', note: 'Opened with a comma, closed with a dash.' },
    ],
    trap: 'Mixing marks, and leaving off the closing mark because the extra phrase is long.',
    questions: [
      'rw-sec-easy-003', 'rw-sec-easy-013', 'rw-sec-easy-014', 'rw-sec-easy-026', 'rw-sec-easy-028',
      'rw-sec-medium-001', 'rw-sec-medium-012', 'rw-sec-medium-016', 'rw-sec-medium-023',
      'rw-sec-medium-024', 'rw-sec-medium-025', 'rw-sec-medium-028', 'rw-sec-hard-001', 'rw-sec-hard-013',
      'rw-sec-hard-024', 'rw-sec-hard-025', 'rw-sec-hard-027', 'rw-sec-hard-028',
    ],
  },
  {
    id: 'rw-bnd-colon',
    skill: 'Boundaries',
    difficulty: 'medium',
    title: 'Colons, lists, and semicolons in a series',
    idea: 'A colon must follow a complete sentence, and it introduces what that sentence sets up: a list, an explanation, or an example. Items in a list are separated by commas, unless the items have commas inside them; then semicolons separate the items.',
    steps: [
      'Before choosing a colon, check that the words before it form a complete sentence.',
      'In a list, use the same separator between every item.',
      'If any item has its own comma (a city and its country, a name and a title), separate the items with semicolons.',
    ],
    examples: [
      { ok: true, text: 'The kit holds three tools: a map, a compass, and a whistle.' },
      { ok: false, text: 'The kit holds: a map, a compass, and a whistle.', note: '"The kit holds" is not a complete sentence.' },
      { ok: true, text: 'They toured Lyon, France; Turin, Italy; and Basel, Switzerland.' },
    ],
    trap: 'A colon straight after a verb ("includes:", "are:") or a preposition ("such as:"), and switching between commas and semicolons partway through a list.',
    questions: [
      'rw-sec-easy-005', 'rw-sec-easy-012', 'rw-sec-easy-025', 'rw-sec-medium-005', 'rw-sec-medium-013',
      'rw-sec-medium-027', 'rw-sec-hard-003', 'rw-sec-hard-005', 'rw-sec-hard-011', 'rw-sec-hard-012',
      'rw-sec-hard-023',
    ],
  },
  {
    id: 'rw-bnd-intro',
    skill: 'Boundaries',
    difficulty: 'medium',
    title: 'Openers and end marks',
    idea: 'An opening phrase or dependent clause ("Although ...," "When ...," "After the storm ...") is followed by a comma before the main clause. End marks follow meaning: a direct question takes a question mark, and a question reported inside a statement takes a period.',
    steps: [
      'If the sentence opens with a word such as although, because, when, if, or while, find where that clause ends. The comma goes there, before the main subject.',
      'Never put a semicolon or period after an opening dependent clause; it cannot stand alone.',
      'For end marks, ask whether the sentence itself asks something ("Did the plan work?") or reports a question ("She asked whether the plan worked.").',
    ],
    examples: [
      { ok: true, text: 'Although the dam held, the valley flooded.' },
      { ok: false, text: 'Although the dam held; the valley flooded.', note: 'The opening clause cannot stand alone.' },
      { ok: false, text: 'She asked whether the plan worked?', note: 'A reported question ends with a period.' },
    ],
    trap: 'A period or semicolon after an opening dependent clause, which leaves a fragment, and a question mark on a reported question.',
    questions: [
      'rw-sec-easy-007', 'rw-sec-easy-015', 'rw-sec-easy-027', 'rw-sec-medium-003', 'rw-sec-medium-015',
      'rw-sec-hard-004', 'rw-sec-hard-015',
    ],
  },
  {
    id: 'rw-fss-sva',
    skill: 'Form, Structure, and Sense',
    difficulty: 'easy',
    title: 'Subject–verb agreement',
    idea: 'A verb must match its subject: a singular subject takes a singular verb (the effect is), a plural subject a plural verb (the effects are). The test hides the subject behind phrases between it and the verb.',
    steps: [
      'Find the verb in the blank and ask "who or what does this?" to find its subject.',
      'Cross out phrases between subject and verb, such as "of the new lights" or "in the lab."',
      'Match the verb to the subject\'s number, and check its tense against the rest of the text.',
    ],
    examples: [
      { ok: true, text: 'The effect of the lights on the swallows is still unclear.' },
      { ok: false, text: 'The effect of the lights on the swallows are still unclear.', note: 'Agrees with "swallows," not the subject "effect."' },
    ],
    trap: 'Matching the verb to the nearest noun instead of the subject.',
    questions: [
      'rw-sec-easy-002', 'rw-sec-easy-017', 'rw-sec-easy-029', 'rw-sec-medium-006', 'rw-sec-medium-017',
      'rw-sec-medium-029', 'rw-sec-hard-006', 'rw-sec-hard-017', 'rw-sec-hard-029',
    ],
  },
  {
    id: 'rw-fss-apostrophe',
    skill: 'Form, Structure, and Sense',
    difficulty: 'easy',
    title: 'Possessives, plurals, and its or it\'s',
    idea: 'An apostrophe shows ownership or a contraction, never a plain plural. One owner: \'s (the bridge\'s paint). Several owners ending in s: s\' (the bridges\' paint). Possessive pronouns take no apostrophe: its, their, whose.',
    steps: [
      'Ask whether the word owns the noun after it. If not, it is a plain plural with no apostrophe.',
      'If it does, decide from the text whether there is one owner or several, then place the apostrophe.',
      'For its or it\'s, their or they\'re, whose or who\'s, expand the contraction ("it is"). If that makes no sense, use the possessive.',
    ],
    examples: [
      { ok: true, text: 'The bridge lost its original paint.' },
      { ok: false, text: 'The bridge lost it\'s original paint.', note: '"It is original paint" makes no sense.' },
      { ok: true, text: 'Both teams\' coaches agreed, but the teams did not.', note: 'Plural owners take s\'; the plain plural "teams" takes no apostrophe.' },
    ],
    trap: 'Writing it\'s for its, and adding an apostrophe to a plural that owns nothing.',
    questions: [
      'rw-sec-easy-004', 'rw-sec-easy-008', 'rw-sec-easy-020', 'rw-sec-easy-030', 'rw-sec-easy-032',
      'rw-sec-medium-009', 'rw-sec-medium-020', 'rw-sec-medium-032', 'rw-sec-hard-020',
    ],
  },
  {
    id: 'rw-fss-pronoun',
    skill: 'Form, Structure, and Sense',
    difficulty: 'medium',
    title: 'Pronouns that agree',
    idea: 'A pronoun must match the noun it stands for, its antecedent, in number: singular nouns take it and its, plural nouns take they and their. A company, committee, team, or institute is singular.',
    steps: [
      'Find the noun the pronoun replaces. It may be a sentence or more back.',
      'Decide whether that noun is singular or plural, ignoring nouns in between.',
      'Pick the matching pronoun. Check its case too: subject (they, who) or object (them, whom).',
    ],
    examples: [
      { ok: true, text: 'The Institute updates its index every year.' },
      { ok: false, text: 'The Institute updates their index every year.', note: 'One institute, so "its."' },
    ],
    trap: 'Using "their" for a singular group, and matching a nearby noun instead of the real antecedent.',
    questions: [
      'rw-sec-easy-018', 'rw-sec-medium-007', 'rw-sec-medium-018', 'rw-sec-medium-022', 'rw-sec-medium-030',
      'rw-sec-hard-007', 'rw-sec-hard-018', 'rw-sec-hard-030', 'rw-sec-hard-033',
    ],
  },
  {
    id: 'rw-fss-tense',
    skill: 'Form, Structure, and Sense',
    difficulty: 'medium',
    title: 'Verb tense and complete verbs',
    idea: 'A verb\'s tense follows the timeline the text sets. Keep the text\'s tense unless the time really changes, and use "had" plus a past participle for something finished before another past event. Every sentence also needs a complete (finite) verb: an "-ing" or "to" form alone cannot be the main verb.',
    steps: [
      'Look at the other verbs and at time words (in 1998, now, by then, since).',
      'Pick the tense that fits: past for finished events, present for what is still true, "has" or "have" for something that links the past to now, such as something that began earlier and continues.',
      'If the blank is the sentence\'s only verb, rule out "-ing" and "to" forms.',
    ],
    examples: [
      { ok: true, text: 'By the time the rescuers arrived, the storm had passed.' },
      { ok: false, text: 'The new trail, opening in May and running along the river.', note: 'No main verb, so it is a fragment.' },
    ],
    trap: 'A tense that is fine on its own but breaks the text\'s time frame, and "-ing" forms that leave the sentence without a main verb.',
    questions: [
      'rw-sec-easy-006', 'rw-sec-easy-019', 'rw-sec-easy-022', 'rw-sec-easy-031', 'rw-sec-medium-008',
      'rw-sec-medium-019', 'rw-sec-medium-031', 'rw-sec-hard-008', 'rw-sec-hard-019', 'rw-sec-hard-022',
      'rw-sec-hard-031',
    ],
  },
  {
    id: 'rw-fss-parallel',
    skill: 'Form, Structure, and Sense',
    difficulty: 'medium',
    title: 'Parallel structure',
    idea: 'Items in a list or a pair take the same form: "to plant, to water, and to harvest," or "planting, watering, and harvesting." Pairs such as "not only ... but also" and "both ... and" need matching parts after each half.',
    steps: [
      'Find the other items in the list or pair, outside the blank.',
      'Note their form: a tense, an "-ing" word, "to" plus a verb, or a noun.',
      'Choose the option in that same form. In a comparison, check that like is compared with like.',
    ],
    examples: [
      { ok: true, text: 'The crew planned to plant, to water, and to harvest.' },
      { ok: false, text: 'The crew planned to plant, to water, and harvesting.' },
    ],
    trap: 'A choice that is fine on its own but switches form partway through the list.',
    questions: [
      'rw-sec-easy-010', 'rw-sec-easy-034', 'rw-sec-medium-010', 'rw-sec-medium-033', 'rw-sec-hard-009',
      'rw-sec-hard-034',
    ],
  },

  {
    id: 'rw-fss-modifier',
    skill: 'Form, Structure, and Sense',
    difficulty: 'hard',
    title: 'Modifiers: who is doing it?',
    idea: 'An opening phrase describes whatever comes right after its comma. "Trained in Paris, the architect designed ..." works; "Trained in Paris, the building was designed ..." says the building was trained. The blank is usually the start of the main clause, and the right choice puts the right noun first.',
    steps: [
      'Read the opening phrase and ask who or what it describes.',
      'Pick a choice whose first words, right after the comma, name that person or thing.',
      'If several do, pick the one that keeps the rest of the sentence clear and grammatical.',
    ],
    examples: [
      { ok: true, text: 'Trained in Paris, the architect designed the library.' },
      { ok: false, text: 'Trained in Paris, the architect\'s design won.', note: 'Now the design was trained in Paris.' },
    ],
    trap: 'A choice that starts with a possessive ("the architect\'s design") or another noun. The possessive does not make the architect the subject.',
    questions: [
      'rw-sec-easy-021', 'rw-sec-easy-033', 'rw-sec-medium-021', 'rw-sec-medium-034', 'rw-sec-hard-010',
      'rw-sec-hard-021', 'rw-sec-hard-032',
    ],
  },
  /* ------------------------------------------------ Expression of Ideas */
  {
    id: 'rw-syn-goal',
    skill: 'Rhetorical Synthesis',
    difficulty: 'easy',
    title: 'Use the notes to meet the goal',
    idea: 'You get a student\'s notes and a stated goal ("The student wants to explain why ..."). Every choice uses facts from the notes, and usually all of them are accurate. The right one does exactly what the goal says.',
    steps: [
      'Read the question first. Find the goal\'s verb (explain, emphasize, present, specify) and what it applies to.',
      'Use the notes only to check facts, not to judge which choice is most interesting.',
      'Ask of each choice: does this sentence do that exact job? Drop choices that are true but do something else.',
    ],
    trap: 'Accurate choices that meet a different goal: describing when the goal is to explain why, or giving results when the goal is the study\'s aim and method.',
    questions: [
      'rw-eoi-easy-005', 'rw-eoi-easy-007', 'rw-eoi-easy-009', 'rw-eoi-easy-017', 'rw-eoi-easy-019',
      'rw-eoi-easy-021', 'rw-eoi-easy-027', 'rw-eoi-easy-031', 'rw-eoi-easy-033', 'rw-eoi-medium-003',
      'rw-eoi-medium-005', 'rw-eoi-medium-017', 'rw-eoi-medium-019', 'rw-eoi-medium-027',
      'rw-eoi-medium-029', 'rw-eoi-medium-031', 'rw-eoi-medium-033', 'rw-eoi-hard-001', 'rw-eoi-hard-007',
      'rw-eoi-hard-009', 'rw-eoi-hard-011', 'rw-eoi-hard-013', 'rw-eoi-hard-015', 'rw-eoi-hard-017',
      'rw-eoi-hard-019', 'rw-eoi-hard-023', 'rw-eoi-hard-025', 'rw-eoi-hard-027', 'rw-eoi-hard-031',
    ],
  },
  {
    id: 'rw-syn-compare',
    skill: 'Rhetorical Synthesis',
    difficulty: 'medium',
    title: 'Goals that compare',
    idea: 'Many goals ask you to emphasize a similarity, a difference, or an advantage. The right choice names both things and says how they are alike or differ, on the feature the goal names.',
    steps: [
      'Note the kind of goal (similarity, difference, advantage) and the feature it is about.',
      'Drop choices that describe only one of the two things.',
      'Of the rest, pick the one that states the comparison on that feature.',
    ],
    trap: 'Choices that give facts about both things without comparing them, or that compare them on a feature the goal did not ask about.',
    questions: [
      'rw-eoi-easy-001', 'rw-eoi-easy-011', 'rw-eoi-easy-015', 'rw-eoi-easy-025', 'rw-eoi-easy-029',
      'rw-eoi-medium-001', 'rw-eoi-medium-009', 'rw-eoi-medium-011', 'rw-eoi-medium-015',
      'rw-eoi-medium-021', 'rw-eoi-medium-025', 'rw-eoi-hard-003', 'rw-eoi-hard-033',
    ],
  },
  {
    id: 'rw-syn-audience',
    skill: 'Rhetorical Synthesis',
    difficulty: 'medium',
    title: 'Writing for an audience',
    idea: 'Some goals name an audience. Readers unfamiliar with a topic need the thing named and explained. Readers already familiar with it do not need the basics; they need what is new or specific.',
    steps: [
      'Note who the audience is and what they already know.',
      'For an unfamiliar audience, pick the choice that names the thing and says what it is, often with a short definition.',
      'For a familiar audience, pick the choice that skips the definition and gives the specific detail the goal asks for.',
    ],
    trap: 'For unfamiliar readers, a choice that uses a term without explaining it. For familiar readers, a choice that spends the sentence on basics.',
    questions: [
      'rw-eoi-easy-003', 'rw-eoi-easy-013', 'rw-eoi-easy-023', 'rw-eoi-medium-007', 'rw-eoi-medium-013',
      'rw-eoi-medium-023', 'rw-eoi-hard-005', 'rw-eoi-hard-021', 'rw-eoi-hard-029',
    ],
  },
  {
    id: 'rw-trn-contrast',
    skill: 'Transitions',
    difficulty: 'easy',
    title: 'Contrast transitions',
    idea: 'A transition names how two sentences relate. Contrast words (however, by contrast, still, even so, nevertheless, instead) say the second idea goes against the first or replaces it.',
    steps: [
      'Cover the choices. Read the sentence before the blank and the one that holds it.',
      'Name the relationship with a plain word: "but," "so," "and," or "for example."',
      'If it is "but," choose among the contrast words. "By contrast" sets two different things side by side; "however," "still," and "nevertheless" say something holds despite the first point; "instead" replaces something just ruled out.',
    ],
    trap: 'Picking a transition because it sounds formal. Say the plain version ("but," "so") between the two sentences to test it.',
    questions: [
      'rw-eoi-easy-004', 'rw-eoi-easy-012', 'rw-eoi-easy-022', 'rw-eoi-easy-024', 'rw-eoi-medium-002',
      'rw-eoi-medium-004', 'rw-eoi-medium-010', 'rw-eoi-medium-014', 'rw-eoi-medium-020',
      'rw-eoi-medium-026', 'rw-eoi-medium-034', 'rw-eoi-hard-004', 'rw-eoi-hard-010', 'rw-eoi-hard-012',
      'rw-eoi-hard-018', 'rw-eoi-hard-024', 'rw-eoi-hard-032',
    ],
  },
  {
    id: 'rw-trn-cause',
    skill: 'Transitions',
    difficulty: 'easy',
    title: 'Cause, result, and time',
    idea: 'Result words (as a result, consequently, therefore) say the second idea follows from the first. Time words place events in order: previously (earlier), afterward (later), meanwhile (at the same time). "Otherwise" means "if that were not done."',
    steps: [
      'Ask whether the second sentence happens because of the first. If so, use a result word.',
      'If they are events in time, decide which came first and pick the time word that says so.',
      'Use "otherwise" only when the second sentence says what would happen if the first were not done.',
    ],
    trap: 'A result word when the second sentence only adds information. Test it by saying "so" between the sentences.',
    questions: [
      'rw-eoi-easy-002', 'rw-eoi-easy-014', 'rw-eoi-easy-026', 'rw-eoi-easy-030', 'rw-eoi-medium-022',
      'rw-eoi-medium-030', 'rw-eoi-medium-032', 'rw-eoi-hard-008', 'rw-eoi-hard-014', 'rw-eoi-hard-030',
    ],
  },
  {
    id: 'rw-trn-example',
    skill: 'Transitions',
    difficulty: 'medium',
    title: 'Examples and restatements',
    idea: '"For example" and "for instance" bring in one specific case of a general claim. "In other words" says the same thing again, more plainly. "Specifically" narrows a general statement to its exact details.',
    steps: [
      'Compare the two sentences. Is the second one case of the first (example), the same idea in other words (restatement), or the precise version of it (specifically)?',
      'For an example, the first sentence must be general and the second a case of it.',
      'For a restatement, the second sentence adds no new information.',
    ],
    trap: '"For example" when the second sentence is a separate point, and "in other words" when it adds new facts.',
    questions: [
      'rw-eoi-easy-006', 'rw-eoi-easy-020', 'rw-eoi-easy-028', 'rw-eoi-medium-006', 'rw-eoi-medium-018',
      'rw-eoi-medium-024', 'rw-eoi-medium-028', 'rw-eoi-hard-006', 'rw-eoi-hard-016', 'rw-eoi-hard-020',
      'rw-eoi-hard-026', 'rw-eoi-hard-028',
    ],
  },
  {
    id: 'rw-trn-add',
    skill: 'Transitions',
    difficulty: 'medium',
    title: 'Adding, building, and comparing',
    idea: 'Addition words (in addition, moreover, furthermore) add another point in the same direction. "In fact" pushes the point further or states something stronger. "Similarly" and "likewise" say a second thing behaves like the first.',
    steps: [
      'Check the second sentence goes the same way as the first, not against it.',
      'If it is another separate point, choose an addition word. If a different person or thing does the same, choose "similarly" or "likewise."',
      'If it strengthens the first point or goes beyond it, choose "in fact."',
    ],
    trap: '"Similarly" for a second point about the same thing (that is addition), and "in fact" for a point that is merely added.',
    questions: [
      'rw-eoi-easy-008', 'rw-eoi-easy-010', 'rw-eoi-easy-016', 'rw-eoi-easy-018', 'rw-eoi-easy-032',
      'rw-eoi-easy-034', 'rw-eoi-medium-008', 'rw-eoi-medium-012', 'rw-eoi-medium-016', 'rw-eoi-hard-002',
      'rw-eoi-hard-022', 'rw-eoi-hard-034',
    ],
  },
];

/* ---------------------------------------------------------------- lookup */

const DOMAIN_OF = {
  'Words in Context': 'Craft and Structure',
  'Text Structure and Purpose': 'Craft and Structure',
  'Cross-Text Connections': 'Craft and Structure',
  'Central Ideas and Details': 'Information and Ideas',
  'Command of Evidence (Textual)': 'Information and Ideas',
  'Command of Evidence (Quantitative)': 'Information and Ideas',
  Inferences: 'Information and Ideas',
  Boundaries: 'Standard English Conventions',
  'Form, Structure, and Sense': 'Standard English Conventions',
  'Rhetorical Synthesis': 'Expression of Ideas',
  Transitions: 'Expression of Ideas',
};

for (const lesson of RW_LESSONS) {
  lesson.section = 'rw';
  lesson.domain = DOMAIN_OF[lesson.skill];
}

/** The lesson a Reading and Writing question belongs to, or null. */
export function rwLessonFor(questionId) {
  return RW_LESSONS.find((l) => l.questions.includes(questionId)) || null;
}
