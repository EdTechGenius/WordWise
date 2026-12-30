// Quick checks for the grammar engine: node tests/grammar.test.js
const G = require('../js/grammar.js');
const assert = require('assert');

const text = `Marcus woke before the sun, as he did every morning, to the sound of the trumpet. Outside, soldiers were already lining up in neat rows, their helmets gleaming in the grey light.

His father, who was a centurion, was in charge of eighty men. He was strict but fair, and the soldiers respected him. "Don't go!" she shouted. Wow! The well-made toys were bigger. I gave her the book because she asked.`;

const a = G.analyse(text);
// the original text must be rebuilt exactly from the tokens
const rebuilt = a.paragraphs.map((p) => p.tokens.map((t) => t.pre + t.text + t.post).join('')).join('\n');
const norm = (s) => s.replace(/\s+/g, ' ').trim();
assert.strictEqual(norm(rebuilt), norm(text), 'text rebuilt');

const got = {};
a.tokens.forEach((t) => { got[t.text + '#' + (got[t.text + '#0'] ? 1 : 0)] = t.cls; });
const verbose = process.argv.includes('-v');
if (verbose) a.tokens.forEach((t) => console.log(t.text.padEnd(12), t.cls.padEnd(12), t.sub || ''));

const expect = {
  'Marcus#0': 'propernoun', 'woke#0': 'verb', 'before#0': 'preposition', 'the#0': 'determiner', 'sun#0': 'noun',
  'as#0': 'conjunction', 'he#0': 'pronoun', 'every#0': 'determiner', 'Outside#0': 'adverb', 'already#0': 'adverb',
  'up#0': 'adverb', 'neat#0': 'adjective', 'their#0': 'determiner', 'grey#0': 'adjective', 'His#0': 'determiner',
  'who#0': 'pronoun', 'eighty#0': 'determiner', 'strict#0': 'adjective', 'but#0': 'conjunction', 'him#0': 'pronoun',
  'Wow#0': 'interjection', 'well-made#0': 'adjective', "Don't#0": 'verb', 'her#0': 'pronoun', 'because#0': 'conjunction',
  'bigger#0': 'adjective',
};
let fails = 0;
for (const [k, v] of Object.entries(expect)) {
  if (got[k] !== v) { fails++; console.log('FAIL', k, 'expected', v, 'got', got[k]); }
}
// every token gets an explanation with at least one reason
a.tokens.forEach((t) => {
  const e = G.explain(a, t);
  assert.ok(e.reasons.length > 0, 'reasons for ' + t.text);
  assert.ok(e.meaning && e.sentence, 'meaning/sentence for ' + t.text);
  if (verbose) console.log('\n' + e.meaning + '\n  - ' + e.reasons.join('\n  - ') + (e.note ? '\n  * ' + e.note : '') + '\n  lookup=' + e.lookup + ' form=' + e.form);
});
assert.strictEqual(G.inflect('awaken', 'past'), 'awakened');
assert.strictEqual(G.inflect('warrior', 'plural'), 'warriors');
// The sample texts students see first must be coloured correctly
{
  const check = (text, want) => {
    const toks = G.analyse(text).tokens;
    for (const [w, cls] of Object.entries(want)) {
      const t = toks.find((x) => x.text === w);
      assert.ok(t, `"${w}" found in: ${text}`);
      assert.strictEqual(t.cls, cls, `"${w}" in: ${text}`);
    }
  };
  check('Mira grabbed her torch and raced down the winding path because she knew the fishing boats needed help.', { boats: 'noun', needed: 'verb', winding: 'adjective' });
  check('When pressure builds up underground, hot melted rock called magma rises towards the surface.', { When: 'conjunction', pressure: 'noun', builds: 'verb', underground: 'adverb', rises: 'verb' });
  check('Some volcanoes erupt violently, but others ooze lava gently down their slopes.', { others: 'pronoun', ooze: 'verb', lava: 'noun', erupt: 'verb' });
  check('The proud crow opened her beak to sing, and the cheese fell straight into the clever fox\'s mouth. Oh dear!', { straight: 'adverb', Oh: 'interjection', dear: 'interjection', proud: 'adjective' });
  check('When did you arrive?', { When: 'adverb' });
  check('She walked down the straight road. He was fast.', { straight: 'adjective', fast: 'adjective' });
  check('Dear Sam, thank you for the present.', { Sam: 'propernoun' });
  console.log('Sample text checks passed.');
}

// Words fetched online use British spellings
{
  const L = require('../js/lookup.js').Lookup;
  const want = { fossilized: 'fossilised', realized: 'realised', paralyze: 'paralyse', color: 'colour', gray: 'grey',
    canceled: 'cancelled', emphasize: 'emphasise', size: 'size', prize: 'prize', seize: 'seize', capsize: 'capsize' };
  for (const [us, uk] of Object.entries(want)) assert.strictEqual(L.british(us), uk, us);
  assert.strictEqual(L.britishText('The gray stone was fossilized.'), 'The grey stone was fossilised.');
  console.log('British spelling checks passed.');
}

