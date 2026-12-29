/*
 * wordhistory.js — where a word comes from, how it splits into syllables,
 * and spelling tips.
 *
 *   history  – from Wiktionary's etymology (CC BY-SA), turned into a short,
 *              child-friendly timeline: Old English brycġ → Middle English brigge → bridge
 *   syllables – Wiktionary's hyphenation where there is one (e.g. hip·po·pot·a·mus);
 *              otherwise a best guess using common spelling rules, checked against
 *              the number of vowel sounds in the pronunciation
 *   tips     – spelling patterns from the primary curriculum (-dge, -tion, silent letters…)
 *
 * Works in the browser (window.WordHistory) and in Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WordHistory = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ------------------------------------------------------------------ languages
  const LANGS = {
    en: 'English', enm: 'Middle English', ang: 'Old English', sco: 'Scots',
    fro: 'Old French', xno: 'Anglo-Norman', frm: 'Middle French', fr: 'French',
    la: 'Latin', 'la-lat': 'Late Latin', 'la-med': 'Medieval Latin', 'la-new': 'New Latin', 'la-vul': 'Vulgar Latin', 'la-cla': 'Latin', ML: 'Medieval Latin', LL: 'Late Latin',
    grc: 'Ancient Greek', el: 'Greek', 'grc-koi': 'Ancient Greek',
    non: 'Old Norse', is: 'Icelandic', da: 'Danish', sv: 'Swedish', no: 'Norwegian', nb: 'Norwegian',
    nl: 'Dutch', dum: 'Middle Dutch', odt: 'Old Dutch', de: 'German', gmh: 'Middle High German', goh: 'Old High German', gml: 'Middle Low German', osx: 'Old Saxon', yi: 'Yiddish',
    it: 'Italian', es: 'Spanish', pt: 'Portuguese', ar: 'Arabic', fa: 'Persian', hi: 'Hindi', ur: 'Urdu', sa: 'Sanskrit', ta: 'Tamil', bn: 'Bengali',
    tr: 'Turkish', ota: 'Ottoman Turkish', he: 'Hebrew', hbo: 'Ancient Hebrew', ru: 'Russian', pl: 'Polish', cs: 'Czech', hu: 'Hungarian', fi: 'Finnish',
    nci: 'Classical Nahuatl', ja: 'Japanese', zh: 'Chinese', cmn: 'Mandarin Chinese', yue: 'Cantonese', ko: 'Korean', ms: 'Malay', nah: 'Nahuatl', qu: 'Quechua',
    cy: 'Welsh', ga: 'Irish', gd: 'Scottish Gaelic', sga: 'Old Irish', kw: 'Cornish', br: 'Breton', cel: 'Celtic',
    'gem-pro': 'Proto-Germanic', 'gmw-pro': 'Proto-West Germanic', 'ine-pro': 'Proto-Indo-European', 'itc-pro': 'Proto-Italic', 'cel-pro': 'Proto-Celtic',
    'sla-pro': 'Proto-Slavic', 'grk-pro': 'Proto-Hellenic', 'iir-pro': 'Proto-Indo-Iranian',
  };
  // a short note for children about the languages that come up most
  const LANG_NOTES = {
    ang: 'the language of the Anglo-Saxons, spoken in England more than 1,000 years ago',
    enm: 'spoken in England about 500 to 900 years ago',
    fro: 'spoken in France about 700 to 1,000 years ago; the Normans brought French words to England after 1066',
    xno: 'the French spoken in England by the Normans after 1066',
    frm: 'spoken in France about 500 to 700 years ago',
    la: 'the language of the ancient Romans', 'la-lat': 'a later form of the Romans’ language', 'la-med': 'Latin used by scholars in the Middle Ages',
    'la-new': 'Latin used by scientists and scholars in the last 500 years', 'la-vul': 'the everyday Latin spoken by ordinary Romans',
    grc: 'spoken in ancient Greece more than 2,000 years ago',
    non: 'the language of the Vikings',
    nci: 'the language of the Aztecs, in what is now Mexico', nah: 'the language of the Aztecs, in what is now Mexico',
    nl: 'many Dutch words came to English with sailors and traders', dum: 'many Dutch words came to English with sailors and traders',
    'gem-pro': 'a very old language that was never written down. Experts have worked out what the words probably were',
    'gmw-pro': 'a very old language that was never written down. Experts have worked out what the words probably were',
    'ine-pro': 'a language spoken thousands of years ago, the ancestor of English, Latin, Greek, Hindi and many more: no one wrote it down',
  };
  let displayNames = null;
  try { displayNames = new Intl.DisplayNames(['en-GB'], { type: 'language' }); } catch (e) { /* older browsers */ }
  function langName(code) {
    if (LANGS[code]) return LANGS[code];
    if (/-pro$/.test(code)) return 'a very old language';
    try {
      const n = displayNames && displayNames.of(code);
      if (n && n !== code) return n;
    } catch (e) { /* not a code it knows */ }
    return '';
  }
  const isProto = (code) => /-pro$/.test(code);

  // ------------------------------------------------------------------ reading the wikitext
  // the ==English== part of a page
  function englishSection(wikitext) {
    const t = String(wikitext || '');
    const i = t.search(/^==\s*English\s*==\s*$/m);
    if (i < 0) return '';
    const rest = t.slice(i);
    const next = rest.slice(5).search(/^==[^=].*==\s*$/m);
    return next < 0 ? rest : rest.slice(0, next + 5);
  }
  // the text under a heading (not including deeper headings)
  function sectionBody(text, title) {
    const re = new RegExp('^(=+)\\s*' + title + '[^=\\n]*\\1\\s*$', 'm');
    const m = re.exec(text);
    if (!m) return '';
    const after = text.slice(m.index + m[0].length);
    const end = after.search(/^=+[^=\n].*=+\s*$/m);
    return (end < 0 ? after : after.slice(0, end)).trim();
  }

  // split "a|b|t=c" at the top level (not inside nested templates or links)
  function splitArgs(s) {
    const out = [];
    let depth = 0; let cur = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i]; const two = s.slice(i, i + 2);
      if (two === '{{' || two === '[[') { depth++; cur += two; i++; continue; }
      if ((two === '}}' || two === ']]') && depth > 0) { depth--; cur += two; i++; continue; }
      if (c === '|' && depth === 0) { out.push(cur); cur = ''; continue; }
      cur += c;
    }
    out.push(cur);
    const pos = []; const named = {};
    out.forEach((a) => {
      const m = /^\s*([a-z][a-z0-9_]*)\s*=([\s\S]*)$/i.exec(a);
      if (m) named[m[1].toLowerCase()] = m[2].trim(); else pos.push(a.trim());
    });
    return { pos, named };
  }

  // find the templates at the top level of a piece of wikitext
  function templates(text) {
    const out = [];
    let i = 0;
    while ((i = text.indexOf('{{', i)) >= 0) {
      let depth = 0; let j = i;
      for (; j < text.length - 1; j++) {
        if (text.startsWith('{{', j)) { depth++; j++; } else if (text.startsWith('}}', j)) { depth--; j++; if (depth === 0) break; }
      }
      const inner = text.slice(i + 2, j - 1);
      const bar = inner.indexOf('|');
      const name = (bar < 0 ? inner : inner.slice(0, bar)).trim();
      out.push({ start: i, end: j + 1, name, args: splitArgs(bar < 0 ? '' : inner.slice(bar + 1)) });
      i = j + 1;
    }
    return out;
  }

  const latin = (s) => /^[\p{Script=Latin}\p{M}\s'’*\-.()]+$/u.test(s || '');
  const short = (g) => String(g || '').split(/[;,]/)[0].trim();
  const plain = (s) => String(s || '').replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?/g, '').replace(/<[^>]+>/g, '').trim();
  function termOf(a, n) {
    const t = plain(a.pos[n + 1] || a.pos[n] || '');
    if (!t || t === '-') return '';
    if (latin(t)) return t;
    return a.named.tr ? `${t} (${plain(a.named.tr)})` : t;
  }
  const gloss = (a, n) => plain(a.named.t || a.named.gloss || a.pos[n] || '');

  const ETYM = new Set(['inh', 'inh+', 'der', 'der+', 'bor', 'bor+', 'lbor', 'slbor', 'obor', 'ubor', 'lbor+', 'inherited', 'derived', 'borrowed', 'learned borrowing', 'calque', 'cal', 'clq', 'semantic loan', 'sl']);
  const MENTION = new Set(['m', 'l', 'll', 'mention', 'link', 'm+']);
  const COG = new Set(['cog', 'cognate', 'noncog', 'ncog', 'nc', 'noncognate']);
  const AFFIX = new Set(['af', 'affix', 'suf', 'suffix', 'pre', 'prefix', 'compound', 'com', 'confix', 'con', 'blend', 'surf']);

  function affixParts(name, a) {
    const items = a.pos.slice(1).filter((x) => x && x !== '-');
    if (name === 'suf' || name === 'suffix') return items.map((x, i) => (i > 0 && !/^-/.test(x) ? '-' + x : x));
    if (name === 'pre' || name === 'prefix') return items.map((x, i) => (i === 0 && !/-$/.test(x) ? x + '-' : x));
    return items;
  }

  // render a paragraph of etymology wikitext as plain English
  function renderText(text) {
    let s = String(text || '').replace(/\[\[(?:File|Image):[^\n]*\]\]/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '');
    const ts = templates(s);
    let out = ''; let last = 0;
    ts.forEach((t) => {
      out += s.slice(last, t.start);
      last = t.end;
      const n = t.name.toLowerCase(); const a = t.args;
      if (ETYM.has(n)) {
        const code = a.pos[1];
        const word = termOf(a, 2);
        const lead = /\+$/.test(n) ? ({ 'inh+': 'Inherited from ', 'der+': 'From ', 'bor+': 'Borrowed from ', 'lbor+': 'Borrowed from ' })[n] : '';
        const g = gloss(a, 4);
        out += `${lead}${langName(code)}${word ? ' ' + word : ''}${g ? ` (‘${g}’)` : ''}`;
      } else if (MENTION.has(n)) {
        const word = termOf(a, 1); const g = gloss(a, 3);
        out += `${word}${g ? ` (‘${g}’)` : ''}`;
      } else if (COG.has(n)) {
        const g = gloss(a, 3); const word = termOf(a, 1);
        out += `${langName(a.pos[0])}${word ? ' ' + word : ''}${g ? ` (‘${g}’)` : ''}`;
      } else if (AFFIX.has(n)) {
        out += affixParts(n, a).map(plain).join(' + ');
      } else if (n === 'unc' || n === 'unk') {
        out += n === 'unc' ? 'uncertain' : 'unknown';
      } else if (n === 'etydate') {
        out += a.pos[0] ? `First recorded ${/^c\./.test(a.pos[0]) ? 'around ' + a.pos[0].slice(2) : 'in the ' + a.pos[0]}` : '';
      } else if (n === 'w' || n === 'lg' || n === 'taxlink') {
        out += plain(a.pos[1] || a.pos[0]);
      } else if (n === 'qualifier' || n === 'q' || n === 'i') {
        out += `(${plain(a.pos[0])})`;
      } else if (n === 'ipa' || n === 'ipachar') {
        out += plain(a.pos[0]);
      }
      // anything else (tree boxes, references, maintenance tags) is left out
    });
    out += s.slice(last);
    return plain(out).replace(/''/g, '').replace(/\s+([,.;:)])/g, '$1').replace(/\(\s*\)/g, '').replace(/,\s*,/g, ',')
      .replace(/^[\s,.;:]+/, '').replace(/\s{2,}/g, ' ').replace(/\.\s*\./g, '.').trim();
  }

  // the "From X, from Y, from Z" chain as a list, newest first
  function chainOf(text) {
    const steps = [];
    let parts = [];
    let date = '';
    let prevEnd = 0;
    templates(text).forEach((t) => {
      const n = t.name.toLowerCase(); const a = t.args;
      const between = text.slice(prevEnd, t.start);
      prevEnd = t.end;
      if (ETYM.has(n)) {
        const code = a.pos[1];
        const word = plain(a.pos[2]) === '-' ? '' : plain(a.pos[3] || a.pos[2]);
        if (code && code !== 'en') steps.push({ code, lang: langName(code), word, gloss: gloss(a, 4), proto: isProto(code), bits: [] });
      } else if (AFFIX.has(n) && !parts.length) {
        if ((a.pos[0] || '') === 'en' || !a.pos[0]) parts = affixParts(n, a).map(plain);
      } else if (MENTION.has(n) && steps.length) {
        const st = steps[steps.length - 1];
        if (a.pos[0] !== st.code) return;
        const word = plain(a.pos[2] || a.pos[1]); const g = gloss(a, 3);
        if (!st.word) { st.word = word === '-' ? '' : word; st.gloss = st.gloss || g; return; }
        st.bits.push({ word, gloss: g, plus: /\+/.test(between) });
      } else if ((n === 'etymon' || n === 'ety') && !parts.length) {
        // {{ety|en|:af|happy|-ness}} – a word made from parts
        const k = a.pos.findIndex((x) => /^:(af|affix|suf|pre|compound|com)$/.test(x));
        if (k > 0) parts = a.pos.slice(k + 1).filter((x) => x && !/[:<]/.test(x)).map(plain);
      } else if (n === 'etydate' && a.pos[0]) date = a.pos[0];
    });
    // words built from two older words: δεινός + σαῦρος, ἵππος + ποταμός
    steps.forEach((st) => {
      const b = st.bits;
      if (b[0] && b[0].plus) st.combo = [{ word: st.word, gloss: st.gloss }].concat(b.filter((x, i) => i === 0 || x.plus));
      else if (b[1] && b[1].plus) st.combo = [b[0]].concat(b.slice(1).filter((x) => x.plus));
      delete st.bits;
    });
    // one step per language (Latin, Late Latin and New Latin count as one)
    const fam = (c) => (/^la(-|$)/.test(c) ? 'la' : c);
    const seen = new Set();
    const chain = steps.filter((st) => { const f = fam(st.code); if (!st.lang || seen.has(f)) return false; seen.add(f); return true; });
    return { chain, parts, date };
  }

  function firstParagraph(body) {
    const lines = String(body || '').replace(/\[\[(?:File|Image):[^\n]*\]\]/gi, '').split('\n').map((l) => l.trim()).filter(Boolean);
    const ety = lines.filter((l) => /^\{\{(etymon|ety)\|/i.test(l)).join('\n');
    const text = lines.find((l) => !/^\{\{(etymon|ety|root|word|wikipedia|wp|was wotd|picdic|rfe|rfv-etym|col-top|col-bottom|col|top2|bottom|multiple images|slim-wikipedia|dercat|PIE word|doublet|displaced)\b/i.test(l) && !/^[*:#|]/.test(l)) || '';
    return { text, ety };
  }

  // the first sentence (a full stop outside templates, followed by a capital letter)
  function firstSentence(text) {
    let depth = 0;
    for (let i = 0; i < text.length - 2; i++) {
      if (text.startsWith('{{', i)) { depth++; i++; continue; }
      if (text.startsWith('}}', i)) { depth--; i++; continue; }
      if (depth === 0 && text[i] === '.' && /\s/.test(text[i + 1]) && /[A-Z{]/.test(text.slice(i + 2).trimStart()[0] || '')) {
        const next = text.slice(i + 1).trimStart();
        if (/^\{\{etydate/i.test(next)) continue;
        return text.slice(0, i + 1);
      }
    }
    return text;
  }

  /** Read a Wiktionary page (or just its English part). */
  function parseEntry(wikitext, word) {
    const en = englishSection(wikitext) || String(wikitext || '');
    const etyBody = sectionBody(en, 'Etymology');
    const pron = sectionBody(en, 'Pronunciation') || en;
    const fp = firstParagraph(etyBody);
    const para = fp.text;
    const { chain, parts, date } = chainOf(fp.ety + '\n' + firstSentence(para));
    const dm = /\{\{etydate\|([^}|]+)/i.exec(para);
    // hyphenation: the first one given
    let hyph = null;
    for (const t of templates(pron)) {
      const n = t.name.toLowerCase();
      if ((n === 'hyphenation' || n === 'hyph') && (t.args.pos[0] || '') === 'en') {
        const first = [];
        for (const x of t.args.pos.slice(1)) { if (x === '') break; first.push(x.replace(/​/g, '')); }
        if (first.length && first.join('').toLowerCase().replace(/[^a-z]/g, '') === String(word || first.join('')).toLowerCase().replace(/[^a-z]/g, '')) { hyph = first; break; }
      }
    }
    // pronunciation: British (UK / RP) if given, otherwise the first
    const ipas = [];
    for (const t of templates(pron)) {
      if (t.name.toLowerCase() === 'ipa' && t.args.pos[0] === 'en') {
        const a = (t.args.named.a || '').toUpperCase();
        t.args.pos.slice(1).filter((x) => /^\//.test(x)).forEach((x) => ipas.push({ ipa: x, uk: /UK|RP|GB/.test(a) || !a }));
      }
    }
    const ipa = (ipas.find((x) => x.uk) || ipas[0] || {}).ipa || '';
    // the plain-English version: the first two sentences
    let text = renderText(para);
    const cut = text.split(/(?<=\.)\s+(?=[A-Z])/).slice(0, 2).join(' ');
    text = cut.length > 360 ? cut.slice(0, 340).replace(/[,;]?\s+\S*$/, '') + '…' : cut;
    return { text, chain, parts, date: date || (dm ? dm[1].trim() : ''), hyph, ipa };
  }

  // ------------------------------------------------------------------ fetching
  const Safe = typeof Safety !== 'undefined' ? Safety : (typeof require === 'function' ? require('./safety.js') : null);
  const API = 'https://en.wiktionary.org/w/api.php?format=json&formatversion=2&origin=*&redirects=1&action=parse';
  const memo = new Map();
  async function fetchJSON(url) {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }
  /** Look a word up on Wiktionary. Resolves to null if there is no English entry. */
  function lookup(word) {
    const w = String(word || '').trim().toLowerCase();
    if (!w || (Safe && Safe.lookUp(w) !== 'ok')) return Promise.resolve(null);
    if (memo.has(w)) return memo.get(w);
    const p = (async () => {
      const page = encodeURIComponent(w);
      const secs = await fetchJSON(`${API}&prop=sections&page=${page}`);
      if (!secs || !secs.parse) return null;
      const list = secs.parse.sections || [];
      const enI = list.findIndex((s) => s.level === '2' && s.line === 'English');
      if (enI < 0) return null;
      let endI = list.findIndex((s, i) => i > enI && s.level === '2');
      if (endI < 0) endI = list.length;
      const inEnglish = list.slice(enI + 1, endI);
      const ety = inEnglish.find((s) => /^Etymology/.test(s.line));
      const pron = inEnglish.find((s) => /^Pronunciation/.test(s.line));
      const get = (s) => (s ? fetchJSON(`${API}&prop=wikitext&page=${page}&section=${s.index}`).then((j) => (j.parse && j.parse.wikitext) || '') : '');
      const [e, pr] = await Promise.all([get(ety), pron && (!ety || pron.index !== ety.index) ? get(pron) : '']);
      const entry = parseEntry(`==English==\n${e}\n${pr}`, w);
      // the history is written for adults too: leave it out if anything in it isn't suitable
      if (entry && Safe && !Safe.okText(JSON.stringify([entry.text, entry.chain, entry.parts]))) return null;
      return entry;
    })();
    memo.set(w, p);
    p.catch(() => memo.delete(w));
    return p;
  }

  // ------------------------------------------------------------------ syllables
  const IPA_VOWELS = 'aeiouyæɑɒɔəɘɛɜɞɪʊʌɐøœɤɯɨʉɵʏ';
  /** How many syllables the pronunciation has, or 0 if unknown. */
  function ipaSyllables(ipa) {
    let s = String(ipa || '').split(/[,;]/)[0].replace(/[/[\]ˈˌ.ːˑ()‿]/g, '').replace(/̯./g, '');
    s = s.replace(/[͜͡]/g, '');
    if (!s) return 0;
    let n = 0; let inV = false;
    for (const ch of s.normalize('NFD')) {
      if (ch === '̩') { n++; continue; }          // syllabic consonant, e.g. button /ˈbʌt.n̩/
      if (/\p{M}/u.test(ch)) continue;
      const v = IPA_VOWELS.includes(ch);
      if (v && !inV) n++;
      inV = v;
    }
    return n;
  }

  const DIGRAPHS = ['tch', 'ch', 'sh', 'th', 'ph', 'wh', 'ck', 'gh', 'qu', 'ng'];
  const HIATUS = ['ia', 'io', 'iu', 'eo', 'ua', 'uo', 'ue', 'ea', 'ie', 'ui', 'oe', 'oa', 'ae', 'ei'];
  /** A best guess at the syllables, using common spelling rules. */
  function guessSyllables(word, target) {
    const w = String(word || '').toLowerCase();
    if (!/^[a-z]+$/.test(w)) return [word];
    const isV = (i) => {
      const c = w[i];
      if ('aeiou'.includes(c)) return !(c === 'u' && w[i - 1] === 'q');
      if (c === 'y') return i > 0 && !'aeiou'.includes(w[i - 1]);
      return false;
    };
    // vowel groups
    let groups = [];
    for (let i = 0; i < w.length; i++) {
      if (isV(i)) { const s = i; while (i + 1 < w.length && isV(i + 1)) i++; groups.push([s, i]); }
    }
    // silent endings: final e (but not consonant + le), -es, -ed (except after t/d)
    const last = groups[groups.length - 1];
    if (groups.length > 1 && last) {
      const end = w.slice(last[0]);
      if ((end === 'e' && !/[^aeiou]le$/.test(w)) || (end === 'es' && !/(s|x|z|ch|sh|[cg])es$/.test(w)) || (end === 'ed' && !/[td]ed$/.test(w))) groups.pop();
    }
    // two vowel sounds written together (cre-ate, li-on)
    if (target && groups.length < target) {
      groups = groups.flatMap((g) => {
        if (groups.length >= target || g[1] === g[0]) return [g];
        const pair = w.slice(g[0], g[0] + 2);
        if (HIATUS.includes(pair) && g[1] - g[0] === 1) { target--; return [[g[0], g[0]], [g[0] + 1, g[1]]]; }
        return [g];
      });
    }
    if (groups.length <= 1) return [w];
    // where to cut between two vowel groups
    const cuts = [];
    for (let k = 0; k < groups.length - 1; k++) {
      const a = groups[k][1] + 1; const b = groups[k + 1][0];
      const cons = w.slice(a, b);
      // treat digraphs as one sound
      const units = [];
      for (let i = 0; i < cons.length;) {
        const d = DIGRAPHS.find((x) => cons.startsWith(x, i));
        units.push(d || cons[i]); i += d ? d.length : 1;
      }
      let cut;
      if (units.length === 0) cut = b;
      else if (/[^aeiou]le$/.test(w) && k === groups.length - 2 && b === w.length - 1 && units.length >= 2) cut = b - 2;   // ta-ble, lit-tle, cas-tle
      else if (units.length === 1) cut = ['x', 'ck'].includes(units[0]) ? b : a;                                     // ti-ger, tax-i
      else if (units.length === 2 && /^[bcdfgpt]$/.test(units[0]) && /^[rl]$/.test(units[1]) && !(units[0] === 't' && units[1] === 'l')) cut = a;   // a-pron, se-cret
      else cut = a + units[0].length;                                                                                // hap-py, mon-ster
      cuts.push(cut);
    }
    const out = []; let prev = 0;
    cuts.forEach((c) => { out.push(w.slice(prev, c)); prev = c; });
    out.push(w.slice(prev));
    return out.filter(Boolean);
  }

  /** { parts: ['beau','ti','ful'], sure: true|false } */
  function syllables(word, entry, morphemes) {
    const w = String(word || '').toLowerCase();
    if (entry && entry.hyph && entry.hyph.join('').toLowerCase() === w) return { parts: entry.hyph.map((x) => x.toLowerCase()), sure: true };
    const target = entry && entry.ipa ? ipaSyllables(entry.ipa) : 0;
    if (target === 1) return { parts: [w], sure: true };
    // if the word is made of parts (photo + graph), split each part on its own
    const pieces = (morphemes || (entry && entry.parts) || []).map((x) => String(x).toLowerCase().replace(/-/g, ''));
    let guess;
    if (pieces.length > 1 && pieces.join('') === w) guess = pieces.flatMap((x) => guessSyllables(x));
    else guess = guessSyllables(w, target);
    return { parts: guess, sure: false, count: target || guess.length };
  }

  // ------------------------------------------------------------------ spelling tips
  // [regex, tip, examples, optional test on the pronunciation]
  const TIPS = [
    [/dge/, 'After a short vowel, the ‘j’ sound at the end of a word is spelt ‘dge’.', 'bridge, badge, hedge, fudge'],
    [/[^d](ge)$/, 'After other sounds, the ‘j’ sound at the end of a word is spelt ‘ge’.', 'huge, large, cage, orange', (ipa) => /d͡?ʒ\/?$/.test(ipa)],
    [/tch/, 'After a short vowel, the ‘ch’ sound is often spelt ‘tch’.', 'catch, kitchen, stretch (but: much, such, rich, which)'],
    [/ck/, '‘ck’ is used straight after a short vowel.', 'duck, back, pocket, chicken'],
    [/^kn/, 'The ‘k’ is silent in ‘kn’ at the start of a word: a spelling left over from Old English, when it was said out loud!', 'knee, knight, knock, know'],
    [/^gn|gn$/, 'The ‘g’ is silent in ‘gn’.', 'gnat, gnome, sign, design'],
    [/^wr/, 'The ‘w’ is silent in ‘wr’ at the start of a word.', 'write, wrong, wrist, wrap'],
    [/mb$/, 'The ‘b’ is silent in ‘mb’ at the end of a word.', 'lamb, thumb, climb, comb'],
    [/igh/, '‘igh’ makes the long ‘i’ sound.', 'night, light, high, bright'],
    [/ough/, '‘ough’ is tricky. It makes lots of different sounds.', 'though, through, cough, rough, bought'],
    [/ph/, '‘ph’ makes an ‘f’ sound. It is often a clue that a word came from Greek.', 'photo, dolphin, alphabet, elephant'],
    [/ch/, '‘ch’ making a ‘k’ sound is often a clue that a word came from Greek.', 'school, chorus, character, echo', (ipa) => /k/.test(ipa) && !/t͡?ʃ/.test(ipa)],
    [/^wh/, '‘wh’ at the start of a word sounds like ‘w’.', 'what, when, where, whisper, wheel'],
    [/qu/, '‘q’ is almost always followed by ‘u’.', 'queen, quick, question, square'],
    [/(?<!s)sion$/, '‘-sion’ often makes a ‘zhun’ sound.', 'television, decision, explosion', (ipa) => /ʒ/.test(ipa)],
    [/ssion$/, '‘-ssion’ is used when the root word ends in ‘ss’ or ‘mit’.', 'discussion, permission, admission'],
    [/tion$/, '‘-tion’ is the most common spelling of the ‘shun’ sound at the end of a word.', 'station, fiction, invention, celebration'],
    [/cian$/, '‘-cian’ is used for people’s jobs, when the root word ends in ‘c’ or ‘cs’.', 'musician, magician, electrician'],
    [/(?:c|t)ious$/, '‘-cious’ and ‘-tious’ make a ‘shus’ sound.', 'vicious, delicious, ambitious, cautious'],
    [/ous$/, '‘-ous’ means ‘full of’. It is spelt o-u-s.', 'famous, enormous, dangerous, nervous'],
    [/(?:c|t)ial$/, '‘-cial’ and ‘-tial’ make a ‘shul’ sound.', 'special, official, partial, essential'],
    [/ture$/, '‘-ture’ makes a ‘cher’ sound at the end of a word.', 'picture, adventure, creature, mixture'],
    [/sure$/, '‘-sure’ makes a ‘zher’ sound at the end of a word.', 'treasure, measure, pleasure, enclosure', (ipa) => /ʒ/.test(ipa)],
    [/[^aeiou](el)$/, '‘-el’ at the end of a word is less common than ‘-le’. It often comes after m, n, r, s, v and w.', 'camel, tunnel, travel, towel'],
    [/[^aeiou](al)$/, 'Many adjectives end in ‘-al’.', 'metal, hospital, animal, magical'],
    [/ful$/, 'The suffix ‘-ful’ has only one ‘l’.', 'beautiful, careful, wonderful, hopeful'],
    [/(?:ible|able)$/, '‘-able’ is more common than ‘-ible’. If you can hear a whole word before it, it is usually ‘-able’.', 'enjoyable, comfortable (but: horrible, terrible)'],
    [/s(t)(?:le|en)$/, 'The ‘t’ is silent in ‘-stle’ and ‘-sten’.', 'castle, whistle, listen, fasten'],
    [/[^aeiou](le)$/, '‘-le’ is the most common spelling of the ‘l’ sound at the end of a word.', 'table, apple, little, middle'],
    [/cei/, '‘i before e, except after c’: when the sound is ‘ee’.', 'receive, ceiling, deceive'],
    [/ie/, '‘ie’ and ‘ei’ are easy to mix up: say the word slowly and picture it.', 'field, piece, believe, friend', (ipa) => /iː/.test(ipa)],
    [/^[^aeiou]*[aeiou](ff|ll|ss|zz)$/, 'In short words, ‘f’, ‘l’, ‘s’ and ‘z’ are usually doubled after a short vowel.', 'off, well, miss, buzz'],
    [/c[eiy]/, '‘c’ makes an ‘s’ sound when it comes before e, i or y.', 'city, ice, circle, bicycle'],
    [/(?:^|[^aeiou])(wa)/, 'After ‘w’, the letter ‘a’ often makes an ‘o’ sound.', 'want, watch, swan, wander', (ipa) => /wɒ/.test(ipa)],
    [/wor/, 'After ‘w’, ‘or’ often makes an ‘ur’ sound.', 'word, work, worm, world', (ipa) => /wɜ/.test(ipa)],
    [/ey$/, '‘-ey’ at the end of a word makes an ‘ee’ sound.', 'key, monkey, donkey, valley', (ipa) => /iː?\/?$/.test(ipa)],
    [/ou/, '‘ou’ making a short ‘u’ sound is a tricky spelling.', 'young, touch, double, trouble', (ipa) => /ʌ/.test(ipa) && !/aʊ/.test(ipa)],
  ];
  /** Spelling tips for a word: [{ start, end, tip, examples }] */
  function tips(word, ipa, parts) {
    const w = String(word || '').toLowerCase();
    const out = [];
    TIPS.forEach(([re, tip, examples, test]) => {
      const m = re.exec(w);
      if (!m) return;
      if (test && !test(String(ipa || ''))) return;
      // highlight only the letters the tip is about (the bracketed part of the pattern, if there is one)
      const text = m[1] || m[0];
      const start = m.index + m[0].lastIndexOf(text);
      if (out.some((o) => start < o.end && start + text.length > o.start)) return;   // one tip per letter
      out.push({ start, end: start + text.length, tip, examples });
    });
    // rules for adding suffixes, when we know the parts (happy + -ness)
    const ps = (parts || []).map((x) => String(x).toLowerCase());
    if (ps.length >= 2) {
      const base = ps.find((x) => !/^-|-$/.test(x)) || '';
      const suf = ps.find((x) => /^-/.test(x)) || '';
      const sx = suf.replace(/^-/, '');
      const at = base ? w.indexOf(base.slice(0, -1)) : -1;
      if (base && sx && at >= 0) {
        const stem = base.slice(0, -1);
        const end = at + stem.length;
        if (/[^aeiou]y$/.test(base) && w.startsWith(stem + 'i', at) && !/^ing/.test(sx)) {
          out.push({ start: end, end: end + 1, tip: `When a word ends in a consonant + ‘y’, change the ‘y’ to ‘i’ before adding a suffix: ${base} → ${w}.`, examples: 'happy → happiness, carry → carried, beauty → beautiful' });
        } else if (/e$/.test(base) && !w.startsWith(base, at) && /^[aeiouy]/.test(sx)) {
          out.push({ start: end - 1, end: end, tip: `Drop the ‘e’ at the end of ‘${base}’ before adding a suffix that starts with a vowel: ${base} → ${w}.`, examples: 'hope → hoping, make → making, love → lovable' });
        } else if (w.startsWith(base + base.slice(-1), at) && /^[aeiouy]/.test(sx)) {
          out.push({ start: at + base.length - 1, end: at + base.length + 1, tip: `Double the last letter of ‘${base}’ before adding ‘${suf}’ (a short vowel followed by one consonant): ${base} → ${w}.`, examples: 'hop → hopping, run → running, big → bigger' });
        }
      }
    }
    // double letters that are easy to forget
    const dbl = /([b-df-hj-np-tv-z])\1/.exec(w);
    if (dbl && !out.some((o) => dbl.index < o.end && dbl.index + 2 > o.start)) {
      out.push({ start: dbl.index, end: dbl.index + 2, tip: `Remember the double ‘${dbl[1]}’.`, examples: '' });
    }
    return out.sort((a, b) => a.start - b.start);
  }

  // ------------------------------------------------------------------ a child-friendly summary
  function summary(word, entry, opts) {
    const o = opts || {};
    if (!entry) return null;
    const chain = entry.chain.filter((s) => (o.proto ? true : !s.proto));
    const oldest = chain[chain.length - 1];
    let fact = '';
    const q = `‘${word}’`;
    const codes = chain.map((st) => st.code);
    const ORIGIN = (c) => (/^la/.test(c) ? 'Latin, the language of the ancient Romans' : c === 'grc' ? 'Ancient Greek, spoken more than 2,000 years ago'
      : c === 'non' ? 'Old Norse, the language of the Vikings' : ['nci', 'nah'].includes(c) ? 'Nahuatl, the language of the Aztecs' : ['fro', 'xno', 'frm', 'fr'].includes(c) ? 'French' : langName(c));
    if (codes.includes('ang')) {
      fact = `${q} is a very old English word. People in England were using it more than 1,000 years ago!`;
      if (oldest && !['ang', 'enm'].includes(oldest.code) && !oldest.proto) fact += ` Before that, it came from ${ORIGIN(oldest.code)}.`;
    } else if (oldest && oldest.code !== 'enm') {
      fact = `${q} ${['fro', 'xno', 'frm', 'fr', 'non', 'es', 'it', 'nl', 'dum', 'de'].includes(oldest.code) ? 'came into English from' : 'comes from'} ${ORIGIN(oldest.code)}${oldest.code === 'non' ? '!' : '.'}`;
      if (codes.includes('enm')) fact += ' It has been part of English for more than 500 years.';
    } else if (codes.includes('enm')) fact = `${q} has been used in English for more than 500 years.`;
    else if (entry.parts.length > 1) fact = `${q} was made by joining parts together: ${entry.parts.join(' + ')}.`;
    if (entry.date && fact) fact += ` It was first written down in English ${/^c\./.test(entry.date) ? 'around ' + entry.date.slice(2) : 'in the ' + entry.date}.`;
    return {
      fact,
      timeline: chain.slice().reverse().map((st) => ({
        lang: st.lang, word: latin(st.word) ? st.word : '', gloss: st.gloss, note: LANG_NOTES[st.code] || '', proto: st.proto,
        combo: st.combo ? st.combo.map((x) => ({ word: latin(x.word) ? x.word : '', gloss: short(x.gloss) })) : null,
      })),
      parts: entry.parts.length > 1 ? entry.parts : [],
      text: entry.text,
    };
  }

  return { lookup, parseEntry, englishSection, renderText, chainOf, ipaSyllables, guessSyllables, syllables, tips, summary, langName };
});
