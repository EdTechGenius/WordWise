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

  // ------------------------------------------------------------------ the key
  // shape: the CSS shape class. group: where it sits in the key.
  const PARTS = {
    noun: {
      name: 'noun', kid: 'naming word', group: 'words', shape: 'rect', colour: 'noun',
      shapeName: 'square box', shapeWhy: 'Nouns are solid things – like a box you could hold.',
      explain: 'A noun names a person, animal, place, thing or idea.',
      example: [['The', 'determiner'], ['dog', 'noun'], ['chased', 'verb'], ['the', 'determiner'], ['ball', 'noun'], ['.', 'punct']],
      test: 'Can you put ‘the’ or ‘a’ in front of it?',
    },
    propernoun: {
      name: 'proper noun', kid: 'special name', group: 'words', shape: 'double', colour: 'propernoun',
      shapeName: 'box with a double line', shapeWhy: 'A proper noun is a noun with a special name, so it gets an extra line.',
      explain: 'A proper noun is the name of a particular person, place, day or month. It always starts with a capital letter.',
      example: [['Ben', 'propernoun'], ['lives', 'verb'], ['in', 'preposition'], ['London', 'propernoun'], ['.', 'punct']],
      test: 'Is it someone’s or something’s own name? Does it need a capital letter?',
    },
    pronoun: {
      name: 'pronoun', kid: 'stand-in word', group: 'words', shape: 'pill', colour: 'pronoun',
      shapeName: 'rounded pill', shapeWhy: 'A pronoun takes the place of a noun, like a pill-shaped stand-in.',
      explain: 'A pronoun stands in for a noun so we don’t have to keep repeating it, e.g. I, you, he, she, it, we, they.',
      example: [['Mia', 'propernoun'], ['smiled', 'verb'], ['because', 'conjs'], ['she', 'pronoun'], ['was', 'verb'], ['happy', 'adjective'], ['.', 'punct']],
      test: 'Could you swap it for a name or a noun?',
    },
    determiner: {
      name: 'determiner', kid: 'pointer word', group: 'words', shape: 'tab', colour: 'determiner',
      shapeName: 'box with cut corners', shapeWhy: 'A determiner sits in front of a noun, like a label tab on a folder.',
      explain: 'A determiner comes before a noun and tells us which one or how many, e.g. the, a, an, my, some, two.',
      example: [['A', 'determiner'], ['cat', 'noun'], ['ate', 'verb'], ['my', 'determiner'], ['sandwich', 'noun'], ['.', 'punct']],
      test: 'Does it come just before a noun (or before an adjective and a noun)?',
    },
    adjective: {
      name: 'adjective', kid: 'describing word', group: 'words', shape: 'leaf', colour: 'adjective',
      shapeName: 'leaf shape', shapeWhy: 'Adjectives decorate nouns, like leaves on a tree.',
      explain: 'An adjective describes a noun: what it looks, sounds, feels or seems like.',
      example: [['The', 'determiner'], ['fluffy', 'adjective'], ['kitten', 'noun'], ['slept', 'verb'], ['.', 'punct']],
      test: 'Does it tell you more about a noun? Can you put ‘very’ in front of it?',
    },
    verb: {
      name: 'verb', kid: 'doing or being word', group: 'words', shape: 'arrow', colour: 'verb',
      shapeName: 'arrow', shapeWhy: 'Verbs are action words – the arrow moves the sentence forward.',
      explain: 'A verb is a doing or being word. Every sentence needs one. A command starts with a verb (sometimes called a ‘bossy verb’).',
      example: [['The', 'determiner'], ['frog', 'noun'], ['jumped', 'verb'], ['.', 'punct']],
      test: 'Can you put ‘I’, ‘he’ or ‘they’ in front of it? Can you change it to the past or present?',
    },
    aux: {
      name: 'helping verb', kid: 'helper for the main verb', group: 'words', shape: 'notch', colour: 'verb',
      shapeName: 'arrow with a notch', shapeWhy: 'A helping verb is a small arrow that pushes the main verb along.',
      explain: 'A helping verb works with the main verb, e.g. is, are, was, were, did, does. ‘Was running’ and ‘is singing’ use helping verbs.',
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
      name: 'preposition', kid: 'position word', group: 'words', shape: 'banner', colour: 'preposition',
      shapeName: 'banner with notched ends', shapeWhy: 'Prepositions show position – where things are in relation to each other.',
      explain: 'A preposition shows where something is or when something happens, e.g. in, on, under, near, before, after.',
      example: [['The', 'determiner'], ['cat', 'noun'], ['hid', 'verb'], ['under', 'preposition'], ['the', 'determiner'], ['bed', 'noun'], ['.', 'punct']],
      test: 'Does it tell you where or when, before a noun?',
    },
    conjc: {
      name: 'co-ordinating conjunction', kid: 'joining word (and, but, or)', group: 'words', shape: 'para', colour: 'conjunction',
      shapeName: 'slanted box', shapeWhy: 'It is a bridge that joins two equal ideas side by side.',
      explain: 'A co-ordinating conjunction joins two words, phrases or main clauses that are equally important: and, but, or.',
      example: [['I', 'pronoun'], ['like', 'verb'], ['cats', 'noun'], ['but', 'conjc'], ['I', 'pronoun'], ['love', 'verb'], ['dogs', 'noun'], ['.', 'punct']],
      test: 'Is it ‘and’, ‘but’ or ‘or’, joining two ideas?',
    },
    conjs: {
      name: 'subordinating conjunction', kid: 'joining word (when, if, that, because)', group: 'words', shape: 'trap', colour: 'conjunction',
      shapeName: 'box with a wide base', shapeWhy: 'It starts an extra part of the sentence that leans on the main clause.',
      explain: 'A subordinating conjunction starts a subordinate clause – an extra part of the sentence that gives more information, e.g. when, if, that, because.',
      example: [['We', 'pronoun'], ['stayed', 'verb'], ['inside', 'adverb'], ['because', 'conjs'], ['it', 'pronoun'], ['rained', 'verb'], ['.', 'punct']],
      test: 'Does it start a part of the sentence that could not make sense on its own?',
    },
    qword: {
      name: 'question word', kid: 'asking word', group: 'words', shape: 'arch', colour: 'interjection',
      shapeName: 'arch', shapeWhy: 'Question words open a question, like a doorway.',
      explain: 'Question words start questions: who, what, where, when, why, how.',
      example: [['Where', 'qword'], ['did', 'aux'], ['the', 'determiner'], ['cat', 'noun'], ['hide', 'verb'], ['?', 'punct']],
      test: 'Does the sentence ask something and end with a question mark?',
    },
    starter: {
      name: 'exclamation starter', kid: 'What… ! or How… !', group: 'words', shape: 'arch', colour: 'adverb',
      shapeName: 'arch', shapeWhy: 'It opens the sentence, like a doorway – just like a question word, but this sentence shows surprise instead of asking.',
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
      explain: 'A noun phrase is a group of words built around a noun, e.g. a hat, some boots, the tiny mouse in the barn. An expanded noun phrase adds describing words.',
      example: [['I', 'pronoun'], ['packed', 'verb'], ['a warm hat', 'nounphrase'], ['.', 'punct']],
      test: 'Is there a noun at the heart of the group of words?',
    },
    prepphrase: {
      name: 'preposition phrase', kid: 'where or when – extra detail', group: 'groups', shape: 'phrase', colour: 'preposition',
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
    punct: {
      name: 'punctuation', kid: 'helps us read', group: 'punct', shape: 'circle', colour: 'punct',
      shapeName: 'circle', shapeWhy: 'Punctuation marks are small, so they sit in a circle.',
      explain: 'Punctuation helps the reader. A full stop ends a statement, a question mark ends a question, an exclamation mark ends an exclamation, and commas separate items in a list.',
      example: [['Stop', 'verb'], ['!', 'punct']],
      test: 'Is it a mark rather than a word?',
    },
  };
  const PUNCT_NAMES = { '.': 'full stop', '?': 'question mark', '!': 'exclamation mark', ',': 'comma' };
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
        note: `‘${present}’ is in the present tense – it happens now, or again and again.`,
        wrong: [{ if: PAST, msg: `This already happened, so the verb needs to be in the past tense: ‘${past}’.` }],
      }),
      o(past, {
        need, tense: 'past',
        note: /ed$/.test(past) ? `‘${past}’ is in the past tense – it has already happened. Lots of past tense verbs end in -ed.`
          : `‘${past}’ is in the past tense – it has already happened. Some verbs change completely in the past: ${present} → ${past}.`,
        wrong: [{ if: PRESENT, msg: `This happens again and again, so the verb needs to be in the present tense: ‘${present}’.` }],
      }),
    ];
  }

  // ------------------------------------------------------------------ Year 2 units
  const Y2 = [
    {
      id: 'types', title: 'Statements, questions, exclamations and commands', short: 'Sentence types', icon: '❓',
      teach: [
        'A <strong>statement</strong> tells you something. It ends with a full stop.',
        'A <strong>question</strong> asks something. It often starts with a question word or a helping verb, and ends with a question mark.',
        'An <strong>exclamation</strong> shows surprise or strong feeling. In Year 2 it starts with ‘What’ or ‘How’, has a verb, and ends with an exclamation mark.',
        'A <strong>command</strong> tells someone to do something. It starts with a command verb (a ‘bossy verb’) and ends with a full stop – or an exclamation mark if it is urgent.',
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
            { part: 'punct', opts: punct(['!'], 'This sentence starts with ‘How’ and shows surprise, so it is an exclamation. An exclamation ends with an exclamation mark.', { '?': 'It starts with ‘How’, but it isn’t asking anything – it shows surprise. So it is an exclamation and needs an exclamation mark.' }) },
          ],
        },
        {
          id: 'command', name: 'Command', blurb: 'A command tells someone to do something. It starts with a command verb.',
          slots: [
            { part: 'verb', label: 'command verb', opts: each(['Close', 'Open', 'Wash', 'Tidy', 'Feed']) },
            { part: 'determiner', opts: each(['the', 'your']) },
            { part: 'noun', opts: [o('door', { emoji: '🚪', need: ['Close', 'Open'] }), o('window', { emoji: '🪟', need: ['Close', 'Open'] }), o('hands', { emoji: '🙌', need: ['Wash&your'] }), o('dishes', { emoji: '🍽️', need: ['Wash'] }), o('toys', { emoji: '🧸', need: ['Tidy'] }), o('fish', { emoji: '🐟', need: ['Feed'] })] },
            { part: 'adverb', opts: each(['quietly', 'carefully', 'now', 'gently']) },
            { part: 'punct', opts: punct(['.', '!'], 'A command ends with a full stop.', { '!': 'A command can end with an exclamation mark if it is urgent or said strongly.', '?': 'A command tells someone what to do – it isn’t asking. It ends with a full stop, or an exclamation mark if it is urgent.' }) },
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
        'Remember: use <strong>an</strong> before a word that starts with a vowel sound – <em>an enormous dragon</em>.',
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
      id: 'coord', title: 'Co-ordinating conjunctions (and, or, but)', short: 'and, or, but', icon: '🔗',
      teach: [
        'A <strong>co-ordinating conjunction</strong> joins two main clauses to make one longer sentence.',
        '<strong>and</strong> adds another idea that goes with the first one.',
        '<strong>but</strong> shows a contrast – the second idea is different or surprising.',
        '<strong>or</strong> gives a choice.',
        'Both clauses make sense on their own – they are both main clauses.',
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
      id: 'subord', title: 'Subordinating conjunctions (when, if, that, because)', short: 'when, if, that, because', icon: '🪝',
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
              o('if', { need: ['We will go to the beach', 'The dog barks'], note: '‘if’ tells us what might happen – something that depends on something else.' }),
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
              o('.', { wrong: [{ if: ['*'], msg: 'The sentence isn’t finished yet! When a sentence starts with when, if or because, we use a comma before the main clause.' }] })] },
            { part: 'mainclause', opts: [o('we lined up', { need: ['the bell rang'] }), o('we built a snowman', { need: ['it snowed'] }), o('we will play inside', { need: ['it rains'] }), o('you should go to bed', { need: ['you are tired'] }), o('I wore my hat', { need: ['it was cold'] }), o('we ran to school', { need: ['we were late'] })] },
            { part: 'punct', opts: punct(['.'], 'This sentence tells us something, so it ends with a full stop.') },
          ],
        },
      ],
    },
    {
      id: 'tense', title: 'Past and present tense', short: 'Past and present tense', icon: '⏰',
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
            { part: 'prepphrase', label: 'what or where', opts: [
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
      id: 'progressive', title: 'Progressive verb forms', short: 'Progressive verbs (-ing)', icon: '🔄',
      teach: [
        'The <strong>progressive</strong> form shows an action that is (or was) going on for a while.',
        'It uses a <strong>helping verb</strong> + a verb ending in <strong>-ing</strong>.',
        '<strong>Present progressive:</strong> is / are + -ing – <em>The dog is barking.</em> (happening now)',
        '<strong>Past progressive:</strong> was / were + -ing – <em>The birds were singing.</em> (was happening in the past)',
        'Use <em>is</em> and <em>was</em> for one; <em>are</em> and <em>were</em> for more than one.',
      ],
      patterns: [
        {
          id: 'prog', name: 'Helping verb + -ing verb', blurb: 'The helping verb and the -ing verb work together.',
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

  const YEARS = [
    { id: 'ey', name: 'Early Years', icon: '🌱', units: null },
    { id: 'y1', name: 'Year 1', icon: '🐣', units: null },
    { id: 'y2', name: 'Year 2', icon: '🚀', units: Y2 },
    { id: 'y3', name: 'Year 3', icon: '⭐', units: null },
    { id: 'y4', name: 'Year 4', icon: '🌍', units: null },
    { id: 'y5', name: 'Year 5', icon: '🔭', units: null },
    { id: 'y6', name: 'Year 6', icon: '🎓', units: null },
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
    const shown = slot.opts.filter((op) => fits(op, before) && !used.has(op.w));
    return { shown, hidden: slot.opts.length - shown.length };
  }

  // is this option accepted here? returns null if fine, or a message explaining why not
  function problem(pattern, i, opt, chosen) {
    const before = chosen.slice(0, i).filter(Boolean);
    const have = words(before);
    for (const r of opt.wrong || []) {
      if (r.if.includes('*') || r.if.some((x) => have.has(x))) return r.msg;
    }
    // singular / plural with helping verbs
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
  function text(chosen) {
    let s = '';
    chosen.filter(Boolean).forEach((c) => {
      if (/^[.,!?]$/.test(c.w)) s += c.w;
      else s += (s ? ' ' : '') + c.w;
    });
    return s;
  }

  // the name of a part, using the punctuation mark's own name where it helps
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

  return { PARTS, PUNCT_NAMES, KEY_GROUPS, YEARS, options, problem, fits, text, label, partOf, randomBuild, unit };
});