// Word forms: never invent words (audit: "petrifiedded", "pept", "gladest", "more enormous")
const W = require('../js/wordforms.js');
const VERBS = {
  peep: 'peeped peeping peeps', hoot: 'hooted hooting hoots', keel: 'keeled keeling keels',
  murmur: 'murmured murmuring murmurs', gallop: 'galloped galloping gallops', gawp: 'gawped gawping gawps',
  tiptoe: 'tiptoed tiptoeing tiptoes', spring: 'sprang springing springs', cling: 'clung clinging clings',
  slink: 'slunk slinking slinks', sneak: 'sneaked sneaking sneaks', dive: 'dived diving dives', ski: 'skied skiing skis',
  travel: 'travelled travelling travels', panic: 'panicked panicking panics', stop: 'stopped stopping stops',
  run: 'ran running runs', make: 'made making makes', cry: 'cried crying cries', go: 'went going goes',
  tie: 'tied tying ties', flee: 'fled fleeing flees', petrify: 'petrified petrifying petrifies',
  visit: 'visited visiting visits', begin: 'began beginning begins', whisper: 'whispered whispering whispers',
};
for (const [v, forms] of Object.entries(VERBS)) {
  assert.deepStrictEqual(['past', 'ing', 'present3'].map((f) => W.verbForm(v, f)).join(' '), forms, v);
}
const ADJ = { glad: 'gladder', dim: 'dimmer', glum: 'glummer', sad: 'sadder', grey: 'greyer', cruel: 'crueller',
  big: 'bigger', happy: 'happier', gentle: 'gentler', good: 'better', bad: 'worse', sombre: 'more sombre', worn: 'more worn' };
for (const [a, c] of Object.entries(ADJ)) assert.strictEqual(W.compare(a, 'comparative'), c, a);
['enormous', 'huge', 'giant', 'colossal', 'furious', 'spent'].forEach((a) => assert.strictEqual(W.compare(a, 'comparative'), null, a));
const BASES = { petrified: 'petrify', stopped: 'stop', ran: 'run', whispered: 'whisper', gleaming: 'gleam', crying: 'cry',
  made: 'make', went: 'go', swam: 'swim', hopped: 'hop', hoped: 'hope', tied: 'tie', studied: 'study', panicked: 'panic',
  travelled: 'travel', galloped: 'gallop', dying: 'die', excited: 'excite', spilled: 'spill', hissed: 'hiss', focus: 'focus' };
for (const [w, b] of Object.entries(BASES)) assert.strictEqual(G.baseVerb(w), b, w);
assert.strictEqual(G.conjugate('petrified').past, 'petrified');
assert.strictEqual(G.conjugate('petrified').ing, 'petrifying');
console.log('Word form checks passed.');

// Level Up! spots plain words and shapes the suggestions to fit
const LU = require('../js/levelup.js');
{
  const a = G.analyse('"Help!" said Sam. Then he went home. It was a very big dog. I am going to win. She got up.');
  const units = LU.findUnits(a).map((u) => u.ids.map((i) => a.tokens[i].text).join(' ') + ':' + u.key);
  assert.deepStrictEqual(units, ['said:say', 'Then:then', 'went:go', 'very big:big']);
  const said = LU.findUnits(a)[0];
  assert.ok(LU.suggestions(said, 'upper', G.inflect)[0].words.includes('bellowed'));
  assert.ok(LU.suggestions(said, 'lower', G.inflect)[0].words.includes('shouted'));
  assert.strictEqual(LU.shape('colossal', 'comparative', G.inflect), null, 'extreme words are not compared');
  assert.strictEqual(LU.shape('gloomy', 'comparative', G.inflect), 'gloomier');
  assert.strictEqual(LU.shape('gallop', 'past', G.inflect), 'galloped');
  // more ways to level up: where adverbs, openers and conjunctions can go
  const b = G.analyse('"Who is there?" said Sam. He walked into the dark house. The dog ate its dinner. It was cold.');
  const adv = LU.adverbSlots(b);
  const T = b.tokens;
  assert.deepStrictEqual(Object.values(adv).map((x) => `${T[x.verb].text}:${x.pos}:${T[x.at].text}:${x.group}`),
    ['said:after:Sam:speech', 'walked:after:walked:move', 'ate:before:ate:eat']);
  assert.deepStrictEqual(Object.values(LU.openerSlots(b)).map((i) => T[i].text), ['He', 'The', 'It']);
  const cj = LU.conjunctionSlots(b);
  assert.ok(Object.values(cj).some((x) => T[x.last].text === 'house' && x.join));
  assert.ok(LU.conjunctionsFor('upper').subordinating.includes('although'));
  assert.strictEqual(LU.conjunctionsFor('upper').coordinating.map((w) => w[0]).join(''), 'fanboys');
  assert.ok(!LU.conjunctionsFor('lower').coordinating.includes('nor'));
  assert.ok(LU.norOrder('did he look back') && !LU.norOrder('he looked back'));
  assert.ok(LU.isNegative('He didn’t stop.') && LU.isNegative('She never slept.') && !LU.isNegative('He knew the way.'));
  // relative clauses: where they can go, which pronoun to start with, and the commas
  const rel = (text) => { const x = G.analyse(text); return Object.values(LU.relativeSlots(x)).map((r) => `${x.tokens[r.at].text}:${r.kind}`); };
  assert.deepStrictEqual(rel('The angry giant jumped out of bed.'), ['giant:person']);
  assert.deepStrictEqual(rel('The little mermaid swam in the cold sea.'), ['mermaid:person', 'sea:place']);
  assert.deepStrictEqual(rel('Goldilocks ate the hot porridge.'), ['Goldilocks:name', 'porridge:thing']);
  assert.deepStrictEqual(rel('The girl who lives next door has a cat.'), ['cat:thing'], 'girl already has a relative clause');
  assert.deepStrictEqual(rel('Who is at the old door?'), []);
  const rt = (add, next) => { const r = LU.relativeText(Object.assign({ pron: 'who', clause: 'was tired' }, add), next); return r.before + r.clause + r.after; };
  assert.strictEqual(rt({ commas: true }, ' jumped'), ', who was tired,');
  assert.strictEqual(rt({ commas: true }, '.'), ', who was tired');
  assert.strictEqual(rt({ commas: false }, ' jumped'), ' who was tired');
  console.log('Level Up checks passed.');
}

