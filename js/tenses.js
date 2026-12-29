/*
 * tenses.js — finds the verb phrases in a text (e.g. "had found", "was running",
 * "will go") and names the tense, explains how it is made and why it is used.
 * Uses Cambridge Primary English terms: simple past, past progressive, present
 * perfect, past perfect, modal verbs, passive voice, commands (imperatives).
 *
 *   Tenses.analyse(analysis) -> { phrases: [...], summary: {...} }
 * where `analysis` comes from Grammar.analyse(text).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Tenses = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TENSES = {
    'simple-present': {
      name: 'Simple present tense', group: 'present', colour: '#237032', soft: '#EBFBEE',
      formula: 'the verb on its own (add -s or -es after he, she or it)', example: 'She walks to school. Water boils at 100°C.',
      use: 'for things that happen regularly, facts that are always true, and things that are true now.',
    },
    'simple-past': {
      name: 'Simple past tense', group: 'past', colour: '#1864AB', soft: '#E7F5FF',
      formula: 'the past form of the verb (often ending in -ed, e.g. jumped; some verbs are irregular, e.g. ran, saw)', example: 'We visited the castle. The dog ran away.',
      use: 'for actions that started and finished in the past. Stories and recounts are usually written in the simple past.',
    },
    'present-progressive': {
      name: 'Present progressive tense', group: 'present', colour: '#5C940D', soft: '#F4FCE3',
      formula: 'am / is / are + a verb ending in -ing', example: 'I am reading. They are playing outside.',
      use: 'for an action that is happening right now, or is still going on.',
    },
    'past-progressive': {
      name: 'Past progressive tense', group: 'past', colour: '#1971C2', soft: '#D0EBFF',
      formula: 'was / were + a verb ending in -ing', example: 'We were eating dinner when the phone rang.',
      use: 'for an action that was going on for a while in the past. It is often used to set the scene, or for something that was happening when something else happened.',
    },
    'present-perfect': {
      name: 'Present perfect tense', group: 'present', colour: '#087F5B', soft: '#E6FCF5',
      formula: 'has / have + the past participle (e.g. has eaten, have finished)', example: 'I have lost my keys. She has lived here for years.',
      use: 'for something that happened at some time before now and still matters now, or something that started in the past and is still going on.',
    },
    'past-perfect': {
      name: 'Past perfect tense', group: 'past', colour: '#5F3DC4', soft: '#F3F0FF',
      formula: 'had + the past participle (e.g. had eaten, had gone)', example: 'When we arrived, the film had already started.',
      use: 'for something that happened BEFORE another event in the past. It helps the reader understand the order of events.',
    },
    'present-perfect-progressive': {
      name: 'Present perfect progressive tense', group: 'present', colour: '#0B7285', soft: '#E3FAFC',
      formula: 'has / have + been + a verb ending in -ing', example: 'I have been waiting for an hour.',
      use: 'for an action that started in the past and has been going on until now.',
    },
    'past-perfect-progressive': {
      name: 'Past perfect progressive tense', group: 'past', colour: '#7048E8', soft: '#E5DBFF',
      formula: 'had + been + a verb ending in -ing', example: 'She had been running, so she was out of breath.',
      use: 'for an action that had been going on for a while before something else happened in the past.',
    },
    'future-will': {
      name: 'Future tense (will)', group: 'future', colour: '#C2410C', soft: '#FFF4E6',
      formula: 'will (or shall) + the verb', example: 'It will rain tomorrow. I shall return.',
      use: 'for things that are going to happen in the future, predictions and promises.',
    },
    'future-going-to': {
      name: 'Future with ‘going to’', group: 'future', colour: '#D9480F', soft: '#FFE8CC',
      formula: 'am / is / are + going to + the verb', example: 'I am going to visit my gran.',
      use: 'for plans, and for things that look certain to happen soon.',
    },
    'future-progressive': {
      name: 'Future progressive tense', group: 'future', colour: '#E8590C', soft: '#FFF4E6',
      formula: 'will + be + a verb ending in -ing', example: 'This time tomorrow, we will be flying to Spain.',
      use: 'for an action that will be going on at a time in the future.',
    },
    'future-perfect': {
      name: 'Future perfect tense', group: 'future', colour: '#A61E4D', soft: '#FFF0F6',
      formula: 'will + have + the past participle', example: 'By Friday, I will have finished my book.',
      use: 'for something that will be finished before a time in the future.',
    },
    modal: {
      name: 'Modal verb', group: 'modal', colour: '#862E9C', soft: '#F8F0FC',
      formula: 'a modal verb (can, could, may, might, must, should, would) + the verb', example: 'You must wear a helmet. It might snow.',
      use: 'to show how likely, possible or necessary something is, or to show ability or give advice. Modal verbs are not a tense on their own.',
    },
    'modal-perfect': {
      name: 'Modal verb + have', group: 'modal', colour: '#9C36B5', soft: '#F8F0FC',
      formula: 'could / should / would / might / must + have + the past participle', example: 'You should have told me. It might have been a fox.',
      use: 'to talk about something that was possible, likely or expected in the past (but may not have happened).',
    },
    command: {
      name: 'Command (imperative verb)', group: 'command', colour: '#C92A2A', soft: '#FFF5F5',
      formula: 'the verb on its own at the start of the sentence, with no subject', example: 'Stir the mixture. Don’t touch that!',
      use: 'to tell someone to do something. Instructions and recipes use lots of commands.',
    },
  };

  const MODALS = new Set('can could may might must should would'.split(' '));
  const BE_PRESENT = new Set(['am', 'is', 'are']);
  const BE_PAST = new Set(['was', 'were']);
  const HAVE_PRESENT = new Set(['have', 'has']);
  const DO_PRESENT = new Set(['do', 'does']);
  const AUX = new Set(['am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'shall', ...MODALS]);
  const SKIPPABLE = new Set('not never always just already still also really often usually sometimes ever even only soon probably certainly finally suddenly quickly slowly'.split(' '));
  const SUBJECTS = new Set('i you he she it we they there this that'.split(' '));
  // irregular past participles that differ from the past tense
  const PARTICIPLES = new Set(('been gone done seen taken given eaten written fallen broken spoken chosen driven frozen hidden ridden ' +
    'risen stolen woken worn torn sworn flown grown known thrown drawn shown sung swum drunk begun rung sunk shrunk forgotten ' +
    'forgiven beaten bitten shaken mistaken undertaken overtaken arisen got gotten proven sewn mown blown').split(' '));
  const IRREGULAR_PAST = new Set(('was were went saw ate wrote fell broke spoke chose drove froze hid rode rose stole woke wore tore ' +
    'swore flew grew knew threw drew sang swam drank began rang sank shrank forgot forgave beat bit shook took gave came became ' +
    'ran sat stood found made heard kept left lost meant met paid read said sent sold slept spent taught thought told understood ' +
    'brought bought caught fought sought built burnt dreamt felt held led lent lit sped spelt spilt swept wept won wound struck stuck ' +
    'stung swung hung clung dug fed fled bled bred sprang strode crept knelt leapt dealt had did got let put cut hit hurt set shut ' +
    'split spread burst cost quit').split(' '));

  const lower = (s) => String(s || '').toLowerCase().replace(/’/g, "'");
  const isIng = (w) => /ing$/.test(w) && w.length > 4;
  const isParticiple = (w) => PARTICIPLES.has(w) || IRREGULAR_PAST.has(w) || /(ed|en)$/.test(w);
  const isPastForm = (w, tok) => IRREGULAR_PAST.has(w) || /ed$/.test(w) || (tok && tok.tags && tok.tags.has('PastTense'));

  // the words a token stands for: "don't" -> do + not, "She's" -> she + is
  function wordsOf(tok) {
    if (tok.contraction && tok.parts) {
      return tok.parts.map((p, k) => {
        let w = lower(p.implicit || p.text);
        if (k > 0 && w === "'s") w = 'is';
        return w;
      });
    }
    return [lower(tok.text).replace(/[^a-z'-]/g, '')];
  }

  function analyse(analysis) {
    const tokens = analysis.tokens;
    const phrases = [];
    const used = new Set();
    // which tokens are inside inverted commas
    let inQ = false;
    const inSpeech = tokens.map((t) => {
      for (const ch of t.pre) { if (/[“"]/.test(ch)) inQ = ch === '“' ? true : !inQ; if (ch === '”') inQ = false; }
      const inside = inQ;
      for (const ch of t.post) { if (ch === '“') inQ = true; else if (ch === '”') inQ = false; else if (ch === '"') inQ = !inQ; }
      return inside;
    });

    for (let i = 0; i < tokens.length; i++) {
      if (used.has(i)) continue;
      const t = tokens[i];
      const w0 = wordsOf(t);
      const isVerbish = t.cls === 'verb' || w0.some((w) => AUX.has(w));
      if (!isVerbish) continue;
      // collect the verb phrase
      const ids = [];
      const words = [];
      let k = i;
      while (k < tokens.length && tokens[k].sentence === t.sentence) {
        const tk = tokens[k];
        const ws = wordsOf(tk);
        const verbal = tk.cls === 'verb' || ws.some((w) => AUX.has(w)) || (words.length && /ed$|en$/.test(ws[0]) && ['adjective'].includes(tk.cls) && words.some((w) => AUX.has(w)));
        const goingTo = ws[0] === 'going' && tokens[k + 1] && lower(tokens[k + 1].text) === 'to' && words.length && BE_PRESENT.has(words[words.length - 1]) || (ws[0] === 'to' && words[words.length - 1] === 'going');
        if (verbal || goingTo) {
          // a subject pronoun inside a contraction ("She's") is not part of the verb
          ws.forEach((w) => { if (!SUBJECTS.has(w) || AUX.has(w)) words.push(w); });
          ids.push(k);
          if (/[,.;:!?]/.test(tk.post) && !(ws.length && AUX.has(ws[ws.length - 1]) && !/[.!?]/.test(tk.post))) break;
          k++;
          continue;
        }
        // skip "not", adverbs, or the subject in a question ("Have you seen…")
        const next = tokens[k + 1];
        const nextVerbal = next && next.sentence === t.sentence && (next.cls === 'verb' || wordsOf(next).some((w) => AUX.has(w)));
        if (words.length && nextVerbal && (SKIPPABLE.has(ws[0]) || tk.cls === 'adverb' || (words.every((w) => AUX.has(w) || w === 'not') && (tk.cls === 'pronoun' || tk.cls === 'noun' || tk.cls === 'propernoun')))) {
          k++;
          continue;
        }
        break;
      }
      if (!ids.length) continue;
      const verbWords = words.filter((w) => w !== 'not' && w !== "n't");
      const main = verbWords[verbWords.length - 1];
      const mainTok = tokens[ids[ids.length - 1]];
      // non-finite verbs are not tenses: "to swim", "Running for the bus," "to be"
      const prev = tokens[i - 1];
      if (prev && prev.sentence === t.sentence && lower(prev.text) === 'to' && !AUX.has(verbWords[0])) { ids.forEach((x) => used.add(x)); continue; }
      if (verbWords.length === 1 && isIng(main) && !AUX.has(main)) { ids.forEach((x) => used.add(x)); continue; }
      const key = classify(verbWords, mainTok, tokens, ids, i, words);
      if (!key) { ids.forEach((x) => used.add(x)); continue; }
      ids.forEach((x) => used.add(x));
      const passive = isPassive(verbWords);
      phrases.push({
        ids, key, passive,
        // the whole phrase as written, including words in between ("had already started", "Have you seen")
        text: tokens.slice(ids[0], ids[ids.length - 1] + 1).map((x, n) => (n ? x.pre : '') + x.text + (x === tokens[ids[ids.length - 1]] ? '' : x.post)).join('').replace(/[“”"]/g, '').trim(),
        span: [ids[0], ids[ids.length - 1]],
        words: verbWords,
        sentence: t.sentence,
        inSpeech: inSpeech[i],
      });
    }
    phrases.forEach((p) => { p.why = whyHere(p, phrases, tokens); });
    return { phrases, summary: summarise(phrases, tokens), TENSES };
  }

  function isPassive(ws) {
    const main = ws[ws.length - 1];
    const aux = ws.slice(0, -1);
    return aux.length > 0 && !['gone', 'finished', 'done'].includes(main) && ['am', 'is', 'are', 'was', 'were', 'be', 'been', 'being'].includes(aux[aux.length - 1]) && !isIng(main) && isParticiple(main) && !['am', 'is', 'are', 'was', 'were', 'be', 'been'].includes(main);
  }

  function classify(ws, mainTok, tokens, ids, start, allWords) {
    const [a, b, c] = ws;
    const main = ws[ws.length - 1];
    const n = ws.length;
    // commands: a base verb at the very start of a sentence with no subject
    const first = tokens[ids[0]];
    const before = tokens.filter((x, n) => x.sentence === first.sentence && n < ids[0]);
    const sentStart = !before.length || /[“"]\s*$/.test(first.pre) ||
      before.every((x) => /^(never|always|please|just|now|then|quickly|slowly|carefully|gently)$/i.test(x.text));
    const politeStart = before.length > 0 && sentStart;
    const sentText = tokens.filter((x) => x.sentence === first.sentence).map((x) => x.pre + x.text + x.post).join('').replace(/^[\s“"]+/, '');
    if (sentStart && /^(do not|don['’]t|never)\b/i.test(sentText) && !/\?/.test(sentText)) return 'command';
    if (politeStart && n === 1 && !isPastForm(main, mainTok) && !/s$/.test(main) && !/\?/.test(sentText)) return 'command';
    if (sentStart && (first.sub === 'command' || (n === 1 && first.tags && first.tags.has('Imperative')) || (a === 'do' && (allWords || ws).includes('not') && n >= 2 && !/\?/.test(tokens.filter((x) => x.sentence === first.sentence).map((x) => x.post).join(''))))) return 'command';
    if (a === 'will' || a === 'shall') {
      if (n === 1) return null;
      if (b === 'be' && isIng(main)) return 'future-progressive';
      if (b === 'have' && n >= 3 && c === 'been' && isIng(main)) return 'future-perfect';
      if (b === 'have') return 'future-perfect';
      return 'future-will';
    }
    if (MODALS.has(a)) {
      if (b === 'have') return 'modal-perfect';
      return 'modal';
    }
    if (BE_PRESENT.has(a) && ws.includes('going') && ws.includes('to') && n >= 4) return 'future-going-to';
    if (HAVE_PRESENT.has(a) && n >= 2) {
      if (b === 'been' && n >= 3 && isIng(main)) return 'present-perfect-progressive';
      return 'present-perfect';
    }
    if (a === 'had' && n >= 2) {
      if (b === 'been' && n >= 3 && isIng(main)) return 'past-perfect-progressive';
      return 'past-perfect';
    }
    if (BE_PRESENT.has(a)) {
      if (n >= 2 && isIng(main)) return 'present-progressive';
      return 'simple-present';
    }
    if (BE_PAST.has(a)) {
      if (n >= 2 && isIng(main)) return 'past-progressive';
      return 'simple-past';
    }
    if (DO_PRESENT.has(a)) return 'simple-present';
    if (a === 'did') return 'simple-past';
    if (HAVE_PRESENT.has(a)) return 'simple-present';
    if (a === 'had') return 'simple-past';
    if (n === 1) {
      if (isPastForm(main, mainTok)) return 'simple-past';
      return 'simple-present';
    }
    // a verb followed by a verb ("started running"): use the first one
    return isPastForm(a, tokens[ids[0]]) ? 'simple-past' : 'simple-present';
  }

  const q = (s) => `‘${s}’`;
  function whyHere(p, all, tokens) {
    const sentText = tokens.filter((t) => t.sentence === p.sentence).map((t) => t.pre + t.text + t.post).join('').trim();
    const others = all.filter((x) => x !== p);
    const textHasPast = all.some((x) => TENSES[x.key].group === 'past' && x !== p);
    const lw = sentText.toLowerCase();
    const speech = p.inSpeech ? ' It is in direct speech, so it shows what the character is saying at that moment.' : '';
    switch (p.key) {
      case 'simple-past':
        return `${q(p.text)} tells us about an action that is finished. It happened in the past.${speech}`;
      case 'simple-present':
        if (p.inSpeech) return `${q(p.text)} is in the present tense because a character is speaking about now.`;
        if (textHasPast) return `${q(p.text)} is in the present tense. Most of this text is in the past tense, so check: is this a fact that is always true, or should it be in the past tense too?`;
        return `${q(p.text)} describes something that is true now, happens regularly, or is a fact.`;
      case 'past-progressive':
        if (/\bwhen\b/.test(lw)) return `${q(p.text)} shows an action that was going on when something else happened (look for ‘when’ in this sentence).`;
        return `${q(p.text)} shows an action that was going on for a while in the past. It helps to set the scene.`;
      case 'present-progressive':
        return `${q(p.text)} shows an action that is happening right now, or is still going on.${speech}`;
      case 'past-perfect':
        return `${q(p.text)} shows something that had already happened BEFORE the other past events in this text. It helps the reader follow the order of events.`;
      case 'present-perfect':
        return `${q(p.text)} shows something that happened before now but still matters now.${speech}`;
      case 'past-perfect-progressive':
        return `${q(p.text)} shows an action that had been going on for some time before something else happened.`;
      case 'present-perfect-progressive':
        return `${q(p.text)} shows an action that started in the past and has been going on until now.`;
      case 'future-will': case 'future-going-to': case 'future-progressive': case 'future-perfect':
        return `${q(p.text)} looks ahead to something that hasn’t happened yet.${speech}`;
      case 'modal': {
        const m = p.words[0];
        const meaning = { can: 'ability (being able to do something)', could: 'ability in the past or a possibility', may: 'a possibility or permission', might: 'a possibility, but it is not certain', must: 'something that is necessary or certain', should: 'advice, or what ought to happen', would: 'something that depends on something else, or a polite request' }[m] || 'how likely or necessary something is';
        return `The modal verb ${q(m)} shows ${meaning}.`;
      }
      case 'modal-perfect':
        return `${q(p.text)} talks about what was possible or expected in the past.`;
      case 'command':
        return `${q(p.text)} tells someone to do something. There is no subject: the person being told is ‘you’.`;
      default: return '';
    }
  }

  function summarise(phrases, tokens) {
    const counts = {};
    const groups = { past: 0, present: 0, future: 0, modal: 0, command: 0 };
    phrases.forEach((p) => {
      counts[p.key] = (counts[p.key] || 0) + 1;
      if (!p.inSpeech) groups[TENSES[p.key].group]++;
    });
    const narr = groups.past + groups.present + groups.future;
    let main = null;
    let message = '';
    if (!phrases.length) message = 'No verbs with a tense were found. Try a longer piece of writing.';
    else if (groups.command > narr) { main = 'command'; message = 'This text is mostly commands (imperative verbs), like instructions or a recipe.'; }
    else if (narr && groups.past / narr >= 0.6) { main = 'past'; message = 'This text is mostly written in the past tense. That is usual for stories, recounts, diaries and reports about things that have happened.'; }
    else if (narr && groups.present / narr >= 0.6) { main = 'present'; message = 'This text is mostly written in the present tense. That is usual for information texts, explanations and descriptions of how things are.'; }
    else if (narr && groups.future / narr >= 0.6) { main = 'future'; message = 'This text is mostly about the future: plans, predictions or promises.'; }
    else message = 'This text uses a mix of tenses. That can be fine (for example, a story with speech in it), but check that each change of tense is on purpose.';
    const speechCount = phrases.filter((p) => p.inSpeech).length;
    const notes = [];
    if (speechCount) notes.push(`${speechCount} verb${speechCount === 1 ? ' is' : 's are'} inside direct speech. Characters often speak in the present tense, even when the story is in the past tense.`);
    if (main === 'past') {
      const odd = phrases.filter((p) => !p.inSpeech && TENSES[p.key].group === 'present' && p.key === 'simple-present');
      if (odd.length) notes.push(`Check these present-tense verbs in a past-tense text: ${odd.map((p) => q(p.text)).join(', ')}. Are they facts that are always true, or should they be in the past tense?`);
      if (counts['past-perfect']) notes.push('The past perfect (had + past participle) is used to show what happened earlier. It is a sign of confident writing.');
    }
    if (phrases.some((p) => p.passive)) notes.push('Some verbs are in the passive voice (e.g. ‘was eaten’): the subject has something done to it, rather than doing the action.');
    return { counts, groups, main, message, notes };
  }

  return { TENSES, analyse };
});
