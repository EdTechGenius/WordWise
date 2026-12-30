/*
 * sentencebuilder.js – the content and rules for Sentence Builder.
 *
 * Every part of a sentence has a colour, a shape and a label (colour is never
 * the only clue). Each unit has one or more patterns: a row of slots, and the
 * words that can go in each slot.
 *
 * An option can have:
 *   need:  only show it when an earlier choice matches, e.g. ['dog', 'cat'].
 *          'a&b' means both must have been chosen.
 *   wrong: [{ if: [...], msg }] – it is shown, but if an earlier choice matches
 *          it is not accepted and the message explains why (a teaching moment).
 *   note:  a short explanation shown after it is chosen.
 *   part:  a different part from the slot's usual one.
 *   emoji: a picture clue for younger students.
 *
 * Works in the browser (window.SentenceBuilder) and in Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SentenceBuilder = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // feedback openers vary, so the same words don't appear every time
  const oneOf = (a) => a[Math.floor(Math.random() * a.length)];
  /** an opener for a wrong answer; `rest` is the message that follows, so it never says the same thing twice */
  function nopeLine(rest = '') {
    const r = String(rest).toLowerCase();
    return oneOf(['Not quite.', 'Nearly.', 'Have another look.', 'Try again.'].filter((o) => !(/try|again/.test(r) && o.startsWith('Try')) && !(/look/.test(r) && o.startsWith('Have'))));
  }
  /** an opener for a right answer */
  function yayLine() { return oneOf(['Yes!', 'That’s right.', 'Spot on!', 'Well spotted.']); }

  // ------------------------------------------------------------------ the key
  // shape: the CSS shape class. group: where it sits in the key.
  const PARTS = {
    noun: {
      name: 'noun', kid: 'a person, animal, place or thing', group: 'words', shape: 'rect', colour: 'noun',
      shapeName: 'square box', shapeWhy: 'Nouns are solid things, like a box you could hold.',
      explain: 'A noun names a person, animal, place, thing or idea.',
      example: [['The', 'determiner'], ['dog', 'noun'], ['chased', 'verb'], ['the', 'determiner'], ['ball', 'noun'], ['.', 'punct']],
      test: 'Can you put ‘the’ or ‘a’ in front of it?',
    },
    propernoun: {
      name: 'proper noun', kid: 'the name of one person, place or thing', group: 'words', shape: 'double', colour: 'propernoun',
      shapeName: 'box with a double line', shapeWhy: 'A proper noun names one particular person or place, so it gets an extra line.',
      explain: 'A proper noun is the name of a particular person, place, day or month. It always starts with a capital letter.',
      example: [['Ben', 'propernoun'], ['lives', 'verb'], ['in', 'preposition'], ['London', 'propernoun'], ['.', 'punct']],
      test: 'Is it someone’s or something’s own name? Does it need a capital letter?',
    },
    pronoun: {
      name: 'pronoun', kid: 'takes the place of a noun', group: 'words', shape: 'pill', colour: 'pronoun',
      shapeName: 'rounded pill', shapeWhy: 'A pronoun takes the place of a noun, so its box has smooth ends instead of corners.',
      explain: 'A pronoun stands in for a noun so we don’t have to keep repeating it, e.g. I, you, he, she, it, we, they.',
      example: [['Mia', 'propernoun'], ['smiled', 'verb'], ['because', 'conjs'], ['she', 'pronoun'], ['was', 'verb'], ['happy', 'adjective'], ['.', 'punct']],
      test: 'Could you swap it for a name or a noun?',
    },
    determiner: {
      name: 'determiner', kid: 'tells us which one, whose or how many', group: 'words', shape: 'tab', colour: 'determiner',
      shapeName: 'box with cut corners', shapeWhy: 'A determiner sits in front of a noun, like a label tab on a folder.',
      explain: 'A determiner comes before a noun and tells us which one or how many, e.g. the, a, an, my, some, two.',
      example: [['A', 'determiner'], ['cat', 'noun'], ['ate', 'verb'], ['my', 'determiner'], ['sandwich', 'noun'], ['.', 'punct']],
      test: 'Does it come just before a noun (or before an adjective and a noun)?',
    },
    adjective: {
      name: 'adjective', kid: 'tells us more about a noun', group: 'words', shape: 'leaf', colour: 'adjective',
      shapeName: 'leaf shape', shapeWhy: 'Adjectives decorate nouns, like leaves on a tree.',
      explain: 'An adjective describes a noun: what it looks, sounds, feels or seems like.',
      example: [['The', 'determiner'], ['fluffy', 'adjective'], ['kitten', 'noun'], ['slept', 'verb'], ['.', 'punct']],
      test: 'Does it tell you more about a noun? Can you put ‘very’ in front of it?',
    },
    verb: {
      name: 'verb', kid: 'what someone or something does or is', group: 'words', shape: 'arrow', colour: 'verb',
      shapeName: 'arrow', shapeWhy: 'Verbs show the action: the arrow moves the sentence forward.',
      explain: 'A verb tells us what someone or something does or is. Every sentence needs one. A command starts with an imperative verb, such as stop or listen.',
      example: [['The', 'determiner'], ['frog', 'noun'], ['jumped', 'verb'], ['.', 'punct']],
      test: 'Can you put ‘I’, ‘he’ or ‘they’ in front of it? Can you change it to the past or present?',
    },
    aux: {
      name: 'auxiliary verb', kid: 'works with the main verb', group: 'words', shape: 'notch', colour: 'verb',
      shapeName: 'arrow with a notch', shapeWhy: 'An auxiliary verb is a small arrow that pushes the main verb along.',
      explain: 'An auxiliary verb works with the main verb, e.g. is, are, was, were, did, does. ‘Was running’ and ‘is singing’ use auxiliary verbs.',
      example: [['The', 'determiner'], ['birds', 'noun'], ['were', 'aux'], ['singing', 'verb'], ['.', 'punct']],
      test: 'Does it come just before another verb and help it?',
    },
    adverb: {
      name: 'adverb', kid: 'how, when or where word', group: 'words', shape: 'hex', colour: 'adverb',
      shapeName: 'pointed at both ends', shapeWhy: 'Adverbs point to the verb and tell us more about it.',
      explain: 'An adverb tells us more about a verb: how, when, where or how often something happens. Many end in -ly.',
      example: [['The', 'determiner'], ['lion', 'noun'], ['roared', 'verb'], ['loudly', 'adverb'], ['.', 'punct']],
      test: 'Does it answer how? when? or where? about the verb?',
    },
    preposition: {
      name: 'preposition', kid: 'often shows where or when', group: 'words', shape: 'banner', colour: 'preposition',
      shapeName: 'banner with notched ends', shapeWhy: 'Prepositions show position: where things are in relation to each other.',
      explain: 'A preposition shows where something is or when something happens, e.g. in, on, under, near, before, after.',
      example: [['The', 'determiner'], ['cat', 'noun'], ['hid', 'verb'], ['under', 'preposition'], ['the', 'determiner'], ['bed', 'noun'], ['.', 'punct']],
      test: 'Does it tell you where or when, before a noun?',
    },
    conjc: {
      name: 'co-ordinating conjunction', kid: 'joins two equal parts: and, but, or', group: 'words', shape: 'para', colour: 'conjunction',
      shapeName: 'slanted box', shapeWhy: 'It is a bridge that joins two equal ideas side by side.',
      explain: 'A co-ordinating conjunction joins two words, phrases or main clauses that are equally important: and, but, or.',
      example: [['I', 'pronoun'], ['like', 'verb'], ['cats', 'noun'], ['but', 'conjc'], ['I', 'pronoun'], ['love', 'verb'], ['dogs', 'noun'], ['.', 'punct']],
      test: 'Is it ‘and’, ‘but’ or ‘or’, joining two ideas?',
    },
    conjs: {
      name: 'subordinating conjunction', kid: 'starts a subordinate clause: when, if, that, because', group: 'words', shape: 'trap', colour: 'conjunction',
      shapeName: 'box with a wide base', shapeWhy: 'It starts an extra part of the sentence that leans on the main clause.',
      explain: 'A subordinating conjunction starts a subordinate clause: an extra part of the sentence that gives more information, e.g. when, if, that, because.',
      example: [['We', 'pronoun'], ['stayed', 'verb'], ['inside', 'adverb'], ['because', 'conjs'], ['it', 'pronoun'], ['rained', 'verb'], ['.', 'punct']],
      test: 'Does it start a part of the sentence that could not make sense on its own?',
    },
    qword: {
      name: 'question word', kid: 'who, what, where, when, why or how', group: 'words', shape: 'arch', colour: 'interjection',
      shapeName: 'arch', shapeWhy: 'Question words open a question, like a doorway.',
      explain: 'Question words start questions: who, what, where, when, why, how.',
      example: [['Where', 'qword'], ['did', 'aux'], ['the', 'determiner'], ['cat', 'noun'], ['hide', 'verb'], ['?', 'punct']],
      test: 'Does the sentence ask something and end with a question mark?',
    },
    starter: {
      name: 'exclamation starter', kid: 'What… ! or How… !', group: 'words', shape: 'arch', colour: 'adverb',
      shapeName: 'arch', shapeWhy: 'It opens the sentence, like a doorway. It works just like a question word, but this sentence shows surprise instead of asking.',
      explain: 'In Year 2, an exclamation sentence starts with ‘What’ or ‘How’, has a verb, and ends with an exclamation mark, e.g. How fast the cheetah ran!',
      example: [['How', 'starter'], ['fast', 'adverb'], ['the', 'determiner'], ['cheetah', 'noun'], ['ran', 'verb'], ['!', 'punct']],
      test: 'Does the sentence start with ‘What’ or ‘How’ and show surprise or strong feeling?',
    },
    time: {
      name: 'time words', kid: 'when it happens', group: 'groups', shape: 'flag', colour: 'adverb',
      shapeName: 'flag', shapeWhy: 'Time words are like a flag that marks when something happens.',
      explain: 'Time words and phrases tell us when something happens, e.g. yesterday, every day, last week. They help us choose the right tense.',
      example: [['Yesterday', 'time'], [',', 'punct'], ['Ben', 'propernoun'], ['walked', 'verb'], ['home', 'adverb'], ['.', 'punct']],
      test: 'Does it answer the question ‘when?’',
    },
    nounphrase: {
      name: 'noun phrase', kid: 'a group of words about a noun', group: 'groups', shape: 'phrase', colour: 'noun',
      shapeName: 'dashed box', shapeWhy: 'A dashed box holds a group of words (a phrase).',
      explain: 'A noun phrase is a group of words built around a noun, e.g. a hat, some boots, the tiny mouse in the barn. An expanded noun phrase adds adjectives and other details.',
      example: [['I', 'pronoun'], ['packed', 'verb'], ['a warm hat', 'nounphrase'], ['.', 'punct']],
      test: 'Is there a noun at the heart of the group of words?',
    },
    prepphrase: {
      name: 'preposition phrase', kid: 'where or when: extra detail', group: 'groups', shape: 'phrase', colour: 'preposition',
      shapeName: 'dashed box', shapeWhy: 'A dashed box holds a group of words (a phrase).',
      explain: 'A preposition phrase starts with a preposition and adds extra detail about where or when, e.g. in the park, to school, under the bridge.',
      example: [['Ben', 'propernoun'], ['walked', 'verb'], ['to school', 'prepphrase'], ['.', 'punct']],
      test: 'Does it start with a preposition such as in, on, to or under?',
    },
    mainclause: {
      name: 'main clause', kid: 'makes sense on its own', group: 'groups', shape: 'clause', colour: 'main',
      shapeName: 'wide box with a thick line under it', shapeWhy: 'The main clause is the strong base of the sentence.',
      explain: 'A main clause has a subject and a verb and makes sense on its own, e.g. I wore my coat.',
      example: [['I wore my coat', 'mainclause'], ['because', 'conjs'], ['it was cold', 'subclause'], ['.', 'punct']],
      test: 'Would it make sense as a sentence on its own?',
    },
    subclause: {
      name: 'subordinate clause', kid: 'needs the main clause', group: 'groups', shape: 'subclause', colour: 'sub',
      shapeName: 'wide box with a dotted outline', shapeWhy: 'The dotted line shows it cannot stand on its own.',
      explain: 'A subordinate clause starts with a subordinating conjunction (when, if, that, because…). It adds information but does not make sense on its own.',
      example: [['When the bell rang', 'subclause'], [',', 'punct'], ['we lined up', 'mainclause'], ['.', 'punct']],
      test: 'Does it start with when, if, that or because? Does it need the rest of the sentence to make sense?',
    },
    fronted: {
      name: 'fronted adverbial', kid: 'when, where, how, how often or how likely', group: 'groups', shape: 'flag', colour: 'paren',
      shapeName: 'flag', shapeWhy: 'Like a flag at the front, it starts the sentence and is followed by a comma.',
      explain: 'A fronted adverbial is a word, phrase or clause at the start of a sentence. It tells us when, where, how, how often or how likely the action is. A comma comes after it.',
      example: [['In the distance', 'fronted'], [',', 'punct'], ['a lonely wolf howled', 'mainclause'], ['.', 'punct']],
      test: 'Is it at the start, before the main clause? Could you move it to the end of the sentence?',
    },
    stagedir: {
      name: 'stage direction', kid: 'how to say or do it', group: 'groups', shape: 'paren', colour: 'stage',
      shapeName: 'box with curved sides, like brackets', shapeWhy: 'Stage directions always go inside brackets.',
      explain: 'In a playscript, a stage direction tells the actor how to say a line or what to do. It goes in brackets and is written in the present tense.',
      example: [['Jack', 'propernoun'], [':', 'punct'], ['(', 'punct'], ['whispering', 'stagedir'], [')', 'punct'], ['Where am I', 'speech'], ['?', 'punct']],
      test: 'Is it an instruction to the actor, in brackets, in the present tense?',
    },
    contraction: {
      name: 'contraction', kid: 'two words squeezed into one', group: 'words', shape: 'pinch', colour: 'contract',
      shapeName: 'pinched box', shapeWhy: 'Two words are pinched together into one, with an apostrophe where letters are missing.',
      explain: 'A contraction joins two words and leaves out some letters. An apostrophe shows where the letters were: we are → we’re, do not → don’t, it is → it’s.',
      example: [['We’re', 'contraction'], ['going to the beach', 'mainclause'], ['.', 'punct']],
      test: 'Can you split it back into two words?',
    },
    modal: {
      name: 'modal verb', kid: 'how likely it is', group: 'words', shape: 'octa', colour: 'verb',
      shapeName: 'octagon, like a dial', shapeWhy: 'Like a dial, a modal verb turns up or down how likely something is.',
      explain: 'A modal verb helps the main verb and shows how likely or necessary something is: will, must, should, might, could, may, can, would.',
      example: [['It', 'subject'], ['might', 'modal'], ['rain later', 'verb'], ['.', 'punct']],
      test: 'Does it change how certain the sentence sounds?',
    },
    subject: {
      name: 'subject', kid: 'who or what the sentence is about', group: 'groups', shape: 'subj', colour: 'noun',
      shapeName: 'box with a thick line on the left', shapeWhy: 'The subject usually comes first, so its thick line is at the start.',
      explain: 'The subject is who or what does the verb in an active sentence (The fox chased…), or has the action done to it in a passive one (The hens were chased…).',
      example: [['The fox', 'subject'], ['chased', 'verb'], ['the hens', 'object'], ['.', 'punct']],
      test: 'Ask “who or what?” before the verb.',
    },
    object: {
      name: 'object', kid: 'who or what the action is done to', group: 'groups', shape: 'obj', colour: 'noun',
      shapeName: 'box with a thick line on the right', shapeWhy: 'The object usually comes after the verb, so its thick line is at the end.',
      explain: 'The object is who or what the action is done to in an active sentence. In the passive voice, the object becomes the subject.',
      example: [['The fox', 'subject'], ['chased', 'verb'], ['the hens', 'object'], ['.', 'punct']],
      test: 'Ask “who or what?” after the verb: chased what? The hens.',
    },
    relpron: {
      name: 'relative pronoun', kid: 'who, which, whose, where, when, that', group: 'words', shape: 'tagl', colour: 'pronoun',
      shapeName: 'box pointing back', shapeWhy: 'A relative pronoun points back to the noun it tells us more about.',
      explain: 'A relative pronoun starts a relative clause and links it to a noun: who (people), whom (a person who has something done to them, formal), which (things and animals), whose (belonging), where (places), when (times), that (people or things, without commas).',
      example: [['My grandad', 'mainclause'], [',', 'punct'], ['who', 'relpron'], ['was born in Jamaica', 'relclause'], [',', 'punct'], ['tells amazing stories', 'mainclause'], ['.', 'punct']],
      test: 'Does it come straight after a noun and start extra information about that noun?',
    },
    relclause: {
      name: 'relative clause', kid: 'extra detail about a noun', group: 'groups', shape: 'subclause', colour: 'rel',
      shapeName: 'dotted box', shapeWhy: 'A relative clause is a kind of subordinate clause. The dotted line shows it can’t stand on its own.',
      explain: 'A relative clause gives more information about a noun. It starts with a relative pronoun. If the information is extra (not needed to know which one), it goes between commas.',
      example: [['I found the key', 'mainclause'], ['that', 'relpron'], ['opens the shed', 'relclause'], ['.', 'punct']],
      test: 'Does it start with who, which, whose, where, when or that, and describe the noun just before it?',
    },
    parenthesis: {
      name: 'parenthesis', kid: 'extra information', group: 'groups', shape: 'paren', colour: 'paren',
      shapeName: 'box with curved sides, like brackets', shapeWhy: 'The curved sides are like a pair of brackets holding the extra information.',
      explain: 'Parenthesis is a word or phrase added to a sentence that already makes sense. It is marked with a pair of commas, dashes or brackets. Take it out, and the sentence still works.',
      example: [['Mr Hughes', 'mainclause'], ['(', 'punct'], ['our head teacher', 'parenthesis'], [')', 'punct'], ['announced the winners', 'mainclause'], ['.', 'punct']],
      test: 'Cover it up. Does the sentence still make sense without it?',
    },
    speech: {
      name: 'spoken words', kid: 'exactly what is said', group: 'groups', shape: 'bubble', colour: 'speech',
      shapeName: 'speech bubble', shapeWhy: 'Spoken words go in a speech bubble, and in writing, inside inverted commas.',
      explain: 'Direct speech is the exact words someone says. They go inside inverted commas, and the punctuation at the end of the speech goes inside the inverted commas too.',
      example: [['“', 'punct'], ['Where is the map', 'speech'], ['?', 'punct'], ['”', 'punct'], ['asked the captain', 'reporting'], ['.', 'punct']],
      test: 'Are these the exact words someone said out loud?',
    },
    reporting: {
      name: 'reporting clause', kid: 'who spoke and how', group: 'groups', shape: 'clause', colour: 'report',
      shapeName: 'wide box with a thick line under it', shapeWhy: 'It is a clause that sits beside the speech and tells us who is talking.',
      explain: 'The reporting clause tells us who is speaking and how, e.g. asked the captain, Maya whispered. It can come before, after or in the middle of the speech.',
      example: [['Maya whispered', 'reporting'], [',', 'punct'], ['“', 'punct'], ['We need to leave now', 'speech'], ['.', 'punct'], ['”', 'punct']],
      test: 'Does it tell you who said it, using a verb like said, asked or whispered?',
    },
    linker: {
      name: 'linking adverbial', kid: 'joins ideas across sentences', group: 'groups', shape: 'roundr', colour: 'adverb',
      shapeName: 'box with a rounded end', shapeWhy: 'Its rounded end leads the reader on to the next idea, like a bridge.',
      explain: 'A linking adverbial (a connective) links a sentence or paragraph to the one before: However, On the other hand (contrast); Furthermore, In addition (adding); As a result, Therefore (cause and effect). It is followed by a comma.',
      example: [['Zoos protect rare animals', 'mainclause'], ['.', 'punct'], ['However', 'linker'], [',', 'punct'], ['some animals have little space', 'mainclause'], ['.', 'punct']],
      test: 'Does it link this idea to the one before, and could it start a new paragraph?',
    },
    punct: {
      name: 'punctuation', kid: 'helps us read', group: 'punct', shape: 'circle', colour: 'punct',
      shapeName: 'circle', shapeWhy: 'Punctuation marks are small, so they sit in a circle.',
      explain: 'Punctuation helps the reader. A full stop ends a statement, a question mark ends a question, an exclamation mark ends an exclamation, and commas separate items in a list.',
      example: [['Stop', 'verb'], ['!', 'punct']],
      test: 'Is it a mark rather than a word?',
    },
  };
  const PUNCT_NAMES = { '.': 'full stop', '?': 'question mark', '!': 'exclamation mark', ',': 'comma', ':': 'colon', ';': 'semi-colon', '–': 'dash', '…': 'ellipsis', '(': 'bracket', ')': 'bracket', '“': 'inverted commas', '”': 'inverted commas', '’s': 'apostrophe + s', '’': 'apostrophe' };
  const KEY_GROUPS = [
    ['words', 'Word classes', 'Each type of word has its own colour and shape. The label is always written underneath.'],
    ['groups', 'Groups of words', 'Phrases and clauses are groups of words. A dashed outline means a phrase.'],
    ['punct', 'Punctuation', 'Every punctuation mark sits in a circle.'],
  ];

  // ------------------------------------------------------------------ helpers for the content
  const o = (w, extra) => Object.assign({ w }, extra || {});
  const each = (words, extra) => words.map((w) => (typeof w === 'string' ? o(w, extra) : w));
  function punct(correct, why, others) {
    return ['.', '?', '!'].map((p) => {
      if (correct.includes(p)) return o(p, { note: (others && others[p]) || why });
      return o(p, { wrong: [{ if: ['*'], msg: (others && others[p]) || why }] });
    });
  }
  const PAST = ['Yesterday', 'Last week'];
  const PRESENT = ['Every day', 'On Saturdays'];
  function tensePair(present, past, need) {
    return [
      o(present, {
        need, tense: 'present',
        note: `‘${present}’ is in the present tense. It happens now, or again and again.`,
        wrong: [{ if: PAST, msg: `This already happened, so the verb needs to be in the past tense: ‘${past}’.` }],
      }),
      o(past, {
        need, tense: 'past',
        note: /ed$/.test(past) ? `‘${past}’ is in the past tense. It has already happened. Lots of past tense verbs end in -ed.`
          : `‘${past}’ is in the past tense. It has already happened. Some verbs change completely in the past: ${present} → ${past}.`,
        wrong: [{ if: PRESENT, msg: `This happens again and again, so the verb needs to be in the present tense: ‘${present}’.` }],
      }),
    ];
  }

  // ------------------------------------------------------------------ Year 2 units
  const Y2 = [
    {
      id: 'types', title: 'Statements, questions, exclamations and commands', short: 'Sentence types', icon: '❓', mats: ['sentencetypes2'],
      teach: [
        'A <strong>statement</strong> tells you something. It ends with a full stop.',
        'A <strong>question</strong> asks something. It often starts with a question word or an auxiliary verb, and ends with a question mark.',
        'An <strong>exclamation</strong> shows surprise or strong feeling. In Year 2 it starts with ‘What’ or ‘How’, has a verb, and ends with an exclamation mark.',
        'A <strong>command</strong> tells someone to do something. It starts with an <strong>imperative verb</strong> and ends with a full stop, or an exclamation mark if it is urgent.',
      ],
      patterns: [
        {
          id: 'statement', name: 'Statement', blurb: 'A statement tells the reader something.',
          slots: [
            { part: 'determiner', opts: each(['The', 'A', 'My']) },
            { part: 'noun', opts: [o('dog', { emoji: '🐶' }), o('cat', { emoji: '🐱' }), o('baby', { emoji: '👶' }), o('lion', { emoji: '🦁' }), o('bird', { emoji: '🐦' })] },
            { part: 'verb', opts: [o('barked', { need: ['dog'] }), o('purred', { need: ['cat'] }), o('giggled', { need: ['baby'] }), o('roared', { need: ['lion'] }), o('sang', { need: ['bird'] }), o('slept'), o('jumped', { need: ['dog', 'cat', 'lion'] })] },
            { part: 'adverb', opts: [o('loudly', { need: ['barked', 'roared', 'sang', 'giggled', 'purred'] }), o('quietly', { need: ['purred', 'slept', 'sang', 'giggled'] }),
              o('happily', { need: ['barked', 'purred', 'giggled', 'sang', 'jumped'] }), o('soundly', { need: ['slept'] }), o('high', { need: ['jumped'] })] },
            { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it is a statement. A statement ends with a full stop.') },
          ],
        },
        {
          id: 'question', name: 'Question', blurb: 'A question asks something and needs an answer.',
          slots: [
            { part: 'qword', opts: each(['Where', 'When', 'Why']) },
            { part: 'aux', opts: each(['did', 'does']) },
            { part: 'determiner', opts: each(['the', 'your']) },
            { part: 'noun', opts: [o('cat', { emoji: '🐱' }), o('dog', { emoji: '🐶' }), o('rabbit', { emoji: '🐰' }), o('owl', { emoji: '🦉' })] },
            { part: 'verb', opts: [o('hide'), o('sleep'), o('go'), o('dig', { need: ['dog', 'rabbit'] }), o('fly', { need: ['owl'] }), o('hoot', { need: ['owl'] })] },
            { part: 'punct', opts: punct(['?'], 'This sentence asks something, so it is a question. A question ends with a question mark.') },
          ],
        },
        {
          id: 'exclamation', name: 'Exclamation', blurb: 'An exclamation starts with ‘What’ or ‘How’ and shows surprise or strong feeling.',
          slots: [
            { part: 'starter', opts: [o('How')] },
            { part: 'adverb', opts: each(['fast', 'high', 'loudly', 'slowly']) },
            { part: 'determiner', opts: [o('the')] },
            { part: 'noun', opts: [o('cheetah', { emoji: '🐆', need: ['fast'] }), o('frog', { emoji: '🐸', need: ['high', 'loudly'] }), o('lion', { emoji: '🦁', need: ['loudly', 'fast'] }), o('snail', { emoji: '🐌', need: ['slowly'] }), o('kangaroo', { emoji: '🦘', need: ['high', 'fast'] })] },
            { part: 'verb', opts: [o('ran', { need: ['fast&cheetah', 'fast&lion'] }), o('jumped', { need: ['high&frog'] }), o('hopped', { need: ['high&kangaroo', 'fast&kangaroo'] }), o('croaked', { need: ['loudly&frog'] }), o('roared', { need: ['loudly&lion'] }), o('crawled', { need: ['slowly&snail'] })] },
            { part: 'punct', opts: punct(['!'], 'This sentence starts with ‘How’ and shows surprise, so it is an exclamation. An exclamation ends with an exclamation mark.', { '?': 'It starts with ‘How’, but it isn’t asking anything. It shows surprise. So it is an exclamation and needs an exclamation mark.' }) },
          ],
        },
        {
          id: 'command', name: 'Command', blurb: 'A command tells someone to do something. It starts with a command verb.',
          slots: [
            { part: 'verb', label: 'command verb', opts: each(['Close', 'Open', 'Wash', 'Tidy', 'Feed']) },
            { part: 'determiner', opts: each(['the', 'your']) },
            { part: 'noun', opts: [o('door', { emoji: '🚪', need: ['Close', 'Open'] }), o('window', { emoji: '🪟', need: ['Close', 'Open'] }), o('hands', { emoji: '🙌', need: ['Wash&your'] }), o('dishes', { emoji: '🍽️', need: ['Wash'] }), o('toys', { emoji: '🧸', need: ['Tidy'] }), o('fish', { emoji: '🐟', need: ['Feed'] })] },
            { part: 'adverb', opts: each(['quietly', 'carefully', 'now', 'gently']) },
            { part: 'punct', opts: punct(['.', '!'], 'A command ends with a full stop.', { '!': 'A command can end with an exclamation mark if it is urgent or said strongly.', '?': 'A command tells someone what to do. It isn’t asking. It ends with a full stop, or an exclamation mark if it is urgent.' }) },
          ],
        },
      ],
    },
    {
      id: 'enp', title: 'Expanded noun phrases', short: 'Expanded noun phrases', icon: '🔍',
      teach: [
        'A <strong>noun phrase</strong> is a group of words built around a noun: <em>the pilot</em>.',
        'We <strong>expand</strong> it by adding an adjective to describe the noun: <em>the friendly pilot</em>.',
        'We can add even more detail with a preposition phrase: <em>the tiny mouse in the barn</em>.',
        'Remember: use <strong>an</strong> before a word that starts with a vowel sound, as in <em>an enormous dragon</em>.',
      ],
      patterns: [
        {
          id: 'adj', name: 'Determiner + adjective + noun', blurb: 'The adjective describes the noun, so the reader can picture it.',
          brackets: [{ from: 0, to: 2, part: 'nounphrase', label: 'expanded noun phrase' }],
          slots: [
            { part: 'determiner', opts: each(['The', 'A', 'An', 'My']) },
            { part: 'adjective', opts: each(['friendly', 'tiny', 'brave', 'sleepy', 'shiny', 'enormous', 'old']) },
            { part: 'noun', opts: [
              o('pilot', { emoji: '🧑‍✈️', need: ['friendly', 'brave', 'sleepy', 'old'] }), o('robot', { emoji: '🤖', need: ['friendly', 'tiny', 'shiny', 'old', 'enormous'] }),
              o('dragon', { emoji: '🐉' }), o('owl', { emoji: '🦉', need: ['friendly', 'tiny', 'sleepy', 'old', 'enormous', 'brave'] }),
              o('kitten', { emoji: '🐱', need: ['friendly', 'tiny', 'brave', 'sleepy'] })] },
            { part: 'verb', opts: [o('waved', { need: ['pilot', 'robot'] }), o('beeped', { need: ['robot'] }), o('roared', { need: ['dragon'] }), o('hooted', { need: ['owl'] }), o('purred', { need: ['kitten'] }), o('slept'), o('flew', { need: ['pilot', 'dragon', 'owl'] })] },
            { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
          ],
        },
        {
          id: 'prep', name: '… + preposition phrase', blurb: 'The preposition phrase tells us where the noun is, adding even more detail.',
          brackets: [{ from: 0, to: 5, part: 'nounphrase', label: 'expanded noun phrase' }],
          slots: [
            { part: 'determiner', opts: each(['The', 'A', 'An']) },
            { part: 'adjective', opts: each(['tiny', 'grumpy', 'fluffy', 'old', 'enormous']) },
            { part: 'noun', opts: [o('mouse', { emoji: '🐭', need: ['tiny', 'fluffy', 'old', 'grumpy'] }), o('owl', { emoji: '🦉' }), o('troll', { emoji: '🧌', need: ['grumpy', 'old', 'enormous', 'tiny'] }), o('cat', { emoji: '🐱', need: ['tiny', 'grumpy', 'fluffy', 'old', 'enormous'] })] },
            { part: 'preposition', opts: each(['in', 'under', 'on', 'near']) },
            { part: 'determiner', opts: [o('the')] },
            { part: 'noun', opts: [o('barn', { need: ['in', 'near'] }), o('bridge', { need: ['under', 'on', 'near'] }), o('tree', { need: ['in', 'under', 'near'] }), o('roof', { need: ['on'] })] },
            { part: 'verb', opts: [o('squeaked', { need: ['mouse'] }), o('hooted', { need: ['owl'] }), o('growled', { need: ['troll'] }), o('miaowed', { need: ['cat'] }), o('slept'), o('waited')] },
            { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
          ],
        },
      ],
    },
    {
      id: 'coord', title: 'Co-ordinating conjunctions (and, or, but)', short: 'and, or, but', icon: '🔗', mats: ['fanboys2'],
      teach: [
        'A <strong>co-ordinating conjunction</strong> joins two main clauses to make one longer sentence.',
        '<strong>and</strong> adds another idea that goes with the first one.',
        '<strong>but</strong> shows a contrast. The second idea is different or surprising.',
        '<strong>or</strong> gives a choice.',
        'Both clauses make sense on their own. They are both main clauses.',
      ],
      patterns: [
        {
          id: 'join', name: 'Main clause + conjunction + main clause', blurb: 'Two main clauses joined by and, but or or.',
          slots: [
            { part: 'mainclause', opts: each(['I was hungry', 'It started to rain', 'We could play football', 'Mia likes apples', 'You can have juice']) },
            { part: 'conjc', opts: [
              o('and', { need: ['I was hungry', 'It started to rain', 'We could play football', 'Mia likes apples'], note: '‘and’ adds another idea that goes with the first one.' }),
              o('but', { need: ['I was hungry', 'It started to rain', 'We could play football', 'Mia likes apples'], note: '‘but’ shows a contrast: the second idea is different or surprising.' }),
              o('or', { need: ['We could play football', 'You can have juice'], note: '‘or’ gives a choice.' })] },
            { part: 'mainclause', opts: [
              o('I ate a big sandwich', { need: ['I was hungry&and'] }), o('there was no food left', { need: ['I was hungry&but'] }),
              o('we ran inside', { need: ['It started to rain&and'] }), o('we kept playing', { need: ['It started to rain&but'] }),
              o('Dad could join in', { need: ['We could play football&and'] }), o('the ball is flat', { need: ['We could play football&but'] }),
              o('we could go on the swings', { need: ['We could play football&or'] }),
              o('she loves bananas', { need: ['Mia likes apples&and'] }), o('she does not like pears', { need: ['Mia likes apples&but'] }),
              o('you can have milk', { need: ['You can have juice&or'] })] },
            { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
          ],
        },
      ],
    },
    {
      id: 'subord', title: 'Subordinating conjunctions (when, if, that, because)', short: 'when, if, that, because', icon: '🪝', mats: ['awhitebus2'],
      teach: [
        'A <strong>subordinating conjunction</strong> starts a <strong>subordinate clause</strong>: an extra part that gives more information but doesn’t make sense on its own.',
        '<strong>because</strong> gives a reason. <strong>when</strong> tells us when. <strong>if</strong> tells us what might happen. <strong>that</strong> adds more information, e.g. I hope that…',
        'The subordinate clause can go at the end, or at the start. If it goes at the start, put a comma before the main clause: <em>When the bell rang, we lined up.</em>',
      ],
      patterns: [
        {
          id: 'end', name: 'Main clause + subordinate clause', blurb: 'The subordinate clause comes second and adds information.',
          slots: [
            { part: 'mainclause', opts: each(['I wore my coat', 'We will go to the beach', 'Tom was sad', 'The dog barks', 'I hope', 'I know']) },
            { part: 'conjs', opts: [
              o('because', { need: ['I wore my coat', 'Tom was sad', 'The dog barks'], note: '‘because’ gives a reason.' }),
              o('when', { need: ['I wore my coat', 'We will go to the beach', 'Tom was sad', 'The dog barks'], note: '‘when’ tells us when something happens.' }),
              o('if', { need: ['We will go to the beach', 'The dog barks'], note: '‘if’ tells us what might happen: something that depends on something else.' }),
              o('that', { need: ['I hope', 'I know'], note: '‘that’ adds more information about what someone hopes, thinks or knows.' })] },
            { part: 'subclause', opts: [
              o('it was cold', { need: ['I wore my coat&because'] }), o('I went outside', { need: ['I wore my coat&when'] }),
              o('it is sunny', { need: ['We will go to the beach&if'] }), o('the holidays start', { need: ['We will go to the beach&when'] }),
              o('he lost his kite', { need: ['Tom was sad&because'] }), o('his best friend moved away', { need: ['Tom was sad&when'] }),
              o('the doorbell rings', { need: ['The dog barks&when'] }), o('it hears a noise', { need: ['The dog barks&if'] }), o('it is excited', { need: ['The dog barks&because'] }),
              o('you can come to my party', { need: ['I hope&that'] }), o('the moon goes around the Earth', { need: ['I know&that'] })] },
            { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
          ],
        },
        {
          id: 'start', name: 'Subordinate clause first', blurb: 'The subordinate clause comes first, so a comma goes before the main clause.',
          slots: [
            { part: 'conjs', opts: [o('When', { note: '‘When’ tells us when something happens.' }), o('If', { note: '‘If’ tells us what might happen.' }), o('Because', { note: '‘Because’ gives a reason.' })] },
            { part: 'subclause', opts: [o('the bell rang', { need: ['When'] }), o('it snowed', { need: ['When'] }), o('it rains', { need: ['If'] }), o('you are tired', { need: ['If'] }), o('it was cold', { need: ['Because'] }), o('we were late', { need: ['Because'] })] },
            { part: 'punct', label: 'comma', opts: [
              o(',', { note: 'The comma shows where the subordinate clause ends and the main clause begins.' }),
              o('.', { wrong: [{ if: ['*'], msg: 'The sentence isn’t finished yet. When a sentence starts with when, if or because, we use a comma before the main clause.' }] })] },
            { part: 'mainclause', opts: [o('we lined up', { need: ['the bell rang'] }), o('we built a snowman', { need: ['it snowed'] }), o('we will play inside', { need: ['it rains'] }), o('you should go to bed', { need: ['you are tired'] }), o('I wore my hat', { need: ['it was cold'] }), o('we ran to school', { need: ['we were late'] })] },
            { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
          ],
        },
      ],
    },
    {
      id: 'tense', title: 'Past and present tense', short: 'Past and present tense', icon: '⏰', mats: ['jigsaw2'],
      teach: [
        'The <strong>present tense</strong> tells us what happens now, or again and again: <em>Every day, Ben walks to school.</em>',
        'The <strong>past tense</strong> tells us what has already happened: <em>Yesterday, Ben walked to school.</em>',
        'Many past tense verbs end in <strong>-ed</strong> (walked, played). Some change completely (go → went, eat → ate, swim → swam).',
        'Time words like <em>yesterday</em> or <em>every day</em> help us choose the right tense.',
      ],
      patterns: [
        {
          id: 'pp', name: 'Time words + who + verb', blurb: 'The time words tell us which tense the verb needs.',
          slots: [
            { part: 'time', opts: [o('Every day', { tense: 'present' }), o('On Saturdays', { tense: 'present' }), o('Yesterday', { tense: 'past' }), o('Last week', { tense: 'past' })] },
            { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma after the time words at the start helps the reader.' })] },
            { part: 'propernoun', opts: each(['Ben', 'Aisha', 'Grandma', 'Mr Lee']) },
            { part: 'verb', opts: [].concat(tensePair('walks', 'walked'), tensePair('plays', 'played'), tensePair('eats', 'ate'), tensePair('goes', 'went'), tensePair('swims', 'swam')) },
            { part: 'prepphrase', label: 'rest of the sentence', opts: [
              o('to school', { need: ['walks', 'walked'] }), o('to the park', { need: ['walks', 'walked', 'goes', 'went'] }),
              o('football', { part: 'noun', need: ['plays', 'played'] }), o('in the garden', { need: ['plays', 'played', 'eats', 'ate'] }),
              o('an apple', { part: 'nounphrase', need: ['eats', 'ate'] }), o('to the shops', { need: ['goes', 'went'] }),
              o('in the pool', { need: ['swims', 'swam'] }), o('in the sea', { need: ['swims', 'swam'] })] },
            { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
          ],
        },
      ],
    },
    {
      id: 'progressive', title: 'Progressive verb forms', short: 'Progressive verbs (-ing)', icon: '🔄', mats: ['progtable2', 'jigsawprog2'],
      teach: [
        '<strong>Tenses</strong> tell us <strong>when</strong> something happens: in the past, now (the present) or in the future.',
        'The <strong>progressive</strong> form shows an action that is going on (or was going on) for a while.',
        'It has three parts: <strong>who</strong> is doing it (the subject) + a form of the verb <strong>‘to be’</strong> (the auxiliary verb) + a verb ending in <strong>-ing</strong>.',
        '<strong>Present progressive</strong> (happening <strong>now</strong>): <em>am, is</em> or <em>are</em> + -ing. <em>I <strong>am</strong> practising my spellings. She <strong>is</strong> feeding the lambs. We <strong>are</strong> going on holiday.</em>',
        '<strong>Past progressive</strong> (was happening in the <strong>past</strong>): <em>was</em> or <em>were</em> + -ing. <em>He <strong>was</strong> talking to the teacher. They <strong>were</strong> playing in the tree house.</em>',
        'Match the auxiliary verb to who is doing it: <em>I am / I was</em> · <em>he, she, it is / was</em> · <em>you, we, they are / were</em>. Use <em>is</em> and <em>was</em> for one thing; <em>are</em> and <em>were</em> for more than one.',
        'The <strong>-ing verb stays the same</strong> in both tenses. Only the auxiliary verb changes: <em>She is singing → She was singing.</em>',
      ],
      patterns: [
        {
          id: 'prog', name: 'Auxiliary verb + -ing verb', blurb: 'The auxiliary verb and the -ing verb work together.',
          slots: [
            { part: 'determiner', opts: each(['The', 'My']) },
            { part: 'noun', opts: [o('dog', { emoji: '🐶', num: 1 }), o('baby', { emoji: '👶', num: 1 }), o('farmer', { emoji: '🧑‍🌾', num: 1 }), o('children', { emoji: '🧒', num: 2 }), o('birds', { emoji: '🐦', num: 2 })] },
            { part: 'aux', opts: [
              o('is', { num: 1, note: '‘is’ + -ing = present progressive. It is happening now.' }),
              o('was', { num: 1, note: '‘was’ + -ing = past progressive. It was happening for a while in the past.' }),
              o('are', { num: 2, note: '‘are’ + -ing = present progressive. It is happening now.' }),
              o('were', { num: 2, note: '‘were’ + -ing = past progressive. It was happening for a while in the past.' })] },
            { part: 'verb', label: '-ing verb', opts: [o('barking', { need: ['dog'] }), o('playing', { need: ['children', 'dog'] }), o('singing', { need: ['birds', 'children', 'farmer'] }), o('crying', { need: ['baby', 'children'] }), o('sleeping'), o('chirping', { need: ['birds'] }), o('digging', { need: ['farmer', 'dog', 'children'] })] },
            { part: 'adverb', label: 'more detail', opts: [o('happily'), o('loudly'), o('in the garden', { part: 'prepphrase' }), o('all afternoon', { part: 'time' })] },
            { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
          ],
        },
        {
          id: 'pronoun', name: 'I, you, he, she, it, we, they', blurb: 'Choose who is doing it, then the form of ‘to be’ that goes with them.',
          slots: [
            { part: 'pronoun', label: 'subject', opts: each(['I', 'You', 'He', 'She', 'It', 'We', 'They']) },
            { part: 'aux', label: 'verb ‘to be’', opts: [
              o('am', { note: '‘am’ + -ing = present progressive: happening now.', wrong: [{ if: ['You', 'He', 'She', 'It', 'We', 'They'], msg: 'We only use ‘am’ with ‘I’: I am.' }] }),
              o('is', { note: '‘is’ + -ing = present progressive: happening now.', wrong: [{ if: ['I'], msg: 'With ‘I’, we say ‘I am’ (now) or ‘I was’ (in the past).' }, { if: ['You', 'We', 'They'], msg: '‘You’, ‘we’ and ‘they’ go with ‘are’ (now) or ‘were’ (in the past).' }] }),
              o('are', { note: '‘are’ + -ing = present progressive: happening now.', wrong: [{ if: ['I'], msg: 'With ‘I’, we say ‘I am’ (now) or ‘I was’ (in the past).' }, { if: ['He', 'She', 'It'], msg: '‘He’, ‘she’ and ‘it’ go with ‘is’ (now) or ‘was’ (in the past).' }] }),
              o('was', { note: '‘was’ + -ing = past progressive: it was happening in the past.', wrong: [{ if: ['You', 'We', 'They'], msg: '‘You’, ‘we’ and ‘they’ go with ‘were’ in the past.' }] }),
              o('were', { note: '‘were’ + -ing = past progressive: it was happening in the past.', wrong: [{ if: ['I', 'He', 'She', 'It'], msg: '‘I’, ‘he’, ‘she’ and ‘it’ go with ‘was’ in the past.' }] })] },
            { part: 'verb', label: '-ing verb', opts: [o('practising', { need: ['I', 'You', 'He', 'She', 'We', 'They'] }), o('feeding', { need: ['I', 'You', 'He', 'She', 'We', 'They'] }), o('kicking', { need: ['I', 'You', 'He', 'She', 'We', 'They'] }), o('drawing', { need: ['I', 'You', 'He', 'She', 'We', 'They'] }), o('eating')] },
            { part: 'prepphrase', label: 'rest of the sentence', opts: [o('for the spelling test', { need: ['practising'] }), o('the lambs', { part: 'nounphrase', need: ['feeding'] }), o('a football', { part: 'nounphrase', need: ['kicking'] }), o('a butterfly', { part: 'nounphrase', need: ['drawing'] }), o('a red apple', { part: 'nounphrase', need: ['eating'] })] },
            { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
          ],
        },
      ],
    },
    {
      id: 'list', title: 'Commas in a list', short: 'Commas in a list', icon: '📝',
      teach: [
        'When we write a <strong>list</strong>, we put a <strong>comma</strong> between the items.',
        'Before the <strong>last</strong> item, we use <strong>and</strong> (or <strong>or</strong>) instead of a comma.',
        '<em>I packed a hat, a coat, some boots and a scarf.</em>',
      ],
      patterns: [
        {
          id: 'list', name: 'A list of four things', blurb: 'Commas separate the items. ‘and’ comes before the last one.',
          brackets: [{ from: 2, to: 8, part: 'nounphrase', label: 'list' }],
          slots: [
            { part: 'pronoun', opts: each(['I', 'We']) },
            { part: 'verb', opts: [o('packed', { emoji: '🎒' }), o('bought', { emoji: '🛒' }), o('saw', { emoji: '🦁' })] },
            ...[1, 2, 3, 4].flatMap((n) => {
              const item = {
                part: 'nounphrase', label: `item ${n}`, unique: true, opts: [].concat(
                  each(['a hat', 'a coat', 'some boots', 'a scarf', 'an umbrella', 'a towel'], { need: ['packed'] }),
                  each(['some apples', 'a loaf of bread', 'some milk', 'a cake', 'an orange', 'some cheese'], { need: ['bought'] }),
                  each(['a lion', 'two zebras', 'a giraffe', 'an elephant', 'some monkeys', 'a penguin'], { need: ['saw'] })),
              };
              if (n === 4) return [item];
              if (n === 3) {
                return [item, { part: 'conjc', label: 'and', opts: [
                  o('and', { note: 'We use ‘and’ before the last item in a list.' }),
                  o(',', { part: 'punct', wrong: [{ if: ['*'], msg: 'Before the last item in a list, we usually use ‘and’ instead of a comma.' }] })] }];
              }
              return [item, { part: 'punct', label: 'comma', opts: [
                o(',', { note: 'A comma separates the items in a list.' }),
                o('and', { part: 'conjc', wrong: [{ if: ['*'], msg: 'We only use ‘and’ before the last item. Between the other items, we use commas.' }] })] }];
            }),
            { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
          ],
        },
      ],
    },
  ];

  // ------------------------------------------------------------------ Year 6 helpers
  const bad = (msg) => ({ wrong: [{ if: ['*'], msg }] });
  const wrongIf = (words, msg) => ({ if: words, msg });
  // merge options that have the same words (so one tile can fit several earlier choices)
  function merge(opts) {
    const map = new Map();
    opts.forEach((op) => {
      const k = op.w;
      if (!map.has(k)) { map.set(k, Object.assign({}, op, { need: op.need ? op.need.slice() : undefined })); return; }
      const m = map.get(k);
      if (m.need && op.need) op.need.forEach((n) => { if (!m.need.includes(n)) m.need.push(n); });
      else m.need = undefined;
    });
    return Array.from(map.values());
  }
  // a single full stop
  const stop = (why) => ({ part: 'punct', opts: [o('.', { note: why })] });
  // a "Change it" task: the starting sentence, what to do, and one correct choice per slot (with tempting wrong ones)
  // slot: [part, correct (string or option), [[wrong, why], ...], label]
  function change(given, task, slots) {
    return {
      given, task,
      slots: slots.map(([part, right, wrongs, lab]) => ({
        part, label: lab,
        opts: [typeof right === 'string' ? o(right) : right].concat((wrongs || []).map(([w, msg, p]) => o(w, Object.assign({ part: p }, bad(msg))))),
      })),
    };
  }

  // parenthesis
  const PAREN = [
    ['Mr Hughes', ['our head teacher', 'a keen gardener'], ['announced the winners', 'gave a speech in assembly']],
    ['The old lighthouse', ['built in 1870', 'now covered in ivy'], ['stood on the cliff edge', 'guided ships safely home']],
    ['My sister', ['aged eleven', 'a talented swimmer'], ['won the race', 'practises every morning']],
    ['The treasure', ['if it ever existed', 'a chest of gold coins'], ['was never found', 'lay buried for centuries']],
    ['Mount Everest', ['the highest mountain on Earth', 'over 8,800 metres tall'], ['attracts climbers every year', 'sits on the border of Nepal and China']],
  ];
  const OPENERS = { ',': 'a comma', '–': 'a dash', '(': 'a bracket' };
  const CLOSE = { ',': ',', '–': '–', '(': ')' };
  function closeParen(mark) {
    const others = Object.keys(CLOSE).filter((k) => CLOSE[k] !== mark);
    return o(mark, { wrong: others.map((k) => wrongIf([k], `Parenthesis comes in a matching pair. You opened it with ${OPENERS[k]}, so close it with ${k === '(' ? 'a closing bracket ‘)’' : OPENERS[k]} too.`)) });
  }

  // relative clauses
  const REL_A = [
    ['My grandad', 'person', { who: ['was born in Jamaica', 'loves telling jokes'], whose: ['garden is full of roses'], whom: ['everyone in the village adores'] }, ['tells amazing stories', 'visits us every Sunday']],
    ['The castle', 'place', { which: ['was built over 900 years ago'], where: ['the king once lived'], whose: ['walls are ten metres thick'] }, ['attracts thousands of visitors', 'stands on a steep hill']],
    ['Dr Okafor', 'person', { who: ['discovered a new species of frog'], whose: ['research changed the world'], whom: ['we met at the science fair'] }, ['gave a fascinating talk', 'visited our school']],
    ['Our dog', 'animal', { which: ['is called Biscuit', 'loves the beach'], whose: ['bark is very loud'] }, ['chased the postman', 'fell asleep in the sun']],
  ];
  const PEOPLE_A = ['My grandad', 'Dr Okafor'];
  const REL_B = [
    ['I found the key', { that: ['opens the shed'], which: ['opens the shed'] }],
    ['This is the park', { where: ['we learnt to ride our bikes'], that: ['has the giant slide'], which: ['has the giant slide'] }],
    ['That is the girl', { who: ['won the spelling bee'], that: ['won the spelling bee'], whose: ['cat went missing'], whom: ['we met at the park'] }],
    ['We met the author', { who: ['wrote our class book'], that: ['wrote our class book'], whose: ['books we love'], whom: ['our whole class admires'] }],
    ['I remember the day', { when: ['we moved house'], that: ['we moved house'] }],
  ];

  // direct speech
  const SAY = [
    ['We need to leave now', 'statement'], ['I can see the shore', 'statement'],
    ['Where is the map', 'question'], ['Has anyone seen my bag', 'question'],
    ['Watch out', 'exclaim'], ['Run for the boat', 'exclaim'],
  ];
  const kinds = (k) => SAY.filter((s) => s[1] === k).map((s) => s[0]);
  const REPORT_AFTER = { statement: ['whispered Maya', 'Leo explained', 'said Grandma'], question: ['asked the captain', 'Maya asked'], exclaim: ['shouted Leo', 'yelled the lifeguard'] };
  const REPORT_BEFORE = { statement: 'Maya whispered', question: 'The captain asked', exclaim: 'Leo shouted' };
  const SPLIT = [['I think', 'that we are lost'], ['If we hurry', 'we might catch the bus'], ['The trouble is', 'nobody saw it happen']];

  // reported speech
  const SPEAKERS = [['Maya', 'she', 'her', 'was'], ['Leo', 'he', 'his', 'was'], ['Mr Patel', 'he', 'his', 'was'], ['The twins', 'they', 'their', 'were']];
  const STATEMENTS = [
    { verbs: ['said', 'explained'], ok: '{p} {was} tired', direct: 'I am tired',
      bad: [['{p} {is} tired', 'Move the tense back one step in reported speech: ‘am/is/are’ becomes ‘was/were’.']] },
    { verbs: ['said', 'explained'], ok: '{p} had finished {q} project', direct: 'I have finished my project',
      bad: [['{p} {has} finished {q} project', 'Move the tense back: ‘has/have finished’ becomes ‘had finished’.']] },
    { verbs: ['said', 'promised'], ok: '{p} would win the match', direct: 'We will win the match',
      bad: [['{p} will win the match', 'Move the tense back: ‘will’ becomes ‘would’.']] },
    { verbs: ['promised'], ok: '{p} would tidy {q} room', direct: 'I will tidy my room',
      bad: [['{p} will tidy {q} room', 'Move the tense back: ‘will’ becomes ‘would’.']] },
  ];
  const QUESTIONS = [
    { ok: '{p} could borrow a pencil', direct: 'Can I borrow a pencil', bad: [['{p} can borrow a pencil', 'Move the tense back: ‘can’ becomes ‘could’.']] },
    { ok: 'the trip was cancelled', direct: 'Is the trip cancelled', bad: [['is the trip cancelled', 'A reported question is written like a statement: ‘the trip was cancelled’, not ‘is the trip…’.']] },
  ];
  function fill(t, sp) {
    const [, p, q, was] = sp;
    return t.replace('{p}', p).replace('{q}', q).replace('{was}', was).replace('{is}', was === 'were' ? 'are' : 'is').replace('{has}', was === 'were' ? 'have' : 'has');
  }
  function reportedOpts() {
    const opts = [];
    SPEAKERS.forEach((sp) => {
      STATEMENTS.forEach((st) => st.verbs.forEach((v) => {
        const need = [`${sp[0]}&${v}&that`];
        opts.push(o(fill(st.ok, sp), { part: 'subclause', need, note: `The speaker’s exact words were “${st.direct}.” In reported speech the pronoun changes and the tense moves back one step.` }));
        st.bad.forEach(([b, msg]) => opts.push(o(fill(b, sp), { part: 'subclause', need, wrong: [{ if: ['*'], msg }] })));
        opts.push(o(st.direct, { part: 'speech', need, wrong: [{ if: ['*'], msg: `These are the speaker’s exact words. In reported speech, change the pronoun (‘I’ → ‘${sp[1]}’) and move the tense back.` }] }));
      }));
      QUESTIONS.forEach((qu) => ['if', 'whether'].forEach((c) => {
        const need = [`${sp[0]}&asked&${c}`];
        opts.push(o(fill(qu.ok, sp), { part: 'subclause', need, note: `The question was “${qu.direct}?” In reported speech it becomes a statement, and the tense moves back.` }));
        qu.bad.forEach(([b, msg]) => opts.push(o(fill(b, sp), { part: 'subclause', need, wrong: [{ if: ['*'], msg }] })));
      }));
    });
    return merge(opts);
  }

  // colons and semi-colons
  const SEMI = [['The sun was setting', 'the birds fell silent'], ['Some people love winter', 'others prefer summer'], ['Amir finished first', 'Zara came a close second'], ['The classroom was silent', 'everyone was concentrating']];
  const COLON = [['There was only one problem', 'the bridge had collapsed'], ['The forecast was clear', 'storms were coming'], ['I have one rule', 'always be kind'], ['She knew exactly what to do', 'run']];

  // active and passive
  const VOICE = [
    { agent: 'The fox', by: 'the fox', obj: 'the hens', subj: 'The hens', num: 2, past: 'chased', pp: 'chased' },
    { agent: 'A daring thief', by: 'a daring thief', obj: 'the crown jewels', subj: 'The crown jewels', num: 2, past: 'stole', pp: 'stolen' },
    { agent: 'The hungry dog', by: 'the hungry dog', obj: 'the birthday cake', subj: 'The birthday cake', num: 1, past: 'ate', pp: 'eaten' },
    { agent: 'The Romans', by: 'the Romans', obj: 'the bridge', subj: 'The bridge', num: 1, past: 'built', pp: 'built' },
    { agent: 'A gust of wind', by: 'a gust of wind', obj: 'the window', subj: 'The window', num: 1, past: 'broke', pp: 'broken' },
    { agent: 'Charles Dickens', by: 'Charles Dickens', obj: 'Oliver Twist', subj: 'Oliver Twist', num: 1, past: 'wrote', pp: 'written' },
  ];
  function passiveVerbs() {
    return merge(VOICE.flatMap((v) => {
      const out = [o(v.pp, { need: [v.subj] })];
      if (v.past !== v.pp) out.push(o(v.past, { need: [v.subj], wrong: [{ if: ['*'], msg: `After ‘was’ or ‘were’, use the past participle: ‘${v.pp}’, not ‘${v.past}’.` }] }));
      return out;
    }));
  }

  // less and fewer
  const LESSFEWER = [
    ['This year we had', [['sunny days', 1], ['rain', 0], ['storms', 1], ['snow', 0]], 'than last year'],
    ['Our new recipe uses', [['sugar', 0], ['eggs', 1], ['butter', 0]], 'than the old one'],
    ['The library now has', [['books', 1], ['space', 0], ['computers', 1]], 'than before'],
    ['Sam drank', [['water', 0], ['cups of tea', 1], ['juice', 0]], 'than yesterday'],
  ];

  // linking connectives
  const POINTS = [
    ['School uniform makes everyone look smart', { contrast: 'some students find it uncomfortable', add: 'it saves time choosing clothes each morning', cause: 'visitors can easily recognise our school' }],
    ['Mobile phones help us keep in touch', { contrast: 'they can distract us from learning', add: 'they can be useful in an emergency', cause: 'families can stay connected when they are apart' }],
    ['Zoos protect endangered animals', { contrast: 'some animals have very little space', add: 'they teach visitors about conservation', cause: 'some species have been saved from extinction' }],
  ];
  const LINKERS = {
    contrast: [['However', 'shows a different or opposite idea'], ['On the other hand', 'introduces the other side of the argument'], ['Nevertheless', 'means ‘even so’: the point still stands']],
    add: [['Furthermore', 'adds another point that supports the first'], ['In addition', 'adds another point'], ['Moreover', 'adds an even stronger point']],
    cause: [['As a result', 'shows what happens because of the first point'], ['Consequently', 'shows a result'], ['Therefore', 'shows a result or conclusion']],
  };

  // past perfect
  const FLASH = [
    { sub: 'By the time we reached the station', subj: 'the train', pp: 'left', rest: 'without us', bad: [['leaved', '‘leaved’ isn’t standard English: the past participle of ‘leave’ is ‘left’.']] },
    { sub: 'When Mum got home', subj: 'the dog', pp: 'eaten', rest: 'her sandwich', bad: [['ate', 'After ‘had’, use the past participle: ‘eaten’, not ‘ate’.']] },
    { sub: 'Before the storm arrived', subj: 'the farmer', pp: 'brought', rest: 'the sheep inside', bad: [['brung', '‘brung’ isn’t standard English: the past participle of ‘bring’ is ‘brought’.']] },
    { sub: 'When we opened the classroom door', subj: 'someone', pp: 'written', rest: 'a message on the board', bad: [['wrote', 'After ‘had’, use the past participle: ‘written’, not ‘wrote’.']] },
  ];
  const FLASH_B = [
    { subj: 'Grandad', pp: 'hidden', rest: 'the map under the floorboards', bad: [['hid', 'After ‘had’, use the past participle: ‘hidden’, not ‘hid’.']] },
    { subj: 'the explorer', pp: 'sailed', rest: 'across the Atlantic alone' },
    { subj: 'a terrible storm', pp: 'flooded', rest: 'the whole village' },
    { subj: 'the two friends', pp: 'made', rest: 'a secret promise', bad: [['maked', '‘maked’ isn’t a word: the past participle of ‘make’ is ‘made’.']] },
  ];
  const HAD_SLOT = () => ({ part: 'aux', opts: [
    o('had', { note: '‘had’ + past participle = the past perfect. It shows this happened even earlier, before the other past event.' }),
    o('has', bad('‘has’ makes the present perfect (it links to now). For something that happened before another past event, use ‘had’.')),
    o('was', bad('Use ‘had’ to show that this happened even earlier, before the other past event.')),
  ] });

  // ellipsis and dashes
  const ELLIPSIS = [['The footsteps came closer', 'they stopped outside my door'], ['Slowly, the door creaked open', 'nobody was there'], ['She lifted the lid', 'the box was empty'], ['I counted to three', 'nothing happened']];
  const DASH = [['There was only one way out', 'the window'], ['I knew who had taken it', 'my little brother'], ['At the bottom of the box lay one thing', 'a tiny golden key'], ['We had forgotten the most important thing', 'the tickets']];

  // lists
  const LISTS = [
    ['For the trip, you will need three things', ['a packed lunch', 'a waterproof coat', 'a pencil case', 'a water bottle']],
    ['The potion had three secret ingredients', ['a dragon’s tooth', 'a pinch of stardust', 'some frogspawn', 'a silver feather']],
    ['Our school has three values', ['respect', 'courage', 'kindness', 'honesty']],
  ];
  const BULLETS = [
    ['Before the trip, remember to pack the following', ['a packed lunch', 'a waterproof coat', 'a water bottle', 'sun cream']],
    ['To make a model volcano, you will need the following', ['an empty bottle', 'some modelling clay', 'bicarbonate of soda', 'vinegar']],
  ];
  const capFull = (s) => s.charAt(0).toUpperCase() + s.slice(1) + '.';

  // ------------------------------------------------------------------ SEAT: characterising speech (Speech, Emotion, Action, Thoughts)
  const SEAT_CHARS = {
    witch: {
      name: 'The witch', speaker: 'the elderly woman',
      speech: [['Are you lost', '?', ['questioned']], ['Come closer, my dears', '.', ['whispered', 'beckoned']], ['What delicious little children you are', '!', ['cackled', 'hissed']]],
      verbs: ['questioned', 'whispered', 'beckoned', 'cackled', 'hissed'],
      emotion: ['with an evil glint in her eye', 'with a sinister tone', 'with a wicked giggle', 'with a mischievous smirk', 'with an unpleasant smile', 'with a devilish look in her eyes'],
      action: ['As she stepped forward to the children', 'Pointing a long, bony finger', 'Leaning heavily on her broom', 'With a slow shake of her head'],
      thoughts: ['The twins trembled with fear', 'Shivers rolled down the young girl’s spine', 'No one knew what she would do next', 'The terrified children gasped'],
    },
    child: {
      name: 'The frightened child', speaker: 'the youngest twin',
      speech: [['Please let us go home', '.', ['whimpered', 'pleaded']], ['Who are you', '?', ['stammered']], ['Run', '!', ['yelled']]],
      verbs: ['whimpered', 'pleaded', 'stammered', 'yelled'],
      emotion: ['with a trembling voice', 'with tears in his eyes', 'with a nervous smile', 'with a gulp'],
      action: ['Clutching his sister’s hand', 'Taking a step backwards', 'As his knees began to shake'],
      thoughts: ['His heart pounded like a drum', 'He wished he had never left the path', 'His sister squeezed his hand tightly'],
    },
  };
  const SEAT_PUNCT = (char, after) => {
    const kinds = Object.fromEntries(SEAT_CHARS[char].speech.map(([s, p]) => [s, p]));
    const stmt = Object.keys(kinds).filter((s) => kinds[s] === '.');
    const qs = Object.keys(kinds).filter((s) => kinds[s] === '?');
    const ex = Object.keys(kinds).filter((s) => kinds[s] === '!');
    if (after) {
      // the speech ends the sentence
      return [
        o('.', { wrong: [wrongIf(qs, 'This is a question. It needs a question mark.'), wrongIf(ex, 'This is said with strong feeling. Try an exclamation mark.')] }),
        o('?', { wrong: [wrongIf(stmt.concat(ex), 'This isn’t a question.')] }),
        o('!', { wrong: [wrongIf(qs, 'This is a question. It needs a question mark.')] }),
        o(',', bad('The speech ends the sentence here, so use a full stop, question mark or exclamation mark inside the inverted commas.')),
      ];
    }
    // the sentence carries on after the speech
    return [
      o(',', { wrong: [wrongIf(qs, 'This is a question. It needs a question mark.'), wrongIf(ex, 'This is said with strong feeling. Use an exclamation mark.')] }),
      o('?', { wrong: [wrongIf(stmt.concat(ex), 'This isn’t a question.')] }),
      o('!', { wrong: [wrongIf(qs, 'This is a question. It needs a question mark.')] }),
      o('.', bad('The sentence carries on after the speech, so don’t use a full stop inside the inverted commas.')),
    ];
  };
  const verbNeed = (char) => (v) => SEAT_CHARS[char].speech.filter(([, , vs]) => vs.includes(v)).map(([s]) => s);
  function seatSE(char) {
    const C = SEAT_CHARS[char];
    return {
      id: 'se-' + char, name: `S + E: ${C.name.toLowerCase()}`, blurb: 'Speech first, then a powerful speech verb and how it was said (emotion).',
      slots: [
        { part: 'punct', label: 'open', opts: [o('“')] },
        { part: 'speech', opts: C.speech.map(([s]) => o(s)) },
        { part: 'punct', label: 'end of speech', opts: SEAT_PUNCT(char, false) },
        { part: 'punct', label: 'close', opts: [o('”')] },
        { part: 'reporting', label: 'speech verb + speaker', opts: C.verbs.map((v) => o(`${v} ${C.speaker}`, { need: verbNeed(char)(v), note: `‘${v}’ tells us much more than ‘said’. It shows what the character is like.` })) },
        { part: 'prepphrase', label: 'emotion (how it was said)', opts: C.emotion.map((e) => o(e, { note: 'Emotion: this shows HOW it was said, so the reader can picture the character.' })) },
        stop('Speech + emotion: the reader knows what the character is like without being told.'),
      ],
    };
  }
  function seatFull(char) {
    const C = SEAT_CHARS[char];
    return {
      id: 'seat-' + char, name: `SEAT: ${C.name.toLowerCase()}`, blurb: 'Action → speaker and speech verb → emotion → speech → thoughts (the reaction).',
      slots: [
        { part: 'fronted', label: 'action', opts: C.action.map((a) => o(a, { note: 'Action: a fronted adverbial showing the movement that goes with the speech.' })) },
        { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma follows the fronted adverbial.' })] },
        { part: 'reporting', label: 'speaker + speech verb', opts: C.verbs.map((v) => o(`${C.speaker} ${v}`)) },
        { part: 'prepphrase', label: 'emotion (how it was said)', opts: C.emotion.map((e) => o(e)) },
        { part: 'punct', label: 'before the speech', opts: [o(',', { note: 'A comma before the speech is the most common choice.' }), o(':', { note: 'A colon before the speech works too.' })] },
        { part: 'punct', label: 'open', opts: [o('“')] },
        { part: 'speech', opts: merge(C.verbs.flatMap((v) => verbNeed(char)(v).map((s) => o(s, { need: [`${C.speaker} ${v}`] })))) },
        { part: 'punct', label: 'end of speech', opts: SEAT_PUNCT(char, true) },
        { part: 'punct', label: 'close', opts: [o('”')] },
        { part: 'mainclause', label: 'thoughts (the reaction)', opts: C.thoughts.map((t) => o(t, { note: 'Thoughts: how the others react tells the reader even more about the character.' })) },
        stop('Speech, emotion, action and thoughts. The character comes alive! Remember to use SEAT sparingly, not for every line of dialogue.'),
      ],
    };
  }
  const SEAT_PATTERNS = [seatSE('witch'), seatFull('witch'), seatFull('child')];
  const SEAT_CHANGE = change('“Are you lost?” said the woman.', 'Characterise the speech: choose a better speech verb and add emotion (how it was said).', [
    ['punct', '“'], ['speech', 'Are you lost'], ['punct', '?'], ['punct', '”'],
    ['reporting', 'questioned the elderly woman', [['said the woman', '‘said’ doesn’t tell the reader anything about her. Choose a speech verb that shows what she is like.']], 'speech verb + speaker'],
    ['prepphrase', 'with an evil glint in her eye', [['happily', 'That makes her sound friendly! We want the reader to feel she is sinister.', 'adverb']], 'emotion'],
    ['punct', '.'],
  ]);
  // the SEAT poster
  const SEAT_LETTERS = [
    ['S', 'Speech', 'Get the speech accurate first: inverted commas, punctuation inside them, then a speech verb and the speaker.', '#C92A2A', '#FFF5F5', SEAT_CHARS.witch.verbs.concat(SEAT_CHARS.child.verbs)],
    ['E', 'Emotion', 'Show how it was said: the tone of voice, the look in their eyes, or their smile.', '#237032', '#EBFBEE', SEAT_CHARS.witch.emotion.concat(SEAT_CHARS.child.emotion)],
    ['A', 'Action', 'Add the movement that went with the speech, often as a fronted adverbial.', '#1971C2', '#E7F5FF', SEAT_CHARS.witch.action.concat(SEAT_CHARS.child.action)],
    ['T', 'Thoughts', 'Show how the listeners reacted: their thoughts and feelings.', '#862E9C', '#F8F0FC', SEAT_CHARS.witch.thoughts.concat(SEAT_CHARS.child.thoughts)],
  ];
  function seatExample(w) {
    for (const char of ['witch', 'child']) {
      const C = SEAT_CHARS[char];
      const i = (arr) => Math.max(0, arr.indexOf(w));
      if (C.verbs.includes(w)) {
        const s = C.speech.find(([, , vs]) => vs.includes(w));
        return `“${s[0]}${s[1] === '.' ? ',' : s[1]}” ${w} ${C.speaker}.`;
      }
      if (C.emotion.includes(w)) { const s = C.speech[i(C.emotion) % C.speech.length]; return `“${s[0]}${s[1] === '.' ? ',' : s[1]}” ${s[2][0]} ${C.speaker} ${w}.`; }
      if (C.action.includes(w)) { const s = C.speech[i(C.action) % C.speech.length]; return `${w}, ${C.speaker} ${s[2][0]}, “${s[0]}${s[1]}”`; }
      if (C.thoughts.includes(w)) { const s = C.speech[i(C.thoughts) % C.speech.length]; return `“${s[0]}${s[1] === '.' ? ',' : s[1]}” ${s[2][0]} ${C.speaker}. ${w}.`; }
    }
    return '';
  }

  // ------------------------------------------------------------------ Year 6: reported speech vocabulary
  const REPORT_MEANING = {
    'according to': 'tells the reader where the information comes from', suggested: 'put forward an idea', recommended: 'advised that something was a good idea',
    insisted: 'said firmly, not taking no for an answer', announced: 'told everyone officially', explained: 'made something clear by giving details',
    agreed: 'had the same opinion', disagreed: 'had a different opinion', commented: 'gave an opinion or a remark', answered: 'replied to a question',
    denied: 'said that something was not true', decided: 'made a choice', accused: 'said that someone had done something wrong',
    blamed: 'said that someone or something was responsible for a problem', promised: 'said that something would definitely happen',
  };
  const REPORT_ORDER = ['according to', 'suggested', 'recommended', 'insisted', 'announced', 'explained', 'agreed', 'disagreed', 'commented', 'answered', 'denied', 'decided', 'accused', 'blamed', 'promised'];
  // speaker → [verb, what was reported, [tempting wrong structure, why]]
  const REPORT_VOCAB = {
    'The head teacher': [['announced', 'that the school would close early because of the snow'], ['insisted', 'that everyone walk sensibly in the corridors'], ['explained', 'that the new library would open in the spring']],
    'The coach': [['suggested', 'that the team should practise every morning'], ['agreed', 'that the match had been a fantastic effort'], ['blamed', 'the muddy pitch for the slow start', ['the muddy pitch of the slow start', 'We blame someone or something FOR a problem: blamed the muddy pitch for…']]],
    'The scientist': [['explained', 'that volcanoes form where tectonic plates meet'], ['recommended', 'that we wear safety goggles during the experiment'], ['answered', 'that nobody knows exactly how many stars there are']],
    'The shopkeeper': [['accused', 'the boys of breaking the window', ['the boys for breaking the window', 'We accuse someone OF doing something: accused the boys of breaking…']], ['denied', 'selling the broken bike', ['to sell the broken bike', '‘deny’ is followed by an -ing verb: denied selling…']], ['promised', 'that the shop would reopen on Monday']],
    'The judges': [['decided', 'that the chocolate cake was the winner'], ['commented', 'that every entry had been delicious'], ['disagreed', 'with each other about second place']],
  };
  const ACCORDING = [['the weather forecast', 'it will snow tomorrow'], ['the museum guide', 'the castle is over 900 years old'], ['our teacher', 'the trip will go ahead whatever the weather']];
  const REPORT_VOCAB_PATTERN = {
    id: 'vocab', name: 'Powerful reporting verbs', blurb: 'Choose a precise reporting verb instead of ‘said’, and check what comes after it.',
    slots: [
      { part: 'subject', label: 'who spoke', opts: Object.keys(REPORT_VOCAB).map((sp) => o(sp)) },
      { part: 'verb', label: 'reporting verb', opts: merge(Object.entries(REPORT_VOCAB).flatMap(([sp, list]) => list.map(([v]) => o(v, { need: [sp], note: `‘${v}’ means the speaker ${REPORT_MEANING[v]}.` }))))
        .concat([o('said', bad('‘said’ is correct, but it’s a bit plain. Choose a more precise reporting verb from the word bank.'))]) },
      { part: 'subclause', label: 'what was reported', opts: merge(Object.entries(REPORT_VOCAB).flatMap(([sp, list]) => list.flatMap(([v, rest, wrongOne]) => [o(rest, { need: [`${sp}&${v}`] })]
        .concat(wrongOne ? [o(wrongOne[0], { need: [`${sp}&${v}`], ...bad(wrongOne[1]) })] : [])))) },
      stop('Reported speech with a precise reporting verb: no inverted commas needed.'),
    ],
  };
  const ACCORDING_PATTERN = {
    id: 'according', name: 'According to…', blurb: '‘According to’ tells the reader where the information comes from. It is followed by the source and a comma.',
    slots: [
      { part: 'fronted', opts: [o('According to', { note: '‘According to’ tells the reader where the information comes from.' })] },
      { part: 'nounphrase', label: 'the source', opts: ACCORDING.map(([src]) => o(src)) },
      { part: 'punct', label: 'comma', opts: [o(','), o('.', bad('The sentence isn’t finished yet. Put a comma after the source and carry on.'))] },
      { part: 'mainclause', label: 'the information', opts: ACCORDING.map(([src, info]) => o(info, { need: [src] })) },
      stop('The reader knows exactly where the information came from.'),
    ],
  };
  const REPORT_VOCAB_CHANGE = change('“You broke the window!” the shopkeeper shouted at the boys.', 'Report it using a precise reporting verb.', [
    ['subject', 'The shopkeeper'],
    ['verb', 'accused', [['said', '‘said’ is a bit plain. Choose a verb that shows what the shopkeeper meant.'], ['agreed', '‘agreed’ means having the same opinion. The shopkeeper was blaming the boys.']]],
    ['subclause', 'the boys of breaking the window', [['the boys for breaking the window', 'We accuse someone OF doing something.'], ['that you broke the window', 'In reported speech, ‘you’ changes, and ‘accused’ is followed by someone + of + -ing.']]],
    ['punct', '.'],
  ]);

  // ------------------------------------------------------------------ Year 6: colon and semi-colon posters
  // Each poster line is a list of [text, role]; roles are coloured by the poster's key.
  const SEMI_SETS = [
    [[['I ordered a drink', 'clause'], [' and ', 'conj'], ['my friend asked for a burger', 'clause'], ['.']],
      [['I ordered a drink', 'clause'], ['; ', 'mark'], ['my friend asked for a burger', 'clause'], ['.']]],
    [[['The sun was setting', 'clause'], [' and ', 'conj'], ['the birds fell silent', 'clause'], ['.']],
      [['The sun was setting', 'clause'], ['; ', 'mark'], ['the birds fell silent', 'clause'], ['.']]],
    [[['Ben loves football', 'clause'], [', but ', 'conj'], ['his sister prefers tennis', 'clause'], ['.']],
      [['Ben loves football', 'clause'], ['; ', 'mark'], ['his sister prefers tennis', 'clause'], ['.']]],
    [[['The rain poured down', 'clause'], [' and ', 'conj'], ['the streets turned into rivers', 'clause'], ['.']],
      [['The rain poured down', 'clause'], ['; ', 'mark'], ['the streets turned into rivers', 'clause'], ['.']]],
  ];
  // phrase / clause after the colon; the poster says 'just like a dash'
  const COLON_SETS = [
    [[['There were two options'], [': ', 'mark'], ['fight or run', 'detail'], ['.']], [['There was no escape'], [': ', 'mark'], ['the door was locked', 'detail'], ['.']]],
    [[['The cupboard held only one thing'], [': ', 'mark'], ['a dusty old key', 'detail'], ['.']], [['Mia had a secret'], [': ', 'mark'], ['she had never learned to swim', 'detail'], ['.']]],
    [[['The recipe needed three ingredients'], [': ', 'mark'], ['flour, eggs and sugar', 'detail'], ['.']], [['The picnic was ruined'], [': ', 'mark'], ['ants had invaded the sandwiches', 'detail'], ['.']]],
    [[['Only one word could describe the view'], [': ', 'mark'], ['breathtaking', 'detail'], ['.']], [['The answer was obvious'], [': ', 'mark'], ['the butler had lied', 'detail'], ['.']]],
  ];
  const COLON_PHRASE = COLON_SETS.map(([ph]) => [ph[0][0], ph[2][0]]);
  const COLON_PHRASE_PATTERN = {
    id: 'colon-phrase', name: 'Colon to add detail', blurb: 'A colon after a main clause can introduce a phrase that adds detail or sums up.',
    slots: [
      { part: 'mainclause', opts: COLON_PHRASE.map(([a]) => o(a)) },
      { part: 'punct', opts: [
        o(':', { note: 'The colon points to the detail, like a drum roll before the reveal.' }),
        o(';', bad('A semi-colon needs a main clause on both sides. What comes next is only a phrase, so use a colon.')),
      ] },
      { part: 'nounphrase', label: 'the detail', opts: COLON_PHRASE.map(([a, b]) => o(b, { need: [a] })) },
      stop('The colon adds detail. A dash would work too, but a colon is a little more formal.'),
    ],
  };
  const SEMI_CHANGE = change('I ordered a drink and my friend asked for a burger.', 'Replace the co-ordinating conjunction with a semi-colon.', [
    ['mainclause', 'I ordered a drink'],
    ['punct', ';', [[',', 'A comma can’t join two main clauses on its own. That’s a comma splice.'], [':', 'The second clause doesn’t explain the first, so use a semi-colon.']]],
    ['mainclause', 'my friend asked for a burger', [['and my friend asked for a burger', 'The semi-colon replaces ‘and’: you don’t need both.']]],
    ['punct', '.'],
  ]);
  const COLON_DASH_CHANGE = change('There were two options – fight or run.', 'Swap the dash for a colon.', [
    ['mainclause', 'There were two options'],
    ['punct', ':', [[';', 'A semi-colon needs a main clause on both sides. ‘Fight or run’ is only a phrase.']]],
    ['nounphrase', 'fight or run', [['Fight or run', 'After a colon in the middle of a sentence, carry on in lower case.']]],
    ['punct', '.'],
  ]);

  // ------------------------------------------------------------------ Year 6: less vs fewer poster
  // word → [emoji, example, the part to highlight]
  const LF_WORDS = {
    less: {
      water: ['💧', 'We should use less water when we brush our teeth.', 'less water'],
      time: ['⏰', 'We had less time to finish the test than we expected.', 'less time'],
      money: ['💷', 'I have less money now.', 'less money'],
      patience: ['🧘', 'Sam has less patience than you.', 'less patience'],
      homework: ['📝', 'We had less homework this week.', 'less homework'],
      rain: ['🌧️', 'There was less rain this summer than last summer.', 'less rain'],
    },
    fewer: {
      apples: ['🍎', 'There are fewer apples on the tree this year.', 'fewer apples'],
      books: ['📚', 'Our classroom has fewer books than the library.', 'fewer books'],
      friends: ['👫', 'Ravi invited fewer friends to his party than last year.', 'fewer friends'],
      guests: ['🎉', 'We had fewer than ten guests.', 'fewer than ten guests'],
      sweets: ['🍬', 'Dentists say we should eat fewer sweets.', 'fewer sweets'],
      mistakes: ['✏️', 'Zara made fewer mistakes in her spelling test this week.', 'fewer mistakes'],
    },
    lessthan: {
      '£5': ['💷', 'I spent less than £5 at the school fair.', 'less than £5'],
      '10 minutes': ['⏱️', 'The journey took less than 10 minutes on the train.', 'less than 10 minutes'],
      '100 kilograms': ['⚖️', 'The baby elephant weighed less than 100 kilograms at birth.', 'less than 100 kilograms'],
      '2 miles': ['📍', 'Our school is less than 2 miles from the beach.', 'less than 2 miles'],
    },
  };
  const LF_ALL = Object.assign({}, LF_WORDS.less, LF_WORDS.fewer, LF_WORDS.lessthan);
  const LESS_THAN = [['I spent', '£5', 'at the school fair'], ['The journey took', '10 minutes', 'on the train'], ['The baby elephant weighed', '100 kilograms', 'at birth'], ['Our school is', '2 miles', 'from the beach']];
  const LESS_THAN_WHY = 'When we talk about an amount of money, time, weight or distance, we use ‘less than’, even though the unit is plural.';
  const LESS_THAN_PATTERN = {
    id: 'lessthan', name: 'Exception: less than', blurb: 'Money, time, weight and distance: use ‘less than’, even with a plural.',
    slots: [
      { part: 'mainclause', label: 'start', opts: LESS_THAN.map(([s]) => o(s)) },
      { part: 'determiner', label: 'less than or fewer than?', opts: [o('less than', { note: LESS_THAN_WHY }), o('fewer than', bad(LESS_THAN_WHY))] },
      { part: 'noun', label: 'amount', opts: LESS_THAN.map(([s, n]) => o(n, { need: [s] })) },
      { part: 'prepphrase', label: 'the rest', opts: LESS_THAN.map(([s, , e]) => o(e, { need: [s] })) },
      stop('An amount of money, time, weight or distance takes ‘less than’.'),
    ],
  };
  const LESS_THAN_CHANGE = change('The journey took fewer than 10 minutes on the train.', 'Correct the mistake.', [
    ['mainclause', 'The journey took'],
    ['determiner', 'less than', [['fewer than', LESS_THAN_WHY]]],
    ['noun', '10 minutes'],
    ['prepphrase', 'on the train'],
    ['punct', '.'],
  ]);

  // ------------------------------------------------------------------ Year 6: ellipsis poster (hesitating / trailing off)
  const ELLIPSIS_SETS = [
    [[['I’m not sure'], ['… ', 'mark'], ['should we?']], [['If only she had listened'], ['…', 'mark']]],
    [[['I'], ['… ', 'mark'], ['I didn’t mean to break it.']], [['Perhaps one day, the dragon would return'], ['…', 'mark']]],
    [[['Um'], ['… ', 'mark'], ['is anyone there?']], [['She opened the letter and read the first line'], ['…', 'mark']]],
    [[['Well'], ['… ', 'mark'], ['I suppose we could try.']], [['As the lights went out, Amira realised she was not alone'], ['…', 'mark']]],
  ];
  const HESITATE = [['I’m not sure', 'should we', '?'], ['I think it was', 'no, I can’t remember', '.'], ['I didn’t mean to', 'it was an accident', '.'], ['We could try the', 'actually, never mind', '.']];
  const HESITATE_PATTERN = {
    id: 'hesitate', name: 'Ellipsis for hesitation', blurb: 'Show that someone is unsure or nervous…',
    slots: [
      { part: 'mainclause', label: 'hesitant start', opts: HESITATE.map(([a]) => o(a)) },
      { part: 'punct', label: 'ellipsis', opts: [
        o('…', { note: 'The ellipsis shows the speaker stopping to think. They are hesitating.' }),
        o(',', bad('A comma doesn’t show hesitation. Use an ellipsis to show the speaker pausing.')),
      ] },
      { part: 'mainclause', label: 'carry on', opts: merge(HESITATE.map(([a, b]) => o(b, { need: [a] }))) },
      { part: 'punct', label: 'end', opts: [o('?', { need: HESITATE.filter((h) => h[2] === '?').map((h) => h[1]) }), o('.', { need: HESITATE.filter((h) => h[2] === '.').map((h) => h[1]) })] },
    ],
  };
  const TRAIL = ['If only she had listened', 'Perhaps one day, the dragon would return', 'She opened the letter and read the first line', 'As the lights went out, Amira realised she was not alone'];
  const TRAIL_PATTERN = {
    id: 'trail', name: 'Ellipsis to trail off', blurb: 'End with an ellipsis and leave the reader thinking…',
    slots: [
      { part: 'mainclause', label: 'the thought', opts: TRAIL.map((a) => o(a)) },
      { part: 'punct', label: 'ending', opts: [
        o('…', { note: 'The thought trails off: the reader is left wondering.' }),
        o('.', bad('A full stop finishes the thought firmly. Use an ellipsis to make it trail off.')),
      ] },
    ],
  };
  const HESITATE_CHANGE = change('I’m not sure. Should we?', 'Use an ellipsis to show the speaker is hesitating.', [
    ['mainclause', 'I’m not sure'],
    ['punct', '…', [['.', 'A full stop doesn’t show hesitation. Use an ellipsis.'], [',', 'A comma doesn’t show hesitation. Use an ellipsis.']]],
    ['mainclause', 'should we', [['Should we', 'The sentence carries on after the ellipsis, so ‘should’ doesn’t need a capital letter.']]],
    ['punct', '?'],
  ]);

  // ------------------------------------------------------------------ Year 5: types of pronouns (tabbed poster)
  // **word** marks bold words in the examples
  const PRONOUN_TYPES = [
    {
      key: 'personal', name: 'Personal', focus: true, colour: '#237032', soft: '#EBFBEE', build: 'repeat',
      rule: 'Personal pronouns refer to people or objects. They can directly replace the noun in a sentence.',
      examples: [['**Emily** is going to play with the **children**.', '**She** is going to play with **them**.'], ['**Jim** eats ice cream.', '**He** eats ice cream.']],
      words: {
        I: 'I packed my bag for the school trip.', you: 'Are you coming to the football match?', he: 'Tom missed the bus, so he walked to school.',
        she: 'Aisha loves painting, and she wants to be an artist.', it: 'The kite soared high until it got stuck in a tree.', we: 'We planted sunflowers in the school garden.',
        they: 'The twins giggled because they had a secret.', me: 'Grandma gave me a book about volcanoes.', him: 'Leo was lost, so we helped him find the way.',
        her: 'Maya was upset, so we sat with her.', us: 'Our teacher read us a spooky story.', them: 'The puppies were hungry, so we fed them.',
      },
    },
    {
      key: 'possessive', name: 'Possessive', focus: true, colour: '#A61E4D', soft: '#FFF0F6', build: 'possessive',
      rule: 'Possessive pronouns are used to show who owns, or can be linked to, an item.',
      examples: [['Those pens belong to **me**.', 'Those pens are **mine**.'], ['Can you grab **Abdul’s** coat please?', 'Can you grab **his** coat please?']],
      note: '‘his’ can go before a noun (his coat) or stand on its own (the coat is his). Possessive pronouns never have an apostrophe: hers, yours, theirs.',
      words: {
        mine: 'That red scooter is mine.', yours: 'Is this water bottle yours?', his: 'Ben said the blue coat was his.',
        hers: 'The trophy on the shelf is hers.', ours: 'The tallest sandcastle on the beach was ours.', theirs: 'The twins said the muddy football was theirs.',
      },
    },
    {
      key: 'reflexive', name: 'Reflexive', colour: '#B3470B', soft: '#FFF4E6',
      rule: 'Reflexive pronouns are words ending in -self or -selves and are used when the subject and object of a sentence are the same.',
      examples: [['I hurt **myself** when I tripped on the ball.'], ['Jayne thought to **herself**, “I wonder where the glue is…”']],
      words: {
        myself: 'I made myself a cheese sandwich.', yourself: 'Be careful not to cut yourself.', himself: 'Arjun taught himself to juggle.',
        herself: 'Grace looked at herself in the mirror.', itself: 'The cat washed itself in the sunshine.', oneself: 'It is important to look after oneself.',
        ourselves: 'We enjoyed ourselves at the theme park.', yourselves: 'Help yourselves to some fruit, everyone!', themselves: 'The players gave themselves a cheer.',
      },
    },
    {
      key: 'relative', name: 'Relative', colour: '#0B7285', soft: '#E3FAFC',
      rule: 'Relative pronouns are words that begin a relative clause and add extra information to a sentence.',
      examples: [['The boy, **who** has brown hair, is called Daniel.'], ['The girl helped her friend when he fell, **which** was very kind.']],
      words: {
        that: 'This is the book that I borrowed from the library.', which: 'The museum, which opened last year, is free to visit.', who: 'My aunt, who lives in Scotland, is visiting next week.',
        whose: 'The girl whose bike was stolen reported it to the police.', whom: 'The author, whom we met last week, signed our books.', where: 'This is the park where we had our picnic.',
        when: 'I remember the day when it snowed in April.',
      },
    },
    {
      key: 'demonstrative', name: 'Demonstrative', colour: '#6741D9', soft: '#F3F0FF',
      rule: 'Demonstrative pronouns are words that show distance (in time or space) between a noun and the speaker. They can also show whether the noun is singular or plural.',
      grid: [['this', 'these'], ['that', 'those']],
      words: {
        this: 'Would you like to share some of this with me?', these: 'Would you like to share some of these with me?',
        that: 'Would you like to share some of that with me?', those: 'Would you like to share some of those with me?',
      },
      emoji: { this: '🎂', these: '🧁', that: '🎂', those: '🧁' },
    },
    {
      key: 'interrogative', name: 'Interrogative', colour: '#A65B00', soft: '#FFF9DB',
      rule: 'Interrogative pronouns allow a question to be asked about a noun.',
      groups: [['Refer to people', ['who', 'whom', 'whose']], ['Refer to things', ['which', 'what']]],
      examples: [['**Who** is talking to Amina?', '**What** kind of sweets are those?'], ['**What** have you got in your sandwich?', '**Which** topping do you prefer, pepperoni or chicken?']],
      words: {
        who: 'Who left the gate open?', whom: 'To whom should I give this letter?', whose: 'Whose is this lunchbox?',
        which: 'Which would you like, the red one or the blue one?', what: 'What is the capital of France?',
      },
    },
    {
      key: 'indefinite', name: 'Indefinite', colour: '#1971C2', soft: '#E7F5FF',
      rule: 'Indefinite pronouns are used when the noun is not specific.',
      examples: [['Has **anybody** finished their work?'], ['**Something** has gone wrong.']],
      words: {
        anything: 'Is there anything I can do to help?', anybody: 'Has anybody seen my glasses?', anyone: 'Anyone can join the choir.',
        something: 'Something is moving in the bushes.', somebody: 'Somebody left the lights on.', someone: 'Someone knocked on the door.',
        nothing: 'There was nothing in the box.', nobody: 'Nobody knew the answer.', none: 'I wanted a biscuit, but there were none left.', 'no one': 'No one was in the playground.',
      },
    },
  ];

  // ------------------------------------------------------------------ Year 5: first, second and third person posters
  const PERSON_WORDS = {
    I: 'I made a new potion today.', me: 'The cat followed me up the tower stairs.', we: 'We stirred the potion in the bubbling cauldron.', us: 'The spell turned us into frogs!',
    you: 'You open the creaky door and step inside.', your: 'Hold your breath as you dive under the waves.',
    he: 'He took a deep breath and stepped into the forest.', him: 'The dragon roared at him from the cave.', his: 'The knight polished his shield until it shone.',
    she: 'She climbed to the top of the lighthouse.', her: 'The waves crashed around her.', hers: 'The map was hers, so she led the way.',
    it: 'The dragon spread its wings, and then it flew away.', they: 'They searched the forest until sunset.', them: 'The villagers were scared, so the knight protected them.',
    their: 'The explorers packed their bags for the journey.',
  };

  // ------------------------------------------------------------------ Year 4: verb tenses poster
  // row → [label, colour, soft, challenge?, cells: past/present/future → [what it describes, verb for 'I … tennis', another example, its verb]]
  const TENSE_GRID = [
    ['simple', 'Simple', '#C2255C', '#FFF0F6', false, [
      ['Describes an action which is now complete.', 'played', 'The shop closed at five o’clock yesterday.', 'closed'],
      ['Describes a repeated action.', 'play', 'The shop closes at five o’clock every day.', 'closes'],
      ['Describes an action which is planned to take place in the future.', 'will play', 'The shop will close early tomorrow.', 'will close'],
    ]],
    ['continuous', 'Continuous', '#0B7285', '#E3FAFC', false, [
      ['Describes an action which happened in the past over a length of time.', 'was playing', 'The shop was closing when we arrived.', 'was closing'],
      ['Describes an action that is happening now.', 'am playing', 'Hurry – the shop is closing!', 'is closing'],
      ['Describes an action that will be happening for a length of time.', 'will be playing', 'The builders will be working on the shop all week.', 'will be working'],
    ]],
    ['perfect', 'Perfect', '#B3470B', '#FFF4E6', false, [
      ['Describes an action that had happened before another action took place.', 'had played', 'The shop had closed before we got there.', 'had closed'],
      ['Describes an action that has happened.', 'have played', 'Oh no – the shop has closed!', 'has closed'],
      ['Describes an action which will be finished before another action takes place.', 'will have played', 'The shop will have closed by the time we arrive.', 'will have closed'],
    ]],
    ['perfectcont', 'Perfect continuous', '#237032', '#EBFBEE', true, [
      ['Describes an action that had been happening before another action.', 'had been playing', 'We had been waiting for an hour when the shop finally opened.', 'had been waiting'],
      ['Describes an action that started in the past and is still continuing.', 'have been playing', 'The shop has been selling sweets for fifty years.', 'has been selling'],
      ['Describes an action which happens over time before another future action takes place.', 'will have been playing', 'By Friday, the builders will have been working for a whole month.', 'will have been working'],
    ]],
  ];

  // ------------------------------------------------------------------ Year 4: quantifiers poster (countable / uncountable / both)
  const QUANT_WORDS = {
    few: 'Few people came to the fair because of the rain.', many: 'There are many cars parked on the road.', several: 'Several birds are sitting in the tree.',
    'a number of': 'A number of children forgot their PE kits.', 'a great number of': 'A great number of stars twinkled in the sky.', 'a majority of': 'A majority of people said that blue was their favourite colour.',
    much: 'I have so much work to do.', little: 'He put a little sugar in his porridge.', 'very little': 'There was very little water left in the bottle.',
    'a large quantity of': 'The farmer stored a large quantity of hay for the winter.', 'a bit': 'I like a bit of cheese on my pasta.', 'a great deal of': 'Building the model took a great deal of patience.',
    less: 'Our class used less paper this week.', least: 'Of all the teams, ours made the least noise.',
    all: 'All the children cheered. All the milk had gone.', 'lots of': 'There are lots of fish in the pond. There is lots of mud by the gate.',
    enough: 'We have enough chairs. We have enough time.', more: 'Can I have more grapes? Can I have more juice?',
    most: 'Most children walk to school. Most snow melts by spring.', no: 'There were no buses. I had no sleep last night.',
    none: 'None of the biscuits were left. None of the milk was left.', 'plenty of': 'There are plenty of pencils. There is plenty of paint.',
    some: 'I ate some raisins at break time. I drank some water.', any: 'Are there any apples? Is there any bread?',
  };
  const QUANT_C = ['many', 'several', 'a number of', 'few'];
  const QUANT_U = ['a little', 'very little', 'a great deal of'];
  const QUANT_B = ['lots of', 'plenty of', 'some', 'no'];
  // start → [noun phrase, countable?, the noun]
  const QUANT_NOUNS = [
    ['We bought', [['apples at the market', 1, 'apples'], ['flour at the market', 0, 'flour']]],
    ['The chef used', [['eggs in the cake', 1, 'eggs'], ['butter in the cake', 0, 'butter']]],
    ['I drank', [['cups of tea', 1, 'cups of tea'], ['water after the race', 0, 'water']]],
    ['We spotted', [['birds in the garden', 1, 'birds'], ['snow on the hills', 0, 'snow']]],
  ];
  const QUANT_PATTERN = {
    id: 'quant', name: 'Countable or uncountable?', blurb: 'Choose a quantifier that fits the noun.',
    slots: [
      { part: 'mainclause', label: 'start', opts: QUANT_NOUNS.map(([s]) => o(s)) },
      { part: 'determiner', label: 'quantifier', opts: QUANT_C.map((q) => o(q, { note: `‘${q}’ goes with countable nouns.` }))
        .concat(QUANT_U.map((q) => o(q, { note: `‘${q}’ goes with uncountable nouns.` })), QUANT_B.map((q) => o(q, { note: `‘${q}’ goes with both countable and uncountable nouns.` }))) },
      { part: 'noun', label: 'noun', opts: QUANT_NOUNS.flatMap(([s, list]) => list.map(([n, c, key]) => o(n, {
        need: [s],
        wrong: [c ? wrongIf(QUANT_U, `You can count ${key}, but that quantifier is for uncountable nouns. Choose the other noun, or go back and pick a quantifier like many or several.`)
          : wrongIf(QUANT_C, `You can’t count ${key} one by one, but that quantifier is for countable nouns. Choose the other noun, or go back and pick a quantifier like a little.`)],
      }))) },
      stop('The quantifier tells us how much or how many.'),
    ],
  };

  // ------------------------------------------------------------------ Year 4: expressing opinions poster, turned into past-tense narration
  // past-tense phrase → [the poster's present-tense phrase, the words to highlight, a story sentence]
  const OPINION_PAST = {
    opinion: {
      'in her opinion': ['In my opinion…', 'In Goldilocks’s opinion', 'In Goldilocks’s opinion, the little chair was just right.'],
      'felt that': ['I feel that…', 'felt that', 'Goldilocks felt that the cottage was cosy.'],
      'said that': ['I would say that…', 'said that', 'Baby Bear said that his porridge was the best.'],
      'it seemed to him that': ['It seems to me that…', 'It seemed to the wolf that', 'It seemed to the wolf that the straw house would be easy to blow down.'],
      'was of the opinion that': ['I am of the opinion that…', 'was of the opinion that', 'The third little pig was of the opinion that bricks were best.'],
      personally: ['Speaking personally…', 'Personally', 'Personally, Cinderella thought that the ball was magical.'],
      'as she saw it': ['As I see it…', 'As Red Riding Hood saw it', 'As Red Riding Hood saw it, the forest path was the quickest way.'],
      'in his view': ['In my view…', 'In the giant’s view', 'In the giant’s view, Jack was nothing but a thief.'],
      'thought that': ['I think that…', 'thought that', 'The first little pig thought that the straw house was perfect.'],
    },
    reasons: {
      'told them … because': ['I tell you all this because…', 'told', 'The wolf told Red Riding Hood about the flowers because he wanted to trick her.'],
      'based his opinion on': ['I base my argument on…', 'based his opinion on', 'The third little pig based his opinion on what had happened to his brothers.'],
      'was already thinking that … because': ['I’m already thinking that because…', 'was already thinking that', 'Red Riding Hood was already thinking that something was wrong because Grandma’s ears were so big.'],
    },
    doubt: {
      'was not sure if': ['I’m not sure if…', 'was not sure if', 'Goldilocks was not sure if anyone lived in the cottage.'],
      'was not satisfied that': ['I’m not satisfied that…', 'was not satisfied that', 'The king was not satisfied that the giant had gone for good.'],
      'was not convinced that': ['I’m not convinced that…', 'was not convinced that', 'Red Riding Hood was not convinced that it was really Grandma.'],
      'doubted that': ['I doubt that…', 'doubted that', 'The second little pig doubted that sticks would keep the wolf out.'],
    },
    disagree: {
      'was of a different opinion': ['I’m sorry but I’m of a different opinion.', 'was of a different opinion', 'The third little pig was of a different opinion.'],
      'did not agree with … about': ['I don’t agree with you about…', 'did not agree with', 'Baby Bear did not agree with Mummy Bear about the porridge.'],
      'could not accept … opinion': ['Sorry, I can’t accept your opinion…', 'could not accept', 'The third little pig could not accept his brothers’ opinion that straw was strong enough.'],
    },
  };
  const OPINION_ALL = Object.assign({}, ...Object.values(OPINION_PAST));
  const DOUBTS = [['Goldilocks', 'anyone lived in the cottage', 'if'], ['The second little pig', 'sticks would keep the wolf out', 'that'], ['Red Riding Hood', 'it was really Grandma', 'that'], ['Jack', 'the beans were really magic', 'that']];
  const DOUBT_PATTERN = {
    id: 'doubt', name: 'Doubt', blurb: 'The character isn’t sure: use a past-tense doubt phrase.',
    slots: [
      { part: 'propernoun', label: 'character', opts: DOUBTS.map(([c]) => o(c, c.startsWith('The') ? { part: 'nounphrase' } : {})) },
      { part: 'verb', label: 'doubt phrase', opts: [
        o('was not sure if', { need: DOUBTS.filter((d) => d[2] === 'if').map((d) => d[0]), note: '‘was not sure if’ shows the character is uncertain.' }),
        o('was not convinced that', { need: DOUBTS.filter((d) => d[2] === 'that').map((d) => d[0]), note: '‘was not convinced that’ shows the character doubts something.' }),
        o('doubted that', { need: DOUBTS.filter((d) => d[2] === 'that').map((d) => d[0]), note: '‘doubted that’ is the past tense of ‘I doubt that…’.' }),
        o('doubts that', { need: DOUBTS.filter((d) => d[2] === 'that').map((d) => d[0]), ...bad('The story is told in the past tense, so use ‘doubted’, not ‘doubts’.') }),
        o('is not sure if', { need: DOUBTS.filter((d) => d[2] === 'if').map((d) => d[0]), ...bad('The story is told in the past tense, so use ‘was not sure if’.') }),
      ] },
      { part: 'subclause', label: 'what they doubted', opts: DOUBTS.map(([c, w]) => o(w, { need: [c] })) },
      stop('The reader can tell the character has doubts.'),
    ],
  };

  // ------------------------------------------------------------------ Year 3 data
  // sentence types: sentence → its type
  const STYPES3 = [
    ['The puppy chased the ball', 'statement'], ['Our school has a new library', 'statement'],
    ['Where did you hide the treasure', 'question'], ['Can we go to the park after lunch', 'question'],
    ['Put your coat on the hook', 'command'], ['Stir the mixture slowly', 'command'],
    ['What a huge wave that was', 'exclaim'], ['How brave you are', 'exclaim'],
    ['What is the name of a baby goat', 'question'], ['How annoying this puzzle is', 'exclaim'],
  ];
  const STATEMENTS3 = [['Michelle’s stepdad', 'works at the local butcher’s shop'], ['Our class', 'has a new reading corner'], ['Penguins', 'cannot fly'], ['I', 'have read 100 books so far this year']];
  const COMMANDS_FA3 = [['Before you go upstairs', 'put', 'the toys back in the cupboard'], ['When the bell rings', 'line up', 'by the door'], ['After you have finished', 'wash', 'your paintbrush']];
  const EXCLAIM3 = [['What', ['a generous friend you are', 'a huge wave that was', 'a mess this room is']], ['How', ['annoying this puzzle is', 'brave you are', 'tall that giraffe is']]];
  const st3 = (k) => STYPES3.filter((s) => s[1] === k).map((s) => s[0]);
  const QUESTIONS3 = [['Where', 'is my reading book'], ['When', 'does the film start'], ['Why', 'is the sky blue'], ['Who', 'left the gate open'], ['How', 'do bees make honey']];
  const COMMANDS3 = [['Mix', 'the eggs together with the flour and sugar'], ['Wash', 'your hands before lunch'], ['Turn', 'left at the traffic lights'], ['Close', 'the door quietly']];

  // contractions
  const CONTRACT3 = [['Don’t', 'do not', 'forget your PE kit'], ['I’m', 'I am', 'so excited about the trip'], ['We’re', 'we are', 'having pizza tonight'],
    ['It’s', 'it is', 'time for lunch'], ['I can’t', 'I cannot', 'find my other shoe'], ['She’s', 'she is', 'my best friend'], ['Let’s', 'let us', 'build a den']];

  // speech verbs
  const SPEECH3 = [['Can I come too', '?', 'question'], ['Where is my hat', '?', 'question'], ['Watch out', '!', 'exclaim'], ['Help me', '!', 'exclaim'], ['I found a shiny shell', ',', 'statement'], ['The baby is asleep', ',', 'statement']];
  const sp3 = (k) => SPEECH3.filter((s) => s[2] === k).map((s) => s[0]);
  const SPEECH_VERBS3 = { question: ['asked', 'wondered'], exclaim: ['shouted', 'yelled', 'screamed'], statement: ['said', 'whispered', 'explained'] };

  // joining clauses: time, place, cause
  const JOIN3 = {
    time: { label: 'Time', does: 'tells the reader when', colour: '#1971C2', soft: '#E7F5FF', words: ['when', 'before', 'after', 'while', 'until'],
      scenes: [['We put on our coats', [['before', 'we went outside'], ['when', 'it started to snow']]], ['The children cheered', [['after', 'the show finished'], ['until', 'the curtain closed']]], ['Dad read a story', [['while', 'we brushed our teeth']]]] },
    place: { label: 'Place', does: 'tells the reader where', colour: '#237032', soft: '#EBFBEE', words: ['where', 'wherever'],
      scenes: [['The puppy sat', [['where', 'the sun was warm']]], ['I will follow the map', [['wherever', 'it leads me']]], ['We stopped', [['where', 'the path split in two']]]] },
    cause: { label: 'Cause', does: 'tells the reader why, or what happened because of it', colour: '#B3470B', soft: '#FFF4E6', words: ['because', 'so', 'as'],
      scenes: [['We stayed inside', [['because', 'it was raining'], ['as', 'the wind was so strong']]], ['I was very hungry', [['so', 'I ate two sandwiches']]], ['The plants grew tall', [['because', 'we watered them every day']]]] },
  };
  const JOIN3_ORDER = ['time', 'place', 'cause'];
  function join3Pattern(k) {
    const J = JOIN3[k];
    const others = JOIN3_ORDER.filter((x) => x !== k).map((x) => JOIN3[x].words[0]);
    return {
      id: 'cj-' + k, name: `Joining with ${J.label.toLowerCase()} connectives`, blurb: `Join two clauses with a connective that ${J.does}.`,
      slots: [
        { part: 'mainclause', opts: J.scenes.map(([m]) => o(m)) },
        { part: 'conjs', label: `${J.label.toLowerCase()} connective`, opts: merge(J.scenes.flatMap(([m, links]) => links.map(([c]) => o(c, { need: [m], part: c === 'so' ? 'conjc' : 'conjs', note: `‘${c}’ ${J.does}.` }))))
          .concat(others.map((w) => o(w, bad(`‘${w}’ is a ${JOIN3_ORDER.find((x) => JOIN3[x].words[0] === w)} connective. Choose one that ${J.does}.`)))) },
        { part: 'subclause', opts: J.scenes.flatMap(([m, links]) => links.map(([c, sub]) => o(sub, { need: [`${m}&${c}`] }))) },
        stop('Two clauses joined into one sentence.'),
      ],
    };
  }
  const JOIN3_EXAMPLE = (w) => { for (const k of JOIN3_ORDER) for (const [m, links] of JOIN3[k].scenes) for (const [c, sub] of links) if (c === w) return `${m} ${c} ${sub}.`; return ''; };

  // present and past, consistently
  const TENSE3 = [['Sam', ['walks', 'walked'], 'to school', ['meets', 'met'], 'his friends at the gate'],
    ['the ducks', ['paddle', 'paddled'], 'across the pond', ['quack', 'quacked'], 'loudly'],
    ['Grandma', ['bakes', 'baked'], 'fresh bread', ['shares', 'shared'], 'it with us']];
  const NOW3 = 'Every morning', THEN3 = 'Yesterday morning';
  const NOW_MSG3 = '‘Every morning’ means it happens again and again, so use the present tense.';
  const THEN_MSG3 = '‘Yesterday morning’ means it has already happened, so use the past tense (-ed).';

  // irregular past tense
  const IRREG3 = [['Yesterday, we', 'go', 'went', 'goed', 'to the beach'], ['Last night, I', 'see', 'saw', 'seed', 'a fox in the garden'], ['At sports day, Amir', 'run', 'ran', 'runned', 'faster than everyone'],
    ['At lunchtime, the twins', 'eat', 'ate', 'eated', 'all their sandwiches'], ['In the park, Lily', 'catch', 'caught', 'catched', 'the ball with one hand'], ['On holiday, my family', 'swim', 'swam', 'swimmed', 'in the sea'],
    ['Last week, our class', 'write', 'wrote', 'writed', 'poems about winter'], ['This morning, Dad', 'take', 'took', 'taked', 'the dog for a walk'], ['At the fair, I', 'buy', 'bought', 'buyed', 'a toffee apple'], ['After school, Nana', 'come', 'came', 'comed', 'to visit us']];

  const IRREG3_PIC = { go: '🏖️', see: '🦊', run: '🏃', eat: '🥪', catch: '🥎', swim: '🏊', write: '✍️', take: '🐕', buy: '🛍️', come: '👋' };

  // Year 2 progressive jigsaw: present progressive → past progressive, with an agreement mistake for the tricksters
  const PROG2_PAIRS = [
    ['I am reading', 'I was reading', '📖', 'I was reading when the phone rang.', '', 'I were reading'],
    ['You are running', 'You were running', '🏃', 'You were running very fast at sports day.', '', 'You was running'],
    ['He is cooking', 'He was cooking', '🍳', 'He was cooking when the smoke alarm went off.', '', 'He were cooking'],
    ['She is singing', 'She was singing', '🎤', 'She was singing when the bell rang.', '', 'She were singing'],
    ['It is raining', 'It was raining', '🌧️', 'It was raining all afternoon.', '', 'It were raining'],
    ['We are swimming', 'We were swimming', '🏊', 'We were swimming in the sea.', '', 'We was swimming'],
    ['They are playing', 'They were playing', '⚽', 'They were playing football in the park.', '', 'They was playing'],
    ['Mum is painting', 'Mum was painting', '🎨', 'Mum was painting the fence.', '', 'Mum were painting'],
    ['Dad is driving', 'Dad was driving', '🚗', 'Dad was driving us to school.', '', 'Dad were driving'],
    ['Mia is dancing', 'Mia was dancing', '💃', 'Mia was dancing at the party.', '', 'Mia were dancing'],
    ['Ben is digging', 'Ben was digging', '🪣', 'Ben was digging a hole in the sand.', '', 'Ben were digging'],
    ['The baby is crying', 'The baby was crying', '👶', 'The baby was crying all night.', '', 'The baby were crying'],
  ];
  // Year 2 progressive table: subject + 'to be' → [example, words to highlight]
  const PROG2_EX = {
    'I am': ['I am practising my spellings.', 'am practising'], 'you are': ['You are walking to school.', 'are walking'],
    'he is': ['He is riding a horse.', 'is riding'], 'she is': ['She is feeding the lambs.', 'is feeding'],
    'it is': ['It is raining.', 'is raining'], 'we are': ['We are going on holiday.', 'are going'], 'they are': ['They are playing hockey.', 'are playing'],
    'I was': ['I was drawing a butterfly.', 'was drawing'], 'you were': ['You were kicking a football.', 'were kicking'],
    'he was': ['He was talking to the teacher.', 'was talking'], 'she was': ['She was singing a song.', 'was singing'],
    'it was': ['It was snowing.', 'was snowing'], 'we were': ['We were eating ice cream.', 'were eating'], 'they were': ['They were playing in the tree house.', 'were playing'],
  };

  // prepositions
  const PREP3 = [['The cat hid', ['under', 'behind'], 'the sofa', 'place'], ['The rabbit hopped', ['across', 'through'], 'the field', 'place'], ['The children walked', ['over', 'across'], 'the bridge', 'place'],
    ['The boat sailed', ['towards', 'under'], 'the lighthouse', 'place'], ['We played football', ['after', 'before'], 'school', 'time'], ['I read my book', ['during', 'after'], 'the long journey', 'time']];
  const PREP3_WORDS = { place: ['under', 'behind', 'across', 'through', 'over', 'towards', 'between', 'beside', 'into', 'on'], time: ['before', 'after', 'during', 'until'] };
  const PREP3_EXTRA = { between: 'The ball landed between the two goalposts.', beside: 'My little sister sat beside me on the bus.', into: 'The frog jumped into the pond.', on: 'The cup is on the table.', until: 'We waited until the rain stopped.' };
  const PREP3_EXAMPLE = (w) => { const hit = PREP3.find(([, ps]) => ps.includes(w)); return hit ? `${hit[0]} ${w} ${hit[2]}.` : PREP3_EXTRA[w] || ''; };

  // sentence openers of time, place and manner (same shape as the fronted adverbials mat)
  const OPENERS3 = {
    time: { label: 'Time', does: 'tells the reader when', colour: '#1971C2', soft: '#E7F5FF', words: ['Later that day', 'The next morning', 'After a while', 'Suddenly', 'At midnight', 'Soon'],
      scenes: [['Ella planted a tiny seed', [[['The next morning', 'After a while'], 'a green shoot poked through the soil'], [['Later that day'], 'she watered it carefully']]],
        ['The children set off for the castle', [[['Suddenly'], 'a dragon swooped down from the sky'], [['At midnight'], 'they finally reached the gate'], [['Soon'], 'the path became steep and rocky']]]] },
    place: { label: 'Place', does: 'tells the reader where', colour: '#237032', soft: '#EBFBEE', words: ['In the distance', 'Under the bridge', 'Behind the door', 'At the top of the hill', 'Deep in the forest', 'Next to the river'],
      scenes: [['Max climbed out of the boat', [[['In the distance'], 'he could see a tall lighthouse'], [['Next to the river'], 'an old man was fishing']]],
        ['The explorers searched for the treasure', [[['Under the bridge'], 'they found a rusty box'], [['Behind the door'], 'a narrow staircase led down into the dark'], [['Deep in the forest'], 'an owl hooted'], [['At the top of the hill'], 'a flag fluttered in the wind']]]] },
    manner: { label: 'Manner', does: 'tells the reader how', colour: '#B3470B', soft: '#FFF4E6', words: ['Slowly and carefully', 'Quickly', 'Quietly', 'Bravely', 'Nervously', 'Without a sound'],
      scenes: [['The fox spotted the chickens', [[['Slowly and carefully', 'Without a sound'], 'it crept towards the hen house'], [['Quietly'], 'it slipped under the fence']]],
        ['A spider dangled from the ceiling', [[['Bravely'], 'Leo caught it in a cup'], [['Nervously'], 'Amy backed away'], [['Quickly'], 'Dad opened the window']]]] },
  };
  const OPENERS3_ORDER = ['time', 'place', 'manner'];
  function opener3Pattern(k) {
    const T = OPENERS3[k];
    const lab = T.label.toLowerCase();
    return {
      id: 'o3-' + k, name: `Opener: ${lab}`, blurb: `Link two sentences with an opener that ${T.does}.`,
      slots: [
        { part: 'mainclause', label: 'first sentence', opts: T.scenes.map(([first]) => o(first)) },
        { part: 'punct', opts: [o('.')] },
        { part: 'fronted', label: `${lab} opener`, opts: T.scenes.flatMap(([first, links]) => links.flatMap(([advs]) => advs.map((a) => o(a, { need: [first], note: `‘${a}’ is a sentence opener of ${lab}: it ${T.does}.` })))) },
        { part: 'punct', label: 'comma', opts: [o(',', { note: 'Put a comma after the opener.' }), o('.', bad('The opener isn’t a sentence on its own. Put a comma after it and carry on.'))] },
        { part: 'mainclause', label: 'next sentence', opts: merge(T.scenes.flatMap(([, links]) => links.map(([advs, second]) => o(second, { need: advs })))) },
        stop('The opener links the second sentence to the first.'),
      ],
    };
  }

  // synonyms for overused words
  const SYN3 = {
    big: { words: ['huge', 'enormous', 'gigantic', 'massive'], nouns: [['elephant', 'stomped through the jungle'], ['wave', 'crashed onto the beach'], ['castle', 'stood on the hill']] },
    little: { words: ['tiny', 'miniature', 'teeny'], nouns: [['mouse', 'nibbled the cheese'], ['pebble', 'was stuck in my shoe'], ['ladybird', 'landed on my hand']] },
    good: { words: ['excellent', 'fantastic', 'brilliant', 'wonderful'], nouns: [['idea', 'solved the problem'], ['story', 'made everyone laugh'], ['day', 'ended with fireworks']] },
    bad: { words: ['awful', 'terrible', 'dreadful'], nouns: [['storm', 'flooded the village'], ['smell', 'came from the bin'], ['mistake', 'cost us the match']] },
  };
  const SYN3_PLAIN = { big: 'huge or enormous', little: 'tiny or miniature', good: 'excellent or fantastic', bad: 'awful or terrible' };
  const SYN3_EXAMPLE = (w) => { for (const g of Object.values(SYN3)) { const i = g.words.indexOf(w); if (i >= 0) { const [n, rest] = g.nouns[i % g.nouns.length]; return `The ${w} ${n} ${rest}.`; } } return ''; };

  // expanded noun phrases: settings and characters
  const SETTING3 = [['gate', ['creaky', 'rusty'], 'at the end of the garden', 'swung open'], ['castle', ['crumbling', 'spooky'], 'on top of the hill', 'loomed over the village'], ['forest', ['dark', 'silent'], 'behind the school', 'was full of secrets']];
  const CHARACTER3 = [['giant', ['grumpy', 'enormous'], 'with a bushy beard', 'stomped across the valley'], ['girl', ['brave', 'curious'], 'in the red wellies', 'splashed through the puddles'], ['wizard', ['wise', 'ancient'], 'with a long, silver cloak', 'raised a crooked wand']];
  function npPattern(id, name, blurb, rows, done) {
    return {
      id, name, blurb,
      slots: [
        { part: 'determiner', opts: [o('The')] },
        { part: 'adjective', opts: rows.flatMap(([, adjs]) => adjs.map((a) => o(a))) },
        { part: 'noun', opts: rows.map(([n, adjs]) => o(n, { need: adjs })) },
        { part: 'prepphrase', label: 'more detail', opts: rows.map(([n, , p]) => o(p, { need: [n], note: 'The extra detail tells the reader more about the noun.' })) },
        { part: 'verb', label: 'what happened', opts: rows.map(([n, , , v]) => o(v, { need: [n] })) },
        stop(done),
      ],
      brackets: [{ from: 0, to: 3, part: 'nounphrase', label: 'expanded noun phrase' }],
    };
  }

  // sound effects and onomatopoeia
  const SOUNDS3 = [['Crash', 'The plates smashed on the kitchen floor'], ['Splash', 'Ben jumped into the pool'], ['Buzz', 'A bee zoomed past my ear'], ['Boom', 'Thunder rumbled across the sky'],
    ['Sizzle', 'The sausages cooked in the pan'], ['Tick-tock', 'The old clock counted the seconds'], ['Pop', 'The balloon burst'], ['Hiss', 'The snake slid out from under the rock'],
    ['Whoosh', 'The superhero zoomed into the sky'], ['Zap', 'A bolt of lightning lit up the sky'], ['Kapow', 'The superhero burst through the wall']];
  const ONO_VERBS3 = [['The fire', 'crackled', 'in the fireplace'], ['The bees', 'buzzed', 'around the flowers'], ['The bacon', 'sizzled', 'in the pan'], ['The snake', 'hissed', 'at the mouse'], ['The rain', 'pattered', 'on the window']];
  const SOUND3_MAT = {
    loud: { label: 'Loud and sudden', colour: '#C92A2A', soft: '#FFF5F5', words: ['crash', 'bang', 'boom', 'pop', 'thud'] },
    water: { label: 'Water', colour: '#1971C2', soft: '#E7F5FF', words: ['splash', 'drip', 'gurgle', 'pitter-patter'] },
    animals: { label: 'Animals and insects', colour: '#237032', soft: '#EBFBEE', words: ['buzz', 'hiss', 'woof', 'squeak', 'tweet'] },
    everyday: { label: 'Everyday sounds', colour: '#6741D9', soft: '#F3F0FF', words: ['sizzle', 'tick-tock', 'crackle', 'crunch', 'ding-dong'] },
  };
  const SOUND3_EX = {
    crash: 'Crash! The plates smashed on the kitchen floor.', bang: 'Bang! The door slammed shut behind us.', boom: 'Boom! Thunder rumbled across the sky.', pop: 'Pop! The balloon burst.', thud: 'Thud! The heavy book fell off the shelf.',
    splash: 'Splash! Ben jumped into the pool.', drip: 'Drip, drip, drip went the leaky tap all night.', gurgle: 'The stream gurgled over the stones.', 'pitter-patter': 'Pitter-patter went the rain on the roof.',
    buzz: 'Buzz! A bee zoomed past my ear.', hiss: 'Hiss! The snake slid out from under the rock.', woof: 'Woof! The puppy wanted to play.', squeak: 'Squeak! A tiny mouse ran across the floor.', tweet: 'Tweet, tweet! The birds woke us up early.',
    sizzle: 'Sizzle! The sausages cooked in the pan.', 'tick-tock': 'Tick-tock! The old clock counted the seconds.', crackle: 'The fire crackled in the fireplace.', crunch: 'Crunch! Leo bit into the crisp red apple.', 'ding-dong': 'Ding-dong! Someone was at the door.',
  };

  // homophones
  const TO3 = [['We walked', 'to', 'the park'], ['I ate', 'two', 'apples for lunch'], ['This soup is', 'too', 'hot to eat'], ['She gave the book', 'to', 'her friend'], ['There were', 'two', 'cats on the wall'], ['These shoes are', 'too', 'small for me']];
  const RW3 = [['Please', 'write', 'your name at the top'], ['Turn', 'right', 'at the end of the road'], ['I like to', 'write', 'stories about dragons'], ['Hold the pencil in your', 'right', 'hand']];
  // ---- Year 3 homophone notebook: one set per page, each word with a picture and a sentence
  // [[[word, emoji, sentence], …], memory tip or '']
  const HOMO_BOOK = [
    [[['to', '➡️', 'We walked to the park after lunch.'], ['two', '✌️', 'I have two pet rabbits.'], ['too', '🥵', 'This soup is too hot to eat.']], '‘two’ has a w, like twin and twelve. ‘too’ has too many o’s!'],
    [[['right', '✅', 'Well done, that is the right answer!'], ['write', '✍️', 'Please write your name at the top.']], 'You write with your hand: w-r-i-t-e.'],
    [[['there', '👉', 'Put the box over there.'], ['their', '🏠', 'The children walked to their house.'], ['they’re', '🏃', 'They’re running in a race.']], '‘there’ has ‘here’ inside it. It’s about places. ‘they’re’ = they are.'],
    [[['I', '🙋', 'I like to eat strawberries.'], ['eye', '👁️', 'The pirate wore a patch over one eye.']], '‘eye’ looks like a face: two e’s for eyes and a y for a nose!'],
    [[['piece', '🥧', 'Can I have a piece of pie, please?'], ['peace', '🕊️', 'The dove is a sign of peace.']], 'A piece of pie.'],
    [[['hole', '🕳️', 'The rabbit hopped down a hole.'], ['whole', '🎂', 'Tom ate the whole cake!']], ''],
    [[['be', '🏞️', 'We will be at the park at three o’clock.'], ['bee', '🐝', 'A bee buzzed around the flowers.']], ''],
    [[['see', '👀', 'I can see a boat far away.'], ['sea', '🌊', 'We paddled in the sea.']], 'You see with your eyes: two e’s, like two eyes.'],
    [[['new', '🆕', 'Ella wore her new shoes to school.'], ['knew', '💡', 'Sam knew the answer straight away.']], '‘knew’ comes from ‘know’. Both have a silent k.'],
    [[['no', '🚫', 'There are no biscuits left.'], ['know', '🧠', 'I know how to tie my shoelaces.']], ''],
    [[['hear', '🎧', 'Can you hear the music?'], ['here', '📍', 'Come and sit here, next to me.']], 'You hear with your ear!'],
    [[['one', '1️⃣', 'There is one sweet left in the jar.'], ['won', '🏆', 'Our team won the match!']], ''],
    [[['sun', '☀️', 'The sun is shining brightly.'], ['son', '👦', 'Mrs Patel walked her son to school.']], ''],
    [[['ate', '🍽️', 'The hungry dog ate all of its dinner.'], ['eight', '🕷️', 'A spider has eight legs.']], ''],
    [[['for', '🎁', 'This present is for you.'], ['four', '4️⃣', 'A car has four wheels.']], ''],
    [[['pair', '🧦', 'I need a clean pair of socks.'], ['pear', '🍐', 'I had a juicy pear for my snack.']], 'Eat a pear!'],
    [[['blue', '🔵', 'The sky is bright blue today.'], ['blew', '🎈', 'Dad blew up the balloons for the party.']], '‘blew’ is the past of ‘blow’.'],
    [[['witch', '🧙', 'The witch flew away on her broomstick.'], ['which', '🤔', 'Which book would you like to read?']], '‘which’ is a question word, like what, where and when.'],
    [[['your', '🎒', 'Is this your bag?'], ['you’re', '🤝', 'You’re my best friend.']], '‘you’re’ = you are.'],
    [[['knight', '🛡️', 'The brave knight rode to the castle.'], ['night', '🌙', 'Owls hunt at night.']], ''],
    [[['meet', '👋', 'Let’s meet at the school gate.'], ['meat', '🍖', 'The lion ate the meat.']], 'Eat meat!'],
    [[['through', '🚇', 'The train went through the tunnel.'], ['threw', '⚾', 'Jack threw the ball to his sister.']], '‘threw’ is the past of ‘throw’.'],
    [[['heard', '👂', 'I heard a noise outside.'], ['herd', '🐄', 'A herd of cows stood in the field.']], 'You heard it with your ear.'],
    [[['great', '🌟', 'We had a great time at the zoo.'], ['grate', '🧀', 'Can you grate the cheese, please?']], ''],
    [[['bury', '🦴', 'The dog likes to bury its bone.'], ['berry', '🫐', 'The bird ate a juicy berry.']], ''],
    [[['flour', '🌾', 'We need flour to make bread.'], ['flower', '🌷', 'Amira picked a yellow flower.']], ''],
    [[['tail', '🐕', 'The puppy wagged its tail.'], ['tale', '📖', 'Grandpa told us a funny tale.']], ''],
    [[['sail', '⛵', 'The boat has a big white sail.'], ['sale', '🏷️', 'The shop is having a sale.']], ''],
    [[['bear', '🐻', 'The bear caught a fish in the river.'], ['bare', '🦶', 'We walked on the sand in bare feet.']], ''],
    [[['knot', '🪢', 'Can you tie a knot in the rope?'], ['not', '❌', 'We are not allowed to run in the corridor.']], ''],
    [[['brake', '🚲', 'Use the brake to stop your bike.'], ['break', '🏺', 'Be careful not to break the vase.']], ''],
    [[['fair', '🎡', 'We rode the big wheel at the fair.'], ['fare', '🎫', 'We paid the bus fare.']], ''],
    [[['main', '🛣️', 'The shop is on the main road.'], ['mane', '🦁', 'The lion shook his shaggy mane.']], ''],
    [[['missed', '🚌', 'We missed the bus this morning.'], ['mist', '🌫️', 'Thick mist covered the hills.']], '‘missed’ is the past of ‘miss’.'],
    [[['plain', '📄', 'Draw on a plain piece of paper.'], ['plane', '✈️', 'We flew to Spain on a plane.']], ''],
    [[['whose', '🧥', 'Whose coat is on the floor?'], ['who’s', '🚪', 'Who’s knocking at the door?']], '‘who’s’ = who is.'],
  ];

  const HOMO3 = {
    to: ['shows where something is going (towards), or comes before a verb', 'We walked to the park.'],
    two: ['is the number 2', 'I ate two apples for lunch.'],
    too: ['means ‘as well’ or ‘more than enough’', 'This soup is too hot to eat.'],
    right: ['means correct, or the opposite of left', 'Turn right at the end of the road.'],
    write: ['means to put words on paper', 'Please write your name at the top.'],
  };
  const HOMO3_WHY = { to: '‘to’ shows where something is going (towards). That’s the one we need here.', two: 'This is the number 2, so use ‘two’.', too: '‘too’ means ‘more than enough’ (or ‘as well’). That’s the one we need here.',
    right: '‘right’ means correct, or the opposite of left. That’s the one we need here.', write: 'To put words on paper, use ‘write’.' };
  function homoPattern(id, name, blurb, rows, words, parts) {
    return {
      id, name, blurb,
      slots: [
        { part: 'mainclause', label: 'start', opts: rows.map(([s]) => o(s)) },
        { part: parts[words[0]], label: 'which word?', opts: words.map((w) => o(w, { part: parts[w], note: `‘${w}’ ${HOMO3[w][0]}.`,
          wrong: words.filter((x) => x !== w).map((x) => wrongIf(rows.filter((r) => r[1] === x).map((r) => r[0]), HOMO3_WHY[x])) })) },
        { part: 'prepphrase', label: 'rest of the sentence', opts: rows.map(([s, , r]) => o(r, { need: [s] })) },
        stop('Homophones sound the same but have different meanings and spellings.'),
      ],
    };
  }

  // -s, -ed and -ing
  const ING3 = [['Mia is', 'making', 'makeing', 'Drop the e before adding -ing: make → making.', 'a birthday card'], ['The frog is', 'hopping', 'hoping', '‘hoping’ means wishing! For jumping, double the p: hop → hopping.', 'onto a lily pad'],
    ['We are', 'swimming', 'swiming', 'After a short vowel, double the last letter: swim → swimming.', 'in the sea'], ['The dog is', 'digging', 'diging', 'After a short vowel, double the last letter: dig → digging.', 'in the garden'],
    ['Dad is', 'baking', 'bakeing', 'Drop the e before adding -ing: bake → baking.', 'a cake'], ['The children are', 'playing', 'plaing', 'For most verbs, just add -ing: play → playing.', 'in the snow']];
  const ED3 = [['Yesterday, we', 'stopped', 'stoped', 'After a short vowel, double the last letter: stop → stopped.', 'at the shop'], ['Last week, Grandma', 'baked', 'bakeed', 'The verb already ends in e, so just add -d: bake → baked.', 'some biscuits'],
    ['The audience', 'clapped', 'claped', 'After a short vowel, double the last letter: clap → clapped.', 'loudly'], ['This morning, I', 'jumped', 'jumpped', '‘jump’ ends in two consonants, so just add -ed: jump → jumped.', 'over a puddle'],
    ['Ali', 'smiled', 'smileed', 'The verb already ends in e, so just add -d: smile → smiled.', 'at the baby']];
  function endingPattern(id, name, blurb, rows, done) {
    return {
      id, name, blurb,
      slots: [
        { part: 'subject', label: 'start', opts: rows.map(([s]) => o(s)) },
        { part: 'verb', opts: rows.flatMap(([s, right, wrongSp, why]) => [o(right, { need: [s], note: 'Spelled correctly!' }), o(wrongSp, { need: [s], ...bad(why) })]) },
        { part: 'prepphrase', label: 'rest of the sentence', opts: rows.map(([s, , , , r]) => o(r, { need: [s], part: /^(a |some )/.test(r) ? 'object' : /^(loudly)$/.test(r) ? 'adverb' : 'prepphrase' })) },
        stop(done),
      ],
    };
  }
  const vline3 = (base, forms) => [[`${base} → `]].concat(...forms.map(([stem, end], i) => [[(i ? ', ' : '') + stem], [end, 'end']]));
  const ENDINGS3_SETS = [
    [vline3('jump', [['jump', 's'], ['jump', 'ed'], ['jump', 'ing']]), vline3('make', [['make', 's'], ['mak', 'ing']]), vline3('hop', [['hop', 's'], ['hop', 'ped'], ['hop', 'ping']])],
    [vline3('play', [['play', 's'], ['play', 'ed'], ['play', 'ing']]), vline3('smile', [['smile', 's'], ['smile', 'd'], ['smil', 'ing']]), vline3('stop', [['stop', 's'], ['stop', 'ped'], ['stop', 'ping']])],
    [vline3('walk', [['walk', 's'], ['walk', 'ed'], ['walk', 'ing']]), vline3('dance', [['dance', 's'], ['dance', 'd'], ['danc', 'ing']]), vline3('clap', [['clap', 's'], ['clap', 'ped'], ['clap', 'ping']])],
  ];

  // Year 3 verb ending jigsaw: [verb, with ending, picture, sentence, spelling rule, misspelt trickster]
  const R3 = { add: 'Just add the ending.', ing_e: 'It ends in e. Drop the e, then add -ing.', ed_e: 'It ends in e. Just add -d.', dbl: 'Short vowel and one consonant. Double the last letter.' };
  const END3_ING = [
    ['jump', 'jumping', '🤸', 'The frogs are jumping into the pond.', R3.add, 'jumpping'], ['play', 'playing', '⚽', 'We are playing in the snow.', R3.add, 'plaing'],
    ['walk', 'walking', '🚶', 'They are walking to school.', R3.add, 'walkking'], ['make', 'making', '🎂', 'Mia is making a birthday card.', R3.ing_e, 'makeing'],
    ['smile', 'smiling', '😊', 'The baby is smiling at me.', R3.ing_e, 'smileing'], ['dance', 'dancing', '💃', 'Leo is dancing at the party.', R3.ing_e, 'danceing'],
    ['ride', 'riding', '🚲', 'I am riding my bike.', R3.ing_e, 'rideing'], ['hope', 'hoping', '🤞', 'I am hoping it will snow.', R3.ing_e, 'hopeing'],
    ['hop', 'hopping', '🐸', 'The frog is hopping onto a lily pad.', R3.dbl, 'hoping'], ['swim', 'swimming', '🏊', 'We are swimming in the sea.', R3.dbl, 'swiming'],
    ['run', 'running', '🏃', 'Amir is running in the race.', R3.dbl, 'runing'], ['clap', 'clapping', '👏', 'The audience is clapping loudly.', R3.dbl, 'claping'],
    ['dig', 'digging', '🐕', 'The dog is digging in the garden.', R3.dbl, 'diging'],
  ];
  const END3_ED = [
    ['jump', 'jumped', '🤸', 'I jumped over a puddle.', R3.add, 'jumpped'], ['play', 'played', '⚽', 'We played football after school.', R3.add, 'plaied'],
    ['walk', 'walked', '🚶', 'Ben walked to the park.', R3.add, 'walkked'], ['bake', 'baked', '🧁', 'Grandma baked some biscuits.', R3.ed_e, 'bakeed'],
    ['smile', 'smiled', '😊', 'The baby smiled at me.', R3.ed_e, 'smileed'], ['dance', 'danced', '💃', 'Mia danced at the party.', R3.ed_e, 'danceed'],
    ['hope', 'hoped', '🤞', 'We hoped it would be sunny.', R3.ed_e, 'hopeed'], ['hop', 'hopped', '🐸', 'The frog hopped onto a lily pad.', R3.dbl, 'hoped'],
    ['stop', 'stopped', '🛑', 'The bus stopped outside school.', R3.dbl, 'stoped'], ['clap', 'clapped', '👏', 'The audience clapped loudly.', R3.dbl, 'claped'],
    ['skip', 'skipped', '🪢', 'The girls skipped across the playground.', R3.dbl, 'skiped'], ['drop', 'dropped', '🍦', 'I dropped my ice cream.', R3.dbl, 'droped'],
  ];

  // Year 3 prefixes and suffixes jigsaw: [meaning, word, picture, sentence, rule, made-up trickster]
  const RE3 = 're- means again.', IN3 = 'in- means not.', MENT3 = '-ment turns a verb into a noun.', NESS3 = '-ness turns an adjective into a noun.',
    NESSY3 = '-ness makes a noun. Change the y to i first: happy → happiness.', LESS3 = '-less means without, and it has two s’s!', FUL3 = '-ful means full of, and it has only one l!';
  const AFFJ3_PRE = [
    ['write again', 'rewrite', '✍️', 'Please rewrite your sentence neatly.', RE3, 'unwrite'], ['do again', 'redo', '🔁', 'We had to redo the puzzle.', RE3, 'disdo'],
    ['fill again', 'refill', '🥤', 'Can I refill my water bottle?', RE3, 'unfill'], ['build again', 'rebuild', '🧱', 'The builders will rebuild the old wall.', RE3, 'unbuild'],
    ['play again', 'replay', '▶️', 'Let’s replay the last level.', RE3, 'unplay'], ['not correct', 'incorrect', '❌', 'Sadly, my answer was incorrect.', IN3, 'uncorrect'],
    ['not visible', 'invisible', '👻', 'The magic cloak made the wizard invisible.', IN3, 'unvisible'], ['not complete', 'incomplete', '🧩', 'The jigsaw is incomplete – a piece is missing.', IN3, 'uncomplete'],
    ['not expensive', 'inexpensive', '💷', 'The pencils were inexpensive.', IN3, 'unexpensive'], ['not active', 'inactive', '🛋️', 'The volcano has been inactive for years.', IN3, 'unactive'],
  ];
  const AFFJ3_NOUN = [
    ['being excited', 'excitement', '🎉', 'The children squealed with excitement.', MENT3, 'excitness'], ['enjoying something', 'enjoyment', '🎢', 'The rollercoaster gave us lots of enjoyment.', MENT3, 'enjoyness'],
    ['paying for something', 'payment', '💳', 'The shop took my payment.', MENT3, 'payness'], ['moving', 'movement', '🕺', 'I saw a movement in the bushes.', MENT3, 'moveness'],
    ['agreeing', 'agreement', '🤝', 'We came to an agreement.', MENT3, 'agreeness'], ['being kind', 'kindness', '💗', 'Thank you for your kindness.', NESS3, 'kindment'],
    ['being happy', 'happiness', '😊', 'The puppy filled our home with happiness.', NESSY3, 'happyness'], ['being dark', 'darkness', '🌑', 'The owl hunted in the darkness.', NESS3, 'darkment'],
    ['being ill', 'illness', '🤒', 'Grandad is getting over his illness.', NESS3, 'illment'], ['being sad', 'sadness', '😢', 'There was sadness when our class pet died.', NESS3, 'sadment'],
  ];
  const AFFJ3_LESS = [
    ['without care', 'careless', '⚠️', 'Leaving the gate open was careless.', LESS3, 'careles'], ['without fear', 'fearless', '🦁', 'The fearless knight faced the dragon.', LESS3, 'fearles'],
    ['without an end', 'endless', '♾️', 'The journey felt endless.', LESS3, 'endles'], ['without harm', 'harmless', '🐛', 'This little spider is harmless.', LESS3, 'harmles'],
    ['without hope', 'hopeless', '😩', 'I felt hopeless when I lost my homework.', LESS3, 'hopeles'], ['without a use', 'useless', '🗑️', 'A broken umbrella is useless.', LESS3, 'useles'],
    ['full of hope', 'hopeful', '🤞', 'We are hopeful that it will be sunny.', FUL3, 'hopefull'], ['full of use', 'useful', '🧰', 'A torch is useful in a power cut.', FUL3, 'usefull'],
    ['full of care', 'careful', '🦺', 'Be careful on the climbing frame.', FUL3, 'carefull'], ['full of fear', 'fearful', '😨', 'The fearful kitten hid under the bed.', FUL3, 'fearfull'],
  ];

  // prefixes and suffixes
  const AFF3 = [['Please', 'rewrite', 'verb', 'your sentence neatly', 'unwrite', '‘un-’ means not. To write something again, use the prefix re-: rewrite.'],
    ['Sadly, my answer was', 'incorrect', 'adjective', 'this time', 'uncorrect', 'We don’t say uncorrect. The prefix in- means not: incorrect.'],
    ['The children squealed with', 'excitement', 'noun', 'at the fair', 'excitness', 'Use -ment to make the noun: excite → excitement.'],
    ['Thank you for your', 'kindness', 'noun', 'today', 'kindment', 'Use -ness to make a noun from ‘kind’: kindness.'],
    ['Leaving the gate open was', 'careless', 'adjective', 'of me', 'careness', '‘careness’ isn’t a word. We need an adjective that means ‘without care’: careless.'],
    ['The magic cloak made the wizard', 'invisible', 'adjective', 'to the guards', 'unvisible', 'We don’t say unvisible. The prefix in- means not: invisible.']];
  const AFFIX3 = {
    're-': ['means ‘again’', 'We had to redo the puzzle when it fell on the floor.', 'redo'],
    'in-': ['means ‘not’', 'The magic cloak made the wizard invisible.', 'invisible'],
    '-ment': ['turns a verb into a noun', 'The children squealed with excitement.', 'excitement'],
    '-ness': ['turns an adjective into a noun', 'Thank you for your kindness.', 'kindness'],
    '-less': ['means ‘without’', 'Leaving the gate open was careless.', 'careless'],
  };

  // putting events in order
  const STORIES3 = [['Jack swapped the cow for some magic beans', 'an enormous beanstalk grew overnight', 'Jack climbed up it to the giant’s castle'],
    ['we mixed the flour, eggs and sugar', 'we poured the mixture into a tin', 'we baked the cake for thirty minutes'],
    ['a tiny caterpillar hatched from an egg', 'it ate lots and lots of leaves', 'it turned into a beautiful butterfly']];

  // ------------------------------------------------------------------ Years 5 and 6: advanced expanded noun phrases
  // compound adjective → [example sentence, the expanded noun phrase in it]
  const COMPOUND_ADJ = {
    character: { label: 'Personality', does: 'describes what someone is like', colour: '#C2255C', soft: '#FFF0F6', words: {
      'bad-tempered': ['The bad-tempered child stamped her feet.', 'The bad-tempered child'],
      'well-mannered': ['The well-mannered children always say please and thank you.', 'The well-mannered children'],
      'kind-hearted': ['A kind-hearted stranger returned my lost purse.', 'A kind-hearted stranger'],
      'quick-witted': ['The quick-witted detective solved the mystery in minutes.', 'The quick-witted detective'],
      'good-natured': ['Our good-natured dog lets the kittens climb all over him.', 'Our good-natured dog'],
      'light-hearted': ['Grandpa told a light-hearted story about his childhood.', 'a light-hearted story about his childhood'],
    } },
    appearance: { label: 'Appearance', does: 'describes what someone or something looks like', colour: '#1971C2', soft: '#E7F5FF', words: {
      'wide-eyed': ['The wide-eyed toddler stared at the fireworks.', 'The wide-eyed toddler'],
      'googly-eyed': ['A large, googly-eyed monster lurched out of the cave.', 'A large, googly-eyed monster'],
      'curly-haired': ['The curly-haired girl in the yellow raincoat splashed through the puddles.', 'The curly-haired girl in the yellow raincoat'],
      'long-legged': ['A long-legged heron waded through the shallow water.', 'A long-legged heron'],
      'red-cheeked': ['The red-cheeked runners crossed the finish line.', 'The red-cheeked runners'],
      'broad-shouldered': ['A broad-shouldered knight guarded the castle gate.', 'A broad-shouldered knight'],
    } },
    colour: { label: 'Colour and light', does: 'paints a picture of colour or light', colour: '#5F3DC4', soft: '#F3F0FF', words: {
      'midnight-black': ['The midnight-black raven perched on the tree.', 'The midnight-black raven'],
      'snow-white': ['A snow-white owl swooped across the field.', 'A snow-white owl'],
      'sky-blue': ['She wore a sky-blue dress with silver buttons.', 'a sky-blue dress with silver buttons'],
      'sun-drenched': ['We spent the whole day on a sun-drenched beach.', 'a sun-drenched beach'],
      'star-soaked': ['Lyla looked up at the beautiful, star-soaked skies.', 'the beautiful, star-soaked skies'],
      'silver-tipped': ['The wolf had a thick, silver-tipped tail.', 'a thick, silver-tipped tail'],
    } },
    time: { label: 'Time, age and fame', does: 'tells the reader how old, rare or famous something is', colour: '#B3470B', soft: '#FFF4E6', words: {
      'once-in-a-lifetime': ['Seeing the Northern Lights was a once-in-a-lifetime experience.', 'a once-in-a-lifetime experience'],
      'world-famous': ['The film starred many world-famous actors.', 'many world-famous actors'],
      'old-fashioned': ['He drives an old-fashioned car with a convertible roof.', 'an old-fashioned car with a convertible roof'],
      'long-forgotten': ['The explorers discovered an ancient, long-forgotten temple.', 'an ancient, long-forgotten temple'],
      'brand-new': ['Mia rode her brand-new bike to school.', 'her brand-new bike'],
      'well-known': ['A well-known author visited our school.', 'A well-known author'],
    } },
  };
  const COMPOUND_ORDER = ['character', 'appearance', 'colour', 'time'];
  const COMPOUND_ALL = Object.assign({}, ...COMPOUND_ORDER.map((k) => COMPOUND_ADJ[k].words));
  // noun → [compound adjectives that fit, what happened]
  const ADVNP_ROWS = [['child', ['bad-tempered', 'red-faced'], 'stamped her feet'], ['raven', ['midnight-black', 'beady-eyed'], 'perched on the tree'],
    ['actors', ['world-famous', 'well-known'], 'arrived at the premiere'], ['children', ['well-mannered', 'kind-hearted'], 'always say please and thank you'],
    ['monster', ['googly-eyed', 'long-legged'], 'lurched out of the cave']];
  const ADVNP_AFTER = [['monster', 'large', 'with googly eyes', 'lurched out of the cave'], ['car', 'old-fashioned', 'with a convertible roof', 'rumbled down the lane'],
    ['house', 'crumbling', 'at the end of the lane', 'stood empty'], ['girl', 'curly-haired', 'in the yellow raincoat', 'splashed through the puddles']];
  const ADVNP_TWO = [['Lyla looked up at the', 'beautiful', 'star-soaked', 'skies'], ['We tiptoed past the', 'enormous', 'bad-tempered', 'giant'],
    ['The explorers discovered an', 'ancient', 'long-forgotten', 'temple'], ['Dad cooked some', 'delicious', 'mouth-watering', 'pancakes']];
  const ADVNP_UNIT = {
    id: 'advnp', title: 'Advanced expanded noun phrases', short: 'Advanced noun phrases', icon: '🔍', mats: ['compoundadj'],
    teach: [
      'An <strong>expanded noun phrase</strong> adds detail to a noun. The whole phrase includes the <strong>determiner</strong>, any <strong>adjectives</strong> and any detail <strong>after</strong> the noun: <em>the beautiful, star-soaked skies</em>.',
      'Advanced writers use <strong>compound adjectives</strong>: two or more words joined with <strong>hyphens</strong> to make one adjective, such as <em>bad-tempered, world-famous, midnight-black, once-in-a-lifetime</em>.',
      'Detail can come <strong>before</strong> the noun (adjectives) or <strong>after</strong> it (a preposition phrase): <em>the large, googly-eyed monster</em> · <em>the large monster with googly eyes</em>.',
      'Use a <strong>comma</strong> between two adjectives if you could put ‘and’ between them: <em>the beautiful, star-soaked skies</em>.',
      'An expanded noun phrase doesn’t always need two adjectives. One well-chosen adjective can be enough!',
      'When you underline an expanded noun phrase, include <strong>all</strong> of it: the determiner too.',
    ],
    patterns: [
      {
        id: 'compound', name: 'Compound adjective', blurb: 'Join words with a hyphen to make one powerful adjective.',
        brackets: [{ from: 0, to: 2, part: 'nounphrase', label: 'expanded noun phrase' }],
        slots: [
          { part: 'determiner', opts: [o('The')] },
          { part: 'adjective', label: 'compound adjective', opts: ADVNP_ROWS.flatMap(([, adjs]) => adjs.map((a) => o(a, { note: `‘${a}’ is a compound adjective. The hyphen joins the words into one adjective.` })))
            .concat([o('bad tempered', bad('Join the two words with a hyphen so they work as one adjective: bad-tempered.')), o('world famous', bad('Join the two words with a hyphen so they work as one adjective: world-famous.'))]) },
          { part: 'noun', opts: ADVNP_ROWS.map(([n, adjs]) => o(n, { need: adjs })) },
          { part: 'mainclause', label: 'what happened', opts: ADVNP_ROWS.map(([n, , r]) => o(r, { need: [n], part: 'verb' })) },
          stop('A compound adjective makes the noun phrase precise and vivid.'),
        ],
      },
      {
        id: 'after', name: 'Detail after the noun', blurb: 'Add a preposition phrase after the noun for even more detail.',
        brackets: [{ from: 0, to: 3, part: 'nounphrase', label: 'expanded noun phrase' }],
        slots: [
          { part: 'determiner', opts: [o('The')] },
          { part: 'adjective', opts: ADVNP_AFTER.map(([, a]) => o(a)) },
          { part: 'noun', opts: ADVNP_AFTER.map(([n, a]) => o(n, { need: [a] })) },
          { part: 'prepphrase', label: 'detail after the noun', opts: ADVNP_AFTER.map(([n, , p]) => o(p, { need: [n], note: 'This preposition phrase adds detail after the noun. It is still part of the noun phrase.' })) },
          { part: 'verb', label: 'what happened', opts: ADVNP_AFTER.map(([n, , , v]) => o(v, { need: [n] })) },
          stop('Detail before and after the noun!'),
        ],
      },
      {
        id: 'two', name: 'Two adjectives and a comma', blurb: 'An adjective, a comma, then a compound adjective.',
        slots: [
          { part: 'mainclause', label: 'start', opts: ADVNP_TWO.map(([s]) => o(s)) },
          { part: 'adjective', opts: ADVNP_TWO.map(([s, a]) => o(a, { need: [s] })) },
          { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma separates the two adjectives. You could say ‘and’ between them.' }), o('.', bad('The sentence isn’t finished: put a comma between the two adjectives.'))] },
          { part: 'adjective', label: 'compound adjective', opts: ADVNP_TWO.map(([s, , c]) => o(c, { need: [s] })) },
          { part: 'noun', opts: ADVNP_TWO.map(([s, , , n]) => o(n, { need: [s] })) },
          stop('Two carefully chosen adjectives, separated by a comma.'),
        ],
      },
    ],
    changes: [
      change('The ______ children always say please and thank you.', 'Choose the most appropriate compound adjective.', [
        ['determiner', 'The'],
        ['adjective', 'well-mannered', [['wide-eyed', '‘wide-eyed’ means amazed or surprised. Which word describes children who say please and thank you?'], ['bad-tempered', '‘bad-tempered’ children would be grumpy, not polite!']]],
        ['noun', 'children'], ['verb', 'always say please and thank you'], ['punct', '.'],
      ]),
      change('The bad tempered child stamped her feet.', 'Add the missing hyphen to make a compound adjective.', [
        ['determiner', 'The'],
        ['adjective', 'bad-tempered', [['bad tempered', 'Join the two words with a hyphen so they work as one adjective: bad-tempered.']]],
        ['noun', 'child'], ['verb', 'stamped'], ['object', 'her feet'], ['punct', '.'],
      ]),
      change('The film starred actors.', 'Expand the noun phrase ‘actors’ with a determiner and a compound adjective.', [
        ['nounphrase', 'The film'], ['verb', 'starred'], ['determiner', 'many'],
        ['adjective', 'world-famous', [['world famous', 'Use a hyphen to join the two words: world-famous.']]],
        ['noun', 'actors'], ['punct', '.'],
      ]),
    ],
  };

  // ------------------------------------------------------------------ FANBOYS and A WHITE BUS
  // co-ordinating conjunctions (compound sentences): [main clause 1, conjunction, main clause 2]
  const FANBOYS_EX = [
    ['We wrapped up warmly,', 'for', 'the wind was bitter'],
    ['The wind howled', 'and', 'the rain lashed against the windows'],
    ['Tom did not like the dark,', 'nor', 'did he like the strange noises'],
    ['The path was steep', 'but', 'we kept climbing'],
    ['We could wait for help', 'or', 'we could find our own way out'],
    ['The house looked empty,', 'yet', 'a light glowed in the attic window'],
    ['It was getting dark', 'so', 'we headed home'],
    ['The path was steep', 'so', 'we took our time'],
    ['It was getting dark', 'and', 'the wind grew stronger'],
    ['It was getting dark', 'but', 'we still had miles to go'],
  ];
  const FANBOYS_DOES = {
    for: 'gives a reason (it sounds quite formal, and has a comma before it)', and: 'adds another idea', nor: 'adds another ‘not’ idea: the words after it swap round (nor did he…)',
    but: 'shows a contrast', or: 'gives a choice', yet: 'shows a surprising contrast', so: 'shows a result',
  };
  const FANBOYS_COLOURS = { for: ['#E8590C', '#FFE8CC'], and: ['#F08C00', '#FFF3BF'], nor: ['#E0B400', '#FFF9DB'], but: ['#2F9E44', '#EBFBEE'], or: ['#1C7ED6', '#E7F5FF'], yet: ['#7048E8', '#F3F0FF'], so: ['#D6336C', '#FFF0F6'] };
  // subordinating conjunctions (complex sentences): [conjunction, 'first' or 'end', subordinate clause, main clause]
  const AWHITEBUS_EX = [
    ['although', 'first', 'the rain was heavy', 'the match continued'],
    ['after', 'first', 'the bell rang', 'everyone rushed outside'],
    ['as', 'first', 'the wind howled through the trees', 'Ella crept towards the cabin'],
    ['when', 'first', 'the volcano erupted', 'the villagers fled to the hills'],
    ['whenever', 'first', 'it snows', 'we build an enormous snowman'],
    ['whatever', 'first', 'happens', 'stay close to the path'],
    ['whether', 'first', 'it rains or shines', 'the race will go ahead'],
    ['whereas', 'end', 'tortoises are built for protection', 'Cheetahs are built for speed,'],
    ['if', 'first', 'you listen carefully', 'you can hear the sea'],
    ['in order that', 'end', 'the princess could sleep safely', 'The knight stood guard all night'],
    ['in case', 'end', 'it rains', 'Take an umbrella'],
    ['though', 'first', 'he was exhausted', 'Sam finished the race'],
    ['till', 'end', 'the sun went down', 'We waited by the gate'],
    ['that', 'end', 'something was wrong', 'Mia knew'],
    ['even though', 'first', 'the sea was rough', 'the lifeboat crew set off'],
    ['even if', 'first', 'it snows', 'the school will stay open'],
    ['because', 'end', 'the storm was too dangerous', 'The children stayed inside'],
    ['before', 'first', 'the sun rose', 'the explorers packed up their camp'],
    ['until', 'end', 'the hens were asleep', 'The fox waited silently'],
    ['unless', 'first', 'we hurry', 'we will miss the boat'],
    ['since', 'first', 'the bridge had collapsed', 'the villagers had to take the long way round'],
  ];
  const AWHITEBUS_DOES = {
    although: 'shows a contrast', after: 'tells us when (afterwards)', as: 'tells us when (at the same time), or gives a reason',
    when: 'tells us when', whenever: 'means ‘every time that’', whatever: 'means ‘no matter what’', whether: 'shows two possibilities', whereas: 'compares two different things',
    if: 'shows a condition: what needs to happen first', 'in order that': 'gives a purpose', 'in case': 'prepares for something that might happen',
    though: 'shows a contrast', till: 'means ‘until’ (it is a little less formal)', that: 'introduces what someone knows, thinks or says',
    'even though': 'shows a strong contrast', 'even if': 'means ‘whether or not’', because: 'gives a reason', before: 'tells us when (earlier)',
    until: 'tells us up to what time', unless: 'means ‘if not’', since: 'gives a reason, or tells us from what time',
  };
  const AWHITEBUS_GROUPS = [['A', ['although', 'after', 'as']], ['WH', ['when', 'whenever', 'whatever', 'whether', 'whereas']], ['I', ['if', 'in order that', 'in case']], ['T', ['though', 'till', 'that']], ['E', ['even though', 'even if']], ['B', ['because', 'before']], ['U', ['until', 'unless']], ['S', ['since']]];
  const capFirst = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  function awhitebusSentence([c, order, sub, main]) {
    return order === 'first' ? `${capFirst(c)} ${sub}, ${main}.` : `${main} ${c} ${sub}.`;
  }
  function fanboysSentence([a, c, b]) { return `${a} ${c} ${b}.`; }
  const CONJ_TYPES = {
    fanboys: Object.fromEntries(Object.keys(FANBOYS_DOES).map((w) => [w, { label: w.charAt(0).toUpperCase(), does: FANBOYS_DOES[w], colour: FANBOYS_COLOURS[w][0], soft: FANBOYS_COLOURS[w][1], words: [w] }])),
    awhitebus: Object.fromEntries(AWHITEBUS_GROUPS.map(([l, ws], i) => [l, { label: l, does: '', colour: ['#AE3EC9', '#9C36B5', '#862E9C', '#7048E8', '#5F3DC4', '#6741D9', '#7950F2', '#845EF7'][i], soft: '#F8F0FC', words: ws }])),
  };
  const FANBOYS_PATTERN = {
    id: 'compound', name: 'Compound (FANBOYS)', blurb: 'Two main clauses joined by a co-ordinating conjunction: for, and, nor, but, or, yet, so.',
    slots: [
      { part: 'mainclause', opts: merge(FANBOYS_EX.map(([a]) => o(a))) },
      { part: 'conjc', opts: merge(FANBOYS_EX.map(([a, c]) => o(c, { need: [a], note: `‘${c}’ ${FANBOYS_DOES[c]}.` }))) },
      { part: 'mainclause', opts: merge(FANBOYS_EX.map(([a, c, b]) => o(b, { need: [`${a}&${c}`] }))) },
      stop('Two main clauses of equal importance, joined together: a compound sentence.'),
    ],
  };
  const AWHITEBUS_FIRST = {
    id: 'complex', name: 'Complex: subordinate clause first', blurb: 'Start with a subordinating conjunction from A WHITE BUS, then put a comma before the main clause.',
    slots: [
      { part: 'conjs', opts: AWHITEBUS_EX.filter((e) => e[1] === 'first').map(([c]) => o(capFirst(c), { note: `‘${c}’ ${AWHITEBUS_DOES[c]}.` })) },
      { part: 'subclause', opts: merge(AWHITEBUS_EX.filter((e) => e[1] === 'first').map(([c, , sub]) => o(sub, { need: [capFirst(c)] }))) },
      { part: 'punct', label: 'comma', opts: [o(',', { note: 'When the subordinate clause comes first, a comma separates it from the main clause.' }), o('.', bad('The subordinate clause can’t stand on its own. Use a comma and carry on with the main clause.'))] },
      { part: 'mainclause', opts: merge(AWHITEBUS_EX.filter((e) => e[1] === 'first').map(([c, , sub, main]) => o(main, { need: [`${capFirst(c)}&${sub}`] }))) },
      stop('Subordinate clause + main clause = a complex sentence.'),
    ],
  };
  const AWHITEBUS_END = {
    id: 'complex-end', name: 'Complex: main clause first', blurb: 'Start with the main clause, then add a subordinate clause with an A WHITE BUS conjunction.',
    slots: [
      { part: 'mainclause', opts: AWHITEBUS_EX.filter((e) => e[1] === 'end').map(([, , , main]) => o(main)) },
      { part: 'conjs', opts: merge(AWHITEBUS_EX.filter((e) => e[1] === 'end').map(([c, , , main]) => o(c, { need: [main], note: `‘${c}’ ${AWHITEBUS_DOES[c]}.` }))) },
      { part: 'subclause', opts: merge(AWHITEBUS_EX.filter((e) => e[1] === 'end').map(([c, , sub, main]) => o(sub, { need: [`${main}&${c}`] }))) },
      stop('Main clause + subordinate clause = a complex sentence. No comma is usually needed when the main clause comes first.'),
    ],
  };

  const Y6 = [
    {
      id: 'parenthesis', codes: '6Wg.01', title: 'Parenthesis: commas, dashes and brackets', short: 'Parenthesis', icon: '🫧',
      teach: [
        '<strong>Parenthesis</strong> is extra information added to a sentence that already makes sense. Cover it up and the sentence still works.',
        'It is marked by a <strong>matching pair</strong>: two commas, two dashes or two brackets.',
        '<strong>Commas</strong> are the most common and feel smooth. <strong>Dashes</strong> make the information stand out – good for drama or a strong comment. <strong>Brackets</strong> make it feel like a quiet aside, often a fact.',
        'The parenthesis often splits the main clause in two: <em>Mr Hughes, our head teacher, announced the winners.</em>',
      ],
      patterns: [{
        id: 'paren', name: 'Add parenthesis', blurb: 'Choose commas, dashes or brackets – but they must match.',
        brackets: [{ from: 1, to: 3, part: 'parenthesis', label: 'parenthesis' }],
        slots: [
          { part: 'mainclause', label: 'start of main clause', opts: PAREN.map(([s]) => o(s)) },
          { part: 'punct', label: 'open', opts: [
            o(',', { note: 'Commas are the most common way to mark parenthesis – the extra information flows smoothly.' }),
            o('–', { note: 'Dashes make the extra information stand out – good for drama or a strong comment.' }),
            o('(', { note: 'Brackets make the extra information feel like a quiet aside, often a fact or explanation.' })] },
          { part: 'parenthesis', opts: merge(PAREN.flatMap(([s, ps]) => ps.map((x) => o(x, { need: [s] })))) },
          { part: 'punct', label: 'close', opts: [closeParen(','), closeParen('–'), closeParen(')')] },
          { part: 'mainclause', label: 'end of main clause', opts: merge(PAREN.flatMap(([s, , ends]) => ends.map((x) => o(x, { need: [s] })))) },
          stop('The sentence ends with a full stop – and it still makes sense without the parenthesis.'),
        ],
      }],
      changes: [
        change('Mr Hughes announced the winners. (Extra information: he is our head teacher.)', 'Add the extra information as parenthesis, using brackets.', [
          ['mainclause', 'Mr Hughes'],
          ['punct', '(', [[',', 'This time, use brackets.'], ['–', 'This time, use brackets.']]],
          ['parenthesis', 'our head teacher', [['he is our head teacher', 'Parenthesis is just the extra words, not a whole sentence: ‘our head teacher’.']]],
          ['punct', ')', [[',', 'You opened with a bracket, so close with a bracket.']]],
          ['mainclause', 'announced the winners'],
          ['punct', '.'],
        ]),
        change('The treasure was never found. (Extra information: if it ever existed.)', 'Add the extra information as parenthesis, using dashes for drama.', [
          ['mainclause', 'The treasure'],
          ['punct', '–', [['(', 'This time, use dashes.'], [',', 'This time, use dashes.']]],
          ['parenthesis', 'if it ever existed', [['If it ever existed', 'The parenthesis is in the middle of the sentence, so it doesn’t need a capital letter.']]],
          ['punct', '–', [[')', 'You opened with a dash, so close with a dash.']]],
          ['mainclause', 'was never found'],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'relative', codes: '6Wg.07', title: 'Relative clauses (who, whom, which, whose, where, when, that)', short: 'Relative clauses', icon: '🔗', mats: ['relpron'],
      teach: [
        'A <strong>relative clause</strong> adds detail about a noun. It starts with a <strong>relative pronoun</strong>.',
        '<strong>who</strong>: people · <strong>whom</strong>: people, when something is done to them · <strong>which</strong>: things and animals · <strong>whose</strong>: belonging · <strong>where</strong>: places · <strong>when</strong>: times · <strong>that</strong>: people or things.',
        '<strong>whom</strong> is a more formal word for a person who has something done to them (the object): <em>The author, whom we met at the festival, signed our books.</em> (We met <em>him</em> → whom.)',
        'If the information is <strong>extra</strong>, put the relative clause between commas: <em>My grandad, who was born in Jamaica, tells amazing stories.</em> Don’t use ‘that’ between commas.',
        'If the information tells us <strong>which one</strong>, there are no commas: <em>I found the key that opens the shed.</em>',
      ],
      patterns: [
        {
          id: 'embedded', name: 'Extra information (with commas)', blurb: 'The relative clause adds extra information, so it goes between commas inside the main clause.',
          brackets: [{ from: 2, to: 3, part: 'relclause', label: 'relative clause' }],
          slots: [
            { part: 'mainclause', label: 'start of main clause', opts: REL_A.map(([s]) => o(s)) },
            { part: 'punct', label: 'comma', opts: [o(',', { note: 'Extra information goes between commas.' }), o('.', bad('The sentence isn’t finished yet. Use a comma to start the extra information.'))] },
            { part: 'relpron', opts: [
              o('who', { wrong: [wrongIf(['The castle'], 'We use ‘who’ for people. For a place, use ‘which’ or ‘where’.'), wrongIf(['Our dog'], 'For an animal, we normally use ‘which’ in writing.')] }),
              o('which', { wrong: [wrongIf(PEOPLE_A, 'We use ‘who’ for people, not ‘which’.')] }),
              o('whose', { note: '‘whose’ shows that something belongs to the noun.' }),
              o('whom', { note: '‘whom’ is a formal word for a person who has something done to them (we met them → whom).', wrong: [wrongIf(['The castle', 'Our dog'], '‘whom’ is only for people.')] }),
              o('where', { wrong: [wrongIf(['My grandad', 'Dr Okafor', 'Our dog'], '‘where’ is for places.')] }),
              o('that', bad('Don’t use ‘that’ for extra information between commas. Use who, which, whose or where.')),
            ] },
            { part: 'relclause', label: 'rest of the relative clause', opts: merge(REL_A.flatMap(([s, , map]) => Object.entries(map).flatMap(([rp, list]) => list.map((x) => o(x, { need: [`${s}&${rp}`] }))))) },
            { part: 'punct', label: 'comma', opts: [o(',', { note: 'A second comma closes the extra information.' }), o('.', bad('The main clause isn’t finished. Close the relative clause with a comma.'))] },
            { part: 'mainclause', label: 'end of main clause', opts: merge(REL_A.flatMap(([s, , , ends]) => ends.map((x) => o(x, { need: [s] })))) },
            stop('Take out the relative clause and the sentence still makes sense.'),
          ],
        },
        {
          id: 'end', name: 'Which one? (no commas)', blurb: 'The relative clause tells us which one, so there are no commas.',
          brackets: [{ from: 1, to: 2, part: 'relclause', label: 'relative clause' }],
          slots: [
            { part: 'mainclause', opts: REL_B.map(([s]) => o(s)) },
            { part: 'relpron', opts: [
              o('that', { note: '‘that’ works for people and things when the clause tells us which one.' }),
              o('which', { wrong: [wrongIf(['That is the girl', 'We met the author'], 'We use ‘who’ (or ‘that’) for people.'), wrongIf(['I remember the day'], 'For a time, use ‘when’ (or ‘that’).')] }),
              o('who', { wrong: [wrongIf(['I found the key', 'This is the park', 'I remember the day'], 'We use ‘who’ for people only.')] }),
              o('whose', { wrong: [wrongIf(['I found the key', 'This is the park', 'I remember the day'], 'Here, ‘whose’ works best for people. Try another relative pronoun.')] }),
              o('whom', { note: '‘whom’ is a formal word for a person who has something done to them (we met them → whom).', wrong: [wrongIf(['I found the key', 'This is the park', 'I remember the day'], '‘whom’ is only for people.')] }),
              o('where', { wrong: [wrongIf(['I found the key', 'That is the girl', 'We met the author', 'I remember the day'], '‘where’ is for places.')] }),
              o('when', { wrong: [wrongIf(['I found the key', 'This is the park', 'That is the girl', 'We met the author'], '‘when’ is for times.')] }),
            ] },
            { part: 'relclause', label: 'rest of the relative clause', opts: merge(REL_B.flatMap(([s, map]) => Object.entries(map).flatMap(([rp, list]) => list.map((x) => o(x, { need: [`${s}&${rp}`] }))))) },
            stop('No commas are needed: the relative clause tells us which one.'),
          ],
        },
      ],
      changes: [
        change('My grandad was born in Jamaica. My grandad tells amazing stories.', 'Join the two sentences using a relative clause between commas.', [
          ['mainclause', 'My grandad'],
          ['punct', ','],
          ['relpron', 'who', [['which', 'We use ‘who’ for people.'], ['he', '‘he’ would make two sentences again. A relative pronoun joins them.', 'pronoun']]],
          ['relclause', 'was born in Jamaica'],
          ['punct', ',', [['.', 'The sentence isn’t finished: close the relative clause with a comma.']]],
          ['mainclause', 'tells amazing stories', [['he tells amazing stories', 'The relative clause has already told us who. We don’t need ‘he’ again.']]],
          ['punct', '.'],
        ]),
        change('The author signed every copy. We met her at the book festival.', 'Join them with a relative clause between commas, using ‘whom’.', [
          ['mainclause', 'The author'],
          ['punct', ','],
          ['relpron', 'whom', [['which', '‘which’ is for things. The author is a person.'], ['her', '‘her’ would make two sentences again. A relative pronoun joins them.', 'pronoun']]],
          ['relclause', 'we met at the book festival', [['we met her at the book festival', '‘whom’ already stands for ‘her’, so you don’t need ‘her’ as well.']]],
          ['punct', ','],
          ['mainclause', 'signed every copy'],
          ['punct', '.'],
        ]),
        change('This is the park. We learnt to ride our bikes in the park.', 'Join them with a relative clause that tells us which park.', [
          ['mainclause', 'This is the park'],
          ['relpron', 'where', [['who', '‘who’ is for people. For a place, use ‘where’.'], ['when', '‘when’ is for times. For a place, use ‘where’.']]],
          ['relclause', 'we learnt to ride our bikes', [['we learnt to ride our bikes in the park', '‘where’ already means ‘in the park’, so you don’t need to say it again.']]],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'direct', codes: '6Wg.02', title: 'Direct speech', short: 'Direct speech', icon: '💬', mats: ['seat'],
      teach: [
        'Direct speech shows the <strong>exact words</strong> someone says, inside <strong>inverted commas</strong>.',
        'The punctuation at the end of the speech goes <strong>inside</strong> the inverted commas.',
        'If the speech comes first and the sentence carries on, end the speech with a comma (or ? or !), not a full stop: <em>“We need to leave now,” whispered Maya.</em>',
        'If the reporting clause comes first, put a comma before the speech: <em>The captain asked, “Where is the map?”</em>',
        'Speech starts with a capital letter, unless it is the second half of a split sentence: <em>“I think,” said Leo, “that we are lost.”</em>',
        'Start a new line each time a new person speaks.',
        '<strong>Characterise</strong> your speech with <strong>SEAT</strong> (Speech, Emotion, Action, Thoughts) to show the reader what a character is like without telling them. Use it sparingly: not every line needs all four!',
      ],
      patterns: [
        {
          id: 'speechfirst', name: 'Speech first', blurb: 'The speech comes first, then who said it.',
          slots: [
            { part: 'punct', label: 'open', opts: [o('“')] },
            { part: 'speech', opts: SAY.map(([w]) => o(w)) },
            { part: 'punct', label: 'end of speech', opts: [
              o(',', { wrong: [wrongIf(kinds('question'), 'This is a question, so it needs a question mark inside the inverted commas.')], note: 'The sentence carries on, so the speech ends with a comma, not a full stop.' }),
              o('?', { wrong: [wrongIf(kinds('statement').concat(kinds('exclaim')), 'This isn’t a question. Use a comma (or an exclamation mark for strong feeling).')] }),
              o('!', { wrong: [wrongIf(kinds('question'), 'This is a question, so it needs a question mark.')], note: 'An exclamation mark inside the inverted commas shows it was said with strong feeling.' }),
              o('.', bad('The sentence isn’t finished yet. The reporting clause comes next. End the speech with a comma (or ? or !).')),
            ] },
            { part: 'punct', label: 'close', opts: [o('”', { note: 'The punctuation stays inside the inverted commas.' })] },
            { part: 'reporting', opts: merge(Object.entries(REPORT_AFTER).flatMap(([k, list]) => list.map((r) => o(r, { need: kinds(k) })))) },
            stop('The whole sentence ends with a full stop.'),
          ],
        },
        {
          id: 'reportfirst', name: 'Reporting clause first', blurb: 'Who is speaking comes first, then a comma, then the speech.',
          slots: [
            { part: 'reporting', opts: Object.values(REPORT_BEFORE).map((r) => o(r)) },
            { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma comes before the speech.' }), o('.', bad('Use a comma before the speech, not a full stop: the sentence isn’t finished.'))] },
            { part: 'punct', label: 'open', opts: [o('“')] },
            { part: 'speech', opts: merge(Object.entries(REPORT_BEFORE).flatMap(([k, r]) => kinds(k).map((s) => o(s, { need: [r] })))) },
            { part: 'punct', label: 'end of speech', opts: [
              o('.', { wrong: [wrongIf(kinds('question'), 'This is a question, so it needs a question mark.'), wrongIf(['Leo shouted'], 'Leo shouted it: an exclamation mark shows how it was said.')] }),
              o('?', { wrong: [wrongIf(['Maya whispered', 'Leo shouted'], 'This isn’t a question.')] }),
              o('!', { wrong: [wrongIf(kinds('question'), 'This is a question, so it needs a question mark.')] }),
            ] },
            { part: 'punct', label: 'close', opts: [o('”', { note: 'The speech ends the sentence, so its punctuation (inside the inverted commas) ends the sentence too.' })] },
          ],
        },
        {
          id: 'split', name: 'Split speech', blurb: 'The reporting clause interrupts the speech in the middle of a sentence.',
          slots: [
            { part: 'punct', label: 'open', opts: [o('“')] },
            { part: 'speech', opts: SPLIT.map(([a]) => o(a)) },
            { part: 'punct', label: 'comma', opts: [o(','), o('.', bad('The speech carries on after the reporting clause, so use a comma, not a full stop.'))] },
            { part: 'punct', label: 'close', opts: [o('”')] },
            { part: 'reporting', opts: each(['said Leo', 'Mum explained', 'whispered Ava']) },
            { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma after the reporting clause shows the speech carries on.' }), o('.', bad('A full stop here would end the sentence, but the speech carries on, so use a comma.'))] },
            { part: 'punct', label: 'open', opts: [o('“')] },
            { part: 'speech', opts: merge(SPLIT.flatMap(([a, b]) => [
              o(b, { need: [a], note: 'No capital letter here: the speech is carrying on in the same sentence.' }),
              o(b.charAt(0).toUpperCase() + b.slice(1), { need: [a], wrong: [{ if: ['*'], msg: 'The speech is carrying on in the same sentence, so it doesn’t start with a capital letter.' }] }),
            ])) },
            { part: 'punct', label: 'end', opts: [o('.')] },
            { part: 'punct', label: 'close', opts: [o('”')] },
          ],
        },
      ].concat(SEAT_PATTERNS),
      changes: [
        SEAT_CHANGE,
        change('Where is the map asked the captain.', 'Punctuate the direct speech.', [
          ['punct', '“'],
          ['speech', 'Where is the map'],
          ['punct', '?', [[',', 'It’s a question, so it needs a question mark.'], ['.', 'It’s a question, so it needs a question mark.']]],
          ['punct', '”'],
          ['reporting', 'asked the captain', [['Asked the captain', 'The sentence carries on after the speech, so ‘asked’ doesn’t need a capital letter.']]],
          ['punct', '.'],
        ]),
        change('Maya whispered we need to leave now.', 'Punctuate the direct speech.', [
          ['reporting', 'Maya whispered'],
          ['punct', ',', [['.', 'Use a comma before the speech.']]],
          ['punct', '“'],
          ['speech', 'We need to leave now', [['we need to leave now', 'Speech starts with a capital letter.']]],
          ['punct', '.', [[',', 'The speech ends the sentence, so it ends with a full stop.']]],
          ['punct', '”'],
        ]),
        change('The captain asked where the map was.', 'Change this reported speech into direct speech.', [
          ['punct', '“'],
          ['speech', 'Where is the map', [['Where the map was', 'Direct speech uses the exact words: the captain said “Where is the map?”']]],
          ['punct', '?', [[',', 'It’s a question, so it needs a question mark.']]],
          ['punct', '”'],
          ['reporting', 'asked the captain'],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'reported', codes: '6Wg.02', title: 'Reported speech', short: 'Reported speech', icon: '🗞️', mats: ['reportvocab'],
      teach: [
        'Reported (indirect) speech tells us <strong>what someone said</strong> without using their exact words, so there are <strong>no inverted commas</strong>.',
        'We often use <strong>that</strong> (for statements) or <strong>if / whether</strong> (for questions).',
        '<strong>Pronouns change</strong>: “I am tired,” said Maya → Maya said that <em>she</em> was tired.',
        'The <strong>tense moves back</strong> one step: am → was, has finished → had finished, will → would, can → could.',
        'A reported question becomes a statement and ends with a full stop: Leo asked if he could borrow a pencil.',
        'Challenge yourself with <strong>precise reporting verbs</strong> instead of ‘said’: suggested, recommended, insisted, announced, explained, agreed, disagreed, commented, answered, denied, decided, accused, blamed, promised.',
        'Check what follows the verb: <em>accused</em> someone <strong>of</strong> doing · <em>blamed</em> someone <strong>for</strong> something · <em>denied</em> do<strong>ing</strong> · <em>according to</em> + the source + comma.',
      ],
      patterns: [{
        id: 'report', name: 'Report what was said', blurb: 'No inverted commas: change the pronouns and move the tense back.',
        brackets: [{ from: 2, to: 3, part: 'subclause', label: 'what was said' }],
        slots: [
          { part: 'propernoun', label: 'who spoke', opts: SPEAKERS.map(([s]) => o(s, s === 'The twins' ? { part: 'nounphrase' } : {})) },
          { part: 'verb', label: 'reporting verb', opts: each(['said', 'explained', 'promised', 'asked']) },
          { part: 'conjs', opts: [
            o('that', { wrong: [wrongIf(['asked'], 'For a reported question, use ‘if’ or ‘whether’.')], note: '‘that’ introduces a reported statement.' }),
            o('if', { wrong: [wrongIf(['said', 'explained', 'promised'], 'For a reported statement, use ‘that’.')], note: '‘if’ introduces a reported question.' }),
            o('whether', { wrong: [wrongIf(['said', 'explained', 'promised'], 'For a reported statement, use ‘that’.')], note: '‘whether’ introduces a reported question.' }),
          ] },
          { part: 'subclause', label: 'what was said', opts: reportedOpts() },
          { part: 'punct', opts: [o('.'), o('?', bad('Reported speech is never a direct question, so it ends with a full stop.'))] },
        ],
      }, REPORT_VOCAB_PATTERN, ACCORDING_PATTERN],
      changes: [
        REPORT_VOCAB_CHANGE,
        change('“I am tired,” said Maya.', 'Change it into reported speech.', [
          ['propernoun', 'Maya'],
          ['verb', 'said'],
          ['conjs', 'that', [['if', 'For a reported statement, use ‘that’.']]],
          ['subclause', 'she was tired', [['she is tired', 'Move the tense back: ‘am’ becomes ‘was’.'], ['I am tired', 'In reported speech, ‘I’ becomes ‘she’ and the tense moves back.', 'speech']]],
          ['punct', '.'],
        ]),
        change('“Can I borrow a pencil?” asked Leo.', 'Change it into reported speech.', [
          ['propernoun', 'Leo'],
          ['verb', 'asked'],
          ['conjs', 'if', [['that', 'For a reported question, use ‘if’ or ‘whether’.']]],
          ['subclause', 'he could borrow a pencil', [['he can borrow a pencil', 'Move the tense back: ‘can’ becomes ‘could’.'], ['can I borrow a pencil', 'A reported question is written like a statement: ‘he could borrow…’.', 'speech']]],
          ['punct', '.', [['?', 'Reported questions end with a full stop.']]],
        ]),
        change('“We will win the match,” promised the twins.', 'Change it into reported speech.', [
          ['nounphrase', 'The twins'],
          ['verb', 'promised'],
          ['conjs', 'that'],
          ['subclause', 'they would win the match', [['they will win the match', 'Move the tense back: ‘will’ becomes ‘would’.'], ['we would win the match', '‘we’ becomes ‘they’ when you report what the twins said.']]],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'colons', codes: '6Wg.03', title: 'Colons and semi-colons', short: 'Colons and semi-colons', icon: '⏸️', mats: ['semicolon', 'colon'],
      teach: [
        'A <strong>semi-colon ( ; )</strong> joins two main clauses that are closely related and equally important: <em>The sun was setting; the birds fell silent.</em>',
        'A semi-colon often <strong>replaces a co-ordinating conjunction</strong>: <em>I ordered a drink <s>and</s>; my friend asked for a burger.</em> Only use it when there is a main clause on <strong>both</strong> sides.',
        'A <strong>colon ( : )</strong> comes after a main clause and introduces an <strong>explanation</strong> (or a list): <em>There was only one problem: the bridge had collapsed.</em>',
        'A colon <strong>adds detail</strong> or <strong>sums up</strong>, and what follows can be a <strong>phrase</strong> or a <strong>clause</strong>, just like a dash: <em>There were two options: fight or run.</em>',
        'A comma on its own can’t join two main clauses. That is called a <strong>comma splice</strong>.',
        'After a colon or semi-colon in the middle of a sentence, carry on in lower case (unless it’s a name or ‘I’).',
      ],
      patterns: [
        {
          id: 'semi', name: 'Semi-colon', blurb: 'Two related main clauses, balanced like a see-saw.',
          slots: [
            { part: 'mainclause', opts: SEMI.map(([a]) => o(a)) },
            { part: 'punct', opts: [
              o(';', { note: 'A semi-colon joins two closely related main clauses.' }),
              o(',', bad('A comma can’t join two main clauses on its own. That’s a comma splice. Use a semi-colon.')),
              o(':', bad('A colon introduces an explanation. These two ideas are balanced side by side, so a semi-colon fits best.')),
            ] },
            { part: 'mainclause', opts: merge(SEMI.map(([a, b]) => o(b, { need: [a] }))) },
            stop('One sentence, two main clauses, one full stop.'),
          ],
        },
        {
          id: 'colon', name: 'Colon for explanation', blurb: 'The second part explains or reveals more about the first.',
          slots: [
            { part: 'mainclause', opts: COLON.map(([a]) => o(a)) },
            { part: 'punct', opts: [
              o(':', { note: 'A colon is like saying ‘and here’s what I mean’.' }),
              o(';', bad('Here the second part explains the first, so a colon works better than a semi-colon.')),
              o(',', bad('A comma can’t join two main clauses on its own. Use a colon to introduce the explanation.')),
            ] },
            { part: 'mainclause', opts: merge(COLON.map(([a, b]) => o(b, { need: [a] }))) },
            stop('The explanation ends with a full stop.'),
          ],
        },
        COLON_PHRASE_PATTERN,
      ],
      changes: [
        SEMI_CHANGE,
        COLON_DASH_CHANGE,
        change('The sun was setting. The birds fell silent.', 'Join the two sentences with a semi-colon.', [
          ['mainclause', 'The sun was setting'],
          ['punct', ';', [[',', 'A comma can’t join two main clauses. That’s a comma splice.'], [':', 'Use a semi-colon this time.']]],
          ['mainclause', 'the birds fell silent', [['The birds fell silent', 'After a semi-colon, carry on in lower case.']]],
          ['punct', '.'],
        ]),
        change('There was only one problem. The bridge had collapsed.', 'Join them with a colon, so the second part explains the first.', [
          ['mainclause', 'There was only one problem'],
          ['punct', ':', [[';', 'A colon introduces an explanation. Use a colon here.'], [',', 'A comma can’t join two main clauses.']]],
          ['mainclause', 'the bridge had collapsed', [['The bridge had collapsed', 'After a colon in the middle of a sentence, carry on in lower case.']]],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'effect', codes: '6Wg.04', title: 'Simple, compound and complex sentences for effect', short: 'Sentences for effect', icon: '🎭', mats: ['fanboys', 'awhitebus'],
      teach: [
        'A <strong>simple</strong> sentence has one main clause. Short simple sentences create <strong>tension, surprise or impact</strong>: <em>Nobody moved.</em>',
        'A <strong>compound</strong> sentence joins two main clauses with a co-ordinating conjunction. Remember them with <strong>FANBOYS</strong>: for, and, nor, but, or, yet, so. It links ideas of equal importance.',
        'A <strong>complex</strong> sentence has a main clause and a subordinate clause. Remember the subordinating conjunctions with <strong>A WHITE BUS</strong>: although, after, as · when, whenever, whatever, whether, whereas · if, in order that, in case · though, till, that · even though, even if · because, before · until, unless · since.',
        'If the subordinate clause comes <strong>first</strong>, put a comma after it: <em>Although the rain was heavy, the match continued.</em>',
        'Good writers <strong>vary</strong> their sentences. A long complex sentence followed by a short simple one is very powerful.',
      ],
      patterns: [
        {
          id: 'simple', name: 'Simple (short and punchy)', blurb: 'One main clause. Short sentences build tension.',
          slots: [
            { part: 'subject', opts: each(['The door', 'Nobody', 'Something', 'The lights']) },
            { part: 'verb', opts: [o('slammed', { need: ['The door'] }), o('moved', { need: ['Nobody'] }), o('growled', { need: ['Something'] }), o('flickered', { need: ['The lights'] })] },
            stop('Short and sharp: the reader feels the tension.'),
          ],
        },
        FANBOYS_PATTERN,
        AWHITEBUS_FIRST,
        AWHITEBUS_END,
        {
          id: 'mix', name: 'Long, then short', blurb: 'A long complex sentence followed by a short simple sentence for impact.',
          slots: [
            { part: 'conjs', opts: [o('As'), o('While'), o('Although')] },
            { part: 'subclause', opts: [o('the wind howled through the trees', { need: ['As'] }), o('the others slept peacefully', { need: ['While'] }), o('the house looked empty', { need: ['Although'] })] },
            { part: 'punct', label: 'comma', opts: [o(',')] },
            { part: 'mainclause', opts: [o('Ella crept towards the cabin', { need: ['the wind howled through the trees'] }), o('Sam heard a strange scratching sound', { need: ['the others slept peacefully'] }), o('a light glowed in the attic window', { need: ['the house looked empty'] })] },
            { part: 'punct', opts: [o('.')] },
            { part: 'mainclause', label: 'short sentence', opts: [o('Nothing moved', { need: ['Ella crept towards the cabin'] }), o('Something was coming', { need: ['Sam heard a strange scratching sound'] }), o('Someone was home', { need: ['a light glowed in the attic window'] })] },
            stop('The short sentence after a long one hits the reader like a drum beat.'),
          ],
        },
      ],
      changes: [
        change('The wind howled. Ella crept towards the cabin.', 'Combine them into one complex sentence starting with ‘As’.', [
          ['conjs', 'As'],
          ['subclause', 'the wind howled', [['The wind howled', 'It’s in the middle of the sentence now, so ‘the’ doesn’t need a capital letter.']]],
          ['punct', ',', [['.', 'The subordinate clause can’t stand on its own. Use a comma.']]],
          ['mainclause', 'Ella crept towards the cabin'],
          ['punct', '.'],
        ]),
        change('We were exhausted. We kept walking.', 'Join them into a compound sentence that shows a contrast.', [
          ['mainclause', 'We were exhausted'],
          ['conjc', 'but', [['so', '‘so’ shows a result, but keeping walking is surprising. Use a contrast word.'], ['or', '‘or’ gives a choice. This needs a contrast.']]],
          ['mainclause', 'we kept walking', [['We kept walking', 'It’s the same sentence now, so ‘we’ doesn’t need a capital letter.']]],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'voice', codes: '6Wg.05', title: 'Active and passive voice', short: 'Active and passive', icon: '🔄',
      teach: [
        'In the <strong>active voice</strong>, the subject does the action: <em>The fox chased the hens.</em>',
        'In the <strong>passive voice</strong>, the subject has the action done to it: <em>The hens were chased by the fox.</em>',
        'The passive uses <strong>was / were + past participle</strong> (chased, stolen, eaten, written).',
        'We can say who did it with <strong>by…</strong>, or leave it out when we don’t know or it doesn’t matter: <em>The window was broken.</em>',
        'The passive is common in reports, science and news, and it can build mystery in stories.',
      ],
      patterns: [
        {
          id: 'active', name: 'Active', blurb: 'The subject does the action.',
          slots: [
            { part: 'subject', opts: VOICE.map((v) => o(v.agent)) },
            { part: 'verb', opts: merge(VOICE.flatMap((v) => [o(v.past, { need: [v.agent] })].concat(v.past !== v.pp ? [o(v.pp, { need: [v.agent], wrong: [{ if: ['*'], msg: `‘${v.pp}’ needs an auxiliary verb (has ${v.pp}, was ${v.pp}). In a simple active sentence, use ‘${v.past}’.` }] })] : []))) },
            { part: 'object', opts: VOICE.map((v) => o(v.obj, { need: [v.agent] })) },
            stop('Subject → verb → object: the active voice.'),
          ],
        },
        {
          id: 'passive', name: 'Passive with ‘by’', blurb: 'The subject has the action done to it. ‘by…’ tells us who did it.',
          brackets: [{ from: 3, to: 4, part: 'prepphrase', label: 'who did it' }],
          slots: [
            { part: 'subject', opts: VOICE.map((v) => o(v.subj, { num: v.num })) },
            { part: 'aux', opts: [o('was', { num: 1 }), o('were', { num: 2 })] },
            { part: 'verb', label: 'past participle', opts: passiveVerbs() },
            { part: 'preposition', opts: [o('by')] },
            { part: 'nounphrase', label: 'who did it', opts: VOICE.map((v) => o(v.by, { need: [v.subj] })) },
            stop('was/were + past participle + by… : the passive voice.'),
          ],
        },
        {
          id: 'hidden', name: 'Passive (hiding who did it)', blurb: 'Leave out ‘by…’ when we don’t know, or don’t want to say, who did it.',
          slots: [
            { part: 'subject', opts: VOICE.filter((v) => v.agent !== 'Charles Dickens').map((v) => o(v.subj, { num: v.num })) },
            { part: 'aux', opts: [o('was', { num: 1 }), o('were', { num: 2 })] },
            { part: 'verb', label: 'past participle', opts: passiveVerbs().filter((x) => x.need.some((n) => n !== 'Oliver Twist')) },
            stop('Who did it? The passive keeps it a mystery!'),
          ],
        },
      ],
      changes: [
        change('The fox chased the hens.', 'Change it into the passive voice.', [
          ['subject', 'The hens', [['The fox', 'In the passive voice, the thing the action is done to becomes the subject. What was chased?']]],
          ['aux', 'were', [['was', '‘hens’ is plural, so use ‘were’.']]],
          ['verb', 'chased'],
          ['preposition', 'by', [['from', 'We use ‘by’ to say who did the action.']]],
          ['nounphrase', 'the fox'],
          ['punct', '.'],
        ]),
        change('A daring thief stole the crown jewels.', 'Change it into the passive voice.', [
          ['subject', 'The crown jewels'],
          ['aux', 'were', [['was', '‘jewels’ is plural, so use ‘were’.']]],
          ['verb', 'stolen', [['stole', 'After ‘were’, use the past participle: ‘stolen’.']]],
          ['preposition', 'by'],
          ['nounphrase', 'a daring thief'],
          ['punct', '.'],
        ]),
        change('Charles Dickens wrote Oliver Twist.', 'Change it into the passive voice.', [
          ['subject', 'Oliver Twist', [['Charles Dickens', 'What was written? That becomes the subject in the passive voice.']]],
          ['aux', 'was', [['were', '‘Oliver Twist’ is one book, so use ‘was’.']]],
          ['verb', 'written', [['wrote', 'After ‘was’, use the past participle: ‘written’.']]],
          ['preposition', 'by'],
          ['nounphrase', 'Charles Dickens'],
          ['punct', '.'],
        ]),
        change('The window was broken by a gust of wind.', 'Change it into the active voice.', [
          ['subject', 'A gust of wind', [['The window', 'In the active voice, the subject is the one doing the action. Who (or what) broke the window?']]],
          ['verb', 'broke', [['broken', '‘broken’ needs an auxiliary verb. In the active voice, use ‘broke’.'], ['was broken', '‘was broken’ is passive. In the active voice, use ‘broke’.']]],
          ['object', 'the window'],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'lessfewer', codes: '6Wg.06', title: 'Less and fewer', short: 'Less and fewer', icon: '⚖️', mats: ['lessfewer'],
      teach: [
        'Use <strong>fewer</strong> with things you can <strong>count</strong> (countable nouns): fewer days, fewer eggs, fewer books.',
        'Use <strong>less</strong> with things you <strong>can’t count</strong> one by one (uncountable nouns): less rain, less sugar, less space.',
        'Test it: can you put a number in front of it? <em>Three eggs</em> ✔ → fewer. <em>Three sugars</em> ✘ → less.',
        '<strong>Exception:</strong> use <strong>less than</strong> with amounts of <strong>money, time, weight and distance</strong>, even though they are plural: <em>less than £5, less than 10 minutes, less than 2 miles</em>.',
        'Using the right one is part of <strong>standard English</strong>, especially in formal writing.',
      ],
      patterns: [{
        id: 'lf', name: 'Less or fewer?', blurb: 'Can you count it? Then use fewer.',
        slots: [
          { part: 'mainclause', label: 'start', opts: LESSFEWER.map(([s]) => o(s)) },
          { part: 'determiner', label: 'less or fewer?', opts: [o('fewer', { note: '‘fewer’ is for things you can count.' }), o('less', { note: '‘less’ is for things you can’t count one by one.' })] },
          { part: 'noun', opts: merge(LESSFEWER.flatMap(([s, nouns]) => nouns.map(([n, c]) => o(n, {
            need: [s],
            wrong: [c ? wrongIf(['less'], `You can count ${n} (one, two, three…), so use ‘fewer’, not ‘less’.`) : wrongIf(['fewer'], `You can’t count ${n} in ones and twos, so use ‘less’, not ‘fewer’.`)],
          })))) },
          { part: 'prepphrase', label: 'comparison', opts: merge(LESSFEWER.map(([s, , c]) => o(c, { need: [s] }))) },
          stop('A comparison using less or fewer.'),
        ],
      }, LESS_THAN_PATTERN],
      changes: [
        change('There were less cars on the road today.', 'Correct the mistake.', [
          ['mainclause', 'There were'],
          ['determiner', 'fewer', [['less', 'You can count cars, so use ‘fewer’.']]],
          ['noun', 'cars'],
          ['prepphrase', 'on the road today'],
          ['punct', '.'],
        ]),
        change('I wish I had fewer homework.', 'Correct the mistake.', [
          ['mainclause', 'I wish I had'],
          ['determiner', 'less', [['fewer', 'You can’t count ‘homework’ (we don’t say ‘three homeworks’), so use ‘less’.']]],
          ['noun', 'homework'],
          ['punct', '.'],
        ]),
        LESS_THAN_CHANGE,
      ],
    },
    {
      id: 'connectives', codes: '6Ws.03', title: 'Linking ideas with connectives', short: 'Linking connectives', icon: '🌉',
      teach: [
        'Linking adverbials (connectives) join ideas <strong>across sentences and paragraphs</strong>, making writing <strong>cohesive</strong>.',
        '<strong>Contrast</strong> (the other side): However, On the other hand, Nevertheless. These are great for introducing a counter-argument in a balanced argument.',
        '<strong>Adding</strong> a point: Furthermore, In addition, Moreover.',
        '<strong>Cause and effect</strong>: As a result, Consequently, Therefore.',
        'At the start of a sentence, a linking adverbial is followed by a <strong>comma</strong>.',
      ],
      patterns: [{
        id: 'link', name: 'Point + linked point', blurb: 'Make a point, then link the next sentence to it.',
        slots: [
          { part: 'mainclause', label: 'first point', opts: POINTS.map(([p]) => o(p)) },
          { part: 'punct', opts: [o('.', { note: 'The first sentence ends here.' }), o(',', bad('These are two separate sentences. Joining them with a comma makes a comma splice. Use a full stop.'))] },
          { part: 'linker', opts: Object.entries(LINKERS).flatMap(([fn, list]) => list.map(([w, why]) => o(w, { fn, note: `‘${w}’ ${why}.` }))) },
          { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma follows the linking adverbial.' })] },
          { part: 'mainclause', label: 'linked point', opts: merge(POINTS.flatMap(([p, map]) => Object.entries(map).map(([fn, s]) => o(s, { need: LINKERS[fn].map(([w]) => `${p}&${w}`) })))) },
          stop('Two sentences, linked together.'),
        ],
      }],
      changes: [
        change('Mobile phones help us keep in touch. They can distract us from learning.', 'Link the second sentence with a word that shows a contrast.', [
          ['mainclause', 'Mobile phones help us keep in touch'],
          ['punct', '.'],
          ['linker', 'However', [['Furthermore', '‘Furthermore’ adds a similar point. This sentence shows the other side, so use a contrast word.'], ['As a result', '‘As a result’ shows an effect. This sentence shows the other side, so use a contrast word.']]],
          ['punct', ','],
          ['mainclause', 'they can distract us from learning'],
          ['punct', '.'],
        ]),
        change('Zoos protect endangered animals. Some species have been saved from extinction.', 'Link the second sentence to show it is a result of the first.', [
          ['mainclause', 'Zoos protect endangered animals'],
          ['punct', '.'],
          ['linker', 'As a result', [['However', '‘However’ shows a contrast, but this is a result.'], ['Moreover', '‘Moreover’ adds a point, but this is a result of the first sentence.']]],
          ['punct', ','],
          ['mainclause', 'some species have been saved from extinction'],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'flashback', codes: '6Wc.04', title: 'Past perfect for flashbacks', short: 'Past perfect flashbacks', icon: '⏪',
      teach: [
        'The <strong>past perfect</strong> (<strong>had + past participle</strong>) shows that something happened <strong>before</strong> another event in the past.',
        '<em>By the time we reached the station, the train had left.</em> The train left first.',
        'It is perfect for <strong>flashbacks</strong> in stories: <em>Three years earlier, Grandad had hidden the map.</em>',
        'Use the <strong>past participle</strong> after ‘had’: had eaten (not had ate), had written (not had wrote). Some verbs are tricky: brought, not brung. That’s standard English.',
      ],
      patterns: [
        {
          id: 'before', name: 'Which happened first?', blurb: 'The past perfect shows what had already happened.',
          slots: [
            { part: 'subclause', opts: FLASH.map((f) => o(f.sub)) },
            { part: 'punct', label: 'comma', opts: [o(',')] },
            { part: 'subject', opts: FLASH.map((f) => o(f.subj, { need: [f.sub] })) },
            HAD_SLOT(),
            { part: 'verb', label: 'past participle', opts: merge(FLASH.flatMap((f) => [o(f.pp, { need: [f.subj] })].concat((f.bad || []).map(([b, msg]) => o(b, { need: [f.subj], wrong: [{ if: ['*'], msg }] }))))) },
            { part: 'object', label: 'rest', opts: FLASH.map((f) => o(f.rest, { need: [f.subj], part: /^(without|across)/.test(f.rest) ? 'prepphrase' : 'object' })) },
            stop('had + past participle = something that happened even earlier.'),
          ],
        },
        {
          id: 'flashback', name: 'Flashback opener', blurb: 'Jump back in time with a time phrase and the past perfect.',
          slots: [
            { part: 'time', opts: each(['Three years earlier', 'Long before that', 'Many years ago']) },
            { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma follows the fronted time phrase.' })] },
            { part: 'subject', opts: FLASH_B.map((f) => o(f.subj)) },
            HAD_SLOT(),
            { part: 'verb', label: 'past participle', opts: merge(FLASH_B.flatMap((f) => [o(f.pp, { need: [f.subj] })].concat((f.bad || []).map(([b, msg]) => o(b, { need: [f.subj], wrong: [{ if: ['*'], msg }] }))))) },
            { part: 'object', label: 'rest', opts: FLASH_B.map((f) => o(f.rest, { need: [f.subj], part: /^across/.test(f.rest) ? 'prepphrase' : 'object' })) },
            stop('The reader knows we have jumped back in time.'),
          ],
        },
      ],
      changes: [
        change('By the time we arrived, the film started.', 'Change the verb so it shows the film started even earlier.', [
          ['subclause', 'By the time we arrived'],
          ['punct', ','],
          ['subject', 'the film'],
          ['aux', 'had', [['has', '‘has’ links to now. Use ‘had’ for something before another past event.'], ['was', 'Use ‘had’ to make the past perfect.']]],
          ['verb', 'started'],
          ['punct', '.'],
        ]),
        change('When Mum got home, the dog ate her sandwich.', 'Use the past perfect to show the dog ate it first.', [
          ['subclause', 'When Mum got home'],
          ['punct', ','],
          ['subject', 'the dog'],
          ['aux', 'had'],
          ['verb', 'eaten', [['ate', 'After ‘had’, use the past participle: ‘eaten’.']]],
          ['object', 'her sandwich'],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'ellipsis', codes: '6Rg.01', title: 'Ellipsis and dashes for effect', short: 'Ellipsis and dashes', icon: '…', mats: ['ellipsis'],
      teach: [
        'An <strong>ellipsis ( … )</strong> creates a pause that builds <strong>suspense</strong> – the reader has to wait to find out what happens: <em>The footsteps came closer… they stopped outside my door.</em>',
        'An ellipsis also shows that someone is <strong>hesitating</strong> (<em>I’m not sure… should we?</em>) or that a thought is <strong>trailing off</strong> (<em>If only she had listened…</em>).',
        'A <strong>single dash ( – )</strong> creates a dramatic pause before a <strong>surprise or reveal</strong>: <em>There was only one way out – the window.</em>',
        'Don’t overuse them! One or two in a piece of writing has much more effect than lots.',
      ],
      patterns: [
        {
          id: 'ellipsis', name: 'Ellipsis for suspense', blurb: 'Make the reader wait…',
          slots: [
            { part: 'mainclause', opts: ELLIPSIS.map(([a]) => o(a)) },
            { part: 'punct', opts: [
              o('…', { note: 'The ellipsis makes the reader pause and wonder what comes next.' }),
              o(',', bad('A comma is too short a pause to build suspense – try an ellipsis.')),
              o('.', bad('A full stop ends the sentence. An ellipsis keeps the reader waiting…')),
            ] },
            { part: 'mainclause', label: 'what happens', opts: merge(ELLIPSIS.map(([a, b]) => o(b, { need: [a] }))) },
            stop('Suspense!'),
          ],
        },
        HESITATE_PATTERN,
        TRAIL_PATTERN,
        {
          id: 'dash', name: 'Dash for a dramatic reveal', blurb: 'A single dash pauses before a surprise.',
          slots: [
            { part: 'mainclause', opts: DASH.map(([a]) => o(a)) },
            { part: 'punct', opts: [
              o('–', { note: 'A single dash creates a dramatic pause before the reveal.' }),
              o(':', { note: 'A colon works too – but a dash feels more dramatic.' }),
              o(',', bad('A comma is too gentle here. A dash creates a dramatic pause before the surprise.')),
            ] },
            { part: 'nounphrase', label: 'the reveal', opts: merge(DASH.map(([a, b]) => o(b, { need: [a] }))) },
            stop('Ta-da!'),
          ],
        },
      ],
      changes: [
        change('The door creaked open. Nobody was there.', 'Use an ellipsis to build suspense.', [
          ['mainclause', 'The door creaked open'],
          ['punct', '…', [['.', 'Use an ellipsis to make the reader wait.'], [',', 'Use an ellipsis to make the reader wait.']]],
          ['mainclause', 'nobody was there', [['Nobody was there', 'The sentence carries on after the ellipsis, so ‘nobody’ doesn’t need a capital letter.']]],
          ['punct', '.'],
        ]),
        HESITATE_CHANGE,
      ],
    },
    {
      id: 'lists', codes: '6Ws.04', title: 'Lists with colons and bullet points', short: 'Colons and bullet points', icon: '📋',
      teach: [
        'A <strong>colon</strong> can introduce a list, but only after a complete main clause: <em>You will need three things: a torch, a map and a compass.</em>',
        'Commas separate the items; <strong>and</strong> comes before the last one.',
        '<strong>Bullet points</strong> make a list easy to read in instructions and information texts. Introduce them with a colon.',
        'Keep bullet points <strong>consistent</strong>: either all start in lower case with no full stops, or all start with a capital letter and end with a full stop.',
      ],
      patterns: [
        {
          id: 'colonlist', name: 'Colon and a list', blurb: 'A complete main clause, a colon, then the list.',
          brackets: [{ from: 2, to: 6, part: 'nounphrase', label: 'list' }],
          slots: [
            { part: 'mainclause', opts: LISTS.map(([a]) => o(a)) },
            { part: 'punct', opts: [
              o(':', { note: 'A colon after a complete main clause introduces the list.' }),
              o(';', bad('A semi-colon joins two main clauses. To introduce a list, use a colon.')),
              o(',', bad('Use a colon to introduce a list after a complete main clause.')),
            ] },
            { part: 'nounphrase', label: 'item 1', unique: true, opts: merge(LISTS.flatMap(([a, items]) => items.map((x) => o(x, { need: [a] })))) },
            { part: 'punct', label: 'comma', opts: [o(','), o('and', { part: 'conjc', ...bad('Use a comma between the first items; ‘and’ comes before the last one.') })] },
            { part: 'nounphrase', label: 'item 2', unique: true, opts: merge(LISTS.flatMap(([a, items]) => items.map((x) => o(x, { need: [a] })))) },
            { part: 'conjc', label: 'and', opts: [o('and'), o(',', { part: 'punct', ...bad('Before the last item, use ‘and’.') })] },
            { part: 'nounphrase', label: 'item 3', unique: true, opts: merge(LISTS.flatMap(([a, items]) => items.map((x) => o(x, { need: [a] })))) },
            stop('The list ends with a full stop.'),
          ],
        },
        {
          id: 'bullets', name: 'Bullet points', blurb: 'Introduce the list with a colon and keep the bullet points consistent.', layout: 'bullets',
          slots: [
            { part: 'mainclause', opts: BULLETS.map(([a]) => o(a)) },
            { part: 'punct', opts: [o(':', { note: 'A colon introduces the bullet points.' }), o('.', bad('Use a colon to show the list is coming.'))] },
            ...[1, 2, 3].map((n) => ({
              part: 'nounphrase', label: `bullet ${n}`, unique: true,
              opts: merge(BULLETS.flatMap(([a, items]) => items.flatMap((x) => [o(x, { need: [a], style: 'lower' }), o(capFull(x), { need: [a], style: 'sentence' })]))),
            })),
          ],
        },
      ],
      changes: [
        change('You will need three things a torch, a map and a compass.', 'Add the missing colon.', [
          ['mainclause', 'You will need three things'],
          ['punct', ':', [[';', 'To introduce a list, use a colon.'], [',', 'To introduce a list after a complete main clause, use a colon.']]],
          ['nounphrase', 'a torch'],
          ['punct', ','],
          ['nounphrase', 'a map'],
          ['conjc', 'and'],
          ['nounphrase', 'a compass'],
          ['punct', '.'],
        ]),
      ],
    },
  ];

  // ------------------------------------------------------------------ Year 5
  const DIRECT6 = Y6.find((u) => u.id === 'direct');
  const CONTRACT = [
    ['We’re', 'we are', 'going to the beach'], ['It’s', 'it is', 'raining again'], ['I’ve', 'I have', 'finished my homework'],
    ['They’ll', 'they will', 'be here soon'], ['Don’t', 'do not', 'touch the wet paint'], ['She’s', 'she is', 'the fastest runner in our class'],
  ];
  const OWNERS = [
    ['The girl', 'one', 'girl'], ['The girls', 'plural-s', 'girls'], ['The children', 'plural', 'children'],
    ['My brother', 'one', 'brother'], ['The teachers', 'plural-s', 'teachers'], ['James', 'name-s', 'James'],
  ];
  const ownerOf = (k) => OWNERS.filter((x) => x[1] === k).map((x) => x[0]);
  const PERSONS = [['I', 'my', 'first'], ['We', 'our', 'first'], ['She', 'her', 'third'], ['They', 'their', 'third']];
  const VIEW_SCENES = [['opened the creaky door', 'held', 'breath'], ['crept down the dark stairs', 'clutched', 'torch']];
  const STEPS = {
    'How to plant a seed': ['Fill a pot with soil', 'Push the seed into the soil', 'Water it gently', 'Put the pot on a sunny windowsill'],
    'How to make a jam sandwich': ['Take two slices of bread', 'Spread butter on one slice', 'Add a layer of jam', 'Put the other slice on top'],
  };
  const NOT_COMMANDS = { 'How to plant a seed': 'The seed goes in the soil', 'How to make a jam sandwich': 'You will need some bread' };
  const RECOUNTS = [
    ['we mixed the flour and butter', 'we rolled the dough into balls', 'we baked them for fifteen minutes'],
    ['we arrived at the castle', 'we explored its towers and tunnels', 'we climbed back onto the coach'],
  ];
  const COMPARE = [
    { subj: 'The cheetah', more: 'faster', most: 'fastest', wrongs: [['more faster', 'Don’t use ‘more’ and ‘-er’ together. Just say ‘faster’.']], than: 'the lion' },
    { subj: 'Jupiter', more: 'bigger', most: 'biggest', wrongs: [['more big', 'Short adjectives add ‘-er’: big → bigger (double the g!).'], ['biger', 'Double the last letter: big → bigger.']], than: 'Earth' },
    { subj: 'This puzzle', more: 'more difficult', most: 'most difficult', wrongs: [['difficulter', 'Long adjectives use ‘more’: more difficult.']], than: 'that one' },
    { subj: 'Your idea', more: 'better', most: 'best', wrongs: [['gooder', '‘good’ is irregular: good → better → best.'], ['more good', '‘good’ is irregular: good → better → best.']], than: 'mine' },
  ];

  // ------------------------------------------------------------------ Year 5: adverbials for cohesion
  // the eight types of adverbial (word mat order), and Year 5 scenes that use them
  const COHESION = {
    time: {
      label: 'Time', does: 'tells the reader when something happens', colour: '#1971C2', soft: '#E7F5FF',
      words: ['in the beginning', 'only yesterday', 'until then', 'to begin with', 'at first', 'meanwhile', 'simultaneously', 'after that', 'straight away', 'presently'],
      scenes: [
        ['The explorers pitched their tents at the foot of the mountain', [
          [['At first', 'To begin with', 'In the beginning'], 'the weather seemed calm and settled'],
          [['Meanwhile', 'Simultaneously'], 'a ferocious storm was gathering beyond the ridge'],
          [['Straight away', 'After that'], 'they began to unpack their climbing equipment']]],
        ['Nobody had dared to enter the abandoned mill for years', [
          [['Only yesterday'], 'a curious fox crept through its broken door'],
          [['Presently'], 'a faint light flickered in an upstairs window']]],
        ['The Romans invaded Britain in AD 43', [
          [['At first', 'In the beginning'], 'many tribes fought fiercely against them'],
          [['Until then'], 'there were no straight, stone-paved roads in Britain'],
          [['After that'], 'they built forts, towns and bathhouses across the land']]],
      ],
    },
    place: {
      label: 'Place', does: 'tells the reader where something happens', colour: '#0B7285', soft: '#E3FAFC',
      words: ['near this location', 'around here', 'in the city', 'behind the clouds', 'beyond the wall', 'inside the cave', 'out in the countryside', 'along the lane', 'here in this room', 'over the street'],
      scenes: [
        ['The Roman fort was guarded day and night', [
          [['Beyond the wall'], 'wild, windswept moorland stretched for miles'],
          [['Near this location'], 'archaeologists have discovered coins, pottery and a soldier’s helmet']]],
        ['At last, the storm began to ease', [
          [['Behind the clouds'], 'a pale sun was struggling to break through'],
          [['Out in the countryside'], 'farmers counted the trees that had fallen'],
          [['In the city'], 'people swept broken glass from the pavements'],
          [['Along the lane'], 'puddles glittered like scattered coins'],
          [['Over the street'], 'a tangle of power lines hung dangerously low']]],
        ['Welcome to our Victorian schoolroom', [
          [['Here in this room'], 'children sat in silent rows, copying letters onto slates'],
          [['Around here'], 'you will find the original wooden desks and inkwells']]],
        ['Mia switched on her torch and squeezed through the narrow gap', [
          [['Inside the cave'], 'ancient paintings of deer and horses covered the damp walls']]],
      ],
    },
    number: {
      label: 'Number and frequency', does: 'puts points in order, or tells the reader how often', colour: '#6741D9', soft: '#F3F0FF',
      words: ['firstly', 'secondly', 'lastly', 'once', 'twice', 'occasionally', 'rarely', 'every so often', 'often', 'sometimes'],
      scenes: [
        ['There are three reasons why our school needs a wildlife garden', [
          [['Firstly'], 'it would give birds, bees and hedgehogs a safe place to live']]],
        ['Firstly, a garden would give wildlife a safe place to live', [
          [['Secondly'], 'students could learn how to grow their own vegetables']]],
        ['Secondly, students could learn how to grow their own vegetables', [
          [['Lastly'], 'it would be a calm, peaceful place to read and relax']]],
        ['Hedgehogs are shy, nocturnal creatures', [
          [['Occasionally', 'Sometimes', 'Every so often'], 'you might spot one snuffling through a hedge at dusk'],
          [['Often'], 'they travel more than a kilometre in a single night']]],
        ['Mount Vesuvius towers over the Bay of Naples', [
          [['Once'], 'the busy Roman town of Pompeii stood at its foot'],
          [['Twice in the last two hundred years'], 'it has erupted violently']]],
      ],
    },
    exception: {
      label: 'Exception', does: 'tells the reader what is left out, or what is true in spite of something', colour: '#A61E4D', soft: '#FFF0F6',
      words: ['despite this', 'aside from', 'despite', 'excluding', 'even though', 'other than', 'with the exception of', 'apart from', 'however', 'besides'],
      scenes: [
        ['The rescue team finally reached the stranded climbers', [
          [['Aside from a few scratches', 'Apart from a few scratches', 'Other than a few scratches', 'With the exception of a few scratches'], 'they were completely unharmed']]],
        ['The weather forecast for the school trip was dreadful', [
          [['Despite this'], 'the coach set off on time'],
          [['However'], 'the sun shone brightly all afternoon']]],
        ['Storm clouds gathered menacingly over the bay', [
          [['Despite the howling wind', 'Even though the sea was rough'], 'the lifeboat crew launched their boat']]],
        ['We decided not to explore the tunnel', [
          [['Besides'], 'it was far too late to turn back now']]],
        ['The coach was packed for the trip to the coast', [
          [['Excluding the teachers'], 'there were thirty-two passengers on board']]],
      ],
    },
    cause: {
      label: 'Cause and effect', does: 'shows that one thing happens because of another', colour: '#D9480F', soft: '#FFF4E6',
      words: ['as a result', 'for this reason', 'subsequently', 'hence', 'as a consequence', 'due to', 'therefore', 'so as to', 'because of this', 'consequently'],
      scenes: [
        ['Plastic waste is polluting our oceans', [
          [['As a result', 'As a consequence', 'Consequently'], 'thousands of sea creatures are harmed every year'],
          [['For this reason', 'Therefore', 'Because of this', 'Hence'], 'we must all reduce the amount of plastic we use']]],
        ['Snow fell heavily throughout the night', [
          [['Due to the deep snow'], 'every school in the area was closed'],
          [['Subsequently'], 'several roads were blocked for days']]],
        ['The explorers had to cross the frozen river', [
          [['So as to stay safe'], 'they tested the ice with long poles before each step']]],
      ],
    },
    contrast: {
      label: 'Contrast and comparison', does: 'shows a difference, or compares one thing with another', colour: '#C92A2A', soft: '#FFF5F5',
      words: ['on the other hand', 'alternatively', 'similarly', 'nevertheless', 'in contrast', 'rather than', 'compared with', 'on the contrary', 'in comparison', 'however'],
      scenes: [
        ['Some people believe that zoos protect endangered animals', [
          [['On the other hand', 'However'], 'others argue that wild animals belong in their natural habitats']]],
        ['Cheetahs rely on short bursts of incredible speed', [
          [['In contrast', 'In comparison'], 'giant tortoises plod slowly but can live for over 150 years'],
          [['Similarly'], 'peregrine falcons use speed to catch their prey']]],
        ['The path through the forest was dark and treacherous', [
          [['Nevertheless'], 'the children pressed on bravely'],
          [['Alternatively'], 'they could follow the river back to the village'],
          [['Rather than turning back'], 'they decided to light a lantern and carry on']]],
        ['The old house was not frightening at all', [
          [['On the contrary'], 'it felt warm, cosy and welcoming']]],
        ['Mars is a small, rocky planet', [
          [['Compared with Earth'], 'it is only about half as wide']]],
      ],
    },
    clarify: {
      label: 'Clarification', does: 'explains, gives an example or sums up', colour: '#2B8A3E', soft: '#EBFBEE',
      words: ['in fact', 'in other words', 'to clarify', 'above all', 'the main reason for this', 'for instance', 'in essence', 'to summarise', 'to illustrate this', 'in conclusion'],
      scenes: [
        ['Rainforests are home to an astonishing variety of life', [
          [['In fact'], 'more than half of the world’s plant and animal species live there'],
          [['For instance', 'To illustrate this'], 'a single tree can be home to thousands of different insects']]],
        ['The Vikings could build a longship that sailed across oceans and up shallow rivers', [
          [['In other words', 'In essence'], 'they were expert shipbuilders']]],
        ['We have looked at the arguments for and against homework', [
          [['In conclusion', 'To summarise'], 'a small amount of homework can help students to learn'],
          [['Above all'], 'homework should be useful and not take up the whole evening'],
          [['To clarify'], 'we are not against homework – only against too much of it']]],
      ],
    },
    emphasis: {
      label: 'Emphasis and addition', does: 'adds another point, or shows which point matters most', colour: '#E67700', soft: '#FFF9DB',
      words: ['to clarify', 'most importantly', 'especially', 'primarily', 'furthermore', 'above all else', 'as well as', 'in addition to this', 'also', 'moreover'],
      scenes: [
        ['Recycling reduces the amount of rubbish sent to landfill', [
          [['Furthermore', 'Moreover', 'In addition to this', 'Also'], 'it saves energy and precious natural resources'],
          [['Most importantly', 'Above all else'], 'it helps to protect our planet for future generations']]],
        ['We should all eat more fruit', [
          [['As well as being delicious'], 'it is packed with vitamins that keep us healthy']]],
      ],
    },
  };
  const COHESION_ORDER = ['time', 'place', 'number', 'exception', 'cause', 'contrast', 'clarify', 'emphasis'];
  // examples for words that are better shown inside a sentence than used to start one
  const COHESION_EXTRA = {
    rarely: 'Snow leopards are almost impossible to find. Rarely do they come close to villages or roads.',
    especially: 'Rainforests are vital for our planet. They are especially important because they produce so much oxygen.',
    primarily: 'Owls hunt at night. They feed primarily on mice, voles and small birds.',
    'the main reason for this': 'Many castles were built on hills. The main reason for this is that defenders could see enemies approaching.',
    sometimes: 'Hedgehogs are shy, nocturnal creatures. Sometimes, you might spot one snuffling through a hedge at dusk.',
    'to clarify': 'We have looked at the arguments for and against homework. To clarify, we are not against homework – only against too much of it.',
  };
  function cohesionExample(word) {
    const w = word.toLowerCase();
    if (COHESION_EXTRA[w] && !['sometimes', 'to clarify'].includes(w)) return COHESION_EXTRA[w];
    return matExample(COHESION, COHESION_ORDER, COHESION_EXTRA, word);
  }
  // a few tempting adverbials of a different type, for each type
  const COHESION_DECOYS = { time: ['As a result', 'In contrast'], place: ['Meanwhile', 'For instance'], number: ['Nevertheless', 'Behind the clouds'], exception: ['Similarly', 'Secondly'], cause: ['Meanwhile', 'Similarly'], contrast: ['As a result', 'Furthermore'], clarify: ['Meanwhile', 'Despite this'], emphasis: ['On the other hand', 'At first'] };
  function decoyType(w) {
    return COHESION_ORDER.find((k) => COHESION[k].scenes.some(([, links]) => links.some(([advs]) => advs.includes(w))));
  }
  function cohesionPattern(k) {
    const C = COHESION[k];
    const lab = C.label.toLowerCase();
    return {
      id: k, name: C.label, blurb: `${/^[aeiou]/.test(lab) ? 'An' : 'A'} ${lab} adverbial ${C.does}.`,
      slots: [
        { part: 'mainclause', label: 'first sentence', opts: C.scenes.map(([first]) => o(first)) },
        { part: 'punct', opts: [o('.'), o(',', bad('These are two separate sentences. Joining them with a comma makes a comma splice. Use a full stop.'))] },
        { part: 'linker', label: `${lab} adverbial`, opts: merge(C.scenes.flatMap(([first, links]) => links.flatMap(([advs]) => advs.map((a) => o(a, { need: [first], note: `‘${a}’ is ${/^[aeiou]/.test(lab) ? 'an' : 'a'} ${lab} adverbial: it ${C.does}.` })))))
          .concat(COHESION_DECOYS[k].map((d) => { const t = COHESION[decoyType(d)]; const tl = t.label.toLowerCase(); return o(d, bad(`‘${d}’ is ${/^[aeiou]/.test(tl) ? 'an' : 'a'} ${tl} adverbial. It ${t.does}. Here you need ${/^[aeiou]/.test(lab) ? 'an' : 'a'} ${lab} adverbial, which ${C.does}.`)); })) },
        { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma comes after an adverbial at the start of a sentence.' })] },
        { part: 'mainclause', label: 'linked sentence', opts: merge(C.scenes.flatMap(([first, links]) => links.map(([advs, second]) => o(second, { need: advs.map((a) => `${first}&${a}`) })))) },
        stop('Two sentences, linked by an adverbial. That’s cohesion!'),
      ],
    };
  }

  const MODAL_SCALE = [
    ['might', 'It is possible, but not very likely.', 'It might snow tomorrow.'],
    ['may', 'It is possible. (May can also ask for permission: May I go out?)', 'We may go to the park later.'],
    ['could', 'It is possible. It could happen.', 'The bus could be late today.'],
    ['can', 'It is possible, or someone is able to do it.', 'Anyone can join the chess club.'],
    ['should', 'It is likely, or it is good advice.', 'You should wear a coat – it’s freezing!'],
    ['would', 'It would happen, if something else happened too.', 'I would help you if I had more time.'],
    ['will', 'It is certain to happen.', 'The sun will rise tomorrow morning.'],
    ['must', 'It is certain, or it is necessary.', 'You must wear a seatbelt in the car.'],
    ['have to', 'It is necessary. There is no choice.', 'We have to leave at three o’clock.'],
  ];

  const Y5 = [
    {
      id: 'apostrophes', codes: '5Wg.02', title: 'Apostrophes for contraction and possession', short: 'Apostrophes', icon: '❜',
      teach: [
        'An apostrophe for <strong>contraction</strong> shows where letters have been missed out: we are → we<strong>’</strong>re, do not → don<strong>’</strong>t.',
        'An apostrophe for <strong>possession</strong> shows that something belongs to someone: the girl<strong>’s</strong> bag (one girl).',
        'If the owner is a plural ending in <strong>s</strong>, just add an apostrophe: the girls<strong>’</strong> bags.',
        'If the plural doesn’t end in s, add <strong>’s</strong>: the children<strong>’s</strong> toys.',
        '<strong>it’s</strong> means ‘it is’. <strong>its</strong> (no apostrophe) means ‘belonging to it’.',
      ],
      patterns: [
        {
          id: 'contraction', name: 'Contraction', blurb: 'The apostrophe goes where the missing letters were.',
          slots: [
            { part: 'contraction', opts: CONTRACT.map(([c, full]) => o(c, { full: full.charAt(0).toUpperCase() + full.slice(1), note: `${c} = ${full}. The apostrophe shows where letters are missing.` })).concat([
              o('Were', bad('‘were’ is a different word. ‘we are’ is shortened to ‘we’re’, with an apostrophe.')),
              o('Its', bad('‘its’ means ‘belonging to it’. ‘it is’ is shortened to ‘it’s’, with an apostrophe.')),
              o('Dont', bad('Put the apostrophe where the letter is missing: do not → don’t.')),
            ]) },
            { part: 'mainclause', label: 'rest of the sentence', opts: CONTRACT.map(([c, , rest]) => o(rest, { need: [c] })) },
            stop('A contraction is fine in speech and informal writing. In formal writing, use the full words.'),
          ],
        },
        {
          id: 'possession', name: 'Possession', blurb: 'Who does it belong to? One owner or more than one?',
          slots: [
            { part: 'nounphrase', label: 'owner', opts: OWNERS.map(([w, k]) => o(w, k === 'name-s' ? { note: 'For a name ending in s, you can add ’s (James’s), or just ’ (James’). Both are correct.' } : {})) },
            { part: 'punct', label: 'apostrophe', opts: [
              o('’s', { wrong: [wrongIf(ownerOf('plural-s'), 'This plural already ends in s, so just add an apostrophe after the s.')], note: 'Add ’s to show belonging.' }),
              o('’', { wrong: [wrongIf(ownerOf('one'), 'There is only one owner, so add ’s.'), wrongIf(ownerOf('plural'), '‘children’ is plural but doesn’t end in s, so add ’s.')], note: 'The plural already ends in s, so the apostrophe goes after the s.' }),
            ] },
            { part: 'noun', opts: each(['football', 'lunch box', 'kite', 'pencil case']) },
            { part: 'mainclause', label: 'rest of the sentence', opts: each(['was found under the bench', 'had a hole in it', 'was bright red', 'flew over the fence']) },
            stop('The apostrophe shows who it belongs to.'),
          ],
        },
      ],
      changes: [
        change('The childrens toys were everywhere.', 'Add the missing apostrophe.', [
          ['nounphrase', 'The children'],
          ['punct', '’s', [['’', '‘children’ is plural but doesn’t end in s, so add ’s.']]],
          ['noun', 'toys'],
          ['mainclause', 'were everywhere'],
          ['punct', '.'],
        ]),
        change('Its a lovely day and the dog is wagging it’s tail.', 'Correct the apostrophes.', [
          ['contraction', o('It’s', { full: 'It is' }), [['Its', '‘It is’ needs an apostrophe: It’s.']]],
          ['mainclause', 'a lovely day'],
          ['conjc', 'and'],
          ['nounphrase', 'the dog'],
          ['aux', 'is'],
          ['verb', 'wagging'],
          ['determiner', 'its', [['it’s', '‘it’s’ means ‘it is’. For ‘belonging to it’, use ‘its’: no apostrophe.']], 'its or it’s?'],
          ['noun', 'tail'],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'speech', codes: '5Wg.03 · 5Rg.01', title: 'Direct and reported speech', short: 'Direct speech', icon: '💬', mats: ['seat'],
      teach: [
        '<strong>Direct speech</strong> shows the exact words someone says, inside <strong>inverted commas</strong>.',
        'The punctuation at the end of the speech goes <strong>inside</strong> the inverted commas: <em>“Watch out!” shouted Leo.</em>',
        'If the speech comes first and the sentence carries on, end the speech with a comma (or ? or !): <em>“We need to leave now,” whispered Maya.</em>',
        'If the reporting clause comes first, put a comma before the speech: <em>The captain asked, “Where is the map?”</em>',
        '<strong>Reported speech</strong> tells us what someone said without their exact words (no inverted commas): <em>Maya said that she was hungry.</em>',
        '<strong>Characterise</strong> your speech with <strong>SEAT</strong> (Speech, Emotion, Action, Thoughts) to show the reader what a character is like without telling them.',
      ],
      patterns: DIRECT6.patterns.slice(0, 2).concat(SEAT_PATTERNS, [{
        id: 'reported', name: 'Reported speech', blurb: 'No inverted commas: tell the reader what was said.',
        slots: [
          { part: 'propernoun', label: 'who spoke', opts: each(['Maya', 'Leo']) },
          { part: 'verb', label: 'reporting verb', opts: each(['said', 'asked']) },
          { part: 'conjs', opts: [
            o('that', { wrong: [wrongIf(['asked'], 'For a question, use ‘if’: Leo asked if…')] }),
            o('if', { wrong: [wrongIf(['said'], 'For something someone said, use ‘that’.')] }),
          ] },
          { part: 'subclause', label: 'what was said', opts: merge([
            o('she was hungry', { need: ['Maya&said'], note: 'Maya’s exact words were “I am hungry.” In reported speech, ‘I’ becomes ‘she’.' }),
            o('I am hungry', { need: ['Maya&said', 'Leo&said'], part: 'speech', ...bad('These are the exact words. In reported speech, change ‘I’ to ‘she’ or ‘he’, e.g. she was hungry.') }),
            o('he was hungry', { need: ['Leo&said'], note: 'Leo’s exact words were “I am hungry.” In reported speech, ‘I’ becomes ‘he’.' }),
            o('she could play outside', { need: ['Maya&asked'], note: 'Maya asked, “Can I play outside?”' }),
            o('he could play outside', { need: ['Leo&asked'], note: 'Leo asked, “Can I play outside?”' }),
            o('can I play outside', { need: ['Maya&asked', 'Leo&asked'], part: 'speech', ...bad('In reported speech the question becomes a statement: …if she could play outside.') }),
          ]) },
          { part: 'punct', opts: [o('.'), o('?', bad('Reported speech isn’t a direct question, so it ends with a full stop.'))] },
        ],
      }]),
      changes: [SEAT_CHANGE].concat(DIRECT6.changes.filter((c) => c !== SEAT_CHANGE).slice(0, 2), [
        change('“I am hungry,” said Leo.', 'Change it into reported speech.', [
          ['propernoun', 'Leo'],
          ['verb', 'said'],
          ['conjs', 'that'],
          ['subclause', 'he was hungry', [['I am hungry', 'In reported speech we don’t use the exact words: change ‘I’ to ‘he’.', 'speech']]],
          ['punct', '.'],
        ]),
      ]),
    },
    {
      id: 'modals', codes: '5Wg.05', title: 'Modal verbs: how likely is it?', short: 'Modal verbs', icon: '🎚️', gauge: 'modal',
      teach: [
        '<strong>Modal verbs</strong> help the main verb. They show how likely something is, or give advice.',
        'From weakest to strongest: <strong>might, may, could, can, should, would, will, must, have to</strong>. Use the gauge to compare them.',
        '<strong>won’t</strong> and <strong>can’t</strong> say something is not going to happen, or is impossible.',
        'After a modal verb, use the verb without -s or -ed: it might <em>rain</em> (not it might rains).',
        'Standard English: <strong>should have, could have, would have</strong>. Never ‘should of’.',
      ],
      patterns: [
        {
          id: 'likely', name: 'How likely?', blurb: 'Choose a modal verb to show how likely it is.',
          slots: [
            { part: 'subject', opts: each(['It', 'Our team', 'The bus', 'You']) },
            { part: 'modal', opts: [
              o('will', { note: '‘will’: it is certain to happen.' }), o('must', { note: '‘must’: it has to happen, or we are sure it is true.' }),
              o('should', { note: '‘should’: it is likely, or it is good advice.' }), o('might', { note: '‘might’: it is possible, but not certain.' }),
              o('could', { note: '‘could’: it is possible.' }), o('may', { note: '‘may’: it is possible.' }), o('won’t', { note: '‘won’t’ (will not): it is not going to happen.' }),
            ] },
            { part: 'verb', label: 'main verb (and the rest)', opts: [
              o('rain later', { need: ['It'] }), o('win the match', { need: ['Our team'] }), o('arrive late', { need: ['The bus'] }), o('wear a coat', { need: ['You'] }),
              o('rains later', { need: ['It'], ...bad('After a modal verb, use the verb without -s: it might rain.') }),
              o('arrives late', { need: ['The bus'], ...bad('After a modal verb, use the verb without -s: the bus might arrive.') }),
            ] },
            stop('The modal verb shows how sure we are.'),
          ],
        },
        {
          id: 'have', name: 'Modal + have', blurb: 'Talking about the past: should have, could have, might have.',
          slots: [
            { part: 'subject', opts: each(['We', 'You', 'The explorers']) },
            { part: 'modal', label: 'modal + have', opts: [
              o('should have', { note: '‘should have’: it would have been the right thing to do.' }), o('could have', { note: '‘could have’: it was possible.' }), o('might have', { note: '‘might have’: perhaps it happened.' }),
              o('should of', bad('‘should of’ isn’t standard English. It only sounds like it. Write ‘should have’.')),
              o('could of', bad('‘could of’ isn’t standard English. Write ‘could have’.')),
            ] },
            { part: 'verb', label: 'past participle (and the rest)', opts: [
              o('left earlier', { need: ['We'] }), o('told me sooner', { need: ['You'] }), o('taken a different path', { need: ['The explorers'] }),
              o('took a different path', { need: ['The explorers'], ...bad('After ‘have’, use the past participle: taken, not took.') }),
            ] },
            stop('Modal + have looks back at the past.'),
          ],
        },
      ],
      changes: [
        change('It will rain this afternoon.', 'Make it sound possible, but not certain.', [
          ['subject', 'It'],
          ['modal', 'might', [['will', '‘will’ sounds certain. Use a modal verb that shows it is only possible.'], ['must', '‘must’ sounds certain. Use a modal verb that shows it is only possible.']]],
          ['verb', 'rain this afternoon', [['rains this afternoon', 'After a modal verb, use the verb without -s.']]],
          ['punct', '.'],
        ]),
        change('You should of told me.', 'Correct it into standard English.', [
          ['subject', 'You'],
          ['modal', 'should have', [['should of', '‘should of’ isn’t standard English. Write ‘should have’.']]],
          ['verb', 'told me'],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'pronouns', codes: '5Wg.06 · 5Rg.04', title: 'Pronouns and possessive pronouns', short: 'Pronouns', icon: '👉', mats: ['pronountypes'],
      teach: [
        '<strong>Pronouns</strong> (I, you, he, she, it, we, they, me, him, her, us, them) replace nouns so we don’t keep repeating them.',
        'Make it <strong>clear</strong> who or what the pronoun refers to, and make it agree: one thing → it, more than one → they/them.',
        '<strong>Possessive pronouns</strong> show who something belongs to: mine, yours, his, hers, its, ours, theirs.',
        'Possessive pronouns <strong>never</strong> have an apostrophe: hers, yours, theirs (not her’s).',
        'Ready for more? There are other types too: reflexive, relative, demonstrative, interrogative and indefinite. Explore them on the <strong>Types of pronouns</strong> poster.',
      ],
      patterns: [
        {
          id: 'repeat', name: 'Avoid repetition', blurb: 'Use a pronoun so you don’t repeat the noun.',
          slots: [
            { part: 'mainclause', opts: each(['My sister found a kitten', 'Grandad planted some seeds', 'The twins built a den', 'The rocket blasted off']) },
            { part: 'punct', opts: [o('.')] },
            { part: 'pronoun', opts: [
              o('She', { wrong: [wrongIf(['Grandad planted some seeds', 'The twins built a den', 'The rocket blasted off'], 'Check who the sentence is about. Which pronoun matches?')], note: '‘She’ refers back to ‘my sister’.' }),
              o('He', { wrong: [wrongIf(['My sister found a kitten', 'The twins built a den', 'The rocket blasted off'], 'Check who the sentence is about. Which pronoun matches?')], note: '‘He’ refers back to ‘Grandad’.' }),
              o('They', { wrong: [wrongIf(['My sister found a kitten', 'Grandad planted some seeds', 'The rocket blasted off'], '‘They’ is for more than one. Check who the sentence is about.')], note: '‘They’ refers back to ‘the twins’: more than one.' }),
              o('It', { wrong: [wrongIf(['My sister found a kitten', 'Grandad planted some seeds', 'The twins built a den'], 'We use ‘it’ for things, not people.')], note: '‘It’ refers back to ‘the rocket’.' }),
            ] },
            { part: 'mainclause', label: 'rest of the sentence', opts: [
              o('took it home', { need: ['My sister found a kitten'], note: '‘it’ refers to the kitten.' }), o('watered them every day', { need: ['Grandad planted some seeds'], note: '‘them’ refers to the seeds: more than one.' }),
              o('watered it every day', { need: ['Grandad planted some seeds'], ...bad('‘seeds’ is plural, so use ‘them’, not ‘it’.') }),
              o('played in it all afternoon', { need: ['The twins built a den'] }), o('soared into space', { need: ['The rocket blasted off'] }),
            ] },
            stop('The pronoun avoids repeating the noun.'),
          ],
        },
        {
          id: 'possessive', name: 'Possessive pronouns', blurb: 'Whose is it? No apostrophe needed.',
          slots: [
            { part: 'nounphrase', opts: [o('That bike', { num: 1 }), o('This drawing', { num: 1 }), o('These books', { num: 2 }), o('Those trainers', { num: 2 })] },
            { part: 'verb', opts: [o('is', { num: 1 }), o('are', { num: 2 })] },
            { part: 'pronoun', label: 'possessive pronoun', opts: [
              o('mine'), o('yours'), o('hers'), o('his'), o('ours'), o('theirs'),
              o('her’s', bad('Possessive pronouns never have an apostrophe: hers.')), o('their’s', bad('Possessive pronouns never have an apostrophe: theirs.')),
              o('mines', bad('‘mines’ isn’t standard English. Say ‘mine’.')),
            ] },
            stop('Possessive pronouns: mine, yours, his, hers, ours, theirs.'),
          ],
        },
      ],
      changes: [
        change('The dog wagged the dog’s tail.', 'Use a pronoun to avoid repeating ‘the dog’.', [
          ['nounphrase', 'The dog'],
          ['verb', 'wagged'],
          ['determiner', 'its', [['it’s', '‘it’s’ means ‘it is’. For ‘belonging to it’, use ‘its’.'], ['the dog’s', 'That repeats ‘the dog’. Use a pronoun word instead.', 'nounphrase']], 'its or it’s?'],
          ['noun', 'tail'],
          ['punct', '.'],
        ]),
        change('That pencil case belongs to me.', 'Rewrite it using a possessive pronoun.', [
          ['nounphrase', 'That pencil case'],
          ['verb', 'is'],
          ['pronoun', 'mine', [['mines', '‘mines’ isn’t standard English. Say ‘mine’.'], ['my', '‘my’ needs a noun after it (my pencil case). On its own, use ‘mine’.', 'determiner']]],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'compare', codes: '5Wg.07', title: 'Comparatives and superlatives', short: 'Comparing', icon: '📏',
      teach: [
        '<strong>Comparatives</strong> compare two things: short words add <strong>-er</strong> (faster), long words use <strong>more</strong> (more difficult). Use <strong>than</strong>.',
        '<strong>Superlatives</strong> say something is the most of all: <strong>-est</strong> (fastest) or <strong>most</strong> (most difficult), usually with <strong>the</strong>.',
        'Never use both: <em>more faster</em> ✘. Double the last letter after a short vowel: big → bigger.',
        'Irregular: good → better → best; bad → worse → worst.',
        'Adverbs compare with more/most: Sam ran <em>more quickly</em> than Ava.',
      ],
      patterns: [
        {
          id: 'comparative', name: 'Comparing two', blurb: 'Comparative + than.',
          slots: [
            { part: 'subject', opts: COMPARE.map((c) => o(c.subj)) },
            { part: 'verb', opts: [o('is')] },
            { part: 'adjective', label: 'comparative', opts: merge(COMPARE.flatMap((c) => [o(c.more, { need: [c.subj] }), o(c.most, { need: [c.subj], ...bad('We are comparing two things, so use the comparative (-er or more), not the superlative.') })]
              .concat(c.wrongs.map(([w, m]) => o(w, { need: [c.subj], ...bad(m) }))))) },
            { part: 'prepphrase', label: 'than…', opts: COMPARE.map((c) => o('than ' + c.than, { need: [c.subj] })) },
            stop('Comparative + than compares two things.'),
          ],
        },
        {
          id: 'superlative', name: 'The most of all', blurb: 'the + superlative.',
          slots: [
            { part: 'subject', opts: each(['Jupiter', 'The blue whale', 'Today', 'Science']) },
            { part: 'verb', opts: [o('is')] },
            { part: 'determiner', opts: [o('the')] },
            { part: 'adjective', label: 'superlative', opts: [
              o('biggest', { need: ['Jupiter'] }), o('bigger', { need: ['Jupiter'], ...bad('Comparing all the planets needs the superlative: biggest.') }),
              o('largest', { need: ['The blue whale'] }), o('most large', { need: ['The blue whale'], ...bad('Short adjectives add -est: largest.') }),
              o('best', { need: ['Today'] }), o('goodest', { need: ['Today'], ...bad('‘good’ is irregular: good → better → best.') }),
              o('most interesting', { need: ['Science'] }), o('interestingest', { need: ['Science'], ...bad('Long adjectives use ‘most’: most interesting.') }),
            ] },
            { part: 'nounphrase', label: 'what kind', opts: [o('planet in the solar system', { need: ['Jupiter'] }), o('animal on Earth', { need: ['The blue whale'] }), o('day of the holidays', { need: ['Today'] }), o('lesson of the week', { need: ['Science'] })] },
            stop('the + superlative = the most of all.'),
          ],
        },
        {
          id: 'adverbs', name: 'Comparing adverbs', blurb: 'more / most + an -ly adverb.',
          slots: [
            { part: 'subject', opts: each(['Sam', 'The tortoise']) },
            { part: 'verb', opts: [o('ran', { need: ['Sam'] }), o('moved', { need: ['The tortoise'] })] },
            { part: 'adverb', label: 'comparative adverb', opts: [
              o('more quickly', { need: ['Sam'] }), o('quicklier', { need: ['Sam'], ...bad('Adverbs ending in -ly use ‘more’: more quickly.') }),
              o('more slowly', { need: ['The tortoise'] }), o('slowlier', { need: ['The tortoise'], ...bad('Adverbs ending in -ly use ‘more’: more slowly.') }),
            ] },
            { part: 'prepphrase', label: 'than…', opts: [o('than Ava', { need: ['Sam'] }), o('than the hare', { need: ['The tortoise'] })] },
            stop('more + adverb + than.'),
          ],
        },
      ],
      changes: [
        change('Jupiter is more big than Earth.', 'Correct the comparative.', [
          ['subject', 'Jupiter'], ['verb', 'is'],
          ['adjective', 'bigger', [['more big', 'Short adjectives add -er: bigger.'], ['biggest', 'Comparing two things needs the comparative: bigger.']]],
          ['prepphrase', 'than Earth'], ['punct', '.'],
        ]),
        change('This is the goodest cake ever.', 'Correct the superlative.', [
          ['subject', 'This'], ['verb', 'is'], ['determiner', 'the'],
          ['adjective', 'best', [['goodest', '‘good’ is irregular: good → better → best.'], ['better', 'It is the most of all, so use the superlative: best.']]],
          ['nounphrase', 'cake ever'], ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'viewpoint', codes: '5Wc.03 · 5Wc.08', title: 'Viewpoint: first and third person', short: 'Viewpoint', icon: '👁️', mats: ['persons'],
      teach: [
        '<strong>First person</strong> (I, we, my, our): the narrator is in the story, telling it from their own viewpoint.',
        '<strong>Third person</strong> (he, she, they, his, her, their): the narrator tells the story from the outside.',
        '<strong>Second person</strong> (you, your) speaks directly to the reader. It is used in instructions, adverts and persuasive writing, and sometimes in ‘choose your own adventure’ stories.',
        '<strong>Keep the viewpoint consistent</strong>: don’t switch from ‘I’ to ‘she’ halfway through.',
        'Rewriting events from another character’s viewpoint can change how the reader feels.',
      ],
      patterns: [{
        id: 'consistent', name: 'Keep it consistent', blurb: 'Choose a viewpoint, then stick to it.',
        slots: [
          { part: 'subject', opts: PERSONS.map(([p]) => o(p)) },
          { part: 'mainclause', label: 'what happened', opts: VIEW_SCENES.map(([a]) => o(a)) },
          { part: 'punct', opts: [o('.')] },
          { part: 'subject', label: 'same viewpoint', opts: PERSONS.map(([p, , pv]) => o(p, { wrong: PERSONS.filter((x) => x[0] !== p).map(([q, , qv]) => wrongIf([q], qv === pv ? `Keep the same narrator: you started with ‘${q}’, so carry on with ‘${q}’.` : `You started in the ${qv} person (‘${q}’). Keep the viewpoint consistent: carry on with ‘${q}’.`)) })) },
          { part: 'verb', opts: VIEW_SCENES.map(([a, v]) => o(v, { need: [a] })) },
          { part: 'object', opts: merge(VIEW_SCENES.flatMap(([a, , thing]) => PERSONS.map(([p, pos]) => o(`${pos} ${thing}`, { need: [`${a}&${p}`] })))) },
          stop('One viewpoint all the way through.'),
        ],
      }],
      changes: [
        change('I opened the creaky door. She held her breath.', 'Keep the second sentence in the first person.', [
          ['subject', 'I'], ['mainclause', 'opened the creaky door'], ['punct', '.'],
          ['subject', 'I', [['She', 'The story is in the first person (I), so keep using ‘I’.']]],
          ['verb', 'held'],
          ['object', 'my breath', [['her breath', 'In the first person, it is ‘my’ breath.']]],
          ['punct', '.'],
        ]),
        change('We packed our bags and set off.', 'Rewrite it in the third person, about the explorers.', [
          ['subject', 'The explorers', [['We', '‘We’ is first person. Use the third person: The explorers.']]],
          ['verb', 'packed'],
          ['object', 'their bags', [['our bags', '‘our’ is first person. In the third person, use ‘their’.']]],
          ['conjc', 'and'],
          ['mainclause', 'set off'],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'lists5', codes: '5Ws.03', title: 'Numbered and bulleted lists', short: 'Lists', icon: '🔢',
      teach: [
        '<strong>Numbered lists</strong> are for steps that must be done <strong>in order</strong>, e.g. instructions.',
        'Each instruction starts with a <strong>command (imperative) verb</strong>: Fill, Push, Water, Spread…',
        '<strong>Bulleted lists</strong> are for items where the order doesn’t matter. Introduce them with a colon.',
        'Keep bullet points consistent: all in lower case with no full stops, or all as sentences.',
      ],
      patterns: [
        {
          id: 'numbered', name: 'Numbered instructions', blurb: 'Steps in the right order, each starting with a command verb.', layout: 'numbered',
          slots: [
            { part: 'nounphrase', label: 'title', opts: Object.keys(STEPS).map((t) => o(t)) },
            ...[1, 2, 3, 4].map((n) => ({
              part: 'mainclause', label: `step ${n}`, unique: true,
              opts: merge(Object.entries(STEPS).flatMap(([t, steps]) => steps.map((s, k) => o(s, { need: [t], order: k + 1 }))
                .concat(n === 1 ? [o(NOT_COMMANDS[t], { need: [t], ...bad('Instructions start with a command (imperative) verb, e.g. Fill, Push, Water.') })] : []))),
            })),
          ],
        },
        Y6.find((u) => u.id === 'lists').patterns[1],
      ],
      changes: [
        Object.assign(change('How to plant a seed: water it gently, fill a pot with soil, push the seed into the soil.', 'Put the instructions in the right order as a numbered list.', [
          ['nounphrase', 'How to plant a seed'],
          ['mainclause', o('Fill a pot with soil', { order: 1 }), [['Water it gently', 'You can’t water the seed yet: what do you need first?'], ['Push the seed into the soil', 'You need a pot of soil first!']], 'step 1'],
          ['mainclause', o('Push the seed into the soil', { order: 2 }), [['Water it gently', 'Is the seed in the soil yet?']], 'step 2'],
          ['mainclause', o('Water it gently', { order: 3 }), [], 'step 3'],
        ]), { layout: 'numbered' }),
      ],
    },
    {
      id: 'cohesion', codes: '5Ws.01 · 5Ws.02 · 5Wg.08', title: 'Adverbials for cohesion', short: 'Cohesion', icon: '🧵', mat: 'cohesion',
      teach: [
        '<strong>Cohesion</strong> means the sentences and paragraphs link together, so the writing flows and the reader can follow it.',
        '<strong>Adverbials</strong> are words or phrases that tell us more about a verb or a clause. They can be adverbs (<em>meanwhile</em>), preposition phrases (<em>beyond the wall</em>) or subordinate clauses (<em>even though the sea was rough</em>).',
        'There are eight types to choose from: <strong>time, place, number and frequency, exception, cause and effect, contrast and comparison, clarification, emphasis and addition</strong>. Pick the one that matches how the ideas are linked.',
        'When an adverbial starts a sentence (a <strong>fronted adverbial</strong>), put a <strong>comma</strong> after it.',
        '<strong>Pronouns</strong> also link back to things already mentioned: we rolled the dough into balls… we baked <em>them</em>.',
      ],
      patterns: COHESION_ORDER.map(cohesionPattern).concat([{
        id: 'recount', name: 'Linked recount', blurb: 'Three sentences, linked with connectives and pronouns.',
        slots: [
          { part: 'linker', label: 'start', opts: [o('First'), o('To begin with'), o('Finally', bad('‘Finally’ is for the last thing. How do we start?'))] },
          { part: 'punct', label: 'comma', opts: [o(',')] },
          { part: 'mainclause', opts: RECOUNTS.map((r) => o(r[0])) },
          { part: 'punct', opts: [o('.')] },
          { part: 'linker', label: 'middle', opts: [o('Next'), o('After that'), o('Then'), o('First', bad('We have already started. Use a connective like Next or After that.'))] },
          { part: 'punct', label: 'comma', opts: [o(',')] },
          { part: 'mainclause', opts: RECOUNTS.map((r) => o(r[1], { need: [r[0]], note: r[1].includes(' its ') ? '‘its’ links back to the castle.' : '' })) },
          { part: 'punct', opts: [o('.')] },
          { part: 'linker', label: 'end', opts: [o('Finally'), o('In the end'), o('First', bad('This is the last thing that happened. Use Finally or In the end.'))] },
          { part: 'punct', label: 'comma', opts: [o(',')] },
          { part: 'mainclause', opts: RECOUNTS.map((r) => o(r[2], { need: [r[1]], note: r[2].includes('them') ? '‘them’ links back to the balls of dough: cohesion!' : '' })) },
          stop('Three sentences linked together.'),
        ],
      }]),
      changes: [
        change('Plastic waste is polluting our oceans. Thousands of sea creatures are harmed every year.', 'Link the second sentence with a cause and effect adverbial.', [
          ['mainclause', 'Plastic waste is polluting our oceans'], ['punct', '.'],
          ['linker', 'As a result', [['Similarly', '‘Similarly’ compares two things. This sentence is a result of the first. Use a cause and effect adverbial.'], ['Meanwhile', '‘Meanwhile’ is a time adverbial. This sentence is a result of the first.']]],
          ['punct', ','],
          ['mainclause', 'thousands of sea creatures are harmed every year', [['Thousands of sea creatures are harmed every year', 'After the adverbial and comma, the sentence carries on in lower case.']]],
          ['punct', '.'],
        ]),
        change('Some people believe that zoos protect endangered animals. Others argue that wild animals belong in their natural habitats.', 'Link the second sentence with a contrast adverbial.', [
          ['mainclause', 'Some people believe that zoos protect endangered animals'], ['punct', '.'],
          ['linker', 'On the other hand', [['Furthermore', '‘Furthermore’ adds a similar point. This is the other side of the argument. Use a contrast adverbial.'], ['As a result', 'This isn’t a result: it’s the other side of the argument.']]],
          ['punct', ','],
          ['mainclause', 'others argue that wild animals belong in their natural habitats'],
          ['punct', '.'],
        ]),
        change('The rescue team finally reached the stranded climbers. They had a few scratches. They were completely unharmed.', 'Combine the last two sentences using an exception adverbial.', [
          ['mainclause', 'The rescue team finally reached the stranded climbers'], ['punct', '.'],
          ['linker', 'Apart from a few scratches', [['Because of a few scratches', 'That suggests the scratches caused something. Use an exception adverbial: Apart from…'], ['Furthermore', '‘Furthermore’ adds a point. Here you need an exception adverbial: Apart from…']]],
          ['punct', ','],
          ['mainclause', 'they were completely unharmed'],
          ['punct', '.'],
        ]),
        change('The explorers pitched their tents. A ferocious storm was gathering beyond the ridge at the same time.', 'Link the sentences with a time adverbial instead of ‘at the same time’.', [
          ['mainclause', 'The explorers pitched their tents'], ['punct', '.'],
          ['linker', 'Meanwhile', [['As a result', 'The storm wasn’t caused by the tents! Use a time adverbial.'], ['In conclusion', '‘In conclusion’ sums up an argument. Use a time adverbial.']]],
          ['punct', ','],
          ['mainclause', 'a ferocious storm was gathering beyond the ridge'],
          ['punct', '.'],
        ]),
        change('We went to the beach. We had lunch in the beach café.', 'Link the second sentence with a connective, and use a pronoun instead of repeating ‘the beach’.', [
          ['mainclause', 'We went to the beach'], ['punct', '.'],
          ['linker', 'After that', [['First', 'This happened next, so use a connective like After that.']]],
          ['punct', ','],
          ['mainclause', 'we had lunch in its café', [['we had lunch in the beach café', 'Use a pronoun (its) so you don’t repeat ‘the beach’.']]],
          ['punct', '.'],
        ]),
      ],
    },
  ];

  // ------------------------------------------------------------------ Year 4: fronted adverbials (word mat)
  // each type: the words on the mat, and story sentences that use them ([adverbials], main clause)
  const FRONTED = {
    time: {
      label: 'Time', does: 'tells the reader when', colour: '#1971C2', soft: '#E7F5FF',
      words: ['After it had finished', 'Immediately before lunch', 'Last month', 'Now', 'Soon', 'Yesterday', 'Today', 'Tomorrow', 'Next year', 'In January', 'On Tuesday', 'In the morning', 'After a while', 'As soon as she could', 'Before long', 'All of a sudden', 'Just then', 'Eventually', 'Later that day', 'Through the night', 'Always early for the meeting', 'When the rain had stopped'],
      scenes: [['', [
        [['All of a sudden', 'Just then'], 'a deafening crash echoed through the castle'],
        [['Before long', 'After a while', 'Eventually', 'Soon'], 'the travellers reached the edge of the dark forest'],
        [['Through the night'], 'the storm raged around the tiny cottage'],
        [['When the rain had stopped'], 'the children raced outside to splash in the puddles'],
        [['After it had finished'], 'the audience leapt to their feet and cheered'],
        [['Immediately before lunch'], 'Mrs Patel announced a surprise visitor'],
        [['Yesterday', 'Last month', 'On Tuesday', 'In January'], 'a mysterious parcel arrived at our school'],
        [['Today', 'Now'], 'the explorers are ready to begin their journey'],
        [['Tomorrow', 'Next year'], 'we will sail to the land beyond the mountains'],
        [['In the morning'], 'the heavy castle gates creaked open'],
        [['As soon as she could'], 'Ella ran to tell her grandmother the news'],
        [['Later that day'], 'a strange footprint appeared in the snow'],
        [['Always early for the meeting'], 'Mr Grimshaw was already waiting by the door'],
      ]]],
    },
    frequency: {
      label: 'Frequency', does: 'tells the reader how often', colour: '#6741D9', soft: '#F3F0FF',
      words: ['Often', 'Again', 'Every day', 'Each week', 'Once a fortnight', 'Twice a year', 'Sometimes when it is hot', 'Rarely', 'Every second', 'Several times a minute', 'Once or twice', 'Three times a week', 'Regularly', 'Frequently', 'Infrequently', 'Occasionally', 'Never in my life', 'Never before', 'Constantly talking to each other'],
      scenes: [['', [
        [['Every day', 'Each week', 'Regularly', 'Frequently', 'Often'], 'the old fisherman rowed out to the lighthouse'],
        [['Once a fortnight', 'Three times a week'], 'Grandad takes us swimming at the leisure centre'],
        [['Twice a year', 'Occasionally', 'Infrequently'], 'the travelling circus came to town'],
        [['Again'], 'the mysterious knocking began'],
        [['Every second', 'Several times a minute'], 'the lighthouse beam swept across the dark water'],
        [['Once or twice'], 'I thought I saw a shadow move behind the curtain'],
        [['Sometimes when it is hot'], 'the lions rest in the shade of the acacia trees'],
        [['Constantly talking to each other'], 'the twins wandered through the busy market'],
      ]]],
    },
    place: {
      label: 'Place', does: 'tells the reader where', colour: '#0B7285', soft: '#E3FAFC',
      words: ['Above the clouds', 'Below the sea', 'Outside', 'Over there', 'Under the ground', 'Upstairs', 'In the distance', 'Everywhere she looked', 'Around the corner', 'Back at the house', 'Behind the sofa', 'Down the street', 'On the path', 'Inside the box', 'Along the riverbank', 'Over my bed', 'Far away', 'Wherever they went', 'North of here', 'Through the forest', 'Between the sea and the sky'],
      scenes: [['', [
        [['Above the clouds'], 'a golden eagle soared silently'],
        [['Below the sea'], 'a forgotten city glittered in the gloom'],
        [['Outside', 'Down the street'], 'the wind howled and the rain lashed down'],
        [['Over there'], 'a tiny light was flickering between the trees'],
        [['In the distance', 'Far away'], 'a lonely wolf howled at the moon'],
        [['North of here'], 'there is a land of endless ice and snow'],
        [['Under the ground'], 'the moles dug a maze of winding tunnels'],
        [['Upstairs', 'Back at the house'], 'the floorboards creaked mysteriously'],
        [['Everywhere she looked'], 'there were piles of glittering gold'],
        [['Around the corner'], 'a strange shop had appeared overnight'],
        [['Behind the sofa'], 'the puppy was chewing Dad’s favourite slipper'],
        [['On the path', 'Along the riverbank', 'Through the forest'], 'the children followed a trail of muddy footprints'],
        [['Inside the box'], 'there was a tiny silver key'],
        [['Over my bed'], 'a spider was spinning a delicate web'],
        [['Wherever they went'], 'the little dog trotted happily behind them'],
        [['Between the sea and the sky'], 'a flock of seagulls circled and swooped'],
      ]]],
    },
    manner: {
      label: 'Manner', does: 'tells the reader how', colour: '#C92A2A', soft: '#FFF5F5',
      words: ['Fortunately', 'Sadly', 'Slowly', 'Awkwardly', 'Bravely', 'As fast as he could', 'Without a sound', 'Suddenly', 'Creeping cautiously', 'Unfortunately', 'Noisily eating his burger', 'Anxiously', 'Nervously', 'Mysteriously', 'Quickly and unexpectedly', 'Desperately looking for a way out', 'Carefully avoiding the cracks', 'Frantically searching for clues'],
      scenes: [['', [
        [['Fortunately'], 'the lifeguard spotted the swimmer just in time'],
        [['Unfortunately', 'Sadly'], 'the bridge had been washed away by the flood'],
        [['Slowly', 'Nervously', 'Anxiously', 'Creeping cautiously'], 'Tom pushed open the creaky cellar door'],
        [['Awkwardly'], 'the giraffe bent down to drink from the waterhole'],
        [['Bravely'], 'the young knight stepped towards the dragon'],
        [['As fast as he could'], 'Leo raced towards the finishing line'],
        [['Without a sound', 'Mysteriously'], 'the black cat vanished into the shadows'],
        [['Suddenly', 'Quickly and unexpectedly'], 'the trapdoor snapped shut behind them'],
        [['Noisily eating his burger'], 'Uncle Bob told us all about his holiday'],
        [['Desperately looking for a way out'], 'the trapped mouse scurried along the skirting board'],
        [['Carefully avoiding the cracks'], 'Maya hopped along the pavement'],
        [['Frantically searching for clues'], 'the detective turned the room upside down'],
      ]]],
    },
    possibility: {
      label: 'Degrees of possibility', does: 'tells the reader how likely or certain something is', colour: '#E67700', soft: '#FFF9DB',
      words: ['Almost unbelievably', 'Perhaps', 'Surely', 'Undoubtedly', 'Obviously', 'Certainly', 'Definitely', 'Maybe', 'Possibly', 'Clearly', 'Impossibly', 'With undoubtable certainty'],
      scenes: [['', [
        [['Perhaps', 'Maybe', 'Possibly'], 'the treasure is hidden somewhere on this island'],
        [['Surely'], 'someone must have heard the scream'],
        [['Undoubtedly', 'Certainly', 'Definitely', 'With undoubtable certainty'], 'this is the most dangerous mountain in the world'],
        [['Obviously', 'Clearly'], 'the giant had not eaten for days'],
        [['Almost unbelievably', 'Impossibly'], 'the tiny boat survived the enormous wave'],
      ]]],
    },
  };
  const FRONTED_ORDER = ['time', 'frequency', 'place', 'manner', 'possibility'];
  const FRONTED_EXTRA = {
    rarely: 'Rarely do the wolves come this close to the village.',
    'never in my life': 'Never in my life have I seen such an enormous footprint!',
    'never before': 'Never before had the villagers seen a dragon so close.',
  };
  // the school's rule: no comma after ‘perhaps’ or ‘maybe’ at the start of a sentence
  const NO_COMMA = new Set(['perhaps', 'maybe']);
  // an example sentence for a word-mat entry
  function matExample(types, order, extra, word) {
    const w = word.toLowerCase();
    const all = new Set(order.flatMap((k) => types[k].words.map((x) => x.toLowerCase())));
    let longer = '';
    for (const k of order) {
      for (const [first, links] of types[k].scenes) {
        for (const [advs, second] of links) {
          for (const x of advs) {
            const lx = x.toLowerCase();
            const sent = `${first ? first + '. ' : ''}${x}${NO_COMMA.has(lx) ? '' : ','} ${second}.`;
            if (lx === w) return sent;
            if (!longer && lx.startsWith(w + ' ') && !all.has(lx)) longer = sent;
          }
        }
      }
    }
    return longer || extra[w] || '';
  }
  function frontedPattern(k) {
    const F = FRONTED[k];
    const lab = F.label.toLowerCase();
    const links = F.scenes[0][1].map(([advs, main]) => [advs.filter((a) => !NO_COMMA.has(a.toLowerCase())), main]);
    return {
      id: 'fa-' + k, name: `Fronted adverbial: ${F.label}`, blurb: `Open the story with a fronted adverbial that ${F.does}.`,
      slots: [
        { part: 'fronted', label: `${lab} adverbial`, opts: links.flatMap(([advs]) => advs.map((a) => o(a, { note: `‘${a}’ is a fronted adverbial of ${lab}: it ${F.does}.` }))) },
        { part: 'punct', label: 'comma', opts: [o(',', { note: 'Put a comma after a fronted adverbial.' }), o('.', bad('The adverbial isn’t a sentence on its own. Put a comma after it and carry on.'))] },
        { part: 'mainclause', opts: merge(links.map(([advs, main]) => o(main, { need: advs }))) },
        stop('A fronted adverbial makes a great story opener!'),
      ],
    };
  }

  const PERHAPS4 = {
    id: 'fa-perhaps', name: 'Perhaps and maybe: no comma', blurb: 'These two openers show that you aren’t sure. They don’t need a comma.',
    slots: [
      { part: 'fronted', label: 'opener', opts: [o('Perhaps', { note: '‘Perhaps’ shows that something is possible. No comma is needed.' }), o('Maybe', { note: '‘Maybe’ shows that something is possible. No comma is needed.' })] },
      { part: 'mainclause', opts: each(['the treasure is hidden somewhere on this island', 'the old map was a trick', 'someone had left the gate open']) },
      stop('Carry straight on after ‘perhaps’ or ‘maybe’, without a comma.'),
    ],
  };

  // ------------------------------------------------------------------ Year 4
  const VF_TIMES = [
    ['Yesterday afternoon', 'past', 'has already happened, so use a past form'],
    ['At this very moment', 'now', 'is happening now, so use the present progressive (am/is/are + -ing)'],
    ['Tomorrow morning', 'future', 'hasn’t happened yet, so use a future form (will… or going to…)'],
    ['Before the storm arrived', 'before', 'happened before another past event, so use the past perfect (had…)'],
  ];
  const VF_SCENES = [
    { subj: 'Sam', rest: 'the windows', forms: [['closed', ['past', 'before'], 'simple past'], ['was closing', ['past'], 'past progressive: it was going on for a while'], ['is closing', ['now'], 'present progressive: it is happening now'], ['will close', ['future'], 'future with ‘will’'], ['is going to close', ['future'], 'future with ‘going to’: it is planned'], ['had closed', ['before'], 'past perfect: it happened before something else']] },
    { subj: 'Grandma', rest: 'a chocolate cake', forms: [['baked', ['past', 'before'], 'simple past'], ['was baking', ['past'], 'past progressive: it was going on for a while'], ['is baking', ['now'], 'present progressive: it is happening now'], ['will bake', ['future'], 'future with ‘will’'], ['is going to bake', ['future'], 'future with ‘going to’: it is planned'], ['had baked', ['before'], 'past perfect: it happened before something else']] },
    { subj: 'my brothers', rest: 'a den in the garden', forms: [['built', ['past', 'before'], 'simple past'], ['were building', ['past'], 'past progressive: it was going on for a while'], ['are building', ['now'], 'present progressive: it is happening now'], ['will build', ['future'], 'future with ‘will’'], ['are going to build', ['future'], 'future with ‘going to’: it is planned'], ['had built', ['before'], 'past perfect: it happened before something else']] },
  ];
  function vfVerbs() {
    return merge(VF_SCENES.flatMap((sc) => sc.forms.map(([w, ok, name]) => o(w, {
      need: [sc.subj], note: `‘${w}’ is the ${name}.`,
      wrong: VF_TIMES.filter(([, k]) => !ok.includes(k)).map(([t, , why]) => wrongIf([t], `‘${t}’ ${why}.`)),
    }))));
  }
  const BE_SUBJ = [['I', 'I'], ['You', 'pl'], ['She', 'sg'], ['It', 'sg'], ['We', 'pl'], ['They', 'pl'], ['The dog', 'sg'], ['The children', 'pl']];
  const beRule = (form, ok) => o(form, { wrong: BE_SUBJ.filter(([, k]) => !ok.includes(k)).map(([w, k]) => wrongIf([w], k === 'I'
    ? `With ‘I’, use ${form === 'are' || form === 'is' ? '‘am’' : '‘was’'}.`
    : k === 'sg' ? `‘${w}’ is just one, so use ${['are', 'am'].includes(form) ? '‘is’' : '‘was’'}.`
      : `‘${w}’ ${w === 'You' ? 'always takes' : 'is more than one, so it takes'} ${['is', 'am'].includes(form) ? '‘are’' : '‘were’'}${form === 'was' && w !== 'You' ? ' (‘we was’ and ‘they was’ aren’t standard English)' : ''}.`)) });
  const PAIRS = [['Sam', 'Ali', 'in the school football team'], ['the cat', 'the dog', 'asleep by the fire'], ['my sister', 'my brother', 'good at chess']];
  const STORY_OPENERS = {
    setting: [['Deep in the forest', 'an old cottage', 'stood', 'beside a frozen lake'], ['High on a windswept cliff', 'a crumbling lighthouse', 'leaned', 'over the crashing waves'], ['At the bottom of the ocean', 'a forgotten shipwreck', 'lay', 'half-buried in the sand']],
    action: [['Zara', 'sprinted', 'across the slippery rooftops'], ['Kai', 'dived', 'into the icy river'], ['The fox', 'scrambled', 'under the farmyard fence']],
  };
  const OPINIONS = [
    ['Goldilocks', 'the cottage was cosy', 'it smelled of warm porridge'],
    ['The wolf', 'the three little pigs were foolish', 'they had built houses of straw and sticks'],
    ['Jack', 'the giant was terrifying', 'his footsteps shook the whole castle'],
    ['Cinderella', 'her stepsisters were cruel', 'they laughed at her ragged clothes'],
  ];
  const SCRIPT = {
    Jack: [['Where am I', '?'], ['I only wanted to see the castle', '.']],
    'The Giant': [['Who is hiding in my kitchen', '?'], ['I can smell a boy', '!']],
    Maya: [['Is anyone there', '?'], ['We need to find the key', '.']],
  };
  const DIRECTIONS = [['whispering', null], ['nervously', ['Jack', 'Maya']], ['stamping his feet', ['The Giant', 'Jack']], ['looking around the dark room', null]];
  const PROFILES = [
    ['Captain Sharp', 'a bushy grey beard and a patched eye', 'brave', 'he sailed through the fiercest storm in history'],
    ['Granny Flo', 'twinkling eyes and silver curls', 'kind', 'she always shares her biscuits with everyone'],
    ['The Snow Queen', 'skin as pale as frost and eyes like ice', 'cold-hearted', 'she froze the whole kingdom without a second thought'],
  ];

  const Y4 = [
    {
      id: 'verbforms', codes: '4Wg.06 · 4Wg.07', title: 'Varying verb forms', short: 'Verb forms', icon: '⏳', mats: ['tenses'],
      teach: [
        'Verbs change their <strong>form</strong> to show <strong>when</strong> something happens, and whether it was going on for a while.',
        '<strong>Past:</strong> closed · was closing · had closed. <strong>Present:</strong> closes · is closing · has closed. <strong>Future:</strong> will close · is going to close.',
        'Time words (<em>yesterday, right now, tomorrow</em>) help you choose the right verb form.',
        'Varying the verb forms makes writing more precise and interesting. In <strong>direct speech</strong>, characters often use the present or future, even when the story is in the past.',
      ],
      patterns: [
        {
          id: 'time', name: 'Match the time', blurb: 'The time words tell you which verb form you need.',
          slots: [
            { part: 'time', opts: VF_TIMES.map(([t]) => o(t)) },
            { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma follows the time words at the start.' })] },
            { part: 'subject', opts: VF_SCENES.map((sc) => o(sc.subj)) },
            { part: 'verb', label: 'verb form', opts: vfVerbs() },
            { part: 'object', opts: VF_SCENES.map((sc) => o(sc.rest, { need: [sc.subj] })) },
            stop('The time words and the verb form match.'),
          ],
        },
        {
          id: 'speech', name: 'Verb forms in speech', blurb: 'The story is in the past, but the character speaks in the present or future.',
          slots: [
            { part: 'mainclause', label: 'narration (past)', opts: [o('Sam stared at the dark clouds')] },
            { part: 'punct', opts: [o('.')] },
            { part: 'punct', label: 'open', opts: [o('“')] },
            { part: 'speech', opts: [
              o('A storm is coming', { note: '‘is coming’ is the present progressive. It is happening now.' }),
              o('I will close the windows', { note: '‘will close’ is the future. It hasn’t happened yet.' }),
              o('I have never seen clouds like these', { note: '‘have seen’ is the present perfect. It links the past to now.' }),
            ] },
            { part: 'punct', label: 'end of speech', opts: [o(','), o('.', bad('The sentence carries on after the speech, so use a comma inside the inverted commas.'))] },
            { part: 'punct', label: 'close', opts: [o('”')] },
            { part: 'reporting', opts: each(['said Sam', 'Sam muttered']) },
            stop('The narration is in the past, but the speech uses a different verb form.'),
          ],
        },
      ],
      changes: [
        change('Tomorrow morning, Grandma baked a chocolate cake.', 'Correct the verb form to match the time words.', [
          ['time', 'Tomorrow morning'], ['punct', ','], ['subject', 'Grandma'],
          ['verb', 'will bake', [['baked', '‘Tomorrow’ hasn’t happened yet: use a future form.'], ['is baking', 'That means it is happening right now. ‘Tomorrow’ needs a future form.']]],
          ['object', 'a chocolate cake'], ['punct', '.'],
        ]),
        change('Before the storm arrived, Sam closes the windows.', 'Use the past perfect to show he did it first.', [
          ['time', 'Before the storm arrived'], ['punct', ','], ['subject', 'Sam'],
          ['verb', 'had closed', [['closes', 'That is the present tense. The story is in the past. Use ‘had closed’.'], ['will close', 'That is the future. Use ‘had closed’ for something that happened before another past event.']]],
          ['object', 'the windows'], ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'tobe', codes: '4Wg.08', title: 'The verb ‘to be’ and agreement', short: 'The verb ‘to be’', icon: '🧩',
      teach: [
        'The verb <strong>to be</strong> changes to agree with its subject.',
        '<strong>Present:</strong> I <em>am</em> · he / she / it <em>is</em> · you / we / they <em>are</em>.',
        '<strong>Past:</strong> I / he / she / it <em>was</em> · you / we / they <em>were</em>.',
        '‘We was’ and ‘they was’ are not standard English. Write ‘we were’ and ‘they were’.',
        'With ‘there’, look at what comes next: <em>there is a spider</em> but <em>there are three spiders</em>.',
      ],
      patterns: [
        {
          id: 'present', name: 'Present: am, is, are', blurb: 'Make the verb agree with the subject.',
          slots: [
            { part: 'subject', opts: BE_SUBJ.map(([w]) => o(w)) },
            { part: 'verb', opts: [beRule('am', ['I']), beRule('is', ['sg']), beRule('are', ['pl'])] },
            { part: 'adjective', label: 'rest of the sentence', opts: [o('ready for the trip', { part: 'mainclause' }), o('very excited', { part: 'mainclause' }), o('in the playground', { part: 'prepphrase' })] },
            stop('The subject and verb agree.'),
          ],
        },
        {
          id: 'past', name: 'Past: was, were', blurb: 'Was or were?',
          slots: [
            { part: 'subject', opts: BE_SUBJ.map(([w]) => o(w)) },
            { part: 'verb', opts: [beRule('was', ['I', 'sg']), beRule('were', ['pl'])] },
            { part: 'mainclause', label: 'rest of the sentence', opts: each(['late for school', 'tired after the long walk', 'amazed by the fireworks']) },
            stop('The subject and verb agree.'),
          ],
        },
        {
          id: 'there', name: 'There is / there are', blurb: 'Look at what comes next: one thing or more than one?',
          slots: [
            { part: 'pronoun', opts: [o('There')] },
            { part: 'verb', opts: each(['is', 'are', 'was', 'were']) },
            { part: 'nounphrase', opts: [
              o('a spider', { wrong: [wrongIf(['are', 'were'], '‘a spider’ is just one, so use ‘is’ or ‘was’.')] }),
              o('three spiders', { wrong: [wrongIf(['is', 'was'], '‘three spiders’ is more than one, so use ‘are’ or ‘were’.')] }),
              o('some milk', { note: '‘milk’ can’t be counted, so it takes ‘is’ or ‘was’.', wrong: [wrongIf(['are', 'were'], 'You can’t count milk, so use ‘is’ or ‘was’.')] }),
              o('lots of people', { wrong: [wrongIf(['is', 'was'], '‘lots of people’ is more than one, so use ‘are’ or ‘were’.')] })] },
            { part: 'prepphrase', opts: [o('in the bath', { need: ['a spider', 'three spiders'] }), o('in the fridge', { need: ['some milk'] }), o('at the beach', { need: ['lots of people'] })] },
            stop('The verb agrees with what comes after it.'),
          ],
        },
      ],
      changes: [
        change('We was late for school.', 'Correct it into standard English.', [
          ['subject', 'We'], ['verb', 'were', [['was', '‘we was’ isn’t standard English. We → were.'], ['is', '‘is’ is the present tense, and doesn’t agree with ‘we’.']]],
          ['mainclause', 'late for school'], ['punct', '.'],
        ]),
        change('There is three spiders in the bath.', 'Make the verb agree.', [
          ['pronoun', 'There'], ['verb', 'are', [['is', '‘three spiders’ is more than one, so use ‘are’.']]],
          ['nounphrase', 'three spiders'], ['prepphrase', 'in the bath'], ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'quantifiers', codes: '4Wg.09', title: 'Quantifiers: both, either, neither', short: 'Quantifiers', icon: '⚖️', mats: ['quantifiers'],
      teach: [
        '<strong>both … and</strong> (the two of them): <em>Both Sam and Ali are in the team.</em> (Use a plural verb.)',
        '<strong>either … or</strong> (one or the other): <em>Either Mia or Leo is reading the poem.</em>',
        '<strong>neither … nor</strong> (not one and not the other): <em>Neither the cat nor the dog was hungry.</em>',
        'With either/or and neither/nor, the verb agrees with the noun closest to it: one person or thing takes <em>is / was</em>.',
        '<strong>each</strong> and <strong>every</strong> go with a singular noun (<em>each child has</em>); <strong>all</strong> goes with a plural (<em>all the children have</em>).',
        'Quantifiers come at the start of a noun phrase and tell us <strong>how much</strong> or <strong>how many</strong>. Some go with <strong>countable</strong> nouns (<em>many cars</em>), some with <strong>uncountable</strong> nouns (<em>much work</em>), and some with both (<em>lots of</em>).',
      ],
      patterns: [
        {
          id: 'pairs', name: 'Both, either, neither', blurb: 'Each quantifier has its own partner word.',
          slots: [
            { part: 'determiner', label: 'quantifier', opts: [o('Both', { note: 'Both … and: the two of them together.' }), o('Either', { note: 'Either … or: one or the other.' }), o('Neither', { note: 'Neither … nor: not one and not the other.' })] },
            { part: 'nounphrase', opts: PAIRS.map(([a]) => o(a)) },
            { part: 'conjc', label: 'partner word', opts: [
              o('and', { wrong: [wrongIf(['Either'], '‘Either’ goes with ‘or’.'), wrongIf(['Neither'], '‘Neither’ goes with ‘nor’.')] }),
              o('or', { wrong: [wrongIf(['Both'], '‘Both’ goes with ‘and’.'), wrongIf(['Neither'], '‘Neither’ goes with ‘nor’.')] }),
              o('nor', { wrong: [wrongIf(['Both'], '‘Both’ goes with ‘and’.'), wrongIf(['Either'], '‘Either’ goes with ‘or’.')] }),
            ] },
            { part: 'nounphrase', opts: PAIRS.map(([a, b]) => o(b, { need: [a] })) },
            { part: 'verb', opts: [
              o('are', { wrong: [wrongIf(['Either', 'Neither'], 'With either/or and neither/nor, the verb agrees with the nearest noun: one person or thing, so use ‘is’.')] }),
              o('is', { wrong: [wrongIf(['Both'], '‘Both’ means two, so use ‘are’.')] }),
            ] },
            { part: 'mainclause', label: 'rest of the sentence', opts: PAIRS.map(([a, , r]) => o(r, { need: [a] })) },
            stop('The quantifier, its partner word and the verb all agree.'),
          ],
        },
        {
          id: 'each', name: 'Each, every, all', blurb: 'Singular or plural?',
          slots: [
            { part: 'determiner', label: 'quantifier', opts: each(['Each', 'Every', 'All the']) },
            { part: 'noun', opts: [
              o('child', { wrong: [wrongIf(['All the'], '‘All’ goes with a plural: all the children.')] }),
              o('children', { wrong: [wrongIf(['Each', 'Every'], '‘Each’ and ‘every’ go with a singular noun: each child.')] }),
            ] },
            { part: 'verb', opts: [o('has', { wrong: [wrongIf(['children'], '‘children’ is plural, so use ‘have’.')] }), o('have', { wrong: [wrongIf(['child'], '‘child’ is just one, so use ‘has’.')] })] },
            { part: 'nounphrase', opts: each(['a reading book', 'a part in the play', 'a turn on the computer']) },
            stop('The quantifier, noun and verb all agree.'),
          ],
        },
        QUANT_PATTERN,
      ],
      changes: [
        change('Both Sam and Ali is in the team.', 'Make the verb agree.', [
          ['determiner', 'Both'], ['nounphrase', 'Sam'], ['conjc', 'and'], ['nounphrase', 'Ali'],
          ['verb', 'are', [['is', '‘Both’ means two people, so use ‘are’.']]],
          ['mainclause', 'in the team'], ['punct', '.'],
        ]),
        change('Neither the cat or the dog was hungry.', 'Correct the partner word.', [
          ['determiner', 'Neither'], ['nounphrase', 'the cat'],
          ['conjc', 'nor', [['or', '‘Neither’ goes with ‘nor’. ‘Either’ goes with ‘or’.']]],
          ['nounphrase', 'the dog'], ['verb', 'was'], ['adjective', 'hungry'], ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'lists4', codes: '4Ws.04', title: 'Bulleted and numbered lists', short: 'Lists', icon: '🔢',
      teach: [
        'Use a <strong>numbered list</strong> when the order matters, e.g. instructions. Each step starts with a <strong>command verb</strong>.',
        'Use a <strong>bulleted list</strong> when the order doesn’t matter, e.g. things to pack. Introduce it with a colon.',
        'Keep bullet points consistent: all in lower case with no full stops, or all as full sentences.',
      ],
      patterns: Y5.find((u) => u.id === 'lists5').patterns,
      changes: Y5.find((u) => u.id === 'lists5').changes,
    },
    {
      id: 'openings', codes: '4Wc.05 · 4Wg.10', title: 'Story beginnings and endings', short: 'Beginnings and endings', icon: '📖', mat: 'fronted',
      teach: [
        'There are lots of ways to <strong>begin</strong> a story: describe the <strong>setting</strong>, jump straight into <strong>action</strong>, start with <strong>dialogue</strong>, or ask the reader a <strong>question</strong>.',
        'Try writing <strong>alternative beginnings</strong> for the same story, then choose the one that hooks the reader best.',
        'Endings can be <strong>happy</strong> (the problem is solved), a <strong>cliffhanger</strong> (the reader wants to know more…) or a <strong>twist</strong> (a surprise!).',
        'A <strong>fronted adverbial</strong> is a word, phrase or clause at the start of a sentence that tells us more about the action: <strong>when</strong> (time), <strong>how often</strong> (frequency), <strong>where</strong> (place), <strong>how</strong> (manner) or <strong>how likely</strong> (possibility). Put a <strong>comma</strong> after it. <strong>Perhaps</strong> and <strong>maybe</strong> are different: they don’t need a comma.',
      ],
      patterns: [
        {
          id: 'setting', name: 'Setting opener', blurb: 'Paint a picture of where the story happens.',
          slots: [
            { part: 'time', label: 'where', opts: STORY_OPENERS.setting.map(([p]) => o(p, { part: 'prepphrase' })) },
            { part: 'punct', label: 'comma', opts: [o(',')] },
            { part: 'nounphrase', opts: STORY_OPENERS.setting.map(([p, n]) => o(n, { need: [p] })) },
            { part: 'verb', opts: STORY_OPENERS.setting.map(([p, , v]) => o(v, { need: [p] })) },
            { part: 'prepphrase', opts: STORY_OPENERS.setting.map(([p, , , r]) => o(r, { need: [p] })) },
            stop('The reader can picture the setting straight away.'),
          ],
        },
        {
          id: 'action', name: 'Action opener', blurb: 'Jump straight into the action.',
          slots: [
            { part: 'subject', opts: STORY_OPENERS.action.map(([s]) => o(s)) },
            { part: 'verb', opts: STORY_OPENERS.action.map(([s, v]) => o(v, { need: [s], note: `‘${v}’ is a powerful action verb.` })) },
            { part: 'prepphrase', opts: STORY_OPENERS.action.map(([s, , r]) => o(r, { need: [s] })) },
            { part: 'punct', opts: [o('.'), o('!', { note: 'An exclamation mark adds drama.' })] },
          ],
        },
        {
          id: 'dialogue', name: 'Dialogue opener', blurb: 'Start with a character speaking.',
          slots: [
            { part: 'punct', label: 'open', opts: [o('“')] },
            { part: 'speech', opts: [o('Run'), o('Where is everybody'), o('Don’t open that door')] },
            { part: 'punct', label: 'end of speech', opts: [
              o('!', { wrong: [wrongIf(['Where is everybody'], 'That’s a question: it needs a question mark.')] }),
              o('?', { wrong: [wrongIf(['Run', 'Don’t open that door'], 'That isn’t a question: try an exclamation mark.')] }),
            ] },
            { part: 'punct', label: 'close', opts: [o('”')] },
            { part: 'reporting', opts: [o('shouted Kai', { need: ['Run', 'Don’t open that door'] }), o('whispered Ella', { need: ['Where is everybody', 'Don’t open that door'] })] },
            stop('The reader is dropped straight into the story.'),
          ],
        },
        {
          id: 'question', name: 'Question opener', blurb: 'Ask the reader a question to make them curious.',
          slots: [
            { part: 'mainclause', label: 'question to the reader', opts: each(['Have you ever heard a whisper in an empty room', 'Have you ever found a door that wasn’t there yesterday', 'What would you do if you met a real dragon']) },
            { part: 'punct', opts: [o('?'), o('.', bad('You are asking the reader a question, so use a question mark.'))] },
          ],
        },
        {
          id: 'cliffhanger', name: 'Cliffhanger ending', blurb: 'Leave the reader desperate to know what happens next…',
          slots: [
            { part: 'mainclause', opts: each(['Slowly, the door began to open', 'Something cold touched Ella’s hand', 'The footsteps stopped right outside the tent']) },
            { part: 'punct', opts: [o('…', { note: 'The ellipsis leaves the reader hanging.' }), o('.', { note: 'A full stop works too, but an ellipsis builds even more suspense.' })] },
          ],
        },
        {
          id: 'happy', name: 'Happy ending', blurb: 'Solve the problem and tie up the story.',
          slots: [
            { part: 'linker', opts: each(['At last', 'In the end', 'Finally']) },
            { part: 'punct', label: 'comma', opts: [o(',')] },
            { part: 'mainclause', opts: each(['Ella was safe at home with her family', 'the dragon and the villagers became friends', 'Kai found the treasure buried under the old oak tree']) },
            stop('The problem is solved: a satisfying ending.'),
          ],
        },
      ].concat(FRONTED_ORDER.map(frontedPattern), PERHAPS4),
      changes: [
        change('A lonely wolf howled in the distance.', 'Move the adverbial to the front of the sentence.', [
          ['fronted', 'In the distance', [['A lonely wolf', 'Which words tell us where? Move those to the front.', 'nounphrase']]],
          ['punct', ',', [['.', 'Put a comma after a fronted adverbial, then carry on.']]],
          ['mainclause', 'a lonely wolf howled', [['A lonely wolf howled', 'The sentence carries on after the comma, so ‘a’ doesn’t need a capital letter.']]],
          ['punct', '.'],
        ]),
        change('Tom pushed open the creaky cellar door nervously.', 'Move the adverbial of manner to the front.', [
          ['fronted', 'Nervously', [['Creaky', '‘creaky’ describes the door. It’s an adjective. Which word tells us how Tom did it?', 'adjective']]],
          ['punct', ','],
          ['mainclause', 'Tom pushed open the creaky cellar door'],
          ['punct', '.'],
        ]),
        change('The children raced outside when the rain had stopped.', 'Start the sentence with the time adverbial.', [
          ['fronted', 'When the rain had stopped'],
          ['punct', ',', [['.', 'A fronted adverbial needs a comma after it. It can’t stand on its own.']]],
          ['mainclause', 'the children raced outside', [['The children raced outside', 'It’s the middle of the sentence now, so ‘the’ doesn’t need a capital letter.']]],
          ['punct', '.'],
        ]),
        change('Once upon a time, there was a girl called Zara.', 'Rewrite the beginning as an action opener.', [
          ['subject', 'Zara'],
          ['verb', 'sprinted', [['was', '‘was’ describes. It isn’t an action. Use a powerful action verb.'], ['lived', '‘lived’ is calm. An action opener needs a dramatic verb.']]],
          ['prepphrase', 'across the slippery rooftops'],
          ['punct', '!'],
        ]),
      ],
    },
    {
      id: 'opinions', codes: '4Wc.06', title: 'Viewpoint: characters’ opinions', short: 'Characters’ opinions', icon: '💭', mats: ['opinions'],
      teach: [
        'A character’s <strong>opinion</strong> shows their <strong>viewpoint</strong>: how they see a setting or another character.',
        'Use opinion verbs: <strong>thought, believed, felt, decided</strong>, often followed by <strong>that</strong>.',
        'Give a <strong>reason</strong> with <strong>because</strong>, so the reader understands why they feel that way.',
        'Stories are usually told in the <strong>past tense</strong>, so change opinion phrases to match: <em>I think that</em> → <em>thought that</em>, <em>I doubt that</em> → <em>doubted that</em>, <em>I’m not sure if</em> → <em>was not sure if</em>.',
        'Different characters can have very different opinions about the same thing!',
      ],
      patterns: [
        {
          id: 'opinion', name: 'Opinion + reason', blurb: 'What does the character think, and why?',
          slots: [
            { part: 'propernoun', label: 'character', opts: OPINIONS.map(([c]) => o(c, c.startsWith('The') ? { part: 'nounphrase' } : {})) },
            { part: 'verb', label: 'opinion verb', opts: each(['thought', 'believed', 'felt', 'was of the opinion']).concat([
              o('thinks', bad('The story is told in the past tense, so use ‘thought’, not ‘thinks’.')),
              o('feels', bad('The story is told in the past tense, so use ‘felt’, not ‘feels’.')),
            ]) },
            { part: 'conjs', opts: [o('that')] },
            { part: 'subclause', label: 'opinion', opts: OPINIONS.map(([c, op]) => o(op, { need: [c] })) },
            { part: 'conjs', opts: [o('because', { note: '‘because’ introduces the reason for the opinion.' }), o('but', { part: 'conjc', ...bad('‘but’ shows a contrast. To explain why they think this, use ‘because’.') })] },
            { part: 'subclause', label: 'reason', opts: OPINIONS.map(([c, , r]) => o(r, { need: [c] })) },
            stop('The reader knows what the character thinks, and why.'),
          ],
        },
        {
          id: 'two', name: 'Two viewpoints', blurb: 'Two characters, two very different opinions.',
          slots: [
            { part: 'nounphrase', opts: [o('The first little pig')] },
            { part: 'verb', opts: [o('thought')] },
            { part: 'conjs', opts: [o('that')] },
            { part: 'subclause', opts: [o('the straw house was perfect')] },
            { part: 'punct', label: 'comma', opts: [o(',')] },
            { part: 'conjc', opts: [o('but', { note: '‘but’ shows that the next opinion is different.' }), o('so', bad('‘so’ shows a result. The second pig disagrees: use ‘but’.'))] },
            { part: 'nounphrase', opts: [o('the third little pig')] },
            { part: 'verb', opts: each(['believed', 'thought']) },
            { part: 'conjs', opts: [o('that')] },
            { part: 'subclause', opts: each(['it was far too flimsy', 'only bricks would keep the wolf out']) },
            stop('Two characters see the same thing in different ways.'),
          ],
        },
        DOUBT_PATTERN,
      ],
      changes: [
        change('The cottage was cosy.', 'Rewrite it as Goldilocks’s opinion, with a reason.', [
          ['propernoun', 'Goldilocks'], ['verb', 'thought'], ['conjs', 'that'],
          ['subclause', 'the cottage was cosy'],
          ['conjs', 'because', [['but', '‘but’ shows a contrast. Give a reason with ‘because’.', 'conjc']]],
          ['subclause', 'it smelled of warm porridge'], ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'playscript', codes: '4Wc.07', title: 'Writing a playscript', short: 'Playscripts', icon: '🎭',
      teach: [
        'In a playscript, the <strong>character’s name</strong> comes first, followed by a <strong>colon</strong>.',
        'There are <strong>no inverted commas</strong>: just the words the character says.',
        '<strong>Stage directions</strong> tell the actor how to say or do something. They go in <strong>brackets</strong> and are written in the <strong>present tense</strong>: (whispering), (stamps his feet).',
        'Start a new line each time a different character speaks.',
      ],
      patterns: [
        {
          id: 'line', name: 'A line of the script', blurb: 'Name, colon, stage direction, spoken words.',
          slots: [
            { part: 'propernoun', label: 'character', opts: Object.keys(SCRIPT).map((c) => o(c)) },
            { part: 'punct', opts: [o(':', { note: 'A colon follows the character’s name.' })] },
            { part: 'punct', label: 'open', opts: [o('(')] },
            { part: 'stagedir', opts: DIRECTIONS.map(([d, need]) => o(d, need ? { need } : {})).concat([
              o('stamped his feet', { need: ['The Giant', 'Jack'], ...bad('Stage directions are written in the present tense: stamping his feet, or stamps his feet.') })]) },
            { part: 'punct', label: 'close', opts: [o(')')] },
            { part: 'speech', opts: merge(Object.entries(SCRIPT).flatMap(([c, lines]) => lines.flatMap(([l]) => [o(l, { need: [c] }), o(`“${l}`, { need: [c], ...bad('In a playscript, there are no inverted commas. Just write the words.') })]))) },
            { part: 'punct', opts: [
              o('?', { wrong: [wrongIf(Object.values(SCRIPT).flat().filter(([, p]) => p !== '?').map(([l]) => l), 'That isn’t a question.')] }),
              o('.', { wrong: [wrongIf(Object.values(SCRIPT).flat().filter(([, p]) => p === '?').map(([l]) => l), 'That’s a question: it needs a question mark.')] }),
              o('!', { wrong: [wrongIf(Object.values(SCRIPT).flat().filter(([, p]) => p === '?').map(([l]) => l), 'That’s a question: it needs a question mark.')] }),
            ] },
          ],
        },
        {
          id: 'direction', name: 'A stage direction line', blurb: 'Tell the actors what happens: in brackets and the present tense.',
          slots: [
            { part: 'punct', label: 'open', opts: [o('(')] },
            { part: 'propernoun', opts: [o('Jack'), o('The Giant', { part: 'nounphrase' })] },
            { part: 'verb', opts: [
              o('creeps', { need: ['Jack'] }), o('crept', { need: ['Jack'], ...bad('Stage directions are in the present tense: creeps.') }),
              o('stomps', { need: ['The Giant'] }), o('stomped', { need: ['The Giant'], ...bad('Stage directions are in the present tense: stomps.') }),
            ] },
            { part: 'prepphrase', opts: [o('into the giant’s kitchen', { need: ['Jack'] }), o('across the room, sniffing the air', { need: ['The Giant'] })] },
            { part: 'punct', opts: [o('.')] },
            { part: 'punct', label: 'close', opts: [o(')')] },
          ],
        },
      ],
      changes: [
        change('“Where am I?” whispered Jack.', 'Turn it into a line of a playscript.', [
          ['propernoun', 'Jack'], ['punct', ':'], ['punct', '('],
          ['stagedir', 'whispering', [['whispered', 'Stage directions are in the present tense: whispering.']]],
          ['punct', ')'],
          ['speech', 'Where am I', [['“Where am I', 'A playscript has no inverted commas.']]],
          ['punct', '?'],
        ]),
      ],
    },
    {
      id: 'profiles', codes: '4Wc.03', title: 'Character profiles', short: 'Character profiles', icon: '🧙',
      teach: [
        'A <strong>character profile</strong> helps you plan a character before you write the story.',
        'Describe their <strong>appearance</strong> with expanded noun phrases: <em>a bushy grey beard and a patched eye</em>.',
        'Describe their <strong>personality</strong> with adjectives, and give <strong>evidence</strong> with <em>because</em>: <em>Granny Flo is kind because she always shares her biscuits.</em>',
      ],
      patterns: [
        {
          id: 'looks', name: 'Appearance', blurb: 'What does the character look like?',
          slots: [
            { part: 'propernoun', label: 'character', opts: PROFILES.map(([c]) => o(c)) },
            { part: 'verb', opts: [o('has')] },
            { part: 'nounphrase', label: 'appearance', opts: PROFILES.map(([c, a]) => o(a, { need: [c] })) },
            stop('The reader can picture the character.'),
          ],
        },
        {
          id: 'personality', name: 'Personality + evidence', blurb: 'What are they like, and how do we know?',
          slots: [
            { part: 'propernoun', label: 'character', opts: PROFILES.map(([c]) => o(c)) },
            { part: 'verb', opts: [o('is')] },
            { part: 'adjective', label: 'personality', opts: PROFILES.map(([c, , p]) => o(p, { need: [c] })) },
            { part: 'conjs', opts: [o('because', { note: '‘because’ gives the evidence.' })] },
            { part: 'subclause', label: 'evidence', opts: PROFILES.map(([c, , , e]) => o(e, { need: [c] })) },
            stop('A personality trait with evidence: a great character profile.'),
          ],
        },
      ],
      changes: [
        change('Granny Flo is kind.', 'Add evidence using ‘because’.', [
          ['propernoun', 'Granny Flo'], ['verb', 'is'], ['adjective', 'kind'],
          ['conjs', 'because', [['but', '‘but’ shows a contrast. You need a reason. Use ‘because’.', 'conjc']]],
          ['subclause', 'she always shares her biscuits with everyone'], ['punct', '.'],
        ]),
      ],
    },
  ];

  // the word mats shown at the top of some units
  const FANBOYS_SENT = Object.fromEntries(Object.keys(FANBOYS_DOES).map((w) => [w, fanboysSentence(FANBOYS_EX.find((e) => e[1] === w))]));
  const AWHITEBUS_SENT = Object.fromEntries(AWHITEBUS_EX.map((e) => [e[0], awhitebusSentence(e)]));
  // the relative pronouns poster: [word, what it refers to, example, the relative clause to highlight, Build it pattern]
  const RELPRON_CARDS = [
    ['who', 'refers to a person', 'My grandad, who was born in Jamaica, tells amazing stories.', 'who was born in Jamaica', 'embedded', ['#C92A2A', '#FFF5F5']],
    ['whose', 'is the possessive form of ‘who’. It shows belonging', 'That is the girl whose cat went missing.', 'whose cat went missing', 'end', ['#E8590C', '#FFF4E6']],
    ['whom', 'refers to a person when a verb is acting upon them', 'The author, whom we met at the book festival, signed every copy.', 'whom we met at the book festival', 'embedded', ['#2B8A3E', '#EBFBEE']],
    ['that', 'refers to a person or a thing', 'I found the key that opens the shed.', 'that opens the shed', 'end', ['#862E9C', '#F8F0FC']],
    ['which', 'refers to a thing (or an animal)', 'The castle, which was built over 900 years ago, stands on a steep hill.', 'which was built over 900 years ago', 'embedded', ['#1864AB', '#E7F5FF']],
    ['when', 'refers to a time or time period', 'I remember the day when we moved house.', 'when we moved house', 'end', ['#5C7C0E', '#F4FCE3']],
    ['where', 'refers to a place', 'This is the park where we learnt to ride our bikes.', 'where we learnt to ride our bikes', 'end', ['#C2255C', '#FFF0F6']],
  ];
  const MATS = {
    compoundadj: {
      title: '🔍 Compound adjectives', intro: 'Words joined with hyphens to make one powerful adjective. Tap one to see it in an expanded noun phrase.',
      types: Object.fromEntries(COMPOUND_ORDER.map((k) => [k, Object.assign({}, COMPOUND_ADJ[k], { words: Object.keys(COMPOUND_ADJ[k].words) })])),
      order: COMPOUND_ORDER, example: (w) => (COMPOUND_ALL[w] || [])[0] || '', highlight: (w) => (COMPOUND_ALL[w] || [])[1] || w,
      patternId: () => 'compound', what: () => 'a compound adjective', buildWith: () => 'a compound adjective',
    },
    prepscene: {
      title: '🐈 Where is the cat?', intro: 'Tap a preposition and watch the cat move.', scene: true, build: 'prep',
      // pos: [left %, bottom %, scale, layer]  layer 1 = behind the furniture, 2 = inside the basket, 3 = normal, 4 = in front of everything, 5 = among the cushions
      places: {
        start: [24, 8, 1, 3],
        on: [38, 40, 1, 3], under: [46.5, 8.6, 0.8, 3], below: [45, 62, 1, 3], behind: [44, 48, 1, 1], 'in front of': [45, 2, 1.25, 4],
        beside: [24, 8, 1, 3], 'next to': [89, 8, 1, 3], between: [69.5, 8, 1, 3], above: [45, 75.5, 1, 3], among: [55, 40, 0.9, 5], in: [8, 10, 1, 2],
        over: [69.5, 8, 1, 3], through: [11.3, 43, 0.55, 1], around: [70, 8, 1, 3], across: [87, 1, 1.15, 4], into: [8, 10, 1, 2], off: [69.5, 8, 1, 3], towards: [69, 8, 1, 3],
      },
      groups: [
        ['Where is the cat?', [
          ['on', 'The cat is sleeping on the sofa.'], ['under', 'The cat ran under the sofa.'], ['below', 'The cat is sitting below the shelf.'], ['behind', 'The cat is hiding behind the sofa.'],
          ['in front of', 'The cat is sitting in front of the sofa.'], ['beside', 'The cat is sitting beside the sofa.'], ['next to', 'The cat is sitting next to the plant.'],
          ['between', 'The cat is between the sofa and the plant.'], ['above', 'The cat is on the shelf above the sofa.'], ['among', 'The cat is hiding among the cushions.'], ['in', 'The cat is curled up in the basket.'],
        ]],
        ['Where is the cat going?', [
          ['over', 'The cat jumped over the sofa.'], ['through', 'The cat jumped through the window.'], ['around', 'The cat ran around the plant.'], ['across', 'The cat ran across the room.'],
          ['into', 'The cat jumped into the basket.'], ['off', 'The cat jumped off the sofa.'], ['towards', 'The cat walked towards the plant.'],
        ]],
      ],
      // how the cat gets there: 'from' = go here first, 'arc' = highest point of the jump, 'run' = run along the floor, 'path' = a route of stops (each with its own layer)
      moves: {
        across: { from: [0, 1, 1.15, 4], run: true }, over: { from: [24, 8, 1, 3], arc: 63 }, into: { arc: 38 }, off: { from: [38, 40, 1, 3], arc: 52 },
        under: { from: [24, 8, 1, 3], run: true }, towards: { from: [24, 8, 1, 3], run: true }, above: { arc: 92 }, on: { arc: 56 }, below: { arc: 74 }, among: { arc: 58 },
        through: { from: [24, 8, 1, 3], arc: 62 },
        around: { from: [69.5, 8, 1, 3], path: [[83, 12, 0.85, 1], [89.5, 7, 1, 3], [83, 1, 1.15, 4], [70, 8, 1, 3]] },
      },
    },
    sentencetypes3: {
      title: '❓ The four sentence types', intro: 'Choose a sentence type to find out what it does and how it ends.', noun: 'sentence', tapText: 'Tap a word above to see it in a sentence.',
      tabs: [
        { key: 'statement', name: 'Statement', title: 'Statement', colour: '#862E9C', soft: '#F8F0FC', build: 'statement', buildLabel: 'a statement',
          rule: 'A statement is a sentence that gives a simple piece of information.',
          examples: [['Michelle’s stepdad works at the local butcher’s shop.'], ['I have read 100 books so far this year**!**']],
          note: 'Statements almost always end with a full stop. Sometimes a writer ends a statement with an exclamation mark for effect, but that doesn’t make it an exclamation sentence.',
          words: {} },
        { key: 'question', name: 'Question', title: 'Question', colour: '#B3470B', soft: '#FFF4E6', build: 'question', buildLabel: 'a question', wordKind: 'a question word',
          rule: 'A question is used to find out more information from the person or people answering.',
          examples: [['**What** is the name of a baby goat?'], ['Put that down, **will you?**'], ['He **was** the winner.', '**Was** he the winner?']],
          note: 'Questions often begin with a question word and always end with a question mark. You can also swap the pronoun and verb (He was → Was he…?) or add a question tag at the end (…, will you?).',
          words: { What: 'What is the name of a baby goat?', Where: 'Where is my reading book?', When: 'When does the film start?', Who: 'Who left the gate open?', Why: 'Why is the sky blue?', How: 'How do bees make honey?' } },
        { key: 'command', name: 'Command', title: 'Command', colour: '#1864AB', soft: '#E7F5FF', build: 'command', buildLabel: 'a command', wordKind: 'an imperative verb',
          rule: 'A command is a sentence containing a direct instruction telling someone to do something.',
          examples: [['**Mix** the eggs together with the flour and sugar.'], ['Before you go upstairs, **put** the toys back in the cupboard.'], ['**Stop** right there!']],
          note: 'Commands almost always have an imperative verb at the start of the main clause. If there is a fronted adverbial, the imperative verb comes after the comma. Commands usually end with a full stop, but can end with an exclamation mark for effect.',
          words: { Mix: 'Mix the eggs together with the flour and sugar.', Put: 'Before you go upstairs, put the toys back in the cupboard.', Stop: 'Stop right there!', Wash: 'Wash your hands before lunch.', Turn: 'Turn left at the traffic lights.', Close: 'Close the door quietly.' } },
        { key: 'exclaim', name: 'Exclamation', title: 'Exclamation', colour: '#C92A2A', soft: '#FFF5F5', build: 'exclaim', buildLabel: 'an exclamation', wordKind: 'it begins an exclamation sentence',
          rule: 'An exclamation sentence is a sentence that expresses surprise or wonder.',
          examples: [['**What** a generous friend you **are**!'], ['**How** annoying this puzzle **is**!']],
          note: 'Exclamation sentences begin with ‘What’ or ‘How’, always contain a verb and end with an exclamation mark. Questions can begin with What or How too. Look at the end punctuation and think: does the sentence need an answer?',
          words: { What: 'What a generous friend you are!', How: 'How annoying this puzzle is!' } },
      ],
    },
    sentencetypes2: {
      title: '❓ The four sentence types', intro: 'Choose a sentence type to find out what it does and how it ends.', noun: 'sentence', tapText: 'Tap a word above to see it in a sentence.',
      tabs: [
        { key: 'statement', name: 'Statement', title: 'Statement', colour: '#862E9C', soft: '#F8F0FC', build: 'statement', buildLabel: 'a statement',
          rule: 'A statement is a sentence that tells you something.',
          examples: [['The dog is asleep in its basket.'], ['We went to the park after school.']],
          note: 'A statement starts with a capital letter and ends with a full stop.',
          words: {} },
        { key: 'question', name: 'Question', title: 'Question', colour: '#B3470B', soft: '#FFF4E6', build: 'question', buildLabel: 'a question', wordKind: 'a question word',
          rule: 'A question asks something. It needs an answer.',
          examples: [['**Where** is my reading book?'], ['**Can** we play outside?'], ['It **is** raining.', '**Is** it raining?']],
          note: 'Questions often start with a question word (what, where, when, who, why or how) or an auxiliary verb (is, can, do). They always end with a question mark.',
          words: { What: 'What is your name?', Where: 'Where is my reading book?', When: 'When is lunch?', Who: 'Who took my pencil?', Why: 'Why is the sky blue?', How: 'How do you spell your name?' } },
        { key: 'command', name: 'Command', title: 'Command', colour: '#1864AB', soft: '#E7F5FF', build: 'command', buildLabel: 'a command', wordKind: 'an imperative verb',
          rule: 'A command tells someone to do something.',
          examples: [['**Wash** your hands before lunch.'], ['**Put** your coat on the peg.'], ['**Stop** right there!']],
          note: 'A command starts with an imperative verb. It usually ends with a full stop, or an exclamation mark if it is urgent.',
          words: { Wash: 'Wash your hands before lunch.', Put: 'Put your coat on the peg.', Sit: 'Sit on the carpet, please.', Line: 'Line up at the door.', Stop: 'Stop right there!' } },
        { key: 'exclaim', name: 'Exclamation', title: 'Exclamation', colour: '#C92A2A', soft: '#FFF5F5', build: 'exclamation', buildLabel: 'an exclamation', wordKind: 'it begins an exclamation sentence',
          rule: 'An exclamation shows surprise or strong feeling.',
          examples: [['**What** a big cake that **is**!'], ['**How** fast you **run**!']],
          note: 'In Year 2, an exclamation starts with ‘What’ or ‘How’, has a verb, and ends with an exclamation mark. Questions can start with What or How too, so look at the end: does it need an answer?',
          words: { What: 'What a big cake that is!', How: 'How fast you run!' } },
      ],
    },
    joining3: {
      title: '🔗 Connectives for joining clauses', intro: 'Tap a connective to see it join two clauses.',
      types: JOIN3, order: JOIN3_ORDER, example: JOIN3_EXAMPLE,
      patternId: (k) => 'cj-' + k, what: (l) => `a ${l} connective`,
    },
    irregular3: {
      title: '🔀 Irregular past tense', intro: 'These verbs don’t just add -ed. Tap a card to see it in a sentence.',
      types: Object.fromEntries(IRREG3.map(([, base, past, wrongP]) => [past, { label: past, does: `the past tense of ‘${base}’: not ‘${wrongP}’!`, colour: '#6741D9', soft: '#F3F0FF', words: [past] }])),
      order: IRREG3.map(([, , past]) => past), cards: true, cardCols: 5,
      example: (w) => { const r = IRREG3.find((x) => x[2] === w); return r ? `${r[0]} ${w} ${r[4]}.` : ''; },
      patternId: () => 'irregular', what: () => 'an irregular verb', wordDoes: (w) => { const r = IRREG3.find((x) => x[2] === w); return `is the past tense of ‘${r[1]}’`; },
      buildWith: () => 'irregular verbs',
    },
    prepositions3: {
      title: '📍 Prepositions', intro: 'Tap a preposition to see it in a sentence.',
      types: {
        place: { label: 'Place', does: 'tells us where', colour: '#237032', soft: '#EBFBEE', words: PREP3_WORDS.place },
        time: { label: 'Time', does: 'tells us when', colour: '#1971C2', soft: '#E7F5FF', words: PREP3_WORDS.time },
      },
      order: ['place', 'time'], example: PREP3_EXAMPLE, patternId: () => 'prep', what: (l) => `a preposition of ${l}`, buildWith: () => 'prepositions',
    },
    openers3: {
      title: '🚪 Sentence openers', intro: 'Start a sentence with an opener of time, place or manner. Tap one to see it link two sentences.',
      types: OPENERS3, order: OPENERS3_ORDER, example: (w) => matExample(OPENERS3, OPENERS3_ORDER, {}, w),
      patternId: (k) => 'o3-' + k, what: (l) => `an opener of ${l}`,
    },
    synonyms3: {
      title: '🔁 Synonyms', intro: 'Try these instead of big, little, good and bad. Tap one to see it in a sentence.',
      types: Object.fromEntries(Object.entries(SYN3).map(([plain, g], i) => [plain, { label: `Instead of ‘${plain}’`, does: `means ‘${plain}’`, colour: ['#C2255C', '#1971C2', '#237032', '#B3470B'][i], soft: ['#FFF0F6', '#E7F5FF', '#EBFBEE', '#FFF4E6'][i], words: g.words }])),
      order: Object.keys(SYN3), example: SYN3_EXAMPLE, patternId: () => 'syn', what: () => 'a synonym', buildWith: () => 'synonyms',
    },
    sounds3: {
      title: '💥 Onomatopoeia', intro: 'Words that sound like the noise they describe. Tap a burst to hear the sound and see what makes it, or try the listening quiz. (Turn the sound up.)', bursts: true, build: 'sound',
      // group → [label, burst colour, darker edge, [[word, picture, what makes it, sentence], …]]
      groups: [
        ['🦸 Superhero sounds', '#7048E8', '#4C2FB0', [
          ['pow', '🥊', 'a punch', 'Pow! Captain Comet knocked the robot’s helmet clean off.'],
          ['wham', '💥', 'something hitting hard', 'Wham! The door slammed against the wall.'],
          ['zap', '⚡', 'a flash of lightning', 'Zap! A bolt of lightning lit up the sky.'],
          ['kapow', '🦸', 'a superhero', 'Kapow! The superhero burst through the wall.'],
          ['whoosh', '💨', 'something zooming past', 'Whoosh! The superhero zoomed into the sky.'],
          ['boom', '🎆', 'fireworks', 'Boom! The fireworks exploded above the castle.'],
        ]],
        ['💢 Loud and sudden', '#F03E3E', '#B02525', [
          ['crash', '🍽️', 'plates breaking', 'Crash! The plates smashed on the kitchen floor.'],
          ['bang', '🚪', 'a door slamming', 'Bang! The door slammed shut behind us.'],
          ['pop', '🎈', 'a balloon', 'Pop! The balloon burst.'],
          ['thud', '📚', 'a heavy book falling', 'Thud! The heavy book fell off the shelf.'],
          ['crack', '🥚', 'an egg', 'Crack! The egg broke open on the side of the bowl.'],
        ]],
        ['💧 Water', '#1C7ED6', '#1257A0', [
          ['splash', '🏊', 'someone jumping into a pool', 'Splash! Ben jumped into the pool.'],
          ['drip', '🚰', 'a leaky tap', 'Drip, drip, drip went the leaky tap all night.'],
          ['gurgle', '🏞️', 'a stream', 'The stream gurgled over the stones.'],
          ['pitter-patter', '🌧️', 'rain', 'Pitter-patter went the rain on the roof.'],
          ['splosh', '🥾', 'wellies in a puddle', 'Splosh! Mia jumped into the muddy puddle.'],
        ]],
        ['🐾 Animals and insects', '#2F9E44', '#1F6E30', [
          ['buzz', '🐝', 'a bee', 'Buzz! A bee zoomed past my ear.'],
          ['hiss', '🐍', 'a snake', 'Hiss! The snake slid out from under the rock.'],
          ['woof', '🐶', 'a dog', 'Woof! The puppy wanted to play.'],
          ['quack', '🦆', 'a duck', 'Quack! The ducks waddled towards the pond.'],
          ['moo', '🐄', 'a cow', 'Moo! The cows called to each other across the field.'],
          ['tweet', '🐦', 'a bird', 'Tweet, tweet! The birds woke us up early.'],
          ['roar', '🦁', 'a lion', 'Roar! The lion shook its golden mane.'],
        ]],
        ['🏠 Everyday sounds', '#F08C00', '#B86B00', [
          ['sizzle', '🍳', 'food frying', 'Sizzle! The sausages cooked in the pan.'],
          ['tick-tock', '⏰', 'a clock', 'Tick-tock! The old clock counted the seconds.'],
          ['crackle', '🔥', 'a fire', 'The fire crackled in the fireplace.'],
          ['crunch', '🍎', 'an apple', 'Crunch! Leo bit into the crisp red apple.'],
          ['ding-dong', '🔔', 'a doorbell', 'Ding-dong! Someone was at the door.'],
          ['boing', '🤸', 'a trampoline', 'Boing! Amira bounced high on the trampoline.'],
          ['slurp', '🥤', 'a drink through a straw', 'Slurp! Sam finished his milkshake.'],
          ['zzz', '😴', 'someone snoring', 'Zzz… Grandad was fast asleep in his chair.'],
        ]],
      ],
    },
    homophones3: {
      title: '👂 Homophones', intro: 'They sound the same but mean different things. Tap one to see it in a sentence.',
      types: Object.fromEntries(Object.entries(HOMO3).map(([w, [does]], i) => [w, { label: w, does, colour: i < 3 ? '#1971C2' : '#C2255C', soft: i < 3 ? '#E7F5FF' : '#FFF0F6', words: [w] }])),
      order: Object.keys(HOMO3), cards: true, cardCols: 5,
      example: (w) => (HOMO3[w] || [])[1] || '', highlight: (w) => w,
      patternId: (k) => (['right', 'write'].includes(k) ? 'rightwrite' : 'tototoo'), what: () => 'a homophone', wordDoes: (w) => HOMO3[w][0],
    },
    homobook3: {
      title: '📒 Homophone notebook', intro: 'Turn the page to meet a new set of homophones. They sound the same but are spelled differently and mean different things.',
      book: HOMO_BOOK,
    },
    endings3: {
      title: '✏️ Adding -s, -ed and -ing', intro: 'Tap ‘Another example’ to see more.', poster: true,
      colour: '#5F3DC4', soft: '#F3F0FF', roles: { end: '#C2255C', mark: '#5F3DC4' },
      rule: [['Look at the '], ['end of the verb', 'end'], [' before you add '], ['-s, -ed or -ing', 'end'], ['.']],
      sets: ENDINGS3_SETS, tags: ['just add the ending', 'drop the e before -ing', 'short vowel: double the last letter'],
      builds: [['🧱 Build with -ing', 'ing'], ['🧱 Build with -ed', 'ed']],
    },
    affixes3: {
      title: '🧩 Prefixes and suffixes', intro: 'Tap a card to see the prefix or suffix in a word.',
      types: Object.fromEntries(Object.entries(AFFIX3).map(([a, [does, , word]]) => [a, { label: a, does, colour: a.startsWith('-') ? '#237032' : '#1971C2', soft: a.startsWith('-') ? '#EBFBEE' : '#E7F5FF', words: [a] }])),
      order: Object.keys(AFFIX3), cards: true, cardCols: 5,
      example: (w) => (AFFIX3[w] || [])[1] || '', highlight: (w) => (AFFIX3[w] || [])[2] || w,
      patternId: () => 'affix', what: (l, w) => (w.startsWith('-') ? 'a suffix' : 'a prefix'), wordDoes: (w) => AFFIX3[w][0], buildWith: () => 'prefixes and suffixes',
    },
    opinions: {
      title: '💬 Expressing opinions: in the past tense', intro: 'Stories are usually told in the past tense, so these opinion phrases have been changed to match. Tap one to see where it came from and how to use it.', gridClass: 'opinions',
      types: {
        opinion: { label: 'Expressing a personal opinion', does: 'shows a character’s personal opinion', colour: '#237032', soft: '#EBFBEE', words: Object.keys(OPINION_PAST.opinion) },
        reasons: { label: 'Giving reasons', does: 'explains why a character has that opinion', colour: '#1864AB', soft: '#E7F5FF', words: Object.keys(OPINION_PAST.reasons) },
        doubt: { label: 'Expressing personal doubt', does: 'shows a character isn’t sure', colour: '#C92A2A', soft: '#FFF5F5', words: Object.keys(OPINION_PAST.doubt) },
        disagree: { label: 'Expressing disagreement', does: 'shows a character disagrees with someone', colour: '#6741D9', soft: '#F3F0FF', words: Object.keys(OPINION_PAST.disagree) },
      },
      order: ['opinion', 'reasons', 'doubt', 'disagree'],
      example: (w) => (OPINION_ALL[w] || [])[2] || '',
      highlight: (w) => (OPINION_ALL[w] || [])[1] || w,
      from: (w) => (OPINION_ALL[w] || [])[0],
      patternId: (k) => (k === 'doubt' ? 'doubt' : k === 'disagree' ? 'two' : 'opinion'),
      what: (l, w) => `the story version of ‘${(OPINION_ALL[w] || [])[0]}’`,
      buildWith: (k) => ({ opinion: 'an opinion', reasons: 'a reason', doubt: 'doubt', disagree: 'two viewpoints' })[k],
    },
    quantifiers: {
      title: '🔢 Quantifiers', intro: 'Quantifiers are used at the beginning of noun phrases. They tell us about the amount or quantity of something. Tap one to see it in a sentence.', gridClass: 'quant', markAll: true,
      types: {
        countable: { label: 'Countable nouns', does: 'goes with countable nouns: things you can count', colour: '#C2255C', soft: '#FFF0F6', words: ['few', 'many', 'several', 'a number of', 'a great number of', 'a majority of'],
          eg: ['**A majority of** people said that blue was their favourite colour.', 'There are **many** cars parked on the road.', '**Several** birds are sitting in the tree.'] },
        uncountable: { label: 'Uncountable nouns', does: 'goes with uncountable nouns: things you can’t count one by one', colour: '#1864AB', soft: '#E7F5FF', words: ['much', 'little', 'very little', 'a large quantity of', 'a bit', 'a great deal of', 'less', 'least'],
          eg: ['I have so **much** work to do.', 'I like **a bit** of cheese on my pasta.', 'He put a **little** sugar in his porridge.'] },
        both: { label: 'Both', does: 'goes with both countable and uncountable nouns', colour: '#237032', soft: '#EBFBEE', words: ['all', 'lots of', 'enough', 'more', 'most', 'no', 'none', 'plenty of', 'some', 'any'],
          eg: ['There are **lots of** fish in the pond.', 'I ate **some** raisins at break time.', 'I had **no** sleep last night.'] },
      },
      order: ['countable', 'uncountable', 'both'],
      example: (w) => QUANT_WORDS[w] || '',
      patternId: () => 'quant', what: () => 'a quantifier', buildWith: () => 'quantifiers',
      note: '‘less’ and ‘least’ go with uncountable nouns (less paper). For countable nouns, use ‘fewer’ and ‘fewest’ (fewer pencils).',
    },
    tenses: {
      title: '⏳ Verb tenses', intro: 'Tap a box to find out when we use that verb form.',
      tenseGrid: TENSE_GRID, cols: ['past', 'present', 'future'], build: 'time',
      note: 'You can also talk about the future with ‘going to’: I am going to play tennis.',
    },
    persons: {
      title: '👁️ First, second and third person', intro: 'Who is telling the story? Tap a word to see it in a sentence.', gridClass: 'persons',
      types: {
        first: { label: '1st person', does: 'shows that the narrator is part of the story', colour: '#5F3DC4', soft: '#F3F0FF', words: ['I', 'me', 'we', 'us'],
          eg: '**I** made a new potion today and when **we** drank it, it turned **us** into animals.', use: 'The narrator is in the story: diaries, recounts, autobiographies.' },
        second: { label: '2nd person', does: 'speaks directly to the reader', colour: '#1971C2', soft: '#E7F5FF', words: ['you', 'your'],
          eg: '**You** wanted to build a snowman together, but **your** sister did not want to play with **you**.', use: 'Speaks to the reader: instructions, adverts, persuasive writing.' },
        third: { label: '3rd person', does: 'shows that the narrator is outside the story', colour: '#237032', soft: '#EBFBEE', words: ['he', 'him', 'his', 'she', 'her', 'hers', 'it', 'they', 'them', 'their'],
          eg: '**He** saw the dragon crash to the ground somewhere in the forest, so **he** took **his** dagger and went to look for **it**.', use: 'The narrator is outside the story: most stories, reports, biographies.' },
      },
      order: ['first', 'second', 'third'],
      example: (w) => PERSON_WORDS[w] || '',
      highlight: (w) => (w === 'I' ? 'I' : ''),
      patternId: (k) => (k === 'second' ? null : 'consistent'),
      what: (l) => `a ${l} word`,
      buildWith: () => 'a consistent viewpoint',
    },
    pronountypes: {
      title: '👉 Types of pronouns', intro: 'Start with the Year 5 focus, then explore the other types when you’re ready. Tap a pronoun to see it in a sentence.',
      tabs: PRONOUN_TYPES,
    },
    ellipsis: {
      title: '💬 Ellipsis', intro: 'Tap ‘Another example’ to see more.', poster: true,
      colour: '#3B5070', soft: '#EEF2F7', roles: { hes: '#237032', trail: '#1971C2', mark: '#3B5070' },
      rule: [['An ellipsis shows that someone is '], ['hesitating', 'hes'], [' or a '], ['trail off of thought', 'trail'], ['.']],
      sets: ELLIPSIS_SETS, tags: ['hesitating', 'trailing off'],
      builds: [['🧱 Ellipsis for hesitation', 'hesitate'], ['🧱 Ellipsis to trail off', 'trail'], ['🧱 Ellipsis for suspense', 'ellipsis']],
    },
    lessfewer: {
      title: '⚖️ Less vs fewer', intro: 'Can you count it? Tap a word to see it in a sentence.', gridClass: 'lf',
      types: {
        less: { label: 'less', name: '+ uncountable noun (singular)', does: 'can’t be counted one by one, so we use ‘less’', colour: '#A65B00', soft: '#FFF9DB', words: Object.keys(LF_WORDS.less) },
        fewer: { label: 'fewer', name: '+ countable noun (plural)', does: 'can be counted (one, two, three…), so we use ‘fewer’', colour: '#1971C2', soft: '#E7F5FF', words: Object.keys(LF_WORDS.fewer) },
        lessthan: { label: 'Exceptions: less than', name: '+ money, time, weight or distance units (plural)', does: 'is an amount of money, time, weight or distance, so we use ‘less than’ even though it is plural', colour: '#C92A2A', soft: '#FFF5F5', words: Object.keys(LF_WORDS.lessthan) },
      },
      order: ['less', 'fewer', 'lessthan'],
      emoji: Object.fromEntries(Object.entries(LF_ALL).map(([w, [e]]) => [w, e])),
      example: (w) => (LF_ALL[w] || [])[1] || '',
      highlight: (w) => (LF_ALL[w] || [])[2] || w,
      patternId: (k) => (k === 'lessthan' ? 'lessthan' : 'lf'),
      what: (l) => ({ less: 'an uncountable noun', fewer: 'a countable noun', 'exceptions: less than': 'a unit of measurement' })[l],
      buildWith: (k) => (k === 'lessthan' ? '‘less than’' : `‘${k}’`),
    },
    semicolon: {
      title: '🟠 Semi-colons', intro: 'Tap ‘Another example’ to see more.', poster: true,
      colour: '#D9480F', soft: '#FFF4E6', roles: { clause: '#1971C2', conj: '#237032', mark: '#D9480F' },
      rule: [['Semi-colons link related '], ['independent clauses', 'clause'], ['. They often replace '], ['co-ordinating conjunctions', 'conj'], ['.']],
      sets: SEMI_SETS, tags: ['with a conjunction', 'with a semi-colon'],
      watch: 'Watch out: “I ordered a drink and a burger.” ‘A burger’ isn’t a clause, so a semi-colon can’t replace ‘and’ here.',
      builds: [['🧱 Build with a semi-colon', 'semi']],
    },
    colon: {
      title: '🌸 Colons', intro: 'Tap ‘Another example’ to see more, or swap the colon for a dash.', poster: true,
      colour: '#C2255C', soft: '#FFF0F6', roles: { detail: '#1971C2', mark: '#C2255C' },
      rule: [['Colons '], ['add detail', 'detail'], [' and '], ['sum up', 'detail'], [' a phrase or clause, just like a dash.']],
      sets: COLON_SETS, tags: ['+ a phrase', '+ a clause'], dash: true,
      builds: [['🧱 Colon + phrase', 'colon-phrase'], ['🧱 Colon + clause', 'colon']],
    },
    reportvocab: {
      title: '🗞️ Reported speech vocabulary', intro: 'Challenge yourself to use these instead of ‘said’. Tap a word to see it in a reported speech sentence.',
      types: Object.fromEntries(REPORT_ORDER.map((w) => [w, { label: w, does: REPORT_MEANING[w], colour: '#1971C2', soft: '#E7F5FF', words: [w] }])),
      order: REPORT_ORDER, cards: true, cardCols: 5,
      example: (w) => {
        if (w === 'according to') return `According to ${ACCORDING[0][0]}, ${ACCORDING[0][1]}.`;
        for (const [sp, list] of Object.entries(REPORT_VOCAB)) { const hit = list.find(([v]) => v === w); if (hit) return `${sp} ${w} ${hit[1]}.`; }
        return '';
      },
      highlight: (w) => (w === 'according to' ? 'According to' : w),
      patternId: (k) => (k === 'according to' ? 'according' : 'vocab'), what: (l, w) => (w === 'according to' ? 'a reporting phrase' : 'a reporting verb'),
      wordDoes: (w) => (w === 'according to' ? REPORT_MEANING[w] : `means the speaker ${REPORT_MEANING[w]}`),
    },
    seat: {
      title: '💺 SEAT: characterising speech', intro: 'Show the reader what a character is like without telling them. Tap any example to see it in a sentence.',
      types: Object.fromEntries(SEAT_LETTERS.map(([l, name, does, c, soft, words]) => [l, { label: l, name, does, colour: c, soft, words }])),
      order: SEAT_LETTERS.map(([l]) => l), letters: true, seat: true,
      example: seatExample, highlight: (w) => w,
      patternId: (k) => (k === 'S' || k === 'E' ? 'se-witch' : 'seat-witch'),
      what: (l) => ({ s: 'a speech verb (S)', e: 'an emotion phrase (E)', a: 'an action (A)', t: 'a thought or reaction (T)' })[l],
      wordDoes: (w) => {
        const l = (SEAT_LETTERS.find((x) => x[5].includes(w)) || [])[0];
        return ({ S: 'shows how the character speaks, which tells the reader what they are like', E: 'shows how it was said', A: 'shows the movement that went with the speech', T: 'shows how the listeners reacted' })[l] || '';
      },
      steps: [
        ['S', 'Speech', '“Are you lost?” questioned the elderly woman.'],
        ['E', 'Emotion', '“Are you lost?” questioned the elderly woman |E|with an evil glint in her eye|.'],
        ['A', 'Action', '|A|As she stepped forward to the children,| the elderly woman questioned, “Are you lost?” |E|with an evil glint in her eye|.'],
        ['T', 'Thoughts', '|A|As she stepped forward to the children,| the elderly woman questioned, “Are you lost?” |E|with an evil glint in her eye|. |T|The twins trembled with fear. No one knew what she would do next.|'],
      ],
    },
    relpron: {
      title: '🔁 Relative pronouns', intro: 'A relative pronoun refers back to a noun that has just been mentioned. It starts a relative clause, which joins two parts of a complex sentence and describes people, things, places or ideas. Tap a card to see it in a sentence.',
      types: Object.fromEntries(RELPRON_CARDS.map(([w, does, , , , [c, soft]]) => [w, { label: w, does, colour: c, soft, words: [w] }])),
      order: RELPRON_CARDS.map(([w]) => w), cards: true,
      example: (w) => (RELPRON_CARDS.find((x) => x[0] === w) || [])[2] || '',
      highlight: (w) => (RELPRON_CARDS.find((x) => x[0] === w) || [])[3] || '',
      patternId: (k) => (RELPRON_CARDS.find((x) => x[0] === k) || [])[4] || null, what: () => 'a relative pronoun',
    },
    jigsaw2: {
      title: '🧩 Past tense jigsaws', intro: 'Match each verb to its past tense.',
      jigsaw: true, build: 'pp',
      // [present, past, picture, past tense sentence, (tricky rule)]
      sets: {
        add: { label: 'Just add -ed', tip: 'For most verbs, just add -ed: jump → jumped.', pairs: [
          ['jump', 'jumped', '🤸', 'Yesterday, I jumped over a puddle.'], ['cook', 'cooked', '🍳', 'Dad cooked pancakes for breakfast.'],
          ['look', 'looked', '👀', 'We looked for shells on the beach.'], ['talk', 'talked', '🗣️', 'The children talked about their holidays.'],
          ['clean', 'cleaned', '🧽', 'We cleaned the tables after lunch.'], ['laugh', 'laughed', '😂', 'Everyone laughed at the funny clown.'],
          ['play', 'played', '⚽', 'We played football after school.'], ['walk', 'walked', '🚶', 'Ben walked to the park.'],
          ['help', 'helped', '🤝', 'Amira helped her grandma.'], ['paint', 'painted', '🎨', 'I painted a rainbow.'],
          ['wash', 'washed', '🧼', 'I washed my hands before lunch.'], ['climb', 'climbed', '🧗', 'The cat climbed up the tree.'],
        ] },
        tricky: { label: '⭐ Tricky -ed', tip: 'Watch the spelling. Ends in e: add d. Ends in y: change y to i. Short vowel: double the last letter.', pairs: [
          ['dance', 'danced', '💃', 'Mia danced at the party.', 'It ends in e, so just add d.'], ['bake', 'baked', '🧁', 'We baked cupcakes.', 'It ends in e, so just add d.'],
          ['smile', 'smiled', '😊', 'The baby smiled at me.', 'It ends in e, so just add d.'], ['cry', 'cried', '😢', 'The baby cried all night.', 'Change the y to i, then add ed.'],
          ['carry', 'carried', '🧺', 'Dad carried the shopping.', 'Change the y to i, then add ed.'], ['hop', 'hopped', '🐸', 'The frog hopped onto a lily pad.', 'Double the last letter, then add ed.'],
          ['clap', 'clapped', '👏', 'The audience clapped loudly.', 'Double the last letter, then add ed.'], ['stop', 'stopped', '🛑', 'The bus stopped outside school.', 'Double the last letter, then add ed.'],
        ] },
        change: { label: '🔀 Irregular verbs', tip: 'Irregular verbs don’t use -ed. They change. Say it out loud: today I run, yesterday I ran.', irregular: true, pairs: [
          ['run', 'ran', '🏃', 'Leo ran all the way home.'], ['eat', 'ate', '🍽️', 'We ate pizza for tea.'], ['swim', 'swam', '🏊', 'I swam in the sea.'],
          ['sing', 'sang', '🎤', 'The choir sang a song.'], ['see', 'saw', '🔭', 'We saw the moon last night.'], ['go', 'went', '🚌', 'We went to the zoo.'],
          ['sleep', 'slept', '😴', 'The puppy slept in its basket.'], ['drink', 'drank', '🥤', 'I drank some milk.'], ['sit', 'sat', '🪑', 'The cat sat on the mat.'],
          ['write', 'wrote', '✍️', 'I wrote a letter to Grandma.'], ['come', 'came', '👋', 'Grandma came to visit.'], ['get', 'got', '📬', 'I got a letter from my friend.'],
          ['have', 'had', '🧺', 'We had a picnic in the park.'], ['make', 'made', '🏰', 'We made a sandcastle.'], ['take', 'took', '📸', 'Dad took a photo of us.'],
          ['give', 'gave', '🎁', 'I gave Mum a present.'], ['fly', 'flew', '🦅', 'The eagle flew over the hill.'], ['draw', 'drew', '🖍️', 'I drew a dinosaur.'],
          ['fall', 'fell', '🍂', 'The leaves fell from the tree.'], ['find', 'found', '🔍', 'I found my lost shoe.'], ['ride', 'rode', '🚲', 'I rode my bike to school.'],
          ['throw', 'threw', '🥏', 'Sam threw the frisbee.'], ['wake', 'woke', '⏰', 'I woke up early.'], ['say', 'said', '💬', 'Mum said goodnight.'],
          ['buy', 'bought', '🛒', 'We bought some apples.'], ['think', 'thought', '💭', 'I thought about my holiday.'],
        ] },
        mixed: { label: '🎲 Mixed', tip: 'Some of these add -ed and some are irregular. Which is which?', mix: ['add', 'change'] },
      },
    },
    jigsaw3: {
      title: '🧩 Irregular verb jigsaws', intro: 'Match each verb to its irregular past tense.',
      jigsaw: true, build: 'irregular',
      // [present, past, picture, sentence, (rule), made-up wrong form]
      sets: {
        unit: { label: '🔀 Our verbs', tip: 'These are the irregular verbs from this unit. They don’t add -ed: they change.', irregular: true,
          pairs: IRREG3.map(([st, base, past, wrongP, rest]) => [base, past, IRREG3_PIC[base] || '🔀', `${st} ${past} ${rest}.`, '', wrongP]) },
        more: { label: '🚀 More irregular verbs', tip: 'Even more verbs that change in their own way. Say them aloud: today I begin, yesterday I began.', irregular: true, pairs: [
          ['begin', 'began', '🏁', 'The race began at ten o’clock.', '', 'beginned'], ['bring', 'brought', '🎒', 'I brought my lunch to school.', '', 'bringed'],
          ['teach', 'taught', '🧑‍🏫', 'Miss Khan taught us a new song.', '', 'teached'], ['feel', 'felt', '🤒', 'I felt poorly yesterday.', '', 'feeled'],
          ['keep', 'kept', '🗝️', 'Grandad kept the key safe.', '', 'keeped'], ['leave', 'left', '🚪', 'We left the house at eight.', '', 'leaved'],
          ['lose', 'lost', '🧦', 'I lost a sock in the wash.', '', 'losed'], ['meet', 'met', '🤝', 'We met our new teacher.', '', 'meeted'],
          ['hear', 'heard', '👂', 'We heard an owl at night.', '', 'heared'], ['hide', 'hid', '🙈', 'The children hid behind a tree.', '', 'hided'],
          ['blow', 'blew', '🌬️', 'The wind blew the leaves away.', '', 'blowed'], ['grow', 'grew', '🌻', 'The sunflower grew taller than me.', '', 'growed'],
          ['know', 'knew', '💡', 'Sam knew the answer.', '', 'knowed'], ['shake', 'shook', '🐕', 'The wet dog shook itself dry.', '', 'shaked'],
          ['speak', 'spoke', '🗣️', 'The head teacher spoke in assembly.', '', 'speaked'], ['choose', 'chose', '🍦', 'I chose a strawberry ice cream.', '', 'choosed'],
          ['freeze', 'froze', '🧊', 'The pond froze in the night.', '', 'freezed'], ['wear', 'wore', '🧥', 'I wore my new coat.', '', 'weared'],
          ['build', 'built', '🏗️', 'We built a den in the garden.', '', 'builded'], ['stand', 'stood', '🧍', 'We stood in a straight line.', '', 'standed'],
        ] },
        tricks: { label: '🕵️ Spot the tricksters', tip: 'Two pieces are tricksters: made-up words like ‘goed’. Match the real ones and keep the tricksters in the tray.', irregular: true, decoys: true,
          mix: ['unit', 'more'] },
      },
    },
    progtable2: {
      title: '🔄 am, is, are / was, were', intro: 'Who is doing it? Tap a pair to see it in a sentence. The -ing verb stays the same. Only the auxiliary verb changes.',
      types: {
        now: { label: 'Present progressive: happening now', does: 'uses am, is or are + -ing, so it is happening now', colour: '#1971C2', soft: '#E7F5FF', words: ['I am', 'you are', 'he is', 'she is', 'it is', 'we are', 'they are'] },
        past: { label: 'Past progressive: in the past', does: 'uses was or were + -ing, so it was happening in the past', colour: '#C2255C', soft: '#FFF0F6', words: ['I was', 'you were', 'he was', 'she was', 'it was', 'we were', 'they were'] },
      },
      order: ['now', 'past'],
      example: (w) => PROG2_EX[w] ? PROG2_EX[w][0] : '', highlight: (w) => PROG2_EX[w] ? PROG2_EX[w][1] : w,
      patternId: () => 'pronoun', what: (l) => (l.startsWith('present') ? 'present progressive' : 'past progressive'), buildWith: () => 'pronouns', gridClass: 'prog2',
      note: 'Both tenses use the same -ing verb (the present participle): she is singing, she was singing. Only the form of ‘to be’ changes.',
    },
    jigsawprog2: {
      title: '🧩 Progressive jigsaws', intro: 'Match the pieces.',
      jigsaw: true, build: 'pronoun', buildLabel: '🧱 Build a progressive sentence', slotWord: 'match',
      // [orange piece, purple piece, picture, sentence, (rule), trickster]
      sets: {
        ing: { label: '➕ Add -ing', tip: 'Add -ing to the verb: play → playing. The verb doesn’t change: just add -ing.', trayLabel: '-ing pieces:', slotWord: '-ing verb',
          wrongMsg: (now, ing) => `${nopeLine('look')} ‘${ing}’ is ‘${now}’ + -ing. Look for the verb hiding at the start.`, pairs: [
          ['play', 'playing', '⚽', 'The children are playing in the snow.'], ['jump', 'jumping', '🤸', 'The frogs are jumping into the pond.'],
          ['sing', 'singing', '🎤', 'The choir is singing a song.'], ['read', 'reading', '📖', 'I am reading a story.'],
          ['eat', 'eating', '🍽️', 'We are eating our lunch.'], ['cook', 'cooking', '🍳', 'Dad is cooking pancakes.'],
          ['walk', 'walking', '🚶', 'They are walking to the park.'], ['help', 'helping', '🤝', 'Amira is helping her grandma.'],
          ['sleep', 'sleeping', '😴', 'The puppy is sleeping in its basket.'], ['climb', 'climbing', '🧗', 'The cat is climbing the tree.'],
          ['paint', 'painting', '🎨', 'I am painting a rainbow.'], ['drink', 'drinking', '🥤', 'We are drinking some milk.'],
        ] },
        nowpast: { label: '⏪ Now → in the past', tip: 'Change the auxiliary verb: am, is → was and are → were. The -ing verb stays the same.', trayLabel: 'Past progressive pieces:', slotWord: 'past progressive',
          wrongMsg: (now, past) => `${nopeLine('look')} ‘${past}’ is the past progressive of ‘${now}’. Look at who is doing it and the -ing verb.`, pairs: PROG2_PAIRS },
        tricks: { label: '🕵️ Spot the tricksters', tip: 'Two pieces are tricksters: their auxiliary verb doesn’t match who is doing it, like ‘We was swimming’. Keep them in the tray.',
          trayLabel: 'Past progressive pieces:', slotWord: 'past progressive', decoys: true,
          wrongMsg: (now, past) => `${nopeLine('look')} ‘${past}’ is the past progressive of ‘${now}’. Look at who is doing it and the -ing verb.`,
          trickMsg: (fake, real) => `‘${fake}’ is a trickster: the auxiliary verb doesn’t match who is doing it. It should be ‘${real[1]}’. Keep the tricksters in the tray.`,
          trickEnd: ' have the wrong auxiliary verb.', pairs: PROG2_PAIRS },
      },
    },
    jigsawend3: {
      title: '🧩 Verb ending jigsaws', intro: 'Match each verb to its new ending, spelled the right way.',
      jigsaw: true, build: 'ing', buildLabel: '🧱 Build a sentence with -ing',
      // [orange piece, purple piece, picture, sentence, spelling rule, misspelt trickster]
      sets: {
        ing: { label: '➕ Add -ing', tip: 'Just add -ing, but if it ends in e, drop the e (make → making), and after a short vowel, double the last letter (hop → hopping).', trayLabel: '-ing pieces:', slotWord: '-ing verb',
          wrongMsg: (base, form) => `${nopeLine('look')} ‘${form}’ comes from ‘${form === 'hoping' ? 'hope' : base}’. Look carefully at the start of the word.`, pairs: END3_ING },
        ed: { label: '✅ Add -ed', tip: 'Just add -ed, but if it ends in e, just add -d (bake → baked), and after a short vowel, double the last letter (stop → stopped).', trayLabel: '-ed pieces:', slotWord: '-ed verb',
          wrongMsg: (base, form) => `${nopeLine('look')} ‘${form}’ comes from ‘${base}’. Look carefully at the start of the word.`, pairs: END3_ED },
        tricks: { label: '🕵️ Spot the tricksters', tip: 'Two pieces are tricksters. They are spelled wrong, like ‘makeing’ or ‘stoped’. Match the real ones and keep the tricksters in the tray.', trayLabel: 'Spelling pieces:', slotWord: 'correct spelling', decoys: true,
          wrongMsg: (base, form) => `${nopeLine('look')} ‘${form}’ is ‘${base}’. Look at the verb and the ending.`,
          trickMsg: (fake, real) => `‘${fake}’ is a trickster. It’s spelled wrong. The correct spelling is ‘${real[1]}’. ${real[4]}`,
          trickEnd: ' are spelled wrong.',
          pairs: END3_ING.map((p) => [`${p[0]} + ing`].concat(p.slice(1))).concat(END3_ED.map((p) => [`${p[0]} + ed`].concat(p.slice(1)))) },
      },
    },
    jigsawaff3: {
      title: '🧩 Prefix and suffix jigsaws', intro: 'What does it mean? Match each meaning to the word with the right prefix or suffix.',
      jigsaw: true, build: 'affix', buildLabel: '🧱 Build a sentence', slotWord: 'word', trayLabel: 'Words:',
      sets: {
        pre: { label: '⬅️ re- and in-', tip: 'A prefix goes at the start. re- means again (rewrite). in- means not (incorrect).',
          wrongMsg: (meaning, word) => `${nopeLine('look')} ‘${word}’ means ‘${meaning}’. Look at the prefix at the start.`, pairs: AFFJ3_PRE },
        noun: { label: '🏷️ -ment and -ness', tip: '-ment and -ness make nouns: enjoy → enjoyment, kind → kindness. Watch out: happy → happiness.',
          wrongMsg: (meaning, word) => `${nopeLine('look')} ‘${word}’ means ‘${meaning}’. Look at the root word before the suffix.`, pairs: AFFJ3_NOUN },
        less: { label: '⚖️ -less and -ful', tip: '-less means without (careless). -ful means full of (careful). They are opposites.',
          wrongMsg: (meaning, word) => `${nopeLine('')} ‘${word}’ means ‘${meaning}’. Is it without (-less) or full of (-ful)?`, pairs: AFFJ3_LESS },
        tricks: { label: '🕵️ Spot the tricksters', tip: 'Two pieces are tricksters: made-up words like ‘uncorrect’ or ‘happyness’. Match the real ones and keep the tricksters in the tray.', decoys: true,
          wrongMsg: (meaning, word) => `${nopeLine('try')} ‘${word}’ means ‘${meaning}’. Try again.`,
          trickMsg: (fake, real) => `‘${fake}’ is a trickster. It isn’t a real word. The word for ‘${real[0]}’ is ‘${real[1]}’. ${real[4]}`,
          mix: ['pre', 'noun', 'less'] },
      },
    },
    fanboys2: {
      title: '🌈 FANBOYS: and, but, or', intro: 'FANBOYS words join two main clauses. In Year 2 we use the three bright ones: and, but and or. Tap one to see what it does.',
      rainbow: [
        ['for', 'F', '#E03131'], ['and', 'A', '#E8590C', 'adds another idea that goes with the first one', 'It started to rain and we ran inside.'],
        ['nor', 'N', '#F59F00'], ['but', 'B', '#2B8A3E', 'shows a contrast. The second idea is different or surprising', 'I was hungry but there was no food left.'],
        ['or', 'O', '#1971C2', 'gives a choice', 'We could play football or we could go on the swings.'], ['yet', 'Y', '#6741D9'], ['so', 'S', '#C2255C'],
      ],
      build: 'join',
    },
    awhitebus2: {
      title: '🚌 A WHITE BUS: when, if, that, because', intro: 'A WHITE BUS words start a subordinate clause. In Year 2 we use the four bright windows: when, if, that and because. Tap one to see what it does.',
      // [letter, word (Year 2 only), colour, what it does, example sentence]
      bus: [
        ['A'], ['WH', 'when', '#1971C2', 'tells us when something happens', 'I wore my coat when I went outside.'],
        ['I', 'if', '#2B8A3E', 'tells us what might happen. It depends on something else', 'We will go to the beach if it is sunny.'],
        ['T', 'that', '#6741D9', 'adds more information about what someone hopes, thinks or knows', 'I hope that you can come to my party.'],
        ['E'], ['B', 'because', '#D9480F', 'gives a reason', 'Tom was sad because he lost his kite.'], ['U'], ['S'],
      ],
      build: 'end',
    },
    fanboys: {
      title: '🔗 FANBOYS: co-ordinating conjunctions', intro: 'These join two main clauses to make a compound sentence. Tap a word to see it in a sentence.',
      types: CONJ_TYPES.fanboys, order: Object.keys(FANBOYS_DOES), example: (w) => FANBOYS_SENT[w] || '', letters: true,
      patternId: () => 'compound', what: () => 'a co-ordinating conjunction', wordDoes: (w) => FANBOYS_DOES[w],
    },
    awhitebus: {
      title: '🚌 A WHITE BUS: subordinating conjunctions', intro: 'These start a subordinate clause to make a complex sentence. Tap a word to see it in a sentence.',
      types: CONJ_TYPES.awhitebus, order: AWHITEBUS_GROUPS.map(([l]) => l), example: (w) => AWHITEBUS_SENT[w] || '', letters: true,
      patternId: (k, w) => ((AWHITEBUS_EX.find((e) => e[0] === w) || [])[1] === 'end' ? 'complex-end' : 'complex'), what: () => 'a subordinating conjunction', wordDoes: (w) => AWHITEBUS_DOES[w],
    },
    cohesion: {
      title: '📚 Adverbials for cohesion', intro: 'Adverbials link ideas within and across paragraphs. Tap any adverbial to see it in a sentence.',
      types: COHESION, order: COHESION_ORDER, example: cohesionExample, patternId: (k) => k, what: (l) => `${/^[aeiou]/.test(l) ? 'an' : 'a'} ${l} adverbial`,
    },
    fronted: {
      title: '🚩 Fronted adverbials', intro: 'Words, phrases or clauses at the start of a sentence that tell us more about the action. Tap any one to see it in a story sentence.',
      types: FRONTED, order: FRONTED_ORDER, example: (w) => matExample(FRONTED, FRONTED_ORDER, FRONTED_EXTRA, w), patternId: (k, w) => 'fa-' + (NO_COMMA.has(String(w || '').toLowerCase()) ? 'perhaps' : k), what: (l) => `a fronted adverbial of ${l}`,
    },
  };

  // Year 6 linking connectives also use the adverbials for cohesion word mat (and its eight patterns)
  const LINK6 = Y6.find((u) => u.id === 'connectives');
  LINK6.mats = ['cohesion'];
  LINK6.patterns = LINK6.patterns.concat(COHESION_ORDER.map(cohesionPattern));
  LINK6.teach = LINK6.teach.concat([
    'Use the <strong>adverbials for cohesion</strong> word mat to choose from eight types: <strong>time, place, number and frequency, exception, cause and effect, contrast and comparison, clarification, emphasis and addition</strong>. Pick the one that matches how the ideas are linked.',
  ]);

  // advanced expanded noun phrases in Years 5 and 6
  // ------------------------------------------------------------------ Homophone notebooks for Years 4–6
  // [[[word, emoji, sentence, meaning, part], …], tip or ''] – the meaning reads after “‘word’ means …”
  const NEAR = 'Near-homophones: these sound almost the same, so they are easy to mix up.';
  const HOMO_BOOK4 = [
    [[['accept', '🎁', 'Please accept this gift as a thank you.', 'to agree to take something', 'verb'], ['except', '🚫', 'Everyone came to the party except Ben.', 'apart from', 'preposition']], 'accept starts with ‘ac’, like ‘act’: something you do. except starts with ‘ex’, like ‘exit’: leaving someone out.'],
    [[['weather', '⛈️', 'The weather was stormy all weekend.', 'what it is like outside: sun, rain, wind or snow', 'noun'], ['whether', '🤷', 'I wonder whether it will snow tomorrow.', 'if: used when there is a choice', 'conjs']], 'whether is a ‘wh’ question word, like which and where.'],
    [[['rain', '🌧️', 'The rain fell all afternoon.', 'water falling from clouds', 'noun'], ['rein', '🐴', 'The rider pulled gently on the rein.', 'a strap used to guide a horse', 'noun'], ['reign', '👑', 'The queen’s reign lasted for many years.', 'the time a king or queen rules', 'noun']], ''],
    [[['heel', '🦶', 'My new shoes rubbed my heel.', 'the back of your foot', 'noun'], ['heal', '🩹', 'The cut on my knee will heal soon.', 'to get better', 'verb'], ['he’ll', '🧒', 'He’ll be here after school.', 'he will', 'contraction']], 'he’ll = he will.'],
    [[['scene', '🎭', 'The first scene of the play was in a forest.', 'a part of a play, or a view', 'noun'], ['seen', '👀', 'Have you seen my pencil case?', 'looked at (from ‘see’)', 'verb']], 'seen comes from see. Both have ‘ee’.'],
    [[['grown', '🌻', 'The sunflower has grown taller than me!', 'got bigger (from ‘grow’)', 'verb'], ['groan', '😩', 'There was a loud groan when the test began.', 'a low, unhappy sound', 'noun']], 'grown comes from grow.'],
    [[['mail', '📬', 'The postman delivered the mail.', 'letters and parcels', 'noun'], ['male', '♂️', 'A male lion has a big mane.', 'a boy or man, or a boy animal', 'adjective']], ''],
    [[['medal', '🥇', 'She won a gold medal for running.', 'a small metal disc given as a prize', 'noun'], ['meddle', '🙅', 'Please don’t meddle with my model!', 'to interfere with something that isn’t yours', 'verb']], ''],
    [[['ball', '⚽', 'Kick the ball into the net.', 'a round thing used in games', 'noun'], ['bawl', '😭', 'The baby began to bawl loudly.', 'to cry very loudly', 'verb']], ''],
    [[['road', '🛣️', 'Look both ways before you cross the road.', 'a way for cars to travel on', 'noun'], ['rode', '🚴', 'Maya rode her bike to the park.', 'travelled on a bike or horse (from ‘ride’)', 'verb'], ['rowed', '🚣', 'We rowed the boat across the lake.', 'moved a boat with oars (from ‘row’)', 'verb']], 'rode is the past of ride. rowed is the past of row.'],
    [[['wait', '⏳', 'Please wait in the line.', 'to stay until something happens', 'verb'], ['weight', '⚖️', 'The vet checked the puppy’s weight.', 'how heavy something is', 'noun']], 'weight goes with eight. Both have ‘eigh’.'],
    [[['week', '📅', 'There are seven days in a week.', 'seven days', 'noun'], ['weak', '🥀', 'The flower looked weak without water.', 'not strong', 'adjective']], ''],
    [[['wood', '🪵', 'The table is made of wood.', 'what trees are made of', 'noun'], ['would', '💭', 'I would like a glass of water, please.', 'a modal verb, as in ‘I would like…’', 'modal']], 'would goes with could and should.'],
    [[['hour', '🕐', 'The film lasted for an hour.', 'sixty minutes', 'noun'], ['our', '🏡', 'Our house has a red door.', 'belonging to us', 'determiner']], 'hour has a silent h.'],
    [[['by', '🚌', 'We went to the zoo by bus.', 'next to, or using', 'preposition'], ['buy', '🛒', 'I want to buy some new trainers.', 'to pay money for something', 'verb'], ['bye', '👋', 'We waved bye to Grandma.', 'a short way to say goodbye', 'noun']], 'buy has a u. You need money to buy things!'],
    [[['allowed', '✅', 'We are allowed to play outside today.', 'let someone do something', 'verb'], ['aloud', '📢', 'Mr Khan read the poem aloud.', 'so that people can hear', 'adverb']], 'aloud has ‘loud’ inside it.'],
    [[['hair', '💇', 'Zara has long, curly hair.', 'what grows on your head', 'noun'], ['hare', '🐇', 'The hare raced across the field.', 'an animal like a big rabbit', 'noun']], ''],
    [[['dear', '💌', 'I began my letter with ‘Dear Gran’.', 'loved, or the start of a letter', 'adjective'], ['deer', '🦌', 'A deer was eating grass in the forest.', 'a wild animal with antlers', 'noun']], ''],
    [[['stair', '🪜', 'The cat sat on the bottom stair.', 'one step on a staircase', 'noun'], ['stare', '😳', 'It is rude to stare at people.', 'to look at something for a long time', 'verb']], ''],
    [[['board', '🧑‍🏫', 'Our teacher wrote on the board.', 'a flat piece of wood, or a whiteboard', 'noun'], ['bored', '🥱', 'I was bored on the long journey.', 'fed up because nothing is interesting', 'adjective']], ''],
    [[['flew', '🦅', 'The eagle flew over the mountain.', 'moved through the air (from ‘fly’)', 'verb'], ['flu', '🤒', 'Dad stayed in bed with the flu.', 'an illness like a bad cold', 'noun']], 'flew is the past of fly.'],
    [[['cell', '🔬', 'A cell is the smallest part of a living thing.', 'a tiny part of a living thing, or a small room', 'noun'], ['sell', '🏪', 'The shop will sell the toys cheaply.', 'to give something for money', 'verb']], ''],
    [[['peer', '🔭', 'Let’s peer through the telescope at the moon.', 'to look closely', 'verb'], ['pier', '🎡', 'We walked along the pier at the seaside.', 'a walkway built out over the sea', 'noun']], ''],
    [[['toe', '🦶', 'I stubbed my toe on the chair.', 'one of the five parts at the end of your foot', 'noun'], ['tow', '🚛', 'The truck will tow the broken car.', 'to pull along with a rope or chain', 'verb']], ''],
  ];
  const HOMO_BOOK5 = [
    [[['affect', '🌧️', 'The rain will affect our sports day.', 'to change something', 'verb'], ['effect', '✨', 'The magic trick had an amazing effect.', 'the result of a change (a thing)', 'noun']], 'Affect is an Action. Effect is the End result.'],
    [[['past', '🕰️', 'In the past, people wrote with quills.', 'the time before now, or beyond', 'noun'], ['passed', '🏃', 'The runner passed me on the last lap.', 'went by (from ‘pass’)', 'verb']], 'passed is a verb. It ends in -ed.'],
    [[['guessed', '🤔', 'I guessed the answer to the riddle.', 'gave an answer without being sure (from ‘guess’)', 'verb'], ['guest', '🛎️', 'Our guest stayed for dinner.', 'a visitor', 'noun']], 'guessed comes from guess.'],
    [[['led', '🧭', 'The guide led us through the cave.', 'showed the way (from ‘lead’)', 'verb'], ['lead', '🪨', 'Old water pipes were made of lead.', 'a heavy grey metal (said ‘led’)', 'noun']], 'The past of ‘to lead’ is led.'],
    [[['cereal', '🥣', 'I have cereal for breakfast.', 'a breakfast food made from grain', 'noun'], ['serial', '📺', 'We watched the next part of the serial.', 'a story told in parts', 'noun']], ''],
    [[['aisle', '🛒', 'The pasta is in the next aisle.', 'a walkway between rows', 'noun'], ['isle', '🏝️', 'They sailed to a tiny isle.', 'a small island', 'noun'], ['I’ll', '🙋', 'I’ll help you tidy up.', 'I will', 'contraction']], 'isle is short for island. Both have an s.'],
    [[['altar', '⛪', 'Candles stood on the altar.', 'a table in a place of worship', 'noun'], ['alter', '✂️', 'The tailor will alter my trousers.', 'to change something', 'verb']], ''],
    [[['bridal', '👰', 'The bridal shop sells wedding dresses.', 'to do with a bride', 'adjective'], ['bridle', '🐴', 'She put the bridle on the pony.', 'the straps on a horse’s head', 'noun']], ''],
    [[['morning', '🌅', 'The birds sing early in the morning.', 'the start of the day', 'noun'], ['mourning', '🖤', 'The family was in mourning for their grandad.', 'feeling sad because someone has died', 'noun']], 'mourning has ‘our’ in it, like ‘sorrow’.'],
    [[['profit', '💷', 'The cake sale made a profit of £50.', 'money made after costs', 'noun'], ['prophet', '📜', 'The prophet spoke to the crowd.', 'someone who passes on a message from God, or tells the future', 'noun']], ''],
    [[['father', '👨‍👧', 'My father drives a bus.', 'a dad', 'noun'], ['farther', '🏔️', 'The castle was farther away than we thought.', 'a longer distance', 'adverb']], 'farther has ‘far’ inside it.'],
    [[['desert', '🏜️', 'Camels can live in the desert.', 'a dry, sandy place', 'noun'], ['dessert', '🍨', 'We had ice cream for dessert.', 'a sweet food after a meal', 'noun']], 'Dessert has two s’s, because you always want seconds! ' + NEAR],
    [[['paws', '🐾', 'The dog had muddy paws.', 'an animal’s feet', 'noun'], ['pause', '⏸️', 'Press pause on the film.', 'a short stop', 'noun'], ['pours', '🫖', 'Gran pours the tea.', 'makes a liquid flow out (from ‘pour’)', 'verb']], ''],
    [[['sight', '👓', 'The glasses helped his sight.', 'being able to see, or something you see', 'noun'], ['site', '🏗️', 'Hard hats must be worn on the building site.', 'a place where something is', 'noun']], 'sight is to do with seeing, like light and bright.'],
    [[['waste', '🗑️', 'Don’t waste your food.', 'to use badly, or rubbish', 'verb'], ['waist', '👖', 'The belt was tight around his waist.', 'the middle part of your body', 'noun']], ''],
    [[['sweet', '🍬', 'The strawberries tasted sweet.', 'tasting of sugar, or kind', 'adjective'], ['suite', '🛋️', 'They bought a new three-piece suite.', 'a set of furniture or rooms', 'noun']], ''],
    [[['thrown', '🏀', 'The ball was thrown over the fence.', 'sent through the air (from ‘throw’)', 'verb'], ['throne', '🪑', 'The king sat on his golden throne.', 'a special chair for a king or queen', 'noun']], 'thrown comes from throw.'],
    [[['tide', '🌊', 'The tide came in and covered the sand.', 'the rise and fall of the sea', 'noun'], ['tied', '🎀', 'She tied a bow in her hair.', 'fastened with a knot (from ‘tie’)', 'verb']], 'tied comes from tie.'],
    [[['sole', '👟', 'There is a hole in the sole of my shoe.', 'the bottom of a foot or shoe, or only', 'noun'], ['soul', '🎶', 'She sang with all her heart and soul.', 'the deep feelings inside a person', 'noun']], ''],
    [[['vain', '🪞', 'The vain prince looked in the mirror all day.', 'too proud of how you look', 'adjective'], ['vein', '🩸', 'A vein carries blood to your heart.', 'a tube that carries blood', 'noun'], ['vane', '🐓', 'The weather vane spun in the wind.', 'a pointer that shows which way the wind blows', 'noun']], ''],
    [[['knead', '🍞', 'Knead the dough for ten minutes.', 'to press and squeeze dough', 'verb'], ['need', '🙏', 'Plants need water to grow.', 'to have to have something', 'verb']], 'knead has a silent k.'],
    [[['bough', '🌳', 'A bird sat on the bough of the tree.', 'a big branch', 'noun'], ['bow', '🙇', 'The actors took a bow at the end.', 'to bend forward to say thank you', 'noun']], ''],
    [[['course', '🏁', 'The runners raced around the course.', 'a route, or a set of lessons', 'noun'], ['coarse', '🧱', 'The sandpaper felt coarse.', 'rough', 'adjective']], ''],
    [[['check', '✔️', 'Check your work before you hand it in.', 'to look carefully to make sure', 'verb'], ['cheque', '🧾', 'Grandad paid with a cheque.', 'a written paper that pays money from a bank', 'noun']], ''],
  ];
  const HOMO_BOOK6 = [
    [[['principal', '🏫', 'The principal welcomed the new pupils.', 'the head of a school, or most important', 'noun'], ['principle', '⚖️', 'Being fair is an important principle.', 'a rule or belief', 'noun']], 'The principal is your pal!'],
    [[['stationary', '🚗', 'The car was stationary at the lights.', 'not moving', 'adjective'], ['stationery', '✏️', 'The stationery cupboard is full of pens.', 'paper, pens and envelopes', 'noun']], 'stationEry is for Envelopes. stationAry means stAying still.'],
    [[['compliment', '😊', 'She paid me a lovely compliment.', 'something kind you say about someone', 'noun'], ['complement', '🧩', 'The red scarf will complement your coat.', 'to go well with something, or complete it', 'verb']], 'A complement completes something. Both have ‘comple’.'],
    [[['practice', '🎹', 'Piano practice is every Tuesday.', 'the noun: the activity of practising', 'noun'], ['practise', '⚽', 'I practise my football skills every day.', 'the verb: to do something again and again', 'verb']], 'C for the thing (noun), S for the doing (verb), like advice and advise. ' + NEAR],
    [[['advice', '💡', 'My teacher gave me some good advice.', 'the noun: helpful ideas', 'noun'], ['advise', '🗣️', 'I advise you to bring a coat.', 'the verb: to give helpful ideas', 'verb']], 'You can hear the difference: advice ends with an ‘s’ sound, advise ends with a ‘z’ sound.'],
    [[['licence', '🪪', 'Mum showed her driving licence.', 'the noun: a document that gives permission', 'noun'], ['license', '📝', 'The council will license the new café.', 'the verb: to give permission', 'verb']], 'Same rule as practice and practise: c for the noun, s for the verb. ' + NEAR],
    [[['precede', '1️⃣', 'A short speech will precede the concert.', 'to come before', 'verb'], ['proceed', '➡️', 'Please proceed to the exit.', 'to go on or move forward', 'verb']], 'PREcede: PRE means before. PROceed: PRO means forward. ' + NEAR],
    [[['ascent', '🧗', 'The climbers began their ascent of the mountain.', 'a climb upwards', 'noun'], ['assent', '👍', 'The head teacher gave her assent to the trip.', 'agreement', 'noun']], 'ascent goes with ascend: going up.'],
    [[['descent', '🪂', 'The plane began its descent.', 'a journey downwards', 'noun'], ['dissent', '🙅', 'There was dissent among the team about the plan.', 'disagreement', 'noun']], NEAR],
    [[['draft', '📝', 'I wrote a first draft of my story.', 'an early version of writing', 'noun'], ['draught', '🌬️', 'A cold draught came under the door.', 'cold air coming into a room', 'noun']], ''],
    [[['its', '🐕', 'The dog wagged its tail.', 'belonging to it', 'determiner'], ['it’s', '☔', 'It’s raining again!', 'it is, or it has', 'contraction']], 'it’s = it is. If you can’t say ‘it is’, use its.'],
    [[['lose', '😟', 'Don’t lose your house key.', 'to not be able to find something, or not win', 'verb'], ['loose', '🦷', 'My tooth is loose!', 'not tight', 'adjective']], 'loose has two o’s. It has room to wobble! ' + NEAR],
    [[['cue', '🎱', 'He hit the ball with the cue.', 'a stick used in snooker, or a signal to start', 'noun'], ['queue', '🧍', 'We waited in a long queue for the ride.', 'a line of people waiting', 'noun']], 'queue has a queue of vowels: u-e-u-e!'],
    [[['muscle', '💪', 'I pulled a muscle in my leg.', 'part of the body that helps you move', 'noun'], ['mussel', '🦪', 'We found a mussel shell on the beach.', 'a shellfish with a black shell', 'noun']], ''],
    [[['key', '🔑', 'I found the key to the shed.', 'something that opens a lock', 'noun'], ['quay', '⚓', 'The fishing boats were tied up at the quay.', 'a place where boats are loaded', 'noun']], ''],
    [[['foul', '🤢', 'The bins had a foul smell.', 'very unpleasant, or against the rules', 'adjective'], ['fowl', '🦃', 'Chickens and ducks are kinds of fowl.', 'birds kept for eggs or meat', 'noun']], 'fowl is a bird, like owl!'],
    [[['idle', '😴', 'The machines stood idle all weekend.', 'not working or doing anything', 'adjective'], ['idol', '🎤', 'The singer was her idol.', 'someone who is greatly admired', 'noun']], ''],
    [[['kernel', '🌽', 'A popcorn kernel popped in the pan.', 'a seed or the soft middle of a nut', 'noun'], ['colonel', '🎖️', 'The colonel gave orders to the soldiers.', 'a senior officer in the army', 'noun']], 'colonel is said ‘kernel’: a very tricky spelling!'],
    [[['council', '🏛️', 'The council will build a new library.', 'a group that runs a town', 'noun'], ['counsel', '🤝', 'The wise owl gave counsel to the animals.', 'advice', 'noun']], ''],
    [[['pray', '🙏', 'They pray before meals.', 'to speak to God', 'verb'], ['prey', '🦅', 'The eagle swooped down on its prey.', 'an animal hunted by another', 'noun']], ''],
    [[['dual', '🚗', 'The car has dual controls for learners.', 'having two parts', 'adjective'], ['duel', '⚔️', 'The two knights fought a duel.', 'a fight between two people', 'noun']], ''],
    [[['currant', '🍇', 'There was a currant in my bun.', 'a small dried grape', 'noun'], ['current', '🌊', 'The current pulled the boat out to sea.', 'a flow of water, air or electricity, or happening now', 'noun']], 'a currAnt is in A cake.'],
    [[['discreet', '🤫', 'Please be discreet about the surprise party.', 'careful not to tell others', 'adjective'], ['discrete', '🧱', 'The story is split into discrete chapters.', 'separate', 'adjective']], 'discrete: the t keeps the two e’s separate!'],
    [[['aural', '👂', 'We had an aural test in music.', 'to do with hearing', 'adjective'], ['oral', '👄', 'Our oral presentation is on Friday.', 'spoken, or to do with the mouth', 'adjective']], 'aural, like ‘audio’. oral, like ‘orator’. ' + NEAR],
  ];
  // two practice sentences per word for 'which spelling makes sense?': [start, word, rest]
  const HB_PRACTICE = {
    y4: [
      ['acceptexcept', HOMO_BOOK4[0], [['Please', 'accept', 'my apology'], ['Mia was happy to', 'accept', 'the prize'], ['Everyone sang', 'except', 'Tom'], ['The shop is open every day', 'except', 'Sunday']]],
      ['weatherwhether', HOMO_BOOK4[1], [['The', 'weather', 'was hot and sunny'], ['We checked the', 'weather', 'before the trip'], ['I don’t know', 'whether', 'to choose pizza or pasta'], ['Ask Dad', 'whether', 'we can go swimming']]],
      ['woodwould', HOMO_BOOK4[12], [['The old chair was made of', 'wood', 'from an oak tree'], ['We collected', 'wood', 'for the campfire'], ['I', 'would', 'love to visit Spain'], ['She said she', 'would', 'help us']]],
      ['byBuyBye', HOMO_BOOK4[14], [['We sat', 'by', 'the fire'], ['The letter came', 'by', 'post'], ['Mum went to', 'buy', 'some bread'], ['I saved my money to', 'buy', 'a book'], ['We said', 'bye', 'at the gate'], ['The baby waved', 'bye', 'to everyone']]],
    ],
    y5: [
      ['pastpassed', HOMO_BOOK5[1], [['We walked', 'past', 'the old church'], ['People used candles in the', 'past', 'before electricity'], ['A bus', 'passed', 'us on the hill'], ['Everyone', 'passed', 'the spelling test']]],
      ['affecteffect', HOMO_BOOK5[0], [['Loud music can', 'affect', 'your hearing'], ['The cold weather will', 'affect', 'the plants'], ['The medicine had a good', 'effect', 'on my cough'], ['The film’s special', 'effect', 'was amazing']]],
      ['guessedguest', HOMO_BOOK5[2], [['Leo', 'guessed', 'how many sweets were in the jar'], ['Nobody', 'guessed', 'the secret'], ['The', 'guest', 'rang the doorbell'], ['Our special', 'guest', 'was a famous author']]],
      ['ledlead', HOMO_BOOK5[3], [['Our captain', 'led', 'the team onto the pitch'], ['The path', 'led', 'to the beach'], ['The church roof was covered in', 'lead', 'sheets'], ['A heavy pipe made of', 'lead', 'lay in the garden']]],
    ],
    y6: [
      ['principalprinciple', HOMO_BOOK6[0], [['The', 'principal', 'spoke in assembly'], ['We met the school', 'principal', 'today'], ['Honesty is an important', 'principle', 'to live by'], ['She explained the', 'principle', 'behind the experiment']]],
      ['stationarystationery', HOMO_BOOK6[1], [['The train was', 'stationary', 'for an hour'], ['Keep the bike', 'stationary', 'while I fix it'], ['We ordered new', 'stationery', 'for the office'], ['The shop sells', 'stationery', 'and books']]],
      ['practicepractise', HOMO_BOOK6[3], [['Choir', 'practice', 'is after school'], ['She needs more', 'practice', 'before the concert'], ['We', 'practise', 'our spellings every week'], ['You should', 'practise', 'your lines for the play']]],
      ['adviceadvise', HOMO_BOOK6[4], [['Thank you for your', 'advice', 'about the project'], ['Grandma always gives', 'advice', 'when I need it'], ['Doctors', 'advise', 'us to eat vegetables'], ['I would', 'advise', 'you to start early']]],
    ],
  };
  function bookPattern(id, set, rows) {
    const words = set[0];
    const info = Object.fromEntries(words.map(([w, , , means, part]) => [w, { means, part }]));
    const names = words.map(([w]) => w);
    const list = names.length > 2 ? names.slice(0, -1).join(', ') + ' or ' + names[names.length - 1] : names.join(' or ');
    return {
      id, name: list + '?', blurb: 'Read the sentence. Which spelling makes sense?',
      slots: [
        { part: 'mainclause', label: 'start', opts: rows.map(([s]) => o(s)) },
        { part: info[names[0]].part, label: 'which word?', opts: names.map((w) => o(w, { part: info[w].part, note: `‘${w}’ means ${info[w].means}.`,
          wrong: names.filter((x) => x !== w).map((x) => wrongIf(rows.filter((r) => r[1] === x).map((r) => r[0]), `This sentence needs ‘${x}’, which means ${info[x].means}.`)) })) },
        { part: 'prepphrase', label: 'rest of the sentence', opts: rows.map(([s, , r]) => o(r, { need: [s] })) },
        stop('Homophones sound the same but have different meanings and spellings.'),
      ],
    };
  }
  function homoUnit(year, book, sets) {
    return {
      id: 'homophones' + year.slice(1), title: year === 'y4' ? 'Homophones' : 'Homophones and near-homophones', short: 'Homophones', icon: '👂', mats: ['homobook' + year.slice(1)],
      teach: [
        '<strong>Homophones</strong> are words that <strong>sound the same</strong> but have <strong>different meanings and spellings</strong>: <em>weather</em> and <em>whether</em>.',
        year === 'y4' ? 'To choose the right spelling, think about what the word <strong>means</strong> in the sentence.' : '<strong>Near-homophones</strong> sound <strong>almost</strong> the same, so they are easy to mix up: <em>affect</em> and <em>effect</em>, <em>practice</em> and <em>practise</em>.',
        'Spot the clue: is it a <strong>noun</strong> (a thing) or a <strong>verb</strong> (an action)? Is it a short form like <em>he’ll</em> or <em>it’s</em>, with an apostrophe for missing letters?',
        'Make up a memory trick for the tricky ones. The notebook has some to get you started.',
      ],
      patterns: sets.map(([id, set, rows]) => bookPattern(id, set, rows)),
    };
  }
  MATS.homobook4 = { title: '📒 Homophone notebook', intro: 'Turn the page to meet a new set of homophones. Each word has a picture, a meaning and a sentence.', book: HOMO_BOOK4 };
  MATS.homobook5 = { title: '📒 Homophone notebook', intro: 'Turn the page to meet a new set of homophones and near-homophones. Each word has a picture, a meaning and a sentence.', book: HOMO_BOOK5 };
  MATS.homobook6 = { title: '📒 Homophone notebook', intro: 'Turn the page to meet a new set of homophones and near-homophones. Each word has a picture, a meaning and a sentence.', book: HOMO_BOOK6 };
  Y4.push(homoUnit('y4', HOMO_BOOK4, HB_PRACTICE.y4));
  Y5.push(homoUnit('y5', HOMO_BOOK5, HB_PRACTICE.y5));
  Y6.push(homoUnit('y6', HOMO_BOOK6, HB_PRACTICE.y6));

  // ---- Year 2: the simplest sets (Year 2 spelling list), shared with the Year 3 notebook, plus quite/quiet
  const hb3 = (first) => HOMO_BOOK.find(([ws]) => ws[0][0] === first);
  const HOMO_BOOK2 = ['to', 'there', 'hear', 'see', 'be', 'one', 'sun', 'blue', 'knight', 'no', 'for', 'I', 'ate', 'pair'].map(hb3)
    .concat([
      [[['bear', '🐻', 'A big brown bear lives in the woods.'], ['bare', '🦶', 'I ran on the grass in bare feet.']], ''],
      [[['quite', '👍', 'The test was quite easy.'], ['quiet', '🤫', 'Please be quiet in the library.']], 'quiet ends in ‘et’, like a quiet pet asleep. Near-homophones: these sound almost the same, so they are easy to mix up.'],
    ]);
  const SEE2 = [[['see', '👀', '', 'to look with your eyes', 'verb'], ['sea', '🌊', '', 'the salty water by the beach', 'noun']], ''];
  const HEAR2 = [[['hear', '👂', '', 'to listen with your ears', 'verb'], ['here', '📍', '', 'in this place', 'adverb']], ''];
  MATS.homobook2 = { title: '📒 Homophone notebook', intro: 'Turn the page to meet a new set of homophones. They sound the same but are spelled differently and mean different things.', book: HOMO_BOOK2 };
  Y2.push({
    id: 'homophones2', title: 'Homophones', short: 'Homophones', icon: '👂', mats: ['homobook2'],
    teach: [
      '<strong>Homophones</strong> are words that <strong>sound the same</strong> but are <strong>spelled differently</strong> and <strong>mean different things</strong>: <em>see</em> and <em>sea</em>.',
      'Look at the picture and read the sentence. What does the word mean?',
      'Tip: you <strong>hear</strong> with your <strong>ear</strong>. <strong>two</strong> has a <strong>w</strong>, like <strong>tw</strong>ins.',
    ],
    patterns: [
      homoPattern('tototoo', 'to, two or too?', 'Read the sentence. Which spelling makes sense?', TO3, ['to', 'two', 'too'], { to: 'preposition', two: 'determiner', too: 'adverb' }),
      bookPattern('seesea', SEE2, [['I can', 'see', 'a big ship'], ['Open your eyes and', 'see', 'the rainbow'], ['We swam in the', 'sea', 'on holiday'], ['The fish live in the', 'sea', 'near the rocks']]),
      bookPattern('hearhere', HEAR2, [['Can you', 'hear', 'the birds'], ['I', 'hear', 'the school bell'], ['Come and sit', 'here', 'next to me'], ['Put your bag', 'here', 'by the door']]),
    ],
  });
  // ------------------------------------------------------------------ Year 2: Stage 2 writing objectives
  // codes for the units Year 2 already had
  const Y2_CODES = { types: '2Wg.01 · 2Wg.04', enp: '2Wv.02 · 2Wv.04', coord: '2Wg.05', subord: '2Wg.06', tense: '2Wg.07 · 2Ww.05', progressive: '2Wg.07', list: '2Wg.02', homophones2: '2Ww.07' };
  Y2.forEach((u) => { if (Y2_CODES[u.id]) u.codes = Y2_CODES[u.id]; });
  // the homophone examples in 2Ww.07 (tail/tale, stair/stare, blew/blue)
  HOMO_BOOK2.splice(8, 0, hb3('tail'), [[['stair', '🪜', 'The cat sat on the bottom stair.'], ['stare', '😳', 'It is rude to stare at people.']], '']);

  // homophone jigsaw: [sentence with a gap, word, picture, sentence, tip, (no trickster), family]
  const gap = (sentence, w) => sentence.replace(new RegExp(`(^|[^A-Za-z’'])${w}(?![A-Za-z’'])`, w === 'I' ? '' : 'i'), '$1___');
  const homoPairs = (book) => book.flatMap(([ws, tip], g) => ws.map(([w, pic, sentence]) => [gap(sentence, w), w, pic, sentence, tip.replace(/\s*Near-homophones:.*$/, ''), '', g]));
  const TRIOS2 = [
    [['to', '➡️', 'We walked to the park after lunch.'], ['two', '✌️', 'I have two pet rabbits.'], ['too', '🥵', 'This soup is too hot to eat.']],
    [['there', '👉', 'Put the box over there.'], ['their', '🏠', 'The birds built their nest.'], ['they’re', '🏃', 'They’re running in a race.']],
    [['to', '🎁', 'I gave a present to my friend.'], ['two', '🚲', 'A bike has two wheels.'], ['too', '🙋', 'Can I come too?']],
    [['there', '🐱', 'There is a cat on the wall.'], ['their', '🎒', 'The children packed their bags.'], ['they’re', '🤝', 'They’re my best friends.']],
  ];
  const TRIO_TIP = { to: '‘to’ shows where something is going, or comes before a verb.', two: '‘two’ is the number 2. It has a w, like twin.', too: '‘too’ means as well, or more than enough. It has too many o’s!',
    there: '‘there’ is about a place. It has ‘here’ inside it.', their: '‘their’ means belonging to them.', 'they’re': '‘they’re’ is short for ‘they are’.' };
  MATS.jigsawhomo2 = {
    title: '🧩 Homophone jigsaws', intro: 'Which spelling makes sense? Read the sentence, then choose the right spelling.',
    jigsaw: true, build: 'tototoo', buildLabel: '🧱 Build a sentence', slotWord: 'missing word', trayLabel: 'Which spelling?',
    sets: {
      pairs: { label: '👂 Homophone pairs', tip: 'Homophones sound the same but are spelled differently. Read the whole sentence and look at the picture.', grouped: true, clue: true,
        wrongMsg: (clue, word) => `${nopeLine('try')} ‘${word}’ fits this one: ${clue.replace('___', word.toUpperCase())} Read the sentence again. Which spelling makes sense?`,
        pairs: homoPairs(HOMO_BOOK2.filter(([ws]) => ws.length === 2)) },
      trios: { label: '⭐ Tricky trios', tip: 'to, two or too? there, their or they’re? Read the whole sentence before you choose.', grouped: true, clue: true,
        wrongMsg: (clue, word) => `${nopeLine('')} ‘${word}’ fits this one: ${clue.replace('___', word.toUpperCase())} ${TRIO_TIP[word]}`,
        pairs: TRIOS2.flatMap((ws, g) => ws.map(([w, pic, sentence]) => [gap(sentence, w), w, pic, sentence, TRIO_TIP[w], '', g])) },
    },
  };
  Y2.find((u) => u.id === 'homophones2').mats.push('jigsawhomo2');

  // ---- pronouns (2Wg.09)
  const PRON2 = [
    ['Mia found a shell', 'She', 'put it in her bucket', '‘Mia’ is a girl, so we use ‘She’.'],
    ['Grandpa planted some seeds', 'He', 'watered them every day', '‘Grandpa’ is a man, so we use ‘He’.'],
    ['The dog was hungry', 'It', 'ate all of its dinner', 'The dog is an animal (one thing), so we use ‘It’.'],
    ['Ben and Leo built a den', 'They', 'played in it all day', 'Ben and Leo are two people, so we use ‘They’.'],
    ['My sister and I baked a cake', 'We', 'shared it with our friends', '‘My sister and I’ includes me, so we use ‘We’.'],
  ];
  const AGREE2 = { am: ['I'], is: ['He', 'She', 'It'], are: ['We', 'They', 'You'] };
  const agreeMsg = { am: 'We only use ‘am’ with ‘I’: I am.', is: '‘is’ is for one person or thing: he is, she is, it is.', are: '‘are’ is for more than one, or for ‘you’: we are, they are, you are.' };
  const PRONOUNS2 = {
    id: 'pronouns2', codes: '2Wg.09', title: 'Pronouns: I, you, he, she, it, we, they', short: 'Pronouns', icon: '👥', mats: ['pronouns2'],
    teach: [
      'A <strong>pronoun</strong> takes the place of a noun, so we don’t have to keep repeating it: <em>Mia found a shell. <strong>She</strong> put it in her bucket.</em>',
      '<strong>he</strong> for a boy or man, <strong>she</strong> for a girl or woman, <strong>it</strong> for a thing or an animal, <strong>they</strong> for more than one.',
      '<strong>I</strong> and <strong>we</strong> are for me and my group. <strong>you</strong> is for the person we are talking to.',
      'The verb must <strong>agree</strong> with the pronoun: <em>I am, he is, she is, it is, we are, they are, you are.</em>',
    ],
    patterns: [
      {
        id: 'replace', name: 'Don’t repeat the noun', blurb: 'Use a pronoun in the second sentence instead of the noun.',
        slots: [
          { part: 'mainclause', label: 'first sentence', opts: PRON2.map(([s]) => o(s)) },
          { part: 'punct', opts: [o('.')] },
          { part: 'pronoun', opts: ['She', 'He', 'It', 'They', 'We'].map((p) => o(p, { note: `‘${p}’ takes the place of the noun.`, wrong: PRON2.filter((r) => r[1] !== p).map((r) => wrongIf([r[0]], r[3])) })) },
          { part: 'mainclause', label: 'rest of the sentence', opts: PRON2.map(([s, , r]) => o(r, { need: [s] })) },
          stop('The pronoun stops us repeating the noun.'),
        ],
      },
      {
        id: 'agree', name: 'Pronoun + verb that agrees', blurb: 'Choose a pronoun, then the verb that goes with it.',
        slots: [
          { part: 'pronoun', opts: each(['I', 'You', 'He', 'She', 'It', 'We', 'They']) },
          { part: 'aux', opts: Object.keys(AGREE2).map((v) => o(v, { note: agreeMsg[v], wrong: [wrongIf(Object.values(AGREE2).flat().filter((p) => !AGREE2[v].includes(p)), agreeMsg[v])] })) },
          { part: 'verb', label: '-ing verb', opts: [o('playing'), o('reading', { need: ['I', 'You', 'He', 'She', 'We', 'They'] }), o('singing', { need: ['I', 'You', 'He', 'She', 'We', 'They'] }), o('barking', { need: ['It'] }), o('sleeping')] },
          { part: 'prepphrase', label: 'more detail', opts: each(['in the garden', 'after lunch', 'on the sofa']) },
          stop('The verb agrees with the pronoun.'),
        ],
      },
    ],
  };

  // ---- quantifiers (2Wg.08)
  const QUANT2 = [
    ['Every cake on the plate had icing', 'All', 'of the cakes were sweet', 'Every single cake had icing, so use ‘All’.'],
    ['Every duck jumped into the pond', 'All', 'of the ducks got wet', 'Every single duck jumped in, so use ‘All’.'],
    ['Nearly every child put up a hand', 'Most', 'of the children knew the answer', 'Nearly every child (that’s almost all of them), so use ‘Most’.'],
    ['Nearly everyone laughed at the clown', 'Most', 'of the people liked the show', 'Nearly everyone (almost all of them), so use ‘Most’.'],
    ['A few of the pencils were broken', 'Some', 'of the pencils needed sharpening', 'Only a few, not all of them, so use ‘Some’.'],
    ['Only three birds sang in the big tree', 'Some', 'of the birds were singing', 'Only a few birds, not all of them, so use ‘Some’.'],
  ];
  const QUANTIFIERS2 = {
    id: 'quantifiers2', codes: '2Wg.08', title: 'Quantifiers: some, most, all', short: 'some, most, all', icon: '🔢', mats: ['quant2'],
    teach: [
      'A <strong>quantifier</strong> tells us <strong>how many</strong> or <strong>how much</strong>.',
      '<strong>all</strong> means every single one. <strong>most</strong> means nearly all of them. <strong>some</strong> means a few, but not all.',
      '<em>All of the ducks got wet. Most of the children knew the answer. Some of the pencils were broken.</em>',
    ],
    patterns: [{
      id: 'quant', name: 'All, most or some?', blurb: 'Read the first sentence. How many? Choose the quantifier that fits.',
      slots: [
        { part: 'mainclause', label: 'clue', opts: QUANT2.map(([s]) => o(s)) },
        { part: 'punct', opts: [o('.')] },
        { part: 'determiner', label: 'how many?', opts: ['All', 'Most', 'Some'].map((q) => o(q, { note: { All: '‘All’ means every single one.', Most: '‘Most’ means nearly all of them.', Some: '‘Some’ means a few, but not all.' }[q], wrong: QUANT2.filter((r) => r[1] !== q).map((r) => wrongIf([r[0]], r[3])) })) },
        { part: 'prepphrase', label: 'rest of the sentence', opts: merge(QUANT2.map(([s, , r]) => o(r, { need: [s] }))) },
        stop('The quantifier tells us how many.'),
      ],
    }],
  };

  // ---- comparing with -er and -est (2Wg.10)
  const CMP2 = [
    ['An elephant is', 'bigger', 'biggest', 'than a mouse', 'We are comparing two animals, so use -er: bigger.'],
    ['A cheetah is', 'faster', 'fastest', 'than a tortoise', 'We are comparing two animals, so use -er: faster.'],
    ['My brother is', 'taller', 'tallest', 'than me', 'We are comparing two people, so use -er: taller.'],
    ['Ice is', 'colder', 'coldest', 'than water', 'We are comparing two things, so use -er: colder.'],
  ];
  const SUP2 = [
    ['The giraffe is the', 'tallest', 'taller', 'animal at the zoo', 'It is the most of all the animals, so use -est: tallest.'],
    ['Today is the', 'hottest', 'hotter', 'day of the year', 'It is the most of all the days, so use -est: hottest.'],
    ['Ella is the', 'fastest', 'faster', 'runner in our class', 'She is the most of the whole class, so use -est: fastest.'],
    ['This is the', 'smallest', 'smaller', 'shell on the beach', 'It is the most of all the shells, so use -est: smallest.'],
  ];
  const cmpPattern = (id, name, blurb, rows, why) => ({
    id, name, blurb,
    slots: [
      { part: 'mainclause', label: 'start', opts: rows.map(([s]) => o(s)) },
      { part: 'adjective', opts: rows.flatMap(([s, right, wrongW, , msg]) => [o(right, { need: [s], note: why }), o(wrongW, { need: [s], ...bad(msg) })]) },
      { part: 'prepphrase', label: 'rest of the sentence', opts: rows.map(([s, , , r]) => o(r, { need: [s] })) },
      stop(why),
    ],
  });
  const COMPARE2 = {
    id: 'compare2', codes: '2Wg.10', title: 'Comparing with -er and -est', short: 'Comparing: -er, -est', icon: '📏',
    teach: [
      'Add <strong>-er</strong> to an adjective to compare <strong>two</strong> things, and use <strong>than</strong>: <em>An elephant is bigger than a mouse.</em>',
      'Add <strong>-est</strong> when something is the most of <strong>all</strong>, and use <strong>the</strong>: <em>The giraffe is the tallest animal at the zoo.</em>',
      'Watch the spelling! After a short vowel, double the last letter: big → bi<strong>gg</strong>er, hot → ho<strong>tt</strong>est.',
    ],
    patterns: [
      cmpPattern('er', 'Comparing two (-er)', 'Two things: -er + than.', CMP2, '-er compares two things.'),
      cmpPattern('est', 'The most of all (-est)', 'The most of all: the + -est.', SUP2, '-est means the most of all.'),
    ],
  };

  // ---- time openers (2Wv.03)
  const TIME2 = [
    ['Once upon a time, there was a little fox.', 'One day', 'he went for a walk in the woods', 'This is the start of the story: ‘One day’ gets it going.'],
    ['The children were playing quietly.', 'Suddenly', 'a loud bang made everyone jump', 'Something surprising happens. ‘Suddenly’ shows the surprise.'],
    ['We ate our breakfast.', 'After that', 'we walked to school', 'This happens next. ‘After that’ shows the order.'],
    ['It rained all week.', 'At last', 'the sun came out', 'We waited a long time. ‘At last’ shows that.'],
  ];
  const TIMEOPENERS2 = {
    id: 'timeopeners2', codes: '2Wv.03 · 2Rv.05', title: 'Time openers: Suddenly…, That morning…', short: 'Time openers', icon: '⏰', mats: ['timeopen2'],
    teach: [
      'Don’t start every sentence with ‘The’ or ‘I’! Start some with a <strong>time opener</strong>: <em>One day, … Suddenly, … After that, … At last, …</em>',
      'Time openers tell the reader <strong>when</strong> something happened, and help the story move along.',
      'Put a <strong>comma</strong> after the time opener.',
    ],
    patterns: [
      {
        id: 'fit', name: 'Which opener fits?', blurb: 'Read the first sentence, then choose the time opener that fits.',
        slots: [
          { part: 'mainclause', label: 'first sentence', opts: TIME2.map(([s]) => o(s)) },
          { part: 'fronted', label: 'time opener', opts: ['One day', 'Suddenly', 'After that', 'At last'].map((t) => o(t, { note: 'A time opener tells us when.', wrong: TIME2.filter((r) => r[1] !== t).map((r) => wrongIf([r[0]], r[3])) })) },
          { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma goes after the time opener.' })] },
          { part: 'mainclause', label: 'rest of the sentence', opts: TIME2.map(([s, , r]) => o(r, { need: [s] })) },
          stop('The time opener links the two sentences.'),
        ],
      },
      {
        id: 'own', name: 'My own time opener', blurb: 'Choose any time opener to start the sentence.',
        slots: [
          { part: 'fronted', label: 'time opener', opts: each(['That morning', 'Later', 'Early one morning', 'The next day', 'Then']) },
          { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma goes after the time opener.' })] },
          { part: 'mainclause', opts: each(['we went to the park', 'it started to snow', 'Grandma came to visit', 'the puppy ran away']) },
          stop('Starting with a time opener makes your writing more interesting.'),
        ],
      },
    ],
  };

  // ---- irregular plurals (2Ww.04)
  const PLUR2 = [
    ['The cat chased three', 'mice', 'mouses', 'around the barn', 'mouse', '🐭'],
    ['The farmer has ten', 'sheep', 'sheeps', 'in the field', 'sheep', '🐑'],
    ['The', 'children', 'childs', 'played in the park', 'child', '🧒'],
    ['I brush my', 'teeth', 'tooths', 'every morning', 'tooth', '🦷'],
    ['My', 'feet', 'foots', 'were cold and wet', 'foot', '🦶'],
    ['Two', 'men', 'mans', 'carried the heavy box', 'man', '👨'],
    ['Three', 'women', 'womans', 'sang in the choir', 'woman', '👩'],
    ['Lots of', 'people', 'peoples', 'came to the fair', 'person', '🧑‍🤝‍🧑'],
  ];
  const plural2Why = (r) => r[4] === r[1] ? `‘${r[1]}’ stays the same for more than one: one ${r[4]}, two ${r[1]}.` : `We don’t add -s to ‘${r[4]}’. The word changes: one ${r[4]}, two ${r[1]}.`;
  const PLURALS2 = {
    id: 'plurals2', codes: '2Ww.04', title: 'Irregular plurals: mice, sheep, children', short: 'Irregular plurals', icon: '🐭', mats: ['plurals2'],
    teach: [
      'Most nouns add <strong>-s</strong> for more than one: one cat, two cat<strong>s</strong>.',
      'Some nouns <strong>change</strong> instead: one mouse → two <strong>mice</strong>, one child → two <strong>children</strong>, one tooth → two <strong>teeth</strong>.',
      'Some stay <strong>the same</strong>: one sheep → two <strong>sheep</strong>.',
    ],
    patterns: [{
      id: 'plural', name: 'More than one', blurb: 'Choose the right word for more than one.',
      slots: [
        { part: 'mainclause', label: 'start', opts: PLUR2.map(([s]) => o(s)) },
        { part: 'noun', label: 'more than one', opts: PLUR2.flatMap((r) => [o(r[1], { need: [r[0]], emoji: r[5], note: plural2Why(r) }), o(r[2], { need: [r[0]], ...bad(plural2Why(r)) })]) },
        { part: 'prepphrase', label: 'rest of the sentence', opts: PLUR2.map(([s, , , r]) => o(r, { need: [s] })) },
        stop('Some nouns don’t just add -s for more than one.'),
      ],
    }],
  };

  // ---- prefixes and suffixes (2Ww.06)
  const AFF2 = [
    ['I was', 'unhappy', 'adjective', 'when it rained', 'dishappy', '‘un-’ means not: not happy = unhappy.'],
    ['My little brother', 'dislikes', 'verb', 'carrots', 'unlikes', 'With ‘like’, we use dis-: dislike.'],
    ['Our', 'teacher', 'noun', 'read us a story', 'teachful', 'Add -er to make the person who does it: teach → teacher.'],
    ['That was the', 'longest', 'adjective', 'day ever', 'longful', 'Add -est to mean the most: long → longest.'],
    ['Thank you for being so', 'helpful', 'adjective', 'today', 'helply', 'Add -ful to mean full of help: helpful.'],
    ['The tortoise walked', 'slowly', 'adverb', 'to the finish line', 'slowful', 'Add -ly to say how something was done: slow → slowly.'],
  ];
  const AFFIX2 = {
    'un-': ['means ‘not’', 'I was unhappy when it rained.', 'unhappy'],
    'dis-': ['means ‘not’ or ‘the opposite’', 'My little brother dislikes carrots.', 'dislikes'],
    '-er': ['a person who does it, or ‘more’', 'Our teacher read us a story.', 'teacher'],
    '-est': ['means ‘the most’', 'That was the longest day ever.', 'longest'],
    '-ful': ['means ‘full of’', 'Thank you for being so helpful.', 'helpful'],
    '-ly': ['tells us how', 'The tortoise walked slowly to the finish line.', 'slowly'],
  };
  const AFFIXES2 = {
    id: 'affixes2', codes: '2Ww.06 · 2Rw.03', title: 'Prefixes and suffixes: un-, dis-, -er, -est, -ful, -ly', short: 'Prefixes and suffixes', icon: '🧩', mats: ['affixes2'],
    teach: [
      'A <strong>prefix</strong> goes at the <strong>start</strong> of a word: <strong>un-</strong> and <strong>dis-</strong> mean ‘not’ (unhappy, dislike).',
      'A <strong>suffix</strong> goes at the <strong>end</strong> of a word: <strong>-er</strong> (teacher, faster), <strong>-est</strong> (longest), <strong>-ful</strong> (helpful), <strong>-ly</strong> (slowly).',
      'The root word usually stays the same: help + ful = help<strong>ful</strong>.',
    ],
    patterns: [{
      id: 'affix', name: 'Choose the right word', blurb: 'Which prefix or suffix makes the right word?',
      slots: [
        { part: 'mainclause', label: 'start', opts: AFF2.map(([s]) => o(s)) },
        { part: 'noun', label: 'word', opts: AFF2.flatMap(([s, right, part, , wrongW, why]) => [o(right, { need: [s], part, note: 'That’s the right prefix or suffix!' }), o(wrongW, { need: [s], part, ...bad(why) })]) },
        { part: 'prepphrase', label: 'rest of the sentence', opts: AFF2.map(([s, , , r]) => o(r, { need: [s] })) },
        stop('Prefixes and suffixes change what a word means.'),
      ],
    }],
  };

  // ---- simple speech (2Wg.03)
  const SPEECH2 = [['Can I play too', '?', 'question'], ['Where is my teddy', '?', 'question'], ['Look out', '!', 'exclaim'], ['I like your hat', ',', 'statement'], ['It is time for lunch', ',', 'statement']];
  const sp2 = (k) => SPEECH2.filter((s) => s[2] === k).map((s) => s[0]);
  const SPEECH2_UNIT = {
    id: 'speech2', codes: '2Wg.03 · 2Rg.01', title: 'Speech marks: who said it?', short: 'Speech marks', icon: '💬',
    teach: [
      '<strong>Speech marks</strong> go around the <strong>words someone says</strong>: <em>“I like your hat,” said Sam.</em>',
      'The punctuation at the end of the spoken words goes <strong>inside</strong> the speech marks: a comma, a question mark <strong>?</strong> or an exclamation mark <strong>!</strong>',
      'Use <strong>asked</strong> for a question and <strong>shouted</strong> for something loud.',
      'Start a <strong>new line</strong> each time a different person speaks.',
    ],
    patterns: [{
      id: 'said', name: 'Speech marks', blurb: 'Put the spoken words inside speech marks, then say who said it.',
      slots: [
        { part: 'punct', label: 'open', opts: [o('“', { note: 'Open the speech marks before the spoken words.' })] },
        { part: 'speech', opts: SPEECH2.map(([w]) => o(w)) },
        { part: 'punct', label: 'end of speech', opts: [
          o('?', { wrong: [wrongIf(sp2('statement').concat(sp2('exclaim')), 'This isn’t a question.')], note: 'A question mark goes inside the speech marks.' }),
          o('!', { wrong: [wrongIf(sp2('question'), 'This is a question, so it needs a question mark.'), wrongIf(sp2('statement'), 'This is said calmly. End the speech with a comma.')], note: 'An exclamation mark shows it was said loudly.' }),
          o(',', { wrong: [wrongIf(sp2('question'), 'This is a question, so it needs a question mark.'), wrongIf(sp2('exclaim'), 'This is shouted. It needs an exclamation mark.')], note: 'The sentence carries on, so the speech ends with a comma.' }),
        ] },
        { part: 'punct', label: 'close', opts: [o('”', { note: 'Close the speech marks after the punctuation.' })] },
        { part: 'verb', label: 'speech verb', opts: [
          o('asked', { wrong: [wrongIf(sp2('statement').concat(sp2('exclaim')), '‘asked’ is for questions.')] }),
          o('shouted', { wrong: [wrongIf(sp2('question').concat(sp2('statement')), '‘shouted’ is for loud words that end with !')] }),
          o('said', { wrong: [wrongIf(sp2('question'), 'This is a question. Use ‘asked’.')] })] },
        { part: 'propernoun', label: 'who said it', opts: [o('Sam'), o('Mum', { part: 'noun' }), o('the teacher', { part: 'nounphrase' })] },
        stop('The whole sentence ends with a full stop.'),
      ],
    }],
  };

  // ---- beginning, middle and end (2Ws.01)
  const STORIES2 = [['the three bears went for a walk', 'Goldilocks ate their porridge', 'the bears found Goldilocks asleep'],
    ['we planted a seed in a pot', 'we watered it every day', 'a tall sunflower grew'],
    ['I woke up and got dressed', 'I ate my breakfast', 'I walked to school']];
  const SEQUENCE2 = {
    id: 'sequence2', codes: '2Ws.01 · 2Rs.01', title: 'Beginning, middle and end', short: 'Beginning, middle, end', icon: '🔢',
    teach: [
      'A story has a <strong>beginning</strong>, a <strong>middle</strong> and an <strong>end</strong>.',
      'Use <strong>time words</strong> to show the order: <em>First, … Next, … Then, … Finally, …</em>',
      'Put a <strong>comma</strong> after the time word.',
    ],
    patterns: [{
      id: 'order', name: 'Beginning, middle, end', blurb: 'Three sentences in the right order, with time words.',
      slots: [
        { part: 'linker', label: 'beginning', opts: [o('First'), o('One day'), o('Finally', bad('‘Finally’ is for the end. How does it begin?'))] },
        { part: 'punct', label: 'comma', opts: [o(',')] },
        { part: 'mainclause', label: 'beginning', opts: STORIES2.map(([a]) => o(a)) },
        { part: 'punct', opts: [o('.')] },
        { part: 'linker', label: 'middle', opts: [o('Next'), o('Then'), o('First', bad('We have already started. Use Next or Then.'))] },
        { part: 'punct', label: 'comma', opts: [o(',')] },
        { part: 'mainclause', label: 'middle', opts: STORIES2.flatMap(([a, b, c]) => [o(b, { need: [a] }), o(c, { need: [a], ...bad('That happens at the end. What happens next?') })]) },
        { part: 'punct', opts: [o('.')] },
        { part: 'linker', label: 'end', opts: [o('Finally'), o('In the end'), o('Next', bad('This is the last thing that happens. Use Finally or In the end.'))] },
        { part: 'punct', label: 'comma', opts: [o(',')] },
        { part: 'mainclause', label: 'end', opts: STORIES2.map(([, b, c]) => o(c, { need: [b] })) },
        stop('The story has a beginning, a middle and an end.'),
      ],
    }],
  };

  // ---- Year 2 word mats
  MATS.pronouns2 = {
    title: '👥 Pronouns', intro: 'Pronouns take the place of nouns, so we don’t keep repeating them. Tap a picture card to see how it works.',
    // [pronoun, picture, who it is about, colour, group, the noun it replaces (or ''), first sentence (or ''), pronoun sentence, build pattern]
    pcards: [
      ['I', '🙋', 'me: the person talking', '#7048E8', 'Talking about me', '', '', 'I am reading a book.', 'agree'],
      ['we', '🙋‍♀️🙋‍♂️', 'me and other people', '#5F3DC4', 'Talking about me', 'My sister and I', 'My sister and I baked a cake.', 'We shared it with our friends.', 'replace'],
      ['you', '👉🧒', 'the person I’m talking to', '#1971C2', 'Talking to someone', '', '', 'You are my best friend.', 'agree'],
      ['he', '👴', 'a boy or a man', '#E8590C', 'Talking about others', 'Grandpa', 'Grandpa planted some seeds.', 'He watered them every day.', 'replace'],
      ['she', '👧', 'a girl or a woman', '#C2255C', 'Talking about others', 'Mia', 'Mia found a shell.', 'She put it in her bucket.', 'replace'],
      ['it', '🐶', 'a thing or an animal', '#2B8A3E', 'Talking about others', 'The dog', 'The dog was hungry.', 'It ate all of its dinner.', 'replace'],
      ['they', '👦👦', 'more than one', '#B35C00', 'Talking about others', 'Ben and Leo', 'Ben and Leo built a den.', 'They played in it all day.', 'replace'],
    ],
  };
  MATS.quant2 = {
    title: '🔢 some, most, all', intro: 'Quantifiers tell us how many. Tap a card to see it in a picture, then play the How many? game.',
    build: 'quant',
    // [quantifier, colour, meaning, how many of 10 on the card, scene picture, sentence, 'out of 10' caption]
    qcards: [
      ['All', '#2B8A3E', 'every single one', 10, '🦆', 'All of the ducks got wet.', 'all 10 ducks got wet: every single one'],
      ['Most', '#1971C2', 'nearly all of them', 8, '🙋', 'Most of the children knew the answer.', '8 out of 10 children knew the answer: nearly all of them'],
      ['Some', '#C2255C', 'a few, but not all', 3, '✏️', 'Some of the pencils were broken.', '3 out of 10 pencils were broken: a few, but not all'],
    ],
    // How many? game: [picture, the noun, rest of the sentence]
    quiz: [['🧁', 'cakes', 'have icing'], ['🐸', 'frogs', 'are jumping'], ['🍎', 'apples', 'are red'], ['🌻', 'flowers', 'are open'], ['🐟', 'fish', 'are swimming'],
      ['🎈', 'balloons', 'have popped'], ['⭐', 'stars', 'are shining'], ['🐞', 'ladybirds', 'are flying']],
  };
  MATS.timeopen2 = {
    title: '⏰ Time openers', intro: 'Start a sentence with a time opener. Tap one to see it in a sentence.',
    types: {
      start: { label: 'Starting', does: 'gets the story going', colour: '#237032', soft: '#EBFBEE', words: ['One day', 'Once upon a time', 'Early one morning', 'That morning'] },
      next: { label: 'What happened next', does: 'moves the story on', colour: '#1971C2', soft: '#E7F5FF', words: ['Then', 'Next', 'After that', 'Later'] },
      surprise: { label: 'A surprise', does: 'shows something unexpected', colour: '#C92A2A', soft: '#FFF5F5', words: ['Suddenly', 'All of a sudden'] },
      end: { label: 'The end', does: 'shows the story is ending', colour: '#6741D9', soft: '#F3F0FF', words: ['At last', 'Finally', 'In the end'] },
    },
    order: ['start', 'next', 'surprise', 'end'],
    example: (w) => ({ 'One day': 'One day, a little fox went for a walk.', 'Once upon a time': 'Once upon a time, there was a brave princess.', 'Early one morning': 'Early one morning, the farmer fed the hens.', 'That morning': 'That morning, it was snowing.', Then: 'Then, we had a picnic.', Next: 'Next, we went on the swings.', 'After that': 'After that, we walked home.', Later: 'Later, Grandma came to visit.', Suddenly: 'Suddenly, a loud bang made everyone jump.', 'All of a sudden': 'All of a sudden, the lights went out.', 'At last': 'At last, the sun came out.', Finally: 'Finally, we went to bed.', 'In the end': 'In the end, everyone was happy.' })[w] || '',
    patternId: (k) => (k === 'start' || k === 'next' ? 'own' : 'fit'), what: () => 'a time opener', buildWith: () => 'a time opener',
  };
  MATS.plurals2 = {
    title: '🐭 Irregular plurals', intro: 'These nouns don’t just add -s for more than one. Tap a card to see it in a sentence.',
    types: Object.fromEntries(PLUR2.map((r) => [r[1], { label: `${r[5]} ${r[1]}`, does: `one ${r[4]} → two ${r[1]}`, colour: '#C2255C', soft: '#FFF0F6', words: [r[1]] }])),
    order: PLUR2.map((r) => r[1]), cards: true, cardCols: 5,
    example: (w) => { const r = PLUR2.find((x) => x[1] === w); return r ? `${r[0]} ${w} ${r[3]}.` : ''; },
    patternId: () => 'plural', what: () => 'an irregular plural', wordDoes: (w) => { const r = PLUR2.find((x) => x[1] === w); return r[4] === w ? `stays the same: one ${r[4]}, two ${w}` : `is more than one ${r[4]}, not ‘${r[2]}’`; },
    buildWith: () => 'irregular plurals',
  };
  MATS.affixes2 = {
    title: '🧩 Prefixes and suffixes', intro: 'Tap a card to see the prefix or suffix in a word.',
    types: Object.fromEntries(Object.entries(AFFIX2).map(([a, [does]]) => [a, { label: a, does, colour: a.startsWith('-') ? '#237032' : '#1971C2', soft: a.startsWith('-') ? '#EBFBEE' : '#E7F5FF', words: [a] }])),
    order: Object.keys(AFFIX2), cards: true,
    example: (w) => (AFFIX2[w] || [])[1] || '', highlight: (w) => (AFFIX2[w] || [])[2] || w,
    patternId: () => 'affix', what: (l, w) => (w.startsWith('-') ? 'a suffix' : 'a prefix'), wordDoes: (w) => AFFIX2[w][0], buildWith: () => 'prefixes and suffixes',
  };

  // plurals jigsaw: [one, more than one, picture, sentence, rule, made-up plural ('' = none)]
  const PLURJ_IRR = PLUR2.map((r) => [r[4], r[1], r[5], `${r[0]} ${r[1]} ${r[3]}.`, r[4] === r[1] ? 'It stays the same!' : 'The word changes!', r[2]])
    .concat([['goose', 'geese', '🪿', 'Five geese flew over the lake.', 'The word changes!', 'gooses'], ['fish', 'fish', '🐟', 'We saw lots of fish in the pond.', 'It stays the same!', '']]);
  const S2 = 'Just add -s.', ES2 = 'It ends in s, x, sh or ch, so add -es.';
  const PLURJ_REG = [
    ['cat', 'cats', '🐱', 'Two cats sat on the wall.', S2, 'cates'], ['dog', 'dogs', '🐶', 'The dogs barked at the postman.', S2, 'doges'],
    ['book', 'books', '📚', 'I read three books on holiday.', S2, 'bookes'], ['tree', 'trees', '🌳', 'The trees grew tall.', S2, 'treees'],
    ['bird', 'birds', '🐦', 'The birds sang in the morning.', S2, 'birdes'], ['apple', 'apples', '🍎', 'Mum bought six apples.', S2, 'appleses'],
    ['box', 'boxes', '📦', 'We packed our toys in boxes.', ES2, 'boxs'], ['bus', 'buses', '🚌', 'Two buses stopped outside school.', ES2, 'buss'],
    ['fox', 'foxes', '🦊', 'Three foxes ran across the field.', ES2, 'foxs'], ['dish', 'dishes', '🍽️', 'I helped wash the dishes.', ES2, 'dishs'],
    ['brush', 'brushes', '🖌️', 'We cleaned the paint brushes.', ES2, 'brushs'], ['watch', 'watches', '⌚', 'The shop sells watches.', ES2, 'watchs'],
  ];
  MATS.jigsawplur2 = {
    title: '🧩 Plural jigsaws', intro: 'One or more than one?',
    jigsaw: true, build: 'plural', buildLabel: '🧱 Build a sentence with a plural', slotWord: 'plural', trayLabel: 'More than one:',
    sets: {
      irr: { label: '🐭 Irregular plurals', tip: 'These don’t just add -s. Some change (mouse → mice) and some stay the same (sheep → sheep).',
        wrongMsg: (one, many) => `${nopeLine('try')} ‘${many}’ is more than one ${one}. Try again.`, pairs: PLURJ_IRR },
      reg: { label: '➕ Add -s or -es', tip: 'Most nouns just add -s (cat → cats). If it ends in s, x, sh or ch, add -es (box → boxes).',
        wrongMsg: (one, many) => `${nopeLine('look')} ‘${many}’ is more than one ${one}. Look at the start of the word.`, pairs: PLURJ_REG },
      tricks: { label: '🕵️ Spot the tricksters', tip: 'Two pieces are tricksters: made-up plurals like ‘mouses’ or ‘boxs’. Match the real ones and keep the tricksters in the tray.', decoys: true,
        wrongMsg: (one, many) => `${nopeLine('try')} ‘${many}’ is more than one ${one}. Try again.`,
        trickMsg: (fake, real) => `‘${fake}’ is a trickster. It isn’t a real word. More than one ${real[0]} is ‘${real[1]}’. Keep the tricksters in the tray.`,
        mix: ['irr', 'reg'] },
    },
  };
  PLURALS2.mats = PLURALS2.mats.concat('jigsawplur2');

  // prefixes and suffixes jigsaw: [meaning, word, picture, sentence, rule, made-up trickster ('' = none)]
  const UN = 'un- means not.', DIS = 'dis- means not, or the opposite.', FUL = '-ful means full of, and it has only one l!', LY = '-ly tells us how something is done.',
    ER_P = '-er can mean someone who does it.', ER_M = '-er means more.', EST = '-est means the most.';
  const AFFJ_PRE = [
    ['not happy', 'unhappy', '😞', 'I was unhappy when it rained.', UN, 'dishappy'], ['not kind', 'unkind', '😠', 'It is unkind to leave people out.', UN, 'diskind'],
    ['not well', 'unwell', '🤒', 'Sam stayed at home because he was unwell.', UN, 'diswell'], ['not tidy', 'untidy', '🧦', 'My bedroom is very untidy.', UN, 'distidy'],
    ['the opposite of lock', 'unlock', '🔓', 'Use the key to unlock the door.', UN, 'dislock'], ['the opposite of like', 'dislike', '🥦', 'I dislike broccoli.', DIS, ''],
    ['the opposite of agree', 'disagree', '🙅', 'We disagree about which game to play.', DIS, 'unagree'], ['the opposite of appear', 'disappear', '🎩', 'The magician made the rabbit disappear.', DIS, 'unappear'],
    ['not honest', 'dishonest', '🤥', 'It is dishonest to tell lies.', DIS, 'unhonest'], ['the opposite of obey', 'disobey', '🚫', 'The puppy likes to disobey the rules.', DIS, 'unobey'],
  ];
  const AFFJ_SUF = [
    ['full of help', 'helpful', '🤝', 'Thank you for being so helpful.', FUL, 'helpfull'], ['full of colour', 'colourful', '🌈', 'We painted a colourful rainbow.', FUL, 'colourfull'],
    ['full of care', 'careful', '⚠️', 'Be careful when you cross the road.', FUL, 'carefull'], ['full of joy', 'joyful', '😄', 'Everyone sang a joyful song.', FUL, 'joyfull'],
    ['in a slow way', 'slowly', '🐢', 'The tortoise walked slowly to the finish line.', LY, 'slowley'], ['in a quick way', 'quickly', '🐇', 'The rabbit ran quickly into its burrow.', LY, 'quickley'],
    ['in a loud way', 'loudly', '📢', 'The crowd cheered loudly.', LY, 'loudley'], ['in a sad way', 'sadly', '😢', 'The puppy looked sadly at its empty bowl.', LY, 'sadley'],
  ];
  const AFFJ_ER = [
    ['someone who teaches', 'teacher', '🧑‍🏫', 'Our teacher read us a story.', ER_P, 'teachor'], ['someone who paints', 'painter', '🎨', 'The painter painted the fence.', ER_P, 'paintor'],
    ['someone who farms', 'farmer', '🧑‍🌾', 'The farmer fed the sheep.', ER_P, 'farmor'], ['someone who bakes', 'baker', '🧁', 'The baker made fresh bread.', ER_P, 'bakeer'],
    ['more fast', 'faster', '🐇', 'A rabbit is faster than a tortoise.', ER_M, 'fastor'], ['most fast', 'fastest', '🐆', 'The cheetah is the fastest animal.', EST, 'fastist'],
    ['more tall', 'taller', '📏', 'My brother is taller than me.', ER_M, 'tallor'], ['most tall', 'tallest', '🦒', 'The giraffe is the tallest animal at the zoo.', EST, 'tallist'],
  ];
  MATS.jigsawaff2 = {
    title: '🧩 Prefix and suffix jigsaws', intro: 'What does it mean? Match each meaning to the word with the right prefix or suffix.',
    jigsaw: true, build: 'affix', buildLabel: '🧱 Build a sentence', slotWord: 'word', trayLabel: 'Words:',
    sets: {
      pre: { label: '⬅️ un- and dis-', tip: 'A prefix goes at the start. un- means not (unhappy). dis- means not, or the opposite (disagree).',
        wrongMsg: (meaning, word) => `${nopeLine('look')} ‘${word}’ means ‘${meaning}’. Look at the prefix at the start.`, pairs: AFFJ_PRE },
      suf: { label: '➡️ -ful and -ly', tip: 'A suffix goes at the end. -ful means full of (helpful). -ly tells us how (slowly).',
        wrongMsg: (meaning, word) => `${nopeLine('look')} ‘${word}’ means ‘${meaning}’. Look at the suffix at the end.`, pairs: AFFJ_SUF },
      er: { label: '📏 -er and -est', tip: '-er can mean someone who does it (teacher) or more (faster). -est means the most (fastest).',
        wrongMsg: (meaning, word) => `${nopeLine('look')} ‘${word}’ means ‘${meaning}’. Look at the suffix at the end.`, pairs: AFFJ_ER },
      tricks: { label: '🕵️ Spot the tricksters', tip: 'Two pieces are tricksters: made-up words like ‘unagree’ or ‘helpfull’. Match the real ones and keep the tricksters in the tray.', decoys: true,
        wrongMsg: (meaning, word) => `${nopeLine('try')} ‘${word}’ means ‘${meaning}’. Try again.`,
        trickMsg: (fake, real) => `‘${fake}’ is a trickster. It isn’t a real word. The word for ‘${real[0]}’ is ‘${real[1]}’. ${real[4]}`,
        mix: ['pre', 'suf', 'er'] },
    },
  };
  AFFIXES2.mats = AFFIXES2.mats.concat('jigsawaff2');

  // time opener jigsaw: four-part mini stories, one opener of each kind, kept in story order
  const TO_RULE = { start: 'starts a story.', next: 'tells us what happened next.', surprise: 'shows a surprise!', end: 'shows the story is ending.' };
  const TO_KIND = { start: 'the beginning', next: 'what happens next', surprise: 'a surprise', end: 'the end' };
  const TIME_STORIES = [
    [['Once upon a time', 'start', 'there was a little fox who lived in the woods.', '🦊'], ['Then', 'next', 'he went to look for some berries.', '🫐'], ['Suddenly', 'surprise', 'a big brown bear jumped out!', '🐻'], ['At last', 'end', 'the fox got home safely.', '🏡']],
    [['One sunny morning', 'start', 'we packed a picnic.', '🧺'], ['Next', 'next', 'we walked to the park.', '🌳'], ['All of a sudden', 'surprise', 'it started to pour with rain!', '🌧️'], ['In the end', 'end', 'we had our picnic indoors.', '🏠']],
    [['Long ago', 'start', 'a dragon lived in a dark cave.', '🐉'], ['Later', 'next', 'he flew over the sleepy village.', '🏘️'], ['Suddenly', 'surprise', 'a brave knight rode up the hill!', '🛡️'], ['Finally', 'end', 'the dragon and the knight became friends.', '🤝']],
    [['One day', 'start', 'Ella planted a tiny seed.', '🌱'], ['Then', 'next', 'she watered it every day.', '💧'], ['Suddenly', 'surprise', 'a big green shoot popped up!', '🌿'], ['At last', 'end', 'a beautiful sunflower grew.', '🌻']],
    [['Early one morning', 'start', 'Sam could not find his teddy.', '🧸'], ['Next', 'next', 'he looked under his bed.', '🛏️'], ['All of a sudden', 'surprise', 'he heard a funny squeak!', '🐭'], ['In the end', 'end', 'he found Teddy in the toy box.', '📦']],
    [['One windy day', 'start', 'Mia flew her new kite.', '🪁'], ['After that', 'next', 'she ran to the top of the hill.', '⛰️'], ['Suddenly', 'surprise', 'the string snapped!', '✂️'], ['Finally', 'end', 'Dad found the kite in a tree.', '🌳']],
  ];
  const TIME_KIND = {};
  TIME_STORIES.flat().forEach(([w, k]) => { TIME_KIND[w] = k; });
  MATS.jigsawtime2 = {
    title: '🧩 Story opener jigsaws', intro: 'Put the right time opener at the start of each part of the story.',
    jigsaw: true, build: 'fit', buildLabel: '🧱 Build a sentence with a time opener', slotWord: 'time opener', trayLabel: 'Time openers:',
    sets: {
      stories: { label: '📖 Story jigsaws', tip: 'Read the story from the top. Which opener starts a story? Which one shows a surprise? Which one ends it?', grouped: true, ordered: true, clue: true,
        wrongMsg: (clue, word, gapPair) => `${nopeLine('')} ‘${word}’ ${TO_RULE[TIME_KIND[word]]} This part of the story is ${TO_KIND[TIME_KIND[gapPair[1]]]}.`,
        pairs: TIME_STORIES.flatMap((story, g) => story.map(([w, kind, rest, pic]) => [`___, ${rest}`, w, pic, `${w}, ${rest}`, `‘${w}’ ${TO_RULE[kind]}`, '', g])) },
    },
  };
  TIMEOPENERS2.mats = TIMEOPENERS2.mats.concat('jigsawtime2');

  Y2.push(PRONOUNS2, QUANTIFIERS2, COMPARE2, TIMEOPENERS2, SPEECH2_UNIT, SEQUENCE2, PLURALS2, AFFIXES2);

  Y5.push(Object.assign({}, ADVNP_UNIT, { codes: '5Wv.03' }));
  Y6.push(Object.assign({}, ADVNP_UNIT, { codes: '6Wv.04' }));

  // simple, compound and complex sentences are taught in Years 4 and 5 too
  const EFFECT6 = Y6.find((u) => u.id === 'effect');
  Y5.push(Object.assign({}, EFFECT6, { codes: '5Wg.04', title: 'Simple, compound and complex sentences' }));
  Y4.push(Object.assign({}, EFFECT6, { codes: '4Wg.05', title: 'Simple, compound and complex sentences' }));
  // direct speech with SEAT for Year 4, just before playscripts
  Y4.splice(Y4.findIndex((u) => u.id === 'playscript'), 0, {
    id: 'speech', codes: '4Wg.04', title: 'Direct speech and SEAT', short: 'Direct speech', icon: '💬', mats: ['seat'],
    teach: [
      '<strong>Direct speech</strong> shows the exact words someone says, inside <strong>inverted commas</strong> (speech marks).',
      'The punctuation at the end of the speech (a comma, question mark or exclamation mark) goes <strong>inside</strong> the inverted commas: <em>“Are you lost?” questioned the elderly woman.</em>',
      'If the speech comes first and the sentence carries on, use a comma instead of a full stop: <em>“Come closer, my dears,” whispered the old woman.</em>',
      'If who is speaking comes first, put a comma before the speech: <em>The captain asked, “Where is the map?”</em>',
      'Swap ‘said’ for a speech verb that shows what the character is like: <em>whispered, cackled, stammered, pleaded</em>.',
      '<strong>Characterise</strong> your speech with <strong>SEAT</strong>: Speech, Emotion, Action, Thoughts. Start with S and E, then try adding A and T. Use it sparingly!',
    ],
    patterns: DIRECT6.patterns.slice(0, 2).concat(SEAT_PATTERNS),
    changes: [SEAT_CHANGE].concat(DIRECT6.changes.filter((c) => c !== SEAT_CHANGE).slice(0, 2)),
  });

  // ------------------------------------------------------------------ Year 3
  const Y4_LISTS = Y4.find((u) => u.id === 'lists4');
  const Y4_SCRIPT = Y4.find((u) => u.id === 'playscript');
  const Y3 = [
    {
      id: 'types3', codes: '3Wg.01 · 3Wg.04', title: 'The four sentence types', short: 'Sentence types', icon: '❓', mats: ['sentencetypes3'],
      teach: [
        'There are <strong>four types of sentence</strong>. Each one has a different job.',
        'A <strong>statement</strong> gives a simple piece of information. It almost always ends with a <strong>full stop</strong>: <em>Michelle’s stepdad works at the local butcher’s shop.</em>',
        'A <strong>question</strong> asks for information. It often begins with a <strong>question word</strong> (what, where, when, who, why, how) and always ends with a <strong>question mark</strong>: <em>What is the name of a baby goat?</em>',
        'A <strong>command</strong> tells someone to do something. It has an <strong>imperative verb</strong> at the start of the main clause and usually ends with a full stop: <em>Mix the eggs with the flour.</em>',
        'An <strong>exclamation</strong> shows surprise or wonder. It begins with <strong>What</strong> or <strong>How</strong>, contains a <strong>verb</strong> and ends with an <strong>exclamation mark</strong>: <em>What a generous friend you are!</em>',
        '<strong>Remember:</strong> an exclamation mark used for effect (<em>Stop right there!</em>) doesn’t turn a statement or command into an exclamation sentence.',
        'Questions and exclamations can both begin with <em>What</em> or <em>How</em>. To tell the difference, look at the end punctuation and think: <strong>does it need an answer?</strong>',
      ],
      patterns: [
        {
          id: 'statement', name: 'Statement', blurb: 'A statement gives a simple piece of information.',
          slots: [
            { part: 'subject', opts: STATEMENTS3.map(([s]) => o(s, s === 'Penguins' ? { part: 'noun' } : {})) },
            { part: 'mainclause', label: 'information', opts: STATEMENTS3.map(([s, r]) => o(r, { need: [s], part: 'prepphrase' })) },
            { part: 'punct', opts: [
              o('.', { note: 'A statement almost always ends with a full stop.' }),
              o('!', { note: 'An exclamation mark can add effect, but this is still a statement, not an exclamation sentence.' }),
              o('?', bad('This sentence gives information. It doesn’t ask anything. Use a full stop.')),
            ] },
          ],
        },
        {
          id: 'question', name: 'Question', blurb: 'Start with a question word and end with a question mark.',
          slots: [
            { part: 'qword', opts: QUESTIONS3.map(([q]) => o(q)) },
            { part: 'mainclause', label: 'rest of the question', opts: QUESTIONS3.map(([q, r]) => o(r, { need: [q] })) },
            { part: 'punct', opts: [o('?', { note: 'A question always ends with a question mark.' }), o('.', bad('This sentence asks something: it needs a question mark.')), o('!', bad('This sentence asks something and needs an answer. Use a question mark.'))] },
          ],
        },
        {
          id: 'command', name: 'Command', blurb: 'Start with an imperative verb.',
          slots: [
            { part: 'verb', label: 'imperative verb', opts: COMMANDS3.map(([v]) => o(v, { note: `‘${v}’ is an imperative verb. It tells someone what to do.` })) },
            { part: 'mainclause', label: 'rest of the command', opts: COMMANDS3.map(([v, r]) => o(r, { need: [v] })) },
            { part: 'punct', opts: [o('.', { note: 'Commands usually end with a full stop.' }), o('!', { note: 'An exclamation mark makes the command sound urgent. It is still a command.' }), o('?', bad('A command tells someone to do something. It isn’t a question.'))] },
          ],
        },
        {
          id: 'commandfa', name: 'Command with a fronted adverbial', blurb: 'The imperative verb comes after the comma.',
          slots: [
            { part: 'fronted', label: 'when', opts: COMMANDS_FA3.map(([f]) => o(f, { part: 'subclause' })) },
            { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma comes after the fronted adverbial.' })] },
            { part: 'verb', label: 'imperative verb', opts: COMMANDS_FA3.map(([f, v]) => o(v, { need: [f], note: 'The imperative verb comes straight after the comma.' })) },
            { part: 'mainclause', label: 'rest of the command', opts: COMMANDS_FA3.map(([f, , r]) => o(r, { need: [f] })) },
            stop('A command with a fronted adverbial.'),
          ],
        },
        {
          id: 'exclaim', name: 'Exclamation', blurb: 'Begin with What or How, include a verb, end with an exclamation mark.',
          slots: [
            { part: 'starter', label: 'What or How', opts: [o('What', { note: '‘What’ is followed by a noun phrase: What a generous friend…' }), o('How', { note: '‘How’ is followed by an adjective: How annoying…' })] },
            { part: 'mainclause', label: 'the rest', opts: EXCLAIM3.flatMap(([w, list]) => list.map((r) => o(r, { need: [w] }))) },
            { part: 'punct', opts: [
              o('!', { note: 'An exclamation sentence ends with an exclamation mark.' }),
              o('?', bad('It begins with What or How, but it doesn’t need an answer. It’s an exclamation. Use an exclamation mark.')),
              o('.', bad('This shows surprise or wonder. It’s an exclamation, so use an exclamation mark.')),
            ] },
          ],
        },
        {
          id: 'which', name: 'Which type? Which mark?', blurb: 'Read the sentence. What type is it? Choose the right end mark.',
          slots: [
            { part: 'mainclause', label: 'sentence', opts: STYPES3.map(([s]) => o(s)) },
            { part: 'punct', label: 'end mark', opts: [
              o('.', { wrong: [wrongIf(st3('question'), 'This sentence asks something and needs an answer. It’s a question, so use a question mark.'), wrongIf(st3('exclaim'), 'This begins with What or How and shows surprise. It’s an exclamation, so use an exclamation mark.')], note: 'A full stop ends a statement or a command.' }),
              o('?', { wrong: [wrongIf(st3('statement'), 'This sentence gives information. It’s a statement, so it ends with a full stop.'), wrongIf(st3('command'), 'This sentence tells someone what to do. It’s a command, so it ends with a full stop.'), wrongIf(st3('exclaim'), 'It begins with What or How, but does it need an answer? No, it’s an exclamation. Use an exclamation mark.')], note: 'It needs an answer. It’s a question.' }),
              o('!', { wrong: [wrongIf(st3('statement'), 'This sentence just gives information. It’s a statement, so a full stop is best.'), wrongIf(st3('question'), 'This sentence needs an answer. It’s a question, so use a question mark.')], note: 'An exclamation mark ends an exclamation, or adds effect to an urgent command.' }),
            ] },
          ],
        },
      ],
      changes: [
        change('He was the winner.', 'Turn the statement into a question by swapping the pronoun and verb.', [
          ['aux', 'Was', [['He', 'To make a question, swap the order so the verb comes first: Was he…?']]],
          ['subject', 'he'],
          ['nounphrase', 'the winner'],
          ['punct', '?', [['.', 'It’s a question now: it needs a question mark.']]],
        ]),
        change('where are you going.', 'Correct the capital letter and the end punctuation.', [
          ['qword', 'Where', [['where', 'Every sentence starts with a capital letter.']]],
          ['mainclause', 'are you going'],
          ['punct', '?', [['.', 'This sentence asks something, so it needs a question mark.']]],
        ]),
        change('What a mess this room is.', 'This is an exclamation sentence. Change the end punctuation.', [
          ['mainclause', 'What a mess this room is'],
          ['punct', '!', [['.', 'An exclamation shows surprise or wonder. It ends with an exclamation mark.'], ['?', 'It begins with What, but it doesn’t need an answer. It’s an exclamation.']]],
        ]),
      ],
    },
    {
      id: 'contractions3', codes: '3Wg.02', title: 'Apostrophes for missing letters', short: 'Apostrophes', icon: '❜',
      teach: [
        'Sometimes we join two words and <strong>miss out some letters</strong>. This is called a <strong>contraction</strong>.',
        'An <strong>apostrophe ( ’ )</strong> goes exactly where the letters are missing: do n<strong>o</strong>t → don<strong>’</strong>t, I <strong>a</strong>m → I<strong>’</strong>m.',
        'Some common ones: can’t (cannot), don’t (do not), I’m (I am), it’s (it is), we’re (we are), let’s (let us).',
        'Contractions are great for speech and friendly writing. In formal writing, use the full words.',
      ],
      patterns: [{
        id: 'contraction', name: 'Contractions', blurb: 'The apostrophe goes where the missing letters were.',
        slots: [
          { part: 'contraction', opts: CONTRACT3.map(([c, full]) => o(c, { full: full.charAt(0).toUpperCase() + full.slice(1), note: `${c} = ${full}. The apostrophe shows where letters are missing.` })).concat([
            o('Dont', bad('Put an apostrophe where the letter o is missing: do not → don’t.')),
            o('Im', bad('Put an apostrophe where the letter a is missing: I am → I’m.')),
            o('Do’nt', bad('The apostrophe goes where the missing letter was: do n(o)t → don’t.')),
          ]) },
          { part: 'mainclause', label: 'rest of the sentence', opts: CONTRACT3.map(([c, , rest]) => o(rest, { need: [c] })) },
          stop('The apostrophe shows where letters have been missed out.'),
        ],
      }],
      changes: [
        change('I dont want to go home.', 'Add the missing apostrophe.', [
          ['contraction', o('I don’t', { full: 'I do not' }), [['I dont', 'Add an apostrophe where the letter o is missing: do not → don’t.'], ['I do’nt', 'The apostrophe goes where the missing letter was: do n(o)t → don’t.']]],
          ['mainclause', 'want to go home'],
          ['punct', '.'],
        ]),
        change('We are going to be late!', 'Shorten ‘We are’ using an apostrophe.', [
          ['contraction', o('We’re', { full: 'We are' }), [['Were', '‘were’ is a different word. ‘We are’ shortens to we’re, with an apostrophe.'], ['W’ere', 'The apostrophe goes where the letter a is missing: we (a)re → we’re.']]],
          ['mainclause', 'going to be late'],
          ['punct', '!'],
        ]),
      ],
    },
    {
      id: 'speech3', codes: '3Wg.03 · 3Wv.03', title: 'Speech marks and speech verbs', short: 'Speech marks', icon: '💬', mats: ['seat'],
      teach: [
        '<strong>Speech marks</strong> (inverted commas) go around the <strong>exact words</strong> someone says: <em>“Can I come too?” asked Mia.</em>',
        'The punctuation at the end of the spoken words goes <strong>inside</strong> the speech marks.',
        'If the sentence carries on after the speech, use a <strong>comma</strong> instead of a full stop: <em>“I found a shiny shell,” said Ben.</em>',
        'Choose a <strong>speech verb</strong> that fits: <strong>asked</strong> or <strong>wondered</strong> for questions, <strong>shouted</strong> or <strong>yelled</strong> for loud exclamations, <strong>whispered</strong> for quiet words.',
        'Start a <strong>new line</strong> each time a new person speaks.',
        '⭐ Challenge: add <strong>how</strong> it was said to show the character’s feelings. These are the S and E of <strong>SEAT</strong> (Speech, Emotion).',
      ],
      patterns: [
        {
          id: 'speechverbs', name: 'Speech verbs', blurb: 'Punctuate the speech, then choose a speech verb that fits.',
          slots: [
            { part: 'punct', label: 'open', opts: [o('“', { note: 'Open the speech marks before the spoken words.' })] },
            { part: 'speech', opts: SPEECH3.map(([w]) => o(w)) },
            { part: 'punct', label: 'end of speech', opts: [
              o('?', { wrong: [wrongIf(sp3('statement').concat(sp3('exclaim')), 'This isn’t a question.')], note: 'A question mark goes inside the speech marks.' }),
              o('!', { wrong: [wrongIf(sp3('question'), 'This is a question, so it needs a question mark.'), wrongIf(sp3('statement'), 'This is said calmly. End the speech with a comma.')], note: 'An exclamation mark shows it was said loudly or with strong feeling.' }),
              o(',', { wrong: [wrongIf(sp3('question'), 'This is a question, so it needs a question mark.'), wrongIf(sp3('exclaim'), 'This is shouted. It needs an exclamation mark.')], note: 'The sentence carries on, so the speech ends with a comma.' }),
              o('.', bad('The sentence isn’t finished yet: who said it comes next. Use a comma (or ? or !).')),
            ] },
            { part: 'punct', label: 'close', opts: [o('”', { note: 'Close the speech marks after the punctuation.' })] },
            { part: 'verb', label: 'speech verb', opts: Object.entries(SPEECH_VERBS3).flatMap(([k, vs]) => vs.map((v) => o(v, { wrong: [wrongIf(Object.keys(SPEECH_VERBS3).filter((x) => x !== k).flatMap(sp3),
              k === 'question' ? `‘${v}’ is for questions. Choose a verb that fits how this was said.` : k === 'exclaim' ? `‘${v}’ is for loud, strong words. Choose a verb that fits how this was said.` : `‘${v}’ doesn’t fit here. Choose a verb that matches the punctuation.`)], note: `‘${v}’ tells the reader how the words were said.` }))) },
            { part: 'propernoun', label: 'who said it', opts: [o('Mia'), o('Dad', { part: 'noun' }), o('the little boy', { part: 'nounphrase' })] },
            stop('The whole sentence ends with a full stop.'),
          ],
        },
        DIRECT6.patterns[1],
        SEAT_PATTERNS[0],
      ],
      changes: [
        change('Where is my hat? asked Mia.', 'Add the speech marks.', [
          ['punct', '“'],
          ['speech', 'Where is my hat'],
          ['punct', '?', [['.', 'Keep the question mark: it’s a question.']]],
          ['punct', '”', [['“', 'This is the end of the speech, so use closing speech marks ( ” ).']]],
          ['verb', 'asked'],
          ['propernoun', 'Mia'],
          ['punct', '.'],
        ]),
        SEAT_CHANGE,
      ],
    },
    {
      id: 'joining3', codes: '3Wg.05', title: 'Joining clauses: time, place and cause', short: 'Joining clauses', icon: '🔗', mats: ['joining3'],
      teach: [
        'A <strong>multi-clause sentence</strong> joins two ideas (clauses) together with a <strong>connective</strong>.',
        '<strong>Time</strong> connectives tell us when: <em>when, before, after, while, until</em>.',
        '<strong>Place</strong> connectives tell us where: <em>where, wherever</em>.',
        '<strong>Cause</strong> connectives tell us why, or what happened because of it: <em>because, so, as</em>.',
      ],
      patterns: JOIN3_ORDER.map(join3Pattern),
      changes: [
        change('It was raining. We stayed inside.', 'Join them with a connective that shows cause.', [
          ['mainclause', 'We stayed inside'],
          ['conjs', 'because', [['when', '‘when’ tells us when. We need to show why. Use because.'], ['where', '‘where’ tells us where. We need to show why. Use because.']]],
          ['subclause', 'it was raining', [['It was raining', 'It’s in the middle of the sentence now, so ‘it’ doesn’t need a capital letter.']]],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'tense3', codes: '3Wg.06', title: 'Present and past: keep it consistent', short: 'Present and past', icon: '⏰',
      teach: [
        'The <strong>present tense</strong> is for things that happen now or again and again: <em>Every morning, Sam walks to school.</em>',
        'The <strong>past tense</strong> is for things that have already happened. Regular verbs add <strong>-ed</strong>: <em>Yesterday, Sam walked to school.</em>',
        'Time words like <em>yesterday</em>, <em>every day</em> and <em>last week</em> help you choose.',
        'Keep the <strong>same tense</strong> all the way through. Don’t switch from past to present by mistake!',
      ],
      patterns: [{
        id: 'consistent', name: 'Keep the tense', blurb: 'The time words tell you the tense. Keep both verbs the same.',
        slots: [
          { part: 'time', opts: [o(NOW3), o(THEN3)] },
          { part: 'punct', label: 'comma', opts: [o(',')] },
          { part: 'subject', opts: TENSE3.map(([s]) => o(s)) },
          { part: 'verb', opts: TENSE3.flatMap(([s, [now, then]]) => [o(now, { need: [s], wrong: [wrongIf([THEN3], THEN_MSG3)], note: 'Present tense: it happens again and again.' }), o(then, { need: [s], wrong: [wrongIf([NOW3], NOW_MSG3)], note: 'Past tense: it has already happened.' })]) },
          { part: 'prepphrase', label: 'where or what', opts: TENSE3.map(([s, , r]) => o(r, { need: [s], part: r === 'fresh bread' ? 'object' : 'prepphrase' })) },
          { part: 'conjc', opts: [o('and')] },
          { part: 'verb', label: 'second verb', opts: TENSE3.flatMap(([s, , , [now, then]]) => [o(now, { need: [s], wrong: [wrongIf([THEN3], THEN_MSG3)] }), o(then, { need: [s], wrong: [wrongIf([NOW3], NOW_MSG3)], note: 'Both verbs are in the same tense. Well done!' })]) },
          { part: 'prepphrase', label: 'the rest', opts: TENSE3.map(([s, , , , r]) => o(r, { need: [s], part: r === 'loudly' ? 'adverb' : r.startsWith('his') || r.startsWith('it') ? 'object' : 'prepphrase' })) },
          stop('Both verbs are in the same tense.'),
        ],
      }],
      changes: [
        change('Yesterday, Mia jumps in the puddles and splashed her brother.', 'Make the tense consistent.', [
          ['time', 'Yesterday'], ['punct', ','], ['subject', 'Mia'],
          ['verb', 'jumped', [['jumps', '‘Yesterday’ means it has already happened, so use the past tense: jumped.']]],
          ['prepphrase', 'in the puddles'], ['conjc', 'and'], ['verb', 'splashed'], ['object', 'her brother'], ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'irregular3', codes: '3Wg.07', title: 'Irregular past tense verbs', short: 'Irregular verbs', icon: '🔀', mats: ['irregular3', 'jigsaw3'],
      teach: [
        'Most verbs add <strong>-ed</strong> for the past tense: walk → walked.',
        '<strong>Irregular verbs</strong> don’t follow the rule. They change in their own way: go → <strong>went</strong>, see → <strong>saw</strong>, run → <strong>ran</strong>.',
        'Saying ‘goed’ or ‘runned’ is a common mistake. Learn the irregular ones by heart!',
      ],
      patterns: [{
        id: 'irregular', name: 'Irregular past tense', blurb: 'Choose the correct past tense of the verb.',
        slots: [
          { part: 'subject', label: 'start', opts: IRREG3.map(([s]) => o(s)) },
          { part: 'verb', label: 'past tense', opts: IRREG3.flatMap(([s, base, past, wrongP]) => [o(past, { need: [s], note: `‘${base}’ is irregular: the past tense is ‘${past}’.` }), o(wrongP, { need: [s], ...bad(`‘${base}’ is irregular. The past tense is ‘${past}’, not ‘${wrongP}’.`) })]) },
          { part: 'prepphrase', label: 'rest of the sentence', opts: IRREG3.map(([s, , , , r]) => o(r, { need: [s] })) },
          stop('Irregular verbs change in their own special way.'),
        ],
      }],
      changes: [
        change('Last night, I seed a fox in the garden.', 'Correct the verb.', [
          ['time', 'Last night'], ['punct', ','], ['subject', 'I'],
          ['verb', 'saw', [['seed', '‘see’ is irregular. The past tense is ‘saw’, not ‘seed’.'], ['seen', '‘seen’ needs an auxiliary verb: I have seen. On its own, use ‘saw’.']]],
          ['object', 'a fox'], ['prepphrase', 'in the garden'], ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'prepositions3', codes: '3Wg.08', title: 'Prepositions', short: 'Prepositions', icon: '📍', mats: ['prepscene', 'prepositions3'],
      teach: [
        'A <strong>preposition</strong> shows how one thing is linked to another: often <strong>where</strong> or <strong>when</strong>.',
        'Prepositions of <strong>place</strong>: under, over, behind, between, beside, through, across, into, towards, on.',
        'Prepositions of <strong>time</strong>: before, after, during, until.',
        'Choose the preposition that matches the picture in your head: the cat hid <em>under</em> the sofa, not <em>in</em> it!',
      ],
      patterns: [{
        id: 'prep', name: 'Where or when?', blurb: 'Choose a preposition that makes sense.',
        slots: [
          { part: 'mainclause', label: 'start', opts: PREP3.map(([s]) => o(s)) },
          { part: 'preposition', opts: merge(PREP3.flatMap(([s, ps, , kind]) => ps.map((p) => o(p, { need: [s], note: `‘${p}’ is a preposition of ${kind}.` })))) },
          { part: 'nounphrase', opts: PREP3.map(([s, , n]) => o(n, { need: [s] })) },
          stop('The preposition tells us where or when.'),
        ],
      }],
      changes: [
        change('The cat hid in the sofa.', 'Choose a better preposition: the cat is beneath it.', [
          ['subject', 'The cat'], ['verb', 'hid'],
          ['preposition', 'under', [['in', 'You can’t hide inside a sofa! Which word means beneath?'], ['over', '‘over’ means above. The cat is beneath the sofa.']]],
          ['nounphrase', 'the sofa'], ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'openers3', codes: '3Wv.04 · 3Ws.03', title: 'Sentence openers: time, place and manner', short: 'Sentence openers', icon: '🚪', mats: ['openers3'],
      teach: [
        'Start some sentences with an <strong>opener</strong> instead of ‘The’ or ‘I’. It makes your writing more interesting.',
        '<strong>Time</strong> openers tell us when: <em>Later that day, … The next morning, …</em>',
        '<strong>Place</strong> openers tell us where: <em>In the distance, … Under the bridge, …</em>',
        '<strong>Manner</strong> openers tell us how: <em>Slowly and carefully, … Without a sound, …</em>',
        'Openers <strong>link</strong> your sentences together, so the reader can follow what happens. Put a <strong>comma</strong> after the opener.',
      ],
      patterns: OPENERS3_ORDER.map(opener3Pattern),
      changes: [
        change('The fox spotted the chickens. It crept towards the hen house.', 'Start the second sentence with an opener of manner.', [
          ['mainclause', 'The fox spotted the chickens'], ['punct', '.'],
          ['fronted', 'Without a sound', [['Later that day', '‘Later that day’ tells us when. Choose an opener that tells us how.'], ['In the distance', '‘In the distance’ tells us where. Choose an opener that tells us how.']]],
          ['punct', ','],
          ['mainclause', 'it crept towards the hen house', [['It crept towards the hen house', 'The sentence carries on after the opener, so ‘it’ doesn’t need a capital letter.']]],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'synonyms3', codes: '3Wv.02', title: 'Synonyms for big, little, good and bad', short: 'Synonyms', icon: '🔁', mats: ['synonyms3'],
      teach: [
        '<strong>Synonyms</strong> are words with the same or a similar meaning: big → huge, enormous, gigantic.',
        'Words like <em>big, little, good</em> and <em>bad</em> are used a lot. Swapping them for a more interesting synonym helps the reader picture exactly what you mean.',
        'Use a thesaurus to find more synonyms, and check the new word fits your sentence!',
      ],
      patterns: [{
        id: 'syn', name: 'Swap the word', blurb: 'Choose a more interesting synonym.',
        slots: [
          { part: 'determiner', opts: [o('The')] },
          { part: 'adjective', opts: Object.entries(SYN3).flatMap(([plain, g]) => g.words.map((w) => o(w, { note: `‘${w}’ is a more interesting word for ‘${plain}’.` })))
            .concat(Object.keys(SYN3).map((plain) => o(plain, bad(`‘${plain}’ is fine, but can you find a more interesting word? Try ${SYN3_PLAIN[plain]}.`)))) },
          { part: 'noun', opts: Object.values(SYN3).flatMap((g) => g.nouns.map(([n]) => o(n, { need: g.words }))) },
          { part: 'mainclause', label: 'what happened', opts: Object.values(SYN3).flatMap((g) => g.nouns.map(([n, r]) => o(r, { need: [n], part: 'prepphrase' }))) },
          stop('The synonym helps the reader picture it.'),
        ],
      }],
      changes: [
        change('The big wave crashed onto the beach.', 'Replace ‘big’ with a more interesting synonym.', [
          ['determiner', 'The'],
          ['adjective', 'enormous', [['big', 'Swap ‘big’ for a more interesting word.'], ['tiny', '‘tiny’ means the opposite of big!']]],
          ['noun', 'wave'], ['verb', 'crashed'], ['prepphrase', 'onto the beach'], ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'nounphrases3', codes: '3Wv.05 · 3Wc.03', title: 'Noun phrases for settings and characters', short: 'Noun phrases', icon: '🏰',
      teach: [
        'A <strong>noun phrase</strong> is a group of words built around a noun: <em>the gate</em>.',
        'Make it more powerful by adding an <strong>adjective</strong> before the noun: <em>the <strong>creaky</strong> gate</em>.',
        'Add more detail after the noun with a <strong>preposition phrase</strong>: <em>the creaky gate <strong>at the end of the garden</strong></em>.',
        'Noun phrases help the reader picture your <strong>settings</strong> and <strong>characters</strong>.',
      ],
      patterns: [
        npPattern('setting', 'Describe a setting', 'Build a noun phrase that paints a picture of a place.', SETTING3, 'The reader can picture the setting.'),
        npPattern('character', 'Describe a character', 'Build a noun phrase that shows what a character is like.', CHARACTER3, 'The reader can picture the character.'),
      ],
      changes: [
        change('The castle loomed over the village.', 'Add an adjective and a preposition phrase to describe the castle.', [
          ['determiner', 'The'],
          ['adjective', 'crumbling', [['crumbled', '‘crumbled’ is a verb. Choose an adjective.']]],
          ['noun', 'castle'],
          ['prepphrase', 'on top of the hill', [['quickly', '‘quickly’ tells us how, not where. Choose a phrase that tells us where the castle is.']]],
          ['verb', 'loomed'], ['prepphrase', 'over the village'], ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'sounds3', codes: '3Wv.06', title: 'Sound effects and onomatopoeia', short: 'Sound effects', icon: '💥', mats: ['sounds3'],
      teach: [
        '<strong>Onomatopoeia</strong> is a word that sounds like the noise it describes: <em>buzz, crash, sizzle, splash</em>.',
        'A <strong>sound effect</strong> at the start of a sentence grabs the reader’s attention: <em>Crash! The plates smashed on the floor.</em> Use an exclamation mark after it.',
        'Onomatopoeia can be a verb too: <em>The fire <strong>crackled</strong>. The bees <strong>buzzed</strong>.</em>',
        'Don’t use too many. One or two make the biggest impact!',
      ],
      patterns: [
        {
          id: 'sound', name: 'Sound effect first', blurb: 'Start with a sound effect to grab the reader.',
          slots: [
            { part: 'starter', label: 'sound effect', opts: SOUNDS3.map(([s]) => o(s)) },
            { part: 'punct', opts: [o('!', { note: 'An exclamation mark makes the sound loud and sudden.' }), o('.', bad('A sound effect is loud and sudden. Use an exclamation mark.'))] },
            { part: 'mainclause', opts: SOUNDS3.map(([s, m]) => o(m, { need: [s] })) },
            stop('The reader can almost hear it!'),
          ],
        },
        {
          id: 'onoverb', name: 'Sound verbs', blurb: 'Use a verb that sounds like the noise.',
          slots: [
            { part: 'subject', opts: ONO_VERBS3.map(([s]) => o(s)) },
            { part: 'verb', label: 'sound verb', opts: ONO_VERBS3.map(([s, v]) => o(v, { need: [s], note: `‘${v}’ is onomatopoeia. It sounds like the noise.` }))
              .concat([o('made a noise', bad('That doesn’t tell us what it sounded like. Choose a sound word (onomatopoeia).'))]) },
            { part: 'prepphrase', opts: ONO_VERBS3.map(([s, , r]) => o(r, { need: [s] })) },
            stop('The verb lets the reader hear the sound.'),
          ],
        },
      ],
      changes: [
        change('The balloon burst.', 'Add a sound effect at the start.', [
          ['starter', 'Pop', [['Moo', 'A balloon doesn’t moo! Which sound does a balloon make?']]],
          ['punct', '!', [['.', 'A sound effect is loud and sudden. Use an exclamation mark.']]],
          ['mainclause', 'The balloon burst'],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'homophones3', codes: '3Ww.04', title: 'Homophones: to, two, too and right, write', short: 'Homophones', icon: '👂', mats: ['homophones3', 'homobook3'],
      teach: [
        '<strong>Homophones</strong> are words that <strong>sound the same</strong> but have <strong>different meanings and spellings</strong>.',
        '<strong>to</strong> (towards, or before a verb): <em>We walked to the park.</em> · <strong>two</strong> (the number 2): <em>two apples</em> · <strong>too</strong> (as well, or more than enough): <em>too hot</em>.',
        '<strong>right</strong>: correct, or the opposite of left · <strong>write</strong>: to put words on paper.',
        'Tip: <strong>two</strong> has a <strong>w</strong> like t<strong>w</strong>in and t<strong>w</strong>elve. <strong>too</strong> has an extra <strong>o</strong>. It has too many o’s!',
      ],
      patterns: [
        homoPattern('tototoo', 'to, two or too?', 'Read the sentence. Which spelling makes sense?', TO3, ['to', 'two', 'too'], { to: 'preposition', two: 'determiner', too: 'adverb' }),
        homoPattern('rightwrite', 'right or write?', 'Read the sentence. Which spelling makes sense?', RW3, ['right', 'write'], { right: 'adjective', write: 'verb' }),
      ],
      changes: [
        change('I have to brothers.', 'Correct the homophone.', [
          ['mainclause', 'I have'],
          ['determiner', 'two', [['to', 'This is the number 2. Use ‘two’.'], ['too', '‘too’ means more than enough. This is the number 2. Use ‘two’.']]],
          ['noun', 'brothers'], ['punct', '.'],
        ]),
        change('Can you right your name here?', 'Correct the homophone.', [
          ['aux', 'Can'], ['subject', 'you'],
          ['verb', 'write', [['right', '‘right’ means correct, or the opposite of left. To put words on paper, use ‘write’.']]],
          ['object', 'your name'], ['adverb', 'here'], ['punct', '?'],
        ]),
      ],
    },
    {
      id: 'endings3', codes: '3Ww.02', title: 'Adding -s, -ed and -ing to verbs', short: 'Verb endings', icon: '✏️', mats: ['endings3', 'jigsawend3'],
      teach: [
        'For most verbs, <strong>just add</strong> the ending: jump → jumps, jumped, jumping.',
        'If the verb ends in <strong>e</strong>, <strong>drop the e</strong> before adding -ing (make → making), and just add <strong>-d</strong> for the past (bake → baked).',
        'If the verb has a <strong>short vowel</strong> and ends in <strong>one consonant</strong>, <strong>double the last letter</strong> before -ed or -ing: hop → hopped, hopping.',
        'Watch out: <em>hoping</em> (wishing) and <em>hopping</em> (jumping) mean different things!',
      ],
      patterns: [
        endingPattern('ing', 'Adding -ing', 'Choose the correct spelling.', ING3, 'The -ing word is spelled correctly.'),
        endingPattern('ed', 'Adding -ed', 'Choose the correct spelling.', ED3, 'The -ed word is spelled correctly.'),
      ],
      changes: [
        change('The rabbit was hoping across the field.', 'Correct the spelling: the rabbit is jumping, not wishing!', [
          ['subject', 'The rabbit'], ['aux', 'was'],
          ['verb', 'hopping', [['hoping', '‘hoping’ means wishing. For jumping, double the p: hopping.'], ['hopeing', 'For jumping, the verb is hop. Double the p: hopping.']]],
          ['prepphrase', 'across the field'], ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'affixes3', codes: '3Ww.03', title: 'Prefixes and suffixes: re-, in-, -ment, -ness, -less', short: 'Prefixes and suffixes', icon: '🧩', mats: ['affixes3', 'jigsawaff3'],
      teach: [
        'A <strong>prefix</strong> goes at the <strong>start</strong> of a word and changes its meaning: <strong>re-</strong> means again (rewrite), <strong>in-</strong> means not (incorrect).',
        'A <strong>suffix</strong> goes at the <strong>end</strong> of a word: <strong>-ment</strong> and <strong>-ness</strong> make nouns (enjoyment, kindness), <strong>-less</strong> means without (careless).',
        'The spelling of the root word usually stays the same: care + less = care<strong>less</strong>.',
      ],
      patterns: [{
        id: 'affix', name: 'Choose the right word', blurb: 'Which prefix or suffix makes the right word?',
        slots: [
          { part: 'mainclause', label: 'start', opts: AFF3.map(([s]) => o(s)) },
          { part: 'noun', label: 'word', opts: AFF3.flatMap(([s, right, part, , wrongW, why]) => [o(right, { need: [s], part, note: 'That’s the right prefix or suffix!' }), o(wrongW, { need: [s], part, ...bad(why) })]) },
          { part: 'prepphrase', label: 'rest of the sentence', opts: AFF3.map(([s, , , r]) => o(r, { need: [s] })) },
          stop('Prefixes and suffixes change a word’s meaning or job.'),
        ],
      }],
      changes: [
        change('My answer was not correct.', 'Use the prefix in- instead of ‘not’.', [
          ['subject', 'My answer'], ['verb', 'was'],
          ['adjective', 'incorrect', [['uncorrect', 'We don’t say uncorrect. The prefix is in-: incorrect.'], ['not correct', 'Use the prefix in- instead of ‘not’.']]],
          ['punct', '.'],
        ]),
      ],
    },
    {
      id: 'sequence3', codes: '3Ws.01', title: 'Putting events in order', short: 'Sequencing events', icon: '🔢',
      teach: [
        'Events in a story, recount or set of instructions need to be in a <strong>logical order</strong>: the order they happen.',
        'Use <strong>time words</strong> to show the order: <em>First, … Next, … Then, … After that, … Finally, …</em>',
        'Put a <strong>comma</strong> after the time word when it starts a sentence.',
      ],
      patterns: [{
        id: 'order', name: 'Beginning, middle, end', blurb: 'Three sentences in the right order, linked with time words.',
        slots: [
          { part: 'linker', label: 'start', opts: [o('First'), o('To begin with'), o('Finally', bad('‘Finally’ is for the last thing. How do we start?'))] },
          { part: 'punct', label: 'comma', opts: [o(',')] },
          { part: 'mainclause', label: 'beginning', opts: STORIES3.map(([a]) => o(a)) },
          { part: 'punct', opts: [o('.')] },
          { part: 'linker', label: 'middle', opts: [o('Next'), o('Then'), o('After that'), o('First', bad('We have already started. Use Next, Then or After that.'))] },
          { part: 'punct', label: 'comma', opts: [o(',')] },
          { part: 'mainclause', label: 'middle', opts: STORIES3.flatMap(([a, b, c]) => [o(b, { need: [a] }), o(c, { need: [a], ...bad('That happens at the end. What happens next?') })]) },
          { part: 'punct', opts: [o('.')] },
          { part: 'linker', label: 'end', opts: [o('Finally'), o('In the end'), o('First', bad('This is the last thing that happens. Use Finally or In the end.'))] },
          { part: 'punct', label: 'comma', opts: [o(',')] },
          { part: 'mainclause', label: 'end', opts: STORIES3.map(([, b, c]) => o(c, { need: [b] })) },
          stop('The events are in a logical order.'),
        ],
      }],
      changes: [
        change('Next, the alarm clock rang.', 'This happened at the very start. Change the time word.', [
          ['linker', 'First', [['Next', '‘Next’ is for something in the middle. This happened first.'], ['Finally', '‘Finally’ is for the end. This happened first.']]],
          ['punct', ','], ['nounphrase', 'the alarm clock'], ['verb', 'rang'], ['punct', '.'],
        ]),
      ],
    },
    Object.assign({}, Y4_LISTS, { codes: '3Ws.04' }),
    Object.assign({}, Y4_SCRIPT, { codes: '3Wc.04', title: 'Writing a simple playscript' }),
  ];

  // Year 3 homophone jigsaw: the unit's own to/two/too and right/write sentences, the notebook's pairs, and trios
  const OURPIC3 = { 'We walked to': '➡️', 'I ate two': '🍎', 'This soup is too': '🥵', 'She gave the book to': '📕', 'There were two': '🐈', 'These shoes are too': '👟',
    'Please write': '✍️', 'Turn right': '↪️', 'I like to write': '🐉', 'Hold the pencil in your right': '✏️' };
  const RW_TIP = { right: '‘right’ means correct, or the opposite of left.', write: '‘write’ means to put words on paper. You write with your hand.' };
  const ourRow = ([st, w, rest], g) => { const sentence = `${st} ${w} ${rest}.`; return [gap(sentence, w), w, OURPIC3[`${st} ${w}`] || '👂', sentence, TRIO_TIP[w] || RW_TIP[w], '', g]; };
  const TRIOS3 = TRIOS2.concat([
    [['to', '🦁', 'We are going to the zoo tomorrow.'], ['two', '🧤', 'I lost two gloves in the snow.'], ['too', '🍰', 'I ate too much cake!']],
    [['there', '🏖️', 'We had a picnic there last summer.'], ['their', '🐶', 'The twins took their dog for a walk.'], ['they’re', '😴', 'They’re tired after the long walk.']],
  ]);
  MATS.jigsawhomo3 = {
    title: '🧩 Homophone jigsaws', intro: 'Which spelling makes sense? Read the sentence, then choose the right spelling.',
    jigsaw: true, build: 'tototoo', buildLabel: '🧱 Build a sentence', slotWord: 'missing word', trayLabel: 'Which spelling?',
    sets: {
      ours: { label: '🎯 to, two, too · right, write', tip: 'These are this unit’s homophones. Read the whole sentence: is it a direction, a number, ‘as well’, correct, or putting words on paper?', grouped: true, clue: true,
        wrongMsg: (clue, word) => `${nopeLine('')} ‘${word}’ fits this one: ${clue.replace('___', word.toUpperCase())} ${TRIO_TIP[word] || RW_TIP[word]}`,
        pairs: [TO3.slice(0, 3), TO3.slice(3), [RW3[0], RW3[1]], [RW3[2], RW3[3]]].flatMap((rows, g) => rows.map((r) => ourRow(r, g))) },
      pairs: { label: '👂 Homophone pairs', tip: 'Homophones sound the same but are spelled differently. Read the whole sentence and look at the picture.', grouped: true, clue: true,
        wrongMsg: (clue, word) => `${nopeLine('try')} ‘${word}’ fits this one: ${clue.replace('___', word.toUpperCase())} Read the sentence again. Which spelling makes sense?`,
        pairs: homoPairs(HOMO_BOOK.filter(([ws]) => ws.length === 2)) },
      trios: { label: '⭐ Tricky trios', tip: 'to, two or too? there, their or they’re? Read the whole sentence before you choose.', grouped: true, clue: true,
        wrongMsg: (clue, word) => `${nopeLine('')} ‘${word}’ fits this one: ${clue.replace('___', word.toUpperCase())} ${TRIO_TIP[word]}`,
        pairs: TRIOS3.flatMap((ws, g) => ws.map(([w, pic, sentence]) => [gap(sentence, w), w, pic, sentence, TRIO_TIP[w], '', g])) },
    },
  };
  Y3.find((u) => u.id === 'homophones3').mats.push('jigsawhomo3');

  // Years 1 and 2: the moving-cat prepositions scene, with place prepositions only
  const PREP_Y3 = Y3.find((u) => u.id === 'prepositions3');
  const PLACE_ROWS = PREP3.filter((r) => r[3] === 'place');
  function prepUnit(yearName) {
    return {
      id: 'prepositions', title: 'Prepositions: where is it?', short: 'Prepositions', icon: '📍', mats: ['prepscene'],
      teach: [
        'A <strong>preposition</strong> tells us <strong>where</strong> something is: <em>The cat is <strong>under</strong> the sofa.</em>',
        'Some prepositions tell us where something is <strong>going</strong>: <em>The cat jumped <strong>over</strong> the sofa.</em>',
        `Useful prepositions in ${yearName}: on, in, under, below, behind, in front of, next to, beside, between, above.`,
        'Move the cat, then say the whole sentence out loud!',
      ],
      patterns: [{
        id: 'prep', name: 'Where did it go?', blurb: 'Choose a preposition that makes sense.',
        slots: [
          { part: 'mainclause', label: 'start', opts: PLACE_ROWS.map(([st]) => o(st)) },
          { part: 'preposition', opts: merge(PLACE_ROWS.flatMap(([st, ps]) => ps.map((pr) => o(pr, { need: [st], note: `‘${pr}’ tells us where.` })))) },
          { part: 'nounphrase', opts: PLACE_ROWS.map(([st, , n]) => o(n, { need: [st] })) },
          stop('The preposition tells us where.'),
        ],
      }],
      changes: [PREP_Y3.changes[0]],
    };
  }
  Y2.push(prepUnit('Year 2'));
  const Y2_ORDER = ['types', 'enp', 'coord', 'subord', 'tense', 'progressive', 'list', 'pronouns2', 'quantifiers2', 'compare2', 'timeopeners2', 'speech2', 'sequence2', 'prepositions', 'homophones2', 'plurals2', 'affixes2'];
  Y2.sort((a, b) => Y2_ORDER.indexOf(a.id) - Y2_ORDER.indexOf(b.id));
  const Y1 = [prepUnit('Year 1')];

  // ------------------------------------------------------------------ Year 1: Stage 1 writing objectives
  const pairRows = (rows, why) => ({   // [start, right word, wrong word, rest, explanation]
    start: { part: 'mainclause', label: 'start', opts: rows.map(([s]) => o(s)) },
    word: (part, label) => ({ part, label, opts: rows.flatMap(([s, right, wrongW, , msg]) => [o(right, { need: [s], note: why }), o(wrongW, { need: [s], ...bad(msg) })]) }),
    rest: { part: 'prepphrase', label: 'rest of the sentence', opts: rows.map(([s, , , r]) => o(r, { need: [s] })) },
  });

  // ---- simple sentences (1Wg.01 · 1Wg.02 · 1Wg.04)
  const SENTENCES1 = {
    id: 'sentences1', codes: '1Wg.01 · 1Wg.02 · 1Wg.04', title: 'Simple sentences: capital letter and full stop', short: 'Simple sentences', icon: '✏️',
    teach: [
      'A <strong>sentence</strong> tells us something. It makes sense on its own: <em>The cat sat on the mat.</em>',
      'A sentence starts with a <strong>capital letter</strong>: <em><strong>T</strong>he cat…</em>',
      'A sentence ends with a <strong>full stop</strong>: <em>…on the mat<strong>.</strong></em>',
      'Leave a <strong>finger space</strong> between each word.',
    ],
    patterns: [{
      id: 'simple', name: 'Build a sentence', blurb: 'Start with a capital letter and end with a full stop.',
      slots: [
        { part: 'determiner', label: 'capital letter', opts: [o('The', { note: 'A sentence starts with a capital letter.' }), o('the', bad('A sentence starts with a capital letter: The.'))] },
        { part: 'noun', opts: [o('cat', { emoji: '🐱' }), o('dog', { emoji: '🐶' }), o('frog', { emoji: '🐸' }), o('duck', { emoji: '🦆' })] },
        { part: 'verb', opts: [o('sat'), o('ran'), o('jumped'), o('swam', { need: ['frog', 'duck'] })] },
        { part: 'prepphrase', opts: [o('on the mat', { need: ['sat', 'jumped'] }), o('in the park', { need: ['ran', 'jumped', 'sat'] }), o('in the pond', { need: ['swam', 'jumped'] })] },
        { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
      ],
    }],
  };

  // ---- capital letters for I and names (1Wg.03)
  const CAPITALS1 = {
    id: 'capitals1', codes: '1Wg.03', title: 'Capital letters for I and names', short: 'Capitals for I and names', icon: '🔠',
    teach: [
      'We always write <strong>I</strong> as a capital letter: <em><strong>I</strong> like apples.</em>',
      '<strong>Names</strong> of people start with a capital letter: <em><strong>S</strong>am, <strong>M</strong>ia</em>.',
      'Names of <strong>places</strong> start with a capital letter too: <em><strong>L</strong>ondon, <strong>S</strong>pain</em>.',
    ],
    patterns: [{
      id: 'names', name: 'Names and I', blurb: 'Who went where? Names and I need capital letters.',
      slots: [
        { part: 'propernoun', label: 'a name', opts: [o('Sam'), o('Mia'), o('sam', bad('Names start with a capital letter: Sam.')), o('mia', bad('Names start with a capital letter: Mia.'))] },
        { part: 'conjc', opts: [o('and')] },
        { part: 'pronoun', opts: [o('I', { note: '‘I’ is always a capital letter.' }), o('i', bad('We always write ‘I’ as a capital letter.'))] },
        { part: 'verb', opts: [o('went')] },
        { part: 'prepphrase', label: 'where?', opts: [o('to London'), o('to Spain'), o('to the park'), o('to london', bad('London is the name of a place, so it needs a capital letter.')), o('to spain', bad('Spain is the name of a place, so it needs a capital letter.'))] },
        { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
      ],
    }],
  };

  // ---- joining with 'and' (1Wg.05)
  const AND_CLAUSES1 = [['The dog barked', 'the cat ran away'], ['I ate my lunch', 'I played outside'], ['Mum read a story', 'we went to sleep'], ['The sun came out', 'the birds sang']];
  const AND1 = {
    id: 'and1', codes: '1Wg.05', title: 'Joining with and', short: 'Joining with and', icon: '🔗',
    teach: [
      '<strong>and</strong> joins words together: <em>apples <strong>and</strong> bananas</em>.',
      '<strong>and</strong> can join two sentences to make one longer sentence: <em>The dog barked <strong>and</strong> the cat ran away.</em>',
    ],
    patterns: [
      {
        id: 'words', name: 'Join two words', blurb: 'Use and to join two things.',
        slots: [
          { part: 'pronoun', opts: [o('I')] },
          { part: 'verb', opts: [o('like')] },
          { part: 'noun', label: 'first thing', unique: true, opts: [o('apples', { emoji: '🍎' }), o('bananas', { emoji: '🍌' }), o('cats', { emoji: '🐱' }), o('dogs', { emoji: '🐶' })] },
          { part: 'conjc', opts: [o('and', { note: '‘and’ joins the two things.' })] },
          { part: 'noun', label: 'second thing', unique: true, opts: [o('apples', { emoji: '🍎', need: ['bananas'] }), o('bananas', { emoji: '🍌', need: ['apples'] }), o('cats', { emoji: '🐱', need: ['dogs'] }), o('dogs', { emoji: '🐶', need: ['cats'] })] },
          { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
        ],
      },
      {
        id: 'clauses', name: 'Join two sentences', blurb: 'Use and to join two short sentences into one.',
        slots: [
          { part: 'mainclause', label: 'first part', opts: AND_CLAUSES1.map(([a]) => o(a)) },
          { part: 'conjc', opts: [o('and', { note: '‘and’ joins the two parts into one sentence.' })] },
          { part: 'mainclause', label: 'second part', opts: AND_CLAUSES1.map(([a, b]) => o(b, { need: [a] })) },
          { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
        ],
      },
    ],
  };

  // ---- a, an, the (1Wg.06)
  const ART1_EMOJI = { 'a cat': '🐱', 'a dog': '🐶', 'a ball': '⚽', 'a hat': '🎩', 'an apple': '🍎', 'an egg': '🥚', 'an owl': '🦉', 'an umbrella': '☂️', 'the sun': '☀️', 'the moon': '🌙', 'the sea': '🌊' };
  const ART1_EX = { 'a cat': 'I have a cat.', 'a dog': 'We saw a dog in the park.', 'a ball': 'Sam kicked a ball.', 'a hat': 'Mia has a red hat.', 'an apple': 'I ate an apple.', 'an egg': 'The hen laid an egg.', 'an owl': 'An owl hooted in the tree.', 'an umbrella': 'Take an umbrella!', 'the sun': 'The sun is hot.', 'the moon': 'The moon is shining.', 'the sea': 'We swam in the sea.' };
  MATS.articles1 = {
    title: '🍎 a, an, the', intro: 'Tap a picture to see it in a sentence.',
    types: {
      a: { label: 'a: before most words', does: 'goes before words that start with a consonant sound', colour: '#1971C2', soft: '#E7F5FF', words: ['a cat', 'a dog', 'a ball', 'a hat'] },
      an: { label: 'an: before a, e, i, o, u', does: 'goes before words that start with a vowel sound', colour: '#C2255C', soft: '#FFF0F6', words: ['an apple', 'an egg', 'an owl', 'an umbrella'] },
      the: { label: 'the: a special one', does: 'is for one special thing that we both know about', colour: '#2B8A3E', soft: '#EBFBEE', words: ['the sun', 'the moon', 'the sea'] },
    },
    order: ['a', 'an', 'the'], emoji: ART1_EMOJI,
    example: (w) => ART1_EX[w] || '', highlight: (w) => { const ex = ART1_EX[w] || ''; return ex.includes(w) ? w : w[0].toUpperCase() + w.slice(1); },
    patternId: () => 'aan', what: () => 'an article', buildWith: () => 'a, an and the',
  };
  const ARTICLES1 = {
    id: 'articles1', codes: '1Wg.06', title: 'a, an and the', short: 'a, an, the', icon: '🍎', mats: ['articles1'],
    teach: [
      'Use <strong>a</strong> before most words: <em>a cat, a dog, a ball</em>.',
      'Use <strong>an</strong> before words that start with <strong>a, e, i, o, u</strong>: <em>an apple, an egg, an owl</em>.',
      'Use <strong>the</strong> for one special thing that we both know about: <em>the sun, the moon</em>.',
    ],
    patterns: [{
      id: 'aan', name: 'a or an?', blurb: 'Choose a or an, then what you saw.',
      slots: [
        { part: 'pronoun', opts: [o('I')] },
        { part: 'verb', opts: [o('saw')] },
        { part: 'determiner', opts: [o('a', { note: '‘a’ goes before a consonant sound.' }), o('an', { note: '‘an’ goes before a vowel sound: a, e, i, o, u.' })] },
        { part: 'noun', opts: [o('cat', { emoji: '🐱' }), o('dog', { emoji: '🐶' }), o('ball', { emoji: '⚽' }), o('apple', { emoji: '🍎' }), o('egg', { emoji: '🥚' }), o('owl', { emoji: '🦉' })] },
        { part: 'prepphrase', opts: [o('in the garden'), o('in the park')] },
        { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
      ],
    }],
  };

  // ---- plurals -s and -es (1Ww.04)
  const PLUR1 = [
    ['My aunt has two', 'cats', 'cates', 'and a dog', 'Just add -s: cat → cats.'],
    ['There are three', 'boxes', 'boxs', 'on the table', 'It ends in x, so add -es: box → boxes.'],
    ['We saw four', 'foxes', 'foxs', 'in the field', 'It ends in x, so add -es: fox → foxes.'],
    ['I have five', 'books', 'bookes', 'in my bag', 'Just add -s: book → books.'],
    ['Two', 'buses', 'buss', 'stopped at the school', 'It ends in s, so add -es: bus → buses.'],
    ['Mum washed the', 'dishes', 'dishs', 'after tea', 'It ends in sh, so add -es: dish → dishes.'],
  ];
  const P1 = pairRows(PLUR1, 'That’s the right ending for more than one!');
  const PLURALS1 = {
    id: 'plurals1', codes: '1Ww.04', title: 'More than one: -s and -es', short: 'Plurals -s, -es', icon: '🐱',
    teach: [
      'A <strong>noun</strong> is the name of a person, animal, place or thing: <em>cat, box, book</em>.',
      'For <strong>more than one</strong>, most nouns just add <strong>-s</strong>: <em>one cat → two cat<strong>s</strong></em>.',
      'If the word ends in <strong>s, x, sh</strong> or <strong>ch</strong>, add <strong>-es</strong>: <em>one box → two box<strong>es</strong></em>.',
    ],
    patterns: [{ id: 'plural1', name: '-s or -es?', blurb: 'Choose the right word for more than one.', slots: [P1.start, P1.word('noun', 'more than one'), P1.rest, stop('Add -s, or -es after s, x, sh and ch.')] }],
  };
  const PLURJ1_S = PLURJ_REG.filter((p) => p[4] === S2).concat([['hat', 'hats', '🎩', 'Mum has two hats.', S2, 'hates'], ['pig', 'pigs', '🐷', 'The farmer has three pigs.', S2, 'piges']]);
  const PLURJ1_ES = PLURJ_REG.filter((p) => p[4] === ES2).concat([['glass', 'glasses', '🥛', 'We filled the glasses with milk.', ES2, 'glasss']]);
  MATS.jigsawplur1 = {
    title: '🧩 Plural jigsaws', intro: 'One or more than one?',
    jigsaw: true, build: 'plural1', buildLabel: '🧱 Build a sentence', slotWord: 'plural', trayLabel: 'More than one:',
    sets: {
      s: { label: '➕ Add -s', tip: 'Most words just add -s: cat → cats.', wrongMsg: (one, many) => `${nopeLine('')} ‘${many}’ is more than one ${one}.`, pairs: PLURJ1_S },
      es: { label: '➕ Add -es', tip: 'Words that end in s, x, sh or ch add -es: box → boxes.', wrongMsg: (one, many) => `${nopeLine('')} ‘${many}’ is more than one ${one}.`, pairs: PLURJ1_ES },
      tricks: { label: '🕵️ Spot the tricksters', tip: 'Two pieces are tricksters: made-up words like ‘boxs’. Keep them in the tray.', decoys: true,
        wrongMsg: (one, many) => `${nopeLine('')} ‘${many}’ is more than one ${one}.`,
        trickMsg: (fake, real) => `‘${fake}’ is a trickster. It isn’t a real word. More than one ${real[0]} is ‘${real[1]}’. ${real[4]}`, mix: ['s', 'es'] },
    },
  };
  PLURALS1.mats = ['jigsawplur1'];

  // ---- rhyming families (1Ww.03)
  const RHYME1 = [
    ['The cat sat on a', 'hat', 'box', '', '‘box’ doesn’t rhyme with cat. Which word ends in -at?'],
    ['The frog sat on a', 'log', 'chair', '', '‘chair’ doesn’t rhyme with frog. Which word ends in -og?'],
    ['The goat sailed in a', 'boat', 'car', '', '‘car’ doesn’t rhyme with goat. Which word ends in -oat?'],
    ['The bee climbed up a', 'tree', 'hill', '', '‘hill’ doesn’t rhyme with bee. Which word ends in -ee?'],
    ['The mouse ran into a', 'house', 'shed', '', '‘shed’ doesn’t rhyme with mouse. Which word ends in -ouse?'],
    ['The bug fell into a', 'mug', 'cup', '', '‘cup’ doesn’t rhyme with bug. Which word ends in -ug?'],
  ];
  const RHYMEJ1 = [
    ['cat', 'hat', '🐱', 'The cat sat on a hat.'], ['frog', 'log', '🐸', 'The frog sat on a log.'], ['goat', 'boat', '🐐', 'The goat sailed in a boat.'],
    ['bee', 'tree', '🐝', 'The bee buzzed round the tree.'], ['mouse', 'house', '🐭', 'The mouse ran into its house.'], ['bug', 'mug', '🐞', 'The bug fell into a mug.'],
    ['star', 'car', '⭐', 'I wished on a star from the car.'], ['bed', 'red', '🛏️', 'My bed is red.'], ['snake', 'cake', '🐍', 'The snake ate the cake!'],
    ['moon', 'spoon', '🌙', 'The cow jumped over the moon with a spoon.'], ['fish', 'dish', '🐟', 'The fish swam round the dish.'], ['pig', 'wig', '🐷', 'The pig wore a wig.'],
    ['sun', 'bun', '☀️', 'I ate a bun in the sun.'], ['king', 'ring', '👑', 'The king lost his ring.'], ['rock', 'sock', '🪨', 'I found a sock on a rock.'],
  ].map((p) => p.concat([`‘${p[0]}’ and ‘${p[1]}’ rhyme: they end with the same sound.`]));
  MATS.jigsawrhyme1 = {
    title: '🧩 Rhyming jigsaws', intro: 'Find the word that rhymes.',
    jigsaw: true, build: 'rhyme', buildLabel: '🧱 Build a rhyming sentence', slotWord: 'rhyming word', trayLabel: 'Rhyming words:',
    sets: { rhymes: { label: '🎵 Rhymes', tip: 'Rhyming words end with the same sound: cat, hat. Say them out loud.',
      wrongMsg: (word, rhyme) => `${nopeLine('')} ‘${rhyme}’ rhymes with ‘${word}’. Say them out loud.`, pairs: RHYMEJ1 } },
  };
  const R1 = pairRows(RHYME1, 'They rhyme: they end with the same sound!');
  const RHYMING1 = {
    id: 'rhyme1', codes: '1Ww.03 · 1Rv.05', title: 'Rhyming words: cat, hat, mat', short: 'Rhyming words', icon: '🎵', mats: ['jigsawrhyme1'],
    teach: [
      '<strong>Rhyming words</strong> end with the same sound: <em>cat, hat, mat</em>.',
      'Rhyming words often share the same <strong>spelling pattern</strong>: <em>r<strong>ock</strong>, cl<strong>ock</strong>, s<strong>ock</strong></em>.',
      'Say the words out loud to hear if they rhyme.',
    ],
    patterns: [{ id: 'rhyme', name: 'Make it rhyme', blurb: 'Choose the word that rhymes.', slots: [R1.start, R1.word('noun', 'rhyming word'), stop('The words rhyme!')] }],
  };

  // ---- verb endings -s, -ed, -ing (1Rw.04)
  const END1 = [
    ['Every day, Mia', 'kicks', 'kicked', 'a ball', '‘Every day’ means it happens again and again, so add -s: kicks.'],
    ['Yesterday, Sam', 'jumped', 'jumps', 'over a puddle', '‘Yesterday’ means it has already happened, so add -ed: jumped.'],
    ['Look! The dog is', 'playing', 'played', 'in the garden', 'After ‘is’, the verb ends in -ing: playing.'],
    ['Last night, Dad', 'cooked', 'cooks', 'our tea', '‘Last night’ means it has already happened, so add -ed: cooked.'],
    ['Right now, I am', 'helping', 'helped', 'Mum', 'After ‘am’, the verb ends in -ing: helping.'],
    ['Every morning, Ben', 'walks', 'walking', 'to school', '‘Every morning’ means it happens again and again, so add -s: walks.'],
  ];
  const E1 = pairRows(END1, 'That’s the right ending!');
  const VERBEND1 = [['jump', '🤸', 'The frog', 'over the log'], ['kick', '⚽', 'Mia', 'the ball'], ['play', '🧸', 'The baby', 'with a teddy'], ['help', '🤝', 'Sam', 'his dad'],
    ['look', '👀', 'The cat', 'at the bird'], ['walk', '🚶', 'Ben', 'to school'], ['cook', '🍳', 'Grandma', 'some eggs'], ['pull', '🪢', 'We', 'the rope']];
  const ENDJ1 = VERBEND1.flatMap(([v, pic, who, rest], g) => [
    [`${v} + s`, `${v}s`, pic, `${who === 'We' ? 'He' : who} ${v}s ${rest}.`, '-s: it happens again and again.', '', g],
    [`${v} + ed`, `${v}ed`, pic, `${who} ${v}ed ${rest}.`, '-ed: it has already happened.', '', g],
    [`${v} + ing`, `${v}ing`, pic, `${who} ${who === 'We' ? 'are' : 'is'} ${v}ing ${rest}.`, '-ing: it is happening now.', '', g],
  ]);
  MATS.jigsawend1 = {
    title: '🧩 Verb ending jigsaws', intro: 'Add the ending.',
    jigsaw: true, build: 'end1', buildLabel: '🧱 Build a sentence', slotWord: 'word with its ending', trayLabel: 'Words:',
    sets: { endings: { label: '➕ -s, -ed, -ing', tip: 'Just add the ending: jump + s = jumps, jump + ed = jumped, jump + ing = jumping.', grouped: true,
      wrongMsg: (job, word) => `${nopeLine('look')} ‘${word}’ is ${job}. Look at the ending.`, pairs: ENDJ1 } },
  };
  const ENDINGS1 = {
    id: 'endings1', codes: '1Rw.04', title: 'Verb endings: -s, -ed, -ing', short: 'Verb endings', icon: '🏃', mats: ['jigsawend1'],
    teach: [
      'A <strong>verb</strong> tells us what someone does: <em>jump, kick, play</em>.',
      'Add <strong>-s</strong> when it happens again and again: <em>Every day, Mia kick<strong>s</strong> a ball.</em>',
      'Add <strong>-ed</strong> when it has already happened: <em>Yesterday, Sam jump<strong>ed</strong>.</em>',
      'Add <strong>-ing</strong> when it is happening now: <em>The dog is play<strong>ing</strong>.</em>',
    ],
    patterns: [{ id: 'end1', name: '-s, -ed or -ing?', blurb: 'Read the start. Which ending fits?', slots: [E1.start, E1.word('verb', 'verb'), E1.rest, stop('The ending fits the sentence.')] }],
  };

  // ---- ordering events (1Ws.01)
  const STORIES1 = [
    [['I got out of bed.', '🛏️'], ['I brushed my teeth.', '🪥'], ['I ate my breakfast.', '🥣']],
    [['we planted a seed.', '🌱'], ['we watered it.', '💧'], ['a flower grew.', '🌷']],
    [['the caterpillar ate lots of leaves.', '🐛'], ['it made a cocoon.', '🥚'], ['it turned into a butterfly.', '🦋']],
    [['Mum put on her coat.', '🧥'], ['she walked to the shop.', '🚶‍♀️'], ['she bought some bread.', '🍞']],
    [['we built a snowman.', '⛄'], ['the sun came out.', '☀️'], ['the snowman melted.', '💧']],
    [['the hen laid an egg.', '🐔'], ['the egg cracked.', '🥚'], ['a chick hatched.', '🐣']],
  ];
  const ORDER_WORDS1 = ['First', 'Then', 'Last'];
  const ORDER_WHY1 = { First: 'is for the first thing that happens.', Then: 'is for what happens next.', Last: 'is for the last thing that happens.' };
  MATS.jigsaworder1 = {
    title: '🧩 First, then, last', intro: 'Put the words First, Then and Last in the right places.',
    jigsaw: true, build: 'order1', buildLabel: '🧱 Build a story', slotWord: 'order word', trayLabel: 'Order words:',
    sets: { order: { label: '🔢 First, then, last', tip: 'Read from the top. What happens first? What happens then? What happens last?', grouped: true, ordered: true, clue: true,
      wrongMsg: (clue, word, gapPair) => `${nopeLine('')} ‘${word}’ ${ORDER_WHY1[word]} This part of the story needs ‘${gapPair[1]}’.`,
      pairs: STORIES1.flatMap((story, g) => story.map(([s, pic], i) => {
        const text = s[0] === 'I' && s[1] === ' ' ? s : s;
        return [`___, ${text}`, ORDER_WORDS1[i], pic, `${ORDER_WORDS1[i]}, ${text}`, `‘${ORDER_WORDS1[i]}’ ${ORDER_WHY1[ORDER_WORDS1[i]]}`, '', g];
      })) } },
  };
  const SEQUENCE1 = {
    id: 'sequence1', codes: '1Ws.01 · 1Rs.01', title: 'First, then, last: putting events in order', short: 'Ordering events', icon: '🔢', mats: ['jigsaworder1'],
    teach: [
      'Things happen in an <strong>order</strong>: first, then, last.',
      'Use <strong>First</strong>, <strong>Then</strong> and <strong>Last</strong> to show the order.',
      'Put a <strong>comma</strong> after the order word.',
    ],
    patterns: [{
      id: 'order1', name: 'First, then, last', blurb: 'Three sentences in the right order.',
      slots: [
        { part: 'linker', label: 'first', opts: [o('First'), o('Last', bad('‘Last’ is for the end. What do we say at the start?'))] },
        { part: 'punct', label: 'comma', opts: [o(',')] },
        { part: 'mainclause', label: 'first', opts: STORIES1.slice(0, 3).map(([[a]]) => o(a.replace(/\.$/, ''))) },
        { part: 'punct', opts: [o('.')] },
        { part: 'linker', label: 'then', opts: [o('Then'), o('First', bad('We have already started. Use Then.'))] },
        { part: 'punct', label: 'comma', opts: [o(',')] },
        { part: 'mainclause', label: 'then', opts: STORIES1.slice(0, 3).flatMap(([[a], [b], [c]]) => [o(b.replace(/\.$/, ''), { need: [a.replace(/\.$/, '')] }), o(c.replace(/\.$/, ''), { need: [a.replace(/\.$/, '')], ...bad('That happens last. What happens next?') })]) },
        { part: 'punct', opts: [o('.')] },
        { part: 'linker', label: 'last', opts: [o('Last'), o('First', bad('This is the end. Use Last.'))] },
        { part: 'punct', label: 'comma', opts: [o(',')] },
        { part: 'mainclause', label: 'last', opts: STORIES1.slice(0, 3).map(([, [b], [c]]) => o(c.replace(/\.$/, ''), { need: [b.replace(/\.$/, '')] })) },
        stop('The events are in order.'),
      ],
    }],
  };

  // ---- Once upon a time… (1Wv.02)
  const STORYLANG1_EX = { 'Once upon a time': 'Once upon a time, there was a little red hen.', 'Long ago': 'Long ago, a giant lived in a castle.', 'One day': 'One day, the hen found some wheat.', 'Early one morning': 'Early one morning, the farmer fed the pigs.',
    Suddenly: 'Suddenly, a wolf jumped out!', Then: 'Then, the pig built a house.', Next: 'Next, the bears went for a walk.',
    'In the end': 'In the end, everyone was happy.', 'happily ever after': 'They all lived happily ever after.', 'The end': 'And they never saw the wolf again. The end.' };
  MATS.storylang1 = {
    title: '📖 Story language', intro: 'Words that stories use. Tap one to see it in a sentence.',
    types: {
      start: { label: 'Starting a story', does: 'starts a story', colour: '#2B8A3E', soft: '#EBFBEE', words: ['Once upon a time', 'Long ago', 'One day', 'Early one morning'] },
      middle: { label: 'In the middle', does: 'moves the story on', colour: '#1971C2', soft: '#E7F5FF', words: ['Then', 'Next', 'Suddenly'] },
      end: { label: 'Ending a story', does: 'ends a story', colour: '#6741D9', soft: '#F3F0FF', words: ['In the end', 'happily ever after', 'The end'] },
    },
    order: ['start', 'middle', 'end'],
    example: (w) => STORYLANG1_EX[w] || '', patternId: (k) => (k === 'end' ? 'end1' : 'begin1'), what: () => 'story language', buildWith: () => 'story language',
  };
  const STORYLANG1 = {
    id: 'storylang1', codes: '1Wv.02', title: 'Story language: Once upon a time…', short: 'Once upon a time', icon: '📖', mats: ['storylang1'],
    teach: [
      'Many stories start with special words: <em><strong>Once upon a time</strong>, … <strong>Long ago</strong>, … <strong>One day</strong>, …</em>',
      'Stories often end with: <em>…they all lived <strong>happily ever after</strong>. <strong>The end.</strong></em>',
      'Put a <strong>comma</strong> after the opening words.',
    ],
    patterns: [
      {
        id: 'begin1', name: 'Start a story', blurb: 'Choose story words to start, then who the story is about.',
        slots: [
          { part: 'fronted', label: 'story start', opts: [o('Once upon a time'), o('Long ago'), o('One day'), o('The end', bad('‘The end’ finishes a story. Choose words that start a story.'))] },
          { part: 'punct', label: 'comma', opts: [o(',', { note: 'A comma goes after the story words.' })] },
          { part: 'mainclause', opts: each(['there was a little red hen', 'a giant lived in a castle', 'a princess found a frog', 'three bears lived in the woods']) },
          stop('That’s a great start to a story!'),
        ],
      },
      {
        id: 'end1', name: 'End a story', blurb: 'Finish the story with story words.',
        slots: [
          { part: 'fronted', label: 'story ending', opts: [o('In the end'), o('Finally'), o('Once upon a time', bad('‘Once upon a time’ starts a story. Choose words that end it.'))] },
          { part: 'punct', label: 'comma', opts: [o(',')] },
          { part: 'mainclause', opts: each(['they all lived happily ever after', 'the giant was never seen again', 'everyone had a big party']) },
          stop('The end!'),
        ],
      },
    ],
  };

  // ---- picture captions (1Wc.03)
  const CAPTIONS1 = [
    [['Three little pigs left home.', '🐷🐷🐷'], ['The first pig built a house of straw.', '🐷🌾'], ['The second pig built a house of sticks.', '🐷🪵'],
      ['The third pig built a house of bricks.', '🐷🧱'], ['The wolf blew down the straw house.', '🐺💨'], ['The wolf could not blow down the brick house!', '🐺❌']],
    [['Goldilocks went into the bears’ house.', '👧🏠'], ['She ate Baby Bear’s porridge.', '🥣'], ['She broke Baby Bear’s chair.', '🪑💥'],
      ['She fell asleep in Baby Bear’s bed.', '🛏️😴'], ['The three bears came home.', '🐻🐻🐻'], ['Goldilocks ran away!', '👧💨']],
    [['An old woman baked a gingerbread man.', '👵🍪'], ['He jumped up and ran away.', '🍪🏃'], ['The old woman chased him.', '👵🏃'],
      ['A cow and a horse chased him too.', '🐄🐴'], ['A fox said he would help him cross the river.', '🦊🌊'], ['Snap! The fox ate him up.', '🦊😋']],
  ];
  MATS.jigsawcap1 = {
    title: '🧩 Picture caption jigsaws', howTo: 'Drag a picture to its caption, or tap it and then tap the space.', intro: 'Retell the story. Read each caption, then find the picture that matches it.',
    jigsaw: true, build: 'caption1', buildLabel: '🧱 Build a caption', slotWord: 'picture', trayLabel: 'Pictures:',
    sets: { stories: { label: '📚 Story captions', tip: 'Read each caption from the top. Which picture shows it?', grouped: true, ordered: true, clue: true, picPieces: true,
      wrongMsg: (caption, pic) => `${nopeLine('')} That picture shows: ${caption}`,
      pairs: CAPTIONS1.flatMap((story, g) => story.map(([cap, pic]) => [cap, pic, '', cap, '', '', g])) } },
  };
  const CAP1 = [['The first pig', 'built a house of straw'], ['The big bad wolf', 'blew the house down'], ['Goldilocks', 'ate the porridge'], ['The three bears', 'came home'], ['The fox', 'ate the gingerbread man']];
  const CAPTIONS1_UNIT = {
    id: 'captions1', codes: '1Wc.03 · 1Wc.02', title: 'Retelling a story with picture captions', short: 'Picture captions', icon: '🖼️', mats: ['jigsawcap1'],
    teach: [
      'A <strong>caption</strong> is a sentence that tells us what is happening in a picture.',
      'We can <strong>retell</strong> a story we know by writing a caption for each picture.',
      'Say your caption out loud first, then write it with a capital letter and a full stop.',
    ],
    patterns: [{
      id: 'caption1', name: 'Write a caption', blurb: 'Who is in the picture, and what are they doing?',
      slots: [
        { part: 'subject', label: 'who?', opts: CAP1.map(([s]) => o(s)) },
        { part: 'prepphrase', label: 'what are they doing?', opts: CAP1.map(([s, r]) => o(r, { need: [s] })) },
        stop('That’s a great caption!'),
      ],
    }],
  };

  // a/an jigsaw: picture + noun → the phrase with the right article; tricksters have the wrong one
  const AN1 = 'an: it starts with a vowel sound (a, e, i, o, u).', A1 = 'a: it starts with a consonant sound.';
  const ARTJ1 = [
    ['cat', 'a cat', '🐱', 'I have a cat.', A1, 'an cat'], ['dog', 'a dog', '🐶', 'We saw a dog in the park.', A1, 'an dog'],
    ['ball', 'a ball', '⚽', 'Sam kicked a ball.', A1, 'an ball'], ['hat', 'a hat', '🎩', 'Mia has a hat with a feather.', A1, 'an hat'],
    ['bus', 'a bus', '🚌', 'We went to school on a bus.', A1, 'an bus'], ['frog', 'a frog', '🐸', 'A frog jumped into the pond.', A1, 'an frog'],
    ['pig', 'a pig', '🐷', 'The farmer has a pig.', A1, 'an pig'], ['cup', 'a cup', '☕', 'Grandma drank a cup of tea.', A1, 'an cup'],
    ['apple', 'an apple', '🍎', 'I ate an apple.', AN1, 'a apple'], ['egg', 'an egg', '🥚', 'The hen laid an egg.', AN1, 'a egg'],
    ['owl', 'an owl', '🦉', 'An owl hooted in the tree.', AN1, 'a owl'], ['umbrella', 'an umbrella', '☂️', 'Take an umbrella – it’s raining!', AN1, 'a umbrella'],
    ['ant', 'an ant', '🐜', 'An ant crawled up my leg.', AN1, 'a ant'], ['octopus', 'an octopus', '🐙', 'We saw an octopus at the aquarium.', AN1, 'a octopus'],
    ['elephant', 'an elephant', '🐘', 'An elephant has a long trunk.', AN1, 'a elephant'], ['ice cream', 'an ice cream', '🍦', 'I bought an ice cream.', AN1, 'a ice cream'],
  ];
  MATS.jigsawart1 = {
    title: '🧩 a or an? jigsaws', intro: 'Find the right words for each picture: a or an? Watch out for the tricksters.',
    jigsaw: true, build: 'aan', buildLabel: '🧱 Build a sentence with a or an', slotWord: 'words', trayLabel: 'a or an?',
    sets: { aan: { label: '🍎 a or an?', tip: 'Say it out loud. Use an before a, e, i, o, u (an apple). Use a before other letters (a cat).', decoys: 3,
      wrongMsg: (noun, phrase) => `${nopeLine('')} ‘${phrase}’ goes with the ${noun} picture.`,
      trickMsg: (fake, real) => `‘${fake}’ is a trickster. We say ‘${real[1]}’ because ${real[1].startsWith('an ') ? `${real[0]} starts with a vowel sound` : `${real[0]} starts with a consonant sound`}. Keep the tricksters in the tray.`,
      trickEnd: ' have the wrong word.', pairs: ARTJ1 } },
  };
  ARTICLES1.mats = ARTICLES1.mats.concat('jigsawart1');
  // capitals jigsaw: fix the word – names, places, days and I need a capital; ordinary words don't
  const NAME1 = 'Names start with a capital letter.', PLACE1 = 'Names of places start with a capital letter.', DAY1 = 'Days of the week start with a capital letter.';
  const CAPJ1_NAMES = [
    ['sam (a boy’s name)', 'Sam', '👦', 'Sam is my best friend.', NAME1, 'sam'],
    ['mia (a girl’s name)', 'Mia', '👧', 'Mia likes to paint.', NAME1, 'mia'],
    ['ben (a boy’s name)', 'Ben', '🚲', 'Ben rode his bike to the park.', NAME1, 'ben'],
    ['ella (a girl’s name)', 'Ella', '🎤', 'Ella sang a song.', NAME1, 'ella'],
    ['rex (a dog’s name)', 'Rex', '🐕', 'Rex wagged his tail.', 'Pets’ names start with a capital letter too.', 'rex'],
    ['i (me!)', 'I', '🙋', 'I like ice cream.', 'We always write I as a capital letter.', 'i'],
    ['london (a city)', 'London', '🏙️', 'We went to London on the train.', PLACE1, 'london'],
    ['spain (a country)', 'Spain', '🏖️', 'Grandma lives in Spain.', PLACE1, 'spain'],
    ['wales (a country)', 'Wales', '⛰️', 'Wales has lots of mountains.', PLACE1, 'wales'],
    ['monday (a day)', 'Monday', '🏊', 'On Monday we go swimming.', DAY1, 'monday'],
    ['friday (a day)', 'Friday', '🎉', 'On Friday we have a party.', DAY1, 'friday'],
  ];
  const NOCAP1 = (w) => `‘${w}’ is not a name, so it doesn’t need a capital letter.`;
  const CAPJ1_COMMON = [
    ['dog (an animal)', 'dog', '🐶', 'The dog barked at the postman.'], ['cat (an animal)', 'cat', '🐱', 'The cat sat on the wall.'],
    ['ball (a toy)', 'ball', '⚽', 'We kicked the ball.'], ['park (a place to play)', 'park', '🛝', 'We played in the park.'],
    ['girl (a child)', 'girl', '👧', 'The girl waved to her mum.'], ['apple (a fruit)', 'apple', '🍎', 'I ate a red apple.'],
    ['town (a place)', 'town', '🏘️', 'We walked into town.'], ['day (a time)', 'day', '☀️', 'It was a sunny day.'],
  ].map(([c, w, pic, sent]) => [c, w, pic, sent, NOCAP1(w), w[0].toUpperCase() + w.slice(1)]);
  const capTrick1 = (fake, real) => `‘${fake}’ is a trickster! ${real[4]} It should be ‘${real[1]}’.`;
  MATS.jigsawcap1b = {
    title: '🧩 Capital letter jigsaws', intro: 'Each orange piece shows a word in small letters. How should it be written? Does it need a capital letter?',
    jigsaw: true, build: 'names', buildLabel: '🧱 Build a sentence with names', slotWord: 'word', trayLabel: 'How do we write it?',
    sets: {
      names: { label: '🔠 Names and I', tip: 'Names of people, pets, places and days (and the word I) always start with a capital letter.', clue: true, decoys: 3,
        wrongMsg: (clue, word) => `${nopeLine('')} ‘${word}’ goes with another piece.`, trickMsg: capTrick1, trickEnd: ' are written the wrong way.', pairs: CAPJ1_NAMES },
      mixed: { label: '🤔 Capital or not?', tip: 'Only names, places, days and I need a capital letter. Ordinary words like dog and park don’t.', clue: true, decoys: 3,
        wrongMsg: (clue, word) => `${nopeLine('')} ‘${word}’ goes with another piece.`, trickMsg: capTrick1, trickEnd: ' are written the wrong way.', mix: ['names', 'common'] },
    },
  };
  MATS.jigsawcap1b.sets.common = { label: '', hidden: true, pairs: CAPJ1_COMMON };
  CAPITALS1.mats = (CAPITALS1.mats || []).concat('jigsawcap1b');
  // 'and' jigsaw: things that go together, and two short sentences joined into one
  const ANDW1 = [
    ['fish', 'chips', '🐟', 'We had fish and chips for tea.'], ['salt', 'pepper', '🧂', 'Pass the salt and pepper, please.'],
    ['bucket', 'spade', '🪣', 'I took my bucket and spade to the beach.'], ['knife', 'fork', '🍴', 'Use your knife and fork.'],
    ['socks', 'shoes', '🧦', 'Put on your socks and shoes.'], ['bat', 'ball', '🏏', 'We played with a bat and ball.'],
    ['cup', 'saucer', '☕', 'Grandma has a cup and saucer.'], ['mum', 'dad', '👨‍👩‍👧', 'My mum and dad came to watch.'],
    ['bread', 'butter', '🍞', 'I like bread and butter.'], ['boys', 'girls', '👦👧', 'Good morning, boys and girls!'],
    ['pen', 'paper', '✏️', 'Get a pen and paper.'], ['toothbrush', 'toothpaste', '🪥', 'I need my toothbrush and toothpaste.'],
  ].map(([a, b, pic, sent]) => [`${a} and ___`, b, pic, sent, '‘and’ joins the two words.']);
  const ANDC1 = [
    ['The dog barked', 'the cat ran away', '🐱💨'], ['I ate my lunch', 'I played outside', '⚽'],
    ['Mum read a story', 'we went to sleep', '😴'], ['The sun came out', 'the birds sang', '🐦'],
    ['It started to rain', 'we got wet', '☔'], ['Sam fell over', 'he hurt his knee', '🩹'],
    ['We went to the beach', 'we built a sandcastle', '🏰'], ['The bell rang', 'we went inside', '🏫'],
    ['Mia found a shell', 'she kept it', '🐚'], ['The baby cried', 'Dad picked her up', '🍼'],
  ].map(([a, b, pic]) => [`${a} and ___`, b, pic, `${a} and ${b}.`, '‘and’ joins two sentences into one.']);
  MATS.jigsawand1 = {
    title: '🧩 Joining with and jigsaws', intro: 'What comes after and?',
    jigsaw: true, build: 'clauses', buildLabel: '🧱 Build a sentence with and', slotWord: 'words', trayLabel: 'What comes after and?',
    sets: {
      words: { label: '🍟 Join two words', tip: 'Which two things go together? fish and chips, bucket and spade…', clue: true,
        wrongMsg: (clue, word) => `${nopeLine('')} ‘${word}’ goes with another word. Say it out loud: does it sound right?`, pairs: ANDW1 },
      clauses: { label: '🔗 Join two sentences', tip: 'Look at the picture. What happened next? and joins the two parts into one sentence.', clue: true,
        wrongMsg: (clue, word) => `${nopeLine('look')} Look at the pictures: ‘${word}’ goes with another sentence.`, pairs: ANDC1 },
    },
  };
  AND1.mats = (AND1.mats || []).concat('jigsawand1');
  Y1.unshift(SENTENCES1, CAPITALS1, AND1, ARTICLES1);
  Y1.push(PLURALS1, RHYMING1, ENDINGS1, SEQUENCE1, STORYLANG1, CAPTIONS1_UNIT);

  // ------------------------------------------------------------------ grammar units added after the curriculum check
  // (skills the school teaches earlier than Cambridge, and objectives that had no unit)
  const TAB_COLOURS = [['#862E9C', '#F8F0FC'], ['#B3470B', '#FFF4E6'], ['#1864AB', '#E7F5FF'], ['#237032', '#EBFBEE']];
  /** a tabbed poster. Each tab: [name, rule, examples, note, pattern to build, button words] */
  const tabMat = (title, intro, tabs) => ({ title, intro, noun: 'example', tabs: tabs.map(([name, rule, examples, note, build, buildLabel], i) => ({
    key: 't' + i, name, title: name, colour: TAB_COLOURS[i % 4][0], soft: TAB_COLOURS[i % 4][1], rule, examples, note, build, buildLabel, words: {} })) });
  const need = (n, more) => Object.assign({ need: [].concat(n) }, more);
  const badFor = (n, msg) => Object.assign({ need: [].concat(n) }, bad(msg));
  const COMMA = (note) => ({ part: 'punct', label: 'comma', opts: [o(',', note ? { note } : {})] });

  // ---- Year 1: question marks and exclamation marks
  const ASK1 = ['Where is my hat', 'Can I play too', 'What is your name', 'Is it lunch time'], TELL1 = ['The dog is asleep', 'I have a red bag', 'We like jam'];
  const ENDMARKS1 = {
    id: 'endmarks1', title: 'Question marks and exclamation marks', short: 'Question marks', icon: '❓', mats: ['endmarks1'],
    teach: [
      'A <strong>question</strong> asks something. It ends with a <strong>question mark</strong>: <em>Where is my hat?</em>',
      'An <strong>exclamation mark</strong> shows a big feeling or a loud voice: <em>Help me!</em>',
      'A sentence that tells us something ends with a <strong>full stop</strong>: <em>The dog is asleep.</em>',
    ],
    patterns: [
      { id: 'ask', name: 'Ask or tell?', blurb: 'Does it ask something or tell us something?', slots: [
        { part: 'mainclause', label: 'sentence', opts: each(ASK1.concat(TELL1)) },
        { part: 'punct', label: 'end mark', opts: [
          o('?', { note: 'It asks something, so it needs a question mark.', wrong: [wrongIf(TELL1, 'This sentence tells us something. It needs a full stop.')] }),
          o('.', { note: 'It tells us something, so it needs a full stop.', wrong: [wrongIf(ASK1, 'This sentence asks something. It needs a question mark.')] })] }] },
      { id: 'shout', name: 'Big feelings', blurb: 'Which mark shows a loud voice or a big feeling?', slots: [
        { part: 'mainclause', label: 'loud words', opts: each(['Help me', 'Look out', 'Stop that', 'We won']) },
        { part: 'punct', label: 'end mark', opts: [
          o('!', { note: 'The exclamation mark shows a loud voice or a big feeling.' }),
          o('?', bad('Nobody is asking anything. Use the mark that shows a loud voice.')),
          o('.', bad('A full stop is calm. Use the mark that shows a loud voice.'))] }] },
    ],
    changes: [
      change('Where is my teddy.', 'Fix the end mark.', [['mainclause', 'Where is my teddy'], ['punct', '?', [['.', 'It asks something, so it needs a question mark.']]]]),
      change('look out!', 'Fix the start.', [['mainclause', 'Look out', [['look out', 'Every sentence starts with a capital letter.']]], ['punct', '!']]),
    ],
  };
  MATS.endmarks1 = tabMat('❓ Which end mark?', 'Tap a mark to see when we use it.', [
    ['? Question mark', 'Use it when you ask something.', [['Where is my hat**?**'], ['Can I play too**?**']], 'Questions often start with who, what, where, when, why or how.', 'ask', 'a question'],
    ['! Exclamation mark', 'Use it for a loud voice or a big feeling.', [['Help me**!**'], ['We won**!**']], 'One exclamation mark is enough.', 'shout', 'a loud sentence'],
    ['. Full stop', 'Use it when you tell someone something.', [['The dog is asleep**.**'], ['We like jam**.**']], 'Most sentences end with a full stop.', 'ask', 'a sentence'],
  ]);

  // ---- Year 2: contractions
  const CON2_A = [['I’m', 'I am', 'good at drawing'], ['It’s', 'It is', 'a sunny day'], ['We’ll', 'We will', 'play after lunch'], ['He’s', 'He is', 'in my class'], ['They’re', 'They are', 'building a den']];
  const CON2_B = [['Mum', 'didn’t', 'did not', 'hear the phone', 'didnt'], ['The boat', 'wasn’t', 'was not', 'very big', 'was’nt'], ['We', 'haven’t', 'have not', 'had our lunch yet', 'have’nt'], ['Ben', 'can’t', 'cannot', 'find his shoe', 'cant'], ['The ducks', 'don’t', 'do not', 'like the snow', 'do’nt']];
  const CONTRACTIONS2 = {
    id: 'contractions2', title: 'Apostrophes: I’m, don’t, can’t', short: 'Contractions', icon: '❜', mats: ['jigsawcon2', 'contractions2'],
    teach: [
      'We can squash two words together to make one shorter word: <em>do not → don’t</em>. It is called a <strong>contraction</strong>.',
      'The <strong>apostrophe ( ’ )</strong> goes where the letters are missing: <em>do n<strong>o</strong>t → don<strong>’</strong>t</em>.',
      'We use contractions when we talk and in friendly writing.',
    ],
    patterns: [
      { id: 'start', name: 'I’m, it’s, we’ll', blurb: 'Choose a short form to start the sentence.', slots: [
        { part: 'contraction', opts: CON2_A.map(([c, full]) => o(c, { full, note: `${c} is short for ‘${full}’.` })).concat([
          o('Im', bad('A letter is missing: I am → I’m. Put an apostrophe in its place.')), o('Its', bad('A letter is missing: it is → it’s. Put an apostrophe in its place.'))]) },
        { part: 'mainclause', label: 'rest of the sentence', opts: CON2_A.map(([c, , rest]) => o(rest, need(c))) }, stop('The apostrophe shows where letters are missing.')] },
      { id: 'not', name: 'Short forms with not', blurb: 'The apostrophe takes the place of the o in ‘not’.', slots: [
        { part: 'subject', opts: CON2_B.map(([s]) => o(s)) },
        { part: 'contraction', opts: CON2_B.flatMap(([s, c, full, , fake]) => [o(c, need(s, { full, note: `${c} is short for ‘${full}’.` })), o(fake, badFor(s, `The apostrophe goes where the missing letters were: ${full} → ${c}.`))]) },
        { part: 'mainclause', label: 'rest of the sentence', opts: CON2_B.map(([s, , , rest]) => o(rest, need(s))) }, stop('The apostrophe shows where letters are missing.')] },
    ],
    changes: [
      change('I dont like peas.', 'Add the missing apostrophe.', [['subject', 'I'], ['contraction', o('don’t', { full: 'do not' }), [['dont', 'The o is missing from ‘not’, so put an apostrophe there.'], ['do’nt', 'The apostrophe goes where the o was: do n(o)t → don’t.']]], ['mainclause', 'like peas'], ['punct', '.']]),
      change('She is my sister.', 'Make ‘She is’ into one short word.', [['contraction', o('She’s', { full: 'She is' }), [['Shes', 'The i is missing, so put an apostrophe there.'], ['Sh’es', 'The apostrophe goes where the i was: she (i)s → she’s.']]], ['mainclause', 'my sister'], ['punct', '.']]),
    ],
  };
  const CONJ2_NOT = [
    ['do not', 'don’t', '🧦', 'I don’t like wet socks.', 'The o in ‘not’ is missing.', 'do’nt'], ['did not', 'didn’t', '⏰', 'We didn’t hear the bell.', 'The o in ‘not’ is missing.', 'did’nt'],
    ['is not', 'isn’t', '🌧️', 'It isn’t raining now.', 'The o in ‘not’ is missing.', 'is’nt'], ['cannot', 'can’t', '🐧', 'Penguins can’t fly.', 'The n and o are missing.', 'ca’nt'],
    ['was not', 'wasn’t', '🍲', 'The soup wasn’t hot.', 'The o in ‘not’ is missing.', 'was’nt'], ['has not', 'hasn’t', '🚌', 'The bus hasn’t come yet.', 'The o in ‘not’ is missing.', 'has’nt']];
  const CONJ2_BE = [
    ['I am', 'I’m', '🙋', 'I think I’m next.', 'The a in ‘am’ is missing.', 'Im'], ['it is', 'it’s', '☀️', 'Today it’s sunny.', 'The i in ‘is’ is missing.', 'i’ts'],
    ['we are', 'we’re', '🏖️', 'Now we’re at the beach.', 'The a in ‘are’ is missing.', 'w’ere'], ['she is', 'she’s', '👧', 'I know she’s my friend.', 'The i in ‘is’ is missing.', 'sh’es'],
    ['they are', 'they’re', '🐶', 'I think they’re asleep.', 'The a in ‘are’ is missing.', 'the’yre'], ['we will', 'we’ll', '🎂', 'Later we’ll eat the cake.', 'The w and i are missing.', 'wel’l']];
  const conWrong2 = (full, short) => `${nopeLine('')} ‘${short}’ is short for something else.`;
  MATS.jigsawcon2 = {
    title: '🧩 Contraction jigsaws', intro: 'Which short word matches the two words?', jigsaw: true, build: 'not', buildLabel: '🧱 Build a sentence', slotWord: 'short form', trayLabel: 'Short forms:',
    sets: {
      not: { label: '🚫 Words with not', tip: 'The apostrophe takes the place of the o in ‘not’: do not → don’t.', wrongMsg: conWrong2, pairs: CONJ2_NOT },
      be: { label: '🙋 I’m, it’s, we’ll', tip: 'Look for the letters that are missing: it is → it’s.', wrongMsg: conWrong2, pairs: CONJ2_BE },
      tricks: { label: '🕵️ Spot the tricksters', tip: 'Two pieces are tricksters: the apostrophe is missing or in the wrong place. Keep them in the tray.', decoys: true, wrongMsg: conWrong2,
        trickMsg: (fake, real) => `‘${fake}’ is a trickster. ${real[4]} We write ‘${real[1]}’.`, trickEnd: ' have the apostrophe wrong.', mix: ['not', 'be'] },
    },
  };
  MATS.contractions2 = tabMat('❜ Where does the apostrophe go?', 'It goes where the letters are missing.', [
    ['With not', 'The o in ‘not’ is missing.', [['do n**o**t', 'don**’**t'], ['is n**o**t', 'isn**’**t']], '‘will not’ is a tricky one. It changes to ‘won’t’.', 'not', 'a sentence'],
    ['With am, is and are', 'The first letter of ‘am’, ‘is’ or ‘are’ is missing.', [['I **a**m', 'I**’**m'], ['it **i**s', 'it**’**s'], ['we **a**re', 'we**’**re']], 'Say the two words slowly, then say the short word.', 'start', 'a sentence'],
  ]);

  // ---- Year 2: belonging (one owner)
  const OWN2 = [['The dog', 'bowl', ['was empty', 'was full of water']], ['Sam', 'bike', ['was bright blue', 'was in the shed']], ['The king', 'crown', ['was made of gold', 'fell into the moat']], ['The baby', 'teddy', ['had one ear', 'was under the cot']], ['My teacher', 'mug', ['was on the desk', 'had a cat on it']]];
  const POSSESSION2 = {
    id: 'possession2', title: 'Whose is it? Apostrophe and s', short: 'Whose is it?', icon: '❜', mats: ['possession2'],
    teach: [
      'We add <strong>’s</strong> to show that something <strong>belongs</strong> to someone: <em>the king<strong>’s</strong> crown</em>.',
      'It works for people, animals and names: <em>the dog’s bowl</em>, <em>Sam’s bike</em>.',
      'Don’t use an apostrophe just because there is <strong>more than one</strong>: <em>two dogs</em>, not <em>two dog’s</em>.',
    ],
    patterns: [{ id: 'whose', name: 'Whose is it?', blurb: 'Choose the owner, add ’s, then choose what belongs to them.', slots: [
      { part: 'nounphrase', label: 'owner', opts: OWN2.map(([w]) => o(w)) },
      { part: 'punct', label: 'belonging', opts: [o('’s', { note: 'The ’s shows that something belongs to the owner.' }), o('’', bad('There is one owner, so we need an s as well: ’s.'))] },
      { part: 'noun', label: 'what they own', opts: OWN2.map(([w, t]) => o(t, need(w))) },
      { part: 'mainclause', label: 'rest of the sentence', opts: OWN2.flatMap(([w, , ends]) => ends.map((x) => o(x, need(w)))) }, stop('A full stop ends the sentence.')] }],
    changes: [
      change('The cats tail was fluffy. (There is one cat.)', 'Show that the tail belongs to the cat.', [['nounphrase', 'The cat'], ['punct', '’s', [['’', 'There is one cat, so add ’s.']]], ['noun', 'tail'], ['mainclause', 'was fluffy'], ['punct', '.']]),
      change('I can see two duck’s.', 'Fix the last word.', [['mainclause', 'I can see two'], ['noun', 'ducks', [['duck’s', 'Nothing belongs to the duck. There is just more than one, so add s.']]], ['punct', '.']]),
    ],
  };
  MATS.possession2 = tabMat('❜ Whose is it?', 'Add ’s to the owner.', [
    ['People and animals', 'Add ’s to the owner.', [['the crown of the king', 'the king**’s** crown'], ['the bowl of the dog', 'the dog**’s** bowl']], 'Ask yourself: who does it belong to?', 'whose', 'a sentence'],
    ['Names', 'Add ’s to the name.', [['the bike that belongs to Sam', 'Sam**’s** bike'], ['the hat that belongs to Mia', 'Mia**’s** hat']], 'Names still need a capital letter.', 'whose', 'a sentence'],
    ['Watch out', 'More than one does not need an apostrophe.', [['We saw two dog**s**.'], ['I ate three apple**s**.']], 'If nothing belongs to it, just add s.', 'whose', 'a sentence'],
  ]);

  // ---- Year 3: although
  const ALTH3 = [['We played outside', 'we played outside', 'it was raining'], ['Ben finished the race', 'Ben finished the race', 'his legs ached'], ['The cat was still hungry', 'the cat was still hungry', 'it had just eaten'], ['I enjoyed the film', 'I enjoyed the film', 'it was a bit scary'], ['The soup tasted good', 'the soup tasted good', 'it looked very green']];
  const ALTHOUGH3 = {
    id: 'although3', codes: '3Wg.05', title: 'Joining clauses with although', short: 'Although', icon: '🔗', mats: ['although3'],
    teach: [
      '<strong>although</strong> joins two clauses when the second one is a <strong>surprise</strong>: <em>We played outside although it was raining.</em>',
      '<strong>even though</strong> means nearly the same, but it is a little stronger.',
      'Don’t mix it up with <strong>because</strong>, which gives a <strong>reason</strong>: <em>We stayed inside because it was raining.</em>',
      '⭐ Challenge: start with ‘Although’ and put a <strong>comma</strong> between the clauses: <em>Although it was raining, we played outside.</em>',
    ],
    patterns: [
      { id: 'middle', name: 'Although in the middle', blurb: 'Join two clauses to show a surprise.', brackets: [{ from: 1, to: 2, part: 'subclause', label: 'subordinate clause' }], slots: [
        { part: 'mainclause', opts: ALTH3.map(([m]) => o(m)) },
        { part: 'conjs', opts: [o('although', { note: '‘although’ shows that this is a surprise.' }), o('even though', { note: '‘even though’ is a stronger way to say ‘although’.' }),
          o('because', bad('‘because’ gives a reason. This is a surprise, so use although or even though.')), o('so', bad('‘so’ tells us what happened next. This is a surprise, so use although or even though.'))] },
        { part: 'subclause', label: 'the surprise', opts: ALTH3.map(([m, , s]) => o(s, need(m))) }, stop('The two clauses make one sentence, with one full stop.')] },
      { id: 'front', name: 'Although at the start', blurb: 'Start with the surprise, then add a comma.', brackets: [{ from: 0, to: 1, part: 'subclause', label: 'subordinate clause' }], slots: [
        { part: 'conjs', opts: [o('Although', { note: 'The subordinate clause comes first this time.' }), o('Even though', { note: 'The subordinate clause comes first this time.' })] },
        { part: 'subclause', label: 'the surprise', opts: ALTH3.map(([, , s]) => o(s)) },
        { part: 'punct', label: 'comma', opts: [o(',', { note: 'The comma shows where the main clause begins.' }), o('.', bad('The sentence isn’t finished. Use a comma, then add the main clause.'))] },
        { part: 'mainclause', opts: ALTH3.map(([, m, s]) => o(m, need(s))).concat(o('but we carried on', bad('You already have a conjunction at the start, so you don’t need ‘but’.'))) }, stop('One sentence, with one full stop at the end.')] },
    ],
    changes: [
      change('Mia ate an ice cream. It was very cold.', 'Join them with a word that shows a surprise.', [['mainclause', 'Mia ate an ice cream'], ['conjs', 'although', [['because', 'The cold isn’t the reason. It is a surprise, so use although.'], ['so', 'It is a surprise, so use although.']]], ['subclause', 'it was very cold', [['It was very cold', 'It’s in the middle of the sentence now, so ‘it’ doesn’t need a capital letter.']]], ['punct', '.']]),
      change('Although it was late, but we kept reading.', 'There is one conjunction too many. Fix it.', [['conjs', 'Although'], ['subclause', 'it was late'], ['punct', ','], ['mainclause', 'we kept reading', [['but we kept reading', '‘Although’ already joins the clauses, so take out ‘but’.']]], ['punct', '.']]),
    ],
  };
  MATS.although3 = tabMat('🔗 although or because?', 'One shows a surprise. The other gives a reason.', [
    ['although', 'It shows a surprise.', [['We played outside **although** it was raining.'], ['Ben finished the race **although** his legs ached.']], '‘even though’ works in the same way.', 'middle', 'a sentence with although'],
    ['Although at the start', 'Put a comma before the main clause.', [['We played outside although it was raining.', '**Although** it was raining**,** we played outside.']], 'Don’t add ‘but’ as well.', 'front', 'a sentence that starts with Although'],
    ['because', 'It gives a reason.', [['We stayed inside **because** it was raining.'], ['Ben sat down **because** his legs ached.']], 'Ask why. If the clause answers, use because.', 'middle', 'a sentence with although'],
  ]);

  // ---- Year 3: present perfect
  const PERF3 = [['Mia', 'has', 'lost', 'her front tooth', 'losed', 'lost', 'loses'], ['The builders', 'have', 'finished', 'the wall', 'finish', 'finished'], ['I', 'have', 'eaten', 'all my lunch', 'ate', 'ate'], ['Our teacher', 'has', 'written', 'a message on the board', 'wrote', 'wrote'], ['The birds', 'have', 'flown', 'away', 'flew', 'flew'], ['Dad', 'has', 'broken', 'his glasses', 'broke', 'broke']];
  const PERF3_HAS = PERF3.filter((x) => x[1] === 'has').map((x) => x[0]), PERF3_HAVE = PERF3.filter((x) => x[1] === 'have').map((x) => x[0]);
  const PERFECT3 = {
    id: 'perfect3', title: 'Present perfect: has eaten, have finished', short: 'Present perfect', icon: '⏳', mats: ['perfect3'],
    teach: [
      'The <strong>present perfect</strong> uses <strong>have</strong> or <strong>has</strong> with a verb: <em>Mia has lost her front tooth.</em>',
      'It tells us about something that has happened and <strong>still matters now</strong>: there is still a gap in Mia’s teeth.',
      'Use <strong>has</strong> with he, she, it or one person. Use <strong>have</strong> with I, you, we, they or more than one.',
      'Some verbs change: <em>ate → has eaten</em>, <em>wrote → has written</em>, <em>broke → has broken</em>.',
      'If you say <strong>when</strong> it happened, use the simple past: <em>Yesterday, Mia lost her front tooth.</em>',
    ],
    patterns: [
      { id: 'perfect', name: 'has or have?', blurb: 'Match has or have to who it is about, then choose the verb.', slots: [
        { part: 'subject', opts: PERF3.map(([s]) => o(s)) },
        { part: 'aux', opts: [o('has', { note: 'Use ‘has’ for one person or thing.', wrong: [wrongIf(PERF3_HAVE, 'Use ‘have’ with I, you, we, they or more than one.')] }), o('have', { note: 'Use ‘have’ with I, you, we, they or more than one.', wrong: [wrongIf(PERF3_HAS, 'This is one person, so use ‘has’.')] })] },
        { part: 'verb', opts: PERF3.flatMap(([s, a, pp, , no]) => [o(pp, need(s)), o(no, badFor(s, `After ‘${a}’, we say ‘${pp}’: ${a} ${pp}.`))]) },
        { part: 'object', label: 'rest', opts: PERF3.map(([s, , , r]) => o(r, need(s, { part: r === 'away' ? 'adverb' : 'object' }))) }, stop('It has happened, and it still matters now.')] },
      { id: 'when', name: 'We know when', blurb: 'We are told when it happened, so use the simple past.', slots: [
        { part: 'time', opts: each(['Yesterday', 'Last week']) }, COMMA('A comma follows the time words at the start.'),
        { part: 'subject', opts: PERF3.filter(([s]) => s !== 'I' && s !== 'The birds').map(([s]) => o(s[0] === 'T' || s[0] === 'O' ? s[0].toLowerCase() + s.slice(1) : s)) },
        { part: 'verb', opts: PERF3.filter(([s]) => s !== 'I' && s !== 'The birds').flatMap(([s, a, pp, , , past]) => { const k = s[0] === 'T' || s[0] === 'O' ? s[0].toLowerCase() + s.slice(1) : s; return [o(past, need(k, { note: 'We know when it happened, so use the simple past.' })), o(`${a} ${pp}`, badFor(k, `We know when it happened, so use the simple past: ‘${past}’.`))]; }) },
        { part: 'object', opts: PERF3.filter(([s]) => s !== 'I' && s !== 'The birds').map(([s, , , r]) => o(r, need(s[0] === 'T' || s[0] === 'O' ? s[0].toLowerCase() + s.slice(1) : s))) }, stop('The time words tell us it is finished.')] },
    ],
    changes: [
      change('Somebody has ate my porridge!', 'Fix the verb.', [['subject', 'Somebody'], ['aux', 'has'], ['verb', 'eaten', [['ate', 'After ‘has’, we say ‘eaten’.'], ['eated', '‘eated’ isn’t a real word. After ‘has’, we say ‘eaten’.']]], ['object', 'my porridge'], ['punct', '!']]),
      change('We has seen this film before.', 'Match has or have to ‘We’.', [['subject', 'We'], ['aux', 'have', [['has', 'Use ‘have’ with ‘we’.']]], ['verb', 'seen'], ['object', 'this film before'], ['punct', '.']]),
    ],
  };
  MATS.perfect3 = tabMat('⏳ have or has?', 'Has it happened, and does it still matter now?', [
    ['has', 'Use has with he, she, it or one person.', [['Mia **has lost** her front tooth.'], ['The bus **has gone**.']], 'It happened before now, but it still matters.', 'perfect', 'a sentence'],
    ['have', 'Use have with I, you, we, they or more than one.', [['I **have eaten** all my lunch.'], ['The birds **have flown** away.']], 'In speech we often say I’ve, we’ve and they’ve.', 'perfect', 'a sentence'],
    ['Verbs that change', 'Some verbs have a special form after have or has.', [['She **wrote** a letter.', 'She **has written** a letter.'], ['We **saw** a fox.', 'We **have seen** a fox.'], ['He **broke** a cup.', 'He **has broken** a cup.']], 'We never say ‘has wrote’ or ‘have saw’.', 'perfect', 'a sentence'],
    ['We know when', 'If you say when it happened, use the simple past.', [['Dad **has broken** his glasses.', 'Yesterday, Dad **broke** his glasses.']], 'Look for words like yesterday, last week and in 2020.', 'when', 'a sentence that says when'],
  ]);

  // ---- Year 4: possession, one owner or more than one
  const OWN4 = [['The scout', 'one'], ['The scouts', 'many'], ['My cousin', 'one'], ['My cousins', 'many'], ['The children', 'odd'], ['The women', 'odd']];
  const own4 = (k) => OWN4.filter((x) => x[1] === k).map((x) => x[0]);
  const CLUE4 = [['There was only one pirate', 'pirate’s', 'pirates’', ['ship sank in the storm', 'map was torn in half']], ['There were three pirates', 'pirates’', 'pirate’s', ['ship sank in the storm', 'map was torn in half']],
    ['Just one farmer lived in the valley', 'farmer’s', 'farmers’', ['tractor was stuck in the mud', 'sheep had all escaped']], ['Two farmers lived in the valley', 'farmers’', 'farmer’s', ['tractor was stuck in the mud', 'sheep had all escaped']]];
  const POSSESSION4 = {
    id: 'possession4', codes: '4Wg.03 · 4Rg.02', title: 'Apostrophes for possession: one owner or more?', short: 'Possession', icon: '❜', mats: ['possession4'],
    teach: [
      'An apostrophe can show <strong>possession</strong>: something belongs to someone.',
      '<strong>One owner:</strong> add <strong>’s</strong>. <em>the scout<strong>’s</strong> tent</em> (one scout)',
      '<strong>More than one owner, ending in s:</strong> add only an <strong>apostrophe</strong>. <em>the scouts<strong>’</strong> tent</em> (several scouts)',
      '<strong>A plural that doesn’t end in s:</strong> add <strong>’s</strong>. <em>the children<strong>’s</strong> tent</em>, <em>the women<strong>’s</strong> tent</em>',
      'Write the owner first, then add the apostrophe. An ordinary plural doesn’t need one: <em>three scouts</em>.',
    ],
    patterns: [
      { id: 'owners', name: 'Whose is it?', blurb: 'Look at the end of the owner’s name, then choose.', slots: [
        { part: 'nounphrase', label: 'owner', opts: OWN4.map(([w]) => o(w)) },
        { part: 'punct', label: 'apostrophe', opts: [
          o('’s', { note: 'Add ’s to one owner, or to a plural that doesn’t end in s.', wrong: [wrongIf(own4('many'), 'This plural already ends in s, so just add an apostrophe.')] }),
          o('’', { note: 'The plural already ends in s, so add only an apostrophe.', wrong: [wrongIf(own4('one'), 'There is one owner, so add ’s.'), wrongIf(own4('odd'), 'This plural doesn’t end in s, so add ’s.')] })] },
        { part: 'noun', opts: each(['tent', 'team']) },
        { part: 'mainclause', label: 'rest of the sentence', opts: [o('blew away in the wind', need('tent')), o('was full of mud', need('tent')), o('won the match', need('team')), o('practised every week', need('team'))] }, stop('The apostrophe shows who it belongs to.')] },
      { id: 'howmany', name: 'How many owners?', blurb: 'The first sentence is a clue. How many owners are there?', slots: [
        { part: 'mainclause', label: 'clue', opts: CLUE4.map(([c]) => o(c)) }, stop('The clue sentence ends here.'),
        { part: 'determiner', opts: [o('The')] },
        { part: 'noun', label: 'owner', opts: CLUE4.flatMap(([c, yes, no]) => [o(yes, need(c, { note: /s’$/.test(yes) ? 'There is more than one owner, so the apostrophe goes after the s.' : 'There is one owner, so add ’s.' })), o(no, badFor(c, /s’$/.test(no) ? 'There is only one owner, so the apostrophe goes before the s.' : 'There is more than one owner, so the apostrophe goes after the s.'))]) },
        { part: 'mainclause', label: 'rest of the sentence', opts: merge(CLUE4.flatMap(([c, , , ends]) => ends.map((x) => o(x, need(c))))) }, stop('The apostrophe tells the reader how many owners there are.')] },
    ],
    changes: [
      change('The boys coats were wet. (There are four boys.)', 'Add the missing apostrophe.', [['nounphrase', 'The boys'], ['punct', '’', [['’s', '‘boys’ already ends in s, so just add an apostrophe.']]], ['noun', 'coats'], ['mainclause', 'were wet'], ['punct', '.']]),
      change('The mens hats blew off.', 'Add the missing apostrophe.', [['nounphrase', 'The men'], ['punct', '’s', [['’', '‘men’ is plural but doesn’t end in s, so add ’s.']]], ['noun', 'hats'], ['mainclause', 'blew off'], ['punct', '.']]),
    ],
  };
  MATS.possession4 = tabMat('❜ Where does the apostrophe go?', 'Find the owner first, then look at the last letter.', [
    ['One owner', 'Add ’s.', [['the tent of the scout', 'the scout**’s** tent'], ['the crown of the queen', 'the queen**’s** crown']], 'If a name ends in s, both James’s and James’ are correct.', 'owners', 'a sentence'],
    ['More than one', 'If the plural ends in s, add only an apostrophe.', [['the tent of the scouts', 'the scouts**’** tent'], ['the names of the girls', 'the girls**’** names']], 'Write the plural first. Then add the apostrophe.', 'howmany', 'a sentence with a clue'],
    ['Children, women, men', 'If the plural doesn’t end in s, add ’s.', [['the toys of the children', 'the children**’s** toys'], ['the team of the women', 'the women**’s** team']], '‘childrens’’ and ‘mens’’ are never right.', 'owners', 'a sentence'],
  ]);

  // ---- Year 4: pronouns for clarity, and possessive pronouns
  const MINE4 = [['This coat belongs to me', 'mine', 'my', '‘my’ goes before a noun: my coat. On its own, use ‘mine’.'], ['That bike belongs to you', 'yours', 'your’s', 'Possessive pronouns never have an apostrophe: yours.'], ['The red scarf belongs to Aisha', 'hers', 'her’s', 'Possessive pronouns never have an apostrophe: hers.'],
    ['The blue bag belongs to Tom', 'his', 'him', '‘him’ doesn’t show belonging. Use ‘his’.'], ['This tent belongs to us', 'ours', 'our', '‘our’ goes before a noun: our tent. On its own, use ‘ours’.'], ['The noisy dog belongs to the neighbours', 'theirs', 'there’s', '‘there’s’ means ‘there is’. Use ‘theirs’.']];
  const SWAP4 = [['The dragon opened its eyes', ['It', 'The huge beast'], 'The dragon', ['stretched its wings', 'breathed out a cloud of smoke']], ['The explorers reached the river', ['They', 'The tired travellers'], 'The explorers', ['looked for a bridge', 'filled their bottles']], ['Grandma unlocked the old box', ['She', 'The curious old lady'], 'Grandma', ['gasped in surprise', 'found a golden key']]];
  const PRONOUNS4 = {
    id: 'pronouns4', title: 'Pronouns: avoid repeating, and mine, yours, theirs', short: 'Pronouns', icon: '👉', mats: ['pronouns4'],
    teach: [
      'If you repeat the same noun again and again, your writing sounds clumsy. Swap it for a <strong>pronoun</strong> (it, she, they) or a <strong>different noun phrase</strong> (the huge beast).',
      'Make sure the reader still knows <strong>who or what</strong> you mean.',
      '<strong>Possessive pronouns</strong> show who something belongs to: <strong>mine, yours, his, hers, ours, theirs</strong>.',
      'Possessive pronouns stand on their own and <strong>never have an apostrophe</strong>: <em>The scarf is hers.</em>',
    ],
    patterns: [
      { id: 'mine', name: 'Whose is it?', blurb: 'Use the clue to choose the right possessive pronoun.', slots: [
        { part: 'mainclause', label: 'clue', opts: MINE4.map(([c]) => o(c)) }, stop('The clue sentence ends here.'), { part: 'mainclause', opts: [o('It is')] },
        { part: 'pronoun', label: 'possessive pronoun', opts: MINE4.flatMap(([c, yes, no, msg]) => [o(yes, need(c, { note: `‘${yes}’ shows who it belongs to.` })), o(no, badFor(c, msg))]) }, stop('The possessive pronoun stands on its own.')] },
      { id: 'swap', name: 'Don’t repeat the noun', blurb: 'Start the second sentence without repeating the noun.', slots: [
        { part: 'mainclause', label: 'first sentence', opts: SWAP4.map(([c]) => o(c)) }, stop('The first sentence ends here.'),
        { part: 'subject', opts: SWAP4.flatMap(([c, yes, no]) => yes.map((w, i) => o(w, need(c, { part: i ? 'nounphrase' : 'pronoun', note: 'The reader knows who or what you mean, and you haven’t repeated yourself.' }))).concat(o(no, badFor(c, `You have just used ‘${no}’. Try a pronoun or a different noun phrase.`)))) },
        { part: 'mainclause', label: 'rest of the sentence', opts: SWAP4.flatMap(([c, , , ends]) => ends.map((x) => o(x, need(c)))) }, stop('The two sentences are linked by the pronoun or noun phrase.')] },
    ],
    changes: [
      change('That football is her’s.', 'Fix the possessive pronoun.', [['mainclause', 'That football is'], ['pronoun', 'hers', [['her’s', 'Possessive pronouns never have an apostrophe.'], ['her', '‘her’ goes before a noun: her football. On its own, use ‘hers’.']]], ['punct', '.']]),
      change('Ravi picked up the book. Ravi opened the book.', 'Use pronouns in the second sentence.', [['mainclause', 'Ravi picked up the book'], ['punct', '.'], ['pronoun', 'He', [['Ravi', 'Swap the name for a pronoun.'], ['It', '‘It’ would mean the book. Ravi is a person here, so use ‘He’.']]], ['verb', 'opened'], ['pronoun', 'it', [['the book', 'Swap ‘the book’ for a pronoun too.'], ['them', 'There is only one book.']]], ['punct', '.']]),
    ],
  };
  MATS.pronouns4 = tabMat('👉 Pronouns at work', 'Avoid repeating, and show who owns something.', [
    ['Avoid repeating', 'Swap the noun for a pronoun.', [['The dragon woke. **The dragon** was hungry.', 'The dragon woke. **It** was hungry.']], 'Check that the reader still knows who you mean.', 'swap', 'two linked sentences'],
    ['A new noun phrase', 'Give the same thing a different name.', [['The hedgehog curled up. **This prickly creature** sleeps all winter.'], ['Grandma smiled. **The old lady** had a plan.']], 'This works well in information texts and stories.', 'swap', 'two linked sentences'],
    ['mine, yours, theirs', 'These show who owns something. They stand on their own.', [['It is my coat.', 'It is **mine**.'], ['It is their dog.', 'It is **theirs**.']], 'They never have an apostrophe.', 'mine', 'a sentence with a clue'],
  ]);

  // ---- Year 4: expanded noun phrases (adjective + noun + noun + preposition phrase)
  const NP4 = [[['strict', 'cheerful'], [['maths', 'teacher'], ['science', 'teacher']], ['with curly hair', 'in the spotty tie'], ['handed out the books', 'told us a joke']],
    [['battered', 'rusty'], [['fishing', 'boat']], ['with a torn sail', 'from the next village'], ['drifted towards the rocks', 'creaked in the wind']],
    [['ancient', 'crooked'], [['oak', 'tree'], ['apple', 'tree']], ['at the end of the lane', 'beside the church'], ['had lost its leaves', 'was full of birds']]];
  const NOUNPHRASES4 = {
    id: 'nounphrases4', codes: '4Wc.04 · 4Wv.04', title: 'Expanded noun phrases: before and after the noun', short: 'Noun phrases', icon: '🏰', mats: ['nounphrases4'],
    teach: [
      'An <strong>expanded noun phrase</strong> gives more detail about a noun: <em>the teacher → the strict maths teacher with curly hair</em>.',
      'Before the noun, add an <strong>adjective</strong> (<em>strict</em>) or another <strong>noun</strong> (<em>maths</em>).',
      'After the noun, add a <strong>preposition phrase</strong>: <em>with curly hair</em>, <em>at the end of the lane</em>.',
      'Choose details that matter. Too many slow the reader down.',
    ],
    patterns: [{ id: 'build', name: 'Before and after the noun', blurb: 'Build a noun phrase one part at a time.', brackets: [{ from: 0, to: 4, part: 'nounphrase', label: 'expanded noun phrase' }], slots: [
      { part: 'determiner', opts: [o('The')] },
      { part: 'adjective', opts: NP4.flatMap(([adj]) => adj.map((w) => o(w))).concat(o('slowly', bad('‘slowly’ is an adverb. It tells us about a verb. Choose an adjective to describe the noun.'))) },
      { part: 'noun', label: 'noun that describes', opts: NP4.flatMap(([adj, ns]) => ns.map(([w]) => o(w, need(adj, { note: `‘${w}’ is a noun, but here it tells us what kind.` })))) },
      { part: 'noun', label: 'main noun', opts: merge(NP4.flatMap(([, ns]) => ns.map(([w, n]) => o(n, need(w))))) },
      { part: 'prepphrase', opts: NP4.flatMap(([adj, , pp]) => pp.map((w) => o(w, need(adj, { note: 'This adds detail after the noun.' })))) },
      { part: 'mainclause', label: 'what happened', opts: NP4.flatMap(([adj, , , ends]) => ends.map((w) => o(w, need(adj)))) }, stop('The whole noun phrase is the subject of the sentence.')] }],
    changes: [change('The dog barked.', 'Expand the noun phrase: add an adjective, a second noun and a preposition phrase.', [['determiner', 'The'], ['adjective', 'enormous', [['loudly', '‘loudly’ is an adverb. You need an adjective.']]], ['noun', 'guard', [['guarding', 'You need a noun that tells us what kind of dog.', 'verb']], 'noun that describes'], ['noun', 'dog'], ['prepphrase', 'with sharp teeth', [['it had sharp teeth', 'That is a whole clause. Use a preposition phrase that starts with ‘with’.', 'mainclause']]], ['verb', 'barked'], ['punct', '.']])],
  };
  MATS.nounphrases4 = tabMat('🏰 Grow a noun phrase', 'Start with a noun. Then add detail before it and after it.', [
    ['An adjective', 'Add an adjective before the noun.', [['the boat', 'the **battered** boat'], ['the tree', 'the **ancient** tree']], 'Adjectives tell us what it is like.', 'build', 'an expanded noun phrase'],
    ['Another noun', 'Add a noun before the noun to say what kind.', [['the boat', 'the **fishing** boat'], ['the tree', 'the **oak** tree']], 'The extra noun goes right next to the main noun.', 'build', 'an expanded noun phrase'],
    ['After the noun', 'Add a preposition phrase after the noun.', [['the boat', 'the boat **with a torn sail**'], ['the tree', 'the tree **at the end of the lane**']], 'Use words like with, in, at, on and beside.', 'build', 'an expanded noun phrase'],
    ['All together', 'Use all three.', [['the teacher', 'the **strict maths** teacher **with curly hair**']], 'Choose details that help the reader picture it.', 'build', 'an expanded noun phrase'],
  ]);

  // ---- Year 5: relative clauses
  const REL5 = [['Marie Curie', { who: ['was born in Poland'], whose: ['work helped doctors around the world'] }, ['discovered radium', 'won two Nobel Prizes']],
    ['The Amazon rainforest', { which: ['stretches across nine countries and territories'], where: ['jaguars hunt'] }, ['is home to millions of insects', 'is under threat']],
    ['Our head teacher', { who: ['loves gardening'], whose: ['office is full of plants'] }, ['planted a cherry tree', 'opened the new pond']],
    ['The old theatre', { which: ['closed ten years ago'], where: ['my grandparents met'], whose: ['roof was leaking'] }, ['has been repaired', 'stands beside the river']]];
  const REL5_END = [['We visited the museum', { where: ['my aunt works'], which: ['has a dinosaur skeleton'], that: ['has a dinosaur skeleton'] }], ['She is the athlete', { who: ['broke the record'], that: ['broke the record'], whose: ['photo was in the newspaper'] }], ['I still have the medal', { which: ['I won in Year 3'], that: ['I won in Year 3'] }]];
  const REL5_DROP = [['The book', 'I borrowed from the library', 'tells you about space', ['was brilliant', 'is on my desk']], ['The cake', 'we made yesterday', 'has pink icing', ['tasted of lemon', 'has all gone']], ['The film', 'they watched', 'stars a talking dog', ['made everyone laugh', 'lasted three hours']]];
  const relSlots5 = (rows, words, whyNot) => words.map((rp) => { const no = rows.filter(([, map]) => !map[rp]).map(([s]) => s); return o(rp, no.length ? { wrong: [wrongIf(no, whyNot[rp])] } : {}); });
  const RELATIVE5 = {
    id: 'relative5', title: 'Relative clauses: who, which, where, whose, that', short: 'Relative clauses', icon: '🔗', mats: ['relative5'],
    teach: [
      'A <strong>relative clause</strong> gives more information about a noun. It starts with a <strong>relative pronoun</strong>.',
      '<strong>who</strong> is for people, <strong>which</strong> is for things and animals, <strong>where</strong> is for places and <strong>whose</strong> shows belonging.',
      'If the information is <strong>extra</strong>, put a <strong>comma on each side</strong>: <em>Marie Curie, who was born in Poland, discovered radium.</em>',
      'If it tells us <strong>which one</strong>, don’t use commas: <em>She is the athlete who broke the record.</em>',
      'Sometimes the pronoun is <strong>left out</strong>: <em>The book (that) I borrowed was brilliant.</em>',
    ],
    patterns: [
      { id: 'extra', name: 'Extra information', blurb: 'Drop the relative clause into the sentence, with a comma on each side.', brackets: [{ from: 2, to: 3, part: 'relclause', label: 'relative clause' }], slots: [
        { part: 'mainclause', label: 'start of main clause', opts: REL5.map(([s]) => o(s)) },
        { part: 'punct', label: 'comma', opts: [o(',', { note: 'The first comma opens the extra information.' }), o('.', bad('The sentence isn’t finished. Use a comma to open the extra information.'))] },
        { part: 'relpron', opts: relSlots5(REL5, ['who', 'which', 'where', 'whose'], { who: 'Use ‘who’ for people. This is a place, so try another pronoun.', which: 'Use ‘which’ for things and animals. This is a person.', where: 'Use ‘where’ for places. This is a person.', whose: 'Try ‘which’ or ‘where’ for this one.' }).concat(o('that', bad('Don’t use ‘that’ for extra information between commas.'))) },
        { part: 'relclause', label: 'rest of the relative clause', opts: merge(REL5.flatMap(([s, map]) => Object.entries(map).flatMap(([rp, l]) => l.map((x) => o(x, need(`${s}&${rp}`)))))) },
        { part: 'punct', label: 'comma', opts: [o(',', { note: 'The second comma closes the extra information.' }), o('.', bad('The main clause isn’t finished. Use a comma to close the extra information.'))] },
        { part: 'mainclause', label: 'end of main clause', opts: REL5.flatMap(([s, , ends]) => ends.map((x) => o(x, need(s)))) }, stop('Cover the relative clause. The sentence still makes sense.')] },
      { id: 'whichone', name: 'Which one?', blurb: 'This clause tells us which one, so there are no commas.', brackets: [{ from: 1, to: 2, part: 'relclause', label: 'relative clause' }], slots: [
        { part: 'mainclause', opts: REL5_END.map(([s]) => o(s)) },
        { part: 'relpron', opts: relSlots5(REL5_END, ['who', 'which', 'where', 'whose', 'that'], { who: 'Use ‘who’ for people.', which: 'Use ‘who’ or ‘that’ for people.', where: 'Use ‘where’ for places.', whose: 'Nothing belongs to it here. Try another pronoun.' }) },
        { part: 'relclause', label: 'rest of the relative clause', opts: merge(REL5_END.flatMap(([s, map]) => Object.entries(map).flatMap(([rp, l]) => l.map((x) => o(x, need(`${s}&${rp}`)))))) }, stop('It tells us which one, so there are no commas.')] },
      { id: 'leftout', name: 'Leave the pronoun out', blurb: 'You can leave out ‘that’ when someone else does the action.', slots: [
        { part: 'nounphrase', opts: REL5_DROP.map(([s]) => o(s)) },
        { part: 'relclause', opts: REL5_DROP.flatMap(([s, yes, no]) => [o(yes, need(s, { note: `The pronoun has been left out: ${s.toLowerCase()} (that) ${yes}.` })), o(no, badFor(s, `Read it aloud. You can’t leave the pronoun out here: ${s.toLowerCase()} that ${no}.`))]) },
        { part: 'mainclause', label: 'end of main clause', opts: REL5_DROP.flatMap(([s, , , ends]) => ends.map((x) => o(x, need(s)))) }, stop('The reader understands the missing pronoun.')] },
    ],
    changes: [
      change('Our cat sleeps all day. Our cat is called Pepper.', 'Join them with a relative clause.', [['mainclause', 'Our cat'], ['punct', ','], ['relpron', 'which', [['where', '‘where’ is for places.'], ['that', 'Don’t use ‘that’ for extra information between commas.']]], ['relclause', 'is called Pepper', [['our cat is called Pepper', 'The pronoun ‘which’ replaces ‘our cat’.']]], ['punct', ',', [['.', 'Close the extra information with a comma.']]], ['mainclause', 'sleeps all day'], ['punct', '.']]),
      change('The woman which lives next door is a chef.', 'Choose a better relative pronoun.', [['nounphrase', 'The woman'], ['relpron', 'who', [['which', 'Use ‘who’ for people.'], ['whose', '‘whose’ shows belonging.']]], ['relclause', 'lives next door'], ['mainclause', 'is a chef'], ['punct', '.']]),
    ],
  };
  MATS.relative5 = tabMat('🔗 Choose the relative pronoun', 'What are you giving more information about?', [
    ['who', 'Use who for people.', [['Our head teacher, **who** loves gardening, planted a tree.'], ['She is the athlete **who** broke the record.']], 'Use whose when something belongs to the person.', 'extra', 'a sentence with extra information'],
    ['which and that', 'Use which for things and animals. Use that when it tells us which one.', [['The theatre, **which** closed ten years ago, has been repaired.'], ['I still have the medal **that** I won.']], 'Never use that between two commas.', 'whichone', 'a sentence that says which one'],
    ['where and whose', 'Use where for places and whose for belonging.', [['We visited the museum **where** my aunt works.'], ['Marie Curie, **whose** work helped doctors, won two Nobel Prizes.']], 'Don’t mix up whose and who’s (who is).', 'extra', 'a sentence with extra information'],
    ['Left out', 'Sometimes we leave the pronoun out.', [['The book **that** I borrowed was brilliant.', 'The book I borrowed was brilliant.']], 'Put ‘that’ back in to check it works.', 'leftout', 'a sentence without the pronoun'],
  ]);

  // ---- Year 5: parenthesis
  const PAREN5 = [['Neptune', ['the farthest planet from the Sun', 'a huge blue world'], ['takes 165 years to orbit the Sun', 'has very strong winds']], ['The Year 5 class', ['all thirty of them', 'full of excitement'], ['boarded the coach', 'waited at the gate']],
    ['My uncle', ['a firefighter', 'a brilliant cook'], ['rescued a kitten from a tree', 'is coming to stay']], ['The old bridge', ['built by the Romans', 'now closed to cars'], ['crosses the river', 'needs to be repaired']]];
  const PARENTHESIS5 = {
    id: 'parenthesis5', title: 'Brackets, dashes and commas for extra information', short: 'Parenthesis', icon: '🫧', mats: ['parenthesis5'],
    teach: [
      '<strong>Parenthesis</strong> is extra information added to a sentence: <em>My uncle, a firefighter, is coming to stay.</em>',
      'It needs a mark <strong>on each side</strong>, and the two marks must match: two commas, two dashes or a pair of brackets.',
      'Use <strong>brackets</strong> for facts, <strong>dashes</strong> to make something stand out and <strong>commas</strong> for a smooth sentence.',
      'To check it, cover the extra information. The sentence should still make sense.',
    ],
    patterns: [{ id: 'paren5', name: 'Add extra information', blurb: 'Choose a pair of marks. They must match.', brackets: [{ from: 1, to: 3, part: 'parenthesis', label: 'parenthesis' }], slots: [
      { part: 'mainclause', label: 'start of main clause', opts: PAREN5.map(([s]) => o(s)) },
      { part: 'punct', label: 'open', opts: [o(',', { note: 'Commas keep the sentence smooth.' }), o('–', { note: 'Dashes make the extra information stand out.' }), o('(', { note: 'Brackets work well for facts.' })] },
      { part: 'parenthesis', opts: PAREN5.flatMap(([s, ps]) => ps.map((x) => o(x, need(s)))) },
      { part: 'punct', label: 'close', opts: [closeParen(','), closeParen('–'), closeParen(')')] },
      { part: 'mainclause', label: 'end of main clause', opts: PAREN5.flatMap(([s, , ends]) => ends.map((x) => o(x, need(s)))) }, stop('Cover the extra information. The sentence still makes sense.')] }],
    changes: [
      change('Axolotls can regrow their legs. (Extra information: a type of salamander.)', 'Add the extra information, using brackets.', [['mainclause', 'Axolotls'], ['punct', '(', [[',', 'This time, use brackets.'], ['–', 'This time, use brackets.']]], ['parenthesis', 'a type of salamander', [['they are a type of salamander', 'Just use the extra words, not a whole sentence.']]], ['punct', ')', [[',', 'You opened with a bracket, so close with a bracket.']]], ['mainclause', 'can regrow their legs'], ['punct', '.']]),
      change('Mrs Lee, our music teacher plays the cello.', 'Add the missing mark.', [['mainclause', 'Mrs Lee'], ['punct', ','], ['parenthesis', 'our music teacher'], ['punct', ',', [[')', 'You opened with a comma, so close with a comma.'], ['–', 'You opened with a comma, so close with a comma.']]], ['mainclause', 'plays the cello'], ['punct', '.']]),
    ],
  };
  MATS.parenthesis5 = tabMat('🫧 Which pair of marks?', 'All three do the same job, but they feel different.', [
    ['Brackets', 'Use brackets for a fact or a short explanation.', [['The old bridge **(**built by the Romans**)** crosses the river.']], 'Brackets always come in pairs.', 'paren5', 'a sentence with extra information'],
    ['Dashes', 'Use dashes to make the extra information stand out.', [['The Year 5 class **–** all thirty of them **–** boarded the coach.']], 'Leave a space on each side of a dash.', 'paren5', 'a sentence with extra information'],
    ['Commas', 'Use commas to keep the sentence smooth.', [['My uncle**,** a firefighter**,** is coming to stay.']], 'Don’t forget the second comma.', 'paren5', 'a sentence with extra information'],
  ]);

  // ---- Year 5: past perfect
  const PP5 = [['By the time the bell rang', 'we', 'finished', 'our posters', 'finish'], ['When Zara reached the shop', 'the owner', 'gone', 'home', 'went'], ['Before the match began', 'our coach', 'chosen', 'the team', 'chose'], ['When the farmer woke up', 'the fox', 'taken', 'two eggs', 'took']];
  const PPP5 = [['For hours', 'the children', 'searching', 'for the lost puppy', 'searched'], ['All morning', 'the baker', 'making', 'bread', 'made'], ['For weeks', 'the twins', 'planning', 'a surprise party', 'planned']];
  const PASTPERFECT5 = {
    id: 'pastperfect5', title: 'Past perfect: what had already happened', short: 'Past perfect', icon: '⏪', mats: ['pastperfect5'],
    teach: [
      'Sometimes you tell the reader about <strong>two</strong> things in the past. The <strong>past perfect</strong> shows which one happened <strong>first</strong>.',
      'It is <strong>had</strong> with a past participle: <em>When Zara reached the shop, the owner <strong>had gone</strong> home.</em> The owner left first.',
      'Some verbs change after ‘had’: <em>went → had gone</em>, <em>took → had taken</em>, <em>chose → had chosen</em>.',
      'For something that went on for a while, use <strong>had been</strong> and an -ing verb: <em>For hours, the children <strong>had been searching</strong>.</em>',
    ],
    patterns: [
      { id: 'first', name: 'What happened first?', blurb: 'Use had to show what had already happened.', slots: [
        { part: 'subclause', opts: PP5.map(([s]) => o(s)) }, COMMA('The comma separates the two clauses.'), { part: 'subject', opts: PP5.map(([s, w]) => o(w, need(s))) }, HAD_SLOT(),
        { part: 'verb', label: 'past participle', opts: PP5.flatMap(([s, , pp, , no]) => [o(pp, need(s)), o(no, badFor(s, `After ‘had’, use ‘${pp}’: had ${pp}.`))]) },
        { part: 'object', label: 'rest', opts: PP5.map(([s, , , r]) => o(r, need(s, { part: r === 'home' ? 'adverb' : 'object' }))) }, stop('‘had’ shows that this happened first.')] },
      { id: 'been', name: 'had been + -ing', blurb: 'Show that something had been going on for a while.', slots: [
        { part: 'time', opts: PPP5.map(([t]) => o(t)) }, COMMA('A comma follows the time phrase.'), { part: 'subject', opts: PPP5.map(([t, s]) => o(s, need(t))) },
        { part: 'aux', opts: [o('had been', { note: '‘had been’ + -ing shows it went on for a while before something else happened.' }), o('have been', bad('‘have been’ links to now. This is about the past, so use ‘had been’.')), o('had', bad('With an -ing verb, use ‘had been’.'))] },
        { part: 'verb', label: '-ing verb', opts: PPP5.flatMap(([t, , v, , no]) => [o(v, need(t)), o(no, badFor(t, `After ‘had been’, use the -ing form: ${v}.`))]) },
        { part: 'object', label: 'rest', opts: PPP5.map(([t, , , r]) => o(r, need(t, { part: /^for/.test(r) ? 'prepphrase' : 'object' }))) }, stop('It went on for a while in the past.')] },
    ],
    changes: [
      change('When we got to the cinema, the film has started.', 'Show that the film started first.', [['subclause', 'When we got to the cinema'], ['punct', ','], ['subject', 'the film'], ['aux', 'had', [['has', '‘has’ links to now. Use ‘had’ for something that happened even earlier.']]], ['verb', 'started'], ['punct', '.']]),
      change('The pirates had been search for hours before they found the cave.', 'Fix the verb.', [['subject', 'The pirates'], ['aux', 'had been'], ['verb', 'searching', [['search', 'After ‘had been’, use the -ing form.'], ['searched', 'After ‘had been’, use the -ing form.']]], ['prepphrase', 'for hours'], ['subclause', 'before they found the cave'], ['punct', '.']]),
    ],
  };
  MATS.pastperfect5 = tabMat('⏪ Which happened first?', 'The past perfect takes the reader one step further back.', [
    ['had + verb', 'Use it for the thing that happened first.', [['The owner **had gone** home. (first)', 'Zara reached the shop. (second)'], ['When Zara reached the shop, the owner **had gone** home.']], 'If things happen in order, you only need the simple past.', 'first', 'a sentence'],
    ['had been + -ing', 'Use it for something that went on for a while.', [['For hours, the children **had been searching**.'], ['All morning, the baker **had been making** bread.']], 'It often goes with for, since or all day.', 'been', 'a sentence with had been'],
    ['Verbs that change', 'Some verbs have a special form after had.', [['The fox **took** the eggs.', 'The fox **had taken** the eggs.'], ['Our coach **chose** the team.', 'Our coach **had chosen** the team.'], ['They **went** home.', 'They **had gone** home.']], 'We never say ‘had went’ or ‘had took’.', 'first', 'a sentence'],
  ]);

  // ---- Year 5: commas for clear meaning
  const COM5 = [['While we were eating', 'a seagull stole the chips', 'Without the comma, it sounds as if we were eating a seagull.'], ['As the boy was painting', 'his sister walked in', 'Without the comma, it sounds as if he was painting his sister.'], ['After the lion had eaten', 'the keeper cleaned the cage', 'Without the comma, it sounds as if the lion had eaten the keeper.'], ['When the horse stopped kicking', 'the vet looked at its leg', 'Without the comma, it sounds as if the horse was kicking the vet.']];
  const CALL5 = [['Let’s eat', 'Grandma', 'Without the comma, Grandma is the dinner.'], ['Stop pulling', 'Ben', 'Without the comma, someone is pulling Ben.'], ['I don’t know', 'Sam', 'Without the comma, it means you have never met Sam.'], ['It’s time to wash', 'Biscuit', 'Without the comma, someone is about to give Biscuit a bath.']];
  const COMMAS5 = {
    id: 'commas5', codes: '5Wg.01', title: 'Commas that make the meaning clear', short: 'Commas for meaning', icon: '📝', mats: ['commas5'],
    teach: [
      'A comma can <strong>change the meaning</strong> of a sentence: <em>Let’s eat, Grandma</em> is very different from <em>Let’s eat Grandma</em>.',
      'When a <strong>subordinate clause comes first</strong>, put a comma after it: <em>While we were eating, a seagull stole the chips.</em>',
      'When you <strong>speak to someone by name</strong>, use a comma to separate the name: <em>Stop pulling, Ben.</em>',
      'Read your sentence aloud. If it could mean two things, a comma may help.',
    ],
    patterns: [
      { id: 'clause', name: 'After the first clause', blurb: 'Add a comma so nobody misreads the sentence.', slots: [
        { part: 'subclause', opts: COM5.map(([s]) => o(s)) },
        { part: 'punct', label: 'comma', opts: COM5.map(([s, , why]) => o(',', need(s, { note: why }))).concat(o('.', bad('The first part can’t stand on its own. Use a comma.'))) },
        { part: 'mainclause', opts: COM5.map(([s, m]) => o(m, need(s))) }, stop('The comma shows where the main clause begins.')] },
      { id: 'name', name: 'Speaking to someone', blurb: 'Put a comma before the name of the person you are talking to.', slots: [
        { part: 'mainclause', opts: CALL5.map(([s]) => o(s)) },
        { part: 'punct', label: 'comma', opts: CALL5.map(([s, , why]) => o(',', need(s, { note: why }))).concat(o('.', bad('The name belongs to the same sentence. Use a comma.'))) },
        { part: 'propernoun', label: 'name', opts: CALL5.map(([s, n]) => o(n, need(s))) }, stop('The comma shows that we are talking to them, not about them.')] },
    ],
    changes: [
      change('While Dad was cooking the cat fell asleep.', 'Dad wasn’t cooking the cat. Make the meaning clear.', [['subclause', 'While Dad was cooking', [['While Dad was cooking the cat', 'Dad wasn’t cooking the cat. End the first clause sooner.']]], ['punct', ',', [['.', 'The first part can’t stand on its own. Use a comma.']]], ['mainclause', 'the cat fell asleep'], ['punct', '.']]),
      change('Can we paint Mia?', 'You are talking to Mia. Show this with punctuation.', [['mainclause', 'Can we paint'], ['punct', ',', [['.', 'The name belongs to the same sentence.']]], ['propernoun', 'Mia'], ['punct', '?']]),
    ],
  };
  MATS.commas5 = tabMat('📝 Same words, new meaning', 'Read each pair aloud. What does the comma change?', [
    ['After a clause', 'Put a comma after a subordinate clause at the start.', [['While we were eating a seagull stole the chips.', 'While we were eating**,** a seagull stole the chips.']], 'If the main clause comes first, you don’t usually need a comma.', 'clause', 'a sentence'],
    ['Names', 'Put a comma before the name of the person you are talking to.', [['Let’s eat Grandma.', 'Let’s eat**,** Grandma.'], ['Stop pulling Ben.', 'Stop pulling**,** Ben.']], 'If the name comes first, the comma goes after it.', 'name', 'a sentence with a name'],
    ['Lists', 'Commas in a list show how many things there are.', [['We packed chocolate cake and juice. (two things)', 'We packed chocolate**,** cake and juice. (three things)']], 'Check that each item is separate.', 'clause', 'a sentence'],
  ]);

  // ---- Year 6: hyphens
  const HY6 = [['Swimmers fled from the', 'man-eating', 'man eating', 'shark', 'Without the hyphen, it sounds as if a man is eating a shark.'], ['The museum displayed', 'thirty-odd', 'thirty odd', 'paintings', '‘thirty-odd’ means about thirty. ‘thirty odd’ means thirty strange ones.'], ['Grandad decided to', 're-cover', 'recover', 'the old sofa', '‘re-cover’ means put a new cover on. ‘recover’ means get better, or get something back.'], ['The striker agreed to', 're-sign', 'resign', 'for the team', '‘re-sign’ means sign again. ‘resign’ means leave the job.']];
  const HY6_B = [['She is a', 'well-known', 'well known', 'author'], ['The author is', 'well known', 'well-known', 'all over the world'], ['We need an', 'up-to-date', 'up to date', 'map'], ['The website is', 'up to date', 'up-to-date', 'at last']];
  const HYPHENS6 = {
    id: 'hyphens6', title: 'Hyphens to avoid ambiguity', short: 'Hyphens', icon: '➖', mats: ['hyphens6'],
    teach: [
      'A <strong>hyphen</strong> ( - ) joins words, or parts of words, to make the meaning clear. If something is <strong>ambiguous</strong>, it could mean two different things.',
      '<em>a man-eating shark</em> is dangerous. <em>a man eating shark</em> is having his dinner.',
      'Hyphens also separate some prefixes: <strong>re-cover</strong> (cover again) and <strong>recover</strong> (get better).',
      'Use a hyphen when the joined words come <strong>before</strong> the noun: <em>a well-known author</em>. After the noun, you don’t usually need one: <em>The author is well known.</em>',
      'A hyphen is shorter than a dash and has <strong>no spaces</strong> around it.',
    ],
    patterns: [
      { id: 'meaning', name: 'Which meaning?', blurb: 'Choose the spelling that gives the right meaning.', slots: [
        { part: 'mainclause', label: 'start', opts: HY6.map(([s]) => o(s)) },
        { part: 'adjective', label: 'hyphen or not?', opts: HY6.flatMap(([s, yes, no, , why]) => { const part = /^re/.test(yes) ? 'verb' : 'adjective'; return [o(yes, need(s, { part, note: why })), o(no, Object.assign(badFor(s, why), { part }))]; }) },
        { part: 'noun', label: 'rest', opts: HY6.map(([s, , , r]) => o(r, need(s, { part: r === 'the old sofa' ? 'object' : r === 'for the team' ? 'prepphrase' : 'noun' }))) }, stop('The hyphen makes the meaning clear.')] },
      { id: 'position', name: 'Before or after the noun?', blurb: 'Before a noun, join the words with hyphens.', slots: [
        { part: 'mainclause', label: 'start', opts: HY6_B.map(([s]) => o(s)) },
        { part: 'adjective', label: 'hyphen or not?', opts: HY6_B.flatMap(([s, yes, no]) => [o(yes, need(s, { note: /-/.test(yes) ? 'The words come before the noun, so join them with hyphens.' : 'The words come after the noun, so you don’t need hyphens.' })), o(no, badFor(s, /-/.test(yes) ? 'The words come before the noun, so join them with hyphens.' : 'The words come after the noun, so you don’t need hyphens.'))]) },
        { part: 'noun', label: 'rest', opts: HY6_B.map(([s, , , r]) => o(r, need(s, { part: /^(all|at)/.test(r) ? 'prepphrase' : 'noun' }))) }, stop('Look at where the noun is.')] },
    ],
    changes: [
      change('Twenty odd children waited for the bus. (About twenty, not strange!)', 'Make the meaning clear.', [['adjective', 'Twenty-odd', [['Twenty odd', 'This means twenty strange children. Join the words with a hyphen.'], ['Twenty – odd', 'That is a dash. A hyphen is shorter and has no spaces.']]], ['noun', 'children'], ['mainclause', 'waited for the bus'], ['punct', '.']]),
      change('After the race, she had a well earned rest.', 'Add the missing hyphen.', [['prepphrase', 'After the race'], ['punct', ','], ['mainclause', 'she had a'], ['adjective', 'well-earned', [['well earned', 'The words come before the noun, so join them.']]], ['noun', 'rest'], ['punct', '.']]),
    ],
  };
  MATS.hyphens6 = tabMat('➖ One small mark, two meanings', 'Read each pair. How does the hyphen change the meaning?', [
    ['Joined words', 'A hyphen shows which words belong together.', [['a man eating shark (a man having dinner)', 'a man**-**eating shark (a dangerous shark)'], ['thirty odd paintings (strange paintings)', 'thirty**-**odd paintings (about thirty)']], 'Ask yourself: could this mean two things?', 'meaning', 'a sentence with a clear meaning'],
    ['The prefix re-', 'A hyphen can show that re- means ‘again’.', [['recover (get better)', 're**-**cover (cover again)'], ['resign (leave a job)', 're**-**sign (sign again)']], 'Most re- words don’t need a hyphen: rewrite, redo, return.', 'meaning', 'a sentence with a clear meaning'],
    ['Before the noun', 'Join words that work as one adjective before a noun.', [['The author is well known.', 'She is a well**-**known author.'], ['The map is up to date.', 'It is an up**-**to**-**date map.']], 'Don’t use a hyphen after an -ly adverb: a freshly baked loaf.', 'position', 'a sentence'],
  ]);

  // ---- Year 6: subjunctive
  const WERE6 = [['I', 'a giant', 'I would step over the rooftops'], ['she', 'in charge', 'she would make every Friday a holiday'], ['the king', 'alive today', 'he would be amazed'], ['people', 'to recycle more', 'the oceans would be cleaner']];
  const THAT6 = [['It is vital', 'every cyclist', 'wear', 'a helmet', 'wears'], ['The judge demanded', 'the thief', 'return', 'the jewels', 'returns'], ['The doctor recommended', 'my brother', 'rest', 'for a week', 'rests'], ['The rules require', 'each player', 'be', 'on time', 'is']];
  const SUBJUNCTIVE6 = {
    id: 'subjunctive6', title: 'The subjunctive: If I were…', short: 'Subjunctive', icon: '🎩', mats: ['subjunctive6'],
    teach: [
      'The <strong>subjunctive</strong> is a very formal verb form. It is for things that are <strong>imagined, wished for, or demanded</strong>.',
      'For something that isn’t real, use <strong>were</strong>, even with I, he, she or it: <em>If I <strong>were</strong> a giant, I would step over the rooftops.</em>',
      'After a formal demand or suggestion with <strong>that</strong>, use the verb with <strong>no -s</strong>: <em>The judge demanded that the thief <strong>return</strong> the jewels.</em>',
      'The verb ‘to be’ becomes <strong>be</strong>: <em>The rules require that each player <strong>be</strong> on time.</em>',
      'You will often hear ‘If I was…’ in everyday speech. In formal writing, choose ‘If I were…’.',
    ],
    patterns: [
      { id: 'were', name: 'If I were…', blurb: 'Imagine something that isn’t real.', brackets: [{ from: 0, to: 3, part: 'subclause', label: 'subordinate clause' }], slots: [
        { part: 'conjs', opts: [o('If')] }, { part: 'subject', opts: WERE6.map(([s]) => o(s)) },
        { part: 'verb', opts: [o('were', { note: '‘were’ shows that this is imagined.' }), o('was', { wrong: [wrongIf(['people'], '‘people’ is plural, so use ‘were’.'), { if: ['*'], msg: 'You may hear ‘was’ in everyday speech. In formal writing, use ‘were’ for something imagined.' }] })] },
        { part: 'object', label: 'rest of the clause', opts: WERE6.map(([s, r]) => o(r, need(s))) }, COMMA('The subordinate clause comes first, so add a comma.'),
        { part: 'mainclause', opts: WERE6.map(([s, , m]) => o(m, need(s))) }, stop('This is imagined, not real.')] },
      { id: 'that', name: 'Formal demands', blurb: 'After ‘that’, use the verb with no -s.', slots: [
        { part: 'mainclause', label: 'demand or suggestion', opts: THAT6.map(([s]) => o(s)) }, { part: 'conjs', opts: [o('that')] }, { part: 'subject', opts: THAT6.map(([c, s]) => o(s, need(c))) },
        { part: 'verb', opts: THAT6.flatMap(([c, , yes, , no]) => [o(yes, need(c, { note: 'This is the subjunctive: the verb has no -s.' })), o(no, badFor(c, `After a formal demand, use the subjunctive: ‘${yes}’.`))]) },
        { part: 'object', label: 'rest', opts: THAT6.map(([c, , , r]) => o(r, need(c, { part: /^(for|on)/.test(r) ? 'prepphrase' : 'object' }))) }, stop('This sounds formal and serious.')] },
    ],
    changes: [
      change('If I was you, I would apologise.', 'Make this formal, using the subjunctive.', [['conjs', 'If'], ['subject', 'I'], ['verb', 'were', [['was', 'For something imagined, use ‘were’ in formal writing.'], ['am', 'This isn’t real. I am not you, so use ‘were’.']]], ['pronoun', 'you'], ['punct', ','], ['mainclause', 'I would apologise'], ['punct', '.']]),
      change('The coach insisted that he arrives early.', 'Use the subjunctive for this demand.', [['mainclause', 'The coach insisted'], ['conjs', 'that'], ['subject', 'he'], ['verb', 'arrive', [['arrives', 'After a formal demand, the verb has no -s.'], ['arrived', 'After a formal demand, use the plain verb: ‘arrive’.']]], ['adverb', 'early'], ['punct', '.']]),
    ],
  };
  MATS.subjunctive6 = tabMat('🎩 The formal verb form', 'Use it in speeches, formal letters and arguments.', [
    ['If… were', 'Use were for something imagined.', [['If I **was** a giant…', 'If I **were** a giant…'], ['If she **was** in charge…', 'If she **were** in charge…']], 'It often goes with ‘would’ in the main clause.', 'were', 'an imagined sentence'],
    ['If… were to', 'Use were to for something that might happen. It works well in arguments.', [['If people **were to** recycle more, the oceans would be cleaner.'], ['If the park **were to** close, families would suffer.']], 'This makes a strong point in persuasive and balanced writing.', 'were', 'an imagined sentence'],
    ['Formal demands', 'After that, use the verb with no -s.', [['He **returns** the jewels.', 'The judge demanded that he **return** the jewels.'], ['Each player **is** on time.', 'The rules require that each player **be** on time.']], 'Look for insist, demand, recommend, vital and essential.', 'that', 'a formal demand'],
  ]);

  // ---- Year 6: formal and informal
  const FORMAL6_G = ['Dear Councillor Shah', 'Dear Sir or Madam'], INFORMAL6_G = ['Hi Zoe', 'Hey Grandad'];
  const FORMAL6_S = ['I am writing to request a new zebra crossing', 'I would be grateful for your reply'], INFORMAL6_S = ['I can’t wait to see you', 'thanks loads for the card'];
  const REG6 = [['The museum', 'purchased', 'got', 'a rare painting', '‘got’ is informal. Choose a more formal verb.'], ['Visitors', 'must not', 'can’t', 'touch the exhibits', 'Contractions are informal. Write it in full.'], ['Children', 'require', 'gotta have', 'regular exercise', '‘gotta’ is slang. Choose a more formal verb.'], ['The scientists', 'investigated', 'checked out', 'the strange noise', '‘checked out’ is informal. Choose one formal verb.']];
  const FORMAL6 = {
    id: 'formal6', codes: '6Wg.08', title: 'Formal and informal language', short: 'Formal or informal?', icon: '🎭', mats: ['formal6'],
    teach: [
      'Think about your <strong>audience</strong> and <strong>purpose</strong>. A letter to the council is <strong>formal</strong>. A message to a friend is <strong>informal</strong>.',
      '<strong>Formal</strong> writing uses full forms (<em>do not</em>), precise verbs (<em>purchased</em>) and standard English (<em>we were</em>).',
      '<strong>Informal</strong> writing can use contractions (<em>don’t</em>), chatty words (<em>loads of</em>) and exclamation marks.',
      'Keep the same level all the way through, unless you change it for effect. In a story, the narrator can be formal while a character chats.',
    ],
    patterns: [
      { id: 'letter', name: 'Who are you writing to?', blurb: 'Match the message to the person.', slots: [
        { part: 'fronted', label: 'greeting', opts: each(FORMAL6_G.concat(INFORMAL6_G)) }, COMMA('A comma follows the greeting.'),
        { part: 'mainclause', opts: FORMAL6_S.map((w) => o(w, { note: 'This is polite and formal.', wrong: [wrongIf(INFORMAL6_G, 'This sounds too formal for a friend or relative.')] })).concat(INFORMAL6_S.map((w) => o(w, { note: 'This is friendly and informal.', wrong: [wrongIf(FORMAL6_G, 'This sounds too chatty for a formal letter.')] }))) },
        { part: 'punct', label: 'end mark', opts: [o('.', { note: 'A full stop works in formal and informal writing.' }), o('!', { note: 'An exclamation mark is fine in a friendly message.', wrong: [wrongIf(FORMAL6_G, 'Exclamation marks are too chatty for a formal letter.')] })] }] },
      { id: 'verbs', name: 'Make it formal', blurb: 'Choose the formal words for a report or a sign.', slots: [
        { part: 'subject', opts: REG6.map(([s]) => o(s)) },
        { part: 'verb', opts: REG6.flatMap(([s, yes, no, , why]) => { const part = /^must/.test(yes) ? 'modal' : 'verb'; return [o(yes, need(s, { part, note: 'This is formal and precise.' })), o(no, Object.assign(badFor(s, why), { part }))]; }) },
        { part: 'object', label: 'rest', opts: REG6.map(([s, , , r]) => o(r, need(s, { part: /^touch/.test(r) ? 'verb' : 'object' }))) }, stop('Formal writing ends calmly, with a full stop.')] },
    ],
    changes: [
      change('We was gutted when the trip got cancelled.', 'Rewrite it for a formal letter.', [['subject', 'We'], ['verb', 'were', [['was', 'Standard English is ‘we were’.']]], ['adjective', 'disappointed', [['gutted', '‘gutted’ is informal. Choose a formal adjective.']]], ['subclause', 'when the trip was cancelled', [['when the trip got cancelled', '‘got cancelled’ is informal. Use ‘was cancelled’.']]], ['punct', '.']]),
      change('Kids can’t bring phones.', 'Rewrite it for a formal school notice.', [['subject', 'Pupils', [['Kids', '‘Kids’ is informal.']]], ['modal', 'must not', [['can’t', 'Contractions are informal. Write it in full.'], ['better not', 'This sounds like a chat, not a notice.']]], ['verb', 'bring'], ['object', 'phones'], ['punct', '.']]),
    ],
  };
  MATS.formal6 = tabMat('🎭 Formal or informal?', 'Who will read it? Why are you writing?', [
    ['Formal', 'Use it for letters to people you don’t know, reports, news and notices.', [['I would be grateful for your reply.'], ['Visitors must not touch the exhibits.']], 'Write words in full and choose precise verbs.', 'verbs', 'a formal sentence'],
    ['Informal', 'Use it for friends, family, diaries and characters’ speech.', [['Thanks loads for the card!'], ['I can’t wait to see you!']], 'Contractions and chatty words are fine here.', 'letter', 'a message'],
    ['Swap it', 'The same idea can be formal or informal.', [['We **got** a new bus.', 'We **purchased** a new bus.'], ['**Loads of** people came.', '**Many** people attended.'], ['**Sorry** I’m late.', 'I **apologise** for being late.']], 'Passive verbs often sound formal too: ‘The trip was cancelled.’', 'verbs', 'a formal sentence'],
  ]);

  // put each one next to the unit it follows on from
  const addAfter = (list, after, ...units) => list.splice(list.findIndex((u) => u.id === after) + 1, 0, ...units);
  addAfter(Y1, 'capitals1', ENDMARKS1);
  addAfter(Y2, 'list', CONTRACTIONS2, POSSESSION2);
  addAfter(Y3, 'joining3', ALTHOUGH3);
  addAfter(Y3, 'irregular3', PERFECT3);
  addAfter(Y4, 'tobe', POSSESSION4);
  addAfter(Y4, 'quantifiers', PRONOUNS4);
  addAfter(Y4, 'opinions', NOUNPHRASES4);
  addAfter(Y5, 'apostrophes', COMMAS5, PARENTHESIS5);
  addAfter(Y5, 'modals', PASTPERFECT5);
  addAfter(Y5, 'pronouns', RELATIVE5);
  addAfter(Y6, 'colons', HYPHENS6);
  addAfter(Y6, 'voice', SUBJUNCTIVE6, FORMAL6);

  // ------------------------------------------------------------------ spelling patterns that the school's spelling lists leave out
  /** a "choose the right spelling" pattern. rows: [start, right, wrong, rest, why, part] */
  const spellPattern = (id, name, blurb, rows, why, label) => ({ id, name, blurb, slots: [
    { part: 'mainclause', label: 'start', opts: rows.map(([s]) => o(s)) },
    { part: 'noun', label: label || 'word', opts: rows.flatMap(([s, right, wrongW, , msg, part]) => [o(right, need(s, { part: part || 'noun', note: msg })), o(wrongW, Object.assign(badFor(s, msg), { part: part || 'noun' }))]) },
  ].concat(rows[0][3] ? [{ part: 'prepphrase', label: 'rest of the sentence', opts: rows.map(([s, , , r]) => o(r, need(s))) }] : [], [stop(why)]) });
  /** jigsaws. sets: { key: [label, tip, pairs] }, pairs: [left, right, picture, sentence, rule, misspelling] */
  const spellJigsaw = (title, intro, build, slotWord, sets, tricks) => {
    const out = {};
    const wrongMsg = (left, word) => `${nopeLine('')} ‘${word}’ goes with ‘${left}’.`;
    Object.entries(sets).forEach(([k, [label, tip, pairs]]) => { out[k] = { label, tip, pairs, wrongMsg }; });
    if (tricks) out.tricks = { label: '🕵️ Spot the tricksters', tip: `Two pieces are tricksters: they are spelled wrongly. ${tricks}`, decoys: true, wrongMsg, mix: Object.keys(sets), pairs: [],
      trickMsg: (fake, real) => `‘${fake}’ is a trickster. The right spelling is ‘${real[1]}’. ${real[4]}`, trickEnd: ' are spelled wrongly.' };
    return { title: '🧩 ' + title, intro, jigsaw: true, build, buildLabel: '🧱 Build a sentence', slotWord, trayLabel: 'Words to match:', sets: out };
  };

  // ---- Year 2: long vowels and magic e
  const LONG2 = {
    id: 'longvowels2', codes: '2Ww.01 · 2Ww.02 · 2Ww.03', title: 'Long vowel sounds and magic e', short: 'Long vowels', icon: '🔤', mats: ['jigsawlong2', 'longvowels2'],
    teach: [
      'A long vowel sound can be spelled in <strong>different ways</strong>: d<strong>ay</strong>, r<strong>ai</strong>n, m<strong>a</strong>d<strong>e</strong>.',
      '<strong>Magic e</strong> goes at the end. It makes no sound, but it makes the vowel say its name: <em>tap → tap<strong>e</strong></em>.',
      'Words can <strong>rhyme</strong> and still have different spellings: <em>whale, snail</em>.',
    ],
    patterns: [spellPattern('vowel', 'Choose the spelling', 'Which spelling is right?', [
      ['I baked a', 'cake', 'caik', 'with my dad', 'In ‘cake’, long a is spelled a_e, with magic e at the end.'],
      ['We went to the beach by', 'train', 'trane', 'last summer', 'In ‘train’, long a is spelled ai.'],
      ['Come and', 'play', 'plai', 'in the garden', 'At the end of a word, long a is often spelled ay: play.', 'verb'],
      ['The stars were very', 'bright', 'brite', 'last night', 'In ‘bright’, long i is spelled igh.', 'adjective'],
      ['I ate a red', 'apple', 'appel', 'at break time', 'The end of ‘apple’ is spelled -le.'],
      ['My robot is made of', 'metal', 'metle', 'and plastic', 'The end of ‘metal’ is spelled -al.'],
    ], 'Read it back. Does the word look right?')],
    changes: [change('I can rid my bike.', 'Add magic e to one word.', [['subject', 'I'], ['verb', 'can ride', [['can rid', '‘rid’ has a short i. Add magic e to make ‘ride’.'], ['can ried', 'Magic e goes at the end of the word: ride.']]], ['noun', 'my bike'], ['punct', '.']])],
  };
  MATS.jigsawlong2 = spellJigsaw('Long vowel jigsaws', 'Add magic e, or find a word that rhymes.', 'vowel', 'matching word', {
    magic: ['Add magic e', 'Add e to the end and the vowel says its name: hop → hope.', [
      ['tap', 'tape', '📼', 'Mend the page with some tape.', 'Magic e makes a say its name.', 'taip'], ['hop', 'hope', '🤞', 'I hope it is sunny tomorrow.', 'Magic e makes o say its name.', 'hoap'],
      ['cub', 'cube', '🧊', 'She put an ice cube in her drink.', 'Magic e makes u say its name.', 'cueb'], ['kit', 'kite', '🪁', 'My kite flew over the trees.', 'Magic e makes i say its name.', 'kight'],
      ['pin', 'pine', '🌲', 'A pine tree grows by the lake.', 'Magic e makes i say its name.', 'pighn'], ['cap', 'cape', '🦸', 'The hero wore a red cape.', 'Magic e makes a say its name.', 'caip'],
      ['plan', 'plane', '✈️', 'The plane landed at noon.', 'Magic e makes a say its name.', 'playn']]],
    rhyme: ['Find the rhyme', 'These words rhyme, but the long vowel is spelled in a different way.', [
      ['whale', 'snail', '🐌', 'A snail carries its shell on its back.', 'a_e and ai make the same sound.', 'snale'], ['green', 'bean', '🌱', 'We planted a bean in a pot.', 'ee and ea make the same sound.', 'bene'],
      ['light', 'bite', '🍎', 'Take a big bite of the apple.', 'igh and i_e make the same sound.', 'biet'], ['boat', 'note', '📝', 'Gran left a note on the table.', 'oa and o_e make the same sound.', 'noat'],
      ['moon', 'June', '📅', 'My birthday is in June.', 'oo and u_e make the same sound.', 'Joon'], ['blue', 'chew', '🐄', 'Cows chew grass all day.', 'ue and ew make the same sound.', 'chue']]],
  }, 'Match the real words and keep the tricksters in the tray.');
  MATS.longvowels2 = tabMat('🔤 One sound, different spellings', 'Tap a sound to see how we can spell it.', [
    ['Long a', 'Look for ai, ay and a_e.', [['r**ai**n, sn**ai**l'], ['d**ay**, pl**ay**'], ['m**a**d**e**, c**a**k**e**']], 'ay often comes at the end of a word. ai often comes in the middle.', 'vowel', 'a sentence'],
    ['Long e and long i', 'Look for ee and ea, then igh and i_e.', [['gr**ee**n, b**ea**n'], ['l**igh**t, k**i**t**e**']], 'igh has three letters, but it makes one sound.', 'vowel', 'a sentence'],
    ['Long o and long u', 'Look for oa and o_e, then oo, ew and u_e.', [['b**oa**t, n**o**t**e**'], ['m**oo**n, ch**ew**, J**u**n**e**']], 'Say the word slowly. Can you hear the long vowel?', 'vowel', 'a sentence'],
    ['The end of apple', 'The same ending can be spelled -le, -el or -al.', [['app**le**, tab**le**'], ['trav**el**, tunn**el**'], ['met**al**, ped**al**']], '-le is the one we use most.', 'vowel', 'a sentence'],
  ]);

  // ---- Year 3: the j and k sounds
  const CONS3 = {
    id: 'consonants3', codes: '3Ww.01', title: 'Spelling the j and k sounds', short: 'j and k sounds', icon: '🔤', mats: ['jigsawcons3', 'consonants3'],
    teach: [
      'The <strong>j</strong> sound can be spelled <strong>j</strong> (jar), <strong>g</strong> (giraffe), <strong>-ge</strong> (cage) or <strong>-dge</strong> (bridge).',
      'The <strong>k</strong> sound can be spelled <strong>c</strong> (cat), <strong>k</strong> (kitten) or <strong>-ck</strong> (brick).',
      'Use <strong>-dge</strong> and <strong>-ck</strong> straight after a <strong>short vowel</strong>: <em>edge, clock</em>. They never start a word.',
    ],
    patterns: [spellPattern('cons', 'Choose the spelling', 'Is the vowel before it short or long?', [
      ['We walked across the', 'bridge', 'brige', 'to the island', 'After a short vowel, the j sound at the end is spelled -dge: bridge.'],
      ['The hamster ran around its', 'cage', 'cagge', 'all night', 'After a long vowel, the j sound at the end is spelled -ge: cage.'],
      ['At the zoo, the', 'giraffe', 'jiraffe', 'ate the highest leaves', 'The j sound can be spelled g when the next letter is e, i or y: giraffe.'],
      ['Our new', 'kitten', 'citten', 'is asleep on my bed', 'Before e or i, the k sound is usually spelled k: kitten.'],
      ['The third little pig built a', 'brick', 'brik', 'house', 'After a short vowel, the k sound at the end is spelled -ck: brick.', 'adjective'],
      ['There is a', 'large', 'lardge', 'puddle by the gate', '-dge only comes straight after a short vowel. In ‘large’, there is an r before the j sound.', 'adjective'],
    ], 'Listen to the vowel before you choose.')],
    changes: [change('The milk is in the frige.', 'Fix the spelling of one word.', [['mainclause', 'The milk is in the'], ['noun', 'fridge', [['frige', 'The i is short, so the ending needs a d: fridge.'], ['fridje', 'English words hardly ever end in j. Use -dge: fridge.']]], ['punct', '.']])],
  };
  MATS.jigsawcons3 = spellJigsaw('Sound jigsaws', 'Match each clue to the word.', 'cons', 'word', {
    j: ['The j sound', 'j, g, -ge or -dge? After a short vowel, the ending is -dge.', [
      ['a very tall animal', 'giraffe', '🦒', 'The giraffe bent down to drink.', 'g before i can make a j sound.', 'jiraffe'], ['it crosses a river', 'bridge', '🌉', 'A train went over the bridge.', 'Short i, so -dge.', 'brige'],
      ['a pot for jam', 'jar', '🍯', 'The jar was full of honey.', 'The j sound at the start of a word is often j.', 'gjar'], ['a home for a hamster', 'cage', '🐹', 'Please close the cage.', 'Long a, so -ge.', 'cagge'],
      ['a row of bushes', 'hedge', '🌿', 'A robin lives in our hedge.', 'Short e, so -dge.', 'hege'], ['very, very big', 'huge', '🐘', 'The elephant had huge ears.', 'Long u, so -ge.', 'hudge']]],
    k: ['The k sound', 'c, k or -ck? After a short vowel, the ending is -ck.', [
      ['a baby cat', 'kitten', '🐱', 'The kitten chased the wool.', 'Use k before i.', 'citten'], ['a block for a wall', 'brick', '🧱', 'He put one more brick on the wall.', 'Short i, so -ck.', 'brik'],
      ['it tells the time', 'clock', '🕰️', 'The clock struck twelve.', 'Short o, so -ck.', 'clok'], ['a birthday treat', 'cake', '🎂', 'We ate cake at the party.', 'Long a with magic e, so just k.', 'cacke'],
      ['it opens a door', 'key', '🔑', 'The key was under the mat.', 'Use k before e.', 'ckey'], ['you drink from it', 'cup', '🥤', 'My cup has stars on it.', 'Use c before a, o and u.', 'kup']]],
  }, 'Listen for short and long vowels.');
  MATS.consonants3 = tabMat('🔤 Which spelling?', 'Tap a spelling to see where it goes.', [
    ['j and g', 'At the start, use j or g. g can only make a j sound before e, i or y.', [['**j**ar, **j**ump'], ['**g**iraffe, **g**em']], 'Before a, o and u, use j: jam, job, jug.', 'cons', 'a sentence'],
    ['-ge and -dge', 'After a short vowel, use -dge. Everywhere else, use -ge.', [['bri**dge**, e**dge**'], ['ca**ge**, lar**ge**']], 'English words hardly ever end in the letter j.', 'cons', 'a sentence'],
    ['c, k and -ck', 'Use c before a, o and u. Use k before e and i. Use -ck after a short vowel.', [['**c**at, **c**up'], ['**k**itten, **k**ey'], ['bri**ck**, clo**ck**']], '-ck never starts a word.', 'cons', 'a sentence'],
  ]);

  // ---- Year 3: super-, anti-, auto-
  const PRE3 = {
    id: 'prefixes3', title: 'Prefixes: super-, anti-, auto-', short: 'super-, anti-, auto-', icon: '🧩', mats: ['jigsawpre3', 'prefixes3'],
    teach: [
      '<strong>super-</strong> means <strong>above</strong> or <strong>more than</strong>: <em>superhero</em>.',
      '<strong>anti-</strong> means <strong>against</strong>: <em>antiseptic</em> works against germs.',
      '<strong>auto-</strong> means <strong>self</strong>: an <em>automatic</em> door opens by itself.',
    ],
    patterns: [spellPattern('prefix', 'Choose the prefix', 'Which prefix has the right meaning?', [
      ['The new', 'supermarket', 'antimarket', 'is open until ten', 'super- means more than: a supermarket is more than a market.'],
      ['Mum put some', 'antiseptic', 'superseptic', 'cream on my cut', 'anti- means against. This cream works against germs.', 'adjective'],
      ['The doors at the library are', 'automatic', 'antimatic', 'and very quiet', 'auto- means self. The doors open by themselves.', 'adjective'],
      ['The footballer wrote her', 'autograph', 'supergraph', 'on my shirt', 'auto- means self. An autograph is your own name in your own writing.'],
      ['To open the jar, turn the lid', 'anticlockwise', 'superclockwise', 'with your hand', 'anti- means against. Anticlockwise is the opposite way to a clock.', 'adverb'],
      ['I dressed up as a', 'superhero', 'autohero', 'for the party', 'super- means more than. A superhero can do more than other people.'],
    ], 'A prefix changes the meaning of a word.')],
    changes: [change('The door opens by itself.', 'Use a word that starts with auto-.', [['subject', 'The door'], ['verb', 'is'], ['adjective', 'automatic', [['antimatic', 'anti- means against. Use the prefix that means self.'], ['supermatic', 'super- means more than. Use the prefix that means self.']]], ['punct', '.']])],
  };
  MATS.jigsawpre3 = spellJigsaw('Prefix jigsaws', 'Match each meaning to the word.', 'prefix', 'word', {
    words: ['super-, anti-, auto-', 'super- means more than. anti- means against. auto- means self.', [
      ['a hero with powers', 'superhero', '🦸', 'The superhero lifted the bus.', 'super- means more than.', 'autohero'], ['a big food shop', 'supermarket', '🛒', 'We bought rice at the supermarket.', 'super- means more than.', 'antimarket'],
      ['it fights germs', 'antiseptic', '🩹', 'The nurse used antiseptic on the graze.', 'anti- means against.', 'autoseptic'], ['the other way to a clock', 'anticlockwise', '🔄', 'Skate anticlockwise around the rink.', 'anti- means against.', 'autoclockwise'],
      ['it works by itself', 'automatic', '🚪', 'Stand back from the automatic gate.', 'auto- means self.', 'supermatic'], ['your own signature', 'autograph', '✍️', 'The singer gave me her autograph.', 'auto- means self.', 'supergraph'],
      ['the story of your life', 'autobiography', '📖', 'The explorer wrote an autobiography.', 'auto- means self.', 'superbiography']]],
  }, 'Think about what the prefix means.');
  Object.assign(MATS.jigsawpre3.sets.tricks, { tip: 'Two pieces are tricksters: they have the wrong prefix. Think about what the prefix means.', trickMsg: (fake, real) => `‘${fake}’ is a trickster. The real word is ‘${real[1]}’. ${real[4]}`, trickEnd: ' have the wrong prefix.' });
  MATS.prefixes3 = tabMat('🧩 What does it mean?', 'Tap a prefix to see its meaning.', [
    ['super-', 'It means above or more than.', [['**super**hero'], ['**super**market']], 'super + star = superstar. The spelling of the root word stays the same.', 'prefix', 'a sentence'],
    ['anti-', 'It means against.', [['**anti**septic'], ['**anti**clockwise']], 'Don’t mix it up with ante-, which means before.', 'prefix', 'a sentence'],
    ['auto-', 'It means self.', [['**auto**matic'], ['**auto**graph']], 'An autobiography is the story of your own life. A biography is about someone else’s.', 'prefix', 'a sentence'],
  ]);

  // ---- Year 4: silent letters, and vowels that don't sound as you expect
  const SILENT4 = {
    id: 'silent4', codes: '4Ww.01', title: 'Silent letters and tricky vowels', short: 'Silent letters', icon: '🔤', mats: ['jigsawsilent4', 'silent4'],
    teach: [
      'Some letters are <strong>silent</strong>. We write them but we don’t say them: <em><strong>k</strong>nife, lam<strong>b</strong>, <strong>w</strong>rist</em>.',
      'Before <strong>v</strong>, a short u sound is often spelled <strong>o</strong>: <em>l<strong>o</strong>ve, gl<strong>o</strong>ve</em>.',
      'After <strong>w</strong>, vowels often change their sound: <em>w<strong>a</strong>nt, w<strong>a</strong>ter, w<strong>o</strong>rd</em>.',
    ],
    patterns: [spellPattern('silent', 'Choose the spelling', 'Is there a letter you can’t hear?', [
      ['The chef sharpened the', 'knife', 'nife', 'before lunch', '‘knife’ starts with a silent k.'],
      ['The newborn', 'lamb', 'lam', 'stood up on wobbly legs', '‘lamb’ ends with a silent b.'],
      ['I fell over and hurt my', 'wrist', 'rist', 'on the ice', '‘wrist’ starts with a silent w.'],
      ['I would', 'love', 'luv', 'to see the northern lights', 'Before v, the short u sound is spelled o: love.', 'verb'],
      ['The horse drank some', 'water', 'worter', 'from the stream', 'After w, the letter a often makes an ‘or’ sound: water.'],
      ['Look up this', 'word', 'wurd', 'in a dictionary', 'After w, the letters or often sound like ‘er’: word.'],
    ], 'Say the silent letter in your head to help you remember it.')],
    changes: [change('I no the answer.', 'Fix the word with a missing silent letter.', [['subject', 'I'], ['verb', 'know', [['no', '‘no’ is the opposite of yes. This word starts with a silent k.'], ['kno', 'You found the silent k. Now add the w: know.']]], ['noun', 'the answer'], ['punct', '.']])],
  };
  MATS.jigsawsilent4 = spellJigsaw('Silent letter jigsaws', 'Match each clue to the word.', 'silent', 'word', {
    silent: ['Silent letters', 'Look for the letter you can’t hear.', [
      ['it cuts bread', 'knife', '🔪', 'Use a knife to spread the butter.', 'The k is silent.', 'nife'], ['a baby sheep', 'lamb', '🐑', 'The lamb ran to its mother.', 'The b is silent.', 'lamm'],
      ['where you wear a watch', 'wrist', '⌚', 'She wore a bracelet on her wrist.', 'The w is silent.', 'rist'], ['a tiny bit of bread', 'crumb', '🍞', 'Not a crumb was left on the plate.', 'The b is silent.', 'crum'],
      ['land with sea around it', 'island', '🏝️', 'We rowed to the island.', 'The s is silent.', 'iland'], ['use your ears', 'listen', '👂', 'Please listen to the story.', 'The t is silent.', 'lissen']]],
    vowels: ['Tricky vowels', 'Look at the letter before or after the vowel. Is it v or w?', [
      ['they warm your hands', 'gloves', '🧤', 'My gloves are in my pocket.', 'o before v sounds like short u.', 'gluvs'], ['not old', 'young', '👶', 'The young fox followed its mother.', 'ou sounds like short u here.', 'yung'],
      ['it comes from a tap', 'water', '💧', 'The plant needs more water.', 'a after w sounds like ‘or’.', 'worter'], ['a white bird', 'swan', '🦢', 'A swan glided across the lake.', 'a after w sounds like short o.', 'swon'],
      ['a job to do', 'work', '🧹', 'It was hard work digging the garden.', 'or after w sounds like ‘er’.', 'wurk'], ['a bit hot', 'warm', '🌤️', 'The sand was warm under our feet.', 'ar after w sounds like ‘or’.', 'waurm']]],
  }, 'Which letter is missing or wrong?');
  MATS.silent4 = tabMat('🔤 Write it, don’t say it', 'Tap a pattern to see some words.', [
    ['Silent k and w', 'k is silent before n. w is silent before r.', [['**k**nife, **k**nee, **k**now'], ['**w**rite, **w**rist, **w**rong']], 'Long ago, people did say the k in knife.', 'silent', 'a sentence'],
    ['Silent b, s and t', 'b is silent after m at the end of a word.', [['lam**b**, crum**b**, thum**b**'], ['i**s**land, lis**t**en, cas**t**le']], 'To remember it, say is-land in your head.', 'silent', 'a sentence'],
    ['o before v', 'The short u sound is spelled o before v.', [['l**o**ve, gl**o**ve, ab**o**ve']], 'English words hardly ever end in v, so there is an e after it.', 'silent', 'a sentence'],
    ['Vowels after w', 'w changes the vowel that comes after it.', [['w**a**nt, sw**a**n'], ['w**ar**, w**ar**m, w**a**ter'], ['w**or**d, w**or**k, w**or**m']], 'warm and worm: ar sounds like ‘or’, and or sounds like ‘er’.', 'silent', 'a sentence'],
  ]);

  // ---- Year 4: plural rules
  const PLURALS4 = {
    id: 'plurals4', codes: '4Ww.02', title: 'Plural rules: -s, -es, -ies, -ves', short: 'Plural rules', icon: '🐱', mats: ['jigsawplur4', 'plurals4'],
    teach: [
      'Most nouns add <strong>-s</strong>. Nouns that end in <strong>s, x, ch, sh</strong> add <strong>-es</strong>: <em>foxes, dishes</em>.',
      'If a noun ends in a <strong>consonant + y</strong>, change y to <strong>-ies</strong>: <em>baby → babies</em>. If it ends in a <strong>vowel + y</strong>, just add -s: <em>toy → toys</em>.',
      'Many nouns that end in <strong>f</strong> or <strong>fe</strong> change to <strong>-ves</strong>: <em>leaf → leaves</em>. Some don’t: <em>chef → chefs</em>.',
    ],
    patterns: [spellPattern('plural4', 'More than one', 'Look at the end of the noun. Which rule does it follow?', [
      ['The twins are only', 'babies', 'babys', 'so they can’t walk yet', 'baby ends in a consonant and y, so change y to ies: babies.'],
      ['Two cheeky', 'monkeys', 'monkies', 'stole our bananas', 'monkey ends in a vowel and y, so just add s: monkeys.'],
      ['In autumn, the', 'leaves', 'leafs', 'turn red and gold', 'leaf changes its f to ves: leaves.'],
      ['We put the books on the', 'shelves', 'shelfs', 'in the library', 'shelf changes its f to ves: shelves.'],
      ['The family of', 'foxes', 'foxs', 'lived in a den', 'fox ends in x, so add es: foxes.'],
      ['The restaurant has three', 'chefs', 'cheves', 'in the kitchen', 'chef is an exception. It keeps its f: chefs.'],
    ], 'Test the rule on another noun. Does it still work?', 'plural noun')],
    changes: [change('The lady told us a story.', 'Make both nouns plural.', [['mainclause', 'The ladies', [['The ladys', 'lady ends in a consonant and y, so change y to ies: ladies.']]], ['verb', 'told us'], ['noun', 'stories', [['storys', 'story ends in a consonant and y, so change y to ies: stories.'], ['storeys', '‘storeys’ are the floors of a building. Change y to ies: stories.']]], ['punct', '.']])],
  };
  MATS.jigsawplur4 = spellJigsaw('Plural jigsaws', 'Match one to more than one.', 'plural4', 'plural', {
    y: ['Nouns ending in y', 'Is the letter before y a vowel? Then just add s.', [
      ['baby', 'babies', '👶', 'Both babies were fast asleep.', 'Consonant + y: change y to ies.', 'babys'], ['story', 'stories', '📚', 'Grandpa tells the best stories.', 'Consonant + y: change y to ies.', 'storys'],
      ['berry', 'berries', '🫐', 'We picked berries in the woods.', 'Consonant + y: change y to ies.', 'berrys'], ['city', 'cities', '🏙️', 'They visited three cities in Spain.', 'Consonant + y: change y to ies.', 'citys'],
      ['toy', 'toys', '🧸', 'Put your toys in the box.', 'Vowel + y: just add s.', 'toies'], ['monkey', 'monkeys', '🐒', 'The monkeys swung from tree to tree.', 'Vowel + y: just add s.', 'monkies']]],
    f: ['Nouns ending in f', 'Many change f to ves, but not all of them.', [
      ['leaf', 'leaves', '🍂', 'We jumped in the leaves.', 'f changes to ves.', 'leafes'], ['wolf', 'wolves', '🐺', 'The wolves howled at the moon.', 'f changes to ves.', 'wolfes'],
      ['loaf', 'loaves', '🍞', 'The baker made fifty loaves.', 'f changes to ves.', 'loafes'], ['half', 'halves', '🍎', 'Cut the apple into halves.', 'f changes to ves.', 'halfes'],
      ['knife', 'knives', '🍴', 'Put the knives and forks on the table.', 'fe changes to ves.', 'knifs'], ['chef', 'chefs', '👩‍🍳', 'The chefs wore tall white hats.', 'An exception: just add s.', 'cheves']]],
    es: ['Add -s or -es', 'Can you hear an extra beat? Then add -es.', [
      ['fox', 'foxes', '🦊', 'Two foxes crossed the road.', 'x: add es.', 'foxs'], ['dish', 'dishes', '🍽️', 'Dad washed the dishes.', 'sh: add es.', 'dishs'],
      ['bus', 'buses', '🚌', 'The buses were all full.', 's: add es.', 'bussis'], ['potato', 'potatoes', '🥔', 'We peeled the potatoes.', 'potato is one of the o words that adds es.', 'potatos'],
      ['chair', 'chairs', '🪑', 'Please stack the chairs.', 'Just add s.', 'chaires'], ['torch', 'torches', '🔦', 'We took torches to the cave.', 'ch: add es.', 'torchs']]],
  }, 'Which rule has been broken?');
  MATS.plurals4 = tabMat('🐱 Find the rule', 'Look at the last letters of the noun.', [
    ['-s or -es', 'Add -es after s, x, ch and sh.', [['chair', 'chair**s**'], ['fox', 'fox**es**'], ['dish', 'dish**es**']], 'Some words that end in o add -es too: potatoes, heroes.', 'plural4', 'a sentence'],
    ['-ies', 'Consonant + y: change y to ies.', [['baby', 'bab**ies**'], ['city', 'cit**ies**']], 'Vowel + y: just add s, as in toys and keys.', 'plural4', 'a sentence'],
    ['-ves', 'Many nouns change f or fe to ves.', [['leaf', 'lea**ves**'], ['knife', 'kni**ves**']], 'Exceptions: chefs, roofs, cliffs.', 'plural4', 'a sentence'],
  ]);

  // ---- Year 4: trans-, pre-, -ion, -ation, -ous
  const AFFIXES4 = {
    id: 'affixes4', codes: '4Ww.03', title: 'Prefixes and suffixes: trans-, pre-, -ation, -ous', short: 'trans-, pre-, -ation, -ous', icon: '🧩', mats: ['jigsawaff4', 'affixes4'],
    teach: [
      '<strong>pre-</strong> means <strong>before</strong> (preview). <strong>trans-</strong> means <strong>across</strong> or <strong>changed</strong> (transport, transform).',
      '<strong>-ion</strong> and <strong>-ation</strong> turn verbs into <strong>nouns</strong>: <em>act → action, inform → information</em>.',
      '<strong>-ous</strong> turns nouns into <strong>adjectives</strong>: <em>danger → dangerous</em>. If the root ends in e, drop it: <em>fame → famous</em>.',
    ],
    patterns: [spellPattern('affix4', 'Choose the spelling', 'Does the root word change?', [
      ['Before you bake,', 'preheat', 'transheat', 'the oven', 'pre- means before. You heat the oven before you use it.', 'verb'],
      ['Lorries', 'transport', 'preport', 'food across the country', 'trans- means across. Transport is carrying things from one place to another.', 'verb'],
      ['The website gives', 'information', 'informtion', 'about rare birds', 'inform + ation = information.'],
      ['We had a big', 'celebration', 'celebrateion', 'at the end of term', 'celebrate drops its e before -ion: celebration.'],
      ['The story has a', 'famous', 'fameous', 'last line', 'fame drops its e before -ous: famous.', 'adjective'],
      ['Skating on thin ice is', 'dangerous', 'dangerus', 'and foolish', 'The suffix is spelled -ous: dangerous.', 'adjective'],
    ], 'Find the root word first, then add the prefix or suffix.')],
    changes: [change('They explored the cave.', 'Turn ‘explored’ into a noun ending in -ation.', [['mainclause', 'Their'], ['noun', 'exploration', [['exploreation', 'Drop the e from explore before you add -ation: exploration.'], ['exploretion', 'Drop the e and add -ation: exploration.']]], ['mainclause', 'of the cave took all day'], ['punct', '.']])],
  };
  MATS.jigsawaff4 = spellJigsaw('Prefix and suffix jigsaws', 'Match each root word or meaning to its partner.', 'affix4', 'word', {
    pre: ['pre- and trans-', 'pre- means before. trans- means across or changed.', [
      ['see it before others', 'preview', '🎬', 'We watched a preview of the film.', 'pre- means before.', 'transview'], ['warm it first', 'preheat', '♨️', 'Remember to preheat the oven.', 'pre- means before.', 'transheat'],
      ['before written history', 'prehistoric', '🦕', 'The museum has a prehistoric footprint.', 'pre- means before.', 'transhistoric'], ['carry across', 'transport', '🚚', 'Boats transport fruit around the world.', 'trans- means across.', 'tranport'],
      ['change shape', 'transform', '🦋', 'Caterpillars transform into butterflies.', 'trans- can mean changed.', 'tranceform'], ['you can see through it', 'transparent', '🪟', 'The jellyfish was almost transparent.', 'trans- means across or through.', 'tranparent']]],
    ion: ['-ion and -ation', 'These suffixes make nouns. Does the root lose an e?', [
      ['act', 'action', '🎬', 'The film was full of action.', 'act + ion', 'actshun'], ['inform', 'information', 'ℹ️', 'Read the information on the sign.', 'inform + ation', 'informtion'],
      ['invite', 'invitation', '💌', 'An invitation came in the post.', 'invite loses its e.', 'inviteation'], ['celebrate', 'celebration', '🎉', 'The celebration went on all night.', 'celebrate loses its e.', 'celebrateion'],
      ['explore', 'exploration', '🧭', 'Space exploration takes years.', 'explore loses its e.', 'exploreation'], ['imagine', 'imagination', '💭', 'Use your imagination to finish the story.', 'imagine loses its e.', 'imagineation']]],
    ous: ['-ous', '-ous makes adjectives. It means full of.', [
      ['danger', 'dangerous', '⚠️', 'The path was steep and dangerous.', 'danger + ous', 'dangerus'], ['fame', 'famous', '🌟', 'A famous author visited our school.', 'fame loses its e.', 'fameous'],
      ['poison', 'poisonous', '🍄', 'Some mushrooms are poisonous.', 'poison + ous', 'poisonus'], ['mountain', 'mountainous', '⛰️', 'Nepal is a mountainous country.', 'mountain + ous', 'mountainus'],
      ['nerve', 'nervous', '😬', 'I felt nervous before the show.', 'nerve loses its e.', 'nerveous'], ['adventure', 'adventurous', '🧗', 'My adventurous aunt climbs cliffs.', 'adventure loses its e.', 'adventureous']]],
  }, 'Check the root word. Should an e be dropped?');
  MATS.affixes4 = tabMat('🧩 Build the word', 'Tap one to see how it changes a word.', [
    ['pre-', 'It means before.', [['view', '**pre**view'], ['heat', '**pre**heat']], 'The word prefix has pre- in it: it is fixed before the root.', 'affix4', 'a sentence'],
    ['trans-', 'It means across, through or changed.', [['form', '**trans**form'], ['port', '**trans**port']], 'port comes from a Latin word that means carry.', 'affix4', 'a sentence'],
    ['-ion and -ation', 'They turn verbs into nouns.', [['act', 'act**ion**'], ['inform', 'inform**ation**'], ['invite', 'invit**ation**']], 'If the verb ends in e, drop the e first.', 'affix4', 'a sentence'],
    ['-ous', 'It turns nouns into adjectives.', [['danger', 'danger**ous**'], ['fame', 'fam**ous**']], 'If the noun ends in e, the e usually goes.', 'affix4', 'a sentence'],
  ]);

  // ---- Year 4: word families
  const FAMILIES4 = {
    id: 'families4', codes: '4Ww.04', title: 'Word families: sign, signal, signature', short: 'Word families', icon: '👪', mats: ['jigsawfam4', 'families4'],
    teach: [
      'Words in a <strong>family</strong> share the same root and have linked meanings: <em>medicine, medical</em>.',
      'The root often keeps its <strong>spelling</strong>, even when the <strong>sound</strong> changes: <em>sign → signature</em>.',
      'A word’s family can help you with <strong>silent letters</strong>. You can’t hear the g in sign, but you can in signal.',
    ],
    patterns: [spellPattern('family', 'Use the family', 'Think of another word from the same family.', [
      ['At the end of the letter, write your', 'signature', 'sinature', 'in ink', 'signature belongs to the family of sign, so it keeps the g.'],
      ['The doctor carried a', 'medical', 'medisal', 'bag', 'medical belongs to the family of medicine, so it keeps the c.', 'adjective'],
      ['Our street feels', 'familiar', 'fermiliar', 'to me now', 'familiar belongs to the family of ‘family’, so it starts fam-.', 'adjective'],
      ['The', 'electrician', 'electrishun', 'fixed the lights', 'electrician belongs to the family of electric, so it keeps the c.'],
      ['Fruit is good for your', 'health', 'helth', 'and your teeth', 'health belongs to the family of heal, so it keeps the ea.'],
      ['Reading adds to your', 'knowledge', 'nowledge', 'of the world', 'knowledge belongs to the family of know, so it keeps the silent k.'],
    ], 'If you can spell one word in the family, it helps you with the others.')],
    changes: [change('She plays music for a living.', 'Use a noun from the music family.', [['subject', 'She'], ['verb', 'is'], ['noun', 'a musician', [['a musishun', 'Keep the c from music: musician.'], ['a musicer', 'That isn’t a real word. Someone who plays music is a musician.']]], ['punct', '.']])],
  };
  MATS.jigsawfam4 = spellJigsaw('Word family jigsaws', 'Match two words from the same family.', 'family', 'word from the same family', {
    fam: ['Same family', 'Look for the letters both words share.', [
      ['sign', 'signature', '🖊️', 'Her signature was hard to read.', 'You can hear the g now.', 'sinature'], ['medicine', 'medical', '🩺', 'The ship had a medical team.', 'Both start medic-.', 'medisal'],
      ['family', 'familiar', '👋', 'I saw a familiar face in the crowd.', 'Both start famil-.', 'fermiliar'], ['heal', 'health', '🥦', 'Exercise is good for your health.', 'Both have heal.', 'helth'],
      ['know', 'knowledge', '🧠', 'Her knowledge of bees is amazing.', 'Both start with a silent k.', 'nowledge'], ['two', 'twice', '✌️', 'We went on the slide twice.', 'Both start tw-.', 'tuice'], ['nature', 'natural', '🌳', 'Honey is a natural sweetener.', 'Both start natur-.', 'nacheral']]],
    people: ['People and jobs', 'The job keeps the spelling of the root word.', [
      ['music', 'musician', '🎻', 'The musician played a slow tune.', 'Keep the c: -cian.', 'musishun'], ['magic', 'magician', '🎩', 'The magician made a coin disappear.', 'Keep the c: -cian.', 'magishun'],
      ['electric', 'electrician', '💡', 'An electrician repaired the lamp.', 'Keep the c: -cian.', 'electrishun'], ['science', 'scientist', '🔬', 'The scientist looked at the slide.', 'Keep the sc.', 'sientist'],
      ['cycle', 'cyclist', '🚴', 'Every cyclist wore a helmet.', 'Keep the cycl.', 'ciclist'], ['act', 'actor', '🎭', 'The actor forgot his lines.', 'act + or', 'actter']]],
  }, 'Think about the root word.');
  MATS.families4 = tabMat('👪 Meet the families', 'Tap a family to see who belongs.', [
    ['sign', 'You can’t hear the g in sign, but you can in the others.', [['si**g**n'], ['si**g**nal'], ['si**g**nature']], 'The root is about making a mark.', 'family', 'a sentence'],
    ['medicine', 'The c changes its sound, but not its spelling.', [['medi**c**ine'], ['medi**c**al'], ['medi**c**ation']], 'The root is about healing.', 'family', 'a sentence'],
    ['two', 'The w is silent in two. You can hear it in the others.', [['t**w**o'], ['t**w**ice'], ['t**w**in']], 'All of them are about the number 2.', 'family', 'a sentence'],
  ]);

  // ---- Years 4 and 5: the same letters with different sounds
  const STRINGS4 = {
    id: 'strings4', codes: '4Ww.06', title: 'Same letters, different sounds: ough and ea', short: 'ough and ea', icon: '👂', mats: ['jigsawstr4', 'strings4'],
    teach: [
      'The letters <strong>ough</strong> can make many different sounds: <em>t<strong>ough</strong>, thr<strong>ough</strong>, pl<strong>ough</strong>, c<strong>ough</strong></em>.',
      'The letters <strong>ea</strong> change too: <em>s<strong>ea</strong>, br<strong>ea</strong>d, br<strong>ea</strong>k</em>.',
      'Learn each word with a <strong>rhyme</strong> or a <strong>sentence</strong> to help you remember how it sounds.',
    ],
    patterns: [spellPattern('string', 'Choose the word', 'The words look alike. Which one makes sense?', [
      ['The farmer pulled the', 'plough', 'through', 'across the field', 'plough rhymes with cow. It turns over the soil.'],
      ['We walked', 'through', 'though', 'the dark tunnel', 'through rhymes with blue. It means from one side to the other.', 'preposition'],
      ['The meat was too', 'tough', 'trough', 'to chew', 'tough rhymes with stuff. It means hard or strong.', 'adjective'],
      ['The pigs ate from a', 'trough', 'tough', 'in the yard', 'trough rhymes with off. It holds food or water for animals.'],
      ['I made a sandwich with fresh', 'bread', 'break', 'and cheese', 'bread rhymes with shed.'],
      ['Be careful not to', 'break', 'bread', 'the glass', 'break rhymes with cake.', 'verb'],
    ], 'Read it aloud. Does it sound right?')],
    changes: [change('She walked though the door.', 'Fix one word.', [['subject', 'She'], ['verb', 'walked'], ['preposition', 'through', [['though', '‘though’ rhymes with snow and means ‘but’. This word rhymes with blue.'], ['trough', 'A trough holds food for animals. This word rhymes with blue.']]], ['noun', 'the door'], ['punct', '.']])],
  };
  MATS.jigsawstr4 = spellJigsaw('Rhyme jigsaws', 'Match each word to a word that rhymes with it.', 'string', 'rhyme', {
    ough: ['Words with ough', 'Say the word aloud. What does it rhyme with?', [
      ['through', 'blue', '🔵', 'We saw blue sky through the clouds.', 'In ‘through’, ough sounds like oo.', ''], ['tough', 'stuff', '🎒', 'It was tough to carry all our stuff.', 'In ‘tough’, ough sounds like uff.', ''],
      ['plough', 'cow', '🐄', 'The cow stood beside the plough.', 'In ‘plough’, ough sounds like ow.', ''], ['though', 'snow', '❄️', 'The snow was deep, though it was melting.', 'In ‘though’, ough sounds like oh.', ''],
      ['cough', 'off', '🤧', 'I ran off to cough.', 'In ‘cough’, ough sounds like off.', ''], ['thought', 'caught', '🎣', 'I thought I had caught a fish.', 'In ‘thought’, ough sounds like or.', '']]],
    ea: ['Words with ea', 'ea can sound like ee, e or ay.', [
      ['sea', 'tree', '🌳', 'You can see the sea from the tree.', 'In ‘sea’, ea sounds like ee.', ''], ['bread', 'shed', '🏚️', 'A mouse ate the bread in the shed.', 'In ‘bread’, ea sounds like short e.', ''],
      ['break', 'cake', '🎂', 'We ate cake at break.', 'In ‘break’, ea sounds like ay.', ''], ['bear', 'chair', '🪑', 'The bear sat on the chair.', 'In ‘bear’, ear sounds like air.', ''],
      ['weather', 'feather', '🪶', 'A feather is light in windy weather.', 'In ‘weather’, ea sounds like short e.', ''], ['dream', 'seem', '😴', 'Did the dream seem real?', 'In ‘dream’, ea sounds like ee.', '']]],
  });
  MATS.strings4 = tabMat('👂 Listen carefully', 'The letters are the same, but the sounds are different.', [
    ['ough', 'It can sound like oo, uff, ow, oh, off or or.', [['thr**ough**', 'blue'], ['t**ough**', 'stuff'], ['pl**ough**', 'cow'], ['alth**ough**', 'snow'], ['c**ough**', 'off'], ['th**ough**t', 'caught']], 'Try it: the tough cough made me think it through.', 'string', 'a sentence'],
    ['ea', 'It can sound like ee, short e or ay.', [['s**ea**, dr**ea**m', 'tree'], ['br**ea**d, w**ea**ther', 'shed'], ['br**ea**k, gr**ea**t', 'cake']], 'read has two sounds: I read every day. I read a book last week.', 'string', 'a sentence'],
  ]);
  const STRINGS5 = {
    id: 'strings5', codes: '5Ww.07', title: 'Same letters, different sounds: ou, ie and ear', short: 'ou, ie and ear', icon: '👂', mats: ['jigsawstr5', 'strings5'],
    teach: [
      'Some letter strings have <strong>more than one sound</strong>: <em>p<strong>our</strong></em> and <em>h<strong>our</strong></em>, <em>p<strong>ie</strong></em> and <em>p<strong>ie</strong>ce</em>.',
      'You can’t always <strong>sound out</strong> these words. Think about how the whole word <strong>looks</strong>.',
      'Use a <strong>mnemonic</strong> (a memory trick): <em>a p<strong>ie</strong>ce of p<strong>ie</strong></em>, <em>you h<strong>ear</strong> with your <strong>ear</strong></em>.',
    ],
    patterns: [spellPattern('string', 'Choose the spelling', 'Which letter string is right?', [
      ['Dad began to', 'pour', 'poor', 'the juice into glasses', '‘pour’ has our in it. ‘poor’ means having very little money.', 'verb'],
      ['The match starts in an', 'hour', 'our', 'or so', '‘hour’ is a time and starts with a silent h. ‘our’ means belonging to us.'],
      ['I saved you a', 'piece', 'peice', 'of my birthday cake', 'Remember a piece of pie: piece has pie in it.'],
      ['My best', 'friend', 'freind', 'lives next door', 'Remember: a friend to the end. The i comes before the e.'],
      ['The doctor listened to my', 'heart', 'hart', 'with a stethoscope', 'You can hear a heart: it has hear in it. A hart is a kind of deer.'],
      ['On Mondays, we', 'learn', 'lern', 'to play the drums', 'You learn with your ears: learn has ear in it.', 'verb'],
    ], 'Use a memory trick for words that you often get wrong.')],
    changes: [change('The jurney took an our.', 'Fix two spellings.', [['subject', 'The journey', [['The jurney', 'It has the letter string our: journey.']]], ['verb', 'took'], ['noun', 'an hour', [['an our', '‘our’ means belonging to us. The time word starts with a silent h: hour.']]], ['punct', '.']])],
  };
  MATS.jigsawstr5 = spellJigsaw('Rhyme jigsaws', 'Match each word to a word that rhymes with it.', 'string', 'rhyme', {
    ou: ['Words with ou', 'ou has at least six sounds. Say each word aloud.', [
      ['pour', 'door', '🚪', 'Rain began to pour under the door.', 'our sounds like or.', ''], ['hour', 'tower', '🗼', 'We climbed the tower for an hour.', 'our sounds like ow-er.', ''],
      ['soup', 'hoop', '🏀', 'I scored a hoop, then had some soup.', 'ou sounds like oo.', ''], ['touch', 'much', '✋', 'Don’t touch it too much.', 'ou sounds like short u.', ''],
      ['could', 'wood', '🪵', 'We could build it from wood.', 'ou sounds like the oo in book.', ''], ['shoulder', 'colder', '🥶', 'My shoulder felt colder and colder.', 'ou sounds like oh.', '']]],
    ie: ['Words with ie and ear', 'One spelling, many sounds.', [
      ['pie', 'sky', '🌌', 'The moon was a pie in the sky.', 'ie sounds like long i.', ''], ['piece', 'fleece', '🧥', 'A piece of my fleece caught on the gate.', 'ie sounds like ee.', ''],
      ['friend', 'bend', '🛣️', 'My friend waited at the bend.', 'ie sounds like short e.', ''], ['bear', 'chair', '🪑', 'The bear sat on a chair.', 'ear sounds like air.', ''],
      ['heart', 'cart', '🛒', 'She painted a heart on the cart.', 'ear sounds like ar.', ''], ['learn', 'burn', '🔥', 'Learn why candles burn.', 'ear sounds like ur.', ''], ['hear', 'cheer', '📣', 'I could hear them cheer.', 'ear sounds like eer.', '']]],
  });
  MATS.strings5 = tabMat('👂 One spelling, many sounds', 'Tap a letter string to compare the words.', [
    ['our and ou', 'Compare the sound in each word.', [['p**our**', 'door'], ['h**our**', 'tower'], ['s**ou**p', 'hoop'], ['t**ou**ch', 'much']], 'Say journey, courage and colour. What sound does our make?', 'string', 'a sentence'],
    ['ie', 'It can sound like long i, ee or short e.', [['p**ie**, t**ie**', 'sky'], ['p**ie**ce, f**ie**ld', 'ee'], ['fr**ie**nd', 'bend']], 'A piece of pie helps you to remember piece.', 'string', 'a sentence'],
    ['ear', 'It has four different sounds.', [['h**ear**', 'cheer'], ['b**ear**', 'chair'], ['h**ear**t', 'cart'], ['l**ear**n', 'burn']], 'tear has two sounds: a tear in my eye, and a tear in my jeans.', 'string', 'a sentence'],
  ]);

  // ---- Year 5: endings you can't hear clearly
  const UNSTRESSED5 = {
    id: 'unstressed5', codes: '5Ww.01', title: 'Endings that are hard to hear: -er, -or, -ar, -y, -ey', short: 'Hard-to-hear endings', icon: '👂', mats: ['jigsawuns5', 'unstressed5'],
    teach: [
      'At the end of a word, a vowel is often <strong>unstressed</strong>. We say it so weakly that it is hard to know which letters to write.',
      'The sound at the end of <em>butt<strong>er</strong></em> can be spelled <strong>-er</strong>, <strong>-or</strong>, <strong>-ar</strong> or <strong>-re</strong>: <em>doct<strong>or</strong>, sug<strong>ar</strong>, cent<strong>re</strong></em>.',
      'The sound at the end of <em>cit<strong>y</strong></em> can be spelled <strong>-y</strong> or <strong>-ey</strong>: <em>mon<strong>ey</strong></em>.',
    ],
    patterns: [spellPattern('ending', 'Choose the ending', 'You can’t hear the difference. Which one looks right?', [
      ['I spread some', 'butter', 'buttar', 'on my toast', 'butter ends in -er. This is the most common spelling.'],
      ['The', 'doctor', 'docter', 'checked my ears', 'doctor ends in -or, like many words for people’s jobs: actor, author.'],
      ['Too much', 'sugar', 'suger', 'is bad for your teeth', 'sugar ends in -ar.'],
      ['There is a fountain in the', 'centre', 'centar', 'of the park', 'centre ends in -re, like theatre and metre.'],
      ['I keep my', 'money', 'mony', 'in a tin', 'money ends in -ey, like honey and monkey.'],
      ['After dark, the', 'city', 'citey', 'was full of lights', 'city ends in -y. This is more common than -ey.'],
    ], 'Say the word as it is spelled to help you remember: doc-TOR.')],
    changes: [change('The authar told a funny story.', 'Fix the ending of one word.', [['subject', 'The author', [['The authar', 'Many jobs end in -or: author, actor, doctor.'], ['The auther', 'Many jobs end in -or: author, actor, doctor.']]], ['verb', 'told'], ['noun', 'a funny story'], ['punct', '.']])],
  };
  MATS.jigsawuns5 = spellJigsaw('Word ending jigsaws', 'Match each clue to the word.', 'ending', 'word', {
    er: ['-er, -or, -ar, -re', 'They all sound the same, so look carefully.', [
      ['you spread it', 'butter', '🧈', 'The butter melted in the sun.', 'It ends in -er.', 'buttar'], ['it has eight legs', 'spider', '🕷️', 'A spider spun a web on the gate.', 'It ends in -er.', 'spidor'],
      ['they help you get well', 'doctor', '🩺', 'The doctor gave me some medicine.', 'It ends in -or.', 'docter'], ['they perform in plays', 'actor', '🎭', 'The actor bowed to the audience.', 'It ends in -or.', 'actar'],
      ['it makes food sweet', 'sugar', '🍬', 'Add the sugar slowly.', 'It ends in -ar.', 'suger'], ['the middle', 'centre', '🎯', 'The arrow hit the centre.', 'It ends in -re.', 'centar']]],
    ey: ['-y and -ey', '-y is more common, but -ey words are often useful ones.', [
      ['a very large town', 'city', '🏙️', 'The city has two rivers.', 'It ends in -y.', 'citey'], ['a baby dog', 'puppy', '🐶', 'The puppy chewed my slipper.', 'It ends in -y.', 'puppey'],
      ['bees make it', 'honey', '🍯', 'I like honey on porridge.', 'It ends in -ey.', 'huney'], ['you spend it', 'money', '💷', 'We raised money for the shelter.', 'It ends in -ey.', 'mony'],
      ['a long trip', 'journey', '🧳', 'The journey took two days.', 'It ends in -ey.', 'journy'], ['it says hee-haw', 'donkey', '🐴', 'The donkey refused to move.', 'It ends in -ey.', 'donkie']]],
  }, 'Does the ending look right?');
  MATS.unstressed5 = tabMat('👂 What can’t you hear?', 'Tap an ending to see some words.', [
    ['-er', 'This is the most common spelling.', [['butt**er**, spid**er**, wint**er**']], 'If you aren’t sure, -er is a sensible guess. Then check it.', 'ending', 'a sentence'],
    ['-or', 'Many words for people end in -or.', [['doct**or**, act**or**, auth**or**']], 'Look for -tor and -sor: inventor, professor.', 'ending', 'a sentence'],
    ['-ar and -re', 'These are less common, so learn them.', [['sug**ar**, coll**ar**, popul**ar**'], ['cent**re**, theat**re**, met**re**']], 'Many -re words come from French.', 'ending', 'a sentence'],
    ['-y and -ey', 'Both sound like ee.', [['cit**y**, pupp**y**, famil**y**'], ['mon**ey**, hon**ey**, journ**ey**']], 'Most words end in -y.', 'ending', 'a sentence'],
  ]);

  // ---- Year 5: homonyms
  const HOMONYMS5 = {
    id: 'homonyms5', codes: '5Ww.06', title: 'Homonyms: one word, two meanings', short: 'Homonyms', icon: '🔁', mats: ['jigsawhnym5', 'homonyms5'],
    teach: [
      '<strong>Homonyms</strong> have the <strong>same spelling</strong> but <strong>different meanings</strong>: a <em>wave</em> in the sea, and a <em>wave</em> of your hand.',
      'The rest of the sentence (the <strong>context</strong>) tells you which meaning is right.',
      'They are not the same as <strong>homophones</strong>, which sound the same but have different spellings: <em>sea, see</em>.',
    ],
    patterns: [spellPattern('meaning', 'Which meaning?', 'Use the rest of the sentence to work out the meaning.', [
      ['In ‘The dog began to bark’, ‘bark’ means', 'the noise a dog makes', 'the outside of a tree', '', 'The word ‘dog’ is the clue.'],
      ['In ‘The bark felt rough’, ‘bark’ means', 'the outside of a tree', 'the noise a dog makes', '', 'You can’t feel a noise, so it must be part of a tree.'],
      ['In ‘She sat on the river bank’, ‘bank’ means', 'the side of a river', 'a place that looks after money', '', 'The word ‘river’ is the clue.'],
      ['In ‘The bat hung upside down’, ‘bat’ means', 'a flying animal', 'something you hit a ball with', '', '‘hung upside down’ is the clue.'],
      ['In ‘The empty bag was light’, ‘light’ means', 'not heavy', 'not dark', '', 'The word ‘empty’ is the clue. It is about weight.'],
      ['In ‘Frogs can spring a long way’, ‘spring’ means', 'to jump', 'the season after winter', '', 'It is something that frogs do, so it is a verb.'],
    ], 'Context means the words around it.', 'meaning')],
    changes: [change('We watched the ____ and gave a ____.', 'Use the same word twice, with two meanings.', [['subject', 'We'], ['verb', 'watched'], ['noun', 'the wave', [['the waive', '‘waive’ means to give something up. Water in the sea makes a wave.']]], ['conjc', 'and'], ['verb', 'gave'], ['noun', 'a wave', [['a waive', 'Homonyms have the same spelling, so use wave again.']]], ['punct', '.']])],
  };
  MATS.jigsawhnym5 = spellJigsaw('Homonym jigsaws', 'Which word fits both meanings?', 'meaning', 'word', {
    both: ['Two meanings', 'One word must fit both clues.', [
      ['a hello, or part of the sea', 'wave', '🌊', 'I gave a wave as a huge wave hit the beach.', 'wave: a movement of the hand, or moving water', ''], ['a flying animal, or for cricket', 'bat', '🦇', 'A bat landed on my cricket bat.', 'bat: an animal, or something you hit a ball with', ''],
      ['a dog’s noise, or part of a tree', 'bark', '🐕', 'The dog began to bark at the bark.', 'bark: a noise, or the outside of a tree', ''], ['for money, or beside a river', 'bank', '🏦', 'The bank stands on the bank of the river.', 'bank: a place for money, or the side of a river', ''],
      ['not heavy, or not dark', 'light', '💡', 'The light in my tent is very light.', 'light: brightness, or not weighing much', ''], ['jewellery, or a bell sound', 'ring', '💍', 'Her ring fell off when she went to ring the bell.', 'ring: jewellery, or the sound of a bell', ''],
      ['it tells the time, or look at', 'watch', '⌚', 'Please watch my watch while I swim.', 'watch: a small clock, or to look at something', ''], ['a season, or to jump', 'spring', '🌷', 'In spring, lambs spring around the field.', 'spring: a season, or to jump', ''], ['part of a hand, or a tree', 'palm', '🌴', 'I held a leaf from the palm in my palm.', 'palm: part of your hand, or a tree', '']]],
  });
  MATS.homonyms5 = tabMat('🔁 One word, two meanings', 'Tap a word to compare its meanings.', [
    ['wave', 'It has a noun meaning and a verb meaning.', [['A huge **wave** hit the rocks.'], ['**Wave** to Grandma!']], 'A wave can also be a curl in your hair.', 'meaning', 'a sentence'],
    ['bark', 'It can be a sound or part of a tree.', [['We heard the dog **bark**.'], ['The **bark** was covered in moss.']], 'Look at the words nearby for a clue.', 'meaning', 'a sentence'],
    ['match', 'It can be a game or something that lights a fire.', [['We won the **match**.'], ['He struck a **match**.']], 'It can also mean to go together: your socks match.', 'meaning', 'a sentence'],
  ]);

  // ---- Year 5: verb prefixes and suffixes
  const AFFIXES5 = {
    id: 'affixes5', codes: '5Ww.04 · 5Ww.05', title: 'Making verbs: dis-, de-, mis-, over-, re-, -ate, -ise, -ify', short: 'Prefixes and suffixes for verbs', icon: '🧩', mats: ['jigsawaff5', 'affixes5'],
    teach: [
      'A <strong>prefix</strong> changes the meaning of a verb: <strong>mis-</strong> (wrongly), <strong>over-</strong> (too much), <strong>re-</strong> (again), <strong>de-</strong> and <strong>dis-</strong> (undo, or not).',
      'The suffixes <strong>-ate</strong>, <strong>-ise</strong> and <strong>-ify</strong> turn nouns and adjectives into <strong>verbs</strong>: <em>active → activate, advert → advertise, solid → solidify</em>.',
      'These suffixes begin with a <strong>vowel</strong>, so a root that ends in <strong>e</strong> or <strong>y</strong> usually loses it: <em>pure → purify, apology → apologise</em>.',
    ],
    patterns: [spellPattern('verb', 'Choose the verb', 'Think about the meaning and the spelling.', [
      ['I always', 'misspell', 'mispell', 'that word', 'mis + spell = misspell. Keep both s’s.', 'verb'],
      ['Please', 'defrost', 'misfrost', 'the soup before lunch', 'de- means to undo or remove. mis- means wrongly.', 'verb'],
      ['Try not to', 'overcook', 'undercook', 'the pasta, or it will be soggy', 'over- means too much. Pasta goes soggy when it is cooked for too long.', 'verb'],
      ['You should', 'apologise', 'apologyise', 'to your sister', 'apology loses its y before -ise: apologise.', 'verb'],
      ['This filter will', 'purify', 'pureify', 'the water', 'pure loses its e before -ify: purify.', 'verb'],
      ['Press the red button to', 'activate', 'activeate', 'the alarm', 'active loses its e before -ate: activate.', 'verb'],
    ], 'Check the root word before you add anything.', 'verb')],
    changes: [change('Make the instructions simple.', 'Use one verb that ends in -ify.', [['verb', 'Simplify', [['Simpleify', 'simple loses its e before -ify: simplify.'], ['Simplise', 'The verb from simple ends in -ify: simplify.']]], ['noun', 'the instructions'], ['punct', '.']])],
  };
  MATS.jigsawaff5 = spellJigsaw('Verb jigsaws', 'Match each meaning or root word to the verb.', 'verb', 'verb', {
    pre: ['Prefixes', 'mis- wrongly, over- too much, re- again, de- and dis- undo or not.', [
      ['spell wrongly', 'misspell', '✏️', 'Many people misspell this word.', 'mis + spell: keep both s’s.', 'mispell'], ['hear wrongly', 'mishear', '👂', 'It is easy to mishear song lyrics.', 'mis- means wrongly.', 'dishear'],
      ['cook for too long', 'overcook', '🍳', 'Don’t overcook the eggs.', 'over- means too much.', 'miscook'], ['build again', 'rebuild', '🏗️', 'They had to rebuild the bridge.', 're- means again.', 'debuild'],
      ['take the ice off', 'defrost', '❄️', 'Leave the bread out to defrost.', 'de- means remove.', 'disfrost'], ['not agree', 'disagree', '🙅', 'We can disagree and still be friends.', 'dis- means not.', 'deagree']]],
    suf: ['Suffixes', 'Does the root word lose its last letter?', [
      ['apology', 'apologise', '🙏', 'I must apologise for being late.', 'apology loses its y.', 'apologyise'], ['advert', 'advertise', '📺', 'They advertise their shop on the radio.', 'advert + ise', 'advertify'],
      ['pure', 'purify', '💧', 'Plants can help to purify the air.', 'pure loses its e.', 'pureify'], ['solid', 'solidify', '🧱', 'The lava began to solidify.', 'solid + ify', 'solidate'],
      ['active', 'activate', '🔘', 'Say the password to activate the robot.', 'active loses its e.', 'activeate'], ['vaccine', 'vaccinate', '💉', 'Vets vaccinate puppies.', 'vaccine loses its e.', 'vaccineate']]],
  }, 'Check the root word and the prefix or suffix.');
  // some of these tricksters have the wrong prefix or suffix, so they are made-up words and not misspellings
  ['jigsawaff4', 'jigsawaff5'].forEach((k) => Object.assign(MATS[k].sets.tricks, { tip: 'Two pieces are tricksters: they aren’t real words. Check the root word and the prefix or suffix.', trickMsg: (fake, real) => `‘${fake}’ is a trickster. The real word is ‘${real[1]}’. ${real[4]}`, trickEnd: ' aren’t real words.' }));
  MATS.affixes5 = tabMat('🧩 Make a verb', 'Tap one to see how it works.', [
    ['mis- and over-', 'mis- means wrongly. over- means too much.', [['spell', '**mis**spell'], ['sleep', '**over**sleep']], 'Keep every letter of the root word: mis + spell has two s’s.', 'verb', 'a sentence'],
    ['re-, de- and dis-', 're- means again. de- and dis- undo something or mean not.', [['build', '**re**build'], ['frost', '**de**frost'], ['agree', '**dis**agree']], 'Try each prefix with the verb connect. Which one makes a real word?', 'verb', 'a sentence'],
    ['-ate and -ise', 'They turn nouns and adjectives into verbs.', [['active', 'activ**ate**'], ['apology', 'apolog**ise**']], 'In British English, we usually write -ise. You may also see -ize.', 'verb', 'a sentence'],
    ['-ify', 'It means to make something become…', [['solid', 'solid**ify**'], ['pure', 'pur**ify**'], ['simple', 'simpl**ify**']], 'A final e disappears before -ify.', 'verb', 'a sentence'],
  ]);

  // ---- Year 6: when the root word changes
  const AFFIXES6 = {
    id: 'affixes6', codes: '6Ww.03 · 6Wv.03', title: 'Prefixes and suffixes: when the root word changes', short: 'When the root changes', icon: '🧩', mats: ['jigsawaff6', 'affixes6'],
    teach: [
      'A <strong>prefix</strong> never changes the root. If both have the same letter where they meet, <strong>keep both</strong>: <em>un + necessary = u<strong>nn</strong>ecessary</em>.',
      'A <strong>suffix</strong> can change the root: <em>rely → rel<strong>i</strong>able</em>, <em>argue → arg<strong>u</strong>ment</em>.',
      'Sometimes a <strong>vowel in the middle</strong> changes too: <em>expl<strong>ai</strong>n → expl<strong>a</strong>nation, pron<strong>ou</strong>nce → pron<strong>u</strong>nciation</em>.',
    ],
    patterns: [spellPattern('root', 'Choose the spelling', 'Does the root change, or stay the same?', [
      ['Her', 'explanation', 'explaination', 'was clear and helpful', 'explain loses its i: explanation.'],
      ['Check the', 'pronunciation', 'pronounciation', 'in a dictionary', 'pronounce loses its o: pronunciation. It has the word nun in it.'],
      ['The brothers had an', 'argument', 'arguement', 'about the remote control', 'argue loses its e: argument.'],
      ['My bike is old but', 'reliable', 'relyable', 'in all weathers', 'rely changes its y to i: reliable.', 'adjective'],
      ['It is', 'unnecessary', 'unecessary', 'to shout', 'un + necessary: keep both n’s.', 'adjective'],
      ['Dropping litter is', 'irresponsible', 'iresponsible', 'and unkind', 'ir + responsible: keep both r’s.', 'adjective'],
    ], 'Write the root word first, then check what changes.')],
    changes: [change('She explained it, and it was humorous.', 'Turn ‘explained’ into a noun.', [['mainclause', 'Her'], ['noun', 'explanation', [['explaination', 'The i in the middle disappears: explanation.'], ['explainment', 'That isn’t a real word. Use the suffix -ation.']]], ['verb', 'was'], ['adjective', 'humorous', [['humourous', 'humour loses its second u before -ous: humorous.']]], ['punct', '.']])],
  };
  MATS.jigsawaff6 = spellJigsaw('Root word jigsaws', 'Match each root word or meaning to its partner.', 'root', 'word', {
    change: ['The root changes', 'Look for a letter that changes or disappears.', [
      ['explain', 'explanation', '💬', 'Give an explanation for your answer.', 'ai becomes a.', 'explaination'], ['pronounce', 'pronunciation', '🗣️', 'His French pronunciation is excellent.', 'ou becomes u.', 'pronounciation'],
      ['argue', 'argument', '🙎', 'The argument ended with a handshake.', 'The e disappears.', 'arguement'], ['rely', 'reliable', '🚲', 'We need a reliable torch.', 'y becomes i.', 'relyable'],
      ['decide', 'decision', '🤔', 'It was a difficult decision.', 'd becomes s.', 'decidion'], ['describe', 'description', '🖼️', 'The description made me shiver.', 'b becomes p.', 'describtion'],
      ['curious', 'curiosity', '🔍', 'Curiosity led them to the attic.', 'The second u disappears.', 'curiousity'], ['humour', 'humorous', '😄', 'He gave a humorous speech.', 'The second u disappears.', 'humourous']]],
    double: ['Double letters', 'The prefix and the root share a letter. Keep both.', [
      ['not necessary', 'unnecessary', '🚫', 'Turn off any unnecessary lights.', 'un + necessary', 'unecessary'], ['not legal', 'illegal', '👮', 'It is illegal to park here.', 'il + legal', 'ilegal'],
      ['not mature', 'immature', '🌱', 'It was immature to sulk about losing.', 'im + mature', 'imature'], ['not responsible', 'irresponsible', '⚠️', 'It was irresponsible to leave the gate open.', 'ir + responsible', 'iresponsible'],
      ['not satisfied', 'dissatisfied', '😕', 'The dissatisfied customer wrote a letter.', 'dis + satisfied', 'disatisfied'], ['rated too highly', 'overrated', '⭐', 'I think that film is overrated.', 'over + rated', 'overated']]],
  }, 'Has a letter been left in, or left out?');
  MATS.affixes6 = tabMat('🧩 What changes?', 'Tap a pattern to see how the root word changes.', [
    ['Nothing changes', 'Prefixes keep every letter of the root.', [['necessary', 'u**nn**ecessary'], ['legal', 'i**ll**egal'], ['responsible', 'i**rr**esponsible']], 'Cover the prefix. Is the whole root word still there?', 'root', 'a sentence'],
    ['The ending changes', 'A final y or e often changes before a suffix.', [['rely', 'rel**i**able'], ['argue', 'arg**u**ment'], ['decide', 'deci**s**ion']], 'argument is an exception. Most words keep the e before -ment: excitement.', 'root', 'a sentence'],
    ['The middle changes', 'A vowel in the middle can change or disappear.', [['explain', 'expl**a**nation'], ['pronounce', 'pron**u**nciation'], ['curious', 'curi**o**sity']], 'Say both words aloud. Can you hear the vowel change?', 'root', 'a sentence'],
  ]);

  Y2.push(LONG2); Y3.push(CONS3, PRE3); Y4.push(SILENT4, PLURALS4, AFFIXES4, FAMILIES4, STRINGS4); Y5.push(UNSTRESSED5, HOMONYMS5, STRINGS5, AFFIXES5); Y6.push(AFFIXES6);

  // ---- homophones that Cambridge names for Years 4 and 6
  HOMO_BOOK4.unshift([[['there', '📍', 'Put the box over there, by the window.', 'in that place', 'adverb'], ['their', '👨‍👩‍👧', 'The twins forgot their coats.', 'belonging to them', 'pronoun'], ['they’re', '🏃', 'They’re running to catch the bus.', 'they are', 'contraction']], 'there has ‘here’ in it. their has ‘heir’ in it: someone who owns things. they’re = they are.']);
  HOMO_BOOK6.unshift(
    [[['aloud', '📢', 'She read the poem aloud to the class.', 'so that people can hear', 'adverb'], ['allowed', '✅', 'Dogs are not allowed on this beach.', 'given permission', 'verb']], 'aloud has ‘loud’ in it. allowed comes from allow.'],
    [[['past', '🏛️', 'In the past, letters were written by hand.', 'the time before now, or beyond', 'noun'], ['passed', '🏃', 'We passed a windmill on the way.', 'went by (from ‘pass’)', 'verb']], 'passed is a verb. If you can change it to ‘went by’, it is passed.'],
    [[['desert', '🏜️', 'Camels can cross the desert.', 'a very dry place', 'noun'], ['dessert', '🍨', 'We had mango for dessert.', 'a sweet dish after a meal', 'noun']], 'dessert has two s’s, for something sweet.']);
  const unitIn = (Y, id) => Y.find((u) => u.id === id);
  unitIn(Y4, 'homophones4').codes = '4Ww.05'; unitIn(Y6, 'homophones6').codes = '6Ww.04';
  unitIn(Y4, 'homophones4').patterns.unshift(spellPattern('theretheir', 'there, their, they’re', 'Is it a place, belonging, or ‘they are’?', [
    ['The children hung up', 'their', 'there', 'coats', 'The coats belong to them, so use their.', 'pronoun'], ['Look over', 'there', 'their', 'by the pond', 'It is a place, so use there.', 'adverb'],
    ['I think', 'they’re', 'their', 'lost', 'You can say ‘they are’, so use they’re.', 'contraction'], ['The players lost', 'their', 'they’re', 'first match', 'The match belongs to them, so use their.', 'pronoun'],
  ], 'Try ‘they are’ first. If it doesn’t fit, is it a place or does it show belonging?'));

  // ------------------------------------------------------------------ the last gaps in the school's list and Cambridge 5Wc.04, 6Wv.02
  // ---- Year 2: -ment and -ness
  const SUFFIXES2 = {
    id: 'suffixes2', title: 'Suffixes: -ment and -ness', short: '-ment and -ness', icon: '🧩', mats: ['jigsawsuf2', 'suffixes2'],
    teach: [
      'The suffixes <strong>-ment</strong> and <strong>-ness</strong> turn a word into a <strong>noun</strong>.',
      'We often add <strong>-ment</strong> to a <strong>verb</strong>: <em>pay → pay<strong>ment</strong></em>.',
      'We often add <strong>-ness</strong> to an <strong>adjective</strong>: <em>kind → kind<strong>ness</strong></em>.',
    ],
    patterns: [spellPattern('suffix', 'Choose the right word', 'Does the word need -ment or -ness?', [
      ['Thank you for your', 'kindness', 'kindment', 'today', '‘kind’ is an adjective, so add -ness: kindness.'],
      ['The owl flew into the', 'darkness', 'darkment', 'of the wood', '‘dark’ is an adjective, so add -ness: darkness.'],
      ['The children jumped with', 'excitement', 'exciteness', 'at the news', '‘excite’ is a verb, so add -ment: excitement.'],
      ['I saw a', 'movement', 'moveness', 'behind the curtain', '‘move’ is a verb, so add -ment: movement.'],
      ['We made an', 'agreement', 'agreeness', 'to share the swing', '‘agree’ is a verb, so add -ment: agreement.'],
      ['I love the', 'softness', 'softment', 'of my blanket', '‘soft’ is an adjective, so add -ness: softness.'],
    ], 'The root word stays the same when you add -ment or -ness to these words.')],
    changes: [change('The queen was kind. Everyone loved it.', 'Turn ‘kind’ into a noun.', [['mainclause', 'Everyone loved'], ['determiner', 'the queen’s'], ['noun', 'kindness', [['kindment', '‘kind’ is an adjective, so add -ness: kindness.'], ['kindly', '‘kindly’ tells us how. The noun ends in -ness: kindness.']]], ['punct', '.']])],
  };
  MATS.jigsawsuf2 = spellJigsaw('Suffix jigsaws', 'Match each word to its noun.', 'suffix', 'noun', {
    ment: ['Add -ment', 'Add -ment to a verb to make a noun.', [
      ['pay', 'payment', '💷', 'The payment was ten pounds.', 'pay + ment', 'payness'], ['move', 'movement', '💃', 'Her movement was slow and smooth.', 'move + ment', 'moveness'],
      ['enjoy', 'enjoyment', '😀', 'He clapped with enjoyment.', 'enjoy + ment', 'enjoyness'], ['agree', 'agreement', '🤝', 'We shook hands on our agreement.', 'agree + ment', 'agreeness'],
      ['treat', 'treatment', '🩹', 'The vet gave the cat some treatment.', 'treat + ment', 'treatness'], ['excite', 'excitement', '🎉', 'I could not sleep with excitement.', 'excite + ment', 'exciteness']]],
    ness: ['Add -ness', 'Add -ness to an adjective to make a noun.', [
      ['kind', 'kindness', '💛', 'Kindness makes people smile.', 'kind + ness', 'kindment'], ['dark', 'darkness', '🌑', 'A torch shone in the darkness.', 'dark + ness', 'darkment'],
      ['soft', 'softness', '🐑', 'Feel the softness of the wool.', 'soft + ness', 'softment'], ['sad', 'sadness', '😢', 'A hug can help with sadness.', 'sad + ness', 'sadment'],
      ['ill', 'illness', '🤒', 'Rest helps you get over an illness.', 'ill + ness', 'illment'], ['good', 'goodness', '🍎', 'Fruit is full of goodness.', 'good + ness', 'goodment']]],
  }, 'Look closely.');
  Object.assign(MATS.jigsawsuf2.sets.tricks, { tip: 'Two pieces are tricksters: they aren’t real words. Is it a verb or an adjective?', trickMsg: (fake, real) => `‘${fake}’ is a trickster. The real word is ‘${real[1]}’.`, trickEnd: ' aren’t real words.' });
  MATS.suffixes2 = tabMat('🧩 Make a noun', 'Tap a suffix to see how it works.', [
    ['-ment', 'Add it to a verb.', [['pay', 'pay**ment**'], ['enjoy', 'enjoy**ment**'], ['agree', 'agree**ment**']], 'Keep every letter of the root word: excite + ment = excitement.', 'suffix', 'a sentence'],
    ['-ness', 'Add it to an adjective.', [['kind', 'kind**ness**'], ['dark', 'dark**ness**'], ['sad', 'sad**ness**']], 'If the word ends in y, change y to i: happy, happiness.', 'suffix', 'a sentence'],
  ]);

  // ---- Year 3: word families
  const FAMILIES3 = {
    id: 'families3', title: 'Word families', short: 'Word families', icon: '👪', mats: ['jigsawfam3', 'families3'],
    teach: [
      'A <strong>word family</strong> is a group of words with the <strong>same root</strong>: <em>play, player, playful, replay</em>.',
      'Words in a family have <strong>linked meanings</strong>, not just the same letters.',
      'Be careful with <strong>look-alikes</strong>: <em>cactus</em> has the letters <em>act</em> in it, but it has nothing to do with acting.',
    ],
    patterns: [spellPattern('family', 'Use the right family member', 'All the choices are in the same family. Which one fits?', [
      ['The kitten was very', 'playful', 'player', 'this morning', 'We need an adjective here: playful.', 'adjective'],
      ['Our new', 'teacher', 'teaching', 'reads us stories', 'We need the person who teaches: teacher.'],
      ['She found the', 'solution', 'solver', 'to the puzzle', 'We need the answer to a problem: solution. A solver is a person.'],
      ['Their', 'friendship', 'friendly', 'lasted for years', 'We need a noun here: friendship.'],
      ['The jar was', 'unopened', 'opener', 'when we found it', 'un- means not. The jar had not been opened: unopened.', 'adjective'],
      ['My uncle is a', 'writer', 'written', 'of funny poems', 'We need the person who writes: writer.'],
    ], 'Families help you to work out new words.')],
    changes: [change('The person who helps us is kind.', 'Use a word from the ‘help’ family for the person.', [['determiner', 'Our'], ['noun', 'helper', [['helpful', '‘helpful’ describes someone. The person is a helper.'], ['helping', 'Helping is what they do. The person is a helper.']]], ['verb', 'is'], ['adjective', 'kind'], ['punct', '.']])],
  };
  MATS.jigsawfam3 = spellJigsaw('Word family jigsaws', 'Match each word to another member of its family.', 'family', 'family member', {
    fam: ['Find the family', 'Look for the same root and a linked meaning.', [
      ['play', 'playful', '🐱', 'A playful kitten chased the string.', 'playful means full of play.', ''], ['solve', 'solution', '💡', 'Teamwork was the solution.', 'A solution solves a problem.', ''],
      ['teach', 'teacher', '👩‍🏫', 'The teacher opened the window.', 'A teacher is a person who teaches.', ''], ['friend', 'friendship', '🤝', 'Their friendship began in the park.', 'Friendship is what friends share.', ''],
      ['write', 'writer', '✍️', 'The writer sat at her desk.', 'A writer is a person who writes.', ''], ['know', 'unknown', '❓', 'The painter is unknown.', 'unknown means not known.', '']]],
    look: ['Act, art, use…', 'Which word has a linked meaning?', [
      ['act', 'actor', '🎭', 'The actor wore a cloak.', 'An actor is a person who acts.', 'cactus'], ['art', 'artist', '🎨', 'The artist mixed blue and yellow.', 'An artist makes art.', 'party'],
      ['heat', 'heater', '🔥', 'The heater warmed the room.', 'A heater gives out heat.', 'wheat'], ['rain', 'raincoat', '☔', 'My raincoat has a big hood.', 'A raincoat is for the rain.', 'brain'],
      ['ice', 'icy', '🧊', 'The path was icy.', 'icy means covered in ice.', 'mice'], ['use', 'useful', '🧰', 'A torch is useful at night.', 'useful means having lots of uses.', 'house'], ['ear', 'earring', '👂', 'I lost my silver earring.', 'You wear an earring on your ear.', 'bear']]],
  }, 'Look closely.');
  Object.assign(MATS.jigsawfam3.sets.tricks, { label: '🕵️ Spot the look-alikes', tip: 'Two pieces are look-alikes: they share some letters, but they aren’t in the family.', mix: ['look'],
    trickMsg: (fake, real) => `‘${fake}’ is a look-alike. It has ‘${real[0]}’ in it, but the meanings aren’t linked.`, trickEnd: ' only look like family.' });
  MATS.families3 = tabMat('👪 Meet the families', 'Tap a root word to see its family.', [
    ['play', 'All of these words are about playing.', [['**play**er'], ['**play**ful'], ['re**play**'], ['**play**ground']], 'Can you add another one?', 'family', 'a sentence'],
    ['solve', 'All of these words are about finding an answer.', [['**solv**e'], ['**solv**er'], ['**solu**tion']], 'In solution, the v has changed to u.', 'family', 'a sentence'],
    ['help', 'All of these words are about helping.', [['**help**er'], ['**help**ful'], ['un**help**ful'], ['**help**less']], 'Prefixes go before the root and suffixes go after it.', 'family', 'a sentence'],
    ['Look-alikes', 'These share letters, but they aren’t family.', [['act', 'c**act**us'], ['art', 'p**art**y'], ['ice', 'm**ice**']], 'Ask yourself: do the meanings have a link?', 'family', 'a sentence'],
  ]);

  // ---- Year 5: a character's opinions
  const VIEWS5 = {
    id: 'characterviews5', codes: '5Wc.04', title: 'Viewpoint: showing a character’s opinions', short: 'Characters’ opinions', icon: '💬', mats: ['jigsawview5', 'characterviews5'],
    teach: [
      'You can <strong>tell</strong> the reader what a character thinks: <em>Ravi thought that the dog was scary.</em>',
      'It is often stronger to <strong>show</strong> it. Use <strong>word choices</strong> that match the character’s feelings: <em>A snarling beast bounded towards Ravi.</em>',
      'You can also use <strong>actions</strong>, <strong>speech</strong> and <strong>thoughts</strong>: <em>Tara rolled her eyes. How long would he go on?</em>',
      'Two characters can see the <strong>same place or person</strong> in completely different ways.',
    ],
    patterns: [
      spellPattern('words', 'Choose the character’s words', 'How would this character see it?', [
        ['To Mina, who loved the sea, the beach was', 'a golden playground', 'a cold, empty stretch of mud', '', 'Mina loves the sea, so her words are positive.'],
        ['To Idris, who longed to go home, the beach was', 'a cold, empty stretch of mud', 'a golden playground', '', 'Idris is unhappy there, so his words are negative.'],
        ['Ravi, who was afraid of dogs, saw', 'a snarling beast with enormous teeth', 'a cheerful puppy with floppy ears', '', 'Ravi is afraid, so his words make the dog sound dangerous.'],
        ['Elsie, who had always wanted a dog, saw', 'a cheerful puppy with floppy ears', 'a snarling beast with enormous teeth', '', 'Elsie loves dogs, so her words make it sound friendly.'],
        ['The crew, who trusted their captain, called her', 'bold and quick-thinking', 'reckless and bossy', '', 'The crew admire their captain, so their words are positive.'],
        ['The captain’s rival, who was jealous, called her', 'reckless and bossy', 'bold and quick-thinking', '', 'The rival is jealous, so the words are critical.'],
      ], 'The words belong to the character, not to you.', 'character’s view'),
      spellPattern('show', 'Show it with an action', 'Choose the ending that shows the opinion and doesn’t just tell us.', [
        ['Whenever Mr Pike began to boast,', 'Tara rolled her eyes', 'Tara thought he was annoying', '', 'Rolling her eyes shows that Tara is annoyed. The other choice just tells us.', 'mainclause'],
        ['As the old bus rattled along,', 'Leo gripped his seat', 'Leo felt that it was unsafe', '', 'Gripping his seat shows that Leo doesn’t trust the bus. The other choice just tells us.', 'mainclause'],
        ['When the queen entered the hall,', 'the guards stood a little taller', 'the guards respected her', '', 'Standing taller shows their respect. The other choice just tells us.', 'mainclause'],
        ['As soon as Nina saw the attic,', 'she ran to open every trunk', 'she believed it was exciting', '', 'Running to open the trunks shows her excitement. The other choice just tells us.', 'mainclause'],
      ], 'The reader can work out the opinion from the action.', 'action'),
    ],
    changes: [change('The house was old.', 'Show that Billy is afraid of the house.', [['subject', 'The house'], ['verb', 'loomed over Billy', [['welcomed Billy', '‘welcomed’ makes the house sound friendly. Billy is afraid of it.'], ['stood near Billy', 'This is neutral. Choose a verb that shows his fear.']]], ['prepphrase', 'like a hungry giant', [['like an old friend', 'An old friend isn’t frightening. Choose a comparison that shows his fear.']]], ['punct', '.']])],
  };
  MATS.jigsawview5 = spellJigsaw('Show, don’t tell jigsaw', 'Match each action to the feeling it shows.', 'show', 'feeling', {
    show: ['Actions and feelings', 'What does the action tell you about the character’s opinion?', [
      ['she hid behind the sofa', 'frightened', '🛋️', 'Asha was so frightened that she hid behind the sofa.', 'We hide from things we are afraid of.', ''], ['he rolled his eyes', 'annoyed', '🙄', 'Ben was annoyed, so he rolled his eyes.', 'Rolling your eyes shows that you are fed up.', ''],
      ['her mouth fell open', 'amazed', '😮', 'Lena was amazed and her mouth fell open.', 'Your mouth can fall open when you are surprised.', ''], ['he yawned loudly', 'bored', '🥱', 'Omar was bored, so he yawned loudly.', 'Yawning can show a lack of interest.', ''],
      ['she clapped the loudest', 'proud', '👏', 'Gran was proud, so she clapped the loudest.', 'We clap loudly for people we admire.', ''], ['he kept a close watch', 'suspicious', '🕵️', 'Theo was suspicious, so he kept a close watch.', 'We watch people closely when we don’t trust them.', '']]],
  });
  MATS.characterviews5 = tabMat('💬 Four ways to show an opinion', 'Tap one to see how it works.', [
    ['Word choice', 'Pick adjectives and verbs that match how the character feels.', [['Mina ran across the **warm, golden** sand.'], ['Idris trudged over the **damp, grey** sand.']], 'It is the same beach. Only the viewpoint has changed.', 'words', 'a viewpoint'],
    ['Actions', 'What does the character do?', [['Tara **folded her arms** and looked away.'], ['The guards **stood a little taller**.']], 'Think about faces, hands and how people move.', 'show', 'an action'],
    ['Speech', 'What does the character say, and how?', [['“Another speech,” **muttered** Tara.'], ['“She’s the finest captain at sea!” **declared** Jonah.']], 'The reporting verb shows an opinion too.', 'words', 'a viewpoint'],
    ['Thoughts', 'Let the reader hear what the character is thinking.', [['Idris stared at the waves. **Why would anyone come here?**'], ['Nina gazed at the attic. **What treasures were waiting inside?**']], 'You don’t need ‘she thought’ every time.', 'words', 'a viewpoint'],
  ]);

  // ---- Year 5: semi-colons and colons
  const SEMI5 = [['Owls hunt at night', 'eagles hunt by day'], ['Dad likes tea', 'Mum prefers coffee'], ['The north is mountainous', 'the south is flat'], ['Some guests danced', 'others sat and talked']];
  const LIST5 = [['You will need three things', 'a torch, a map and a whistle'], ['The shop sells old toys', 'spinning tops, marbles and yo-yos'], ['Three animals live on the farm', 'a cow, a goat and a donkey']];
  const EXPL5 = [['Maya was delighted', 'she had won first prize'], ['The cake was a disaster', 'it had sunk in the middle'], ['Nobody could sleep', 'the wind was howling'], ['We knew who had been there', 'the fox had left its footprints']];
  const COLONS5 = {
    id: 'colons5', title: 'Semi-colons and colons', short: 'Semi-colons and colons', icon: '📝', mats: ['colons5'],
    teach: [
      'A <strong>semi-colon ( ; )</strong> joins two <strong>main clauses</strong> that are closely linked: <em>Dad likes tea; Mum prefers coffee.</em>',
      'A <strong>colon ( : )</strong> can introduce a <strong>list</strong> or an <strong>explanation</strong>. It tells the reader that more is coming.',
      'The words <strong>before</strong> a colon must make a <strong>full sentence</strong> on their own.',
      'A comma isn’t strong enough to join two main clauses. That mistake is called a <strong>comma splice</strong>.',
    ],
    patterns: [
      { id: 'semi', name: 'Semi-colon', blurb: 'Join two main clauses that are closely linked.', slots: [
        { part: 'mainclause', label: 'main clause', opts: SEMI5.map(([a]) => o(a)) },
        { part: 'punct', label: 'punctuation', opts: [o(';', { note: 'Both sides are full sentences, and they are closely linked.' }), o(',', bad('A comma can’t join two main clauses. Use a semi-colon.')), o(':', bad('A colon introduces an explanation or a list. These are two linked ideas, so use a semi-colon.'))] },
        { part: 'mainclause', label: 'main clause', opts: SEMI5.map(([a, b]) => o(b, need(a))) }, stop('Try a full stop where the semi-colon is. If both parts make sense, you can use a semi-colon.')] },
      { id: 'list', name: 'Colon before a list', blurb: 'Is there a full sentence before the colon?', slots: [
        { part: 'mainclause', label: 'introduction', opts: LIST5.map(([a]) => o(a)).concat(o('You will need', bad('‘You will need’ isn’t a full sentence. Before a colon, write a full sentence: You will need three things.'))) },
        { part: 'punct', label: 'punctuation', opts: [o(':', { note: 'The colon tells the reader that a list is coming.' }), o(';', bad('A semi-colon joins two main clauses. Use a colon before a list.'))] },
        { part: 'nounphrase', label: 'list', opts: LIST5.map(([a, b], i) => o(b, need(i ? a : [a, 'You will need']))) }, stop('Use commas between the items in the list.')] },
      { id: 'explain', name: 'Colon before an explanation', blurb: 'The second part explains the first.', slots: [
        { part: 'mainclause', label: 'main clause', opts: EXPL5.map(([a]) => o(a)) },
        { part: 'punct', label: 'punctuation', opts: [o(':', { note: 'The colon shows that the reason is coming next.' }), o(',', bad('A comma can’t join two main clauses. Use a colon to introduce the explanation.'))] },
        { part: 'mainclause', label: 'explanation', opts: EXPL5.map(([a, b]) => o(b, need(a))) }, stop('You could also use ‘because’ here. The colon is shorter and more dramatic.')] },
    ],
    changes: [
      change('Cats like to be alone, but dogs love company.', 'Replace ‘, but’ with one punctuation mark.', [['mainclause', 'Cats like to be alone'], ['punct', ';', [[',', 'A comma on its own can’t join two main clauses. Use a semi-colon.'], [':', 'The second part isn’t an explanation or a list. Use a semi-colon.']]], ['mainclause', 'dogs love company'], ['punct', '.']]),
      change('Ella was nervous because it was her first day.', 'Replace ‘because’ with one punctuation mark.', [['mainclause', 'Ella was nervous'], ['punct', ':', [[',', 'A comma can’t join two main clauses. A colon can introduce the reason.']]], ['mainclause', 'it was her first day'], ['punct', '.']]),
    ],
  };
  MATS.colons5 = tabMat('📝 Semi-colon or colon?', 'Tap one to see when to use it.', [
    ['Semi-colon ;', 'It joins two linked main clauses.', [['Dad likes tea**;** Mum prefers coffee.'], ['The north is mountainous**;** the south is flat.']], 'Both sides must be full sentences.', 'semi', 'a sentence'],
    ['Colon : list', 'It introduces a list after a full sentence.', [['You will need three things**:** a torch, a map and a whistle.']], 'Don’t put a colon straight after ‘need’, ‘are’ or ‘include’.', 'list', 'a sentence'],
    ['Colon : reason', 'It introduces an explanation.', [['Nobody could sleep**:** the wind was howling.'], ['Maya was delighted**:** she had won first prize.']], 'Read the colon as ‘and here is why’.', 'explain', 'a sentence'],
  ]);

  // ---- Year 5: adverbs of possibility
  const POSSIBLE5 = {
    id: 'possibility5', title: 'Adverbs of possibility: perhaps, probably, certainly', short: 'Adverbs of possibility', icon: '🎚️', mats: ['possibility5'],
    teach: [
      '<strong>Adverbs of possibility</strong> show how sure we are: <em>perhaps, maybe, possibly, probably, certainly, definitely</em>.',
      '<strong>Perhaps</strong> and <strong>maybe</strong> usually go at the <strong>start</strong>. They don’t need a comma: <em>Perhaps it will snow.</em>',
      'The others often go <strong>after</strong> a modal or auxiliary verb: <em>It will <strong>probably</strong> snow.</em> They go <strong>before</strong> ‘won’t’ and ‘can’t’: <em>It <strong>probably</strong> won’t snow.</em>',
      'Choose a word that matches your <strong>evidence</strong>.',
    ],
    patterns: [
      spellPattern('evidence', 'Match the evidence', 'How sure can we be?', [
        ['The sky is black and I can hear thunder. It will', 'probably', 'definitely not', 'rain soon', 'The clues make rain likely, so use ‘probably’.', 'adverb'],
        ['The parcel has no name on it. It is', 'possibly', 'certainly', 'from Grandad', 'There is no proof, so we can’t be certain.', 'adverb'],
        ['The bus is late most days. It will', 'probably', 'definitely', 'be late today', 'It is late most days, but not every day. It is likely, not certain.', 'adverb'],
        ['Ice always melts in the heat. It will', 'certainly', 'possibly', 'melt in this sunshine', 'This always happens, so we can be certain.', 'adverb'],
        ['I can’t find my glove.', 'Perhaps', 'Certainly', 'it is on the bus', 'I am only guessing, so ‘perhaps’ is right.', 'adverb'],
      ], 'The adverb matches the evidence.', 'adverb'),
      spellPattern('place', 'Put it in the right place', 'Where does the adverb go?', [
        ['The shop', 'probably won’t', 'won’t probably', 'open today', 'The adverb goes before ‘won’t’: probably won’t.', 'modal'],
        ['You', 'definitely can’t', 'can’t definitely', 'park here', 'The adverb goes before ‘can’t’: definitely can’t.', 'modal'],
        ['The train', 'will probably', 'will probable', 'be full', 'The adverb ends in -ly: probably.', 'modal'],
        ['She', 'has certainly', 'has certain', 'read that book before', 'The adverb ends in -ly: certainly.', 'modal'],
      ], 'Say it aloud. Does it sound natural?', 'verb and adverb'),
    ],
    changes: [change('It will snow tonight.', 'Make it likely, but not certain.', [['subject', 'It'], ['modal', 'will'], ['adverb', 'probably', [['definitely', '‘definitely’ means it is certain. Use an adverb that means it is likely.'], ['probable', '‘probable’ is an adjective. The adverb ends in -ly: probably.']]], ['verb', 'snow tonight'], ['punct', '.']])],
  };
  MATS.possibility5 = tabMat('🎚️ How sure are you?', 'Tap a box to see the adverbs, from not sure to certain.', [
    ['Not sure', 'It might be true. There isn’t much evidence.', [['**Perhaps** the key is under the mat.'], ['**Maybe** they missed the train.'], ['This is **possibly** the oldest tree in the wood.']], 'Good for hints and mysteries.', 'evidence', 'a sentence'],
    ['Likely', 'It is more likely to be true than not.', [['We will **probably** be late.'], ['She has **probably** seen it before.']], 'Use it when you have some evidence.', 'evidence', 'a sentence'],
    ['Certain', 'There is no doubt.', [['That is **definitely** my coat.'], ['He will **certainly** win.'], ['It is **clearly** a mistake.']], 'Good for persuading. Make sure that you can prove it.', 'evidence', 'a sentence'],
    ['With won’t and can’t', 'Put the adverb first.', [['It **probably won’t** rain.'], ['We **definitely can’t** stay.']], 'After will and can, the adverb comes second: it will probably rain.', 'place', 'a sentence'],
  ]);

  // ---- Year 6: synonyms, antonyms and shades of meaning
  const SYNONYMS6 = {
    id: 'synonyms6', codes: '6Wv.02', title: 'Synonyms, antonyms and shades of meaning', short: 'Synonyms and antonyms', icon: '🔁', mats: ['jigsawsyn6', 'synonyms6'],
    teach: [
      '<strong>Synonyms</strong> have similar meanings: <em>tired, weary</em>. <strong>Antonyms</strong> have opposite meanings: <em>victory, defeat</em>.',
      'Synonyms are rarely exactly the same. They have different <strong>shades of meaning</strong>: <em>annoyed</em> is weaker than <em>furious</em>.',
      'Some words sound <strong>positive</strong> and others sound <strong>critical</strong>: <em>thrifty</em> is praise, but <em>stingy</em> is not.',
      'Choose the word that fits the <strong>context</strong>: who is there, what is happening and how formal the writing is.',
    ],
    patterns: [
      spellPattern('shade', 'Choose the best synonym', 'Both words have a similar meaning. Which one fits the sentence?', [
        ['The startled mouse', 'scurried', 'trudged', 'under the cupboard', 'Both mean ‘went’. ‘scurried’ is quick and light, like a mouse.', 'verb'],
        ['After the long climb, the walkers', 'trudged', 'scurried', 'back to camp', 'Both mean ‘went’. ‘trudged’ is slow and tired.', 'verb'],
        ['The detective', 'scrutinised', 'glanced at', 'every tiny fingerprint', 'Both mean ‘looked at’. ‘scrutinised’ means looked at very carefully.', 'verb'],
        ['Dad was only mildly', 'irritated', 'furious', 'when I was late', 'Both mean ‘cross’. ‘mildly’ needs a weaker word than furious.', 'adjective'],
        ['Grandma is proud of being', 'thrifty', 'stingy', 'with her shopping', 'Both mean careful with money. ‘thrifty’ is positive and ‘stingy’ is critical.', 'adjective'],
        ['In a formal letter, write ‘I would like to', 'request', 'grab', 'a refund’', 'Both mean ‘get’ or ‘ask for’. ‘request’ is formal.', 'verb'],
      ], 'Try the other word in the same place. How does the picture change?', 'synonym'),
      spellPattern('opposite', 'Find the antonym', 'Which word means the opposite?', [
        ['The victory felt sweet after last year’s', 'defeat', 'triumph', 'in the final', '‘defeat’ is an antonym of ‘victory’. ‘triumph’ is a synonym.'],
        ['The first clue was obvious, but the second was', 'subtle', 'clear', 'and easy to miss', '‘subtle’ is an antonym of ‘obvious’. ‘clear’ is a synonym.', 'adjective'],
        ['One path looked safe, but the other looked', 'hazardous', 'secure', 'in the fog', '‘hazardous’ is an antonym of ‘safe’. ‘secure’ is a synonym.', 'adjective'],
        ['Metal rails expand in summer and', 'contract', 'swell', 'in winter', '‘contract’ is an antonym of ‘expand’. ‘swell’ is a synonym.', 'verb'],
      ], 'Antonyms help you to show a contrast.', 'antonym'),
    ],
    changes: [change('The giant was big and cross.', 'Use a stronger synonym for each adjective.', [['subject', 'The giant'], ['verb', 'was'], ['adjective', 'colossal', [['large', '‘large’ is no stronger than ‘big’. Choose a word that means enormous.']]], ['conjc', 'and'], ['adjective', 'furious', [['annoyed', '‘annoyed’ is weaker than ‘cross’. Choose a word that means extremely angry.']]], ['punct', '.']])],
  };
  MATS.jigsawsyn6 = spellJigsaw('Synonym and antonym jigsaws', 'Match each word to its partner.', 'shade', 'partner', {
    syn: ['Synonyms', 'Find the word with a similar meaning.', [
      ['brave', 'courageous', '🦁', 'The courageous firefighter went back inside.', 'courageous is a more formal word for brave.', ''], ['tired', 'weary', '😪', 'The weary travellers found an inn.', 'weary suggests a tiredness that has built up for a long time.', ''],
      ['huge', 'colossal', '🗿', 'A colossal statue guarded the harbour.', 'colossal is stronger than huge.', ''], ['quiet', 'hushed', '🤫', 'They spoke in hushed voices.', 'hushed suggests that people are being quiet on purpose.', ''],
      ['clever', 'ingenious', '💡', 'It was an ingenious invention.', 'ingenious means clever in a new and original way.', ''], ['sad', 'sorrowful', '😢', 'The song had a sorrowful tune.', 'sorrowful is stronger and more literary than sad.', ''], ['shine', 'gleam', '✨', 'The polished floor began to gleam.', 'gleam suggests a soft light on a smooth surface.', '']]],
    ant: ['Antonyms', 'Find the word with the opposite meaning.', [
      ['generous', 'selfish', '🎁', 'It was selfish to keep all the sweets.', 'generous people share. selfish people don’t.', ''], ['victory', 'defeat', '🏆', 'The team shook hands after their defeat.', 'A victory is a win and a defeat is a loss.', ''],
      ['permanent', 'temporary', '⛺', 'The tent was a temporary home.', 'permanent means for ever. temporary means for a short time.', ''], ['cautious', 'reckless', '⚠️', 'It was reckless to climb without a rope.', 'cautious people think about danger. reckless people don’t.', ''],
      ['transparent', 'opaque', '🪟', 'The bathroom window has opaque glass.', 'You can see through something transparent, but not through something opaque.', ''], ['expand', 'shrink', '🧶', 'Wool can shrink in a hot wash.', 'expand means get bigger. shrink means get smaller.', '']]],
  });
  MATS.synonyms6 = tabMat('🔁 Similar, but not the same', 'Tap one to compare the words.', [
    ['Strength', 'Some synonyms are stronger than others.', [['**annoyed**, then angry, then **furious**'], ['**warm**, then hot, then **scorching**'], ['**surprised**, then amazed, then **astounded**']], 'Save the strongest words for the biggest moments.', 'shade', 'a sentence'],
    ['Positive or critical', 'Two words can describe the same thing in a kind or an unkind way.', [['**thrifty**', 'stingy'], ['**curious**', 'nosy'], ['**confident**', 'arrogant']], 'Your choice shows the reader what you think.', 'shade', 'a sentence'],
    ['Formal or informal', 'Match the word to your reader.', [['ask for', '**request**'], ['get', '**obtain**'], ['help', '**assist**']], 'Formal isn’t always better. In a story, a plain word can be stronger.', 'shade', 'a sentence'],
    ['Antonyms', 'Opposites can show a contrast.', [['victory', '**defeat**'], ['obvious', '**subtle**'], ['cautious', '**reckless**']], 'Some words have several antonyms: the opposite of light can be heavy or dark.', 'opposite', 'a sentence'],
  ]);

  Y2.push(SUFFIXES2); Y3.push(FAMILIES3); Y5.push(VIEWS5, COLONS5, POSSIBLE5); Y6.push(SYNONYMS6);

  // ------------------------------------------------------------------ partly covered objectives: 4Wg.01, 4Wg.02, 4Ws.03, 4Wv.03, 4Ww.07, 5Wv.02, 5Ww.08, 6Ww.05
  // ---- Year 4: end-of-sentence punctuation
  const END4 = [['The museum opens at nine o’clock', '.', 'It tells us something, so it needs a full stop.'], ['Have you ever seen a comet', '?', 'It asks something. It starts with an auxiliary verb: Have you…'], ['What an enormous spider that is', '!', 'It starts with ‘What an’ and shows surprise, so it is an exclamation.'],
    ['I wonder where my shoes are', '.', 'It sounds like a question, but it tells us what I am thinking. Use a full stop.'], ['Which path leads to the lake', '?', 'It asks something. It starts with the question word ‘Which’.'], ['How quickly the summer has gone', '!', 'It starts with ‘How’ but doesn’t ask anything. It shows a feeling, so it is an exclamation.'], ['Please close the gate behind you', '.', 'It is a polite command, so it needs a full stop.']];
  const JOIN4 = [['The bell rang', 'Everyone ran outside'], ['It was raining hard', 'We stayed in the tent'], ['Amir opened the box', 'It was empty'], ['The train was late', 'Nobody seemed to mind']];
  const SAYEND4 = [['Dad asked,', '“Where is the map?”', '“Where is the map.”', 'Dad is asking something, so the question mark goes inside the speech marks.'], ['Priya whispered,', '“I can hear footsteps.”', '“I can hear footsteps”.', 'The full stop goes inside the speech marks.'], ['The guide asked,', '“Is everybody ready?”', '“Is everybody ready”?', 'The question mark goes inside the speech marks.'], ['Sam shouted,', '“Look out!”', '“Look out”!', 'The exclamation mark goes inside the speech marks.']];
  const ENDMARKS4 = {
    id: 'endmarks4', codes: '4Wg.01', title: 'Ending every sentence correctly', short: 'End punctuation', icon: '❓', mats: ['endmarks4'],
    teach: [
      'Every sentence ends with a <strong>full stop</strong>, a <strong>question mark</strong> or an <strong>exclamation mark</strong>.',
      'A sentence that starts with <em>What</em> or <em>How</em> isn’t always a question: <em>What a surprise!</em>',
      'A comma can’t join two sentences. Use a full stop and a capital letter: <em>The bell rang. Everyone ran outside.</em>',
      'In speech, the punctuation goes <strong>inside</strong> the speech marks: <em>Dad asked, “Where is the map?”</em>',
    ],
    patterns: [
      { id: 'mark', name: 'Choose the end mark', blurb: 'Does it tell, ask or show surprise?', slots: [
        { part: 'mainclause', label: 'sentence', opts: END4.map(([s]) => o(s)) },
        { part: 'punct', label: 'end mark', opts: END4.flatMap(([s, m, why]) => ['.', '?', '!'].map((p) => (p === m ? o(p, need(s, { note: why })) : o(p, badFor(s, why))))) }] },
      { id: 'two', name: 'Two sentences', blurb: 'Where does the first sentence end?', slots: [
        { part: 'mainclause', label: 'first sentence', opts: JOIN4.map(([a]) => o(a)) },
        { part: 'punct', label: 'punctuation', opts: [o('.', { note: 'The first sentence is finished. The next one starts with a capital letter.' }), o(',', bad('A comma isn’t strong enough to end a sentence. Use a full stop.'))] },
        { part: 'mainclause', label: 'second sentence', opts: JOIN4.map(([a, b]) => o(b, need(a))) }, stop('Both parts are complete sentences.')] },
      { id: 'speech', name: 'End marks in speech', blurb: 'Put the end mark inside the speech marks.', slots: [
        { part: 'reporting', label: 'who is speaking', opts: SAYEND4.map(([a]) => o(a)) },
        { part: 'speech', label: 'spoken words', opts: SAYEND4.flatMap(([a, right, wrong, why]) => [o(right, need(a, { note: why })), o(wrong, badFor(a, why))]) }] },
    ],
    changes: [
      change('The lights went out, everyone gasped.', 'This is two sentences. Punctuate them correctly.', [['mainclause', 'The lights went out'], ['punct', '.', [[',', 'A comma can’t join two sentences.']]], ['mainclause', 'Everyone gasped', [['everyone gasped', 'A new sentence starts with a capital letter.']]], ['punct', '.']]),
      change('What a brilliant idea that is?', 'Check the end mark.', [['mainclause', 'What a brilliant idea that is'], ['punct', '!', [['?', 'It isn’t asking anything. It shows how impressed the speaker is.'], ['.', 'It starts with ‘What a’ and shows a strong feeling, so use an exclamation mark.']]]]),
    ],
  };
  MATS.endmarks4 = tabMat('❓ Which end mark?', 'Tap one to see when to use it.', [
    ['Full stop .', 'It ends a statement or a polite command.', [['The museum opens at nine**.**'], ['I wonder where my shoes are**.**']], '‘I wonder…’ tells us something, so it ends with a full stop.', 'mark', 'a sentence'],
    ['Question mark ?', 'It ends a sentence that needs an answer.', [['Which path leads to the lake**?**'], ['Have you seen my coat**?**']], 'Look for a question word or an auxiliary verb at the start.', 'mark', 'a sentence'],
    ['Exclamation mark !', 'It ends a sentence that shows a strong feeling.', [['What a surprise**!**'], ['How quickly it grew**!**']], 'One exclamation mark is enough.', 'mark', 'a sentence'],
    ['In speech “ ”', 'The end mark goes inside the speech marks.', [['Dad asked, “Where is the map**?**”']], 'You don’t need another full stop after the closing speech marks.', 'speech', 'some speech'],
  ]);

  // ---- Year 4: commas that help the reader
  const COM4 = [['When the rain stopped', 'the match began again', 'When the rain stopped the match, …'], ['As we climbed higher', 'the path disappeared', ''], ['If you are cold', 'the blankets are in the cupboard', ''], ['After we had finished painting', 'Mum washed the brushes', 'After we had finished painting Mum, …'], ['Before you leave', 'your teacher would like to see you', 'Before you leave your teacher, …']];
  const ACT4 = [['Leila', 'packed her bag, zipped up her coat', 'packed her bag zipped up her coat', 'and ran to the bus stop'], ['The fox', 'sniffed the air, crept forward', 'sniffed the air crept forward', 'and vanished into the bushes'], ['Our coach', 'blew the whistle, collected the balls', 'blew the whistle collected the balls', 'and waved goodbye'], ['The chef', 'tasted the soup, shook his head', 'tasted the soup shook his head', 'and added more salt']];
  const COMMAS4 = {
    id: 'commas4', codes: '4Wg.02', title: 'Commas that help the reader', short: 'Commas', icon: '📝', mats: ['commas4'],
    teach: [
      'A comma shows the reader where to <strong>pause</strong> and which words <strong>belong together</strong>.',
      'When a <strong>subordinate clause</strong> comes first, put a comma after it: <em>When the rain stopped, the match began again.</em>',
      'Use commas between <strong>actions in a list</strong>. Use <em>and</em> before the last one: <em>She packed her bag, zipped up her coat and ran.</em>',
      'If the subordinate clause comes <strong>second</strong>, you don’t usually need a comma: <em>The match began again when the rain stopped.</em>',
    ],
    patterns: [
      { id: 'first', name: 'After the first clause', blurb: 'Where does the first clause end?', slots: [
        { part: 'subclause', opts: COM4.map(([s]) => o(s)) },
        { part: 'punct', label: 'comma', opts: COM4.map(([s, , mis]) => o(',', need(s, { note: mis ? `Without the comma, the reader might think it says: ${mis}` : 'The comma shows where the main clause begins.' }))).concat(o('.', bad('The first clause can’t stand on its own. Use a comma.'))) },
        { part: 'mainclause', opts: COM4.map(([s, m]) => o(m, need(s))) }, stop('The main clause makes sense on its own.')] },
      { id: 'actions', name: 'A list of actions', blurb: 'Separate the actions with a comma.', slots: [
        { part: 'subject', opts: ACT4.map(([s]) => o(s)) },
        { part: 'verb', label: 'first two actions', opts: ACT4.flatMap(([s, a, b]) => [o(a, need(s, { note: 'The comma separates one action from the next.' })), o(b, badFor(s, 'The two actions run into each other. Put a comma between them.'))]) },
        { part: 'verb', label: 'last action', opts: ACT4.map(([s, , , l]) => o(l, need(s))) }, stop('You don’t need a comma before ‘and’ in a short list.')] },
    ],
    changes: [
      change('While Tom was washing the dog barked.', 'Tom wasn’t washing the dog. Make the meaning clear.', [['subclause', 'While Tom was washing', [['While Tom was washing the dog', 'Tom wasn’t washing the dog. End the first clause sooner.']]], ['punct', ',', [['.', 'The first clause can’t stand on its own. Use a comma.']]], ['mainclause', 'the dog barked', [['barked', 'Who barked? The main clause needs a subject.']]], ['punct', '.']]),
      change('She grabbed the rope and pulled hard and climbed out.', 'Replace the first ‘and’ with a comma.', [['subject', 'She'], ['verb', 'grabbed the rope'], ['punct', ',', [['.', 'The list of actions hasn’t finished. Use a comma.']]], ['verb', 'pulled hard'], ['verb', 'and climbed out'], ['punct', '.']]),
    ],
  };
  MATS.commas4 = tabMat('📝 Where does the comma go?', 'Read each example aloud and pause at the comma.', [
    ['After a clause', 'Put a comma after a subordinate clause at the start.', [['When the rain stopped**,** the match began again.'], ['If you are cold**,** the blankets are in the cupboard.']], 'Look for if, when, as, after, before or although at the start.', 'first', 'a sentence'],
    ['Actions', 'Put commas between actions in a list.', [['The fox sniffed the air**,** crept forward and vanished.']], 'Use ‘and’ before the last action.', 'actions', 'a list of actions'],
    ['No comma', 'You don’t usually need one when the main clause comes first.', [['The match began again when the rain stopped.'], ['The blankets are in the cupboard if you are cold.']], 'Turn the sentence around to check.', 'first', 'a sentence'],
  ]);

  // ---- Year 4: links between paragraphs
  const LINK4 = [
    ['The cave was cold and silent.', 'Although it looked dangerous,', 'If it looked dangerous,', 'Mia stepped inside', '‘Although’ shows a contrast: it looked dangerous, but she still went in.'],
    ['That is why bees are so important.', 'If we want to help them,', 'Although we want to help them,', 'we can plant more flowers', '‘If’ links a wish to what we can do about it.'],
    ['At last, the coach reached the farm.', 'As soon as we arrived,', 'Unless we arrived,', 'the farmer showed us the lambs', '‘As soon as’ moves the reader on to the next event.'],
    ['Cats can look after themselves for most of the day.', 'Dogs, however,', 'Dogs, therefore,', 'need a lot of company', '‘however’ shows that this paragraph is about a difference.'],
    ['The river had burst its banks overnight.', 'Because of this,', 'Although this,', 'the school had to close', '‘Because of this’ links the result to the last paragraph.'],
    ['Playing outside keeps your body healthy.', 'As well as keeping you fit,', 'Even if it keeps you fit,', 'it helps you to make friends', '‘As well as’ adds another reason.'],
  ];
  const PARALINKS4 = {
    id: 'paralinks4', codes: '4Ws.03', title: 'Linking one paragraph to the next', short: 'Linking paragraphs', icon: '🔗', mats: ['paralinks4'],
    teach: [
      'A <strong>new paragraph</strong> starts when the time, the place, the speaker or the topic changes.',
      'The first words of the new paragraph can <strong>link back</strong> to the last one: <em>Although it looked dangerous, …</em>',
      'Choose a link that does the right job: <strong>contrast</strong> (although, however), <strong>condition</strong> (if, unless), <strong>time</strong> (as soon as, later), <strong>result</strong> (because of this) or <strong>adding</strong> (as well as).',
      'Words such as <em>this</em>, <em>it</em> and <em>they</em> can point back to the last paragraph too.',
    ],
    patterns: [{ id: 'link', name: 'Start the next paragraph', blurb: 'Read how the last paragraph ends. Which link makes sense?', slots: [
      { part: 'mainclause', label: 'end of the last paragraph', opts: LINK4.map(([s]) => o(s)) },
      { part: 'fronted', label: 'start of the new paragraph', opts: LINK4.flatMap(([s, r, w, , why]) => [o(r, need(s, { note: why })), o(w, badFor(s, why))]) },
      { part: 'mainclause', label: 'main clause', opts: LINK4.map(([s, , , m]) => o(m, need(s))) }, stop('When you write, begin a new line after the last paragraph.')] }],
    changes: [
      change('Everyone said the hill was too steep. Dev climbed it.', 'Start the new paragraph with a link that shows a contrast.', [['mainclause', 'Everyone said the hill was too steep.'], ['fronted', 'Although they had warned him,', [['Because they had warned him,', 'They warned him not to climb it, but he did. That is a contrast.']]], ['mainclause', 'Dev climbed it'], ['punct', '.']]),
      change('Plastic is harmful to sea animals. Take your litter home.', 'Start the new paragraph with a link that shows a condition.', [['mainclause', 'Plastic is harmful to sea animals.'], ['fronted', 'If you visit the beach,', [['Although you visit the beach,', '‘Although’ shows a contrast. Choose a link that shows a condition.']]], ['mainclause', 'take your litter home'], ['punct', '.']]),
    ],
  };
  MATS.paralinks4 = tabMat('🔗 Links for a new paragraph', 'What job does your link need to do?', [
    ['Contrast', 'although, however, even though, on the other hand', [['**Although** it looked dangerous, Mia stepped inside.'], ['Dogs, **however**, need a lot of company.']], 'Use it when the new paragraph surprises the reader or changes sides.', 'link', 'a link'],
    ['Condition', 'if, unless, as long as', [['**If** we want to help them, we can plant more flowers.']], 'Use it to say what needs to happen first.', 'link', 'a link'],
    ['Time', 'as soon as, later that day, while, once', [['**As soon as** we arrived, the farmer showed us the lambs.']], 'Use it to move the story or recount on.', 'link', 'a link'],
    ['Result and adding', 'because of this, as a result, as well as', [['**Because of this**, the school had to close.'], ['**As well as** keeping you fit, it helps you to make friends.']], 'Use it to show what happened next, or to add another reason.', 'link', 'a link'],
  ]);

  // ---- shades of meaning: words to put in order, weakest first. word: [word, meaning, sentence]
  const SHADES4 = {
    id: 'shades4', codes: '4Wv.03', title: 'Shades of meaning: from weak to strong', short: 'Shades of meaning', icon: '🎨', mats: ['ladder4', 'shades4'],
    teach: [
      'Words with a similar meaning can be <strong>weaker</strong> or <strong>stronger</strong>: <em>chilly, cold, freezing</em>. These are called <strong>shades of meaning</strong>.',
      '<strong>Adjectives</strong> have shades: <em>tepid</em> water is only slightly warm, but <em>scorching</em> sand would burn your feet.',
      '<strong>Adverbs</strong> have shades too: <em>quietly</em> is not the same as <em>silently</em>.',
      'Choose the word that matches the picture in your head. The strongest word isn’t always the best one.',
    ],
    patterns: [spellPattern('shade', 'Choose the right strength', 'Which word fits the clue in the sentence?', [
      ['The bath had been left for an hour, so the water was', 'tepid', 'scorching', '', 'After an hour, the water has cooled down. ‘tepid’ means slightly warm.', 'adjective'],
      ['We hopped across the sand because it was', 'scorching', 'tepid', '', 'If it hurts your feet, it is much hotter than warm.', 'adjective'],
      ['The baby was asleep, so we closed the door', 'silently', 'deafeningly', '', '‘silently’ means without any sound at all.', 'adverb'],
      ['Ava was a little worried about the test. She felt', 'uneasy', 'terrified', '', '‘a little worried’ needs a weaker word than terrified.', 'adjective'],
      ['From the aeroplane window, the cars looked', 'microscopic', 'gigantic', '', 'Things look much smaller from far away.', 'adjective'],
      ['When the alarm rang, the firefighters moved', 'instantly', 'slowly', '', 'There is no time to waste. ‘instantly’ means straight away.', 'adverb'],
    ], 'Try a weaker or a stronger word. How does the picture change?', 'adjective or adverb')],
    changes: [
      change('It was a cold morning and the lake was solid ice.', 'Choose a stronger adjective to match the ice.', [['nounphrase', 'It'], ['verb', 'was'], ['determiner', 'a'], ['adjective', 'freezing', [['chilly', '‘chilly’ is weaker than ‘cold’. The lake has turned to ice.']]], ['noun', 'morning'], ['mainclause', 'and the lake was solid ice'], ['punct', '.']]),
      change('The crowd cheered loudly. The windows shook.', 'Choose a stronger adverb to match the shaking windows.', [['subject', 'The crowd'], ['verb', 'cheered'], ['adverb', 'deafeningly', [['quietly', '‘quietly’ is weaker. The windows were shaking.']]], ['punct', '.'], ['mainclause', 'The windows shook'], ['punct', '.']]),
    ],
  };
  const ladder = (title, build, sets) => ({ title, intro: 'Tap the words in order. Start with the one at the bottom of the ladder.', build, ladder: sets.map(([label, low, high, colour, words]) => ({ label, low, high, colour, words })) });
  MATS.ladder4 = ladder('🎨 Climb the word ladder', 'shade', [
    ['Temperature', 'coldest', 'hottest', '#B53A08', [['freezing', 'So cold that water turns to ice.', 'The freezing wind stung our faces.'], ['chilly', 'A little cold.', 'It was a chilly evening, so we put on jumpers.'], ['tepid', 'Only slightly warm.', 'The tea was tepid by the time she drank it.'], ['hot', 'Having a high temperature.', 'We rested in the shade during the hot afternoon.'], ['scorching', 'So hot that it burns.', 'The scorching sand burned our feet.']]],
    ['Size', 'smallest', 'largest', '#0C7A6B', [['microscopic', 'Too small to see without a microscope.', 'Microscopic creatures live in the pond.'], ['small', 'Not big.', 'A small bird landed on the wall.'], ['large', 'Big.', 'They moved to a large house.'], ['gigantic', 'Extremely big.', 'A gigantic wave crashed over the rocks.']]],
    ['Fear', 'least afraid', 'most afraid', '#5B4BDB', [['calm', 'Not worried at all.', 'The pilot stayed calm.'], ['uneasy', 'Slightly worried that something is wrong.', 'The strange noise made him uneasy.'], ['frightened', 'Afraid.', 'The frightened rabbit ran into its hole.'], ['terrified', 'Extremely afraid.', 'She was terrified of the dark tunnel.']]],
    ['Sound (adverbs)', 'quietest', 'loudest', '#A61E4D', [['silently', 'Without any sound.', 'The owl flew silently over the field.'], ['quietly', 'With only a little sound.', 'We talked quietly in the library.'], ['loudly', 'With a lot of sound.', 'He knocked loudly on the door.'], ['deafeningly', 'So loudly that you can’t hear anything else.', 'The engine roared deafeningly.']]],
    ['Speed (adverbs)', 'slowest', 'fastest', '#1864AB', [['slowly', 'At a low speed.', 'The tortoise walked slowly up the hill.'], ['steadily', 'At an even speed that doesn’t change much.', 'The boat moved steadily across the lake.'], ['quickly', 'At a high speed.', 'She quickly hid the present.'], ['instantly', 'Straight away, with no wait.', 'The light came on instantly.']]],
  ]);
  MATS.shades4 = tabMat('🎨 Weak or strong?', 'Tap one to see how to choose.', [
    ['Weaker words', 'Use them for small amounts or small feelings.', [['The water was **tepid**.'], ['He felt slightly **uneasy**.']], 'Look for clues such as ‘a little’ and ‘slightly’.', 'shade', 'a sentence'],
    ['Stronger words', 'Use them for something extreme.', [['The sand was **scorching**.'], ['She was **terrified** of the tunnel.']], 'Don’t write ‘very terrified’. The word is already strong.', 'shade', 'a sentence'],
    ['Adverbs', 'Adverbs can be weak or strong too.', [['He knocked **loudly**.'], ['The engine roared **deafeningly**.']], 'The adverb changes the picture of the verb.', 'shade', 'a sentence'],
  ]);

  // ---- Year 5: shades of meaning
  const SHADES5 = {
    id: 'shades5', codes: '5Wv.02', title: 'Synonyms and shades of meaning', short: 'Shades of meaning', icon: '🎨', mats: ['ladder5', 'shades5'],
    teach: [
      '<strong>Synonyms</strong> have similar meanings, but they are rarely exactly the same.',
      'They can differ in <strong>strength</strong>: <em>irritated</em> is weaker than <em>livid</em>.',
      'They can differ in <strong>detail</strong>: <em>stroll</em> and <em>march</em> both mean ‘walk’, but they show different moods.',
      'Check that a synonym fits before you use it. A thesaurus gives you choices, but you have to choose.',
    ],
    patterns: [
      spellPattern('strength', 'Match the strength', 'Which synonym is strong enough, but not too strong?', [
        ['We had eaten breakfast late, so I was only', 'peckish', 'ravenous', '', '‘peckish’ means slightly hungry. ‘ravenous’ means extremely hungry.', 'adjective'],
        ['After three days lost at sea, the sailors were', 'ravenous', 'peckish', '', 'After three days, they would be extremely hungry.', 'adjective'],
        ['The snow was so bright that it was', 'dazzling', 'dim', '', '‘dazzling’ means so bright that it is hard to look at.', 'adjective'],
        ['Mum sighed because she was slightly', 'irritated', 'livid', '', '‘slightly’ needs a weaker word than livid.', 'adjective'],
      ], 'Look for clues, such as slightly, only and so.', 'synonym'),
      spellPattern('detail', 'Match the detail', 'Both words have a similar meaning. Which one fits?', [
        ['On Sunday afternoons, they', 'stroll', 'march', 'along the river', '‘stroll’ means walk slowly for pleasure. ‘march’ is firm and regular.', 'verb'],
        ['The angry customer', 'marched', 'strolled', 'up to the desk', '‘marched’ shows that the customer is determined.', 'verb'],
        ['“Is anybody there?” Ravi', 'whispered', 'bellowed', 'so the guards wouldn’t hear', 'He doesn’t want to be heard, so he speaks very softly.', 'verb'],
        ['The old map was', 'fragile', 'feeble', 'and tore easily', 'Both mean weak. ‘fragile’ is for things that break; ‘feeble’ is for someone or something without strength.', 'adjective'],
        ['The detective', 'examined', 'glimpsed', 'the letter for an hour', '‘examined’ means looked at very carefully. ‘glimpsed’ means saw for a moment.', 'verb'],
      ], 'Ask yourself: how, why and how long?', 'synonym'),
    ],
    changes: [change('The boy walked to school. He was late.', 'Choose a verb that shows he was late.', [['subject', 'The boy'], ['verb', 'sprinted', [['strolled', '‘strolled’ is slow and relaxed, but he was late.'], ['crawled', '‘crawled’ is even slower than walking.']]], ['prepphrase', 'to school'], ['punct', '.'], ['mainclause', 'He was late'], ['punct', '.']]),
      change('The desert was quite dry and nothing could grow.', 'Choose a stronger adjective to match the clue.', [['subject', 'The desert'], ['verb', 'was'], ['adjective', 'parched', [['damp', '‘damp’ means slightly wet.']]], ['mainclause', 'and nothing could grow'], ['punct', '.']])],
  };
  MATS.ladder5 = ladder('🎨 Climb the word ladder', 'strength', [
    ['Anger', 'least angry', 'most angry', '#A3431A', [['composed', 'Calm and in control.', 'She remained composed throughout the argument.'], ['irritated', 'Slightly angry.', 'He was irritated by the tapping noise.'], ['angry', 'Feeling strong annoyance.', 'The angry neighbours signed a letter.'], ['livid', 'Extremely angry.', 'The captain was livid when he saw the damage.']]],
    ['Hunger', 'least hungry', 'most hungry', '#0C7A6B', [['full', 'Unable to eat any more.', 'I was full after the main course.'], ['peckish', 'Slightly hungry.', 'I felt peckish, so I had an apple.'], ['hungry', 'Wanting food.', 'The hungry walkers stopped for lunch.'], ['ravenous', 'Extremely hungry.', 'After the race, the runners were ravenous.']]],
    ['Light', 'darkest', 'brightest', '#5B4BDB', [['pitch-black', 'With no light at all.', 'The cellar was pitch-black.'], ['dim', 'With only a little light.', 'A dim lamp stood in the corner.'], ['bright', 'With a lot of light.', 'The bright moon lit the path.'], ['dazzling', 'So bright that it is hard to look at.', 'The dazzling sun bounced off the snow.']]],
    ['Water', 'driest', 'wettest', '#1864AB', [['parched', 'Extremely dry.', 'The parched ground began to crack.'], ['damp', 'Slightly wet.', 'The towels were still damp.'], ['soaked', 'Very wet.', 'We were soaked by the storm.'], ['submerged', 'Completely under water.', 'The submerged ruins were discovered by divers.']]],
    ['Movement (verbs)', 'slowest', 'fastest', '#A61E4D', [['crawl', 'To move very slowly, often on hands and knees.', 'The traffic began to crawl.'], ['stroll', 'To walk slowly for pleasure.', 'We like to stroll along the beach.'], ['jog', 'To run at a gentle speed.', 'They jog around the park before breakfast.'], ['sprint', 'To run as fast as you can.', 'She had to sprint to catch the bus.']]],
    ['Liking (verbs)', 'like least', 'like most', '#2F6B1F', [['loathe', 'To hate something very much.', 'I loathe the smell of burnt toast.'], ['dislike', 'To not like something.', 'Many cats dislike water.'], ['like', 'To enjoy something or think it is good.', 'I like most kinds of fruit.'], ['adore', 'To love something or someone very much.', 'My grandparents adore gardening.']]],
  ]);
  MATS.shades5 = tabMat('🎨 Same meaning, different shade', 'How are these synonyms different?', [
    ['Strength', 'One word is weaker or stronger.', [['irritated → angry → **livid**'], ['peckish → hungry → **ravenous**']], 'Match the strength to the clues in your sentence.', 'strength', 'a sentence'],
    ['Detail', 'One word tells the reader more.', [['walked → **strolled** (relaxed)'], ['walked → **marched** (determined)']], 'A precise verb often means that you don’t need an adverb.', 'detail', 'a sentence'],
    ['Where it is used', 'Some synonyms only go with certain words.', [['a **fragile** vase, a **feeble** excuse'], ['**tall** people, **high** mountains']], 'Say it aloud. Does it sound right?', 'detail', 'a sentence'],
  ]);

  // ---- spelling rules: look at the words, work out the rule, test it and find the exception
  // case: [name, groups [[words…]…], rules [[text, right?, why]], tests [[start, right, wrong, why]], exception [words, the odd one, why]]
  const detective = (title, build, cases) => ({ title, intro: 'Look at the words, work out the rule, test it, then find the word that breaks it.', build, detective: cases.map(([name, look, rules, tests, odd]) => ({ name, look, rules, tests, odd })) });
  const RULES4 = {
    id: 'rules4', codes: '4Ww.07', title: 'Spelling detectives: work out the rule', short: 'Work out the rule', icon: '🔍', mats: ['detective4'],
    teach: [
      'A <strong>spelling rule</strong> is a pattern that works for lots of words. You can work it out for yourself.',
      '<strong>Look</strong> at a group of words. What is the same? What changes?',
      '<strong>Say</strong> your rule in your own words: <em>When a word ends in…, I…</em>',
      '<strong>Test</strong> it on new words. If a word breaks the rule, it is an <strong>exception</strong>.',
    ],
    patterns: [spellPattern('rule', 'Use the rules', 'Which spelling follows the rule?', [
      ['The frog was', 'hopping', 'hoping', 'across the path', 'hop has one vowel and one consonant at the end, so double the consonant. ‘hoping’ comes from hope.', 'verb'],
      ['We are', 'hoping', 'hopping', 'for good weather', 'hope ends in e, so drop the e. ‘hopping’ comes from hop.', 'verb'],
      ['The bakery sells fresh', 'pastries', 'pastrys', 'every day', 'There is a consonant before the y, so change y to i and add -es.'],
      ['The zoo has two new', 'monkeys', 'monkies', 'from Brazil', 'There is a vowel before the y, so just add -s.'],
      ['My sister is', 'writing', 'writeing', 'a poem', 'write ends in e. Drop the e before -ing.', 'verb'],
      ['Please be', 'careful', 'carful', 'on the ice', '-ful starts with a consonant, so keep the e in care.', 'adjective'],
    ], 'Can you say the rule in your own words?')],
    changes: [change('The children were runing and jumpping.', 'Correct the two spellings.', [['subject', 'The children'], ['verb', 'were'], ['verb', 'running', [['runing', 'run ends in one vowel and one consonant. Double the n.']]], ['conjc', 'and'], ['verb', 'jumping', [['jumpping', 'jump ends in two consonants. Don’t double the p.']]], ['punct', '.']])],
  };
  MATS.detective4 = detective('🔍 Rule detective', 'rule', [
    ['Adding -ing', [['hop → hopping', 'run → running', 'clap → clapping'], ['jump → jumping', 'rain → raining', 'help → helping']], [
      ['If a short word ends in one vowel and one consonant, double the consonant.', true, 'hop, run and clap all end in one vowel and one consonant.'], ['Always double the last letter.', false, 'Look at jumping and raining. The last letter isn’t doubled.'], ['Double the last letter if the word starts with a consonant.', false, 'jump and rain start with a consonant, but they don’t double.']],
      [['swim', 'swimming', 'swiming', 'swim ends in one vowel and one consonant, so double the m.'], ['sleep', 'sleeping', 'sleepping', 'sleep has two vowels before the p, so don’t double it.'], ['grin', 'grinning', 'grining', 'grin ends in one vowel and one consonant, so double the n.'], ['pack', 'packing', 'packking', 'pack ends in two consonants, so don’t double.']],
      [['stopping', 'digging', 'planning', 'snowing'], 'snowing', 'snow ends in one vowel and one consonant, but we never double w, x or y.']],
    ['Words ending in y', [['cry → cries', 'baby → babies', 'party → parties'], ['play → plays', 'key → keys', 'boy → boys']], [
      ['If there is a consonant before the y, change y to i and add -es.', true, 'cry, baby and party all have a consonant before the y.'], ['Always change y to i and add -es.', false, 'Look at plays and keys. The y doesn’t change.'], ['Change the y only if the word has two syllables.', false, 'cry has one syllable, but its y changes.']],
      [['puppy', 'puppies', 'puppys', 'There is a consonant (p) before the y, so change it.'], ['donkey', 'donkeys', 'donkies', 'There is a vowel (e) before the y, so just add -s.'], ['story', 'stories', 'storys', 'There is a consonant (r) before the y, so change it.'], ['toy', 'toys', 'toies', 'There is a vowel (o) before the y, so just add -s.']],
      [['carried', 'carries', 'carrier', 'carrying'], 'carrying', 'There is a consonant before the y in carry, but we keep the y before -ing. We don’t want two i’s together.']],
    ['Words ending in e', [['bake → baking', 'hope → hoping', 'write → writer'], ['hope → hopeful', 'care → careless', 'use → useful']], [
      ['Drop the e if the ending starts with a vowel.', true, '-ing and -er start with a vowel. -ful and -less start with a consonant.'], ['Always drop the e.', false, 'Look at hopeful and careless. They keep the e.'], ['Drop the e only before -ing.', false, 'writer drops the e as well.']],
      [['make', 'making', 'makeing', '-ing starts with a vowel, so drop the e.'], ['care', 'careful', 'carful', '-ful starts with a consonant, so keep the e.'], ['drive', 'driver', 'driveer', '-er starts with a vowel, so drop the e.'], ['hope', 'hopeless', 'hopless', '-less starts with a consonant, so keep the e.']],
      [['riding', 'smiling', 'dancing', 'seeing'], 'seeing', 'see ends in ee, and we keep both of them: seeing, agreeing.']],
  ]);

  const EXCEPTIONS5 = {
    id: 'exceptions5', codes: '5Ww.08', title: 'Spelling rules and their exceptions', short: 'Rules and exceptions', icon: '🔍', mats: ['detective5'],
    teach: [
      'Most spelling rules work <strong>most</strong> of the time. Words that don’t follow the rule are called <strong>exceptions</strong>.',
      '<strong>i before e, except after c</strong> works when the sound is ‘ee’: <em>field, receive</em>. Exceptions include <em>protein, seize</em> and <em>caffeine</em>.',
      'Many words ending in <strong>-f</strong> or <strong>-fe</strong> change to <strong>-ves</strong>: <em>wolf, wolves</em>. Exceptions include <em>roofs, chiefs</em> and <em>beliefs</em>.',
      'Learn the rule first, then learn the exceptions as a short list.',
    ],
    patterns: [spellPattern('exception', 'Rule or exception?', 'Which spelling is correct?', [
      ['I was delighted to', 'receive', 'recieve', 'your letter', 'The sound is ‘ee’ and it comes after c, so write ei.', 'verb'],
      ['Fish is a good source of', 'protein', 'protien', 'for athletes', 'protein is an exception. There is no c, but we still write ei.'],
      ['The storm damaged several', 'roofs', 'rooves', 'in our street', 'roof is an exception. Just add -s.'],
      ['Dad cut the sandwiches into', 'halves', 'halfs', 'for us', 'half follows the rule: change f to v and add -es.'],
      ['We are', 'beginning', 'begining', 'a new topic', 'The stress is on the last syllable (be-GIN), so double the n.', 'verb'],
      ['They have', 'travelled', 'traveled', 'across three continents', 'travel is an exception. In British spelling, we double the l.', 'verb'],
      ['The', 'thieves', 'thiefs', 'escaped through a window', 'thief follows the rule: change f to v and add -es.'],
    ], 'If it is an exception, add it to your own list.')],
    changes: [change('The chieves beleived the message.', 'Correct the two spellings.', [['determiner', 'The'], ['noun', 'chiefs', [['chieves', 'chief is an exception. Just add -s.']]], ['verb', 'believed', [['beleived', 'The sound is ‘ee’ and there is no c, so write ie.']]], ['nounphrase', 'the message'], ['punct', '.']])],
  };
  MATS.detective5 = detective('🔍 Rule detective', 'exception', [
    ['ie or ei?', [['field', 'piece', 'believe', 'shield'], ['receive', 'ceiling', 'deceive', 'receipt']], [
      ['When the sound is ‘ee’, write ie, but write ei after c.', true, 'The words with ei all have a c just before it.'], ['Write ei at the end of a word.', false, 'ceiling and receipt have ei in the middle.'], ['Write ie in short words and ei in long words.', false, 'believe is as long as receive, but it has ie.']],
      [['bel__f', 'belief', 'beleif', 'There is no c before it, so write ie.'], ['dec__t', 'deceit', 'deciet', 'It comes after c, so write ei.'], ['n__ce', 'niece', 'neice', 'The c comes after the letters, not before them, so write ie.'], ['conc__ted', 'conceited', 'concieted', 'It comes after c, so write ei.']],
      [['chief', 'thief', 'protein', 'shriek'], 'protein', 'There is no c before the ‘ee’ sound, but we write ei. Seize and caffeine are exceptions too.']],
    ['Words ending in f', [['leaf → leaves', 'wolf → wolves', 'half → halves'], ['knife → knives', 'wife → wives', 'life → lives']], [
      ['Change f or fe to v and add -es.', true, 'It works for leaf (f) and for knife (fe).'], ['Just add -s.', false, 'leaf becomes leaves, not leafs.'], ['Change f to v and add -s only.', false, 'leavs would be missing an e.']],
      [['shelf', 'shelves', 'shelfs', 'Change f to v and add -es.'], ['calf', 'calves', 'calfs', 'Change f to v and add -es.'], ['elf', 'elves', 'elfs', 'Change f to v and add -es.'], ['thief', 'thieves', 'thiefs', 'Change f to v and add -es.']],
      [['loaves', 'knives', 'roofs', 'shelves'], 'roofs', 'roof just adds -s. Chiefs, beliefs and cliffs do too.']],
    ['Double or not?', [['beGIN → beginning', 'forGET → forgetting', 'adMIT → admitted'], ['VISit → visiting', 'Open → opening', 'LISten → listened']], [
      ['Double the last consonant if the last syllable is stressed.', true, 'The capital letters show the stressed syllable. Say the words aloud.'], ['Always double the last consonant.', false, 'visiting and opening have a single consonant.'], ['Double the last consonant before -ing, but not before -ed.', false, 'admitted doubles the t before -ed.']],
      [['preFER', 'preferred', 'prefered', 'The stress is on the last syllable, so double the r.'], ['GARden', 'gardening', 'gardenning', 'The stress is on the first syllable, so don’t double.'], ['reGRET', 'regretted', 'regreted', 'The stress is on the last syllable, so double the t.'], ['OFfer', 'offered', 'offerred', 'The stress is on the first syllable, so don’t double.']],
      [['happened', 'travelled', 'entered', 'opened'], 'travelled', 'The stress is on the first syllable (TRAvel), but in British spelling we still double the l. Cancelled and labelled are the same.']],
  ]);

  const EXCEPTIONS6 = {
    id: 'exceptions6', codes: '6Ww.05', title: 'Exploring spelling rules and exceptions', short: 'Rules and exceptions', icon: '🔍', mats: ['detective6'],
    teach: [
      'By Year 6, you know lots of rules. Use them to <strong>predict</strong> a spelling, then <strong>check</strong> it in a dictionary.',
      'If you can hear a <strong>whole root word</strong>, the ending is usually <strong>-able</strong>: <em>enjoyable</em>. If you can’t, it is often <strong>-ible</strong>: <em>visible</em>.',
      'If the root word ends in <strong>-ce</strong>, the ending is usually <strong>-cious</strong>: <em>grace, gracious</em>. Otherwise it is often <strong>-tious</strong>: <em>caution, cautious</em>.',
      'If there is a related word ending in <strong>-ation</strong>, use <strong>-ant</strong> or <strong>-ance</strong>: <em>hesitation, hesitant</em>.',
    ],
    patterns: [spellPattern('ending', 'Predict the ending', 'Use a rule, but watch out for exceptions.', [
      ['The stars were clearly', 'visible', 'visable', 'from the hill', 'You can’t hear a whole root word, so use -ible.', 'adjective'],
      ['We spent an', 'enjoyable', 'enjoyible', 'day at the coast', 'You can hear the whole word ‘enjoy’, so use -able.', 'adjective'],
      ['The gymnast was amazingly', 'flexible', 'flexable', 'for her age', 'flexible is an exception. You can hear ‘flex’, but it ends in -ible.', 'adjective'],
      ['The', 'cautious', 'caucious', 'driver slowed down', 'It comes from ‘caution’, so use -tious.', 'adjective'],
      ['The new flat is light and', 'spacious', 'spatious', 'inside', 'It comes from ‘space’, so use -cious.', 'adjective'],
      ['He was', 'hesitant', 'hesitent', 'about jumping in', 'There is a related word, ‘hesitation’, so use -ant.', 'adjective'],
      ['The shop', 'assistant', 'assistent', 'found the right size', 'assistant is an exception. There isn’t an -ation word, but it ends in -ant.'],
    ], 'Can you think of another word that follows the same rule?', 'word')],
    changes: [change('The food was horrable but the waiter was tolerent.', 'Correct the two spellings.', [['subject', 'The food'], ['verb', 'was'], ['adjective', 'horrible', [['horrable', 'You can’t hear a whole root word, so use -ible.']]], ['mainclause', 'but the waiter was'], ['adjective', 'tolerant', [['tolerent', 'There is a related word, ‘toleration’, so use -ant.']]], ['punct', '.']])],
  };
  MATS.detective6 = detective('🔍 Rule detective', 'ending', [
    ['-able or -ible?', [['enjoyable', 'comfortable', 'breakable', 'readable'], ['possible', 'horrible', 'visible', 'terrible']], [
      ['If you can hear a whole root word before the ending, use -able.', true, 'enjoy, comfort, break and read are all whole words.'], ['Use -ible for negative words.', false, 'possible and visible aren’t negative.'], ['Use -able for long words.', false, 'readable is about the same length as terrible.']],
      [['accept', 'acceptable', 'acceptible', '‘accept’ is a whole word, so use -able.'], ['incred', 'incredible', 'incredable', '‘incred’ isn’t a whole word, so use -ible.'], ['avoid', 'avoidable', 'avoidible', '‘avoid’ is a whole word, so use -able.'], ['aud', 'audible', 'audable', '‘aud’ isn’t a whole word, so use -ible.']],
      [['suitable', 'flexible', 'washable', 'predictable'], 'flexible', '‘flex’ is a whole word, but we write -ible. Sensible, forcible and accessible need care too.']],
    ['-cious or -tious?', [['grace → gracious', 'space → spacious', 'vice → vicious'], ['caution → cautious', 'ambition → ambitious', 'infection → infectious']], [
      ['If the root word ends in -ce, use -cious. If it ends in -tion, use -tious.', true, 'grace, space and vice end in -ce. The others end in -tion.'], ['Use -cious for positive words.', false, 'vicious isn’t positive.'], ['Use -tious after a vowel.', false, 'infectious has a c before -tious.']],
      [['malice', 'malicious', 'malitious', 'malice ends in -ce, so use -cious.'], ['nutrition', 'nutritious', 'nutricious', 'nutrition ends in -tion, so use -tious.'], ['superstition', 'superstitious', 'supersticious', 'superstition ends in -tion, so use -tious.'], ['office', 'officious', 'offitious', 'office ends in -ce, so use -cious.']],
      [['cautious', 'gracious', 'anxious', 'ambitious'], 'anxious', 'It has the same sound, but it comes from ‘anxiety’ and is spelled with x. Obnoxious is the same.']],
    ['-ant or -ent?', [['hesitation → hesitant', 'toleration → tolerant', 'observation → observant'], ['confident', 'obedient', 'innocent']], [
      ['If there is a related word ending in -ation, use -ant.', true, 'There is no ‘confidation’, ‘obediation’ or ‘innocation’.'], ['Use -ant for people and -ent for things.', false, 'All of these words can describe people.'], ['Use -ent after a vowel.', false, 'confident has a d before -ent.']],
      [['domination', 'dominant', 'dominent', 'domination ends in -ation, so use -ant.'], ['independ', 'independent', 'independant', 'There isn’t an -ation word, so use -ent.'], ['expectation', 'expectant', 'expectent', 'expectation ends in -ation, so use -ant.'], ['differ', 'different', 'differant', 'There isn’t an -ation word, so use -ent.']],
      [['tolerant', 'observant', 'hesitant', 'assistant'], 'assistant', 'There isn’t a word ‘assistation’, but assistant still ends in -ant.']],
  ]);

  Y4.push(ENDMARKS4, COMMAS4, PARALINKS4, SHADES4, RULES4); Y5.push(SHADES5, EXCEPTIONS5); Y6.push(EXCEPTIONS6);

  /** units about spelling, shown under their own heading on each year's page */
  const SPELLING = ['plurals1', 'rhyme1', 'endings1', 'homophones2', 'plurals2', 'affixes2', 'longvowels2', 'suffixes2', 'homophones3', 'endings3', 'affixes3', 'consonants3', 'prefixes3', 'families3', 'homophones4', 'silent4', 'plurals4', 'affixes4', 'families4', 'strings4', 'rules4', 'homophones5', 'unstressed5', 'homonyms5', 'strings5', 'affixes5', 'exceptions5', 'homophones6', 'affixes6', 'exceptions6'];

  const YEARS = [
    { id: 'ey', name: 'Early Years', icon: '🌱', units: null },
    { id: 'y1', name: 'Year 1', icon: '🐣', units: Y1 },
    { id: 'y2', name: 'Year 2', icon: '🚀', units: Y2 },
    { id: 'y3', name: 'Year 3', icon: '⭐', units: Y3 },
    { id: 'y4', name: 'Year 4', icon: '🌍', units: Y4 },
    { id: 'y5', name: 'Year 5', icon: '🔭', units: Y5 },
    { id: 'y6', name: 'Year 6', icon: '🎓', units: Y6 },
  ];

  // ------------------------------------------------------------------ rules
  const partOf = (slot, opt) => (opt && opt.part) || slot.part;
  const words = (chosen) => new Set(chosen.filter(Boolean).map((c) => c.w));

  function fits(opt, chosen) {
    if (!opt.need) return true;
    const have = words(chosen);
    return opt.need.some((n) => n.split('&').every((x) => have.has(x)));
  }

  // the options to show for slot i, and how many were hidden because they don't fit
  function options(pattern, i, chosen) {
    const slot = pattern.slots[i];
    const before = chosen.slice(0, i);
    const used = slot.unique ? new Set(before.filter(Boolean).map((c) => c.w)) : new Set();
    const own = before.some((c) => c && c.own);
    const shown = slot.opts.filter((op) => (own || fits(op, before)) && !used.has(op.w));
    return { shown, hidden: slot.opts.length - shown.length };
  }

  // is this option accepted here? returns null if fine, or a message explaining why not
  function problem(pattern, i, opt, chosen) {
    const before = chosen.slice(0, i).filter(Boolean);
    const have = words(before);
    for (const r of opt.wrong || []) {
      if (r.if.includes('*') || r.if.some((x) => have.has(x))) return r.msg;
    }
    // numbered instructions must be in order
    if (opt.order) {
      const last = Math.max(0, ...before.map((c) => c.order || 0));
      if (opt.order < last) return 'That step should come earlier. Instructions must be in the right order.';
      if (opt.order > last + 1) return 'Have you missed a step? Think about what needs to happen before this.';
    }
    // bullet points must all be written the same way
    if (opt.style) {
      const other = before.find((c) => c.style && c.style !== opt.style);
      if (other) return other.style === 'lower'
        ? 'Keep your bullet points consistent. The first one starts in lower case with no full stop, so this one should too.'
        : 'Keep your bullet points consistent. The first one starts with a capital letter and ends with a full stop, so this one should too.';
    }
    // singular / plural with auxiliary verbs
    if (opt.num) {
      const n = before.find((c) => c.num && c !== opt);
      if (n && n.num !== opt.num) {
        return n.num === 2
          ? `‘${n.w}’ means more than one, so we use ‘are’ (happening now) or ‘were’ (happening in the past).`
          : `‘${n.w}’ is just one, so we use ‘is’ (happening now) or ‘was’ (happening in the past).`;
      }
    }
    // a or an?
    const prev = before[before.length - 1];
    if (prev && i > 0 && /^(a|an)$/i.test(prev.w) && /^[a-z]/i.test(opt.w)) {
      const vowel = /^[aeiou]/i.test(opt.w) && !/^(uni|use|eu|one)/i.test(opt.w);
      if (/^a$/i.test(prev.w) && vowel) return `We say ‘an’ before a word that starts with a vowel sound: ‘an ${opt.w}’. Go back and choose ‘An’, or choose a different word.`;
      if (/^an$/i.test(prev.w) && !vowel) return `We say ‘a’ before a word that starts with a consonant sound: ‘a ${opt.w}’. Go back and choose ‘A’, or choose a different word.`;
    }
    return null;
  }

  // join the chosen pieces into a sentence (no space before punctuation)
  // join the chosen pieces into a sentence: no space before closing punctuation or after an opening one
  function text(chosen, pattern) {
    const items = chosen.filter(Boolean).map((c) => c.w);
    if (pattern && pattern.layout === 'numbered' && items.length) {
      return items[0] + items.slice(1).map((x, k) => `\n${k + 1}. ${x}.`).join('');
    }
    if (pattern && pattern.layout === 'bullets') {
      const k = items.indexOf(':');
      if (k >= 0) return items.slice(0, k + 1).join(' ').replace(/ :$/, ':') + items.slice(k + 1).map((x) => '\n• ' + x).join('');
    }
    let s = '';
    items.forEach((w, i) => {
      const prev = items[i - 1];
      if (/^[.,!?;:…”)]$/.test(w) || /^’s?$/.test(w)) s += w;
      else if (prev === '“' || prev === '(') s += w;
      else s += (s ? ' ' : '') + w;
    });
    return s;
  }

  // which letters of the full form were missed out in a contraction: [{ t, gone }]
  function missing(short, full) {
    const c = String(short).replace(/[’']/g, '').toLowerCase();
    const out = []; let j = 0;
    for (const ch of String(full)) {
      if (j < c.length && ch.toLowerCase() === c[j]) { out.push({ t: ch, gone: false }); j++; }
      else out.push({ t: ch, gone: ch !== ' ' });
    }
    return j === c.length ? out : [{ t: full, gone: false }];
  }

  function label(part, w) {
    if (part === 'punct' && PUNCT_NAMES[w]) return PUNCT_NAMES[w];
    return (PARTS[part] || {}).name || part;
  }

  // a random sentence that follows the rules (for Spot it and Surprise me)
  function randomBuild(pattern, rand) {
    const r = rand || Math.random;
    for (let tries = 0; tries < 200; tries++) {
      const chosen = [];
      let ok = true;
      for (let i = 0; i < pattern.slots.length; i++) {
        const good = options(pattern, i, chosen).shown.filter((op) => !problem(pattern, i, op, chosen));
        if (!good.length) { ok = false; break; }
        chosen.push(good[Math.floor(r() * good.length)]);
      }
      if (ok) return chosen;
    }
    return null;
  }

  function unit(yearId, unitId) {
    const y = YEARS.find((x) => x.id === yearId);
    return y && y.units ? y.units.find((u) => u.id === unitId) || null : null;
  }

  // ------------------------------------------------------------------ checking a student's own words
  const LIST = (s) => new Set(s.split('|'));
  const CONJC = LIST('and|but|or|so|yet|nor|for');
  const CONJS = LIST('when|if|that|because|although|though|while|whilst|as|since|until|unless|before|after|whereas|whenever|once|whether|as soon as|even though|so that|by the time');
  const RELPRON = LIST('who|which|whose|where|when|that|whom');
  const QWORD = LIST('who|what|where|when|why|how|which|whose');
  const AUX = LIST('am|is|are|was|were|be|been|being|have|has|had|do|does|did|will|would|can|could|shall|should|may|might|must');
  const SPEECH_VERBS = LIST('said|says|asked|asks|whispered|shouted|replied|explained|called|cried|yelled|muttered|answered|added|exclaimed|screamed|sighed|laughed|giggled|demanded|wondered|suggested|announced|begged|ordered|insisted|mumbled|murmured|groaned|complained|snapped|stammered|stuttered|grumbled|hissed|roared|bellowed|gasped|sobbed|pleaded|boasted|joked|agreed|argued|admitted|warned|promised|declared|whimpered|chuckled|enquired|inquired|responded|remarked|commented|told');
  const LINK_WORDS = LIST('however|on the other hand|nevertheless|nonetheless|furthermore|in addition|moreover|additionally|as a result|consequently|therefore|thus|meanwhile|finally|firstly|secondly|thirdly|lastly|in conclusion|despite this|similarly|likewise|for example|for instance|instead|otherwise|besides|later|afterwards|eventually|then|next|in contrast|on the contrary|as well as this|in fact|of course|overall|to sum up|after that|soon');
  const PREPS = LIST('in|on|under|over|near|beside|behind|between|through|across|along|around|at|by|from|into|onto|towards|to|with|without|inside|outside|above|below|beneath|after|before|during|since|until|than|up|down|off|past|against|among|amongst|beyond|within|throughout|upon|like|about|for|of');
  const TIME_RE = /^(yesterday|today|tomorrow|tonight|now|then|later|soon|recently|suddenly|meanwhile|finally|eventually|earlier|every|each|last|next|on|in|at|during|after|before|once|long|many|several|a few|one|two|three|four|five|that|this|the next|the following)\b|\b(ago|earlier|later|before|after|afterwards|day|days|week|weeks|month|months|year|years|morning|night|evening|afternoon|weekend|monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?$/i;
  const FULL = {
    "i'm": 'I am', "i've": 'I have', "i'll": 'I will', "i'd": 'I would', "you're": 'you are', "you've": 'you have', "you'll": 'you will',
    "he's": 'he is', "she's": 'she is', "it's": 'it is', "we're": 'we are', "we've": 'we have', "we'll": 'we will', "they're": 'they are',
    "they've": 'they have', "they'll": 'they will', "that's": 'that is', "there's": 'there is', "what's": 'what is', "who's": 'who is', "let's": 'let us',
    "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not',
    "haven't": 'have not', "hasn't": 'has not', "hadn't": 'had not', "can't": 'cannot', "couldn't": 'could not', "won't": 'will not', "wouldn't": 'would not',
    "shouldn't": 'should not', "mustn't": 'must not', "shan't": 'shall not', "mightn't": 'might not',
  };
  const NOT_CAP = (w) => /^(I|I['’]m|I['’]ve|I['’]ll|I['’]d)$/.test(w);

  /**
   * Check words a student typed for a slot. G is the grammar module (to tag the words in context).
   * Returns { ok, msg, part } – when ok is false, msg says why (and the student can still choose to use it).
   */
  function checkOwn(pattern, i, typed, chosen, G) {
    const slot = pattern.slots[i];
    const part = slot.part;
    let w = String(typed || '').replace(/\s+/g, ' ').trim();
    if (!w) return { ok: false, msg: 'Type something first.' };
    const P = PARTS[part] || {};
    const name = P.name || part;
    const an = (x) => (/^[aeiou]/i.test(x) ? 'an' : 'a');
    const aName = (x) => (/[^s]s$/.test(x) ? x : `${an(x)} ${x}`);   // 'spoken words', not 'a spoken words'
    if (/[.!?;:,]$/.test(w) && part !== 'punct') return { ok: false, msg: 'Leave off the punctuation at the end. It has its own circle in the sentence.' };
    if (/^[“"‘'(]|[”"’')]$/.test(w) && part !== 'punct') return { ok: false, msg: 'Leave out the inverted commas or brackets. They have their own circles.' };
    const lower = w.toLowerCase();
    const before = chosen.slice(0, i).filter(Boolean);
    // tag the words in the context of the sentence so far
    let toks = [];
    try {
      const sofar = text(before, null);
      const ctx = (sofar && !/[.!?:;]$/.test(sofar) ? sofar + ' ' : '') + w;
      const all = G.analyse(ctx).tokens;
      const n = G.analyse(w).tokens.length;
      toks = all.slice(all.length - n);
    } catch (e) { toks = []; }
    const cls = (c) => toks.some((t) => t.cls === c);
    const words = lower.split(' ');
    const one = words.length === 1;

    // capital letters
    if (pattern.layout !== 'bullets' && /[a-z]/i.test(w[0])) {
      const prev = before[before.length - 1];
      const prev2 = before[before.length - 2];
      const starts = !prev || /^[.!?]$/.test(prev.w) || (prev.w === '“' && !(prev2 && prev2.w === ','));
      // is the first word really a name? (check how it is tagged in lower case)
      let name1 = false;
      try {
        const lw = w.split(' ')[0].toLowerCase();
        const lt = G.analyse('the ' + lw).tokens[1];
        name1 = toks[0] && toks[0].cls === 'propernoun' && !(lt && ['verb', 'adjective', 'adverb', 'determiner', 'pronoun', 'preposition', 'conjunction'].includes(lt.cls)) && !SPEECH_VERBS.has(lw) && !CONJS.has(lw) && !CONJC.has(lw);
      } catch (e) { name1 = false; }
      if (starts && /[a-z]/.test(w[0])) return { ok: false, msg: prev && prev.w === '“' ? 'Speech starts with a capital letter.' : 'This starts the sentence, so it needs a capital letter.' };
      if (!starts && /[A-Z]/.test(w[0]) && !name1 && !NOT_CAP(w.split(' ')[0]) && !['propernoun'].includes(part)) {
        return { ok: false, msg: prev && prev.w === '“' ? 'The speech is carrying on in the same sentence, so it doesn’t need a capital letter.' : 'This isn’t the start of the sentence, so it doesn’t need a capital letter (unless it’s a name).' };
      }
    }

    const verbs = toks.filter((t) => t.cls === 'verb');
    const hasSubject = cls('noun') || cls('propernoun') || cls('pronoun');
    let bad = null;
    switch (part) {
      case 'noun': if (!one) bad = 'Just one word here: a noun.'; else if (!cls('noun') && !cls('propernoun')) bad = `‘${w}’ doesn’t look like a noun here. A noun names a person, animal, place or thing.`; break;
      case 'propernoun': if (!/^[A-Z]/.test(w)) bad = 'A proper noun starts with a capital letter.'; break;
      case 'adjective': case 'adverb': case 'pronoun': case 'determiner': {
        // an adjective is easier to recognise in front of a noun
        let isAdj = false;
        if (part === 'adjective' && one) {
          try { isAdj = G.analyse(`the ${lower} thing`).tokens[1].cls === 'adjective'; } catch (e) { isAdj = false; }
          isAdj = isAdj || (/(ous|ful|ic|al|ive|less|able|ible|ish|ant|ent|y|ed|ing)$/.test(lower) && !/ly$/.test(lower) && !cls('verb'));
        }
        if (!one && !(part === 'adverb' && words.length <= 3)) bad = `Just one word here: ${an(name)} ${name}.`;
        else if (!isAdj && !cls(part) && !(part === 'determiner' && /^(the|a|an|my|your|his|her|its|our|their|this|that|these|those|some|every|each|no|few|fewer|less|many|much|several|all|both|one|two|three)$/.test(lower))) bad = `‘${w}’ doesn’t look like ${an(name)} ${name} here. ${P.explain || ''}`;
        break;
      }
      case 'verb':
        if (words.length > 3) bad = 'Just the verb here, please.';
        else if (!cls('verb') && !cls('noun')) bad = `‘${w}’ doesn’t look like a verb. ${P.explain}`;
        else if (/-ing/.test(slot.label || '') && !/ing$/.test(lower)) bad = 'This needs a verb ending in -ing.';
        break;
      case 'aux': if (!AUX.has(lower)) bad = 'An auxiliary verb is a word like is, are, was, were, has, had, did or will.'; break;
      case 'conjc': if (!CONJC.has(lower)) bad = 'A co-ordinating conjunction is one of: and, but, or, so, yet (or nor, for).'; break;
      case 'conjs': if (!CONJS.has(lower)) bad = 'A subordinating conjunction is a word like when, if, because, although, while, until or after.'; break;
      case 'relpron': if (!RELPRON.has(lower)) bad = 'A relative pronoun is one of: who, which, whose, where, when, that.'; break;
      case 'qword': if (!QWORD.has(lower)) bad = 'A question word is one of: who, what, where, when, why, how.'; break;
      case 'starter': if (!/^(what|how)$/.test(lower)) bad = 'In Year 2, an exclamation sentence starts with ‘What’ or ‘How’.'; break;
      case 'fronted': if (!FRONTED_ORDER.some((k) => FRONTED[k].words.some((x) => lower === x.toLowerCase())) && !LINK_WORDS.has(lower) && !PREPS.has(words[0]) && !CONJS.has(words[0]) && !/ly$/.test(words[0]) && !/ing$/.test(words[0]) && !TIME_RE.test(lower)) bad = 'A fronted adverbial tells us when, where, how, how often or how likely, e.g. In the distance, Nervously, Every day, Perhaps.'; break;
      case 'linker': if (!LINK_WORDS.has(lower) && !COHESION_ORDER.some((k) => COHESION[k].words.some((x) => lower === x || lower.startsWith(x + ' '))) && !PREPS.has(words[0])) bad = 'Try a linking word or phrase such as However, Furthermore, As a result or On the other hand.'; break;
      case 'time': if (!TIME_RE.test(lower) && !cls('adverb')) bad = 'Time words tell us when, e.g. yesterday, every day, last week, three years earlier.'; break;
      case 'nounphrase': case 'subject': case 'object':
        if (!hasSubject) bad = `A ${name} needs a noun at its heart, e.g. the shiny robot.`;
        else if (verbs.length && !toks.every((t) => t.cls !== 'verb' || /ing$|ed$/.test(t.text.toLowerCase())) && words.length > 1) bad = `That looks like a whole clause (it has a verb). Here we just need ${aName(name)}: a group of words about a noun.`;
        break;
      case 'prepphrase': if (!PREPS.has(words[0]) && !/^(than|to)$/.test(words[0])) bad = 'A preposition phrase starts with a preposition, e.g. in the park, under the bridge, to school.'; break;
      case 'parenthesis': if (words.length > 12) bad = 'Keep the parenthesis short. It is a little bit of extra information.'; break;
      case 'speech': break;
      case 'contraction': {
        const key = lower.replace(/’/g, "'");
        if (!/['’]/.test(w)) bad = 'A contraction needs an apostrophe where the letters are missing, e.g. we’re, don’t, it’s.';
        else if (!FULL[key]) bad = `I don’t know the contraction ‘${w}’. Check where the apostrophe goes: it replaces the missing letters.`;
        break;
      }
      case 'reporting':
        if (!words.some((x) => SPEECH_VERBS.has(x))) bad = 'A reporting clause needs a verb that tells us how it was said, e.g. said, asked, whispered, shouted.';
        else if (!hasSubject && words.length < 2) bad = 'Say who spoke, e.g. whispered Maya or the captain asked.';
        break;
      case 'mainclause': case 'subclause': case 'relclause': {
        const conjFirst = CONJS.has(words[0]) || CONJS.has(words.slice(0, 2).join(' '));
        const needSubject = part !== 'relclause' && !/end of|rest/.test(slot.label || '');
        if (!verbs.length) bad = `A clause needs a verb. I can’t find one in ‘${w}’.`;
        else if (needSubject && !hasSubject) bad = 'A clause needs a subject (who or what) as well as a verb.';
        else if (part === 'mainclause' && conjFirst && !RELPRON.has(words[0])) bad = `That starts with ‘${words[0]}’, so it is a subordinate clause and can’t stand on its own. Write a main clause here.`;
        break;
      }
      default: break;
    }
    if (bad) return { ok: false, msg: bad };
    // a/an, is/are, tense and bullet-point rules, as for the suggestions
    const own = { w, part: undefined, own: true };
    if (part === 'contraction') {
      const f = FULL[lower.replace(/’/g, "'")];
      if (f) own.full = /^[A-Z]/.test(w) ? f.charAt(0).toUpperCase() + f.slice(1) : f;
    }
    if (/^(is|was)$/i.test(w)) own.num = 1;
    if (/^(are|were)$/i.test(w)) own.num = 2;
    const tensed = before.find((c) => c.tense);
    if (tensed && part === 'verb' && verbs.length) {
      const past = verbs.some((t) => t.tags && (t.tags.has ? t.tags.has('PastTense') : false));
      const present = verbs.some((t) => t.tags && (t.tags.has ? t.tags.has('PresentTense') : false));
      if (tensed.tense === 'past' && present && !past) return { ok: false, msg: `‘${tensed.w}’ tells us this already happened, so the verb needs to be in the past tense.` };
      if (tensed.tense === 'present' && past && !present) return { ok: false, msg: `‘${tensed.w}’ tells us this happens again and again, so the verb needs to be in the present tense.` };
    }
    if (pattern.layout === 'bullets') own.style = /^[A-Z].*\.$/.test(typed.trim()) ? 'sentence' : 'lower';
    const why = problem(pattern, i, own, chosen);
    if (why) return { ok: false, msg: why };
    return { ok: true, msg: `${yayLine()} ‘${w}’ works as ${aName(name)}${P.kid ? ` (${P.kid})` : ''}.`, option: own };
  }

  // ---- skills that appear in more than one year group: each strand lists its units in year order
  const STRANDS = [
    { name: 'Sentences and capital letters', icon: '✏️', units: [['y1', 'sentences1'], ['y1', 'capitals1'], ['y1', 'endmarks1'], ['y2', 'types'], ['y3', 'types3'], ['y4', 'endmarks4']] },
    { name: 'Noun phrases and description', icon: '🔍', units: [['y1', 'articles1'], ['y2', 'enp'], ['y3', 'nounphrases3'], ['y4', 'nounphrases4'], ['y4', 'profiles'], ['y5', 'advnp'], ['y6', 'advnp']] },
    { name: 'Joining clauses', icon: '🔗', units: [['y1', 'and1'], ['y2', 'coord'], ['y2', 'subord'], ['y3', 'joining3'], ['y3', 'although3'], ['y4', 'effect'], ['y5', 'effect'], ['y6', 'effect']] },
    { name: 'Relative clauses', icon: '🔗', units: [['y5', 'relative5'], ['y6', 'relative']] },
    { name: 'Extra information', icon: '🫧', units: [['y5', 'parenthesis5'], ['y6', 'parenthesis']] },
    { name: 'Hyphens', icon: '➖', units: [['y5', 'advnp'], ['y6', 'hyphens6']] },
    { name: 'Commas', icon: '📝', units: [['y2', 'list'], ['y4', 'commas4'], ['y5', 'commas5'], ['y6', 'parenthesis']] },
    { name: 'Verb tenses', icon: '⏰', units: [['y2', 'tense'], ['y2', 'progressive'], ['y3', 'tense3'], ['y3', 'irregular3'], ['y3', 'perfect3'], ['y4', 'verbforms'], ['y4', 'tobe'], ['y5', 'pastperfect5'], ['y6', 'flashback']] },
    { name: 'Adding -ed and -ing', icon: '✏️', units: [['y1', 'endings1'], ['y2', 'tense'], ['y2', 'progressive'], ['y3', 'endings3']] },
    { name: 'Lists', icon: '📝', units: [['y2', 'list'], ['y3', 'lists4'], ['y4', 'lists4'], ['y5', 'lists5'], ['y6', 'lists']] },
    { name: 'Pronouns', icon: '👥', units: [['y2', 'pronouns2'], ['y4', 'pronouns4'], ['y5', 'pronouns'], ['y5', 'viewpoint']] },
    { name: 'Quantifiers', icon: '🔢', units: [['y2', 'quantifiers2'], ['y4', 'quantifiers'], ['y6', 'lessfewer']] },
    { name: 'Comparing', icon: '📏', units: [['y2', 'compare2'], ['y5', 'compare']] },
    { name: 'Sentence openers and adverbials', icon: '🚪', units: [['y1', 'storylang1'], ['y2', 'timeopeners2'], ['y3', 'openers3'], ['y4', 'openings'], ['y5', 'cohesion'], ['y6', 'connectives']] },
    { name: 'Speech', icon: '💬', units: [['y2', 'speech2'], ['y3', 'speech3'], ['y4', 'speech'], ['y5', 'speech'], ['y6', 'direct'], ['y6', 'reported']] },
    { name: 'Story structure and sequencing', icon: '🔢', units: [['y1', 'sequence1'], ['y1', 'captions1'], ['y2', 'sequence2'], ['y3', 'sequence3'], ['y4', 'openings'], ['y5', 'cohesion']] },
    { name: 'Prepositions', icon: '📍', units: [['y1', 'prepositions'], ['y2', 'prepositions'], ['y3', 'prepositions3']] },
    { name: 'Homophones', icon: '👂', units: [['y2', 'homophones2'], ['y3', 'homophones3'], ['y4', 'homophones4'], ['y5', 'homophones5'], ['y6', 'homophones6']] },
    { name: 'Prefixes and suffixes', icon: '🧩', units: [['y2', 'affixes2'], ['y2', 'suffixes2'], ['y3', 'affixes3'], ['y3', 'prefixes3'], ['y4', 'affixes4'], ['y5', 'affixes5'], ['y6', 'affixes6']] },
    { name: 'Shades of meaning', icon: '🎨', units: [['y3', 'synonyms3'], ['y4', 'shades4'], ['y5', 'shades5'], ['y6', 'synonyms6']] },
    { name: 'Spelling rules and exceptions', icon: '🔍', units: [['y4', 'rules4'], ['y5', 'exceptions5'], ['y6', 'exceptions6']] },
    { name: 'Linking paragraphs', icon: '🔗', units: [['y4', 'paralinks4'], ['y5', 'cohesion'], ['y6', 'connectives']] },
    { name: 'Word families', icon: '👪', units: [['y3', 'families3'], ['y4', 'families4']] },
    { name: 'Characters’ opinions', icon: '💬', units: [['y4', 'opinions'], ['y5', 'characterviews5']] },
    { name: 'Semi-colons and colons', icon: '📝', units: [['y5', 'colons5'], ['y6', 'colons']] },
    { name: 'Same letters, different sounds', icon: '👂', units: [['y4', 'strings4'], ['y5', 'strings5']] },
    { name: 'Plurals', icon: '🐱', units: [['y1', 'plurals1'], ['y2', 'plurals2'], ['y4', 'plurals4']] },
    { name: 'Apostrophes', icon: '❜', units: [['y2', 'contractions2'], ['y2', 'possession2'], ['y3', 'contractions3'], ['y4', 'possession4'], ['y5', 'apostrophes']] },
    { name: 'Playscripts', icon: '🎭', units: [['y3', 'playscript'], ['y4', 'playscript']] },
  ];
  const strandsFor = (yearId, unitId) => STRANDS.filter((s) => s.units.some(([y, u]) => y === yearId && u === unitId));

  return { nopeLine, yayLine, PARTS, PUNCT_NAMES, KEY_GROUPS, YEARS, options, problem, fits, text, label, partOf, randomBuild, unit, checkOwn, missing, MODAL_SCALE, COHESION, COHESION_ORDER, cohesionExample, MATS, SPELLING, STRANDS, strandsFor };
});