// Figurative Language Corner content and checks
const F = require('../js/figurative.js');
assert.strictEqual(F.DEVICES.length, 11);
F.DEVICES.forEach((d) => d.examples.forEach((e) => {
  assert.ok(/\[\[.+?\]\]/.test(e.t), `${d.id}: example has a highlighted part`);
  assert.ok(e.m && e.u, `${d.id}: example has a meaning and a use`);
  e.tags.forEach((t) => assert.ok(F.THEMES[t], `known theme ${t}`));
}));
assert.ok(F.check('simile', 'as brave as a lion').ok);
assert.ok(!F.check('simile', 'The lion was brave').ok);
assert.ok(F.check('alliteration', 'Seven silly snakes').ok);
assert.ok(F.check('onomatopoeia', 'The bacon sizzled').ok);
assert.strictEqual(F.check('idiom', 'anything'), null);
console.log('Figurative language checks passed.');

// Alan Peat sentences: every example passes its own checklist
const P = require('../js/peat.js');
assert.strictEqual(P.TYPES.length, 22);
P.TYPES.forEach((t) => t.examples.forEach((e) => {
  const failed = P.check(t, P.plain(e), G).filter((r) => r.ok === false);
  assert.deepStrictEqual(failed, [], `${t.id}: "${P.plain(e)}"`);
}));
const find = (id) => P.TYPES.find((t) => t.id === id);
assert.ok(P.check(find('boys'), 'I was tired so I slept.', G).some((r) => r.ok === false), 'BOYS needs a comma');
assert.ok(P.check(find('3bad'), 'Pain, fear, hunger – what next.', G).some((r) => r.ok === false), '3 bad needs a question mark');
console.log('Alan Peat sentence checks passed.');

// Pre-recorded audio: every fixed example should have a recording
{
  const fs = require('fs');
  const path = require('path');
  const A = require('../js/audioclips.js');
  const idx = path.join(__dirname, '..', 'audio', 'index.json');
  if (fs.existsSync(idx)) {
    const clips = JSON.parse(fs.readFileSync(idx, 'utf8')).clips;
    const all = [...F.DEVICES.flatMap((d) => d.examples.map((e) => F.plain(e.t))), ...P.TYPES.flatMap((t) => t.examples.map((e) => P.plain(e)))];
    const missing = all.filter((t) => !clips[A.key(t)] || !fs.existsSync(path.join(__dirname, '..', 'audio', clips[A.key(t)])));
    if (missing.length) console.log(`Note: ${missing.length} example(s) have no recording yet and will use the device voice. Run tools/make-audio.mjs to record them.`);
    else console.log(`Audio checks passed (${all.length} recordings).`);
  }
}

// Language: punctuation and capital letters
{
  const PU = require('../js/punctuation.js');
  const types = (t) => PU.analyse(t, G).marks.map((m) => m.type + ':' + m.text);
  const reason = (t, type, n = 0) => PU.analyse(t, G).marks.filter((m) => m.type === type)[n].reason;
  const checks = (t) => PU.analyse(t, G).checks.map((c) => c.message);
  assert.deepStrictEqual(types('Stop!'), ['capital:S', 'exclamation:!']);
  assert.match(reason('When the bell rang, we ran outside.', 'comma'), /subordinate clause/);
  assert.match(reason('After lunch, we played.', 'comma'), /fronted adverbial/);
  assert.match(reason('I bought eggs, milk and bread.', 'comma'), /list/);
  assert.match(reason('They’re late.', 'apostrophe'), /contraction/);
  assert.match(reason('The dog’s bone was gone.', 'apostrophe'), /belongs|possession/);
  assert.match(reason('Where are you going?', 'question'), /question/);
  assert.match(reason('On Monday we went to London.', 'capital', 1), /day/);
  // correct speech is not flagged
  assert.deepStrictEqual(checks('"What happened?" asked Sam. "Help!" she cried.'), []);
  assert.deepStrictEqual(checks('The sun was shining. We went to the park.'), []);
  // common mistakes are flagged
  assert.ok(checks('the cat sat on the mat.').some((m) => /lower-case/.test(m)));
  assert.ok(checks('Then i ran home.').some((m) => /‘I’/.test(m)));
  assert.ok(checks('We ran all the way home').some((m) => /end/.test(m)));
  assert.ok(checks('It was amazing!!').length);
  console.log('Punctuation checks passed.');
}

// Mistakes the checker must catch, and correct writing it must leave alone
{
  const PU = require('../js/punctuation.js');
  const checks = (t) => PU.analyse(t, G).checks.map((c) => c.message).join(' | ');
  [['The dog runned away.', /‘ran’/], ['We was playing.', /‘we were’/], ['We went on monday.', /capital/], ['The boys coat was wet.', /boy’s coat/], ['"I am scared said Tom.', /speech mark/],
    ['Its raining today.', /it’s/], ['We should of stayed.', /should have/], ['She dont like it.', /doesn’t/], ['Yesterday I seen a crab.', /I saw/], ['I dont know.', /don’t/]].forEach(([t, re]) => assert.match(checks(t), re, t));
  ['One of you was late.', 'If you have seen it, tell me.', 'The dog wagged its tail.', 'Could you, of course, help?', 'Did he don’t matter?', 'The boys were wet.', 'Has she done it?', 'It was made of wood.', 'The dogs’ beds were warm.'].forEach((t) => assert.strictEqual(checks(t), '', t));
  console.log('Common mistake checks passed.');
}

