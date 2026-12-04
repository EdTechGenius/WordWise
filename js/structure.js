/*
 * structure.js — how a text is organised: paragraphs, topic sentences,
 * paragraph openers, linking words (cohesion) within and between paragraphs,
 * and the types of sentence used (simple, compound, complex; statement,
 * question, exclamation, command).
 *
 *   Structure.analyse(analysis, tenses) -> { paragraphs, sentences, devices, summary }
 * where analysis = Grammar.analyse(text) and tenses = Tenses.analyse(analysis).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Structure = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // linking words and phrases, by the job they do
  const LINKS = {
    time: {
      label: 'Time and sequence', colour: '#1864AB', soft: '#E7F5FF',
      explain: 'shows when things happen and the order of events',
      words: ['first of all', 'first', 'firstly', 'secondly', 'thirdly', 'then', 'next', 'after that', 'afterwards', 'later', 'later that day',
        'finally', 'eventually', 'meanwhile', 'suddenly', 'soon', 'soon after', 'before long', 'at last', 'in the end', 'the next day',
        'the following day', 'one day', 'one morning', 'one evening', 'one night', 'that night', 'that morning', 'moments later',
        'a few minutes later', 'earlier', 'at first', 'immediately', 'by the time', 'as soon as', 'after a while', 'lastly', 'at the same time',
        'every night', 'every day', 'every morning', 'one stormy evening', 'long ago', 'once upon a time', 'the day before', 'nowadays'],
    },
    addition: {
      label: 'Adding more', colour: '#237032', soft: '#EBFBEE',
      explain: 'adds another idea or piece of information',
      words: ['also', 'furthermore', 'moreover', 'in addition', 'additionally', 'as well as', 'what is more', 'besides', 'too', 'another'],
    },
    contrast: {
      label: 'Contrast', colour: '#C92A2A', soft: '#FFF5F5',
      explain: 'shows a different or opposite idea',
      words: ['however', 'on the other hand', 'nevertheless', 'although', 'even though', 'whereas', 'instead', 'despite', 'in contrast',
        'on the contrary', 'unlike', 'otherwise', 'yet', 'but', 'though', 'even so', 'in spite of'],
    },
    cause: {
      label: 'Cause and effect', colour: '#862E9C', soft: '#F8F0FC',
      explain: 'shows a reason why something happens, or its result',
      words: ['because', 'so', 'therefore', 'as a result', 'consequently', 'since', 'thus', 'due to', 'this means', 'which means',
        'so that', 'because of', 'for this reason'],
    },
    example: {
      label: 'Giving examples', colour: '#0B7285', soft: '#E3FAFC',
      explain: 'introduces an example',
      words: ['for example', 'for instance', 'such as', 'including', 'in particular', 'especially'],
    },
    summary: {
      label: 'Summing up', colour: '#C2410C', soft: '#FFF4E6',
      explain: 'sums up or ends the text',
      words: ['in conclusion', 'to sum up', 'overall', 'in summary', 'all in all', 'to conclude', 'in short'],
    },
  };
  // words that are only links when they start a sentence
  const START_ONLY = new Set(['then', 'first', 'next', 'later', 'finally', 'soon', 'too', 'another', 'yet', 'so', 'since', 'unlike', 'though', 'especially', 'including', 'also', 'earlier']);
  const COORD = new Set(['and', 'but', 'or', 'so', 'yet', 'nor']);
  const REFERRING = new Set(['he', 'she', 'it', 'they', 'him', 'her', 'them', 'his', 'its', 'their', 'hers', 'theirs']);
  const DEMONSTRATIVE = new Set(['this', 'these', 'that', 'those']);
  const STOP = new Set('thing things time way lot lots people person day part kind something anything nothing everything'.split(' '));
  const q = (s) => `‘${s}’`;
  const lower = (s) => String(s || '').toLowerCase().replace(/’/g, "'");
  const bare = (s) => lower(s).replace(/[^a-z'-]/g, '').replace(/'s$/, '');

  function analyse(analysis, tenses) {
    if (!tenses && typeof window !== "undefined" && window.Tenses) tenses = window.Tenses.analyse(analysis);
    if (!tenses && typeof require === "function") { try { tenses = require("./tenses.js").analyse(analysis); } catch (e) { /* run without tense information */ } }
    const tokens = analysis.tokens;
    const paras = analysis.paragraphs.filter((p) => !p.blank && p.tokens.length);
    const devices = [];
    const sentences = [];
    const sentIds = Array.from(new Set(tokens.map((t) => t.sentence)));
    const tokIndex = new Map(tokens.map((t, i) => [t, i]));
    const phrasesBySent = {};
    (tenses ? tenses.phrases : []).forEach((p) => { (phrasesBySent[p.sentence] = phrasesBySent[p.sentence] || []).push(p); });

    // ---- sentences: type and structure
    sentIds.forEach((sid) => {
      const ts = tokens.filter((t) => t.sentence === sid);
      const words = ts.filter((t) => /[A-Za-z0-9]/.test(t.text));
      if (!words.length) return;
      const text = ts.map((t, k) => (k ? t.pre : '') + t.text + t.post).join('').trim();
      const ph = phrasesBySent[sid] || [];
      const end = text.replace(/[”"’')\s]+$/, '').slice(-1);
      let kind = 'statement';
      if (end === '?') kind = 'question';
      else if (end === '!') kind = 'exclamation';
      if (ph.length && ph[0].key === 'command' && kind !== 'question') kind = 'command';
      const subordinate = words.some((t) => t.cls === 'conjunction' && t.sub === 'subordinating') || words.some((t) => t.cls === 'pronoun' && t.sub === 'relative');
      const coord = words.some((t, k) => k > 0 && COORD.has(bare(t.text)) && t.cls === 'conjunction');
      const clauses = ph.filter((p) => p.key !== 'command' || true).length;
      let shape = 'simple';
      if (subordinate && clauses >= 2) shape = 'complex';
      else if (coord && clauses >= 2) shape = 'compound';
      else if (subordinate && clauses >= 1 && words.length > 6) shape = 'complex';
      const para = paras.findIndex((p) => p.tokens.some((t) => t.sentence === sid));
      sentences.push({ id: sid, para, text, kind, shape, words: words.length, clauses, opener: openerOf(words) });
    });

    // ---- linking words and phrases
    const sentStartIdx = new Set(sentIds.map((sid) => tokens.findIndex((t) => t.sentence === sid)));
    for (let i = 0; i < tokens.length; i++) {
      const found = matchLink(tokens, i);
      if (!found) continue;
      const { func, phrase, len } = found;
      const atStart = sentStartIdx.has(i);
      if (START_ONLY.has(phrase) && !atStart) continue;
      if (['but', 'so', 'yet'].includes(phrase) && !atStart && tokens[i].cls !== 'conjunction') continue;
      devices.push({
        type: 'link', func, ids: range(i, len), text: tokens.slice(i, i + len).map((t) => t.text).join(' '),
        atStart, sentence: tokens[i].sentence,
        explain: `${q(tokens.slice(i, i + len).map((t) => t.text).join(' '))} is a linking ${len > 1 ? 'phrase' : 'word'}${atStart ? ' at the start of the sentence' : ''}: it ${LINKS[func].explain}.`,
      });
      i += len - 1;
    }

    // ---- pronouns and "this/these" that point back to something earlier
    const people = [];
    tokens.forEach((t, i) => {
      if (t.cls === 'propernoun') people.push({ name: t.text.replace(/[’']s$/, ''), i });
      const w = bare(t.text);
      const isRef = REFERRING.has(w) && ['pronoun', 'determiner'].includes(t.cls);
      const isDemo = DEMONSTRATIVE.has(w) && t.cls === 'determiner';
      if (!isRef && !isDemo) return;
      if (!sentStartIdx.has(i) && !isDemo && !isParaStart(paras, t)) return;     // only highlight the ones that start sentences
      const earlier = people.filter((p) => p.i < i).map((p) => p.name);
      const distinct = Array.from(new Set(earlier));
      let explain;
      if (isDemo) explain = `${q(t.text + ' ' + (tokens[i + 1] ? tokens[i + 1].text : ''))} points back to something already mentioned, which links this part of the text to what came before.`;
      else if ((w === 'she' || w === 'he' || w === 'her' || w === 'his') && distinct.length === 1) explain = `The pronoun ${q(t.text)} refers back to ${q(distinct[0])}. Using a pronoun avoids repeating the name and links the sentences together.`;
      else explain = `The pronoun ${q(t.text)} refers back to someone or something already mentioned. This links the sentence to what came before.`;
      devices.push({ type: 'pronoun', ids: [i], text: t.text, sentence: t.sentence, explain });
    });

    // ---- key words repeated between paragraphs
    const keyWords = paras.map((p) => {
      const m = new Map();
      p.tokens.forEach((t) => {
        if (!['noun', 'propernoun'].includes(t.cls)) return;
        const k = (t.root || bare(t.text)).toLowerCase();
        if (k.length < 3 || STOP.has(k)) return;
        if (!m.has(k)) m.set(k, []);
        m.get(k).push(tokIndex.get(t));
      });
      return m;
    });
    const repeats = [];
    for (let pi = 1; pi < paras.length; pi++) {
      for (const [k, ids] of keyWords[pi]) {
        const earlier = keyWords.slice(0, pi).some((m) => m.has(k));
        if (earlier) {
          repeats.push({ para: pi, word: tokens[ids[0]].text.replace(/[’']s$/, '') });
          devices.push({ type: 'repeat', ids: [ids[0]], text: tokens[ids[0]].text, sentence: tokens[ids[0]].sentence,
            explain: `${q(tokens[ids[0]].text)} was also mentioned in an earlier paragraph. Repeating a key word (or using a word that means the same) helps to link the paragraphs together.` });
        }
      }
    }

    // ---- paragraphs
    const paragraphs = paras.map((p, pi) => {
      const sids = Array.from(new Set(p.tokens.map((t) => t.sentence)));
      const ss = sentences.filter((s) => s.para === pi);
      const firstSent = ss[0];
      const opener = firstSent ? firstSent.opener : null;
      const links = [];
      if (pi > 0) {
        const d = devices.filter((x) => x.type === 'link' && x.atStart && x.sentence === sids[0]);
        if (d.length) links.push(`It opens with ${q(d[0].text)}, which ${LINKS[d[0].func].explain}.`);
        else if (opener && opener.fronted) links.push(`It opens with a fronted adverbial (${q(opener.text)}), which moves the reader on.`);
        const pr = devices.filter((x) => x.type === 'pronoun' && x.sentence === sids[0]);
        if (pr.length) links.push(`It uses ${q(pr[0].text)} to refer back to something from before.`);
        const rep = repeats.filter((r) => r.para === pi).map((r) => q(r.word));
        if (rep.length) links.push(`It repeats key words from earlier: ${rep.slice(0, 4).join(', ')}.`);
        const speech = /^\s*["“‘']/.test(p.tokens[0].pre + p.tokens[0].text);
        if (speech) links.unshift('It starts on a new line because it is direct speech. In stories, each new speaker starts a new line – this helps the reader follow the conversation.');
        if (!links.length) links.push('There is no obvious link to the paragraph before. Could you add a linking word or phrase at the start?');
      }
      return {
        index: pi, sentences: sids, words: p.tokens.filter((t) => /[A-Za-z0-9]/.test(t.text)).length,
        topic: firstSent ? firstSent.text : '', opener, links,
      };
    });

    return { paragraphs, sentences, devices, summary: summarise(paragraphs, sentences, devices), LINKS };
  }

  function range(i, n) { return Array.from({ length: n }, (_, k) => i + k); }
  function isParaStart(paras, t) { return paras.some((p) => p.tokens[0] === t); }

  function matchLink(tokens, i) {
    let best = null;
    for (const [func, info] of Object.entries(LINKS)) {
      for (const phrase of info.words) {
        const parts = phrase.split(' ');
        let ok = true;
        for (let k = 0; k < parts.length; k++) {
          const t = tokens[i + k];
          if (!t || bare(t.text) !== parts[k] || (k > 0 && t.sentence !== tokens[i].sentence)) { ok = false; break; }
        }
        if (ok && (!best || parts.length > best.len)) best = { func, phrase, len: parts.length };
      }
    }
    return best;
  }

  function openerOf(words) {
    const t0 = words[0];
    if (!t0) return null;
    const commaAt = words.findIndex((t) => /,/.test(t.post));
    const fronted = commaAt >= 0 && commaAt <= 6 && ['adverb', 'preposition', 'conjunction', 'determiner', 'adjective', 'verb'].includes(t0.cls) && !/^(i|he|she|they|we|you|it)$/i.test(t0.text);
    const text = fronted ? words.slice(0, commaAt + 1).map((t) => t.text).join(' ') : t0.text;
    return { text, first: bare(t0.text), fronted };
  }

  function summarise(paragraphs, sentences, devices) {
    const kinds = { statement: 0, question: 0, exclamation: 0, command: 0 };
    const shapes = { simple: 0, compound: 0, complex: 0 };
    sentences.forEach((s) => { kinds[s.kind]++; shapes[s.shape]++; });
    const funcs = {};
    devices.filter((d) => d.type === 'link').forEach((d) => { funcs[d.func] = (funcs[d.func] || 0) + 1; });
    const avg = sentences.length ? Math.round(sentences.reduce((a, s) => a + s.words, 0) / sentences.length) : 0;
    const tips = [];
    if (paragraphs.length === 1 && sentences.length >= 6) {
      tips.push('All of this text is in one paragraph. Start a new paragraph when the time, place, topic or person changes (remember TiPToP: Time, Place, Topic, Person).');
    }
    if (sentences.length >= 4 && shapes.simple === sentences.length) tips.push('All the sentences are simple sentences. Try joining some with a conjunction (and, but, so, because, when…) to make compound or complex sentences.');
    if (sentences.length >= 4 && shapes.simple === 0) tips.push('There are no short, simple sentences. A short sentence can add impact – for example, to build tension.');
    const openers = sentences.map((s) => s.opener && s.opener.first).filter(Boolean);
    const counts = {};
    openers.forEach((o) => { counts[o] = (counts[o] || 0) + 1; });
    const repeated = Object.entries(counts).filter(([w, n]) => n >= 3 && n / openers.length >= 0.3);
    repeated.forEach(([w, n]) => tips.push(`${n} sentences start with ${q(w === 'i' ? 'I' : w.charAt(0).toUpperCase() + w.slice(1))}. Try varying your sentence openers – for example, with a fronted adverbial or a different subject.`));
    if (paragraphs.length > 1 && paragraphs.slice(1).some((p) => p.links[0] && /no obvious link/.test(p.links[0]))) {
      tips.push('Some paragraphs don’t clearly link to the one before. Linking words and phrases (such as ‘Later that day’, ‘However’ or ‘As a result’) help the reader follow the text.');
    }
    if (!Object.keys(funcs).length && sentences.length >= 3) tips.push('No linking words or phrases were found. Words like ‘then’, ‘however’, ‘because’ and ‘for example’ help ideas flow.');
    return { paragraphs: paragraphs.length, sentences: sentences.length, kinds, shapes, funcs, avg, tips };
  }

  const SHAPES = {
    simple: { name: 'Simple sentence', explain: 'has one main clause – one main verb with its subject.', example: 'The dog barked.' },
    compound: { name: 'Compound sentence', explain: 'has two main clauses joined by a coordinating conjunction (and, but, or, so, yet). Each part could be a sentence on its own.', example: 'The dog barked, and the cat ran away.' },
    complex: { name: 'Complex sentence', explain: 'has a main clause and a subordinate clause (starting with a word such as because, when, if, although or who/which). The subordinate clause doesn’t make sense on its own.', example: 'When the dog barked, the cat ran away.' },
  };
  const KINDS = {
    statement: { name: 'Statement', explain: 'tells the reader something. It ends with a full stop.' },
    question: { name: 'Question', explain: 'asks something. It ends with a question mark.' },
    exclamation: { name: 'Exclamation', explain: 'shows strong feeling. It ends with an exclamation mark.' },
    command: { name: 'Command', explain: 'tells someone to do something. It starts with a verb (an imperative).' },
  };

  return { LINKS, SHAPES, KINDS, analyse };
});
