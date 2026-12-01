/**
 * Basics for the seven Reading and Writing reading skills, in the order a
 * beginner meets them (UNIT_ORDER in js/basics/index.js): Central Ideas and
 * Details, Words in Context, Text Structure and Purpose, Command of Evidence
 * (Textual), Inferences, Command of Evidence (Quantitative), Cross-Text
 * Connections. See js/basics/index.js and docs/BASICS.md for the format.
 */

export default [
  /* ------------------------------------------- Central Ideas and Details */
  {
    id: 'b-cid-reading',
    kind: 'basics',
    section: 'rw',
    domain: 'Information and Ideas',
    skill: 'Central Ideas and Details',
    title: 'Reading a short SAT text',
    idea: 'Every Reading and Writing question comes with its own short text. After this lesson you can tell what a text is about from the point it makes, separate that point from the details that back it up, and say the whole point in one sentence of your own.',
    sections: [
      {
        heading: 'One short text, one question',
        body: [
          'In the Reading and Writing section, every question comes with its own short text, also called a passage. It runs 25 to 150 words, about one paragraph. You answer one question about it, then move on to a new text.',
          'The texts come from science, history, social studies, the humanities (art, music, philosophy, language) and literature (stories, poems and plays). Some are taken from real novels, poems or speeches, often shortened; a line above the text then says where it came from.',
          'You never need outside knowledge. Everything the answer needs is in the text, and you should be able to point to the words that back it up. A choice that is true in real life but not supported by the text is wrong. Each question has four choices and exactly one right answer.',
        ],
      },
      {
        heading: 'Topic versus main idea',
        body: [
          'The topic is what a text is about, in a word or a short phrase: "honeybees" or "an old map of Lisbon." A topic is only a label. It does not say anything.',
          'The main idea is what the text says about its topic, and it takes a full sentence: "Honeybees tell each other where to find flowers by dancing." It is the text\'s central claim. A claim is a statement that could be true or false and that someone could argue with. The author wants you to accept it.',
          'A quick test: a main idea can be true or false; a topic cannot. "Honeybees" is neither true nor false, so it is only a topic.',
        ],
      },
      {
        heading: 'Main idea versus supporting details',
        body: [
          'Most sentences in a text are not the main idea. They are supporting details: facts, numbers, examples, quotations or study results that give you reasons to believe the main idea. Some sentences are background instead. Background sets the scene, such as who is studying what or what people used to think.',
          'To sort them, ask of each sentence: "What does this help to show?" If the answer is another sentence in the text, it is a detail. The sentence that the others help to show is the main idea.',
          'This is where the classic wrong answers come from. A choice can be true, even copied from the text, and still be wrong because it states only one detail. That choice is too narrow. Another choice can be about the topic but claim more than the text does, such as "all deserts" when the text is about one desert. That choice is too broad.',
        ],
      },
      {
        heading: 'Turn words point to the claim',
        body: [
          'Many SAT texts set up one idea and then turn against it: "For decades, scientists believed X. However, new evidence shows Y." The author\'s own point usually comes after the turn. Watch for however, but, yet, in fact, actually and instead.',
          'The view before the turn is often one the text mentions only to reject. Picking it is one of the most common mistakes on main idea questions.',
          'Not every text turns. When there is no turn, look hard at the last sentence. A closing sentence that sums up, such as one starting "This suggests" or "In short," often states the main idea.',
        ],
      },
      {
        heading: 'Say it in your own words',
        body: [
          'To paraphrase is to say the same meaning in different words. Before you look at the choices, say the main idea in one sentence of your own: who or what the text is about, plus what it says about them. Then pick the choice that matches your sentence and covers the whole text.',
          'The right choice usually paraphrases the text rather than copying it. Be wary of a choice that reuses the text\'s exact words but links them differently, for example by swapping which thing caused which.',
          'Some questions ask about a detail instead. A question that begins "According to the text" wants something the text states directly. Find the line, read it and the sentence after it, and pick the choice that says the same thing. You do not need an inference (a conclusion you work out yourself) here; the answer is on the page.',
        ],
      },
    ],
    terms: [
      { term: 'text', meaning: 'The short passage, 25 to 150 words, that a question is about.' },
      { term: 'topic', meaning: 'What a text is about, in a word or short phrase. A label, not a statement.' },
      { term: 'claim', meaning: 'A statement that could be true or false and that someone could argue with.' },
      { term: 'main idea', meaning: 'The central claim of a whole text: what it says about its topic, in one sentence.' },
      { term: 'supporting detail', meaning: 'A fact, number, example or quotation that gives a reason to believe the main idea.' },
      { term: 'background', meaning: 'Information that sets the scene, such as what people used to think, before the main point.' },
      { term: 'turn word', meaning: 'A word such as however, but or yet that signals the text is about to go against what came before.' },
      { term: 'paraphrase', meaning: 'To say the same meaning in different words.' },
      { term: 'too narrow, too broad', meaning: 'A choice that states only one detail is too narrow. A choice that claims more than the text does is too broad.' },
    ],
    examples: [
      {
        passage: 'Most people picture a desert as nearly lifeless, and from a car window the dunes of the Marrow Flats do look empty. However, a survey team that walked the dunes at night counted more than forty species of insects, lizards and small mammals. Many of these animals spend the hot day buried in the sand and come out only after dark, when the surface cools. The dunes, the team concluded, are crowded with life that daytime visitors simply never see.',
        problem: 'What is the main idea of the text?',
        steps: [
          'Find the topic: the Marrow Flats dunes and the animals that live there.',
          'Look for a turn. The first sentence gives a common view: deserts look lifeless. "However" turns against it.',
          'Sort the rest. The count of forty species is a supporting detail. The sentence about animals buried by day explains why visitors miss them. The last sentence sums up.',
          'Say it in one sentence of your own: the dunes hold far more animal life than they seem to, because most of it is active at night.',
          'Traps to avoid: "deserts are lifeless" is the view the text rejects; "some animals bury themselves in sand" is a true detail but too narrow; "all deserts are full of life" is too broad, since the text is about one set of dunes.',
        ],
        answer: 'The Marrow Flats dunes are full of animal life that daytime visitors miss, because most of it comes out only at night.',
      },
      {
        passage: 'In 1904 the town of Ferris Bend opened a public library paid for by its mill workers, not by a wealthy donor, as was common at the time. Each worker gave a few cents from every week\'s pay for three years. Because the workers had paid for the building, they insisted that it stay open in the evening, after their shifts at the mill had ended.',
        problem: 'According to the text, why did the Ferris Bend library stay open in the evening?',
        steps: [
          'The question begins "According to the text," so the answer is stated. Find the sentence about the evening: the last one.',
          'Read it closely. The workers insisted on evening hours, and they could because they had paid for the building. Evening was when their shifts had ended.',
          'Watch for a choice that reuses the text\'s words but links them wrongly, such as one saying a wealthy donor asked for evening hours. The text mentions a donor only to say there was none.',
        ],
        answer: 'The mill workers who had paid for it wanted it open after their shifts ended.',
      },
    ],
    check: [
      {
        passage: 'An octopus can change the color of its skin in a fraction of a second to match the rocks or coral around it. Yet most octopuses have only one kind of light-sensing cell in their eyes, which means they probably cannot tell colors apart. Some biologists suggest that the animals also sense light through their skin, which could help explain how a color-blind animal blends in so well.',
        prompt: 'Which choice best states the main idea of the text?',
        choices: [
          'Octopus skin and the colors it can show',
          'An octopus can change the color of its skin in a fraction of a second.',
          'Octopuses may blend in by sensing light through their skin, even though their eyes probably cannot see color.',
          'Every animal that changes color is unable to see color.',
        ],
        answer: 2,
        why: 'The text sets up a puzzle (fast color matching, but eyes that probably cannot see color) and offers a possible answer (light-sensing skin); this choice covers both. "Octopus skin and the colors it can show" only names the topic, and the fast color change is a true detail that is too narrow.',
      },
      {
        passage: 'Many listeners assume that the long pauses in pianist Lena Hartwell\'s recordings are mistakes, moments when she lost her place. But her practice notebooks show the pauses written into the music and timed to the beat, in pieces she rehearsed for months. Fellow musicians recall that she called silence "the note nobody else will play." The gaps that sound accidental were, it seems, among the most carefully planned parts of her work.',
        prompt: 'Which choice best states the main idea of the text about the pianist\'s pauses?',
        choices: [
          'Hartwell planned her long pauses on purpose; they were not mistakes.',
          'Hartwell often lost her place while recording, which left long pauses in her music.',
          'Hartwell kept notebooks for the pieces that she rehearsed for months.',
          'Musicians value silence in music more than listeners do.',
        ],
        answer: 0,
        why: 'The text turns at "But": the notebooks and her own words show the pauses were planned, and the last sentence sums that up. The choice about losing her place is the view the text mentions only to reject it.',
      },
      {
        passage: 'In the 1850s, the town of Pell Harbor moved its fish market from the waterfront to a hill above the bay. The move had nothing to do with flooding; the market had never flooded. Instead, the town council wanted the waterfront cleared for a new steamship pier, which it expected to bring in more trade than the market did. The pier opened two years after the market moved.',
        prompt: 'According to the text, why did Pell Harbor move its fish market?',
        choices: [
          'The market flooded too often on the waterfront.',
          'The council moved the steamship pier to make room for the market.',
          'Fish sold for higher prices on the hill above the bay.',
          'The council wanted the waterfront space for a steamship pier.',
        ],
        answer: 3,
        why: 'The third sentence states the reason: the council wanted the waterfront cleared for a pier. The choice about moving the pier reuses the text\'s words but swaps the roles; it was the market that moved, to make room for the pier.',
      },
      {
        passage: 'City gardens do more than grow vegetables. In one survey, neighbors who shared a garden plot said they knew three times as many people on their block as neighbors who did not garden. The gardeners were also more likely to say they would ask a neighbor for help in an emergency. By giving people a reason to meet, a shared garden can turn a street of strangers into a community.',
        prompt: 'Which choice best paraphrases the last sentence of the text?',
        choices: [
          'Neighbors who already know one another are the most likely to start a shared garden.',
          'A shared garden helps neighbors become a real community because it gives them a reason to meet.',
          'Any project that brings neighbors together will end every problem on a street.',
          'Shared gardens grow more vegetables than gardens kept by a single person.',
        ],
        answer: 1,
        why: 'The last sentence says a garden gives people a reason to meet and so turns strangers into a community; this choice says the same in other words. The choice about neighbors who already know one another reverses it: in the text, the garden comes first and the friendships follow.',
      },
    ],
  },

  /* --------------------------------------------------- Words in Context */
  {
    id: 'b-wic-context',
    kind: 'basics',
    section: 'rw',
    domain: 'Craft and Structure',
    skill: 'Words in Context',
    title: 'Using context clues to find a word\'s meaning',
    idea: 'Words in Context questions ask which word fits a text, or what a word means in it. After this lesson you can find the clue the text gives, judge whether a blank should be positive or negative and how strong, and predict your own word before you read the choices.',
    sections: [
      {
        heading: 'Two ways the test asks',
        body: [
          'Like every Reading and Writing question, a Words in Context question comes with one short text. It takes one of the two forms below.',
          'In both, the right answer must be logical, meaning it fits what the text is saying, and precise, meaning it says exactly that and not just something close. Several choices may sound fine on their own; only one fits this text exactly.',
        ],
        list: [
          'A blank. The text has a gap, and the question asks, "Which choice completes the text with the most logical and precise word or phrase?" This is the more common form.',
          'A quoted word. The question asks, for example, "As used in the text, what does the word \'sharp\' most nearly mean?" You pick the choice closest to the meaning the word has in this text.',
        ],
      },
      {
        heading: 'One word, several meanings',
        body: [
          'Many everyday words have more than one meaning. Sharp can mean able to cut (a sharp knife), sudden (a sharp drop in prices) or quick to understand (a sharp student). Which meaning a writer intends depends on the context: the words and sentences around the word.',
          '"Most nearly mean" questions choose words like these on purpose. Often the meaning the text uses is not the first one that comes to mind, and the wrong choices are other real meanings of the same word. The test is whether you read the sentence, not whether you know the dictionary.',
        ],
      },
      {
        heading: 'Four kinds of clue',
        body: [
          'A context clue is a part of the text that tells you what a word, or a blank, must mean. The clue may come before the blank or after it, so read the whole text. Most clues are one of these four kinds.',
        ],
        list: [
          'Restatement or definition. The text says the idea again in other words, often after a colon, a dash, "that is" or "in other words." "The old map was fragile: it tore at the lightest touch." Fragile means easily damaged.',
          'Contrast. Words such as although, but, yet, however, unlike and rather than mean the blank goes the opposite way from the clue. "Unlike her talkative brother, Mina was ______." The blank means quiet.',
          'Example. Such as, for example and including bring in cases that show what the word covers. "The shop\'s stock was eclectic, including old maps, jazz records and garden tools." Eclectic means drawn from many different kinds of things.',
          'Cause. Because, since, so and as a result link the word to a reason or a result. "Because the bridge was ______, the city closed it to trucks." The blank must mean something like unsafe.',
        ],
      },
      {
        heading: 'Tone: which way, and how strong',
        body: [
          'Tone is the attitude a word carries. First ask whether the blank should be positive, negative or neutral. Then ask how strong it should be.',
          'Dislike and despise are both negative, but despise is much stronger. Good and superb are both positive, but superb is stronger. A precise answer matches the text in direction and in strength.',
          'Small words set the strength. In "The critic, who praises almost everything, called the play merely ______," the word merely calls for something mild, such as adequate. Terrible is too strong, and brilliant goes the wrong way.',
        ],
      },
      {
        heading: 'Predict before you look',
        body: [
          'Cover the choices. Read the whole text, find the clue, and say your own word for the blank, even a plain one such as "rare," "careful" or "quiet." Only then read the choices and pick the one closest to your word.',
          'Last, reread the sentence with your choice in place. It has to fit both the logic and the tone.',
          'The usual trap is a word that suits the topic but not the clue. In a text about science, all four choices may sound scientific; only one goes in the direction the clue points.',
        ],
      },
    ],
    terms: [
      { term: 'context', meaning: 'The words and sentences around a word, which show which meaning it has.' },
      { term: 'context clue', meaning: 'A part of the text that tells you what a word or a blank must mean.' },
      { term: 'restatement', meaning: 'The same idea said again in other words, often after a colon or "that is."' },
      { term: 'contrast', meaning: 'A difference or an opposite, signaled by words such as although, but and unlike.' },
      { term: 'tone', meaning: 'The attitude a word carries: positive, negative or neutral, and how strong.' },
      { term: 'logical', meaning: 'Fitting what the text is saying.' },
      { term: 'precise', meaning: 'Saying exactly the intended meaning, not just something close to it.' },
      { term: 'most nearly mean', meaning: 'The question form that asks for the meaning closest to the word as this text uses it.' },
      { term: 'predict', meaning: 'Decide on your own word for the blank before you read the choices.' },
    ],
    examples: [
      {
        passage: 'Early mapmakers often filled the empty parts of their maps with guesses: rivers that did not exist, mountains placed by rumor. The surveyor Ada Quill was far more ______: she refused to draw any feature she had not measured herself.',
        problem: 'Which choice completes the text with the most logical and precise word or phrase? Suppose the choices are imaginative, careless, meticulous and famous.',
        steps: [
          'Cover the choices and read the whole text.',
          'Find the clue. After the colon, the text restates the blank: Quill drew only what she had measured herself.',
          'Note the contrast too. "Far more" sets Quill against the mapmakers who guessed.',
          'Predict your own word: "careful" or "exact."',
          'Now look at the choices. Meticulous, which means extremely careful about details, matches. Imaginative describes the guessing mapmakers, the opposite of Quill; careless goes the wrong way; famous is off the point.',
        ],
        answer: 'meticulous',
      },
      {
        passage: 'The new theater seats only ninety people, but its director makes no apology for its size. A small room, she argues, lets every audience member hear the faintest whisper on stage, and it allows the actors to command the attention of the whole house without shouting.',
        problem: 'As used in the text, what does the word "command" most nearly mean?',
        steps: [
          'Find the word and reread its sentence: a small room lets the actors "command the attention of the whole house without shouting."',
          'Replace the word with your own: the actors "hold" or "win" the audience\'s attention.',
          'The most familiar meaning of command, "give an order," does not fit. The actors are not ordering anyone to do anything.',
          'Put your word back in: "hold the attention of the whole house." It reads naturally and keeps the meaning.',
        ],
        answer: 'hold',
      },
      {
        ok: true,
        text: 'The coach was mildly disappointed by the tie, since the team had played well.',
        note: '"Played well" softens the reaction, so a mild negative word fits.',
      },
      {
        ok: false,
        text: 'The coach was devastated by the tie, since the team had played well.',
        note: 'Negative, as the sentence needs, but far too strong for a tie in which the team played well.',
      },
    ],
    check: [
      {
        passage: 'The chemist\'s notes from the experiment are remarkably ______: every measurement is recorded along with the time, the room temperature and the name of the person who took it. Decades later, other scientists can still repeat her work step by step.',
        prompt: 'Which choice completes the text with the most logical and precise word or phrase?',
        choices: ['brief', 'thorough', 'hasty', 'recent'],
        answer: 1,
        why: 'After the colon the text restates the blank: every measurement comes with its time, temperature and taker, and others can still repeat the work. That describes thorough notes. Brief goes the opposite way from all that detail.',
      },
      {
        passage: 'Most of the composer\'s early songs were long and full of ornament, with extra notes curling around every melody. Her late songs, by contrast, are strikingly ______, often just a simple tune over two or three chords. Some listeners missed the old flourishes, but many found the new songs easier to sing.',
        prompt: 'Which choice completes the text about the composer with the most logical and precise word or phrase?',
        choices: ['elaborate', 'cheerful', 'famous', 'plain'],
        answer: 3,
        why: '"By contrast" means the late songs differ from the long, ornamented early ones, and "just a simple tune" restates the blank, so plain fits. Elaborate describes the early songs, which is the opposite of what the contrast needs.',
      },
      {
        passage: 'Before the town voted on the new park, the council held three public meetings to entertain suggestions from residents. Many of the ideas raised at those meetings, including a shaded play area, appear in the final design. Council members said they read every written comment, even the ones they could not use.',
        prompt: 'As used in the text, what does the word "entertain" most nearly mean?',
        choices: ['consider', 'amuse', 'host', 'ignore'],
        answer: 0,
        why: 'The council met to hear and think about residents\' ideas, and many of them made it into the design, so entertain means consider. Amuse is the word\'s most familiar meaning, but the meetings were not held to make anyone laugh.',
      },
      {
        passage: 'The new bridge passed every safety test, and engineers praised its low cost. Still, a few critics found its plain gray towers ______, though even they admitted that the bridge does its job well. One wrote only that she wished the designers had tried something a little bolder.',
        prompt: 'Which choice completes the text about the bridge with the most logical and precise word or phrase?',
        choices: ['horrifying', 'magnificent', 'a little dull', 'too expensive'],
        answer: 2,
        why: '"Still" turns against the praise, so the blank is negative, and "even they admitted that the bridge does its job well" keeps it mild. Horrifying is negative but far too strong for critics who only found the towers plain.',
      },
    ],
  },

  /* ------------------------------------------ Text Structure and Purpose */
  {
    id: 'b-tsp-purpose',
    kind: 'basics',
    section: 'rw',
    domain: 'Craft and Structure',
    skill: 'Text Structure and Purpose',
    title: 'Why authors write and what each sentence does',
    idea: 'Text Structure and Purpose questions ask what a text or a sentence is doing, not what it says. After this lesson you can tell the purpose verbs apart, name the role a sentence plays, and describe a text as a series of moves.',
    sections: [
      {
        heading: 'What a text says versus what it does',
        body: [
          'In Central Ideas and Details you found the main idea: what a text says. This skill asks a different question: what is the author doing? The author\'s purpose is the reason the text was written, such as to explain something or to argue for something.',
          'Take a text whose main idea is "Honeybees tell each other where to find flowers by dancing." Its purpose might be to explain how bees share that information. A main idea is a statement; a purpose starts with a verb.',
          'The test asks about this in three ways: the main purpose of the whole text; the overall structure of the text, meaning the order of its parts; and the function of one sentence, meaning the job it does in the text, which the question points to by quoting it or, on the test, by underlining it.',
        ],
      },
      {
        heading: 'The purpose verbs',
        body: [
          'Purpose answers begin with a verb, and the verb has to be right before anything else matters. The common ones are listed below.',
          'The key split is between verbs that take a side (argue, challenge) and verbs that do not (describe, explain). A text that only reports a discovery does not argue anything. Watch for verbs that are too strong: refute means to prove a view wrong, and criticize means to point out its faults. A text that only raises a doubt does neither.',
        ],
        list: [
          'Describe: tell what something is like, without arguing.',
          'Explain: tell how or why something happens.',
          'Argue: try to convince the reader that a claim is right, taking a side.',
          'Compare: show how two things are alike or different.',
          'Challenge: question a view that others hold, giving reasons to doubt it.',
          'Illustrate: show an idea through a specific example.',
        ],
      },
      {
        heading: 'The jobs a sentence can do',
        body: [
          'Every sentence in a text has a role: its job in the text as a whole. These are the roles the test names most often. The transition words from the Transitions unit are clues: "for example" signals an example, "however" a turn, and "as a result" a result.',
        ],
        list: [
          'Claim: the point the author wants you to accept.',
          'Background: facts that set the scene before the point, such as what was known before.',
          'Evidence: facts, numbers or study results that show a claim is true.',
          'Example: one specific case of a general idea.',
          'Counterpoint: a view that goes against the claim, often someone else\'s, which the author may then answer. The test may call it an opposing view or an objection.',
          'Cause: an explanation of why something in the text happened.',
          'Conclusion: a point that follows from what came before, often after thus, so or therefore.',
        ],
      },
      {
        heading: 'Role, not content',
        body: [
          'A function question asks what a sentence does, not what it says. To find its role, read the sentences just before and after it and ask how it connects. Does it support the point before it, turn against it, give an example of it, or explain why it happened?',
          'The classic wrong answer describes the sentence\'s content correctly but gives it the wrong job, such as calling an example the main claim. Another names the right job but ties it to the wrong part of the text.',
        ],
      },
      {
        heading: 'Structure: the moves in order',
        body: [
          'A structure question asks for the text\'s moves in order, such as "It presents a common belief, then gives evidence against it." To answer, label each sentence or two with a role, then join the labels in order.',
          'Check each choice part by part. Every move in it has to happen, in that order. A choice whose first half is perfect is often wrong in its second half, where it adds a move the text never makes, such as "proposes a solution."',
        ],
      },
    ],
    terms: [
      { term: 'purpose', meaning: 'The reason an author wrote a text, stated with a verb such as explain or argue.' },
      { term: 'function', meaning: 'The job one sentence does in the text as a whole.' },
      { term: 'structure', meaning: 'The order of a text\'s moves, such as "states a belief, then challenges it."' },
      { term: 'claim', meaning: 'A statement someone could argue with; the point an author wants you to accept.' },
      { term: 'background', meaning: 'Facts that set the scene before the main point.' },
      { term: 'evidence', meaning: 'Facts, numbers or results that show a claim is true.' },
      { term: 'example', meaning: 'One specific case of a general idea.' },
      { term: 'counterpoint', meaning: 'A view that goes against the claim; also called an opposing view or an objection.' },
      { term: 'conclusion', meaning: 'A point that follows from what came before.' },
      { term: 'refute', meaning: 'To prove a view wrong. Much stronger than to question or doubt it.' },
    ],
    examples: [
      {
        passage: 'Glass looks solid, but a story often repeated by tour guides says it is really a very slow liquid. As proof, guides point to old church windows that are thicker at the bottom, as if the glass had slowly sagged. However, glassmakers centuries ago could not make panes of even thickness, and builders sometimes set the thick edge at the top. Calculations also show that glass at room temperature would take far longer than the age of the universe to sag visibly. The windows are uneven because of how they were made, not because they flowed.',
        problem: 'What is the main purpose of the text?',
        steps: [
          'Label each sentence: a popular belief (glass is a slow liquid); the evidence its fans give (thick-bottomed windows); at "However," evidence against the belief (old panes were uneven and sometimes set thick edge up); more evidence (glass would take longer than the age of the universe to sag); a conclusion.',
          'Say what the whole text does: it presents a popular belief and gives reasons to reject it.',
          'Check the verbs. Describe is too weak, because the text takes a side. Challenge fits: the text questions a view others hold and gives reasons to doubt it.',
          'Check that the answer covers the whole text. "To describe how old windows were made" names a real detail, but it covers only one sentence.',
        ],
        answer: 'To challenge a popular belief about glass by showing that the evidence for it has another explanation.',
      },
      {
        passage: 'Many people think of mold only as something that spoils food. Yet molds have also given medicine some of its most useful tools. Penicillin, one of the first antibiotics, came from a mold that grew by accident on a laboratory dish in 1928. Since then, researchers have found other medicines in molds and other fungi.',
        problem: 'What is the function of the third sentence ("Penicillin, one of the first antibiotics, ...") in the text as a whole?',
        steps: [
          'Find the main point: molds have given medicine useful tools. It comes right after the turn word "Yet."',
          'Look at the sentence before the third: it makes a general claim about molds and medicine.',
          'Look at the third sentence itself: it names one specific case, penicillin.',
          'So its job is to give an example of the claim before it. A choice saying it "states the main claim" would have the content right but the job wrong.',
        ],
        answer: 'It gives a specific example that supports the claim that molds have given medicine useful tools.',
      },
    ],
    check: [
      {
        passage: 'In the mountains of southern Peru, farmers have grown potatoes for thousands of years on steep slopes. To keep soil from washing away, they cut the slopes into flat steps called terraces, each held up by a stone wall. The walls also soak up the sun\'s heat during the day and release it at night, which protects young plants from frost. Many terraces built centuries ago are still farmed today.',
        prompt: 'Which choice best states the main purpose of the text?',
        choices: [
          'To describe the stones used to build terrace walls',
          'To argue that all farmers should replace flat fields with terraces',
          'To compare potato farming in Peru with potato farming elsewhere',
          'To explain how terraces help farmers grow crops on steep slopes',
        ],
        answer: 3,
        why: 'The text tells how terraces work: they stop soil washing away and protect plants from frost. So its purpose is to explain. It never takes a side, so the choice that argues all farmers should use terraces has a verb the text does not support.',
      },
      {
        passage: 'The painter Rosa Vela is often called a self-taught artist who worked far from any art school. Some critics take this to mean that her bold, flat colors came from a lack of training. But Vela\'s letters show that she studied books of Japanese prints for years and copied their flat colors on purpose. Her style, in other words, was a choice, not an accident.',
        prompt: 'Which choice best describes the function of the second sentence ("Some critics take this to mean ...") in the text as a whole?',
        choices: [
          'It states the main claim of the text.',
          'It presents a view that the text goes on to argue against.',
          'It gives evidence that Vela studied Japanese prints.',
          'It draws a conclusion from Vela\'s letters.',
        ],
        answer: 1,
        why: 'The critics\' view (her style came from a lack of training) is followed by "But" and evidence against it, so the sentence is a counterpoint the text then answers. It is not the main claim; that is the last sentence, which says her style was a choice.',
      },
      {
        passage: 'For years, astronomers explained the unusual orbit of a distant moon by proposing that a large comet had struck it long ago. The idea seemed reasonable, but no crater big enough has ever been found on the moon\'s surface. A team studying the moon now suggests a different cause: the pull of a nearby planet, slowly tugging the orbit out of shape over millions of years.',
        prompt: 'Which choice best describes the overall structure of the text?',
        choices: [
          'It presents an explanation, gives evidence that supports it, and then describes how it was confirmed.',
          'It describes a moon\'s surface and then compares it with the surface of a nearby planet.',
          'It presents an explanation, notes a problem with it, and then describes a different explanation.',
          'It presents an explanation, notes a problem with it, and then proves that a new explanation is correct.',
        ],
        answer: 2,
        why: 'The moves are the comet explanation, a problem with it (no big enough crater), and a new suggested cause. The choice ending "proves that a new explanation is correct" starts perfectly but adds a move the text never makes: the team only suggests the new cause.',
      },
      {
        passage: 'Some languages have single words for ideas that English needs a whole phrase to express. Japanese, for example, uses the word "komorebi" for sunlight filtering through the leaves of trees. Such words do not mean that English speakers cannot notice these things. Instead, they show which experiences a language has found worth naming.',
        prompt: 'Which choice best describes the function of the second sentence in the text as a whole?',
        choices: [
          'It gives an example of the kind of word described in the first sentence.',
          'It states the main claim that the rest of the text supports.',
          'It presents a view that the text then argues against.',
          'It explains why English speakers cannot notice sunlight in trees.',
        ],
        answer: 0,
        why: '"For example" signals the job: komorebi is one case of a single word for an idea English needs a phrase for. It is not a view the text argues against; the text accepts it and builds on it.',
      },
    ],
  },

  /* --------------------------------------- Command of Evidence (Textual) */
  {
    id: 'b-coe-claims',
    kind: 'basics',
    section: 'rw',
    domain: 'Information and Ideas',
    skill: 'Command of Evidence (Textual)',
    title: 'Claims, evidence, and what counts as support',
    idea: 'Command of Evidence questions ask what would back up or undercut an idea. After this lesson you can find a text\'s claim or hypothesis, decide whether a finding supports it, weakens it or does neither, and choose a quotation that shows a claim.',
    sections: [
      {
        heading: 'Claims and hypotheses',
        body: [
          'You have met claims already: a claim is a statement someone could argue with. In these texts, a researcher or writer usually states one, as in "A historian argues that ..." or "The biologist claims that ...".',
          'A hypothesis is a claim offered to explain something. It has not been proven yet, and a study can test it. Texts say that a researcher "hypothesizes" or "proposes" it. Sometimes they set it beside a competing hypothesis: a second explanation for the same thing.',
        ],
      },
      {
        heading: 'Evidence and findings',
        body: [
          'Evidence is information that gives a reason to believe or to doubt a claim. A finding is one piece of evidence from a study or an observation: a result, such as "plants given extra light grew taller."',
          'To judge a finding, first turn the claim into a prediction: "If this claim is right, we should see ..." Then compare the finding with the prediction.',
        ],
      },
      {
        heading: 'Supports, weakens, or neither',
        body: [
          'A finding supports a claim when it matches the prediction, making the claim more likely to be true. It weakens a claim when it goes against the prediction, making the claim less likely. The test may also say undermines or challenges. A finding is irrelevant when it does neither: it may be on the same topic, but it does not test what the claim says.',
          'Take the claim "Tomato plants grow taller when music is played to them." Prediction: plants given music should outgrow the same plants kept in silence. Three findings:',
        ],
        list: [
          'Supports: in a greenhouse test, plants played music grew taller than identical plants kept in silence.',
          'Weakens: plants played music grew no taller than identical plants kept in silence.',
          'Irrelevant: tomato plants given more water grew taller. This is about growth, but not about music.',
        ],
      },
      {
        heading: '"If true" means accept it',
        body: [
          'The usual question reads: "Which finding, if true, would most strongly support the researcher\'s hypothesis?" The words "if true" tell you to accept each finding as fact. Do not ask whether it sounds likely or whether you have heard of it. Ask only: if this were true, what would it mean for the claim?',
          '"Most strongly" or "most directly" means pick the finding that ties most closely to what the claim says: the same group, the same cause and the same result. A finding about peppers does not test a claim about tomatoes. When there is a competing hypothesis, the best finding fits one explanation and not the other.',
        ],
      },
      {
        heading: 'Quotations that illustrate a claim',
        body: [
          'Another form gives a claim about a poem, novel, play or speech, then asks, "Which quotation from the poem most effectively illustrates the claim?" To illustrate a claim is to show it in action. The choices are all lines from the work.',
          'Split the claim into its parts. "The speaker finds the city exciting but lonely" has two parts: exciting and lonely. The right quotation shows every part. Reject quotations that show only one part, that show the opposite, or that are vivid and on the right subject but miss the claim\'s point.',
        ],
      },
    ],
    terms: [
      { term: 'claim', meaning: 'A statement someone could argue with.' },
      { term: 'hypothesis', meaning: 'A proposed explanation that has not been proven yet and that a study can test.' },
      { term: 'competing hypothesis', meaning: 'A second explanation offered for the same thing.' },
      { term: 'evidence', meaning: 'Information that gives a reason to believe or doubt a claim.' },
      { term: 'finding', meaning: 'A result from a study or an observation.' },
      { term: 'support', meaning: 'To make a claim more likely to be true.' },
      { term: 'weaken', meaning: 'To make a claim less likely to be true. The test may also say undermine or challenge.' },
      { term: 'irrelevant', meaning: 'Having no bearing on whether a claim is true, even if it is on the same topic.' },
      { term: 'if true', meaning: 'Words in a question that tell you to accept a finding as fact and judge only what it would mean.' },
      { term: 'illustrate', meaning: 'To show a claim in action, as a well-chosen quotation does.' },
    ],
    examples: [
      {
        passage: 'In a dry valley, a small lizard often rests under one kind of thorny shrub and rarely under the other shrubs nearby. An ecologist hypothesizes that the lizards choose this shrub because its thorns keep away the birds that hunt them, not because its shade is cooler than the shade of other shrubs.',
        problem: 'Which finding, if true, would most strongly support the ecologist\'s hypothesis?',
        steps: [
          'Find the exact claim: the lizards choose the shrub for protection from birds (its thorns), not for cooler shade. A competing explanation is built in: shade.',
          'Turn it into a prediction: if thorns are the reason, lizards should prefer thorny cover even when the shade is no cooler.',
          'Test a finding: "Given two kinds of artificial shrubs that cast identical shade, the lizards chose the thorny ones." It matches the prediction and rules out shade. It supports the hypothesis.',
          'Test another: "The shrub grows mainly in sandy soil." It is about the shrub, but it tests neither thorns nor shade, so it is irrelevant.',
          'And "Shade under this shrub is much cooler than under the others" fits the competing shade explanation, so it does not support the ecologist.',
        ],
        answer: 'Given artificial shrubs that cast identical shade, the lizards chose the thorny ones.',
      },
      {
        passage: 'In the poem "Harbor Morning," the speaker stands on the dock and watches the town\'s fishing boats head out at dawn. One critic argues that the speaker feels both pride in her town\'s hard work and sadness that she will soon leave it.',
        problem: 'Which quotation from the poem most effectively illustrates the critic\'s claim? Suppose the choices are these four lines: "The gulls wheel white above the gray." "How proudly our boats meet the cold sea\'s face!" "No boat of ours comes home without a catch." "I ache to think I\'ll leave these docks, where every boat comes proudly home."',
        steps: [
          'Split the claim into its parts: pride in the town\'s work, and sadness about leaving.',
          '"The gulls wheel white above the gray" is vivid and set in the harbor, but it shows neither part.',
          '"How proudly our boats meet the cold sea\'s face!" and "No boat of ours comes home without a catch" show pride only. Each covers half the claim.',
          '"I ache to think I\'ll leave these docks, where every boat comes proudly home" shows both: the ache of leaving and pride in the boats.',
        ],
        answer: '"I ache to think I\'ll leave these docks, where every boat comes proudly home."',
      },
    ],
    check: [
      {
        passage: 'In many cities, some songbirds sing at a higher pitch than birds of the same species in the countryside. A biologist hypothesizes that city birds raise their pitch so that their songs can be heard over the low rumble of traffic, which would drown out lower notes.',
        prompt: 'Which finding, if true, would most strongly support the biologist\'s hypothesis?',
        choices: [
          'Within the same city, birds near busy roads sing at a higher pitch than birds in quiet parks.',
          'Birds in quiet city parks sing at just as high a pitch as birds next to busy roads.',
          'City birds of this species sing more often in the morning than in the evening.',
          'Country birds of this species build larger nests than city birds do.',
        ],
        answer: 0,
        why: 'If traffic noise drives the higher pitch, birds should sing higher where traffic is louder, and the busy-road finding shows exactly that. Birds in quiet parks singing just as high would weaken the hypothesis, since the traffic noise is missing there.',
      },
      {
        passage: 'At an ancient village site, archaeologists have found hundreds of small clay tokens shaped like cones, balls and disks. One archaeologist proposes that the villagers used the tokens to keep count of stored goods, with each token standing for one jar of grain or one animal.',
        prompt: 'Which finding, if true, would most directly weaken the archaeologist\'s proposal?',
        choices: [
          'Some of the tokens were found sealed in clay containers beside jars of grain.',
          'Clay suitable for making tokens was easy to find near the village.',
          'The tokens were found only among children\'s toys, and none were found in or near the storerooms.',
          'The tokens come in more shapes than archaeologists first reported.',
        ],
        answer: 2,
        why: 'If the tokens counted stored goods, they should turn up where goods were stored. Finding them only among toys, and never near storerooms, points to another use and weakens the proposal. Tokens sealed beside jars of grain would support it instead.',
      },
      {
        passage: 'In the novel The Lantern Street, the narrator often returns in memory to her grandfather\'s woodworking shop, where she spent the summers of her childhood. The shop is long gone, but she can still describe nearly every corner of it. One reader argues that the narrator remembers the workshop as both cluttered and comforting.',
        prompt: 'Which quotation from the novel most effectively illustrates the reader\'s claim?',
        choices: [
          '"Tools and wood shavings covered every surface, and there was not a clear inch of bench anywhere."',
          '"My grandfather hummed while he worked, and the sound always calmed me."',
          '"The workshop stood at the end of a narrow lane behind the house."',
          '"Tools and wood shavings covered every surface, yet nowhere did I feel safer than among them."',
        ],
        answer: 3,
        why: 'The claim has two parts, cluttered and comforting, and only this line shows both: the covered surfaces and feeling safe. The line about the bench shows the clutter but not the comfort, so it illustrates only half the claim.',
      },
      {
        passage: 'At one high school, a researcher noticed that students who came early for the free breakfast program seemed more alert in their first class. She claims that eating breakfast helps students score higher on morning math quizzes. To test the claim, she plans to compare quiz scores for students who do and do not eat breakfast over a full school year.',
        prompt: 'Which finding would be irrelevant to the researcher\'s claim, neither supporting nor weakening it?',
        choices: [
          'Students who ate breakfast scored no higher on morning math quizzes than students who skipped it.',
          'Students who eat breakfast at school choose cereal more often than eggs.',
          'Students who ate breakfast scored higher on morning math quizzes than students who skipped it.',
          'On days the program was canceled, students who usually ate breakfast scored lower than usual on morning quizzes.',
        ],
        answer: 1,
        why: 'The claim links eating breakfast to math quiz scores. Whether students prefer cereal or eggs says nothing about scores, so it is on the topic but irrelevant. The finding that breakfast eaters scored no higher is not irrelevant: it weakens the claim.',
      },
    ],
  },

  /* --------------------------------------------------------- Inferences */
  {
    id: 'b-inf-logic',
    kind: 'basics',
    section: 'rw',
    domain: 'Information and Ideas',
    skill: 'Inferences',
    title: 'What an inference is',
    idea: 'Inference questions end a text with a blank and ask which choice most logically completes it. After this lesson you can tell a conclusion the text forces from a guess, spot choices that go too far, and follow a text\'s reasoning to its last step.',
    sections: [
      {
        heading: 'An inference must follow',
        body: [
          'An inference is a conclusion you work out from what a text says, even though the text does not state it. In everyday life an inference can be a good guess. On the SAT it is stricter: the right answer must follow from the text alone. Either the text forces it, or the answer is worded carefully, with a word such as "may" or "likely", so that it claims only what the text supports.',
          'Read: "Every student in the club speaks Spanish. Lena is in the club." You can infer that Lena speaks Spanish. You cannot infer that she grew up in a Spanish-speaking country, or that she enjoys the club. Those might be true, but nothing in the text forces them.',
          'On the test, the text ends with a blank, and the question asks, "Which choice most logically completes the text?" You choose the ending the text\'s reasoning leads to.',
        ],
      },
      {
        heading: 'Only what the text gives you',
        body: [
          'You need no outside knowledge, and you must not use it. A choice can be true in the real world and still be wrong if the text gives you no reason to believe it. A choice that brings in something the text never mentions, such as a new cause or a new group, is almost always wrong.',
          'Also wrong: a choice that needs an assumption, a fact you would have to add yourself to make the conclusion work.',
        ],
      },
      {
        heading: 'Answers that go too far',
        body: [
          'The most common wrong answer says more than the text can back up. Watch for strong words: always, never, all, none, only, proves, must, completely. A text that says a treatment "helped some patients" does not show that it "cures the disease."',
          'SAT texts rarely claim that anything is proven. Researchers find, suggest or show that something may be true. A right answer often keeps that caution with a hedge: a careful word such as may, some, likely or suggests. Hedges are a hint, not a rule; always check the choice against the text.',
          'Another trap reverses a relationship. If the text says regular exercise improved people\'s sleep, a choice saying better sleep led people to exercise has the cause and the effect swapped.',
        ],
      },
      {
        heading: 'Follow the logic to the last step',
        body: [
          'Before the blank, the text sets something up. Say what has been set up, then predict the ending in your own words. Words just before the blank help: "therefore" or "so" means a result is coming, "however" means a turn. Then pick the choice that takes the smallest step beyond what the text says. These setups are common:',
        ],
        list: [
          'Two facts that combine. "Plant X grows only in wet soil. The soil in this valley is dry all year." So plant X does not grow in this valley.',
          'A finding and a limit. "A medicine worked in mice. But mice and people process it differently." So the medicine may not work the same way in people.',
          'A test that rules something out. "If frost caused the cracks, they would appear only on the cold north walls. But they appear on every wall." So frost is probably not the cause.',
        ],
      },
    ],
    terms: [
      { term: 'inference', meaning: 'A conclusion that follows from what the text says, though the text does not state it.' },
      { term: 'most logically completes', meaning: 'The question form for inferences: pick the ending the text\'s reasoning leads to.' },
      { term: 'outside knowledge', meaning: 'Facts you know from somewhere other than the text. Never needed, and never a reason to pick a choice.' },
      { term: 'assumption', meaning: 'A fact you would have to add yourself to make a conclusion work.' },
      { term: 'goes too far', meaning: 'Says more than the text can back up, often with words such as always, all or proves.' },
      { term: 'hedge', meaning: 'A careful word that limits a claim, such as may, some, likely or suggests.' },
      { term: 'reversed relationship', meaning: 'A choice that swaps cause and effect, or which thing depends on which.' },
    ],
    examples: [
      {
        passage: 'A team of ecologists found that a common moth avoids lights that flicker very fast, a flicker too quick for human eyes to notice. The team tested the moths only in a dark laboratory, where the flickering lamp was the only light they could see. Outdoors, moths are surrounded by moonlight, starlight and the glow of nearby towns. The team therefore cautions that ______',
        problem: 'Which choice most logically completes the text?',
        steps: [
          'Say what is set up: a finding (the moths avoid fast-flickering light) and a limit (it was found only in a dark lab, which is unlike the outdoors).',
          '"Therefore" says the ending follows from that limit. Predict: the result might not hold outdoors.',
          'A choice such as "flickering lights will drive moths out of every town" goes too far: the team tested no towns.',
          'A choice such as "moths cannot see moonlight" brings in a claim the text never makes.',
          'The logical ending keeps the limit in view and takes only a small step.',
        ],
        answer: 'the moths might respond differently to flickering lights outdoors, where other light is all around them.',
      },
      {
        passage: 'Many medieval manuscripts have rows of tiny holes near the edges of their pages. Some readers assumed that insects had bored them. But in each book the holes line up exactly from one page to the next, as if a single tool had pierced a stack of pages at once, and they sit right at the ends of the faint lines that scribes ruled across each page before writing. These details suggest that the holes ______',
        problem: 'Which choice most logically completes the text?',
        steps: [
          'Say what is set up: an old explanation (insects), then two details that do not fit it.',
          '"But" tells you the text is turning away from the insect explanation.',
          'Combine the details: one tool through a stack of pages, and holes at the ends of the ruled lines. The holes were made on purpose, to guide the lines.',
          'Reject "were made by an insect that tunnels in straight lines": the text sets up the insect idea only to turn away from it.',
          'Reject "prove that every medieval book was ruled by hand": "every" and "prove" go too far.',
        ],
        answer: 'were made on purpose, to show the scribes where to rule their lines.',
      },
    ],
    check: [
      {
        passage: 'The blue-banded snail feeds only on the leaves of the marsh willow. Botanists who surveyed the shores of Lake Orrin found no marsh willows growing anywhere around the lake, although a close relative of the snail that eats many kinds of plants is common there. Based on this survey, the botanists can conclude that the blue-banded snail ______',
        prompt: 'Which choice most logically completes the text?',
        choices: [
          'has never lived near any lake.',
          'is unlikely to be living around Lake Orrin.',
          'eats many kinds of plants around Lake Orrin.',
          'caused the marsh willows around the lake to die out.',
        ],
        answer: 1,
        why: 'Combine the two facts: the snail eats only marsh willow, and no marsh willow grows around the lake, so the snail is unlikely to live there. "Has never lived near any lake" goes too far, since the survey covered one lake.',
      },
      {
        passage: 'In a survey of 200 adults in one city, people who owned dogs reported walking more each week than people who did not. The survey, however, asked each person only once, so it cannot show whether getting a dog led people to walk more or whether people who already liked walking were more likely to get dogs. The survey\'s results therefore ______',
        prompt: 'Which choice most logically completes the text about the dog owners?',
        choices: [
          'prove that getting a dog makes people walk more.',
          'show that people who enjoy walking always end up getting dogs.',
          'suggest that owning a cat also leads people to walk more.',
          'do not show that owning a dog causes people to walk more.',
        ],
        answer: 3,
        why: 'The text sets up a finding (dog owners walk more) and a limit (a one-time survey cannot tell which came first), so the logical ending is that the survey does not show cause. "Prove" ignores the very limit the text spells out.',
      },
      {
        passage: 'A museum\'s oldest painting has begun to crack. Staff first blamed the dry winter air. But a second painting, made with the same paints and hung on the same wall in the same dry air, shows no cracks at all. The main difference between the two is that the first painting was rolled up for shipping several years ago. The staff now suspect that ______',
        prompt: 'Which choice most logically completes the text about the cracked painting?',
        choices: [
          'the cracks have more to do with the painting having been rolled up than with the dry air.',
          'dry air will eventually crack every old painting in the museum.',
          'the second painting will begin to crack next winter.',
          'the museum should stop lending its paintings to other museums.',
        ],
        answer: 0,
        why: 'The second painting rules out dry air: same paints, same wall, same air, no cracks. The one difference left is the rolling, so that is the logical suspect. The dry-air choice repeats the explanation the text has just ruled out.',
      },
      {
        passage: 'Researchers tried a new reading program in 30 second-grade classes in one school district. After a year, students in those classes read slightly faster, on average, than students in similar classes without the program. The researchers have not yet tried the program in other districts or with older students. Based on these results, the program ______',
        prompt: 'Which choice most logically completes the text about the reading program?',
        choices: [
          'will double the reading speed of any student who uses it.',
          'works better for older students than for second graders.',
          'may help second graders in this district read somewhat faster.',
          'is less effective than the programs that other districts use.',
        ],
        answer: 2,
        why: 'The results show a small average gain for second graders in one district, and the text stresses what has not been tested, so a careful ending with "may" fits. Doubling the speed of any student goes far beyond a slight average gain in one place.',
      },
    ],
  },

  /* ---------------------------------- Command of Evidence (Quantitative) */
  {
    id: 'b-coeq-graphs',
    kind: 'basics',
    section: 'rw',
    domain: 'Information and Ideas',
    skill: 'Command of Evidence (Quantitative)',
    title: 'Reading tables and graphs',
    idea: 'Some questions pair a short text with a table or graph. After this lesson you can read a graphic\'s labels, find and compare values, spot a trend, and choose the statement that uses the data to back up the text\'s exact claim without reading too much into it.',
    sections: [
      {
        heading: 'A claim plus a graphic',
        body: [
          'In these questions a short text makes a claim, and a table or graph (a graphic) gives data: numbers someone measured or counted. Recall that a claim is a statement someone could argue with.',
          'The question asks, for example, "Which choice most effectively uses data from the table to complete the statement?" or which choice describes data that support a researcher\'s claim. You do no real math, only reading and comparing numbers. The skill is matching the right numbers to the claim.',
        ],
      },
      {
        heading: 'Read the labels first',
        body: [
          'Before you look at any number, read what the graphic is about.',
        ],
        list: [
          'The title says what was measured, and often where and when.',
          'In a table, the column headings and row labels name what each number is. Each number, or value, sits where a row and a column meet.',
          'In a graph, the axes are the two labeled edges. The horizontal axis along the bottom usually shows groups or time; the vertical axis up the side shows amounts.',
          'The units say what the numbers count: percent, kilograms, dollars, or "in thousands," where 12 means 12,000.',
          'A legend, or key, says which color or pattern stands for which group when a graph shows more than one.',
        ],
      },
      {
        heading: 'A value, a comparison, a trend',
        body: [
          'Most questions need one of three readings. A value is a single number: find its row and column, or the top of its bar. A comparison says which of two values is larger, and sometimes by how much. A trend is the overall direction across time or groups: rising, falling or staying about the same.',
          'A trend can be real even if one step goes the other way. If a count goes 40, 45, 44, 52, 60, the overall trend is up.',
        ],
      },
      {
        heading: 'Match the claim exactly',
        body: [
          'Read the claim first and ask what it needs. "Rainfall in the valley has fallen since 2000" needs the valley\'s rainfall in 2000 and in later years. "Plot A grew more than Plot B" needs those two plots compared.',
          'Then check each choice twice. First: is it accurate to the data? Second: does it support this claim? Many wrong choices pass the first check and fail the second. They are true statements about the data that compare the wrong rows, years or groups.',
        ],
      },
      {
        heading: 'Do not overread',
        body: [
          'Data shows only what was measured. Do not stretch it to places, years or groups the graphic leaves out, and do not turn "most" into "all." A table that simply shows two things rising at the same time does not, by itself, show that one caused the other.',
          'The right answer says exactly what the numbers show and no more.',
        ],
      },
    ],
    terms: [
      { term: 'data', meaning: 'Numbers someone measured or counted.' },
      { term: 'table', meaning: 'Numbers arranged in labeled rows and columns.' },
      { term: 'graph', meaning: 'A picture of data, such as bars of different heights or a line across a grid.' },
      { term: 'axis', meaning: 'One of the labeled edges of a graph: the horizontal axis along the bottom, the vertical axis up the side.' },
      { term: 'units', meaning: 'What the numbers count, such as percent, kilograms or thousands of people.' },
      { term: 'legend', meaning: 'The key that says which color or pattern stands for which group.' },
      { term: 'value', meaning: 'A single number in a table or graph.' },
      { term: 'trend', meaning: 'The overall direction of data across time or groups: up, down or level.' },
    ],
    examples: [
      {
        passage: 'A city added bike lanes to Harbor Street in 2022 but made no changes to nearby Mill Road. A city planner claims that the new lanes led more people to ride bicycles on Harbor Street.\n\nAverage cyclists per day\nStreet | 2021 (before) | 2023 (after)\nHarbor Street (new lanes) | 140 | 310\nMill Road (no new lanes) | 120 | 125',
        problem: 'Which choice most effectively uses data from the table to support the planner\'s claim?',
        steps: [
          'Read the title and labels: the numbers are average cyclists per day, on two streets, before and after the 2022 lanes.',
          'Read the claim: the new lanes led to more cycling on Harbor Street. The best support shows Harbor Street rising while the street without new lanes stays about the same.',
          'Read the values: Harbor Street went from 140 to 310. Mill Road went from 120 to 125.',
          'Test a tempting choice: "Mill Road had 125 cyclists a day in 2023." It is accurate, but on its own it says nothing about the lanes.',
          'Test another: "Bike lanes double cycling on every street." It overreads; the table shows one street with new lanes.',
        ],
        answer: 'Cycling on Harbor Street more than doubled, from 140 to 310 riders a day, while on Mill Road, which got no new lanes, it barely changed, from 120 to 125.',
      },
      {
        passage: 'A student counted the bees that landed on four kinds of flowers in a school garden, for one hour each morning for a week. The graph shows the average number of landings per hour on each kind. The student claims that the bees visited lavender more often than any of the other three flowers.',
        figure: {
          type: 'bars',
          alt: 'Bar graph of average bee landings per hour on four kinds of flowers: lavender, sunflower, clover and poppy.',
          categories: ['Lavender', 'Sunflower', 'Clover', 'Poppy'],
          values: [34, 27, 21, 9],
          x: { title: 'Flower' },
          y: { title: 'Landings per hour', step: 10, max: 40 },
        },
        problem: 'Which statement about the graph best supports the student\'s claim?',
        steps: [
          'Read the labels: each bar is a kind of flower, and the vertical axis shows average bee landings per hour.',
          'Read the claim: it needs lavender compared with each of the other three flowers.',
          'Read the values: lavender 34, sunflower 27, clover 21, poppy 9.',
          'Lavender\'s bar is the tallest, so a statement comparing lavender with all three supports the claim.',
          '"Sunflowers had more landings than clover" is accurate but leaves out lavender. "Bees prefer lavender in every garden" overreads: the data comes from one garden in one week.',
        ],
        answer: 'Lavender averaged 34 landings per hour, more than sunflower (27), clover (21) or poppy (9).',
      },
    ],
    check: [
      {
        passage: 'A science class grew bean plants for three weeks under different amounts of light each day, then measured how tall the plants had grown.\n\nAverage plant height after three weeks\nHours of light per day | Average height (centimeters)\n4 | 6\n8 | 11\n12 | 15\n16 | 14',
        prompt: 'According to the table, what was the average height of the plants that got 12 hours of light per day?',
        choices: ['12 centimeters', '14 centimeters', '15 centimeters', '11 centimeters'],
        answer: 2,
        why: 'Find the row for 12 hours and read across to the height column: 15 centimeters. Choosing 12 centimeters mixes up the label in the first column with the value in the second.',
      },
      {
        passage: 'A town library tracked how many e-books its members borrowed each year from 2019 to 2023, and the graph shows the yearly totals in thousands. A librarian claims that e-book borrowing at the library grew steadily over those five years.',
        figure: {
          type: 'bars',
          alt: 'Bar graph of e-books borrowed at a town library each year from 2019 to 2023, in thousands.',
          categories: ['2019', '2020', '2021', '2022', '2023'],
          values: [3, 5, 6, 8, 11],
          x: { title: 'Year' },
          y: { title: 'E-books (thousands)', step: 2, max: 12 },
        },
        prompt: 'Which choice most effectively uses data from the graph to support the librarian\'s claim?',
        choices: [
          'Borrowing rose every year, from 3,000 e-books in 2019 to 11,000 in 2023.',
          'Members of the library borrowed 11 e-books in 2023.',
          'Members borrowed more e-books in 2021 than they did in 2020.',
          'Members will borrow 15,000 e-books from the library in 2025.',
        ],
        answer: 0,
        why: 'The claim is about steady growth over five years, so the answer must show the whole trend: the bars rise every year, from 3 to 11 thousand. The 2021 and 2020 comparison is accurate but covers only one step, and "11 e-books" ignores the units, which are thousands.',
      },
      {
        passage: 'A researcher surveyed students at one high school about how much they sleep. She claims that the students sleep less on school nights than on weekend nights, whatever grade they are in.\n\nAverage hours of sleep per night\nGrade | School nights | Weekend nights\n9 | 8.1 | 9.4\n10 | 7.6 | 9.0\n11 | 7.2 | 8.8\n12 | 7.0 | 8.9',
        prompt: 'Which choice most effectively uses data from the table to support the researcher\'s claim?',
        choices: [
          'Ninth graders averaged more sleep on school nights than twelfth graders did.',
          'In every grade, students averaged more sleep on weekend nights than on school nights.',
          'Tenth graders averaged more sleep on school nights than on weekend nights.',
          'Students at every high school in the country sleep less on school nights.',
        ],
        answer: 1,
        why: 'The claim compares school nights with weekend nights in each grade, and only this choice makes that comparison for all four grades. The ninth-versus-twelfth choice is accurate (8.1 against 7.0) but compares grades, which the claim is not about.',
      },
      {
        passage: 'A wildlife group counted the sea otters living in Kelp Bay each spring for five years. The group used the same counting method, on the same date, every year.\n\nSea otters counted in Kelp Bay\nYear | Otters\n2018 | 52\n2019 | 61\n2020 | 58\n2021 | 70\n2022 | 79',
        prompt: 'Which choice is best supported by the data in the table?',
        choices: [
          'The otter count in Kelp Bay went up in every single year from 2018 to 2022.',
          'Sea otter numbers rose at every bay along the coast between 2018 and 2022.',
          'The otter count in Kelp Bay rose because the kelp in the bay grew back.',
          'Overall, the otter count in Kelp Bay rose from 2018 to 2022, despite a small drop in 2020.',
        ],
        answer: 3,
        why: 'The count went from 52 to 79, with one dip from 61 to 58 in 2020, so the overall trend is up. "Every single year" misses that dip, and the choices about the whole coast and about kelp go beyond the table, which covers one bay and gives no causes.',
      },
    ],
  },

  /* --------------------------------------------- Cross-Text Connections */
  {
    id: 'b-ctc-two-texts',
    kind: 'basics',
    section: 'rw',
    domain: 'Craft and Structure',
    skill: 'Cross-Text Connections',
    title: 'Comparing two texts',
    idea: 'Cross-Text Connections questions give two short texts on the same topic. After this lesson you can find each author\'s view, name how the two views relate, and work out how the author of Text 2 would respond to a claim in Text 1.',
    sections: [
      {
        heading: 'Two texts, one topic',
        body: [
          'These questions show two short texts, labeled Text 1 and Text 2, written by different authors about the same topic. Each is only a few sentences long. The question is about how the two connect.',
          'The most common form is: "Based on the texts, how would the author of Text 2 most likely respond to the claim in Text 1?" Others ask which statement both authors would most likely agree with, or how the two texts relate.',
        ],
      },
      {
        heading: 'Find each author\'s view',
        body: [
          'Before you read the choices, sum up each text in one sentence, the way you found a main idea in Central Ideas and Details. An author\'s view is the claim that author holds.',
          'Keep an author\'s view separate from views the author only reports. "Some engineers argue that ..." tells you what some engineers think, not necessarily what the author thinks. Look for the author\'s own turn, often at but, however or yet.',
          'Text 2 often begins by granting part of Text 1: accepting a point before disagreeing with something else. "It is true that tall buildings save land. But ..." The part after "But" is Text 2\'s real position.',
        ],
      },
      {
        heading: 'How two views can relate',
        body: [
          'Once you know both views, name how they relate. There are four main ways. Note that sharing a topic is not the same as agreeing: two texts about bees can make claims that have nothing to do with each other.',
        ],
        list: [
          'Support: Text 2 agrees, making the same point or adding evidence for it.',
          'Challenge: Text 2 disagrees, saying Text 1\'s claim is wrong.',
          'Qualify: Text 2 accepts the claim but adds a limit: it holds only in some cases, only partly, or not yet. This is common on the test.',
          'Extend: Text 2 accepts the claim and applies it to a new case, or takes it a step further.',
        ],
      },
      {
        heading: 'How would the author of Text 2 respond?',
        body: [
          'Work through it in order. Find the exact claim in Text 1 that the question names, and put it in your own words. Find what Text 2 says about that same point. Decide whether Text 2\'s author would agree, disagree, or agree only with a limit. Then pick the choice that states that reaction and that Text 2 actually supports.',
          'Watch for three traps. A choice can respond to the general topic instead of the specific claim. It can be too extreme, calling Text 1 "entirely wrong" when Text 2 only limits it. Or it can be true of one text only. For "both authors would agree," check that each text supports the statement on its own.',
        ],
      },
    ],
    terms: [
      { term: 'Text 1 and Text 2', meaning: 'The two labeled texts in a paired question, by different authors on one topic.' },
      { term: 'view', meaning: 'The claim an author holds, as opposed to views the author only reports.' },
      { term: 'grant', meaning: 'To accept part of another view before disagreeing with something else. Also called concede.' },
      { term: 'support', meaning: 'Agree with a claim, or add evidence for it.' },
      { term: 'challenge', meaning: 'Disagree with a claim and say it is wrong.' },
      { term: 'qualify', meaning: 'Accept a claim but add a limit: only in some cases, only partly, or not yet.' },
      { term: 'extend', meaning: 'Accept a claim and apply it to a new case or take it further.' },
    ],
    examples: [
      {
        passage: 'Text 1\nGreen roofs, rooftops covered with soil and plants, soak up rainwater that would otherwise rush into city drains. For this reason, a city planner argues, every new building downtown should be required to have one, which would end the street flooding that follows heavy storms.\n\nText 2\nGreen roofs do hold back rainwater, and in light and moderate storms they keep a great deal of it out of the drains. In the heaviest storms, however, the soil on a roof fills with water within the first hour, and after that the roof sheds rain almost as fast as a bare one. Green roofs can ease flooding, but they cannot be counted on to prevent it.',
        problem: 'Based on the texts, how would the author of Text 2 most likely respond to the planner\'s view that green roofs would end street flooding?',
        steps: [
          'Text 1\'s claim: green roofs soak up rain, so requiring them would end flooding after heavy storms.',
          'Text 2 grants part of it: green roofs do hold back rain in light and moderate storms.',
          'Then it turns at "however": in the heaviest storms the roofs fill up and stop helping. Its view: green roofs ease flooding but cannot prevent it.',
          'So Text 2 qualifies Text 1. It agrees about the benefit but limits it.',
          'Reject a choice saying green roofs absorb no rainwater at all: too extreme, since Text 2 says they do. Reject a choice about the cost of green roofs: neither text mentions cost.',
        ],
        answer: 'The author would say that green roofs can reduce flooding but would not end it, because they stop absorbing water in the heaviest storms.',
      },
    ],
    check: [
      {
        passage: 'Text 1\nMany schools have replaced printed textbooks with tablets. Supporters say students understand what they read just as well on screens as on paper, so the switch costs nothing in learning.\n\nText 2\nIn a study of several hundred students, those who read long passages on paper remembered more of the details than those who read the same passages on screens. For short, simple passages there was no difference. Screens may be fine for quick reading, but for long, detailed texts paper still seems to have the edge.',
        prompt: 'Based on the texts, how would the author of Text 2 most likely respond to the supporters\' claim in Text 1?',
        choices: [
          'The claim is correct, because students remember just as much from screens.',
          'Schools should ban tablets from all classrooms.',
          'Printed textbooks cost schools more than tablets do.',
          'The claim holds for short, simple passages but not for long, detailed ones.',
        ],
        answer: 3,
        why: 'Text 2 found no difference for short passages but a paper advantage for long ones, so its author would accept the claim only in part. Banning tablets goes far beyond Text 2, which says screens may be fine for quick reading.',
      },
      {
        passage: 'Text 1\nThe stone towers on the island of Velo were long thought to be lookout posts, built to watch for invading ships. Their height and their position near the coast seemed to make their purpose obvious.\n\nText 2\nRecent digs at the Velo towers found grinding stones, grain stores and cooking hearths on every floor, but no weapons and no sign of an attack anywhere on the island. Most of the towers also face inland, toward the fields, not out to sea. The towers were almost certainly farm storehouses, not lookout posts.',
        prompt: 'Based on the texts, how would the author of Text 2 most likely respond to the view described in Text 1?',
        choices: [
          'The view is correct, but the towers were also used to store grain.',
          'The view is mistaken, because the evidence from the towers points to farming, not defense.',
          'The view is correct about the towers near the coast but not about those inland.',
          'The towers were built long after the earliest invasions of the island.',
        ],
        answer: 1,
        why: 'Text 2 ends "almost certainly farm storehouses, not lookout posts," a flat rejection backed by the finds and the direction the towers face. The choice that accepts the lookout view and adds grain storage treats Text 2 as a qualifier, but Text 2 rejects that view outright.',
      },
      {
        passage: 'Text 1\nResearchers have found that young children learn new words faster when they hear them in stories read aloud than when they see them on lists. A story gives each word a setting and a reason to matter.\n\nText 2\nAdults learning a second language show the same pattern. In one course, adults who met new words in short stories remembered more of them a month later than adults who studied the same words on flash cards.',
        prompt: 'Which choice best describes the relationship between the two texts?',
        choices: [
          'Text 2 extends the finding in Text 1 to a different group of learners.',
          'Text 2 challenges the finding in Text 1 with evidence against it.',
          'Text 2 qualifies the finding in Text 1 by showing it holds only for children.',
          'Text 2 describes a study that has no connection to Text 1.',
        ],
        answer: 0,
        why: 'Text 2 says adults "show the same pattern" and gives a study of that new group, so it extends Text 1. It offers no evidence against Text 1 and no limit on it, so challenge and qualify do not fit.',
      },
      {
        passage: 'Text 1\nTo protect the city\'s old trees, the council should hire more arborists, experts who care for trees. Arborists can spot disease early, while a tree can still be saved.\n\nText 2\nHiring more arborists would help the city\'s old trees, but the bigger threat is construction. Digging near a tree cuts its roots, and many of the city\'s oldest trees have died within a few years of nearby building work. Stricter rules on digging would save more trees than extra staff.',
        prompt: 'Based on the texts, both authors would most likely agree with which statement?',
        choices: [
          'Construction is the greatest threat to the city\'s old trees.',
          'Disease is the main reason the city\'s old trees die.',
          'Hiring more arborists would help protect the city\'s old trees.',
          'The city should stop all building work near its parks.',
        ],
        answer: 2,
        why: 'Text 1 calls for more arborists, and Text 2 grants that "hiring more arborists would help," so both accept this statement. Construction as the greatest threat is Text 2\'s view only; Text 1 never mentions building work.',
      },
    ],
  },
];