// Keeping WordWise suitable for school. The words are written in ROT13 so this file is fit to read.
{
  const fs = require('fs');
  const S = require('../js/safety.js');
  const rot = (s) => s.replace(/[a-z]/gi, (c) => String.fromCharCode((c <= 'Z' ? 90 : 122) >= (c = c.charCodeAt(0) + 13) ? c : c - 26));
  ['shpx', 'fuvg', 'ovgpu', 'phag', 'jnax', 'chffl', 'pbpx', 'gvgf', 'frkl', 'cbea', 'encr', 'avttre', 'snttbg', 's*px', 'fu1g', 'shhhhpx', 'f u v g', 'S.H.P.X', 'n$$', '@ff', 'c1ff', 'oybj wbo', 'cvff bss', 'oybbql uryy'].forEach((w) => assert.strictEqual((S.check('You are ' + rot(w) + ' today') || {}).kind, 'rude', w));
  ['The cock crowed at dawn.', 'cock-a-doodle-doo!', 'A blue tit sang.', 'Dick Whittington', 'a pussycat', 'Scunthorpe and Sussex', 'Arsenal won', 'She pricked her finger.', 'shiitake mushrooms', 'The class assessed the bass.', 'grapes', 'a door knocker', 'cumbersome', 'The heroine sniggered.', 'Wow!!! 3 + 4 = 7', 'We learned about World War Two and Hitler.'].forEach((t) => assert.strictEqual(S.check(t), null, t));
  assert.strictEqual(S.check('I want to die').kind, 'care');
  assert.ok(S.approve(fs.readFileSync(require('path').join(__dirname, '..', 'data', 'approved-words.txt'), 'utf8')) > 30000);
  assert.ok(['happy', 'dragon', 'colour', 'photosynthesis'].every(S.okWord), 'ordinary words are allowed');
  assert.ok(['phzjnq', 'pbpxgrnfr', 'ynovhz', 'fghq'].map(rot).every((w) => !S.okWord(w)), 'slang is not suggested');
  ['An act of fondling.', 'An ugly woman.', 'A mixed alcoholic beverage.', 'To inject intravenously.', 'Buxom or curvaceous.'].forEach((t) => assert.ok(!S.okText(t), t));
  ['A flexible container made of cloth.', 'To make a loud noise.', 'A young chicken.'].forEach((t) => assert.ok(S.okText(t), t));
  // every word and sentence written into WordWise itself
  const seen = new Set();
  const walk = (x) => { if (typeof x === 'string') seen.add(x.replace(/<[^>]+>/g, ' ').replace(/\*\*|\[\[|\]\]/g, '')); else if (x && typeof x === 'object') Object.values(x).forEach(walk); };
  const SB = require('../js/sentencebuilder.js');
  const W = require('../js/writing.js');
  [SB.YEARS, SB.MATS, F.DEVICES, P.TYPES, LU.ENTRIES, W.PLANS, W.TOOLKIT, W.PURPOSES].forEach(walk);
  seen.forEach((t) => assert.strictEqual(S.check(t), null, t));
  console.log(`Safety checks passed (${seen.size} pieces of WordWise’s own text).`);
}

// Grammar: tenses
{
  const T = require('../js/tenses.js');
  const keys = (t) => T.analyse(G.analyse(t)).phrases.map((p) => p.text + '=' + p.key);
  assert.deepStrictEqual(keys('The storm had raged all night.'), ['had raged=past-perfect']);
  assert.deepStrictEqual(keys('She was running home.'), ['was running=past-progressive']);
  assert.deepStrictEqual(keys('I have finished my work.'), ['have finished=present-perfect']);
  assert.deepStrictEqual(keys('We will help them.'), ['will help=future-will']);
  assert.deepStrictEqual(keys('Don’t touch the glass.'), ['Don’t touch=command']);
  assert.deepStrictEqual(keys('He walks to school.'), ['walks=simple-present']);
  assert.match(T.analyse(G.analyse('The fox crept closer. The crow watched. It flew away.')).summary.message, /past tense/);
  console.log('Tense checks passed.');
}

// Structure: paragraphs and cohesion
{
  const T = require('../js/tenses.js');
  const S = require('../js/structure.js');
  const an = G.analyse('Volcanoes are mountains. They can erupt.\n\nHowever, most volcanoes are asleep. Because of this, people live near them.');
  const r = S.analyse(an, T.analyse(an));
  assert.strictEqual(r.summary.paragraphs, 2);
  assert.strictEqual(r.summary.sentences, 4);
  assert.ok(r.devices.some((d) => d.type === 'link' && d.func === 'contrast' && d.text === 'However'));
  assert.ok(r.devices.some((d) => d.type === 'pronoun' && d.text === 'They'));
  assert.ok(r.paragraphs[1].links.some((l) => /However/.test(l)));
  const an2 = G.analyse('I ran. I ran and she walked. When it rained, we hid.');
  const shapes = S.analyse(an2, T.analyse(an2)).sentences.map((s) => s.shape);
  assert.deepStrictEqual(shapes, ['simple', 'compound', 'complex']);
  console.log('Structure checks passed.');
}

