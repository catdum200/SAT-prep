/**
 * Basics for Standard English Conventions (Boundaries; Form, Structure, and
 * Sense) and Expression of Ideas (Transitions; Rhetorical Synthesis). See
 * js/basics/index.js and docs/BASICS.md for the format.
 */

export default [
  /* ------------------------------------------------------------ Boundaries */
  {
    id: 'b-bnd-sentences',
    kind: 'basics',
    section: 'rw',
    domain: 'Standard English Conventions',
    skill: 'Boundaries',
    title: 'What makes a complete sentence',
    idea: 'A sentence needs a subject, a verb, and a complete thought. After this lesson you can find the subject and verb, tell an independent clause from a dependent one, and spot fragments, run-ons, and comma splices.',
    sections: [
      {
        heading: 'What Boundaries questions look like',
        body: [
          'Many Reading and Writing questions show a short text with a blank and four ways to fill it. In Boundaries questions the four choices are usually the same words with different punctuation, and you pick the one that "conforms to the conventions of Standard English": the one that follows the rules of formal written English.',
          'Most of those rules are about where one sentence ends and the next begins. So the first step is knowing exactly what a sentence is.',
        ],
      },
      {
        heading: 'Subject and verb',
        body: [
          'A noun names a person, place, thing, or idea: river, teacher, Paris, freedom. A verb tells what happens or what is: runs, built, is, seemed. A verb can be more than one word, such as will open or has finished.',
          'The subject is who or what does the verb, or who or what the sentence is about. It is a noun, or a word such as she or they that stands for one. To find it, find the verb and ask "who or what does this?" In "The old bridge shook in the wind," the verb is shook. What shook? The old bridge. That is the subject.',
          'Every sentence needs a subject with its verb. A command such as "Close the door." looks like an exception, but its subject, you, is understood.',
        ],
      },
      {
        heading: 'Phrases and clauses',
        body: [
          'A clause is a group of words with its own subject and verb: "the storm passed." A phrase is a group of words without that pair: "after the storm," "in the lab," "a quiet morning." A phrase adds detail, but it can never be a sentence by itself.',
          'Some words, such as after, before, and until, can start either one. "After the storm" is a phrase; "after the storm passed" is a clause, because it has the verb passed. Look for the verb.',
        ],
      },
      {
        heading: 'Independent and dependent clauses',
        body: [
          'An independent clause has a subject, a verb, and a complete thought, so it can stand alone as a sentence: "The storm passed." It is also called a main clause or a complete sentence.',
          'A dependent clause has a subject and a verb too, but it starts with a word that makes it lean on another clause. "Because the storm passed" leaves you waiting: because the storm passed, what happened? It cannot stand alone. It needs an independent clause: "Because the storm passed, the game went on."',
          'These words make a clause dependent:',
        ],
        list: [
          'Time: when, while, after, before, until.',
          'Reason or condition: because, since, if, unless.',
          'Contrast: although, though, even though, whereas.',
          'Describing a noun: which, who, whose, that, as in "the mill, which opened in 1887" or "the trains that leave at noon."',
        ],
      },
      {
        heading: 'Fragments',
        body: [
          'A fragment is a group of words punctuated as a sentence that is not one: it is missing a subject or a verb, or it is only a dependent clause. Fix one by joining it to an independent clause or by adding what is missing. Three common kinds:',
        ],
        list: [
          'A dependent clause alone: "Although the trail was steep."',
          'A noun with a describing clause but no verb of its own: "The stone mill, which still grinds flour." The verb grinds belongs to the which clause, so the mill never gets a verb.',
          'A phrase alone: "After the long winter."',
        ],
      },
      {
        heading: 'Run-ons and comma splices',
        body: [
          'Two independent clauses in a row need a proper join. A run-on sentence jams them together with no mark at all: "The rain stopped the game went on." A comma splice puts only a comma between them: "The rain stopped, the game went on." Some books call both run-ons; the SAT treats both as errors.',
          'To test any boundary, cover everything after it and ask whether the first part could stand alone as a sentence. Then do the same for the part after it. Two yeses mean two independent clauses, and the next lesson shows the few ways to join them.',
        ],
      },
    ],
    terms: [
      { term: 'noun', meaning: 'A word that names a person, place, thing, or idea: river, teacher, freedom.' },
      { term: 'verb', meaning: 'A word that tells what happens or what is: runs, built, is, will open.' },
      { term: 'subject', meaning: 'Who or what does the verb. Find the verb, then ask "who or what does this?"' },
      { term: 'clause', meaning: 'A group of words with its own subject and verb.' },
      { term: 'phrase', meaning: 'A group of words without its own subject and verb, such as "in the lab." It cannot stand alone.' },
      { term: 'independent clause', meaning: 'A clause with a complete thought that can stand alone as a sentence. Also called a main clause.' },
      { term: 'dependent clause', meaning: 'A clause that starts with a word such as because, although, when, or which, so it cannot stand alone.' },
      { term: 'fragment', meaning: 'Words punctuated as a sentence that lack a subject, a verb, or an independent clause.' },
      { term: 'run-on sentence', meaning: 'Two independent clauses run together with no punctuation between them.' },
      { term: 'comma splice', meaning: 'Two independent clauses joined by only a comma. An error on the SAT.' },
    ],
    examples: [
      { ok: false, text: 'Although the trail was steep.', note: 'A fragment. "Although" makes the clause dependent, so it cannot stand alone.' },
      { ok: true, text: 'Although the trail was steep, the hikers reached the top by noon.', note: 'The dependent clause now leans on an independent clause: "the hikers reached the top by noon."' },
      { ok: false, text: 'The trail was steep, the hikers reached the top by noon.', note: 'A comma splice: two independent clauses with only a comma between them.' },
      { ok: false, text: 'The stone mill, which still grinds flour for the village.', note: 'A fragment. "Grinds" belongs to the which clause, so "the stone mill" never gets a verb of its own.' },
    ],
    check: [
      {
        prompt: 'Which of these is a complete sentence?',
        choices: [
          'Because the bakery opened at dawn.',
          'The bakery on the corner near the station.',
          'The bakery opened at dawn.',
          'The bakery, which opened at dawn.',
        ],
        answer: 2,
        why: '"The bakery opened at dawn" has a subject, a verb, and a complete thought. "Because the bakery opened at dawn" has a subject and a verb too, but "because" makes it a dependent clause that cannot stand alone.',
      },
      {
        prompt: 'Which group of words is a dependent clause?',
        choices: ['after the storm passed', 'the storm passed', 'after the storm', 'during the storm'],
        answer: 0,
        why: '"After the storm passed" has a subject (storm) and a verb (passed), and "after" makes it lean on another clause. "After the storm" has no verb, so it is only a phrase, not a clause.',
      },
      {
        prompt: 'What is wrong with this sentence? "The river rose overnight, the farmers moved their cattle to higher ground."',
        choices: [
          'Nothing; it is correct.',
          'It is a fragment: it has no verb.',
          'It is a fragment: the second part is a dependent clause.',
          'It is a comma splice: two independent clauses joined by only a comma.',
        ],
        answer: 3,
        why: '"The river rose overnight" and "the farmers moved their cattle to higher ground" can each stand alone, and only a comma sits between them. A comma feels right because you would pause there, but a pause is not a join.',
      },
      {
        prompt: 'How many independent clauses are in this sentence? "When the bell rang, the students left, and the teacher locked the door."',
        choices: ['One', 'Two', 'Three', 'None'],
        answer: 1,
        why: '"The students left" and "the teacher locked the door" can each stand alone. "When the bell rang" has a subject and a verb, but "when" makes it dependent, so counting it to get three is the usual mistake.',
      },
    ],
  },
  {
    id: 'b-bnd-marks',
    kind: 'basics',
    section: 'rw',
    domain: 'Standard English Conventions',
    skill: 'Boundaries',
    title: 'The punctuation toolkit',
    idea: 'Each punctuation mark has set jobs. After this lesson you know what a period, comma, semicolon, colon, and dash can do, how a comma plus a FANBOYS word joins two sentences, and why "however" cannot.',
    sections: [
      {
        heading: 'The comma and FANBOYS',
        body: [
          'Recap: an independent clause can stand alone as a sentence; a dependent clause cannot. A comma marks a small break inside one sentence. It goes after an opening phrase or dependent clause ("After the storm, the roads reopened." "Although the bus was late, we made the show."), between items in a list (bread, cheese, and fruit), and in pairs around extra information, which this lesson covers below.',
          'A comma alone cannot join two independent clauses; that is a comma splice. It can join them when a FANBOYS word follows it. FANBOYS spells the first letters of the seven joining words: for (meaning because), and, nor, but, or, yet, so. "The rain stopped, so the game went on."',
          'Both sides must be independent clauses. When "and" joins two verbs that share one subject, as in "The crew fixed the roof and painted the walls," no comma goes before it.',
        ],
      },
      {
        heading: 'Where a single comma never goes',
        body: [
          'A single comma never splits the core of a sentence. Leave it out between a subject and its verb ("The tall pines, swayed" is wrong) and between a verb and its object, the thing the verb acts on ("She painted, the fence" is wrong).',
          'It also never comes between a preposition and its object. A preposition is a small word that shows place, time, or connection, such as in, on, of, with, or during, and the noun after it is its object: "in the lab," never "in, the lab."',
          'Long subjects tempt you to pause before the verb, but a pause is not a reason for a comma.',
        ],
      },
      {
        heading: 'Periods, semicolons, and colons',
        body: [
          'A period ends a statement. A question mark ends a sentence that asks something directly ("Will the bridge open?"); a sentence that only reports a question ends with a period ("We asked whether the bridge would open.").',
          'A semicolon (;) works like a period between two closely related independent clauses: "The rain stopped; the game went on." Both sides must be able to stand alone. Do not add a FANBOYS word after it: "stopped; so the game" joins twice. Its one other job is separating list items that already contain commas.',
          'A colon (:) must follow an independent clause, and what comes after it spells out what that clause set up: a list, an example, an explanation, or a second sentence that explains the first. "The plan had one flaw: nobody had a key." But "The recipe needs: flour and eggs" is wrong, because "The recipe needs" is not a complete sentence.',
        ],
      },
      {
        heading: 'Pairs around extra information',
        body: [
          'Extra information is a word or phrase you could lift out, leaving a complete sentence that still points to the same thing: "My grandmother\'s house, built in 1920, still has its first windows." It is set off by a matching pair: two commas, two dashes (—), or two parentheses. Close with the same kind of mark you opened with. At the end of a sentence, a period takes the place of a closing comma or dash. A closing parenthesis stays, and the period follows it.',
          'If the words are needed to tell which one you mean, they take no marks at all: "The students who finished early went home."',
          'A single dash can also do a colon\'s job after an independent clause: "The answer was simple—nobody had a key."',
        ],
      },
      {
        heading: 'Words like however cannot join',
        body: [
          'Transition words, such as however, therefore, moreover, consequently, nevertheless, for example, and as a result, show how two ideas relate, but they are not joining words like FANBOYS. A comma before "however" between two independent clauses is still a comma splice.',
          'Wrong: "The rain stopped, however, the field was wet." Right: "The rain stopped; however, the field was wet." Also right: "The rain stopped. However, the field was wet." Inside a single clause, a transition word just sits between commas: "The field, however, was wet."',
        ],
      },
      {
        heading: 'Summary: joining two complete sentences',
        body: ['When the words on both sides of a boundary are independent clauses, only these joins work:'],
        list: [
          'A period: "The rain stopped. The game went on."',
          'A semicolon: "The rain stopped; the game went on."',
          'A comma plus a FANBOYS word: "The rain stopped, so the game went on."',
          'A colon, when the second explains the first: "The game went on: the rain had stopped." A single dash can do this job too.',
          'Never a comma alone, no mark at all, a comma before a transition word such as however, or a semicolon plus a FANBOYS word.',
        ],
      },
    ],
    terms: [
      { term: 'FANBOYS', meaning: 'The seven joining words: for, and, nor, but, or, yet, so. After a comma, one can join two independent clauses.' },
      { term: 'semicolon', meaning: 'The mark ; which joins two independent clauses with no FANBOYS word, like a soft period.' },
      { term: 'colon', meaning: 'The mark : which follows an independent clause and introduces a list, an example, or an explanation.' },
      { term: 'dash', meaning: 'The long mark —. Used in pairs around extra information, or alone like a colon.' },
      { term: 'extra information', meaning: 'Words you could remove without changing which thing the sentence means. Set off by two commas, two dashes, or two parentheses.' },
      { term: 'transition word', meaning: 'A word such as however or therefore that shows how ideas relate. It cannot join two independent clauses with only a comma.' },
      { term: 'object', meaning: 'The noun a verb acts on ("painted the fence"), or the noun after a preposition ("in the lab").' },
      { term: 'preposition', meaning: 'A small word that shows place, time, or connection, such as in, on, of, with, or during.' },
    ],
    examples: [
      { ok: true, text: 'The museum closed at noon; the guards went home.', note: 'A semicolon between two independent clauses.' },
      { ok: true, text: 'The museum closed at noon, but the guards stayed late.', note: 'A comma plus the FANBOYS word "but."' },
      { ok: false, text: 'The museum closed at noon, the guards went home.', note: 'A comma splice. Add "so" after the comma, or use a semicolon or a period.' },
      { ok: false, text: 'The museum closed at noon, however, the guards stayed late.', note: '"However" is not a FANBOYS word. Use "noon; however, the guards stayed late."' },
    ],
    check: [
      {
        prompt: 'The storm knocked out the ______ the bakery baked its bread in an old wood oven. Which choice correctly completes the sentence?',
        choices: ['power,', 'power; so', 'power, therefore,', 'power, so'],
        answer: 3,
        why: 'Both parts are independent clauses, and a comma plus the FANBOYS word "so" joins them. A comma alone is a comma splice, and "therefore" is a transition word, so commas around it do not join the clauses either.',
      },
      {
        prompt: 'Which sentence uses a colon correctly?',
        choices: [
          'The garden grows: beans, squash, and corn.',
          'The garden grows three crops: beans, squash, and corn.',
          'The crops in the garden are: beans, squash, and corn.',
          'The garden: grows beans, squash, and corn.',
        ],
        answer: 1,
        why: 'A colon must follow a complete sentence, and "The garden grows three crops" stands alone before the list that spells them out. "The crops in the garden are" cannot stand alone, so a colon after "are" is wrong, even though it feels natural before a list.',
      },
      {
        prompt: 'Our town\'s oldest building—a brick schoolhouse from ______ now holds a small museum. Which choice correctly completes the sentence?',
        choices: ['1890—', '1890,', '1890;', '1890'],
        answer: 0,
        why: 'The extra information opens with a dash, so it must close with a dash before the verb "holds." A comma is the tempting choice, but it mixes two kinds of marks in one pair.',
      },
      {
        prompt: 'The rain stopped by ______ the field stayed too wet for the game. Which choice correctly completes the sentence?',
        choices: ['noon, however,', 'noon however,', 'noon; however,', 'noon: however,'],
        answer: 2,
        why: 'Both sides are independent clauses, and "however" is not a FANBOYS word, so a semicolon must come before it. "Noon, however," is the tempting comma splice: commas around "however" do not join two clauses.',
      },
    ],
  },

  /* ---------------------------------------------- Form, Structure, and Sense */
  {
    id: 'b-fss-parts',
    kind: 'basics',
    section: 'rw',
    domain: 'Standard English Conventions',
    skill: 'Form, Structure, and Sense',
    title: 'Parts of speech for the test',
    idea: 'Form, Structure, and Sense questions ask for the right form of a word. After this lesson you can name nouns, pronouns, adjectives, adverbs, and prepositions, match a pronoun to the noun it stands for, and choose between plurals and possessives such as its and it\'s.',
    sections: [
      {
        heading: 'What these questions look like',
        body: [
          'Form, Structure, and Sense questions also show a sentence with a blank, but the four choices are different forms of one word: bridge\'s, bridges, bridges\'; its, it\'s, their; is, are, was. To pick the right form, you need names for the kinds of words, called parts of speech.',
          'Recap from Boundaries: a noun names a person, place, thing, or idea; a verb tells what happens or what is; and the subject is who or what does the verb.',
        ],
      },
      {
        heading: 'Nouns: one, many, and owning',
        body: [
          'A singular noun means one (bridge); a plural noun means more than one (bridges). Most plurals add -s or -es (box, boxes), but some change instead: child, children; person, people; phenomenon, phenomena. A group named as one unit, such as a team, a company, or a committee, is singular even though it has many members.',
          'A possessive shows that something belongs to the noun, using an apostrophe (\'): "the bridge\'s paint" means the paint of the bridge. Ask whether the word owns the noun right after it.',
        ],
        list: [
          'One owner: add \'s. The bridge\'s paint (one bridge).',
          'Several owners ending in s: add only \'. The bridges\' paint (several bridges).',
          'Several owners not ending in s: add \'s. The children\'s books.',
          'Owns nothing: a plain plural, no apostrophe. The bridges were painted.',
        ],
      },
      {
        heading: 'Pronouns and antecedents',
        body: [
          'A pronoun stands in for a noun so you do not repeat it: it, its, they, them, their, he, she, who, which. The noun it stands for is its antecedent. In "The museum raised its prices," the antecedent of its is museum.',
          'A pronoun must match its antecedent in number: a singular antecedent takes it and its, and a plural one takes they, them, and their. "The team won its game"; "the players won their games."',
          'Possessive pronouns never take an apostrophe: its, their, whose. With an apostrophe the word is a contraction, two words squeezed into one: it\'s means "it is" or "it has," they\'re means "they are," and who\'s means "who is." To check, say the long form. "The museum raised it is prices" makes no sense, so the answer is its.',
          'Pronouns also change form with their job, which is called case. Subject forms (he, she, they, who) do the verb; object forms (him, her, them, whom) receive the action or follow a preposition: "They thanked her."',
        ],
      },
      {
        heading: 'Words that describe',
        body: [
          'An adjective describes a noun: a steep hill; the hill is steep. An adverb describes a verb, an adjective, or another adverb, and often ends in -ly: she climbed slowly; a very steep hill.',
          'Any word or phrase that describes something is a modifier. A modifier should sit next to what it describes. An opening phrase describes whatever comes right after its comma: in "Tired from the climb, the hikers rested," the hikers were tired.',
        ],
      },
      {
        heading: 'Prepositional phrases',
        body: [
          'Recap from Boundaries: a preposition is a small word that shows place, time, or connection (in, on, of, at, with, from, under, during), and the noun after it is its object. A prepositional phrase is the preposition, its object, and any words describing that object: "of the old letters," "under the bridge," "in the lab."',
          'The key fact for the test: the noun inside a prepositional phrase is never the subject. In "The box of old letters sits in the attic," letters is inside "of old letters," so the subject is box. The next lesson uses this to match verbs to subjects.',
        ],
      },
    ],
    terms: [
      { term: 'singular and plural', meaning: 'Singular means one (bridge); plural means more than one (bridges).' },
      { term: 'possessive', meaning: 'The form that shows ownership: the bridge\'s paint, the bridges\' paint, its.' },
      { term: 'contraction', meaning: 'Two words squeezed into one with an apostrophe: it\'s (it is), they\'re (they are).' },
      { term: 'pronoun', meaning: 'A word that stands in for a noun: it, its, they, their, who.' },
      { term: 'antecedent', meaning: 'The noun a pronoun stands for. The pronoun must match it in number.' },
      { term: 'case', meaning: 'A pronoun\'s form for its job: subject forms (they, who) or object forms (them, whom).' },
      { term: 'adjective', meaning: 'A word that describes a noun: a steep hill.' },
      { term: 'adverb', meaning: 'A word that describes a verb, an adjective, or another adverb, often ending in -ly: climbed slowly.' },
      { term: 'modifier', meaning: 'Any word or phrase that describes something. It should sit next to what it describes.' },
      { term: 'prepositional phrase', meaning: 'A preposition plus its object, such as "of the old letters." Its noun is never the subject.' },
    ],
    examples: [
      { ok: true, text: 'The museum\'s two oldest paintings hang in the lobby.', note: 'One museum owns the paintings, so \'s. "Paintings" owns nothing, so it is a plain plural.' },
      { ok: false, text: 'The painting\'s hang in the lobby.', note: 'Nothing is owned here. The plural is "paintings," with no apostrophe.' },
      { ok: true, text: 'The company moved its offices downtown.', note: 'One company, so "its," and possessive pronouns take no apostrophe.' },
      { ok: false, text: 'The company moved their offices downtown.', note: 'A company is one group, so its pronoun is singular: "its."' },
    ],
    check: [
      {
        prompt: 'Both ______ engines failed during the test flight. Which choice correctly completes the sentence?',
        choices: ['rocket\'s', 'rockets\'', 'rockets', 'rockets\'s'],
        answer: 1,
        why: '"Both" means two rockets, and they own the engines, so you need the plural possessive: rockets\'. "Rocket\'s" is the possessive of just one rocket.',
      },
      {
        prompt: 'The committee published ______ report on Friday. Which choice correctly completes the sentence?',
        choices: ['their', 'it\'s', 'they\'re', 'its'],
        answer: 3,
        why: 'A committee is one group, so its pronoun is singular, and the possessive "its" has no apostrophe. "Their" tempts because a committee has many members, but the word "committee" is singular.',
      },
      {
        prompt: 'Which word in this sentence is a preposition? "The cat slept quietly under the old porch."',
        choices: ['under', 'slept', 'quietly', 'old'],
        answer: 0,
        why: '"Under" shows place and is followed by its object, "the old porch." "Quietly" is an adverb describing how the cat slept, and "old" is an adjective describing the porch.',
      },
      {
        prompt: 'The old maps in the library are fragile, so the librarians keep ______ in a locked room. Which choice correctly completes the sentence?',
        choices: ['it', 'they', 'them', 'its'],
        answer: 2,
        why: 'The antecedent is "maps," which is plural, and the pronoun receives the action of "keep," so the object form "them" fits. "It" would match "library," the nearer noun, but the library is not what gets locked away.',
      },
    ],
  },
  {
    id: 'b-fss-verbs',
    kind: 'basics',
    section: 'rw',
    domain: 'Standard English Conventions',
    skill: 'Form, Structure, and Sense',
    title: 'Verbs: agreement and tense',
    idea: 'A verb has to match its subject and fit the time the text sets. After this lesson you can find the real subject behind a phrase, choose a singular or plural verb, keep tenses consistent, and tell a complete verb from an -ing word alone.',
    sections: [
      {
        heading: 'Singular and plural verbs',
        body: [
          'Recap: the subject is who or what does the verb. A verb must agree with its subject: a singular subject takes a singular verb, and a plural subject takes a plural verb. This is called subject-verb agreement.',
          'For something happening now, the present tense, the singular verb is the one ending in -s: "The bird sings"; "the birds sing." It looks backward, since plural nouns gain an -s while plural verbs drop it. A few common verbs change more: one thing is, has, or was; several things are, have, or were.',
          'Two subjects joined by and make a plural subject: "The bird and the bat are active at dusk." A group noun such as team or committee is singular: "The team is ready."',
        ],
      },
      {
        heading: 'Finding the real subject',
        body: [
          'The test hides the subject by putting words between it and the verb, so the noun nearest the verb is often not the subject.',
          'Find the verb and ask "who or what does this?" Then cross out what sits between the subject and the verb: prepositional phrases ("of the old letters"), extra information set off by commas or dashes, and describing clauses that start with which, who, or that.',
          '"The box of old letters ______ in the attic." Cross out "of old letters" and you have "The box ______ in the attic." The subject is box, which is singular, so the verb is sits, not sit. In "One of the paintings has a crack," the subject is one, not paintings.',
        ],
      },
      {
        heading: 'Tense: when it happens',
        body: [
          'Tense is the time a verb shows. Past: the river flooded; the river was high. Present: the river floods; the river is high. Future: the river will flood.',
          'A helping verb, such as has, have, had, is, was, or will, teams up with a main verb. The past participle is the form of the main verb that follows has, have, or had. For most verbs it matches the past form (walked, finished), but some have their own: written, begun, taken, gone, seen.',
          '"Has" or "have" plus a past participle links the past to now. Often it is something that began earlier and continues: "She has lived here since 2010." It can also be a finished event that still matters now: "The team has won three titles." "Had" plus a past participle says something finished before another past event: "By the time we arrived, the show had ended."',
          'Keep the tense the text sets. If the sentences around the blank tell about the past, the blank is past too, unless a time word such as now or since then shows the time really changes.',
        ],
      },
      {
        heading: 'Complete verbs versus -ing words',
        body: [
          'Every sentence needs a complete verb, also called a finite verb: one that works with its subject and shows tense, such as opens, opened, will open, or is opening.',
          'An -ing form alone (opening) and a "to" form (to open) are not complete verbs. "The new library, opening in May." is a fragment, words punctuated as a sentence that are not one, and so is "The new library to open in May." Give the subject a complete verb ("The new library opens in May") or add a helping verb ("is opening in May").',
          'Forms also matter in lists. Items in a list or pair should share one form, such as "to plant, to water, and to harvest." This is called parallel structure.',
        ],
      },
    ],
    terms: [
      { term: 'subject-verb agreement', meaning: 'A singular subject takes a singular verb (the bird sings); a plural subject takes a plural verb (the birds sing).' },
      { term: 'tense', meaning: 'The time a verb shows: past (flooded), present (floods), future (will flood).' },
      { term: 'helping verb', meaning: 'A short verb such as has, had, is, or will that teams up with a main verb: has finished, is opening.' },
      { term: 'past participle', meaning: 'The verb form used after has, have, or had: walked, written, begun.' },
      { term: 'complete verb', meaning: 'A verb that works with its subject and shows tense (opens, opened). Also called a finite verb. Every sentence needs one.' },
      { term: '-ing form', meaning: 'A verb form such as opening. Without a helping verb, it cannot be a sentence\'s main verb.' },
      { term: '"to" form', meaning: 'A verb form such as to open. It can never be a sentence\'s main verb.' },
      { term: 'parallel structure', meaning: 'Items in a list or pair written in the same form: to plant, to water, and to harvest.' },
    ],
    examples: [
      { ok: true, text: 'The box of old letters sits in the attic.', note: 'Cross out "of old letters": the subject is "box," singular, so "sits."' },
      { ok: false, text: 'The box of old letters sit in the attic.', note: '"Sit" agrees with "letters," but "letters" is inside a prepositional phrase and cannot be the subject.' },
      { ok: false, text: 'The night train to Lisbon, leaving every evening at ten.', note: '"Leaving" is an -ing form with no helping verb, so the sentence has no complete verb. It is a fragment.' },
      { ok: true, text: 'The night train to Lisbon leaves every evening at ten.', note: '"Leaves" is a complete verb, and it agrees with the singular subject "train."' },
    ],
    check: [
      {
        prompt: 'Today, the collection of old coins ______ kept in a locked case. Which choice correctly completes the sentence?',
        choices: ['are', 'were', 'being', 'is'],
        answer: 3,
        why: 'Cross out "of old coins" and the subject is "collection," which is singular, so "is." "Are" matches "coins," the nearer noun, but "coins" sits inside a prepositional phrase.',
      },
      {
        prompt: 'One of the paintings in the hall ______ a small crack in its frame. Which choice correctly completes the sentence?',
        choices: ['have', 'has', 'having', 'are having'],
        answer: 1,
        why: 'The subject is "one," which is singular, so "has." "Have" agrees with "paintings," but that word sits inside "of the paintings" and is not the subject.',
      },
      {
        prompt: 'In 1907, the village ______ its first public library. On opening day, readers lined up for hours to borrow books. Which choice correctly completes the text?',
        choices: ['opened', 'opens', 'will open', 'opening'],
        answer: 0,
        why: '"In 1907" and "lined up" place the events in the past, so the verb is past: "opened." "Opens" is a complete verb, but it breaks the text\'s past time frame.',
      },
      {
        prompt: 'The new bus route, which connects the north side to the hospital, ______ in March. Which choice correctly completes the sentence?',
        choices: ['starting', 'to start', 'started', 'having started'],
        answer: 2,
        why: 'The subject "route" needs a complete verb, and "started" is the only one. "Starting" feels like a verb, but an -ing form without a helping verb leaves the sentence a fragment.',
      },
    ],
  },

  /* ------------------------------------------------------------ Transitions */
  {
    id: 'b-trn-relations',
    kind: 'basics',
    section: 'rw',
    domain: 'Expression of Ideas',
    skill: 'Transitions',
    title: 'How ideas connect',
    idea: 'A transition tells the reader how a sentence relates to the one before it. After this lesson you can name the common relationships, recognize the signal words for each, and choose a transition by saying the relationship in plain words first.',
    sections: [
      {
        heading: 'What Transitions questions look like',
        body: [
          'A Transitions question shows a short text with a blank, usually at the start of a sentence, and asks which choice "completes the text with the most logical transition." The choices are words or phrases such as However, For example, and As a result. All four are correct English; only one says how the ideas really relate.',
          'Two recaps. From Words in Context: clue words such as but and although show which way a text turns, and a transition is that kind of clue. From Boundaries: a transition word cannot join two sentences with only a comma, so the punctuation around the blank is already done for you. Here the question is only about meaning.',
        ],
      },
      {
        heading: 'The relationships and their signal words',
        body: ['A transition is a word or phrase that shows how two ideas connect. Most name one of these relationships. The plain word in quotation marks is a test you can say aloud.'],
        list: [
          'Contrast ("but"): the second idea goes against the first. However, by contrast (two different things side by side), on the other hand, instead (replaces something just ruled out).',
          'Concession, a kind of contrast ("even so"): the writer admits a point, then holds firm. Admitting: admittedly, granted, of course. Holding firm: still, even so, nevertheless, which say the point stands despite what came before.',
          'Cause and result ("so"): the second idea happens because of the first. As a result, therefore, consequently, thus, for this reason. "Otherwise" means "if that were not done."',
          'Addition ("and"): another point in the same direction. In addition, moreover, furthermore, also. "In fact" goes further, adding something stronger.',
          'Example ("for example"): the second sentence is one specific case of a general claim in the first. For example, for instance.',
          'Restatement ("in other words"): the same idea again, often more plainly, with no new facts. In other words, that is. "Specifically" is close: it narrows an idea to its exact details.',
          'Time or sequence ("then"): events in order. First, next, then, afterward (later), previously (earlier), meanwhile (at the same time), finally.',
          'Similarity ("likewise"): a second person or thing does or is the same as the first. Similarly, likewise, in the same way.',
        ],
      },
      {
        heading: 'The method',
        body: ['Decide the relationship before you look at the choices, so a fancy word cannot steer you.'],
        list: [
          'Cover the choices. Read the sentence before the blank and the sentence with the blank.',
          'Say how they relate in a plain word: but, even so, so, and, for example, in other words, then, or likewise.',
          'Pick the choice that names that same relationship.',
          'Check by reading the two sentences with your plain word in the blank. If "so" sounds wrong there, every result word is wrong too.',
        ],
      },
      {
        heading: 'The usual mistakes',
        body: [
          'Picking a word because it sounds formal. "Moreover" and "consequently" sound impressive, but each makes a claim about how the ideas relate, and a wrong claim is wrong however good it sounds.',
          'Mixing up close relationships. "Similarly" needs a second thing behaving like the first; another point about the same thing is addition. "For example" needs a general claim first; a separate point is not an example. "In other words" adds no new facts; if the second sentence adds some, it is not a restatement.',
        ],
      },
    ],
    terms: [
      { term: 'transition', meaning: 'A word or phrase that shows how two ideas connect, such as however or as a result.' },
      { term: 'contrast', meaning: 'The second idea goes against the first. Plain word: but.' },
      { term: 'concession', meaning: 'Admitting a point, then holding firm. Signals: admittedly, granted, even so, nevertheless.' },
      { term: 'cause and result', meaning: 'The second idea happens because of the first. Plain word: so.' },
      { term: 'addition', meaning: 'Another point in the same direction. Plain word: and.' },
      { term: 'example', meaning: 'One specific case of a general claim. Signals: for example, for instance.' },
      { term: 'restatement', meaning: 'The same idea said again in other words, with no new facts.' },
      { term: 'sequence', meaning: 'Events in time order. Signals: first, then, afterward, previously, meanwhile.' },
      { term: 'similarity', meaning: 'A second thing does or is the same as the first. Signals: similarly, likewise.' },
    ],
    examples: [
      {
        passage: 'City planners expected the new highway to bring more shoppers downtown. ______ the highway let drivers skip downtown entirely, and several shops closed within a year.',
        problem: 'Which choice completes the text with the most logical transition: Instead, For example, Similarly, or As a result?',
        steps: [
          'Cover the choices and read both sentences.',
          'The first sentence says what the planners expected. The second says what really happened, and it is the opposite.',
          'Plain word: "but." The real outcome replaces the expected one.',
          '"Instead" is the contrast word that replaces something ruled out. "As a result" would mean the planners\' hope caused the shops to close, which the text does not say.',
        ],
        answer: 'Instead,',
      },
      {
        passage: 'Many desert plants store water to survive long dry spells. ______ the barrel cactus holds water in its thick, ribbed stem.',
        problem: 'Which choice completes the text with the most logical transition: For example, However, In other words, or Afterward?',
        steps: [
          'The first sentence makes a general claim about many desert plants.',
          'The second names one plant that does exactly that.',
          'Plain words: "for example." The second sentence is one specific case of the general claim.',
          '"In other words" is tempting, but the second sentence adds new facts (a particular cactus and where it keeps water), so it is not a restatement.',
        ],
        answer: 'For example,',
      },
    ],
    check: [
      {
        prompt: 'The bakery\'s only oven broke on Friday morning. ______ the shop sold nothing but cold sandwiches that day. Which choice completes the text with the most logical transition?',
        choices: ['For example,', 'As a result,', 'Similarly,', 'By contrast,'],
        answer: 1,
        why: 'The broken oven is why the shop sold only cold food, so the plain word is "so": a result. "For example" would need the first sentence to be a general claim and the second one case of it.',
      },
      {
        prompt: 'Early critics called the novel slow and confusing. ______ it is now one of the most widely taught books in the country. Which choice completes the text with the most logical transition?',
        choices: ['Therefore,', 'In other words,', 'For instance,', 'Nevertheless,'],
        answer: 3,
        why: 'The novel became widely taught despite the early criticism, so the plain words are "even so." "Therefore" would mean the criticism caused its success, which reverses the logic.',
      },
      {
        prompt: 'Honeybees perform a dance that tells other bees where to find flowers. ______ some ants lay scent trails that lead their nestmates to food. Which choice completes the text with the most logical transition?',
        choices: ['Similarly,', 'Instead,', 'As a result,', 'For example,'],
        answer: 0,
        why: 'A second animal does the same job, guiding others to food, so the plain word is "likewise." "For example" would need the first sentence to make a general claim, but it describes honeybees only.',
      },
      {
        prompt: 'The crew first cleared the old roots from the empty lot. ______ they spread fresh soil and planted rows of seedlings. Which choice completes the text with the most logical transition?',
        choices: ['Previously,', 'However,', 'Afterward,', 'In other words,'],
        answer: 2,
        why: '"First" marks the clearing as the earlier step, so the planting came later: "afterward." "Previously" means "earlier," which flips the order of events.',
      },
    ],
  },

  /* --------------------------------------------------- Rhetorical Synthesis */
  {
    id: 'b-syn-notes',
    kind: 'basics',
    section: 'rw',
    domain: 'Expression of Ideas',
    skill: 'Rhetorical Synthesis',
    title: 'Writing from notes for a goal',
    idea: 'Rhetorical Synthesis questions give you a student\'s notes and a goal. After this lesson you know what the common goal words ask for, and you can pick the sentence that does the goal\'s job instead of one that is merely true.',
    sections: [
      {
        heading: 'What these questions look like',
        body: [
          'You see a bulleted list of notes a student took while researching a topic, often a person, a discovery, or a study. The question then states a goal, such as "The student wants to explain why the dam was built," and asks which choice "most effectively uses relevant information from the notes to accomplish this goal."',
          'Each choice is one sentence built from the notes, and usually every choice is accurate. The question does not test the facts. It tests whether the sentence does the job the goal names.',
          'Recap from Text Structure and Purpose: there you named what a text does with a verb such as explain or compare. Here the goal hands you that verb, and you pick the sentence that does it.',
        ],
      },
      {
        heading: 'What the goal words ask for',
        body: ['Find the goal\'s verb and what it applies to. Then ask what a sentence must contain to do that job.'],
        list: [
          'Explain why or how: give a reason or a process, often with because, to, or by. A sentence that only says what happened does not explain.',
          'Emphasize: make one point the center of the sentence. Emphasizing a finding means stating the finding itself.',
          'Introduce: present someone or something to readers for the first time. Name it and say briefly who or what it is.',
          'Present or describe: state exactly the thing named, such as a study\'s aim, its method, or a finding, and not something else in its place.',
          'Compare: name both things and say how they relate on the feature named, such as which is older or larger. Emphasize a similarity: say how they are alike.',
          'Contrast, or emphasize a difference: name both things and say how they differ on the feature named. Emphasize an advantage: say what one does better than the other.',
          'For an audience unfamiliar with a topic: name the thing and explain it in a few words. For a familiar audience: skip the basics and give the specific detail.',
        ],
      },
      {
        heading: 'Words about studies',
        body: [
          'Many notes describe a study, and goals often name one part of it. The aim is what the researchers set out to learn. The method is how they did it: what they measured, recorded, or compared. The findings, or results, are what they found. A conclusion is what they think the findings mean.',
          'A goal that asks for the method is not met by a sentence about the findings, even when the findings are the most interesting fact in the notes.',
        ],
      },
      {
        heading: 'True is not enough',
        body: [
          'The wrong choices are usually true; they just do a different job. One describes when the goal says explain. One gives facts about only one thing when the goal says compare two. One uses a term without explaining it when the audience is unfamiliar.',
          'So check each choice against the goal, not against the notes: does this sentence do that exact job? If not, it is wrong, however accurate or interesting it is. Do not add outside knowledge either; the right answer uses only the notes.',
        ],
      },
    ],
    terms: [
      { term: 'goal', meaning: 'The job the student wants the sentence to do, stated in the question: "The student wants to ..."' },
      { term: 'explain', meaning: 'Give a reason (why) or a process (how), not just what happened.' },
      { term: 'emphasize', meaning: 'Make one point the center of the sentence.' },
      { term: 'introduce', meaning: 'Present someone or something for the first time: name it and say who or what it is.' },
      { term: 'compare', meaning: 'Set two things side by side on one feature and say how they relate: alike, or which is older, larger, or faster.' },
      { term: 'contrast', meaning: 'Name two things and say how they differ.' },
      { term: 'unfamiliar audience', meaning: 'Readers who do not know the topic. They need a key term named and explained.' },
      { term: 'aim', meaning: 'What a study set out to learn.' },
      { term: 'method', meaning: 'How a study was done: what was measured, recorded, or compared.' },
      { term: 'findings', meaning: 'What a study found. Also called results.' },
    ],
    examples: [
      {
        passage: 'While researching a topic, a student has taken the following notes:\n- Marisol Vega is a sculptor who builds large animal figures.\n- She makes them from scrap metal.\n- Her sculpture Heron (2019) stands 12 feet tall.\n- Heron is made from old bicycle parts.\n- Vega uses scrap to show that thrown-away objects can become beautiful.',
        problem: 'The student wants to explain why Vega works with scrap metal. What sentence does that?',
        steps: [
          'Find the goal\'s verb: explain why. The sentence must give Vega\'s reason for using scrap.',
          'Find the reason in the notes. Only the last note gives one: to show that thrown-away objects can become beautiful.',
          'Test a tempting sentence: "Vega\'s Heron, made from old bicycle parts, stands 12 feet tall." Every word is true, but it describes one sculpture and gives no reason. Wrong job.',
          'Test another: "Vega makes large animal figures from scrap metal." True, and it says what she uses, but not why.',
          'The right sentence joins the material and the reason.',
        ],
        answer: '"Vega builds her animal figures from scrap metal to show that thrown-away objects can become beautiful."',
      },
    ],
    check: [
      {
        passage: 'While researching a topic, a student has taken the following notes:\n- The Alder Street Bridge and the Pine Street Bridge both cross the Willow River.\n- The Alder Street Bridge opened in 1902.\n- It is made of stone.\n- The Pine Street Bridge opened in 1975.\n- It is made of steel.',
        prompt: 'The student wants to contrast the materials of the two bridges. Which choice most effectively uses relevant information from the notes to accomplish this goal?',
        choices: [
          'The Alder Street Bridge is made of stone, while the Pine Street Bridge is made of steel.',
          'The Alder Street Bridge and the Pine Street Bridge both cross the Willow River.',
          'The Pine Street Bridge, which opened in 1975, is made of steel.',
          'The Alder Street Bridge opened in 1902, and the Pine Street Bridge opened in 1975.',
        ],
        answer: 0,
        why: 'The goal names both bridges and one feature, their material, and only this sentence sets the two materials side by side. The sentence with the dates contrasts the bridges too, but on age, a feature the goal did not ask about.',
      },
      {
        passage: 'While researching a topic, a student has taken the following notes:\n- A tide pool is a pocket of seawater left among rocks when the tide goes out.\n- Tide pools are home to sea stars, crabs, and snails.\n- In 2021, biologist Ana Ruiz studied tide pools on a rocky coast.\n- She found that pools lower on the shore held more kinds of animals.',
        prompt: 'The student wants to present Ruiz\'s finding to an audience unfamiliar with tide pools. Which choice most effectively uses relevant information from the notes to accomplish this goal?',
        choices: [
          'In 2021, biologist Ana Ruiz found that tide pools lower on the shore held more kinds of animals.',
          'Tide pools, pockets of seawater left among rocks when the tide goes out, are home to sea stars, crabs, and snails.',
          'In 2021, biologist Ana Ruiz studied tide pools on a rocky coast.',
          'Biologist Ana Ruiz studied tide pools, pockets of seawater left among rocks when the tide goes out, and found that pools lower on the shore held more kinds of animals.',
        ],
        answer: 3,
        why: 'Readers who do not know tide pools need the term explained, and the goal asks for the finding; only this sentence does both. The sentence that states the finding alone is tempting, but it leaves "tide pools" unexplained for readers who have never heard of them.',
      },
      {
        passage: 'While researching a topic, a student has taken the following notes:\n- In 1931, the town of Elmford built a dam on the Silver River.\n- Before the dam, the river flooded the town almost every spring.\n- The town built the dam to stop those floods.\n- The lake behind the dam is now used for swimming and boating.',
        prompt: 'The student wants to explain why Elmford built the dam. Which choice most effectively uses relevant information from the notes to accomplish this goal?',
        choices: [
          'In 1931, the town of Elmford built a dam across the Silver River.',
          'The lake behind the dam that Elmford built on the Silver River is now used for swimming and boating.',
          'Elmford built a dam on the Silver River in 1931 to stop the floods that hit the town almost every spring.',
          'Before 1931, the Silver River flooded the town of Elmford almost every spring.',
        ],
        answer: 2,
        why: 'To explain why, a sentence needs the dam and the reason for it, and only this one has both: "to stop the floods." The sentence about the spring floods gives background but never mentions the dam, so it does not say why the dam was built.',
      },
      {
        passage: 'While researching a topic, a student has taken the following notes:\n- In 2023, a team of researchers studied how city noise affects songbirds.\n- They recorded the songs of robins in a busy city park and in a quiet forest.\n- Robins in the park sang at a higher pitch than robins in the forest.\n- The researchers think the park robins sing higher to be heard over traffic.',
        prompt: 'The student wants to describe the researchers\' method. Which choice most effectively uses relevant information from the notes to accomplish this goal?',
        choices: [
          'Robins recorded in a busy city park sang at a higher pitch than the robins recorded in a quiet forest.',
          'To learn how city noise affects songbirds, researchers recorded the songs of robins in a busy city park and in a quiet forest.',
          'In 2023, a team of researchers set out to learn how city noise affects songbirds such as robins.',
          'The researchers think the robins in the city park sing at a higher pitch so they can be heard over traffic.',
        ],
        answer: 1,
        why: 'The method is how the study was done, and only this sentence says what the researchers did: recorded robins in two places. The pitch sentence tempts because it is the study\'s main finding, but a finding is what they learned, not how.',
      },
    ],
  },
];
