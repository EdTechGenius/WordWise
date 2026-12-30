/*
 * punctuation.js — finds every punctuation mark and capital letter in a text
 * and explains, in child-friendly language, what each one is and WHY it is
 * used in that place. Uses Cambridge Primary English terms (inverted commas,
 * fronted adverbial, subordinate clause, parenthesis…).
 *
 *   Punctuation.analyse(text, Grammar) ->
 *     { marks: [{ start, end, text, type, reason, sentence }], checks: [...], sentences: [...] }
 *
 * Works in the browser (window.Punctuation) and in Node for testing.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Punctuation = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ----------------------------------------------------------------- what each mark is for
  const TYPES = {
    fullstop: {
      name: 'Full stop', symbol: '.', colour: '#1864AB', soft: '#E7F5FF',
      what: 'A full stop shows the end of a sentence that is a statement or a command.',
      example: 'The bus was late. Put your coat on.',
    },
    question: {
      name: 'Question mark', symbol: '?', colour: '#7048E8', soft: '#F3F0FF',
      what: 'A question mark goes at the end of a sentence that asks a question.',
      example: 'Where did you put my book?',
    },
    exclamation: {
      name: 'Exclamation mark', symbol: '!', colour: '#C92A2A', soft: '#FFF5F5',
      what: 'An exclamation mark shows strong feeling (such as surprise, excitement, anger or fear), or that something is said loudly. It can also end a strong command.',
      example: 'What a fantastic goal! Stop right there!',
    },
    comma: {
      name: 'Comma', symbol: ',', colour: '#237032', soft: '#EBFBEE',
      what: 'A comma separates parts of a sentence to make the meaning clear. It often shows where to take a short pause.',
      example: 'After lunch, we played football, tennis and rounders.',
    },
    apostrophe: {
      name: 'Apostrophe', symbol: '’', colour: '#A61E4D', soft: '#FFF0F6',
      what: 'An apostrophe has two jobs: it shows where letters are missing in a contraction (do not → don’t), or it shows that something belongs to someone (the dog’s bone).',
      example: 'I can’t find Sam’s coat.',
    },
    speech: {
      name: 'Inverted commas', symbol: '“ ”', colour: '#5F3DC4', soft: '#F3F0FF',
      what: 'Inverted commas (also called speech marks) go around the exact words that someone says. This is called direct speech.',
      example: '“Hurry up!” shouted Mum.',
    },
    hyphen: {
      name: 'Hyphen', symbol: '-', colour: '#495057', soft: '#F1F3F5',
      what: 'A hyphen joins words or parts of words together to make one word or one idea.',
      example: 'a well-known author, twenty-one, sugar-free',
    },
    dash: {
      name: 'Dash', symbol: '–', colour: '#E8590C', soft: '#FFF4E6',
      what: 'A dash adds an extra thought, a dramatic pause, or (in a pair) extra information in the middle of a sentence. It is longer than a hyphen and has a space on each side.',
      example: 'The door creaked open – nobody was there.',
    },
    colon: {
      name: 'Colon', symbol: ':', colour: '#0B7285', soft: '#E3FAFC',
      what: 'A colon introduces something: a list, an explanation, or more detail about what came just before it.',
      example: 'You will need three things: a pencil, a ruler and a rubber.',
    },
    semicolon: {
      name: 'Semi-colon', symbol: ';', colour: '#087F5B', soft: '#E6FCF5',
      what: 'A semi-colon joins two main clauses that are closely linked. Each part could be a sentence on its own. It can also separate long items in a list.',
      example: 'Some people love football; others can’t stand it.',
    },
    brackets: {
      name: 'Brackets', symbol: '( )', colour: '#5C940D', soft: '#F4FCE3',
      what: 'Brackets go around extra information (this is called parenthesis). The sentence still makes sense if you take the words in the brackets away.',
      example: 'Mount Everest (the world’s highest mountain) is in Nepal.',
    },
    ellipsis: {
      name: 'Ellipsis', symbol: '…', colour: '#862E9C', soft: '#F8F0FC',
      what: 'An ellipsis is three dots in a row. It shows a pause, a sentence that trails off, or that something has been left out. Writers use it to build suspense.',
      example: 'Slowly, the handle began to turn…',
    },
    bullet: {
      name: 'Bullet point', symbol: '•', colour: '#495057', soft: '#F1F3F5',
      what: 'Bullet points set out a list of separate points, one on each line, so they are quick to read.',
      example: '• Bring a packed lunch  • Wear sensible shoes',
    },
    other: {
      name: 'Symbol', symbol: '/', colour: '#495057', soft: '#F1F3F5',
      what: 'This symbol is not a punctuation mark you need to use often in your writing.',
      example: '',
    },
    capital: {
      name: 'Capital letter', symbol: 'A', colour: '#C2410C', soft: '#FFF4E6',
      what: 'Capital letters are used at the start of a sentence, for the pronoun ‘I’, and at the start of proper nouns: the names of particular people, places, days, months and titles.',
      example: 'On Monday, Priya and I visited London.',
    },
  };
  const ORDER = ['capital', 'fullstop', 'question', 'exclamation', 'comma', 'apostrophe', 'speech', 'colon', 'semicolon', 'dash', 'hyphen', 'brackets', 'ellipsis', 'bullet', 'other'];

  // ----------------------------------------------------------------- word lists
  const set = (s) => new Set(s.split(/\s+/).filter(Boolean));
  const ABBREVIATIONS = set('mr mrs ms dr st prof rev mt jr sr vs etc eg ie approx no fig');
  const SPEECH_VERBS = set('said says say asked asks ask shouted shouts shout cried cries yelled yells whispered whispers replied replies answered answers called calls screamed screams muttered mutters mumbled mumbles exclaimed exclaims added adds began begins continued explained explains laughed giggled sighed snapped bellowed roared growled groaned moaned wailed sobbed gasped stammered stuttered murmured insisted demanded begged pleaded warned announced declared suggested wondered thought told shrieked hissed called');
  const QUESTION_WORDS = set('who what where when why how which whose whom');
  const QUESTION_STARTERS = set('do does did is are was were am can could will would shall should may might must have has had');
  const SUBORDINATING = set('when while whilst if because although though as since until till unless after before once whenever wherever whereas');
  const COORDINATING = set('and but or so yet nor for');
  const RELATIVE = set('who which whose where whom');
  const INTERJECTIONS = set('oh ah wow hey ouch oops yes no well phew hooray hurray gosh yikes eek alas er um hmm ooh aha shh');
  const ADVERBIAL_STARTERS = set('after before during at in on under over above below behind beside near outside inside across through without with while since until by later suddenly finally eventually meanwhile however therefore furthermore moreover then next first firstly secondly lastly afterwards soon yesterday today tomorrow tonight once one every each that this last early late slowly quickly carefully quietly silently gently luckily sadly unfortunately fortunately in out from as far deep high far');
  const TIME_NOUNS = set('morning evening night day afternoon week month year time moment minute hour summer winter spring autumn weekend');
  const CONTRACTIONS = {
    "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "can't": 'cannot', "couldn't": 'could not',
    "won't": 'will not', "wouldn't": 'would not', "shouldn't": 'should not', "isn't": 'is not', "aren't": 'are not',
    "wasn't": 'was not', "weren't": 'were not', "haven't": 'have not', "hasn't": 'has not', "hadn't": 'had not',
    "mustn't": 'must not', "needn't": 'need not', "shan't": 'shall not', "mightn't": 'might not',
    "i'm": 'I am', "i've": 'I have', "i'll": 'I will', "i'd": 'I would (or I had)', "you're": 'you are', "you've": 'you have',
    "you'll": 'you will', "you'd": 'you would (or you had)', "we're": 'we are', "we've": 'we have', "we'll": 'we will',
    "we'd": 'we would (or we had)', "they're": 'they are', "they've": 'they have', "they'll": 'they will',
    "they'd": 'they would (or they had)', "he's": 'he is (or he has)', "she's": 'she is (or she has)', "it's": 'it is (or it has)',
    "he'll": 'he will', "she'll": 'she will', "it'll": 'it will', "he'd": 'he would (or he had)', "she'd": 'she would (or she had)',
    "that's": 'that is', "there's": 'there is', "here's": 'here is', "what's": 'what is', "who's": 'who is', "where's": 'where is',
    "how's": 'how is', "let's": 'let us', "o'clock": 'of the clock', "y'all": 'you all', "ma'am": 'madam',
    "could've": 'could have', "would've": 'would have', "should've": 'should have', "might've": 'might have', "must've": 'must have',
  };
  const DAYS_MONTHS = set('monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december');

  const isLetter = (c) => /[A-Za-z]/.test(c || '');
  const isUpper = (c) => /[A-Z]/.test(c || '');
  const isDigit = (c) => /[0-9]/.test(c || '');
  const isSpace = (c) => /\s/.test(c || '');
  const OPEN_Q = '“‘"\'';
  const QUOTE_CHARS = '“”‘’"\'';
  const q = (s) => `‘${s}’`;

  // ----------------------------------------------------------------- sentences
  /** Split text into sentences, keeping character positions. Handles Mr., 3.5, Hello!" etc. */
  function sentences(text) {
    const out = [];
    let start = 0;
    const push = (end) => {
      const raw = text.slice(start, end);
      if (raw.trim()) {
        const lead = raw.length - raw.trimStart().length;
        out.push({ start: start + lead, end: start + raw.trimEnd().length, text: raw.trim() });
      }
      start = end;
    };
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '\n') { push(i); start = i + 1; continue; }
      if (!/[.!?…]/.test(c)) continue;
      // run of terminators: "?!", "...", "…"
      let j = i;
      while (j + 1 < text.length && /[.!?…]/.test(text[j + 1])) j++;
      // closing quotes / brackets after the terminator belong to the sentence
      let k = j;
      while (k + 1 < text.length && /[”’"')\]]/.test(text[k + 1])) k++;
      const after = text.slice(k + 1);
      const word = (text.slice(0, i).match(/([A-Za-z]+)$/) || [])[1] || '';
      if (c === '.' && j === i) {
        if (isDigit(text[i - 1]) && isDigit(text[i + 1])) { i = j; continue; }                   // 3.5
        const abbr = ABBREVIATIONS.has(word.toLowerCase()) || (word.length === 1 && isUpper(word));
        if (abbr && /^\s+[A-Za-z]/.test(after)) { i = j; continue; }                            // Mr. Tims, J. K. Rowling
      }
      const eg = /\b[a-z]\.[a-z]$/i.test(text.slice(Math.max(0, i - 3), i));               // e.g. / i.e.
      if (!after.length || /^\s*$/.test(after) || /^\s+["“‘'(]*[A-Z0-9]/.test(after) || /^\n/.test(after) ||
          (/^\s+[a-z]/.test(after) && !eg && c !== '…' && !(c === '.' && j > i) && k === j)) {   // "Help!" she cried. – the reporting clause stays in the sentence
        push(k + 1);
        i = k;
      } else {
        i = k;
      }
    }
    push(text.length);
    return out;
  }

  // ----------------------------------------------------------------- the analysis
  function analyse(text, G) {
    const t = String(text || '').replace(/\r\n?/g, '\n');
    const sents = sentences(t);
    const sentOf = (pos) => { for (let i = 0; i < sents.length; i++) if (pos >= sents[i].start && pos < sents[i].end + 1) return i; return -1; };
    const marks = [];
    const checks = [];
    // word-class information for the whole text (for proper nouns, adjectives, verbs…)
    let tokens = [];
    try { tokens = G ? tokenPositions(t, G) : []; } catch (e) { tokens = []; }
    const tokAt = (pos) => tokens.find((x) => pos >= x.start && pos < x.end);

    // inverted commas: work out which quote marks open and close speech
    const quoteRole = quoteRoles(t);

    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      const si = sentOf(i);
      const S = sents[si] || { start: 0, end: t.length, text: t };
      const add = (len, type, reason, extra) => {
        marks.push(Object.assign({ start: i, end: i + len, text: t.slice(i, i + len), type, reason, sentence: si }, extra || {}));
        i += len - 1;
      };

      // bullet points at the start of a line
      if (/[•*-]/.test(c) && (i === 0 || t[i - 1] === '\n') && isSpace(t[i + 1])) {
        add(1, 'bullet', 'This line starts with a bullet point, so it is one item in a list of points.');
        continue;
      }
      // ellipsis
      if (c === '…' || t.startsWith('...', i)) {
        const len = c === '…' ? 1 : 3;
        const rest = t.slice(i + len);
        const atEnd = /^["”’']?\s*($|\n)/.test(rest) || /^\s+[A-Z“"]/.test(rest);
        const repeated = /…|\.\.\./.test(S.text.replace(t.slice(i, i + len), ''));
        add(len, 'ellipsis', repeated
          ? 'The ellipses slow the reader down and make each part feel separate, like a pause between sounds or thoughts.'
          : atEnd
            ? 'It comes at the end, so the sentence trails off. This builds suspense and makes the reader wonder what happens next.'
            : 'It shows a pause in the middle of the sentence, as if the speaker or writer is hesitating or building tension.');
        continue;
      }
      if (c === '.') {
        if (isDigit(t[i - 1]) && isDigit(t[i + 1])) { add(1, 'other', 'This dot is a decimal point in a number, not a full stop.'); continue; }
        const word = (t.slice(0, i).match(/([A-Za-z]+)$/) || [])[1] || '';
        const isEnd = S.end > 0 && (i >= S.end - 1 || /^["”’')\]]*$/.test(t.slice(i + 1, S.end)));
        if (!isEnd && (ABBREVIATIONS.has(word.toLowerCase()) || (word.length === 1 && isUpper(word)))) {
          add(1, 'fullstop', `Here the full stop shows that ${q(word + '.')} is a shortened word (an abbreviation), so it does not end the sentence.`);
          continue;
        }
        add(1, 'fullstop', fullStopReason(S, t, i, quoteRole), { inSpeech: insideSpeech(i, quoteRole) });
        continue;
      }
      if (c === '?') {
        if (t[i + 1] === '?' || t[i + 1] === '!') checks.push({ start: i, end: i + 2, message: 'Use just one end mark: one question mark is enough.' });
        add(1, 'question', questionReason(S, t, i, quoteRole), { inSpeech: insideSpeech(i, quoteRole) });
        continue;
      }
      if (c === '!') {
        if (t[i + 1] === '!') checks.push({ start: i, end: i + 2, message: 'One exclamation mark is enough, especially in non-fiction and formal writing.' });
        add(1, 'exclamation', exclamationReason(S, t, i, quoteRole, tokAt), { inSpeech: insideSpeech(i, quoteRole) });
        continue;
      }
      if (c === ',') {
        if (isDigit(t[i - 1]) && isDigit(t[i + 1])) { add(1, 'comma', 'This comma separates the thousands in a big number, so it is easier to read.'); continue; }
        add(1, 'comma', commaReason(S, t, i, quoteRole, tokAt, tokens));
        continue;
      }
      if (QUOTE_CHARS.includes(c)) {
        const role = quoteRole.get(i);
        if (role === 'open' || role === 'close') {
          add(1, 'speech', speechReason(role, t, i, quoteRole));
          continue;
        }
        if (isLetter(t[i - 1]) && (isLetter(t[i + 1]) || /s/i.test(t[i - 1]))) {
          add(1, 'apostrophe', apostropheReason(t, i, tokAt));
          continue;
        }
        continue;
      }
      if (c === '-' && isLetter(t[i - 1]) && isLetter(t[i + 1])) {
        const word = (t.slice(0, i).match(/([A-Za-z]+)$/) || [])[1] + '-' + (t.slice(i + 1).match(/^([A-Za-z]+)/) || [])[1];
        add(1, 'hyphen', /^(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-/i.test(word)
          ? `It joins two number words to make one number: ${q(word)}.`
          : `It joins two words to make one word with one meaning: ${q(word)}. This is called a compound word.`);
        continue;
      }
      if (c === '–' || c === '—' || (c === '-' && isSpace(t[i - 1]) && isSpace(t[i + 1]))) {
        add(1, 'dash', dashReason(S, t, i));
        continue;
      }
      if (c === ':') {
        if (isDigit(t[i - 1]) && isDigit(t[i + 1])) { add(1, 'other', 'This colon separates the hours from the minutes in a time.'); continue; }
        const after = t.slice(i + 1, S.end);
        const list = (after.match(/,/g) || []).length >= 1 && /\b(and|or)\b/.test(after) && after.split(',').every((p) => p.trim().split(/\s+/).length <= 5);
        add(1, 'colon', list
          ? 'It introduces a list. The items of the list come after the colon.'
          : `It introduces more detail or an explanation about what came before it: ${q(trimWords(t.slice(S.start, i), -6))} → ${q(trimWords(after, 7))}.`);
        continue;
      }
      if (c === ';') {
        const before = t.slice(S.start, i);
        const after = t.slice(i + 1, S.end);
        const clause = (s) => G ? hasVerb(s, G) : s.trim().split(/\s+/).length >= 3;
        add(1, 'semicolon', clause(before) && clause(after)
          ? `It joins two main clauses that are closely linked. Each part could be a sentence on its own, but the semi-colon shows they belong together: ${q(trimWords(before, -5))} ; ${q(trimWords(after, 5))}.`
          : 'It separates longer items in a list, where commas alone might be confusing.');
        continue;
      }
      if (c === '(' || c === ')') {
        const open = c === '(';
        let inside = '';
        if (open) { const close = t.indexOf(')', i); inside = close > 0 ? t.slice(i + 1, close) : ''; }
        add(1, 'brackets', open
          ? `This bracket opens some extra information${inside ? ` (${q(trimWords(inside, 8))})` : ''}. The sentence would still make sense without it.`
          : 'This bracket closes the extra information. Brackets always come in pairs.');
        continue;
      }
      if (c === '/' || c === '&') {
        add(1, 'other', c === '/' ? 'A slash often means ‘or’ (yes/no). In your own sentences it is usually better to write the word.' : 'The ampersand (&) means ‘and’. In your own writing, write the word ‘and’.');
        continue;
      }
    }

    // capital letters
    capitals(t, sents, quoteRole, tokAt).forEach((m) => marks.push(m));
    // things to check
    checks.push(...findChecks(t, sents, quoteRole));
    marks.sort((a, b) => a.start - b.start);
    return { text: t, marks, checks, sentences: sents };
  }

  // ----------------------------------------------------------------- reasons
  function sentenceKind(sentText) {
    const s = stripQuotes(sentText).trim();
    const w = (s.match(/[A-Za-z’']+/g) || []).map((x) => x.toLowerCase());
    if (/\?\W*$/.test(s)) return 'question';
    if (/!\W*$/.test(s)) return 'exclamation';
    if (!w.length) return 'statement';
    if (w[0] === 'please' || /^(let's|don't|do not|never)$/.test(w[0])) return 'command';
    return 'statement';
  }
  function stripQuotes(s) { return String(s).replace(/^[“"‘']+|[”"’']+$/g, ''); }
  function insideSpeech(i, roles) {
    let open = false;
    const keys = Array.from(roles.keys()).sort((a, b) => a - b);
    for (const k of keys) { if (k >= i) break; open = roles.get(k) === 'open'; }
    return open;
  }

  function fullStopReason(S, t, i, roles) {
    const speech = insideSpeech(i, roles);
    const first = (S.text.match(/[A-Za-z’']+/) || [''])[0].toLowerCase();
    const looksLikeCommand = /^(please|put|go|come|stop|take|give|look|listen|wait|run|sit|stand|open|close|turn|get|make|bring|let's|remember|don't|try|add|mix|cut|place|pour|fold|write|read|draw|find|choose|use|keep|be)$/.test(first);
    if (speech) return 'It ends the sentence the character says. The full stop goes inside the inverted commas because it belongs to the spoken words.';
    if (first === 'please') return 'It ends a polite command: a sentence that tells someone to do something. Commands usually end with a full stop.';
    if (looksLikeCommand) return `It ends a command: a sentence that tells someone to do something (it starts with the verb ${q(first)}). Commands usually end with a full stop.`;
    return 'It ends a statement: a sentence that tells us something. The next sentence will start with a capital letter.';
  }

  function questionReason(S, t, i, roles) {
    const speech = insideSpeech(i, roles);
    const qStart = Array.from(roles.entries()).filter(([k, r]) => r === 'open' && k < i).pop();
    const qtext = speech && qStart ? t.slice(qStart[0] + 1, i) : t.slice(S.start, i);
    const words = (qtext.match(/[A-Za-z’']+/g) || []);
    const first = (words[0] || '').toLowerCase();
    const tag = /,\s*(isn['’]t|aren['’]t|wasn['’]t|weren['’]t|don['’]t|doesn['’]t|didn['’]t|can['’]t|won['’]t|haven['’]t|hasn['’]t|is|are|was|were|do|does|did|can|will|have|has)\s+(it|he|she|they|you|we|i|there)\s*$/i.exec(qtext);
    let why;
    if (tag) why = `It ends a sentence with a question tag (${q(tag[0].replace(/^,\s*/, ''))}) added to the end, which turns a statement into a question.`;
    else if (QUESTION_WORDS.has(first)) why = `It ends a question. The question starts with the question word ${q(words[0])}.`;
    else if (QUESTION_STARTERS.has(first)) why = `It ends a question. Starting with ${q(words[0])} (a verb) before the subject turns the sentence into a question.`;
    else why = 'It ends a sentence that asks something, so it needs a question mark instead of a full stop.';
    if (speech) why += ' The question is spoken by a character, so the question mark goes inside the inverted commas.';
    return why;
  }

  function exclamationReason(S, t, i, roles, tokAt) {
    const speech = insideSpeech(i, roles);
    const qStart = Array.from(roles.entries()).filter(([k, r]) => r === 'open' && k < i).pop();
    const part = speech && qStart ? t.slice(qStart[0] + 1, i) : t.slice(S.start, i);
    const words = (part.match(/[A-Za-z’']+/g) || []);
    const first = (words[0] || '').toLowerCase();
    let why;
    if (words.length <= 2 && INTERJECTIONS.has(first)) why = `It comes after an interjection (${q(words.join(' '))}), which shows a sudden feeling.`;
    else if ((first === 'what' || first === 'how') && !/\?/.test(part)) why = `This is an exclamation sentence: it starts with ${q(words[0])} and shows strong feeling or amazement (${q(trimWords(part, 6))}).`;
    else if (words.length <= 2 && /^[A-Z]+$/.test(words[0] || '') || /^(crash|bang|boom|splash|pop|whoosh|smash|thud|crack|wham|zap|kaboom)$/i.test(first) && words.length <= 2) why = `It makes the sound word ${q(words.join(' '))} loud and sudden, so the reader can almost hear it.`;
    else if (words.length <= 3 && /^(help|stop|run|look|wait|quick|hurry|go|come|watch|duck|listen|careful)$/i.test(first)) why = `It shows an urgent command or a shout (${q(words.join(' '))}), so the reader knows it is said loudly and quickly.`;
    else why = 'It shows strong feeling (such as surprise, excitement, anger or fear), so the reader knows how this should sound.';
    if (speech) why += ' It belongs to the spoken words, so it goes inside the inverted commas.';
    return why;
  }

  // a comma after a subordinate clause or fronted adverbial at the start of the sentence
  function openerReason(bw, before, S, tokAt, commasBefore, hasVerbBefore) {
    if (commasBefore !== 0 || !bw.length) return null;
    const fw = bw[0].toLowerCase();
    if (SUBORDINATING.has(fw) && bw.length >= 2 && hasVerbBefore) {
      return `It comes after a subordinate clause at the start of the sentence (${q(trimWords(before, 8))}). The comma separates it from the main clause that follows.`;
    }
    if (ADVERBIAL_STARTERS.has(fw) || /ly$/.test(fw) && bw.length <= 3 || bw.some((w) => TIME_NOUNS.has(w.toLowerCase())) ||
        (bw.length <= 5 && tokAt(S.start) && /adverb|preposition/.test(tokAt(S.start).cls))) {
      return `It comes after a fronted adverbial (${q(trimWords(before, 6))}), which tells us when, where or how something happened. A comma always follows a fronted adverbial.`;
    }
    return null;
  }

  function wordsBefore(t, i, from) { return (t.slice(from, i).match(/[A-Za-z’'-]+/g) || []); }

  function commaReason(S, t, i, roles, tokAt, tokens) {
    const before = t.slice(S.start, i);
    const after = t.slice(i + 1, S.end);
    const bw = wordsBefore(t, i, S.start);
    const aw = (after.match(/[A-Za-z’'-]+/g) || []);
    const lastB = (bw[bw.length - 1] || '').toLowerCase();
    const firstA = (aw[0] || '').toLowerCase();
    const next = t.slice(i + 1).trimStart()[0];
    const commasBefore = (before.match(/,/g) || []).length;
    const tokBefore = tokAt(i - 1) || tokAt(i - 2);
    const tokAfter = (() => { let k = i + 1; while (isSpace(t[k])) k++; return tokAt(k); })();

    // 1. end of spoken words: ..., " said Sam
    if (QUOTE_CHARS.includes(t[i + 1]) && roles.get(i + 1) === 'close') {
      return 'It comes at the end of the spoken words, inside the inverted commas, because the sentence carries on afterwards (for example, ‘… said Sam.’). Use a comma here instead of a full stop.';
    }
    // 2. reporting clause before speech: said Sam, "...
    if (roles.get(i + 2) === 'open' || roles.get(i + 1) === 'open') {
      if (SPEECH_VERBS.has(lastB) || bw.slice(-3).some((w) => SPEECH_VERBS.has(w.toLowerCase()))) {
        return `It separates the reporting clause (${q(trimWords(before, -3))}) from the spoken words that follow.`;
      }
      return 'It comes just before the spoken words begin, to separate them from the rest of the sentence.';
    }
    // 3. question tag
    if (/^\s*(isn['’]t|aren['’]t|wasn['’]t|weren['’]t|don['’]t|doesn['’]t|didn['’]t|can['’]t|won['’]t|haven['’]t|hasn['’]t)\s+(it|he|she|they|you|we|i|there)\s*\?/i.test(after)) {
      return 'It comes before a question tag, which turns the statement into a question.';
    }
    // 4. interjection or "yes/no/well" at the start
    if (bw.length <= 2 && INTERJECTIONS.has((bw[0] || '').toLowerCase()) && commasBefore === 0) {
      return `It comes after the interjection ${q(bw.join(' '))} at the start of the sentence.`;
    }
    // 5. relative clause / parenthesis: opening ", which/who..." or closing
    if (RELATIVE.has(firstA) && tokBefore && /noun|propernoun/.test(tokBefore.cls || '')) {
      return `It opens a relative clause (${q(trimWords(after.split(',')[0], 6))}): extra information about ${q(bw[bw.length - 1])}. Another comma usually closes it.`;
    }
    const openRel = before.match(/,\s*(who|which|whose|where|whom)\b[^,]*$/i);
    if (openRel) return `It closes the relative clause that started with ${q(openRel[1])}. The two commas work like brackets around the extra information.`;
    if (/^\s*(however|therefore|meanwhile|of course|for example|for instance|in fact|though)\s*,/i.test(after)) return `It is one of a pair of commas around the linking word ${q(after.trim().split(',')[0])}.`;
    if (/,\s*(however|therefore|meanwhile|of course|for example|for instance|in fact|though)\s*$/i.test(before)) return `It closes the pair of commas around the linking word ${q(lastB)}.`;
    // 6. opening clause or fronted adverbial (checked before lists: "After lunch, we bought eggs, flour…")
    // the school's rule: no comma after ‘perhaps’ or ‘maybe’, unless it is the first of a pair (Perhaps, like Mary, …)
    if (bw.length === 1 && commasBefore === 0 && /^(perhaps|maybe)$/i.test(bw[0]) && !after.includes(',')) {
      return `${q(bw[0])} doesn’t need a comma after it. You can take this one out.`;
    }
    const opener = openerReason(bw, before, S, tokAt, commasBefore, tokens.some((x) => x.start >= S.start && x.end <= i && x.cls === 'verb'));
    if (opener) return opener;
    // 7. list
    const listCheck = isList(S, t, i, tokAt);
    if (listCheck) return listCheck;
    // 7. two adjectives before a noun (2A)
    if (tokBefore && tokBefore.cls === 'adjective' && tokAfter && tokAfter.cls === 'adjective') {
      return `It separates two adjectives (${q(lastB)} and ${q(firstA)}) that both describe the same noun.`;
    }
    // 8. coordinating conjunction joining two clauses
    if (COORDINATING.has(firstA) && aw.length >= 2) {
      return `It comes before the conjunction ${q(firstA)}, which joins two main clauses. The comma shows where one clause ends and the next begins.`;
    }
    // 9. direct address: "Sam, come here" / "Thank you, Sam."
    if (commasBefore === 0 && bw.length === 1 && /^[A-Z]/.test(bw[0]) && !ADVERBIAL_STARTERS.has(lastB) && !SUBORDINATING.has(lastB) && tokBefore && tokBefore.cls === 'propernoun') {
      return `It comes after the name of the person being spoken to (${q(bw[0])}).`;
    }
    if (aw.length === 1 && /^[A-Z]/.test(aw[0]) && /^[.!?]/.test(after.trim().slice(aw[0].length))) {
      return `It comes before the name of the person being spoken to (${q(aw[0])}).`;
    }
    // 10. other opening words ("Terrified, she…", "Running for the bus, he…")
    if (commasBefore === 0 && bw.length) {
      const fw = bw[0].toLowerCase();
      if (bw.length === 1 && /ed$|ing$/.test(fw) && !ADVERBIAL_STARTERS.has(fw)) {
        return `It comes after the opening word ${q(bw[0])}, which tells us how the character feels or what they are doing. The comma separates it from the rest of the sentence.`;
      }
      if (/ing$/.test(fw) && bw.length > 1) {
        return `It comes after an opening phrase that starts with an -ing verb (${q(trimWords(before, 6))}). The comma separates it from the main clause.`;
      }
      if (bw.length <= 2 && tokAt(S.start) && tokAt(S.start).cls === 'adjective') {
        return `It comes after the opening word ${q(bw.join(' '))}, which describes how someone feels. The comma separates it from the rest of the sentence.`;
      }
    }
    return 'It separates two parts of the sentence so that the meaning is clear, and shows the reader where to take a short pause.';
  }

  // "We need eggs, flour, sugar and milk."
  function isList(S, t, i, tokAt) {
    const clause = t.slice(S.start, S.end);
    const rel = i - S.start;
    // find the stretch of comma-separated parts around this comma that ends with "and"/"or"
    const afterPart = clause.slice(rel + 1);
    const m = /^([^,.;:!?]*?)\b(and|or)\b\s+([^,.;:!?]+)/.exec(afterPart);
    const nextPart = afterPart.split(/[,;:.!?]/)[0];
    const prevPart = clause.slice(0, rel).split(/[,;:]/).pop();
    const wc = (s) => (s.match(/[A-Za-z’'-]+/g) || []).length;
    const listy = (s) => wc(s) >= 1 && wc(s) <= 4;
    const hasAndLater = m && listy(m[1] || 'x') && listy(m[3]);
    const nextCommaItem = /,/.test(afterPart) && listy(nextPart);
    if ((hasAndLater || nextCommaItem) && listy(prevPart.replace(/^.*\b(of|are|is|were|was|like|liked|need|needs|needed|bought|saw|had|has|have|with)\b/i, ''))) {
      // the item after the comma shouldn't contain a verb (that would be a clause, not a list item)
      const k = (() => { let x = i + 1; while (isSpace(t[x])) x++; return tokAt(x); })();
      if (!k || k.cls !== 'verb' || /ing$/.test(k.text)) {
        return 'It separates items in a list. Each item is followed by a comma, but the last two items are joined by ‘and’ (or ‘or’) instead.';
      }
    }
    return null;
  }

  function speechReason(role, t, i, roles) {
    if (role === 'open') {
      const close = Array.from(roles.entries()).find(([k, r]) => r === 'close' && k > i);
      const spoken = close ? t.slice(i + 1, close[0]) : '';
      return `These inverted commas open direct speech: the exact words a character says${spoken ? `: ${q(trimWords(spoken, 8))}` : ''}. The spoken words start with a capital letter.`;
    }
    const prevMark = t[i - 1];
    const what = { ',': 'a comma', '.': 'a full stop', '!': 'an exclamation mark', '?': 'a question mark' }[prevMark];
    return `These inverted commas close the spoken words.${what ? ` Notice that the punctuation (${what}) comes before them, inside the inverted commas.` : ' Remember: the punctuation that ends the spoken words goes inside the inverted commas.'}`;
  }

  function apostropheReason(t, i, tokAt) {
    const left = (t.slice(0, i).match(/([A-Za-z]+)$/) || [])[1] || '';
    const right = (t.slice(i + 1).match(/^([A-Za-z]+)/) || [])[1] || '';
    const word = (left + "'" + right);
    const lw = word.toLowerCase();
    if (CONTRACTIONS[lw]) {
      return `${q(word.replace("'", '’'))} is a contraction: a short way of writing ${q(CONTRACTIONS[lw])}. The apostrophe shows where letters have been missed out.`;
    }
    if (/n$/i.test(left) && /^t$/i.test(right)) return `${q(word.replace("'", '’'))} is a contraction of ${q(left.slice(0, -1) + ' not')}. The apostrophe shows where the letter ‘o’ has been missed out.`;
    if (/^(ll|ve|re|d|m)$/i.test(right)) return `${q(word.replace("'", '’'))} is a contraction. The apostrophe shows where letters have been missed out.`;
    if (/^s$/i.test(right)) {
      const owner = left;
      if (/^(children|men|women|people|mice|geese|sheep)$/i.test(owner)) return `The apostrophe + s shows possession: something belongs to the ${owner}. ${q(owner)} is already plural, so we add ’s.`;
      return `The apostrophe + s shows possession: something belongs to ${/^[A-Z]/.test(owner) ? owner : `the ${owner}`} (${q(word.replace("'", '’') + ' ' + ((t.slice(i + 2).match(/^\s*([A-Za-z]+)/) || [])[1] || ''))}).`;
    }
    if (!right && /s$/i.test(left)) {
      const thing = (t.slice(i + 1).match(/^\s*([A-Za-z]+)/) || [])[1] || '';
      return `The apostrophe after the s shows possession by more than one: the ${thing ? q(thing) + ' belong' : 'thing belongs'} to the ${left}. For a plural that already ends in s, add just the apostrophe.`;
    }
    return 'This apostrophe shows that letters are missing or that something belongs to someone.';
  }

  function dashReason(S, t, i) {
    const inSent = t.slice(S.start, S.end);
    const dashes = (inSent.match(/\s[–—-]\s|[–—]/g) || []).length;
    const before = t.slice(S.start, i);
    if (/^\s*\w+,\s*\w+,\s*\w+\s*$/.test(before) && /\?/.test(t.slice(i, S.end + 1))) {
      return 'It comes after a list of three words and before a question about them. It makes the reader pause and think.';
    }
    if (dashes >= 2) return 'This is one of a pair of dashes around extra information in the middle of the sentence, like brackets, but more dramatic.';
    return 'It adds a dramatic pause before the next part, or adds an extra thought to the end of the sentence.';
  }

  // ----------------------------------------------------------------- capital letters
  function capitals(t, sents, roles, tokAt) {
    const out = [];
    const re = /[A-Za-z][A-Za-z’'-]*/g;
    let m;
    const sentStarts = new Set(sents.map((s) => { const k = s.text.search(/[A-Za-z]/); return k >= 0 ? s.start + k : -1; }));
    while ((m = re.exec(t))) {
      const word = m[0];
      const pos = m.index;
      if (!isUpper(word[0])) continue;
      const lw = word.toLowerCase().replace(/[’']s$/, '');
      const prevNon = t.slice(0, pos).replace(/\s+$/, '');
      const prevChar = prevNon[prevNon.length - 1];
      const startsSpeech = roles.get(prevNon.length - 1) === 'open';
      let reason;
      if (/^[A-Z]{2,}$/.test(word.replace(/[’']s$/, '')) && word !== 'I') {
        const tok = tokAt(pos);
        reason = word.length >= 4 && tok && tok.cls !== 'propernoun'
          ? `${q(word)} is written all in capital letters to make it stand out, as if it is said loudly.`
          : `${q(word)} is an acronym or abbreviation (the first letters of several words), so it is written in capital letters.`;
      } else if (word === 'I' || /^I[’'](m|ve|ll|d)$/.test(word)) {
        reason = 'The pronoun ‘I’ is always a capital letter, wherever it is in a sentence.';
        if (sentStarts.has(pos)) reason += ' It is also the start of a sentence.';
      } else if (sentStarts.has(pos)) {
        reason = 'It starts a sentence. Every sentence begins with a capital letter.';
        const tok = tokAt(pos);
        if (tok && tok.cls === 'propernoun') reason += ` ${q(word)} is also a proper noun, so it would need a capital letter anyway.`;
      } else if (startsSpeech) {
        reason = 'It starts the spoken words. Direct speech begins with a capital letter, even in the middle of a sentence.';
      } else if (DAYS_MONTHS.has(lw)) {
        reason = `${q(word)} is a day of the week or a month. These are proper nouns, so they always have a capital letter.`;
      } else if (/^(mr|mrs|ms|miss|dr|sir|lady|lord|king|queen|prince|princess|captain|professor|uncle|aunt|grandma|grandad|mum|dad)$/.test(lw) && /^\s+[A-Z]/.test(t.slice(pos + word.length))) {
        reason = `${q(word)} is a title that is part of someone’s name, so it has a capital letter.`;
      } else {
        const tok = tokAt(pos);
        if (tok && tok.cls === 'propernoun' || /^[A-Z][a-z]+$/.test(word)) {
          reason = `${q(word)} is a proper noun (the name of a particular person, place, organisation or thing), so it starts with a capital letter.`;
          if (tok && tok.cls !== 'propernoun') reason = `${q(word)} has a capital letter in the middle of a sentence, so it should be a proper noun (a particular name). If it isn’t a name, it should start with a lower-case letter.`;
        } else {
          reason = 'This word starts with a capital letter.';
        }
      }
      out.push({ start: pos, end: pos + 1, text: word[0], word, type: 'capital', reason, sentence: sents.findIndex((s) => pos >= s.start && pos < s.end) });
    }
    return out;
  }

  // ----------------------------------------------------------------- inverted commas
  /** Work out which quote characters open and close speech. Returns Map(position -> 'open'|'close'). */
  function quoteRoles(t) {
    const roles = new Map();
    let open = null;
    let openCh = null;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (!QUOTE_CHARS.includes(c)) continue;
      const prev = t[i - 1];
      const next = t[i + 1];
      // an apostrophe inside or at the end of a word is not a quote mark (don't, dogs')
      if ((c === "'" || c === '’') && isLetter(prev) && (isLetter(next) || (/s/i.test(prev) && !open))) continue;
      if (c === '“' || ((c === '"' || c === '‘' || c === "'") && (!prev || /[\s(\[—–-]/.test(prev)) && open === null)) {
        roles.set(i, 'open'); open = i; openCh = c; continue;
      }
      if (open !== null && (c === '”' || c === '"' || ((c === '’' || c === "'") && (openCh === '‘' || openCh === "'")))) {
        roles.set(i, 'close'); open = null; openCh = null;
      }
    }
    return roles;
  }

  // ----------------------------------------------------------------- checks
  function findChecks(t, sents, roles) {
    const out = [];
    sents.forEach((s) => {
      const k = s.text.search(/[A-Za-z]/);
      if (k >= 0 && /[a-z]/.test(s.text[k]) && !/^[•*-]\s/.test(s.text)) {
        out.push({ start: s.start + k, end: s.start + k + 1, message: `This sentence starts with a lower-case letter (${q(s.text.slice(k).split(/\s/)[0])}). Sentences start with a capital letter.` });
      }
      if (!/[.!?…]["”’')]*$/.test(s.text) && !/:$/.test(s.text) && s.text.split(/\s+/).length > 3 && !/^[•*-]\s/.test(s.text)) {
        out.push({ start: s.end - 1, end: s.end, message: 'This sentence doesn’t end with a full stop, question mark or exclamation mark.' });
      }
    });
    let m;
    const reI = /(^|[\s“"])i(?=[\s’',.!?])/g;
    while ((m = reI.exec(t))) out.push({ start: m.index + m[1].length, end: m.index + m[1].length + 1, message: 'The pronoun ‘I’ should always be a capital letter.' });
    const reSpace = /\s+([,.!?;:])(?!\.)/g;
    while ((m = reSpace.exec(t))) {
      if (m[1] === '.' && t.slice(m.index).startsWith(' ...')) continue;
      out.push({ start: m.index, end: m.index + m[0].length, message: `There shouldn’t be a space before the ${({ ',': 'comma', '.': 'full stop', '!': 'exclamation mark', '?': 'question mark', ';': 'semi-colon', ':': 'colon' })[m[1]]}.` });
    }
    const reNoSpace = /[a-z][,.!?;:](?=[A-Za-z]{2,})/g;
    while ((m = reNoSpace.exec(t))) {
      if (/\b(e\.g|i\.e)/i.test(t.slice(Math.max(0, m.index - 2), m.index + 3))) continue;
      out.push({ start: m.index + 1, end: m.index + 2, message: 'Leave a space after this punctuation mark.' });
    }
    commonSlips(t, roles).forEach((c) => { if (!out.some((o) => o.start === c.start)) out.push(c); });
    return out.sort((a, b) => a.start - b.start);
  }

  // Mistakes we can be sure about from the words around them. Anything doubtful is left out: a wrong correction is worse than none.
  const NO_APOSTROPHE = { dont: 'don’t', didnt: 'didn’t', doesnt: 'doesn’t', isnt: 'isn’t', arent: 'aren’t', wasnt: 'wasn’t', werent: 'weren’t', hasnt: 'hasn’t', havent: 'haven’t', hadnt: 'hadn’t', cant: 'can’t', couldnt: 'couldn’t', wouldnt: 'wouldn’t', shouldnt: 'shouldn’t', wont: 'won’t', im: 'I’m', ive: 'I’ve', youre: 'you’re', youve: 'you’ve', theyre: 'they’re', theyve: 'they’ve', weve: 'we’ve', thats: 'that’s', whats: 'what’s', hes: 'he’s', shes: 'she’s', theres: 'there’s', wheres: 'where’s' };
  const NOT_A_WORD = { runned: 'ran', eated: 'ate', goed: 'went', swimmed: 'swam', sleeped: 'slept', buyed: 'bought', brang: 'brought', brung: 'brought', bringed: 'brought', catched: 'caught', teached: 'taught', thinked: 'thought', taked: 'took', falled: 'fell', throwed: 'threw', drawed: 'drew', writed: 'wrote', rided: 'rode', drinked: 'drank', comed: 'came', gived: 'gave', maked: 'made', finded: 'found', selled: 'sold', telled: 'told', holded: 'held', builded: 'built', keeped: 'kept', breaked: 'broke', choosed: 'chose', winned: 'won', standed: 'stood', sended: 'sent', spended: 'spent', feeled: 'felt', cutted: 'cut', hitted: 'hit', hurted: 'hurt', shutted: 'shut', growed: 'grew', knowed: 'knew', flied: 'flew', stealed: 'stole', speaked: 'spoke', weared: 'wore' };
  const BIG_PLACES = 'london|paris|england|scotland|ireland|france|spain|italy|germany|africa|europe|asia|america|australia|india|egypt|dubai|manchester|liverpool|birmingham|edinburgh|cardiff|rome';
  function commonSlips(t, roles) {
    const out = [];
    const find = (re, make) => { let m; while ((m = re.exec(t))) { const r = make(m); if (r) { const at = m.index + (r.skip || 0); out.push({ start: at, end: at + (r.len || m[0].length - (r.skip || 0)), message: r.message }); } } };
    const before = (i) => (t.slice(0, i).match(/([A-Za-z’']+)[^A-Za-z.!?]*$/) || [])[1] || '';
    find(/\b[A-Za-z]+\b(?!['’])/g, (m) => {
      const w = m[0].toLowerCase();
      if (w === 'dont' && /^(he|she|it)$/i.test(before(m.index))) return null;        // ‘doesn’t’, below
      if (NO_APOSTROPHE[w] && !/['’]/.test(t[m.index - 1] || '') && !(m[0] === m[0].toUpperCase() && w.length < 4)) return { message: `${q(m[0])} is short for two words, so it needs an apostrophe: ${q(NO_APOSTROPHE[w])}.` };
      if (NOT_A_WORD[w]) return { message: `${q(m[0])} isn’t the right past tense. Try ${q(NOT_A_WORD[w])}.` };
      return null;
    });
    find(/\bits(?= (?:a|an|the|not|been|raining|snowing|getting|going|coming|really|very|too|so|my|your|his|our|because)\b)/gi, () => ({ message: 'Here ‘its’ means ‘it is’ or ‘it has’, so it needs an apostrophe: ‘it’s’.' }));
    find(/\bit['’]s(?= own\b)/gi, () => ({ message: 'When something belongs to it, write ‘its’ with no apostrophe: ‘its own’.' }));
    find(/\b(could|should|would|must|might)( not|n['’]t)? of\b(?! course)/gi, (m) => ({ message: `Write ${q(m[1].toLowerCase() + (m[2] || '') + ' have')}, not ‘of’. They sound alike when we speak.` }));
    find(/\b(we|they|you) was\b/gi, (m) => (/^(of|and|than)$/i.test(before(m.index)) ? null : { message: `With ${q(m[1].toLowerCase())} we write ‘were’: ${q(m[1].toLowerCase() + ' were')}.` }));
    find(/\b(he|she|it) (don['’]?t)\b/gi, (m) => (/^(did|does|do|make|makes|let|lets|and)$/i.test(before(m.index)) ? null : { message: `With ${q(m[1].toLowerCase())} we write ‘doesn’t’: ${q(m[1].toLowerCase() + ' doesn’t')}.` }));
    find(/\b(I|he|she|we|they|you) (seen|done)\b/g, (m) => (/^(have|has|had|having|haven['’]t|hasn['’]t|hadn['’]t|was|were|is|are|never|and|get|got)$/i.test(before(m.index)) ? null : { message: m[2] === 'seen' ? `Write ${q(m[1] + ' saw')} or ${q(m[1] + (/^(he|she)$/.test(m[1]) ? ' has seen' : ' have seen'))}.` : `Write ${q(m[1] + ' did')} or ${q(m[1] + (/^(he|she)$/.test(m[1]) ? ' has done' : ' have done'))}.` }));
    find(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|april|june|july|september|october|november|december)\b/g, (m) => ({ message: `${q(m[0])} is the name of a day or month, so it needs a capital letter.` }));
    find(new RegExp('\\b(' + BIG_PLACES + ')\\b', 'g'), (m) => ({ message: `${q(m[0])} is the name of a place, so it needs a capital letter.` }));
    find(/\b(the|a|and|to|in|of|is|was|it|he|she|we|they|my) \1\b/gi, (m) => ({ message: `You have written ${q(m[1].toLowerCase())} twice.` }));
    find(/\b(the|my|his|her|our|your|their|this|that) (boy|girl|dog|cat|teacher|brother|sister|friend|king|queen|dragon|giant|wizard|witch|horse|bird|farmer|princess|prince|baby)s (coat|hat|bag|book|ball|bike|house|bed|toy|toys|name|tail|nose|eyes|ears|hair|hand|hands|shoe|shoes|lunch|pencil|room|car|castle|crown|sword|cave|nest|bone|collar|desk|birthday) (is|was|are|were|has|had|fell|broke)\b/gi, (m) => ({ skip: m[1].length + 1, len: m[2].length + 1, message: `Does the ${m[3].toLowerCase()} belong to the ${m[2].toLowerCase()}? Then add an apostrophe: ${q(m[2].toLowerCase() + '’s ' + m[3].toLowerCase())} for one, or ${q(m[2].toLowerCase() + 's’ ' + m[3].toLowerCase())} for more than one.` }));
    // speech that is opened but never closed (speech can run on into a new paragraph that opens with another mark)
    let open = null;
    [...roles].sort((a, b) => a[0] - b[0]).forEach(([i, role]) => { open = role === 'open' ? i : null; });
    if (open !== null && /["“]/.test(t[open])) out.push({ start: open, end: open + 1, message: 'This speech mark opens some speech, but we can’t find the one that closes it. Put a closing speech mark after the last spoken word and its punctuation.' });
    return out;
  }

  // ----------------------------------------------------------------- helpers
  function trimWords(s, n) {
    const w = String(s).trim().replace(/^[“"‘'(]+|[”"’')]+$/g, '').split(/\s+/).filter(Boolean);
    if (n < 0) return (w.length > -n ? '… ' : '') + w.slice(n).join(' ');
    return w.slice(0, n).join(' ') + (w.length > n ? ' …' : '');
  }
  function hasVerb(s, G) {
    try { return G.analyse(s).tokens.some((x) => x.cls === 'verb'); } catch (e) { return true; }
  }
  /** Grammar tokens with their character positions in the text. */
  function tokenPositions(t, G) {
    const out = [];
    let offset = 0;
    t.split('\n').forEach((line) => {
      if (line.trim()) {
        const a = G.analyse(line);
        let pos = 0;
        a.tokens.forEach((tok) => {
          const at = line.indexOf(tok.text, pos);
          if (at >= 0) { out.push({ start: offset + at, end: offset + at + tok.text.length, text: tok.text, cls: tok.cls, sub: tok.sub }); pos = at + tok.text.length; }
        });
      }
      offset += line.length + 1;
    });
    return out;
  }

  return { TYPES, ORDER, analyse, sentences, sentenceKind };
});