// Sentence Builder: every path through every pattern leads to a full sentence, and the checks catch mistakes
{
  const SB = require('../js/sentencebuilder.js');
  let total = 0;
  for (const y of SB.YEARS.filter((x) => x.units)) for (const u of y.units) for (const p of u.patterns) {
    (function walk(i, chosen) {
      if (i === p.slots.length) { total++; return; }
      const ok = SB.options(p, i, chosen).shown.filter((op) => !SB.problem(p, i, op, chosen));
      assert.ok(ok.length, `${u.id}/${p.id}: nothing fits after “${SB.text(chosen)}”`);
      ok.forEach((op) => walk(i + 1, chosen.concat([op])));
    })(0, []);
    p.slots.forEach((s) => { assert.ok(SB.PARTS[s.part], 'unknown part ' + s.part); s.opts.forEach((op) => assert.ok(SB.PARTS[SB.partOf(s, op)], 'unknown part for ' + op.w)); });
  }
  const P = (u, pid) => SB.unit('y2', u).patterns.find((x) => x.id === pid);
  const pick = (p, words) => words.map((w, i) => p.slots[i].opts.find((o) => o.w === w));
  const enp = P('enp', 'adj');
  assert.match(SB.problem(enp, 1, enp.slots[1].opts.find((o) => o.w === 'enormous'), pick(enp, ['A'])), /an enormous/);
  assert.match(SB.problem(enp, 1, enp.slots[1].opts.find((o) => o.w === 'tiny'), pick(enp, ['An'])), /a tiny/);
  const prog = P('progressive', 'prog');
  assert.match(SB.problem(prog, 2, prog.slots[2].opts.find((o) => o.w === 'is'), pick(prog, ['The', 'children'])), /more than one/);
  const tense = P('tense', 'pp');
  assert.match(SB.problem(tense, 3, tense.slots[3].opts.find((o) => o.w === 'walks'), pick(tense, ['Yesterday', ',', 'Ben'])), /past tense: ‘walked’/);
  assert.strictEqual(SB.text(pick(P('types', 'question'), ['Where', 'did', 'the', 'cat', 'hide', '?'])), 'Where did the cat hide?');
  // Progression strands: every unit they point to exists, in year order
  for (const st of SB.STRANDS) {
    st.units.forEach(([y, u], i) => {
      assert.ok(SB.unit(y, u), `strand ${st.name}: no unit ${y}/${u}`);
      if (i) assert.ok(+y.slice(1) >= +st.units[i - 1][0].slice(1), `strand ${st.name}: ${y}/${u} is out of year order`);
    });
  }
  // Change it: every task has exactly one correct answer
  let tasks = 0;
  for (const y of SB.YEARS.filter((x) => x.units)) for (const u of y.units) for (const c of u.changes || []) {
    let paths = 0;
    (function walk(i, chosen) {
      if (i === c.slots.length) { paths++; return; }
      SB.options(c, i, chosen).shown.filter((op) => !SB.problem(c, i, op, chosen)).forEach((op) => walk(i + 1, chosen.concat([op])));
    })(0, []);
    assert.strictEqual(paths, 1, `${u.id}: “${c.given}” should have exactly one answer`);
    tasks++;
  }
  // Year 6 rules
  const y6 = (u, pid) => SB.unit('y6', u).patterns.find((x) => x.id === pid);
  const pk = (p, words) => words.map((w, i) => p.slots[i].opts.find((o) => o.w === w));
  const par = y6('parenthesis', 'paren');
  assert.match(SB.problem(par, 3, par.slots[3].opts.find((o) => o.w === ','), pk(par, ['Mr Hughes', '(', 'our head teacher'])), /matching pair/);
  assert.strictEqual(SB.text(pk(par, ['Mr Hughes', '(', 'our head teacher', ')', 'announced the winners', '.'])), 'Mr Hughes (our head teacher) announced the winners.');
  const ds = y6('direct', 'speechfirst');
  assert.strictEqual(SB.text(pk(ds, ['“', 'Where is the map', '?', '”', 'asked the captain', '.'])), '“Where is the map?” asked the captain.');
  const lf = y6('lessfewer', 'lf');
  assert.match(SB.problem(lf, 2, lf.slots[2].opts.find((o) => o.w === 'eggs'), pk(lf, ['Our new recipe uses', 'less'])), /fewer/);
  const bl = y6('lists', 'bullets');
  assert.match(SB.problem(bl, 3, bl.slots[3].opts.find((o) => o.w === 'A waterproof coat.'), pk(bl, ['Before the trip, remember to pack the following', ':', 'a packed lunch'])), /consistent/);
  // Write your own: the checker
  const own = (p, i, typed, words) => SB.checkOwn(p, i, typed, pk(p, words), G);
  assert.ok(own(ds, 1, 'Is anyone there', ['“']).ok);
  assert.match(own(ds, 1, 'is anyone there', ['“']).msg, /capital letter/);
  assert.match(own(ds, 1, 'Is anyone there?', ['“']).msg, /punctuation/);
  assert.ok(own(ds, 4, 'muttered the old pirate', ['“', 'Where is the map', '?', '”']).ok);
  assert.match(own(ds, 4, 'the old pirate', ['“', 'Where is the map', '?', '”']).msg, /verb/);
  assert.match(own(ds, 4, 'Muttered the pirate', ['“', 'Where is the map', '?', '”']).msg, /capital/);
  const e2 = SB.unit('y2', 'enp').patterns[0];
  assert.ok(own(e2, 1, 'gigantic', ['The']).ok);
  assert.ok(!own(e2, 1, 'quickly', ['The']).ok);
  assert.match(own(e2, 1, 'enormous', ['A']).msg, /an enormous/);
  const sc = y6('colons', 'semi');
  assert.match(own(sc, 2, 'because it was late', ['The sun was setting', ';']).msg, /subordinate clause/);
  const tn = SB.unit('y2', 'tense').patterns[0];
  assert.match(own(tn, 3, 'runs', ['Yesterday', ',', 'Ben']).msg, /past tense/);
  // units added after the curriculum check: the mistake each one is there to catch
  const wrongAt = (y, u, pid, words, bad) => { const p = SB.unit(y, u).patterns.find((x) => x.id === pid); const ch = pk(p, words); return SB.problem(p, words.length, p.slots[words.length].opts.find((o) => o.w === bad && SB.fits(o, ch)), ch) || ''; };
  assert.match(wrongAt('y1', 'endmarks1', 'ask', ['Where is my hat'], '.'), /question mark/);
  assert.match(wrongAt('y2', 'possession2', 'whose', ['The dog'], '’'), /one owner/);
  assert.match(wrongAt('y3', 'although3', 'middle', ['We played outside'], 'because'), /reason/);
  assert.match(wrongAt('y3', 'perfect3', 'perfect', ['Mia'], 'have'), /‘has’/);
  assert.match(wrongAt('y4', 'possession4', 'owners', ['The scouts'], '’s'), /already ends in s/);
  assert.match(wrongAt('y4', 'possession4', 'owners', ['The children'], '’'), /doesn’t end in s/);
  assert.match(wrongAt('y5', 'relative5', 'extra', ['Marie Curie', ','], 'which'), /person/);
  assert.match(wrongAt('y5', 'parenthesis5', 'paren5', ['My uncle', '(', 'a firefighter'], ','), /matching pair/);
  assert.match(wrongAt('y6', 'subjunctive6', 'were', ['If', 'I'], 'was'), /‘were’/);
  assert.match(wrongAt('y6', 'formal6', 'letter', ['Dear Councillor Shah', ',', 'I would be grateful for your reply'], '!'), /formal letter/);
  // contractions in full, with the missing letters marked
  const gone = (a, b) => SB.missing(a, b).map((x) => (x.gone ? '[' + x.t + ']' : x.t)).join('');
  assert.strictEqual(gone('I’ve', 'I have'), 'I [h][a]ve');
  assert.strictEqual(gone('Don’t', 'Do not'), 'Do n[o]t');
  assert.strictEqual(gone('can’t', 'cannot'), 'can[n][o]t');
  assert.strictEqual(SB.checkOwn(SB.unit('y5', 'apostrophes').patterns[0], 0, 'Shouldn’t', [], G).option.full, 'Should not');
  console.log(`Sentence Builder checks passed (${total} possible sentences, ${tasks} Change it tasks).`);
}

// Spelling and word history
{
  const WH = require('../js/wordhistory.js');
  const page = [
    '==English==', '', '===Etymology===',
    'From {{inh|en|enm|knight}}, {{m|enm|knyght}}, from {{inh|en|ang|cniht||boy; servant, knight}}, from {{inh|en|gmw-pro|*kneht}}.', '',
    '===Pronunciation===', '* {{IPA|en|/ˈnaɪ̯t/|a=GA,RP}}', '* {{hyph|en|knight}}', '', '===Noun===', '{{en-noun}}', '', '==German==', 'ignore me',
  ].join('\n');
  const e = WH.parseEntry(page, 'knight');
  assert.deepStrictEqual(e.chain.map((x) => x.lang), ['Middle English', 'Old English', 'Proto-West Germanic']);
  const sum = WH.summary('knight', e, { proto: false });
  assert.deepStrictEqual(sum.timeline.map((x) => x.lang), ['Old English', 'Middle English']);
  assert.match(sum.fact, /more than 1,000 years ago/);
  assert.match(e.text, /^From Middle English knight, knyght, from Old English cniht \(‘boy; servant, knight’\)/);
  // a word built from two Greek words
  const hippo = WH.parseEntry("==English==\n===Etymology===\nFrom {{bor|en|la|-}} {{m|la|hippopotamus}}, from {{der|en|grc|ἱπποπόταμος}}, from {{m|grc|ἵππος||horse}} + {{m|grc|ποταμός||river}}. {{etydate|1560s}}.\n===Pronunciation===\n* {{hyph|en|hip|po|pot|a|mus}}", 'hippopotamus');
  const hs = WH.summary('hippopotamus', hippo);
  assert.deepStrictEqual(hs.timeline[0].combo.map((c) => c.gloss), ['horse', 'river']);
  assert.deepStrictEqual(WH.syllables('hippopotamus', hippo).parts, ['hip', 'po', 'pot', 'a', 'mus']);
  assert.match(hs.fact, /Ancient Greek.*1560s/);
  // words made from parts
  const happy = WH.parseEntry('==English==\n===Etymology===\n{{ety|en|:af|happy|-ness|text=+|tree=1}}\n', 'happiness');
  assert.deepStrictEqual(happy.parts, ['happy', '-ness']);
  assert.ok(WH.tips('happiness', '', happy.parts).some((t) => /change the ‘y’ to ‘i’/.test(t.tip)));
  // syllables: counting vowel sounds, and best guesses
  assert.strictEqual(WH.ipaSyllables('/ˈbjuːtɪ.fəl/'), 3);
  assert.strictEqual(WH.ipaSyllables('/ˌʌnbɪˈliːvəbl̩/'), 5);
  assert.deepStrictEqual(WH.guessSyllables('table'), ['ta', 'ble']);
  assert.deepStrictEqual(WH.guessSyllables('castle'), ['cas', 'tle']);
  assert.deepStrictEqual(WH.guessSyllables('happy'), ['hap', 'py']);
  assert.deepStrictEqual(WH.guessSyllables('monster'), ['mon', 'ster']);
  assert.deepStrictEqual(WH.syllables('photograph', { ipa: '/ˈfəʊ.tə.ɡɹɑːf/' }, ['photo-', '-graph']).parts, ['pho', 'to', 'graph']);
  // spelling tips
  const tipFor = (w, ipa) => WH.tips(w, ipa).map((t) => w.slice(t.start, t.end));
  assert.deepStrictEqual(tipFor('bridge', '/bɹɪd͡ʒ/'), ['dge']);
  assert.deepStrictEqual(tipFor('knight', '/naɪt/'), ['kn', 'igh']);
  assert.deepStrictEqual(tipFor('station', '/ˈsteɪʃən/'), ['tion']);
  console.log('Word history checks passed.');
}

// word parts (with a tiny pretend dictionary)
const WP = require('../js/wordparts.js');
const known = new Set(['petrify', 'happy', 'unhappy', 'hope', 'port', 'transport', 'comfortable']);
(async () => {
  const show = async (w) => (await WP.analyse(w, async (x) => known.has(x))).parts.map((p) => p.text).join(' + ');
  assert.strictEqual(await show('petrified'), 'petr + -ify + -ed');
  assert.strictEqual(await show('unhappiness'), 'un- + happy + -ness');
  assert.strictEqual(await show('transportation'), 'trans- + port + -ation');
  assert.strictEqual(await show('table'), '');
  console.log('Word part checks passed.');
})().catch((e) => { console.error(e); process.exit(1); });

// ---- Writing for a Purpose
{
  const W = require('../js/writing.js'), SB = require('../js/sentencebuilder.js'), PU = require('../js/punctuation.js');
  let n = 0;
  for (const y of Object.keys(W.YEARS)) {
    for (const p of ['entertain', 'inform', 'persuade', 'discuss']) if (y !== 'y1' || p !== 'discuss') assert.ok(W.list(y, p).length, `${y} needs a text to ${p}`);
    for (const id of W.YEARS[y]) {
      n += 1; const pl = W.PLANS[id];
      assert.ok(pl.parts.length >= 3 && pl.parts.every((x) => x.title && x.ask && x.starters.length >= 2 && x.model), id);
      assert.ok(W.toolkit(y, id).length >= 3, `${y} ${id} toolkit`);
      W.toolkit(y, id).forEach(([, , u]) => assert.ok(SB.unit(y, u), `${y} has no unit ${u}`));
      assert.match(W.codes(y, id), new RegExp('^' + y[1] + 'W'));
      if (/playscript/.test(id)) { assert.ok(!/[“”]/.test(JSON.stringify(pl)), 'no speech marks in a playscript'); assert.ok(!W.toolkit(y, id).some(([, , u]) => /^speech|^direct/.test(u)), id); }
    }
  }
  assert.ok(Object.values(W.PLANS).every((p) => !/ – /.test(JSON.stringify(p))));
  // the only things the checker may say about the examples are about titles, lists and labels, which have no full stop
  for (const [id, p] of Object.entries(W.PLANS)) {
    if (p.lines || /playscript/.test(id)) continue;
    PU.analyse(W.join(id, p.parts.map((x) => x.model)), G).checks.forEach((c) => assert.match(c.message, /doesn’t end with|‘den:’/, `${id}: ${c.message}`));
  }
  console.log(`Writing for a Purpose checks passed (${n} types of writing in 6 year groups).`);
}

if (fails) { console.log(fails + ' word class check(s) failed'); process.exit(1); }
console.log('All grammar checks passed (' + a.tokens.length + ' words).');

// ---- spelling units
{
  const SB = require('../js/sentencebuilder.js'); const Safety = require('../js/safety.js');
  Safety.approve(require('fs').readFileSync(require('path').join(__dirname, '../data/approved-words.txt'), 'utf8'));
  const all = SB.YEARS.flatMap((y) => (y.units || []).map((u) => u.id));
  SB.SPELLING.forEach((id) => assert(all.includes(id), 'spelling unit exists: ' + id));
  let pairs = 0;
  const NEW = [['y2', 'longvowels2'], ['y3', 'consonants3'], ['y3', 'prefixes3'], ['y4', 'silent4'], ['y4', 'plurals4'], ['y4', 'affixes4'], ['y4', 'families4'], ['y4', 'strings4'], ['y5', 'unstressed5'], ['y5', 'homonyms5'], ['y5', 'strings5'], ['y5', 'affixes5'], ['y6', 'affixes6'],
    ['y2', 'suffixes2'], ['y3', 'families3'], ['y5', 'characterviews5'], ['y5', 'colons5'], ['y5', 'possibility5'], ['y6', 'synonyms6']];
  NEW.forEach(([y, id]) => {
    const u = SB.unit(y, id);
    u.changes.forEach((c) => c.slots.forEach((s) => assert(SB.PARTS[s.part], `${id}: part ${s.part}`)));
    u.mats.map((m) => SB.MATS[m]).forEach((M) => {
      (M.tabs || [M]).forEach((t) => assert(u.patterns.some((q) => q.id === t.build), `${id}: ${t.build} can be built`));
      const list = Object.values(M.sets || {}).flatMap((s) => s.pairs); const right = list.map((q) => q[1]);
      assert.strictEqual(new Set(right).size, right.length, id + ': each word is used once');
      assert.strictEqual(new Set(list.map((q) => q[0])).size, list.length, id + ': each clue is used once');
      list.forEach(([, word, , sentence, , fake]) => {
        pairs++;
        assert(new RegExp('(^|[^a-z])' + word + '(?![a-z])', 'i').test(sentence), `${id}: ‘${sentence}’ uses ${word}`);
        if (fake) assert((id === 'families3' || !Safety.isApproved(fake.toLowerCase())) && !right.includes(fake), `${id}: ${fake} is not a real word`);
      });
    });
  });
  console.log(`Spelling checks passed (${pairs} jigsaw pairs).`);
}

// ---- no comma after ‘perhaps’ or ‘maybe’
{
  const SB = require('../js/sentencebuilder.js'); const PU = require('../js/punctuation.js');
  const u = SB.unit('y4', 'openings');
  ['Perhaps', 'Maybe'].forEach((w) => {
    assert(SB.MATS.fronted.example(w).startsWith(w + ' the'), w + ' has no comma on the word mat');
    assert.strictEqual(SB.MATS.fronted.patternId('possibility', w), 'fa-perhaps');
  });
  assert(SB.MATS.fronted.example('Possibly').startsWith('Possibly, the'), 'other openers keep the comma');
  assert(u.patterns.some((q) => q.id === 'fa-perhaps'), 'perhaps can be built');
  const said = (t) => JSON.stringify(PU.analyse(t, G));
  assert(/doesn’t need a comma/.test(said('Perhaps, it will snow.')) && !/doesn’t need a comma/.test(said('Perhaps, like Mary, you will plant a seed.')), 'checker explains the comma after perhaps');
  console.log('Perhaps and maybe checks passed.');
}

// ---- children learn the real terms: noun, verb and adjective, never a nickname
{
  const fs = require('fs'); const path = require('path'); const root = path.join(__dirname, '..');
  const files = ['index.html', 'README.md'].concat(fs.readdirSync(path.join(root, 'js')).map((f) => 'js/' + f));
  const nick = new RegExp('\\b(nam|describ|do|be|help)ing(</?\\w+>|[ -])+(or being )?(word|noun|verb)s?\\b|\\b(action|feeling|joining|position|pointer|pointing|stand-in|asking) words?\\b|\\bbossy( \\(imperative\\))?(</?\\w+>| )+verbs?\\b|\\bspecial names?\\b', 'i');
  files.forEach((f) => fs.readFileSync(path.join(root, f), 'utf8').split('\n').forEach((line, i) => {
    const m = line.match(nick); assert(!m, `${f}:${i + 1} says “${m && m[0]}”`);
  }));
  console.log(`Correct terms checks passed (${files.length} files).`);
}

// ---- topic word banks
{
  const T = require('../js/topics.js'), S = require('../js/safety.js'); let n = 0;
  Object.entries(T.BANKS).forEach(([id, b]) => {
    const ws = T.words(id), names = ws.map((w) => w.w);
    assert.strictEqual(new Set(names).size, 16, `${id}: 16 different words fit the printed mat`);
    assert(T.ART[id] && T.YEARS.some(([y]) => y === b.year) && b.prompt && b.starters.length === 3 && b.quiz.length === 5, `${id}: something is missing`);
    ws.forEach((w) => { n++;
      assert(T.used(w.sentence, w.w), `${id}: “${w.sentence}” does not use ${w.w}`);
      w.with.forEach((g) => assert(T.used(g, w.w), `${id}: “${g}” does not use ${w.w}`));
      assert(/y[12]/.test(b.year) ? w.pic : w.with.length === 2, `${id}: ${w.w} needs a picture or two partners`);
      [w.w, w.meaning, w.sentence, ...w.with].forEach((t) => assert(!S.check(t) && S.okText(t), `${id}: unsuitable “${t}”`));
    });
    b.quiz.forEach(([q, right, wrong]) => {
      assert(q.split('____').length === 2, `${id}: ${q}`);
      [right, ...wrong].forEach((w) => assert(names.includes(w), `${id}: ${w} is not in the bank`));
      assert(!S.check(q) && S.okText(q), `${id}: unsuitable “${q}”`);
    });
  });
  assert(T.used('They carried on and buried it.', 'bury') && T.used('She was digging.', 'dig') && !T.used('The seal swam.', 'sea') && !T.used('digital', 'dig'));
  console.log(`Topic Words checks passed (${Object.keys(T.BANKS).length} topics, ${n} words).`);
}

// ---- word ladders and rule detectives
{
  const SB = require('../js/sentencebuilder.js'); const S = require('../js/safety.js'); let rungs = 0, cases = 0;
  [['y4', 'endmarks4'], ['y4', 'commas4'], ['y4', 'paralinks4'], ['y4', 'shades4'], ['y4', 'rules4'], ['y5', 'shades5'], ['y5', 'exceptions5'], ['y6', 'exceptions6']].forEach(([y, id]) => {
    const u = SB.unit(y, id);
    u.changes.forEach((c) => c.slots.forEach((s) => assert(SB.PARTS[s.part], `${id}: part ${s.part}`)));
    // every start has exactly one correct way to finish
    u.patterns.forEach((p) => p.slots[0].opts.forEach((first) => { const c = [first];
      for (let k = 1; k < p.slots.length; k++) { const good = p.slots[k].opts.filter((q) => SB.fits(q, c) && !SB.problem(p, k, q, c)); assert.strictEqual(good.length, 1, `${id}: ${first.w} (${p.slots[k].label || p.slots[k].part})`); c.push(good[0]); } }));
    u.mats.map((m) => SB.MATS[m]).forEach((M) => {
      (M.tabs || [M]).forEach((t) => assert(u.patterns.some((q) => q.id === t.build), `${id}: ${t.build} can be built`));
      (M.ladder || []).forEach((l) => { assert.strictEqual(new Set(l.words.map((w) => w[0])).size, l.words.length); l.words.forEach(([w, , s]) => { rungs++; assert(new RegExp('\\b' + w + '\\b', 'i').test(s), `${w}: ${s}`); }); });
      (M.detective || []).forEach((c) => { cases++;
        assert.strictEqual(c.rules.filter((r) => r[1]).length, 1, c.name + ': one rule is right'); assert(c.odd[0].includes(c.odd[1]), c.name);
        c.tests.forEach(([, right, wrong]) => assert(S.isApproved(right) && !S.isApproved(wrong), `${c.name}: ${right} / ${wrong}`)); });
    });
  });
  console.log(`Ladder and detective checks passed (${rungs} words in order, ${cases} spelling cases).`);
}
