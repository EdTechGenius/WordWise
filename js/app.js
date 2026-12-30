/*
 * app.js — the WordWise interface.
 * Pages (hash routes):
 *   #/           home – choose an area
 *   #/grammar    Glorious Grammar – colour-coded text, tap a word for its card
 *   #/vocab/word Vivid Vocabulary – dictionary + thesaurus
 *   #/levelup    Level Up! – improve a piece of writing
 *   #/figurative Figurative Language – techniques and examples
 *   #/peat       Alan Peat Sentences – sentence types
 *   #/notebook   My Notebook – word bank + sentences
 */
(function () {
  'use strict';

  const { CLASSES, ORDER } = window.Grammar;
  const app = document.getElementById('app');
  const modalRoot = document.getElementById('modal-root');
  const THESAURUS_CLASSES = ['noun', 'verb', 'adjective', 'adverb'];

  // ------------------------------------------------------------ storage
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem('wtw.' + key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
    },
    set(key, value) {
      if ((key === 'text' || key === 'lutext') && window.Safety.check(value)) value = '';   // never keep unsuitable writing for the next pupil
      try { localStorage.setItem('wtw.' + key, JSON.stringify(value)); } catch (e) { /* storage full or blocked */ }
    },
  };

  function savedText(key) { const t = store.get(key, ''); return window.Safety.check(t) ? '' : t; }

  const state = {
    text: savedText('text'),
    analysis: null,
    editing: true,
    filter: new Set(),
    labels: store.get('labels', true),
    colour: true,
    size: store.get('size', 26),
    gmode: store.get('gmode', 'grammar'),
    gsub: store.get('gsub', 'classes'),
    pfilter: new Set(),
    tenses: null,
    punct: null,
    structure: null,
    dyslexic: store.get('dyslexic', false),
  };

  function applyFont() {
    document.body.classList.toggle('dyslexic', state.dyslexic);
    $$('[data-font-toggle]').forEach((b) => {
      b.setAttribute(b.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed', String(state.dyslexic));
      const l = b.querySelector('.switch-label');
      if (l) l.textContent = state.dyslexic ? 'On' : 'Off';
    });
  }
  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('[data-font-toggle]')) return;
    state.dyslexic = !state.dyslexic;
    store.set('dyslexic', state.dyslexic);
    applyFont();
    toast(state.dyslexic ? 'Dyslexia-friendly font switched on' : 'Dyslexia-friendly font switched off');
  });

  // ------------------------------------------------------------ helpers
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const FIG_INFO = { label: 'Figurative language', short: 'Fig', emoji: '🎨', kid: '' };
  const PEAT_INFO = { label: 'Alan Peat sentence', short: 'AP', emoji: '🧱', kid: '' };
  const EXTRA_INFO = {
    figurative: FIG_INFO, peat: PEAT_INFO,
    levelup: { label: 'Levelled-up writing', short: 'LU', emoji: '⚡', kid: '' },
    own: { label: 'My sentence', short: '✍️', emoji: '✍️', kid: '' },
    builder: { label: 'Sentence Builder', short: 'SB', emoji: '🧩', kid: '' },
  };
  const clsInfo = (cls) => EXTRA_INFO[cls] || CLASSES[cls] || CLASSES.other;
  const badge = (cls, text) => `<span class="badge c-${esc(cls)}"><span class="swatch"></span>${esc(text || clsInfo(cls).label)}</span>`;

  let toastTimer;
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ------------------------------------------------------------ speech
  let voice = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return;
    const voices = speechSynthesis.getVoices();
    voice = voices.find((v) => v.lang === 'en-GB' && /Daniel|Kate|Serena|Martha|Google UK English Female/i.test(v.name)) ||
      voices.find((v) => v.lang === 'en-GB') || voices.find((v) => /^en/.test(v.lang)) || null;
  }
  if ('speechSynthesis' in window) {
    pickVoice();
    speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', pickVoice);
  }
  // pre-recorded audio for the fixed example sentences (audio/index.json); everything else uses the device voice
  let clips = {};
  let playing = null;
  fetch('audio/index.json').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d && d.clips) clips = d.clips; }).catch(() => {});

  // onEnd (optional) runs once when the reading finishes, is stopped, or another reading starts
  let pendingEnd = null;
  function finishSpeech() { const f = pendingEnd; pendingEnd = null; if (f) f(); }
  function speak(text, onEnd) {
    finishSpeech();
    const unsuitable = window.Safety.check(text);
    if (unsuitable) { safetyWarning(unsuitable.kind); if (onEnd) onEnd(); return; }
    if (playing) { playing.pause(); playing = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    let done = false;
    const end = () => { if (done) return; done = true; if (pendingEnd === end) pendingEnd = null; if (onEnd) onEnd(); };
    pendingEnd = onEnd ? end : null;
    const file = window.AudioClips && clips[window.AudioClips.key(text)];
    if (file) {
      playing = new Audio('audio/' + file);
      playing.onended = end;
      playing.play().catch(() => { playing = null; speakWithDevice(text, end); });
      return;
    }
    speakWithDevice(text, end);
  }
  function stopSpeaking() {
    if (playing) { playing.pause(); playing = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    finishSpeech();
  }

  function speakWithDevice(text, end) {
    if (!('speechSynthesis' in window)) { toast('Sorry, this device can’t read aloud.'); if (end) end(); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'en-GB';
    u.rate = 0.85;
    if (end) { u.onend = end; u.onerror = end; }
    try { speechSynthesis.speak(u); } catch (err) { if (end) end(); }
  }

  // ------------------------------------------------------------ small interface effects
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** swap a button's content: the old content blurs away as the new one sharpens in */
  function swapContent(btn, html) {
    $$('.fx-out', btn).forEach((x) => x.remove());
    if (calm()) { btn.innerHTML = html; return; }
    const out = document.createElement('span');
    out.className = 'fx-out'; out.setAttribute('aria-hidden', 'true');
    out.innerHTML = btn.innerHTML;
    btn.innerHTML = `<span class="fx-in">${html}</span>`;
    btn.appendChild(out);
    out.addEventListener('animationend', () => out.remove());
  }
  /** a little press, and a green ring when something has been saved or checked */
  function pulse(btn, good) {
    if (!btn || calm()) return;
    btn.classList.remove('fx-press', 'fx-pulse'); void btn.offsetWidth;
    btn.classList.add('fx-press'); if (good) btn.classList.add('fx-pulse');
    setTimeout(() => btn.classList.remove('fx-press', 'fx-pulse'), 800);
  }
  /** a Read aloud button that turns into Stop while it is reading */
  function readToggle(btn, getText) {
    if (!btn) return;
    const label = btn.innerHTML;
    const reset = () => { if (!btn.classList.contains('reading-now')) return; btn.classList.remove('reading-now'); swapContent(btn, label); };
    btn.onclick = () => {
      if (btn.classList.contains('reading-now')) { stopSpeaking(); reset(); return; }
      btn.classList.add('reading-now'); swapContent(btn, '⏹️ Stop'); pulse(btn);
      speak(getText(), reset);
    };
  }

  // ------------------------------------------------------------ notebook (stored as 'bank')
  const bank = {
    all() { return store.get('bank', []); },
    key(word, cls) { return (word + '|' + cls).toLowerCase(); },
    has(word, cls) { return this.all().some((e) => this.key(e.word, e.cls) === this.key(word, cls)); },
    add(entry) {
      const unsuitable = window.Safety.check([entry.word, entry.own ? entry.definition : ''].join(' . '));
      if (unsuitable) { safetyWarning(unsuitable.kind); return; }
      const list = this.all().filter((e) => this.key(e.word, e.cls) !== this.key(entry.word, entry.cls));
      list.unshift(Object.assign({ added: new Date().toISOString() }, entry));
      store.set('bank', list);
      updateCount();
    },
    remove(word, cls) {
      store.set('bank', this.all().filter((e) => this.key(e.word, e.cls) !== this.key(word, cls)));
      updateCount();
    },
  };
  /** What may be shown: anything unsuitable that was saved before is hidden (not deleted), and old online meanings are checked again. */
  const shownBank = () => bank.all().filter((e) => !window.Safety.check(e.word)).map((e) => {
    if (isSentence(e)) return e;
    const ok = (t) => (!t || (e.own ? !window.Safety.check(t) : window.Safety.okText(t)) ? t : '');
    return Object.assign({}, e, { definition: ok(e.definition), example: ok(e.example), synonyms: (e.synonyms || []).filter((w) => window.Safety.lookUp(w) === 'ok') });
  });
  function updateCount() {
    const n = shownBank().length;
    const el = document.getElementById('bank-count');
    el.textContent = n;
    el.hidden = n === 0;
  }

  function bankButton(entry, opts) {
    const saved = bank.has(entry.word, entry.cls);
    return `<button class="btn ${opts && opts.small ? 'small' : ''} ${saved ? 'saved' : ''} ${opts && opts.wide ? 'wide' : ''}" data-bank='${esc(JSON.stringify(entry))}'>
      ${saved ? '✓ In my notebook' : '☆ Add to notebook'}</button>`;
  }
  // one listener handles every "add to notebook" button
  document.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-bank]');
    if (!btn) return;
    const entry = JSON.parse(btn.getAttribute('data-bank'));
    if (bank.has(entry.word, entry.cls)) {
      bank.remove(entry.word, entry.cls);
      btn.classList.remove('saved');
      swapContent(btn, '☆ Add to notebook'); pulse(btn);
      toast(`Removed from your notebook`);
    } else {
      bank.add(entry);
      btn.classList.add('saved');
      swapContent(btn, '✓ In my notebook'); pulse(btn, true);
      toast(entry.word.length > 30 ? '📓 Added to your notebook' : `📓 “${entry.word}” added to your notebook`);
    }
    if (location.hash.startsWith('#/notebook')) renderNotebook(location.hash.split('/')[2]);
  });

  // ------------------------------------------------------------ keeping writing suitable for school (see safety.js)
  const SAFETY_TEXT = {
    rude: ['Let’s choose a different word', 'Something you typed isn’t right for school. Please change it, then you can carry on.'],
    adult: ['This word isn’t in our children’s dictionary', 'You haven’t done anything wrong. Ask your teacher or another adult you trust about it.'],
    care: ['Are you OK?', 'If something is worrying you, or someone is hurting you, please tell your teacher or another adult you trust today. It is never your fault, and they will want to help.'],
  };
  const TYPING = 'textarea, input[type="text"], input[type="search"], input:not([type])';
  let safetyField = null;
  /** The pop-up. It never repeats the word. */
  function safetyWarning(kind, field) {
    const [title, text] = SAFETY_TEXT[kind] || SAFETY_TEXT.rude;
    const box = document.getElementById('safety-root');
    const back = document.activeElement;
    safetyField = field || null;
    box.innerHTML = `<div class="safety-back"><div class="safety-box ${kind}" role="alertdialog" aria-modal="true" aria-labelledby="safety-title" aria-describedby="safety-text">
      <img src="icons/owl.svg" alt="" width="84" height="84">
      <h2 id="safety-title">${title}</h2>
      <p id="safety-text">${text}</p>
      ${kind === 'rude' ? '<p class="safety-more">If something is worrying you, talk to an adult you trust.</p>' : ''}
      <button class="btn primary" id="safety-ok">${field && kind === 'rude' ? 'Show me where' : 'OK'}</button></div></div>`;
    const close = () => {
      box.innerHTML = '';
      const f = safetyField; safetyField = null;
      const c = f && f.isConnected && window.Safety.check(f.value);
      if (c) { f.focus(); try { f.setSelectionRange(c.start, c.end); } catch (e) { /* not selectable */ } } else if (back && document.contains(back)) back.focus({ preventScroll: true });
    };
    const ok = document.getElementById('safety-ok');
    ok.onclick = close; ok.focus();
    box.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } if (e.key === 'Tab') { e.preventDefault(); ok.focus(); } };
  }
  /** A warning under the box while a pupil is typing. */
  function safetyNote(field) {
    const c = window.Safety.check(field.value);
    let note = field.nextElementSibling && field.nextElementSibling.classList.contains('safety-note') ? field.nextElementSibling : null;
    field.classList.toggle('safety-flag', !!c && c.kind === 'rude');
    if (!c) { if (note) note.remove(); return; }
    if (!note) { note = document.createElement('p'); note.className = 'safety-note'; note.setAttribute('role', 'alert'); field.after(note); }
    const [title, text] = SAFETY_TEXT[c.kind];
    if (note.dataset.kind !== c.kind) { note.dataset.kind = c.kind; note.innerHTML = `<img src="icons/owl.svg" alt="" width="36" height="36"><span><strong>${title}.</strong> ${text}</span>`; }
  }
  let safetyTimer = 0;
  document.addEventListener('input', (e) => {
    const f = e.target;
    if (!f.matches || !f.matches(TYPING)) return;
    clearTimeout(safetyTimer);
    // wait for a pause, so a longer word isn't judged half-way through
    if (f.nextElementSibling && f.nextElementSibling.classList.contains('safety-note')) safetyNote(f);
    else safetyTimer = setTimeout(() => { if (f.isConnected) safetyNote(f); }, 700);
  });
  document.addEventListener('focusout', (e) => {   // after a moment, so the note doesn't push a button away while it is being tapped
    const f = e.target;
    if (f.matches && f.matches(TYPING)) setTimeout(() => { if (f.isConnected) safetyNote(f); }, 450);
  });
  // no button works while there is an unsuitable word in a box nearby (except clearing, closing and leaving)
  const cared = new WeakMap();
  function safetyStop(e, from) {
    if (from.closest('#safety-root')) return;
    const area = from.closest('#modal-root') || from.closest('#app');
    if (!area) return;
    const field = $$(TYPING, area).find((f) => f.offsetParent && window.Safety.check(f.value));
    if (!field) return;
    const c = window.Safety.check(field.value);
    if (c.kind === 'care') { if (cared.get(field) === field.value) return; cared.set(field, field.value); }   // a kind word once, then they can carry on
    e.preventDefault(); e.stopImmediatePropagation();
    safetyNote(field);
    safetyWarning(c.kind, field);
  }
  const SAFETY_FREE = '#clear, #lu-clear, #nb-clear, [data-close], [data-sample], [data-lu-sample], [data-lu-sentence], [data-gmode], #wr-clear, #tp-clear';
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button, [role="button"], input[type="submit"]');
    if (b && !b.matches(SAFETY_FREE)) safetyStop(e, b);
  }, true);
  document.addEventListener('submit', (e) => safetyStop(e, e.target), true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches && e.target.matches(TYPING) && e.target.tagName !== 'TEXTAREA') safetyStop(e, e.target);
  }, true);

  // ------------------------------------------------------------ router
  function route() {
    closeModal();
    app.onclick = null;
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    const page = parts[0] || '';
    const arg = parts.slice(1).join('/');
    updateMenu(page);
    window.scrollTo(0, 0);
    if (page === 'grammar') renderGrammar();
    else if (page === 'vocab') renderVocab(decodeURIComponent(arg || ''));
    else if (page === 'levelup') renderLevelUp();
    else if (page === 'figurative') renderFigurative(decodeURIComponent(arg || ''));
    else if (page === 'peat') renderPeat(decodeURIComponent(arg || ''));
    else if (page === 'builder') renderBuilder(arg);
    else if (page === 'writing') renderWriting(arg);
    else if (page === 'topics') renderTopics(arg);
    else if (page === 'notebook') renderNotebook(arg);
    else if (page === 'bank') { location.replace('#/notebook'); return; }
    else renderHome();
    applyFont();
    app.focus({ preventScroll: true });
  }
  $$('svg[data-icon]').forEach((s) => { s.outerHTML = Icons.svg(s.dataset.icon); });
  ['app', 'section-tabs', 'modal-root', 'toast'].forEach((id) => Icons.watch(document.getElementById(id)));
  // home cards: the spotlight follows the pointer (or finger, while pressing)
  const spot = (e) => {
    const c = e.target.closest && e.target.closest('.corner');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--x', `${e.clientX - r.left}px`);
    c.style.setProperty('--y', `${e.clientY - r.top}px`);
    return c;
  };
  document.addEventListener('pointermove', spot, { passive: true });
  document.addEventListener('pointerdown', (e) => { const c = spot(e); if (c && e.pointerType !== 'mouse') c.classList.add('touch'); }, { passive: true });
  ['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => $$('.corner.touch').forEach((c) => c.classList.remove('touch')), { passive: true }));
  window.addEventListener('hashchange', route);

  // ------------------------------------------------------------ main menu (3 areas)
  const AREAS = {
    explore: { label: '🔍 Explore words', pages: [['grammar', '✏️ Glorious Grammar'], ['vocab', '📖 Vivid Vocabulary'], ['topics', '🧭 Topic Words']] },
    write: { label: '✍️ Improve my writing', pages: [['levelup', '⚡ Level Up!'], ['figurative', '🎨 Figurative Language'], ['peat', '🧱 Alan Peat Sentences'], ['builder', '🧩 Sentence Builder'], ['writing', '📝 Writing for a Purpose']] },
  };
  function closeMenus(except) {
    $$('.nav-group').forEach((g) => {
      if (g === except) return;
      const btn = $('.nav-btn', g);
      btn.setAttribute('aria-expanded', 'false');
      $('.nav-menu', g).hidden = true;
    });
  }
  document.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.nav-group > .nav-btn');
    if (btn) {
      const g = btn.parentElement;
      const open = btn.getAttribute('aria-expanded') !== 'true';
      closeMenus(g);
      btn.setAttribute('aria-expanded', String(open));
      $('.nav-menu', g).hidden = !open;
      if (open) { const first = $('.nav-menu a', g); if (first && ev.detail === 0) first.focus(); }
      return;
    }
    if (!ev.target.closest('.nav-menu')) closeMenus();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('.nav-menu:not([hidden])')) {
      const g = $('.nav-menu:not([hidden])').parentElement;
      closeMenus();
      $('.nav-btn', g).focus();
    }
  });
  function updateMenu(page) {
    closeMenus();
    $$('.nav a[data-nav]').forEach((a) => {
      const on = a.dataset.nav === page;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $$('.nav-group').forEach((g) => $('.nav-btn', g).classList.toggle('active', !!$('a.active', g)));
    // tabs for the other pages in the same area
    const strip = document.getElementById('section-tabs');
    const area = Object.values(AREAS).find((a) => a.pages.some(([p]) => p === page));
    strip.hidden = !area;
    strip.innerHTML = area ? `<span class="st-label">${area.label}</span>` + area.pages.map(([p, label]) =>
      `<a href="#/${p}" class="${p === page ? 'on' : ''}" ${p === page ? 'aria-current="page"' : ''}>${label}</a>`).join('') : '';
  }

  const FIG_ICON = { simile: 'equal', metaphor: 'drama', personification: 'wind', alliteration: 'case-sensitive', onomatopoeia: 'megaphone', hyperbole: 'rocket', idiom: 'message-square-quote', pathetic: 'cloud-rain', oxymoron: 'contrast', assonance: 'music', imagery: 'eye' };

  // ================================================================ HOME
  function renderHome() {
    document.title = 'WordWise';
    const sample = [['Marcus', 'propernoun'], ['woke', 'verb'], ['before', 'preposition'], ['the', 'determiner'], ['golden', 'adjective'], ['sun', 'noun']];
    app.innerHTML = `
      <section class="hero">
        <h1 class="hero-title"><img class="hero-owl" src="icons/owl.svg" alt="" width="96" height="96"><span>Word<em>Wise</em></span></h1>
        <p class="lead">Explore any text word by word. See every word class in colour, find out what words mean, and save the best words and sentences in your own notebook.</p>
      </section>
      <section class="font-option" aria-label="Reading options">
        <div class="font-option-text">
          <span class="font-sample" aria-hidden="true">Aa</span>
          <div>
            <strong>Dyslexia-friendly font</strong>
            <span class="muted small">Switch every page to the OpenDyslexic font.</span>
          </div>
        </div>
        <button class="switch" role="switch" aria-checked="${state.dyslexic}" aria-label="Dyslexia-friendly font (OpenDyslexic)" data-font-toggle>
          <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
          <span class="switch-label">${state.dyslexic ? 'On' : 'Off'}</span>
        </button>
      </section>
      <section class="corners" aria-label="Choose an area">
        <a class="corner grammar" href="#/grammar">
          <span class="corner-icon">${Icons.svg('pencil')}</span>
          <h2>Glorious Grammar</h2>
          <div class="sample" aria-hidden="true">${sample.map(([w, c]) => `<span class="c-${c}">${w}</span>`).join('')}</div>
          <p>Paste any text and explore its <strong>language</strong> (punctuation), <strong>grammar</strong> (word classes and tenses) and <strong>structure</strong> (paragraphs and links).</p>
          <span class="go">Start exploring →</span>
        </a>
        <a class="corner vocab" href="#/vocab">
          <span class="corner-icon">${Icons.svg('book-open')}</span>
          <h2>Vivid Vocabulary</h2>
          <p>Look up any word to find its meaning, its word class and synonyms to try in your writing. A dictionary and thesaurus in one.</p>
          <span class="go">Look up a word →</span>
        </a>
        <a class="corner levelup" href="#/levelup">
          <span class="corner-icon">${Icons.svg('zap')}</span>
          <h2>Level Up!</h2>
          <div class="sample" aria-hidden="true"><span class="lu-demo-old">said</span> → <span class="lu-demo-new">bellowed</span></div>
          <p>Type your writing, then swap plain words for ambitious and challenge words.</p>
          <span class="go">Level up my writing →</span>
        </a>
        <a class="corner figurative" href="#/figurative">
          <span class="corner-icon">${Icons.svg('palette')}</span>
          <h2>Figurative Language</h2>
          <div class="sample" aria-hidden="true"><span class="fig-demo">as quiet as a mouse</span><span class="fig-demo">Crash!</span></div>
          <p>Similes, metaphors, personification and more, each with examples, what they mean and when to use them.</p>
          <span class="go">Explore techniques →</span>
        </a>
        <a class="corner peat" href="#/peat">
          <span class="corner-icon">${Icons.svg('blocks')}</span>
          <h2>Alan Peat Sentences</h2>
          <div class="sample" aria-hidden="true"><span class="peat-demo">2A</span><span class="peat-demo">, BOYS</span><span class="peat-demo">3 ___ed,</span></div>
          <p>All the sentence types in one place: how each one works, examples, and your own sentences with a checklist.</p>
          <span class="go">Build sentences →</span>
        </a>
        <a class="corner builder" href="#/builder">
          <span class="corner-icon">${Icons.svg('puzzle')}</span>
          <h2>Sentence Builder</h2>
          <div class="sample" aria-hidden="true"><span class="sb-demo c-determiner">The</span><span class="sb-demo c-adjective">friendly</span><span class="sb-demo c-noun">pilot</span><span class="sb-demo c-verb">waved</span></div>
          <p>Build sentences part by part with colour-coded, shaped pieces, then spot the parts in a sentence. From Early Years to Year 6.</p>
          <span class="go">Start building →</span>
        </a>
        <a class="corner topics" href="#/topics">
          <span class="corner-icon">${Icons.svg('compass')}</span>
          <div>
            <h2>Topic Words</h2>
            <p>Collect words for your topic, from pirates and pharaohs to the Tudors. See what each word means, play Which word?, use your words in writing and print a word mat.</p>
          </div>
          <span class="go">Choose a topic →</span>
        </a>
        <a class="corner writing" href="#/writing">
          <span class="corner-icon">${Icons.svg('file-pen-line')}</span>
          <div>
            <h2>Writing for a Purpose</h2>
            <p>Plan and write a whole text: stories, poems, letters, reports, instructions and arguments. Read an example, plan each part, then write and check your own. Years 1 to 6.</p>
          </div>
          <span class="go">Start writing →</span>
        </a>
      </section>
      <p class="home-foot">Tip for iPad: tap the Share button in Safari, then “Add to Home Screen” to use WordWise like an app.</p>`;
  }

  // ================================================================ GRAMMAR
  const SAMPLES = [
    { title: 'The Lighthouse', text: 'The old lighthouse stood proudly on the jagged rocks. Every night, its golden beam swept slowly across the dark sea. Mira loved to watch it from her small bedroom window.\n\nOne stormy evening, the light suddenly went out! Mira grabbed her torch and raced down the winding path because she knew the fishing boats needed help.' },
    { title: 'Volcanoes', text: 'A volcano is an opening in the surface of the Earth. When pressure builds up underground, hot melted rock called magma rises towards the surface. Some volcanoes erupt violently, but others ooze lava gently down their slopes.' },
    { title: 'The Fox and the Crow', text: 'A hungry fox spotted a crow sitting on a branch with a piece of cheese in its beak. "What beautiful feathers you have!" said the fox sweetly. "I am sure your voice is even lovelier." The proud crow opened her beak to sing, and the cheese fell straight into the clever fox\'s mouth. Oh dear!' },
  ];

  const GMODES = {
    language: { icon: '✏️', label: 'Language', sub: 'Punctuation & capital letters', blurb: 'Find every punctuation mark and capital letter, and find out why it is used.', go: '✏️ Check the punctuation' },
    grammar: { icon: '🧩', label: 'Grammar', sub: 'Word classes & tenses', blurb: 'Colour every word by its word class, and spot the tenses of the verbs.', go: '🎨 Colour my words' },
    structure: { icon: '🏗️', label: 'Structure', sub: 'Paragraphs & cohesion', blurb: 'See how the text is organised: paragraphs, linking words and types of sentence.', go: '🏗️ Show the structure' },
  };

  function renderGrammar() {
    document.title = 'Glorious Grammar · WordWise';
    if (state.text && !state.analysis) {
      try { analyseGrammarText(state.text); state.editing = false; } catch (e) { state.editing = true; }
    }
    if (state.editing || !state.analysis) renderGrammarInput();
    else renderGrammarResult();
  }

  function analyseGrammarText(text) {
    state.analysis = window.Grammar.analyse(text);
    state.tenses = null;
    state.punct = null;
    state.structure = null;
  }
  // the extra analyses are only worked out when a tab needs them
  function tensesOf() { if (!state.tenses) state.tenses = window.Tenses.analyse(state.analysis); return state.tenses; }
  function punctOf() { if (!state.punct) state.punct = window.Punctuation.analyse(state.text, window.Grammar); return state.punct; }
  function structureOf() { if (!state.structure) state.structure = window.Structure.analyse(state.analysis, tensesOf()); return state.structure; }

  function renderGrammarInput() {
    const mode = GMODES[state.gmode] ? state.gmode : 'grammar';
    app.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Glorious Grammar</h1>
        </div>
      </div>
      <p class="lead">What would you like to explore? Choose one, then write or paste a sentence, a paragraph or a whole piece of writing.</p>
      <div class="gm-options" role="radiogroup" aria-label="What to explore">
        ${Object.entries(GMODES).map(([k, m]) => `
          <button class="gm-option ${k === mode ? 'on' : ''}" role="radio" aria-checked="${k === mode}" data-gmode="${k}">
            <span class="gm-icon" aria-hidden="true">${m.icon}</span>
            <strong>${m.label}</strong>
            <span class="gm-sub">${m.sub}</span>
            <span class="gm-blurb">${m.blurb}</span>
          </button>`).join('')}
      </div>
      <div class="card input-card">
        <label for="text-in" class="sr-only">Your text</label>
        <textarea id="text-in" placeholder="Type or paste your text here…" spellcheck="true">${esc(state.text)}</textarea>
        <div class="input-actions">
          <button class="btn primary" id="go">${GMODES[mode].go}</button>
          <button class="btn ghost" id="clear">Clear</button>
          <span class="spacer"></span>
          <span class="muted small" id="wc"></span>
        </div>
        <div class="samples">
          <h3>No text yet? Try one of these:</h3>
          <div class="chips">${SAMPLES.map((s, i) => `<button class="chip" data-sample="${i}">${esc(s.title)}</button>`).join('')}</div>
        </div>
      </div>`;
    const ta = $('#text-in');
    const wc = () => {
      const n = (ta.value.match(/[A-Za-z0-9’']+/g) || []).length;
      $('#wc').textContent = n ? `${n} word${n === 1 ? '' : 's'}` : '';
    };
    wc();
    ta.addEventListener('input', () => { wc(); store.set('text', ta.value); });
    $$('[data-gmode]').forEach((b) => {
      b.onclick = () => {
        state.gmode = b.dataset.gmode; store.set('gmode', state.gmode);
        $$('[data-gmode]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); });
        $('#go').textContent = GMODES[state.gmode].go;
      };
    });
    $('#clear').onclick = () => { ta.value = ''; store.set('text', ''); wc(); ta.focus(); };
    $$('[data-sample]').forEach((b) => { b.onclick = () => { ta.value = SAMPLES[b.dataset.sample].text; wc(); store.set('text', ta.value); }; });
    $('#go').onclick = () => {
      const text = ta.value.trim();
      if (!text) { toast('Type or paste some text first!'); ta.focus(); return; }
      if (text.length > 20000) { toast('That text is very long. Try a shorter piece (under 20,000 characters).'); return; }
      state.text = ta.value;
      store.set('text', state.text);
      analyseGrammarText(state.text);
      state.filter.clear();
      state.pfilter.clear();
      state.editing = false;
      renderGrammarResult();
      window.scrollTo(0, 0);
    };
  }

  function renderGrammarResult() {
    const mode = GMODES[state.gmode] ? state.gmode : 'grammar';
    const head = {
      language: 'Tap a mark to find out <em>why</em>',
      grammar: state.gsub === 'tenses' ? 'Tap a verb to explore its <em>tense</em>' : 'Tap any word to <em>explore it</em>',
      structure: 'How is this text <em>built</em>?',
    }[mode];
    app.innerHTML = `
      <div class="page-head">
        <div>
          <h1>${head}</h1>
        </div>
      </div>
      <div class="lu-modes gm-tabs" role="tablist" aria-label="Language, grammar or structure">
        ${Object.entries(GMODES).map(([k, m]) => `<button role="tab" aria-selected="${k === mode}" data-gtab="${k}">${m.icon} ${m.label}<span class="lu-count">${m.sub}</span></button>`).join('')}
      </div>
      <div class="toolbar" role="toolbar" aria-label="Reading tools">
        <button class="btn small" id="edit">✏️ Change text</button>
        ${mode === 'grammar' ? `<button class="toggle" id="labels" aria-pressed="${state.labels}">🏷️ Labels</button>` : ''}
        ${mode === 'grammar' && state.gsub !== 'tenses' ? `<button class="toggle" id="colour" aria-pressed="${state.colour}">🎨 Colours</button>` : ''}
        <span class="seg" role="group" aria-label="Text size">
          <button id="smaller" aria-label="Smaller text">A−</button><button id="bigger" aria-label="Bigger text">A+</button>
        </span>
        <span class="spacer"></span>
        <button class="btn small ghost" id="read-all">🔊 Read aloud</button>
        <button class="btn small ghost" id="to-levelup">⚡ Level up this text</button>
        <button class="btn small ghost no-print" id="print">🖨️ Print</button>
      </div>
      <div id="gm-body"></div>`;

    $$('[data-gtab]').forEach((b) => { b.onclick = () => { state.gmode = b.dataset.gtab; store.set('gmode', state.gmode); renderGrammarResult(); }; });
    $('#edit').onclick = () => { state.editing = true; renderGrammarInput(); $('#text-in').focus(); };
    $('#smaller').onclick = () => { state.size = Math.max(16, state.size - 3); store.set('size', state.size); applyView(); };
    $('#bigger').onclick = () => { state.size = Math.min(56, state.size + 3); store.set('size', state.size); applyView(); };
    readToggle($('#read-all'), () => state.text);
    $('#to-levelup').onclick = () => { startLevelUp(state.text); lu.editing = false; location.hash = '#/levelup'; };
    $('#print').onclick = () => window.print();
    const lab = $('#labels'); if (lab) lab.onclick = () => { state.labels = !state.labels; store.set('labels', state.labels); applyView(); };
    const col = $('#colour'); if (col) col.onclick = () => {
      const reading = $('#reading.reading');
      if (!reading || calm()) { state.colour = !state.colour; applyView(); return; }
      // a plain copy of the text sits on top and is wiped away (colours on) or wiped in (colours off)
      $$('.fx-sweep, .fx-marker', reading).forEach((x) => x.remove());
      const on = !state.colour, cs = getComputedStyle(reading);
      const ov = document.createElement('div');
      ov.className = 'fx-sweep'; ov.setAttribute('aria-hidden', 'true');
      ov.style.padding = cs.padding; ov.style.background = cs.backgroundColor;
      ov.innerHTML = reading.innerHTML;
      const mk = document.createElement('span'); mk.className = 'fx-marker';
      reading.append(ov, mk);
      const ease = 'cubic-bezier(.65, 0, .35, 1)', ms = on ? 1000 : 750;
      if (on) { state.colour = true; applyView(); }
      ov.animate(on ? [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }] : [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: ms, easing: ease, fill: 'forwards' })
        .onfinish = () => { if (!on) { state.colour = false; applyView(); } ov.remove(); };
      mk.animate([{ left: '0%', opacity: 1 }, { left: '100%', opacity: 1, offset: .92 }, { left: '100%', opacity: 0 }], { duration: ms, easing: ease, fill: 'forwards' }).onfinish = () => mk.remove();
    };

    if (mode === 'language') renderLanguageView();
    else if (mode === 'structure') renderStructureView();
    else renderGrammarView();
    applyView();
  }

  // ---------------------------------------------------------- GRAMMAR tab: word classes / tenses
  function renderGrammarView() {
    const body = $('#gm-body');
    const sub = state.gsub === 'tenses' ? 'tenses' : 'classes';
    body.innerHTML = `
      <div class="seg gm-sub" role="group" aria-label="Word classes or tenses">
        <button data-gsub="classes" aria-pressed="${sub === 'classes'}">🎨 Word classes</button>
        <button data-gsub="tenses" aria-pressed="${sub === 'tenses'}">⏰ Tenses</button>
      </div>
      <div id="gm-inner"></div>`;
    $$('[data-gsub]').forEach((b) => { b.onclick = () => { state.gsub = b.dataset.gsub; store.set('gsub', state.gsub); renderGrammarResult(); }; });
    if (sub === 'tenses') renderTensesView($('#gm-inner'));
    else renderClassesView($('#gm-inner'));
  }

  function renderClassesView(el) {
    const a = state.analysis;
    const counts = {};
    a.tokens.forEach((t) => { counts[t.cls] = (counts[t.cls] || 0) + 1; });
    const wordCount = a.tokens.filter((t) => t.cls !== 'other' || /[a-z0-9]/i.test(t.text)).length;
    const body = a.paragraphs.filter((p) => !p.blank).map((p) => '<p>' + p.tokens.map((t) => {
      const lead = esc(t.pre);
      const trail = esc(t.post);
      if (!/[a-z0-9]/i.test(t.text)) return lead + esc(t.text) + trail;
      return `${lead}<button class="w c-${t.cls}" data-id="${t.id}" aria-label="${esc(t.text)}, ${esc(clsInfo(t.cls).label)}"><span class="wt">${esc(t.text)}</span><span class="wl" aria-hidden="true">${esc(clsInfo(t.cls).short)}</span></button>${trail}`;
    }).join('') + '</p>').join('');
    el.innerHTML = `
      <div class="legend ${state.filter.size ? 'filtering' : ''}" id="legend" role="group" aria-label="Word classes: tap to show only that class">
        ${ORDER.filter((c) => counts[c]).map((c) => `<button class="c-${c} ${state.filter.has(c) ? 'on' : ''}" data-cls="${c}" aria-pressed="${state.filter.has(c)}"><span class="swatch"></span>${esc(CLASSES[c].label)} <span class="n">${counts[c]}</span></button>`).join('')}
        ${state.filter.size ? '<button class="c-other on" id="show-all">✕ Show all</button>' : ''}
      </div>
      <p class="legend-hint">Tap a word class above to spot only those words. Tap a word in the text to open its card.</p>
      <div class="stats">${wordCount} words</div>
      <article class="reading ${state.filter.size ? 'filtering' : ''}" id="reading" lang="en">${body}</article>`;
    $$('#legend [data-cls]').forEach((b) => {
      b.onclick = () => {
        const c = b.dataset.cls;
        if (state.filter.has(c)) state.filter.delete(c); else state.filter.add(c);
        renderGrammarResult();
      };
    });
    const all = $('#show-all');
    if (all) all.onclick = () => { state.filter.clear(); renderGrammarResult(); };
    $('#reading').addEventListener('click', (ev) => {
      const w = ev.target.closest('.w');
      if (!w) return;
      const tok = state.analysis.tokens[+w.dataset.id];
      $$('.w.sel').forEach((x) => x.classList.remove('sel'));
      w.classList.add('sel');
      openWordCard(tok, w);
    });
  }

  function renderTensesView(el) {
    const T = window.Tenses.TENSES;
    const r = tensesOf();
    const a = state.analysis;
    const owner = new Map();
    r.phrases.forEach((p, n) => { for (let k = p.span[0]; k <= p.span[1]; k++) owner.set(k, n); });
    const keys = Object.keys(T).filter((k) => r.summary.counts[k]);
    const body = a.paragraphs.filter((p) => !p.blank).map((p) => '<p>' + p.tokens.map((t) => {
      const i = a.tokens.indexOf(t);
      const n = owner.get(i);
      if (n == null) return esc(t.pre + t.text + t.post);
      const ph = r.phrases[n];
      const first = i === ph.span[0];
      const last = i === ph.span[1];
      const inner = esc(t.text) + (last ? '' : esc(t.post));
      return `${esc(t.pre)}${first ? `<button class="tv" data-ph="${n}" style="--tc:${T[ph.key].colour};--ts:${T[ph.key].soft}" aria-label="${esc(ph.text)}: ${esc(T[ph.key].name)}">` : ''}${inner}${last ? `<span class="tv-l" aria-hidden="true">${esc(shortTense(ph.key))}</span></button>${esc(t.post)}` : ''}`;
    }).join('') + '</p>').join('');
    el.innerHTML = `
      <section class="card gm-summary">
        <h2>⏰ Tenses in this text</h2>
        <p>${esc(r.summary.message)}</p>
        <div class="chips">${keys.map((k) => `<span class="chip tense-chip" style="--tc:${T[k].colour};--ts:${T[k].soft}"><span class="tdot"></span>${esc(T[k].name)} <strong>${r.summary.counts[k]}</strong></span>`).join('') || '<span class="muted">No verbs found.</span>'}</div>
        ${r.summary.notes.length ? `<ul class="gm-notes">${r.summary.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      </section>
      <p class="legend-hint">Each verb (and its auxiliary verbs) is highlighted in the colour of its tense. Tap one to find out how the tense is made and why it is used.</p>
      <article class="reading tense-reading" id="reading" lang="en">${body}</article>`;
    $('#reading').addEventListener('click', (ev) => {
      const b = ev.target.closest('.tv');
      if (b) openTenseCard(r.phrases[+b.dataset.ph]);
    });
  }
  function shortTense(key) {
    return { 'simple-present': 'present', 'simple-past': 'past', 'present-progressive': 'pres. prog.', 'past-progressive': 'past prog.',
      'present-perfect': 'pres. perfect', 'past-perfect': 'past perfect', 'present-perfect-progressive': 'pres. perf. prog.',
      'past-perfect-progressive': 'past perf. prog.', 'future-will': 'future', 'future-going-to': 'future', 'future-progressive': 'future prog.',
      'future-perfect': 'future perfect', modal: 'modal', 'modal-perfect': 'modal + have', command: 'command' }[key] || key;
  }

  function sentenceOfTokens(sid) {
    const ts = state.analysis.tokens.filter((t) => t.sentence === sid);
    return ts.map((t, k) => (k ? t.pre : '') + t.text + (k === ts.length - 1 ? t.post.trimEnd() : t.post)).join('').trim();
  }

  function openTenseCard(ph) {
    const T = window.Tenses.TENSES[ph.key];
    const sent = sentenceOfTokens(ph.sentence);
    const modal = openModal(`
      <div class="modal-head" style="--c:${T.soft};--cl:${T.colour}">
        <div>
          <h2 id="modal-title">${esc(ph.text)}</h2>
          <span class="badge" style="--c:${T.soft};--cl:${T.colour}">${esc(T.name)}${ph.passive ? ' · passive voice' : ''}</span>
        </div>
        <button class="close" data-close aria-label="Close">×</button>
      </div>
      <div class="modal-body">
        <section><h3>📝 In your text</h3><div class="context">${highlightInSentence(sent, ph.text, 'verb')}</div></section>
        <section><h3>🔍 Why is it used here?</h3><p class="why-box">${esc(ph.why)}</p></section>
        <section><h3>🛠️ How it is made</h3><p style="margin:0">${esc(T.formula)}</p></section>
        <section><h3>📘 When we use it</h3><p style="margin:0">We use the ${esc(T.name.toLowerCase())} ${esc(T.use)}</p></section>
        ${ph.passive ? '<section class="note">💡 This verb is in the <strong>passive voice</strong>: the subject has the action done to it (e.g. <em>The cake was eaten by the dog</em>), instead of doing the action (<em>The dog ate the cake</em>).</section>' : ''}
        <section><h3>📌 Another example</h3><p class="example" style="margin:0">${esc(T.example)}</p></section>
      </div>
      <div class="modal-foot"><button class="btn wide" id="hear">🔊 Hear the sentence</button></div>`, 'verb');
    $('#hear', modal).onclick = () => speak(sent);
  }

  // ---------------------------------------------------------- LANGUAGE tab: punctuation & capital letters
  function renderLanguageView() {
    const P = window.Punctuation;
    const r = punctOf();
    const counts = {};
    r.marks.forEach((m) => { counts[m.type] = (counts[m.type] || 0) + 1; });
    const types = P.ORDER.filter((k) => counts[k]);
    const filtering = state.pfilter.size > 0;
    // text with every mark as a button
    const starts = new Map(r.marks.map((m, n) => [m.start, n]));
    const checkAt = new Set();
    r.checks.forEach((c) => { for (let k = c.start; k < c.end; k++) checkAt.add(k); });
    let html = '';
    for (let i = 0; i < r.text.length; i++) {
      const n = starts.get(i);
      if (n != null) {
        const m = r.marks[n];
        const T = P.TYPES[m.type];
        const dim = filtering && !state.pfilter.has(m.type);
        html += `<button class="pm pm-${m.type} ${dim ? 'dim' : ''} ${checkAt.has(i) ? 'pm-check' : ''}" data-mark="${n}" style="--pc:${T.colour};--ps:${T.soft}" aria-label="${esc(T.name)}">${esc(m.text)}</button>`;
        i = m.end - 1;
        continue;
      }
      const c = r.text[i];
      if (c === '\n') { html += r.text[i + 1] === '\n' ? '</p><p>' : '<br>'; if (r.text[i + 1] === '\n') i++; continue; }
      html += checkAt.has(i) && c !== ' ' ? `<span class="chk">${esc(c)}</span>` : esc(c);
    }
    const body = $('#gm-body');
    body.innerHTML = `
      <section class="card gm-summary">
        <h2>✏️ Punctuation and capital letters</h2>
        <p style="margin-top:0">This text uses <strong>${r.marks.length}</strong> punctuation marks and capital letters. Tap a type to spot only those, or tap any mark in the text.</p>
        <div class="legend pm-legend ${filtering ? 'filtering' : ''}" role="group" aria-label="Types of punctuation">
          ${types.map((k) => `<button class="${state.pfilter.has(k) ? 'on' : ''}" data-ptype="${k}" aria-pressed="${state.pfilter.has(k)}" style="--c:${P.TYPES[k].soft};--cl:${P.TYPES[k].colour}"><span class="pm-sym">${esc(P.TYPES[k].symbol)}</span>${esc(P.TYPES[k].name)} <span class="n">${counts[k]}</span></button>`).join('')}
          ${filtering ? '<button class="on" id="p-all" style="--c:#fff;--cl:var(--ink)">✕ Show all</button>' : ''}
        </div>
        ${r.checks.length
          ? `<div class="gm-checks"><h3>🔍 Things to check</h3><ul>${r.checks.map((c) => `<li><span class="chk-snip">“${esc(snippet(r.text, c.start))}”</span> ${esc(c.message)}</li>`).join('')}</ul></div>`
          : '<p class="gm-ok">🔍 We didn’t find anything to fix in the things WordWise can check.</p>'}
        ${checkedNote(r.checks.length)}
      </section>
      <article class="reading punct-reading" id="reading" lang="en"><p>${html}</p></article>`;
    $$('[data-ptype]').forEach((b) => {
      b.onclick = () => { const k = b.dataset.ptype; if (state.pfilter.has(k)) state.pfilter.delete(k); else state.pfilter.add(k); renderGrammarResult(); };
    });
    const all = $('#p-all'); if (all) all.onclick = () => { state.pfilter.clear(); renderGrammarResult(); };
    $('#reading').addEventListener('click', (ev) => {
      const b = ev.target.closest('.pm');
      if (b) openMarkCard(r, r.marks[+b.dataset.mark]);
    });
  }
  function snippet(text, pos) {
    const s = Math.max(0, text.lastIndexOf(' ', Math.max(0, pos - 12)));
    return text.slice(s, Math.min(text.length, pos + 14)).replace(/\s+/g, ' ').trim();
  }

  function openMarkCard(r, m) {
    const T = window.Punctuation.TYPES[m.type];
    const s = r.sentences[m.sentence];
    let context = '';
    if (s) {
      const rel = m.start - s.start;
      const len = m.type === 'capital' ? (m.word || m.text).length : m.end - m.start;
      context = esc(s.text.slice(0, rel)) + `<mark class="pm-mark" style="--pc:${T.colour};--ps:${T.soft}">${esc(s.text.slice(rel, rel + len))}</mark>` + esc(s.text.slice(rel + len));
    }
    const modal = openModal(`
      <div class="modal-head" style="--c:${T.soft};--cl:${T.colour}">
        <div>
          <h2 id="modal-title"><span class="pm-big" style="color:${T.colour}">${esc(m.type === 'capital' ? m.text : m.text)}</span> ${esc(T.name)}</h2>
          <span class="badge" style="--c:#fff;--cl:${T.colour}">${m.type === 'capital' ? 'Capital letter' : 'Punctuation'}</span>
        </div>
        <button class="close" data-close aria-label="Close">×</button>
      </div>
      <div class="modal-body">
        ${context ? `<section><h3>📝 In your text</h3><div class="context">${context}</div></section>` : ''}
        <section><h3>🔍 Why is it used here?</h3><p class="why-box">${esc(m.reason)}</p></section>
        <section><h3>📘 What is it for?</h3><p style="margin:0">${esc(T.what)}</p></section>
        ${T.example ? `<section><h3>📌 Another example</h3><p class="example" style="margin:0">${esc(T.example)}</p></section>` : ''}
      </div>
      <div class="modal-foot"><button class="btn wide" id="hear">🔊 Hear the sentence</button></div>`, 'other');
    $('#hear', modal).onclick = () => speak(s ? s.text : m.text);
  }

  // ---------------------------------------------------------- STRUCTURE tab: paragraphs & cohesion
  function renderStructureView() {
    const S = window.Structure;
    const r = structureOf();
    const a = state.analysis;
    const sum = r.summary;
    const devAt = new Map();
    r.devices.forEach((d, n) => d.ids.forEach((id) => { if (!devAt.has(id)) devAt.set(id, n); }));
    const sentById = new Map(r.sentences.map((s) => [s.id, s]));
    const paras = a.paragraphs.filter((p) => !p.blank && p.tokens.length);
    const linkLegend = Object.entries(sum.funcs).map(([f, n]) => `<span class="chip st-chip" style="--sc:${S.LINKS[f].colour};--ss:${S.LINKS[f].soft}"><span class="tdot"></span>${esc(S.LINKS[f].label)} <strong>${n}</strong></span>`).join('');

    const paraHtml = paras.map((p, pi) => {
      const info = r.paragraphs[pi];
      const firstSid = p.tokens[0].sentence;
      let html = '';
      p.tokens.forEach((t, k) => {
        const i = a.tokens.indexOf(t);
        const isFirstInSent = k === 0 || p.tokens[k - 1].sentence !== t.sentence;
        const isLastInSent = k === p.tokens.length - 1 || p.tokens[k + 1].sentence !== t.sentence;
        if (isFirstInSent) html += `<span class="st-sent ${t.sentence === firstSid && info.sentences.length > 1 ? 'st-topic' : ''}">`;
        const d = devAt.get(i);
        let word = esc(t.text);
        if (d != null) {
          const dev = r.devices[d];
          const style = dev.type === 'link' ? `--sc:${S.LINKS[dev.func].colour};--ss:${S.LINKS[dev.func].soft}` : '';
          word = `<button class="st-dev st-${dev.type}" data-dev="${d}" style="${style}">${word}</button>`;
        }
        html += esc(isFirstInSent ? t.pre.trimStart() : t.pre) + word + esc(isLastInSent ? t.post.trimEnd() : t.post);
        if (isLastInSent) {
          const s = sentById.get(t.sentence);
          html += '</span>';
          if (s) html += ` <button class="st-badge st-${s.shape}" data-sent="${s.id}" aria-label="${esc(S.SHAPES[s.shape].name)}">${esc(s.shape)}</button> `;
        }
      });
      return `
        ${pi > 0 ? `<div class="st-between"><strong>🔗 How paragraph ${pi + 1} links to paragraph ${pi}</strong><ul>${info.links.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>` : ''}
        <section class="card st-para">
          <header><span class="st-num">¶ ${pi + 1}</span> <span class="muted small">${info.sentences.length} sentence${info.sentences.length === 1 ? '' : 's'} · ${info.words} words</span>
            ${info.sentences.length > 1 ? '<span class="st-key st-topic-key">topic sentence</span>' : ''}</header>
          <p class="st-text">${html}</p>
        </section>`;
    }).join('');

    $('#gm-body').innerHTML = `
      <section class="card gm-summary">
        <h2>🏗️ The structure of this text</h2>
        <div class="st-tiles">
          <div><strong>${sum.paragraphs}</strong><span>paragraph${sum.paragraphs === 1 ? '' : 's'}</span></div>
          <div><strong>${sum.sentences}</strong><span>sentence${sum.sentences === 1 ? '' : 's'}</span></div>
          <div><strong>${sum.avg}</strong><span>words per sentence</span></div>
        </div>
        <p class="sub-h">Types of sentence</p>
        <div class="chips">
          ${Object.entries(sum.shapes).filter(([, n]) => n).map(([k, n]) => `<button class="chip" data-shape="${k}"><span class="st-badge st-${k}" aria-hidden="true">${k}</span> ${esc(S.SHAPES[k].name)}s <strong>${n}</strong></button>`).join('')}
          ${Object.entries(sum.kinds).filter(([, n]) => n).map(([k, n]) => `<span class="chip">${esc(S.KINDS[k].name)}s <strong>${n}</strong></span>`).join('')}
        </div>
        ${linkLegend ? `<p class="sub-h">Linking words and phrases (cohesion)</p><div class="chips">${linkLegend}
          <span class="chip"><span class="st-pronoun-key">he</span> pronouns that refer back</span>
          <span class="chip"><span class="st-repeat-key">key</span> words repeated across paragraphs</span></div>` : ''}
        ${sum.tips.length ? `<div class="gm-checks"><h3>💡 Ideas to improve the structure</h3><ul>${sum.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : '<p class="gm-ok">✅ This text is well organised, with linked ideas and a mix of sentences.</p>'}
      </section>
      <p class="legend-hint">Tap a highlighted word to see how it links ideas together. Tap a sentence label (simple, compound, complex) to find out what it means.</p>
      <div class="structure-reading" id="reading">${paraHtml}</div>`;

    $('#gm-body').addEventListener('click', (ev) => {
      const d = ev.target.closest('[data-dev]');
      if (d) { openDeviceCard(r, r.devices[+d.dataset.dev]); return; }
      const sb = ev.target.closest('[data-sent]');
      if (sb) { openSentenceCard(r.sentences.find((s) => s.id === +sb.dataset.sent)); return; }
      const sh = ev.target.closest('[data-shape]');
      if (sh) openShapeCard(sh.dataset.shape);
    });
  }

  function openDeviceCard(r, d) {
    const S = window.Structure;
    const sent = sentenceOfTokens(d.sentence);
    const title = d.type === 'link' ? S.LINKS[d.func].label : d.type === 'pronoun' ? 'Referring back' : 'Repeated key word';
    const colour = d.type === 'link' ? S.LINKS[d.func].colour : d.type === 'pronoun' ? '#5F3DC4' : '#237032';
    const soft = d.type === 'link' ? S.LINKS[d.func].soft : d.type === 'pronoun' ? '#F3F0FF' : '#EBFBEE';
    const more = d.type === 'link'
      ? `Other ${S.LINKS[d.func].label.toLowerCase()} words and phrases: ${S.LINKS[d.func].words.filter((w) => w !== d.text.toLowerCase()).slice(0, 8).join(', ')}.`
      : d.type === 'pronoun' ? 'Pronouns (he, she, it, they…) and words like ‘this’ and ‘these’ link sentences together by pointing back to something already mentioned.'
        : 'Repeating a key word, or using a synonym for it, reminds the reader what the text is about and links the paragraphs.';
    const modal = openModal(`
      <div class="modal-head" style="--c:${soft};--cl:${colour}">
        <div><h2 id="modal-title">${esc(d.text)}</h2><span class="badge" style="--c:#fff;--cl:${colour}">${esc(title)}</span></div>
        <button class="close" data-close aria-label="Close">×</button>
      </div>
      <div class="modal-body">
        <section><h3>📝 In your text</h3><div class="context">${highlightInSentence(sent, d.text, 'adverb')}</div></section>
        <section><h3>🔗 How does it help the structure?</h3><p class="why-box">${esc(d.explain)}</p></section>
        <section><h3>💡 Good to know</h3><p style="margin:0">${esc(more)}</p></section>
      </div>
      <div class="modal-foot"><button class="btn wide" id="hear">🔊 Hear the sentence</button></div>`, 'other');
    $('#hear', modal).onclick = () => speak(sent);
  }

  function openSentenceCard(s) {
    const S = window.Structure;
    const sh = S.SHAPES[s.shape];
    const k = S.KINDS[s.kind];
    const modal = openModal(`
      <div class="modal-head">
        <div><h2 id="modal-title">${esc(sh.name)}</h2><span class="badge c-other">${esc(k.name)}</span></div>
        <button class="close" data-close aria-label="Close">×</button>
      </div>
      <div class="modal-body">
        <section><h3>📝 In your text</h3><div class="context">${esc(s.text)}</div></section>
        <section><h3>🏗️ What kind of sentence is it?</h3><p class="why-box">This is a ${esc(sh.name.toLowerCase())}: it ${esc(sh.explain)}</p>
          <p style="margin:8px 0 0">It is also a ${esc(k.name.toLowerCase())}: it ${esc(k.explain)}</p></section>
        <section><h3>📌 Example</h3><p class="example" style="margin:0">${esc(sh.example)}</p></section>
      </div>
      <div class="modal-foot"><button class="btn wide" id="hear">🔊 Hear the sentence</button></div>`, 'other');
    $('#hear', modal).onclick = () => speak(s.text);
  }
  function openShapeCard(shape) {
    const sh = window.Structure.SHAPES[shape];
    openModal(`
      <div class="modal-head"><div><h2 id="modal-title">${esc(sh.name)}</h2></div><button class="close" data-close aria-label="Close">×</button></div>
      <div class="modal-body">
        <section><p class="why-box">A ${esc(sh.name.toLowerCase())} ${esc(sh.explain)}</p></section>
        <section><h3>📌 Example</h3><p class="example" style="margin:0">${esc(sh.example)}</p></section>
      </div>`, 'other');
  }

  function applyView() {
    document.body.classList.toggle('show-labels', state.labels);
    document.body.classList.toggle('no-colour', !state.colour);
    document.documentElement.style.setProperty('--reading-size', state.size + 'px');
    const l = $('#labels'); if (l) l.setAttribute('aria-pressed', state.labels);
    const c = $('#colour'); if (c) c.setAttribute('aria-pressed', state.colour);
    $$('#reading .w').forEach((w) => {
      const cls = (w.className.match(/c-(\w+)/) || [])[1];
      w.classList.toggle('dim', state.filter.size > 0 && !state.filter.has(cls));
    });
  }

  // ---------------------------------------------------------- word card
  let lastFocus = null;
  function openModal(html, cls) {
    lastFocus = document.activeElement;
    modalRoot.innerHTML = `<div class="modal-backdrop"><div class="modal c-${esc(cls || 'other')}" role="dialog" aria-modal="true" aria-labelledby="modal-title">${html}</div></div>`;
    const back = $('.modal-backdrop', modalRoot);
    back.addEventListener('click', (e) => { if (e.target === back) closeModal(); });
    $$('[data-close]', modalRoot).forEach((b) => { b.onclick = closeModal; });
    document.body.style.overflow = 'hidden';
    document.body.classList.add('staged');
    const first = $('[data-close]', modalRoot);
    if (first) first.focus();
    return $('.modal', modalRoot);
  }
  function closeModal() {
    if (!modalRoot.innerHTML) return;
    modalRoot.innerHTML = '';
    document.body.style.overflow = '';
    document.body.classList.remove('staged');
    $$('.w.sel').forEach((x) => x.classList.remove('sel'));
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Tab' && modalRoot.innerHTML) {   // keep focus inside the card
      const f = $$('button, a[href], input, summary', modalRoot).filter((x) => x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  function highlightInSentence(sentence, word, cls) {
    const safe = esc(sentence);
    const w = esc(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let done = false;
    return safe.replace(new RegExp(`(^|[^A-Za-z’'])(${w})(?![A-Za-z])`), (m, a, b) => {
      if (done) return m;
      done = true;
      return `${a}<mark class="c-${cls}">${b}</mark>`;
    });
  }

  function openWordCard(tok) {
    const ex = window.Grammar.explain(state.analysis, tok);
    const info = clsInfo(ex.cls);
    const showSynonyms = THESAURUS_CLASSES.includes(ex.cls);
    const entry = { word: ex.cls === 'propernoun' ? ex.word : ex.word.toLowerCase(), cls: ex.cls, sub: ex.subLabel, sentence: ex.sentence, definition: '', example: '', synonyms: [] };

    const modal = openModal(`
      <div class="modal-head">
        <div>
          <h2 id="modal-title">${esc(ex.word)}</h2>
          ${badge(ex.cls, ex.subLabel ? cap(ex.subLabel) : info.label)}
        </div>
        <button class="close" data-close aria-label="Close">×</button>
      </div>
      <div class="modal-body">
        <section class="meaning-row">
          <div class="big-emoji" aria-hidden="true">${info.emoji}</div>
          <p style="margin:0">${esc(ex.meaning)}</p>
        </section>
        ${ex.note ? `<section class="note">💡 ${esc(ex.note)}</section>` : ''}
        <section>
          <h3>🔍 Why is it ${/^[aeiou]/i.test(info.label) ? 'an' : 'a'} ${esc(info.label.toLowerCase())}?</h3>
          <ul class="reasons">${ex.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
        </section>
        <section>
          <h3>📝 In your text</h3>
          <div class="context">${highlightInSentence(ex.sentence, ex.word, ex.cls)}</div>
        </section>
        <section id="def-section">
          <h3>📖 What does it mean?</h3>
          <div id="def"><div class="loading"><span class="spinner"></span> Looking it up…</div></div>
        </section>
        ${showSynonyms ? `<section id="syn-section">
          <h3>🔁 Synonyms <span class="muted small" style="font-weight:400">– words with a similar meaning</span></h3>
          <div id="syn"><div class="loading"><span class="spinner"></span> Finding synonyms…</div></div>
        </section>` : ''}
      </div>
      <div class="modal-foot">
        <button class="btn" id="hear">🔊 Hear it</button>
        <a class="btn" href="#/vocab/${encodeURIComponent(ex.lookup)}">🧪 Word lab</a>
        <span class="wide" id="bank-slot">${bankButton(entry, { wide: true })}</span>
      </div>`, ex.cls);

    $('#hear', modal).onclick = () => speak(ex.word);
    const slot = $('#bank-slot', modal);
    const refreshBank = () => { slot.innerHTML = bankButton(entry, { wide: true }); $('button', slot).style.width = '100%'; };
    refreshBank();

    // ---- definition
    const defEl = $('#def', modal);
    if (ex.cls === 'propernoun') {
      defEl.innerHTML = `<div class="definition">${esc(ex.word)} is a name, so it doesn’t have a dictionary meaning like other words.</div>`;
    } else {
      const candidates = [ex.word.toLowerCase(), ex.lookup];
      window.Lookup.defineAs(candidates, ex.cls).then((res) => {
        if (!modal.isConnected) return;
        if (!res) {
          defEl.innerHTML = `<p class="muted">We couldn’t find “${esc(ex.word)}” in the dictionary.</p>`;
          return;
        }
        entry.definition = res.best.definition;
        entry.example = res.best.example;
        refreshBank();
        const formNote = res.lookedUp !== ex.word.toLowerCase()
          ? `<p class="small muted" style="margin:0 0 8px">We looked up <strong>${esc(res.lookedUp)}</strong>${ex.form === 'past' ? `: “${esc(ex.word)}” is its past tense` : ex.form === 'plural' ? `: “${esc(ex.word)}” means more than one` : ex.form === 'ing' ? `: “${esc(ex.word)}” is its -ing form` : ''}.</p>` : '';
        const posNote = !res.matched
          ? `<p class="small muted" style="margin:0 0 8px">The dictionary lists this word as ${/^[aeiou]/.test(res.meaning.pos) ? 'an' : 'a'} ${esc(res.meaning.pos)}, so this meaning might not fit perfectly here.</p>` : '';
        const others = res.meaning.definitions.filter((d) => d !== res.best).slice(0, 5);
        defEl.innerHTML = `${formNote}${posNote}
          <div class="definition">${esc(res.best.definition)}</div>
          ${res.best.example ? `<p class="example"><span>“${esc(res.best.example)}”</span><button class="icon-btn" data-say="${esc(res.best.example)}" aria-label="Hear the example">🔊</button></p>` : ''}
          ${others.length ? `<details class="more"><summary>More meanings (${others.length})</summary><ol>${others.map((d) => `<li>${esc(d.definition)}</li>`).join('')}</ol></details>` : ''}
          <p class="source">From the Free Dictionary (Wiktionary).</p>`;
        $$('[data-say]', defEl).forEach((b) => { b.onclick = () => speak(b.dataset.say); });
        if (showSynonyms) loadSynonyms(res.lookedUp, res.matched ? res.meaning.synonyms : []);
      }).catch(() => {
        if (!modal.isConnected) return;
        defEl.innerHTML = offlineMsg();
        if (showSynonyms) loadSynonyms(ex.lookup, []);
      });
    }

    // ---- synonyms
    let synLoaded = false;
    function loadSynonyms(word, extra) {
      if (synLoaded) return;
      synLoaded = true;
      const synEl = $('#syn', modal);
      window.Lookup.synonyms(word, ex.cls, extra).then((list) => {
        if (!modal.isConnected) return;
        const shaped = Array.from(new Set(list.map((s) => window.Grammar.inflect(s, ex.form)).filter(Boolean)))
          .filter((s) => s.toLowerCase() !== ex.word.toLowerCase()).slice(0, 10);
        entry.synonyms = shaped.slice(0, 6);
        refreshBank();
        synEl.innerHTML = shaped.length
          ? `<div class="chips">${shaped.map((s) => `<a class="chip" href="#/vocab/${encodeURIComponent(s)}">${esc(s)}</a>`).join('')}</div>
             <p class="source">Tap a synonym to explore it in Vivid Vocabulary.</p>`
          : '<p class="muted" style="margin:0">No synonyms for this word. Sometimes the word you have is already the best one.</p>';
      }).catch(() => {
        if (modal.isConnected) synEl.innerHTML = '<p class="muted" style="margin:0">Synonyms need an internet connection.</p>';
      });
    }
  }

  function offlineMsg() {
    return `<p class="muted" style="margin:0">📡 We couldn’t reach the dictionary. Check the internet connection and try again.</p>`;
  }

  // ================================================================ VOCAB
  const LEVELS = {
    lower: { label: 'Lower primary', emoji: '🌱', icon: 'sprout', blurb: 'Clear meanings, examples and everyday synonyms.', luBlurb: 'Swap plain words like said, nice, went and big for more exciting words.' },
    upper: { label: 'Upper primary', emoji: '🚀', icon: 'graduation-cap', blurb: 'Deeper explanations, challenging synonyms sorted by level, word parts, word families, example sentences and a sentence challenge.', luBlurb: 'Ambitious and challenge words, one powerful word instead of “very…”, and fronted adverbials instead of “Then”.' },
  };
  const TIERS = [
    ['challenge', '🚀 Challenge words', 'rare and impressive'],
    ['ambitious', '✨ Ambitious words', 'great for upgrading your writing'],
    ['everyday', '👍 Everyday words', 'words you probably know already'],
  ];

  function renderVocab(word) {
    document.title = 'Vivid Vocabulary · WordWise';
    const level = store.get('level', null);
    const verdict = word ? window.Safety.lookUp(word) : 'ok';
    if (verdict !== 'ok') {           // also covers words typed into the address bar
      history.replaceState(null, '', '#/vocab');
      word = '';
      safetyWarning(verdict);
    }
    if (!LEVELS[level]) { renderLevelChoice(word); return; }
    app.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Vivid Vocabulary</h1>
        </div>
        <div class="seg level-switch" role="group" aria-label="Level">
          ${Object.keys(LEVELS).map((l) => `<button data-level="${l}" aria-pressed="${l === level}">${LEVELS[l].emoji} ${LEVELS[l].label}</button>`).join('')}
        </div>
      </div>
      <form class="search" id="vocab-form" role="search">
        <input id="vocab-in" type="search" placeholder="Type a word…" autocomplete="off" autocapitalize="none" spellcheck="true" aria-label="Word to look up" value="${esc(word)}">
        <button class="btn primary" type="submit">Look it up</button>
      </form>
      <div id="vocab-out"></div>`;
    $$('[data-level]').forEach((b) => {
      b.onclick = () => { store.set('level', b.dataset.level); renderVocab(word); };
    });
    $('#vocab-form').onsubmit = (e) => {
      e.preventDefault();
      const w = window.Lookup.cleanWord($('#vocab-in').value);
      if (!w) { toast('Type a word to look up'); return; }
      const target = '#/vocab/' + encodeURIComponent(w);
      if (location.hash === target) renderVocab(w); else location.hash = target;
    };
    if (word) (level === 'upper' ? lookupUpper : lookupWord)(word);
    else $('#vocab-in').focus();
  }

  function renderLevelChoice(word, corner) {
    const isLU = corner === 'levelup';
    app.innerHTML = `
      <div class="page-head">
        <div>
          <h1>${isLU ? 'Level Up!' : 'Vivid Vocabulary'}</h1>
        </div>
      </div>
      <p class="lead">Who is exploring words today? Choose your level. You can change it at any time.</p>
      <div class="corners levels">
        ${Object.keys(LEVELS).map((l) => `
          <button class="corner level-card ${l}" data-pick="${l}">
            <span class="corner-icon">${Icons.svg(LEVELS[l].icon)}</span>
            <h2>${LEVELS[l].label}</h2>
            <p>${esc(isLU ? LEVELS[l].luBlurb : LEVELS[l].blurb)}</p>
            <span class="go">Choose ${LEVELS[l].label.toLowerCase()} →</span>
          </button>`).join('')}
      </div>`;
    $$('[data-pick]').forEach((b) => {
      b.onclick = () => { store.set('level', b.dataset.pick); if (isLU) renderLevelUp(); else renderVocab(word); };
    });
  }

  /** WordWise can't find every mistake, so it says what it looked for and what is left for the writer to check. */
  function checkedNote(found) {
    return `<div class="gm-honest">
      <p><strong>WordWise can’t spot every mistake${found ? ', so there may be more to find' : ''}.</strong> It looks for capital letters, end punctuation, speech marks, spaces, missing apostrophes in words like <em>don’t</em>, and some common slips like <em>we was</em>.</p>
      <p>Now read your writing aloud and check:</p>
      <ul><li>Does every sentence make sense?</li><li>Have I spelled each word correctly?</li><li>Do I need any more commas or apostrophes?</li></ul></div>`;
  }

  /** Look a word up (trying its base form too). Shows a message and returns null if not found. */
  async function fetchWordInfo(word, out) {
    out.innerHTML = '<div class="loading"><span class="spinner"></span> Looking up “' + esc(word) + '”…</div>';
    let info;
    try {
      info = await window.Lookup.define(word);
      // try the base form if the exact word isn't listed (e.g. "gleaming" -> "gleam")
      if (!info) {
        const a = window.Grammar.analyse(word).tokens[0];
        const base = a && a.root && a.root !== word ? a.root : null;
        if (base) { info = await window.Lookup.define(base); if (info) info.from = word; }
      }
    } catch (e) {
      if (out.isConnected) out.innerHTML = `<div class="notice">${offlineMsg()}</div>`;
      return null;
    }
    if (out !== $('#vocab-out')) return null;   // user moved on
    if (!info && window.Lookup.isHidden(word)) {
      out.innerHTML = `<div class="notice"><h3>${SAFETY_TEXT.adult[0]}</h3><p style="margin:0">${SAFETY_TEXT.adult[1]}</p></div>`;
      return null;
    }
    if (!info) {
      const sug = await window.Lookup.suggest(word).catch(() => []);
      out.innerHTML = `<div class="notice">
        <h3>🤔 We couldn’t find “${esc(word)}”</h3>
        <p style="margin:0 0 10px">Check the spelling and try again.</p>
        ${sug.length ? `<div class="chips"><span class="label muted">Did you mean:</span>${sug.map((s) => `<a class="chip" href="#/vocab/${encodeURIComponent(s)}">${esc(s)}</a>`).join('')}</div>` : ''}
      </div>`;
      return null;
    }
    return info;
  }

  // ---- highlighting a word (and its other forms) inside a sentence
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function wordForms() {
    const set = new Set();
    Array.from(arguments).filter(Boolean).forEach((w) => {
      const lw = String(w).toLowerCase();
      set.add(lw);
      const stem = lw.replace(/(ied|ies|ed|ing|es|s|e|y)$/, '');
      if (stem.length >= 4) set.add(stem + '*');
    });
    return Array.from(set);
  }
  function formsRegex(forms, anchored) {
    const pats = forms.map((f) => (f.endsWith('*') ? escRe(f.slice(0, -1)) + '[a-z]*' : escRe(f))).sort((a, b) => b.length - a.length);
    return anchored ? new RegExp(`^(${pats.join('|')})$`, 'i') : new RegExp(`\\b(${pats.join('|')})\\b`, 'gi');
  }
  function markWord(text, forms) {
    const re = formsRegex(forms);
    let html = '';
    let last = 0;
    String(text).replace(re, (m, g, idx) => {
      html += esc(text.slice(last, idx)) + `<mark class="hl">${esc(m)}</mark>`;
      last = idx + m.length;
      return m;
    });
    return html + esc(text.slice(last));
  }
  const chipList = (list) => `<div class="chips">${list.map((s) => `<a class="chip" href="#/vocab/${encodeURIComponent(s)}">${esc(s)}</a>`).join('')}</div>`;

  // ------------------------------------------------------- lower primary
  async function lookupWord(raw) {
    const out = $('#vocab-out');
    const word = window.Lookup.cleanWord(raw);
    if (!word) return;
    const info = await fetchWordInfo(word, out);
    if (!info) return;
    const classes = info.meanings.map((m) => m.cls);
    const forms = wordForms(info.word, info.from);
    out.innerHTML = `
      ${wordHead(info)}
      <div class="can-be"><span class="muted">“${esc(info.word)}” can be ${classes.length > 1 ? 'used as' : 'a'}:</span> ${classes.map((c) => badge(c)).join(' ')}</div>
      ${wordHistCard()}
      <div class="vocab-grid">
        <div id="meanings">
          ${info.meanings.map((m) => meaningCard(info, m, forms)).join('')}
        </div>
        <aside class="card thesaurus" id="thesaurus">
          <h3>🔁 Thesaurus</h3>
          <div class="loading"><span class="spinner"></span> Finding more words…</div>
        </aside>
      </div>
      <p class="source">Definitions from the Free Dictionary API (Wiktionary, CC BY-SA). Thesaurus from Datamuse.</p>`;
    wireWordPage(info, out);
    fillWordHistory(info, false);

    window.Lookup.thesaurus(info.word).then((t) => {
      const el = $('#thesaurus');
      if (!el) return;
      const groups = Object.keys(t.synonyms).filter((c) => c !== 'other').sort((a, b) => classes.indexOf(a) - classes.indexOf(b));
      if (t.synonyms.other && !groups.length) groups.push('other');
      let html = '<h3>🔁 Thesaurus</h3>';
      if (groups.length) {
        html += groups.map((c) => `<div class="group"><h4>${badge(c, c === 'other' ? 'Similar words' : `Similar ${CLASSES[c].label.toLowerCase()}s`)}</h4>${chipList(t.synonyms[c].slice(0, 8))}</div>`).join('');
      } else {
        html += '<p class="muted">No synonyms found for this word.</p>';
      }
      if (t.antonyms.length) html += `<div class="group"><h4>↔️ Opposites (antonyms)</h4>${chipList(t.antonyms.slice(0, 6))}</div>`;
      if (t.describedBy.length && classes.includes('noun')) {
        html += `<div class="group"><h4>✨ Adjectives to describe a ${esc(info.word)}</h4>${chipList(t.describedBy.slice(0, 8))}</div>`;
      }
      if (t.describes.length && classes.includes('adjective')) {
        html += `<div class="group"><h4>🧩 Things that can be ${esc(info.word)}</h4>${chipList(t.describes.slice(0, 8))}</div>`;
      }
      el.innerHTML = html;
    }).catch(() => {
      const el = $('#thesaurus');
      if (el) el.innerHTML = '<h3>🔁 Thesaurus</h3><p class="muted">The thesaurus needs an internet connection.</p>';
    });
  }

  function wordHead(info, extra) {
    return `
      <div class="word-head">
        <div>
          <h2>${esc(info.word)}</h2>
          ${info.phonetic ? `<div class="phonetic">${esc(info.phonetic)}</div>` : ''}
          ${info.from ? `<div class="small muted">You searched for “${esc(info.from)}”, which comes from “${esc(info.word)}”.</div>` : ''}
        </div>
        ${extra || ''}
        <div class="actions">
          <button class="btn" id="say-word">🔊 Hear it</button>
        </div>
      </div>`;
  }

  function wireWordPage(info, out) {
    $('#say-word').onclick = () => {
      if (info.audio) { const a = new Audio(info.audio); a.play().catch(() => speak(info.word)); } else speak(info.word);
    };
    out.addEventListener('click', (ev) => {
      const say = ev.target.closest('[data-say]');
      if (say) speak(say.dataset.say);
      const more = ev.target.closest('.more-defs');
      if (more) {
        more.previousElementSibling.querySelectorAll('[hidden]').forEach((li) => { li.hidden = false; });
        more.remove();
      }
    });
  }

  function meaningCard(info, m, forms) {
    const defs = m.definitions.slice(0, 4);
    const shown = 1;
    const entry = {
      word: info.word, cls: m.cls, definition: defs[0].definition, example: (defs.find((d) => d.example) || {}).example || '',
      synonyms: m.synonyms.slice(0, 6),
    };
    const label = m.cls === 'other' ? cap(m.pos) : clsInfo(m.cls).label;
    return `
      <section class="card meaning-card c-${m.cls}">
        <header>
          <h3 style="margin:0">${badge(m.cls, label)}</h3>
          ${bankButton(entry, { small: true })}
        </header>
        ${m.cls !== 'other' ? `<p class="what">${clsInfo(m.cls).emoji} ${esc(article(label))} ${esc(label.toLowerCase())}: ${esc(clsInfo(m.cls).kid)}</p>` : ''}
        <ol class="defs">
          ${defs.map((d, i) => `<li ${i >= shown ? 'hidden' : ''}>${esc(d.definition)}${d.example ? `<span class="ex">“${markWord(d.example, forms)}” <button class="icon-btn" data-say="${esc(d.example)}" aria-label="Hear the example">🔊</button></span>` : ''}</li>`).join('')}
        </ol>
        ${defs.length > shown ? `<button class="btn small ghost more-defs">➕ Show ${defs.length - shown} more meaning${defs.length - shown === 1 ? '' : 's'}</button>` : ''}
        ${defs.slice(0, shown).some((d) => d.example) ? '' : '<p class="muted small" style="margin:0 0 8px">No example sentence for this meaning yet. Can you think of one?</p>'}
        ${m.synonyms.length ? `<p class="sub-h">Synonyms</p>${chipList(m.synonyms.slice(0, 8))}` : ''}
        ${m.antonyms.length ? `<p class="sub-h">Opposites</p>${chipList(m.antonyms.slice(0, 6))}` : ''}
      </section>`;
  }
  function article(s) { return /^[aeiou]/i.test(s) ? 'An' : 'A'; }

  // ------------------------------------------------------- upper primary
  // "simple past tense of petrify" -> { base: 'petrify', form: 'past' }
  function inflectionHint(m) {
    for (const d of m.definitions.slice(0, 2)) {
      const r = /(simple past|past tense|past participle|present participle|plural|third-person singular)[^.;]*? of ([a-z-]+)/i.exec(d.definition);
      if (r) {
        const kind = r[1].toLowerCase();
        return { base: r[2].toLowerCase(), form: kind === 'plural' ? 'plural' : kind === 'present participle' ? 'ing' : kind.startsWith('third') ? 'present3' : 'past' };
      }
    }
    return null;
  }

  function upperTip(m, word, forms) {
    const hl = (t) => markWord(t, forms);
    if (m.cls === 'adjective') {
      return `Use it <strong>before a noun</strong> (“${hl(`a ${word} face`)}”) or <strong>after a verb</strong> such as <em>was</em>, <em>felt</em> or <em>looked</em> (“${hl(`She felt ${word}.`)}”).`;
    }
    if (m.cls === 'noun') {
      return `Put a <strong>determiner</strong> in front (“${hl(`the ${word}`)}”, “${hl(`a ${word}`)}”) and add an <strong>adjective</strong> to make it more vivid.`;
    }
    if (m.cls === 'verb') {
      const hint = inflectionHint(m);
      const c = window.Grammar.conjugate(hint ? hint.base : word);
      return `Change the tense: <strong>today</strong> it ${esc(c.present3)} · <strong>yesterday</strong> it ${esc(c.past)} · <strong>right now</strong> it is ${esc(c.ing)}.`;
    }
    if (m.cls === 'adverb') {
      return `It tells you how, when, where or how often. Try it at the <strong>start of a sentence</strong> followed by a comma to make a fronted adverbial: “${hl(`${cap(word)}, the door creaked open.`)}”`;
    }
    return '';
  }

  function upperMeaningCard(info, m, forms) {
    const defs = m.definitions.slice(0, 6);
    const shown = 2;
    const examples = defs.filter((d) => d.example).map((d) => d.example);
    const entry = {
      word: info.word, cls: m.cls, definition: defs[0].definition, example: examples[0] || '',
      synonyms: m.synonyms.slice(0, 6),
    };
    const label = m.cls === 'other' ? cap(m.pos) : clsInfo(m.cls).label;
    const tip = upperTip(m, info.word, forms);
    return `
      <section class="card meaning-card c-${m.cls}">
        <header>
          <h3 style="margin:0">${badge(m.cls, `As ${article(label).toLowerCase()} ${label.toLowerCase()}`)}</h3>
          ${bankButton(entry, { small: true })}
        </header>
        ${m.cls !== 'other' ? `<p class="what">${clsInfo(m.cls).emoji} ${esc(article(label))} ${esc(label.toLowerCase())}: ${esc(clsInfo(m.cls).kid)}</p>` : ''}
        <p class="sub-h">📖 Meanings</p>
        <ol class="defs">
          ${defs.map((d, i) => `<li ${i >= shown ? 'hidden' : ''}>${esc(d.definition)}</li>`).join('')}
        </ol>
        ${defs.length > shown ? `<button class="btn small ghost more-defs">➕ Show ${defs.length - shown} more meaning${defs.length - shown === 1 ? '' : 's'}</button>` : ''}
        <p class="sub-h">📌 Example sentences</p>
        <ul class="examples">
          ${examples.slice(0, 2).map((e) => exampleItem(e, forms)).join('')}
        </ul>
        <div class="ex-slot" data-cls="${m.cls}" data-have="${Math.min(examples.length, 2)}">
          ${examples.length < 2 ? '<div class="loading small"><span class="spinner"></span> Finding example sentences…</div>' : ''}
        </div>
        ${tip ? `<p class="tip">💡 <strong>Grammar tip:</strong> ${tip}</p>` : ''}
      </section>`;
  }
  function exampleItem(text, forms) {
    return `<li><span>${markWord(text, forms)}</span><button class="icon-btn" data-say="${esc(text)}" aria-label="Hear the example">🔊</button></li>`;
  }

  async function lookupUpper(raw) {
    const out = $('#vocab-out');
    const word = window.Lookup.cleanWord(raw);
    if (!word) return;
    const info = await fetchWordInfo(word, out);
    if (!info) return;
    const classes = info.meanings.map((m) => m.cls);
    const forms = wordForms(info.word, info.from);
    const alive = () => out.isConnected && out === $('#vocab-out');

    out.innerHTML = `
      ${wordHead(info, '<div class="meter" id="meter" hidden></div>')}
      <div class="can-be"><span class="muted">“${esc(info.word)}” can be ${classes.length > 1 ? 'used as' : 'a'}:</span> ${classes.map((c) => badge(c)).join(' ')}</div>
      ${wordHistCard()}
      <div class="vocab-grid">
        <div>
          ${info.meanings.map((m) => upperMeaningCard(info, m, forms)).join('')}
          <section class="card detective" id="detective">
            <h3>🕵️ Word detective</h3>
            <div class="loading"><span class="spinner"></span> Looking for clues…</div>
          </section>
          <section class="card your-turn">
            <h3>✍️ Your turn</h3>
            <p style="margin-top:0">Write your own sentence using <strong>${esc(info.from || info.word)}</strong>. The grammar checker will tell you which word class you used it as.</p>
            <textarea id="my-sentence" rows="3" placeholder="Write your sentence here…" spellcheck="true"></textarea>
            <div class="input-actions">
              <button class="btn primary" id="check-sentence">✅ Check my sentence</button>
              <button class="btn" id="hear-sentence">🔊 Hear it</button>
            </div>
            <div id="sentence-result" aria-live="polite"></div>
          </section>
        </div>
        <aside class="card thesaurus upper" id="thesaurus">
          <h3>🔁 Thesaurus</h3>
          <div class="loading"><span class="spinner"></span> Finding challenging words…</div>
        </aside>
      </div>
      <p class="source">Definitions and example sentences from the Free Dictionary API and Wiktionary (CC BY-SA). Thesaurus, word levels and word families from Datamuse.</p>`;
    wireWordPage(info, out);
    wireYourTurn(info, classes, forms);
    fillWordHistory(info, true);

    // how ambitious is this word?
    window.Lookup.frequency(info.word).then((f) => {
      const el = $('#meter');
      if (!alive() || f == null || !el) return;
      const tier = window.Lookup.tierOf(f);
      const idx = { everyday: 1, ambitious: 2, challenge: 3 }[tier];
      const name = { everyday: '👍 Everyday word', ambitious: '✨ Ambitious word', challenge: '🚀 Challenge word' }[tier];
      el.hidden = false;
      el.innerHTML = `<span class="meter-label">Word level</span>
        <span class="meter-bar" aria-hidden="true">${[1, 2, 3].map((i) => `<span class="${i <= idx ? 'on' : ''}"></span>`).join('')}</span>
        <strong>${name}</strong>`;
      el.title = `Used about ${f < 1 ? 'less than once' : Math.round(f) + ' times'} in every million words`;
    }).catch(() => {});

    // more example sentences from Wiktionary
    window.Lookup.examples(info.word).catch(() => ({})).then((ex) => {
      if (!alive()) return;
      $$('.ex-slot', out).forEach((slot) => {
        const have = +slot.dataset.have;
        const existing = $$('.examples li span', slot.parentElement).map((s) => s.textContent);
        const extra = (ex[slot.dataset.cls] || [])
          .filter((t) => formsRegex(forms).test(t) && !existing.includes(t))
          .slice(0, Math.max(0, 2 - have));
        if (extra.length) $('.examples', slot.parentElement).insertAdjacentHTML('beforeend', extra.map((e) => exampleItem(e, forms)).join(''));
        slot.innerHTML = (have + extra.length) ? '' : '<p class="muted small" style="margin:0">No example sentence found for this meaning. Can you write one in <strong>Your turn</strong> below?</p>';
      });
    });

    upperThesaurus(info, classes, alive);
    upperDetective(info, alive);
  }

  async function upperThesaurus(info, classes, alive) {
    const targets = info.meanings.filter((m) => THESAURUS_CLASSES.includes(m.cls));
    const extrasP = window.Lookup.thesaurus(info.word).catch(() => null);
    const groups = await Promise.all(targets.map(async (m) => {
      const hint = inflectionHint(m);
      const base = hint ? hint.base : info.word;
      let list = await window.Lookup.richSynonyms(base, m.cls, {
        extra: m.synonyms, bases: !hint && info.from ? [info.from] : [],
      }).catch(() => []);
      if (hint) list = list.map((x) => Object.assign({}, x, { word: window.Grammar.inflect(x.word, hint.form) })).filter((x) => x.word);
      const seen = new Set([info.word]);
      list = list.filter((x) => !seen.has(x.word) && seen.add(x.word));
      return { m, list, hint };
    }));
    const t = await extrasP;
    const el = $('#thesaurus');
    if (!alive() || !el) return;

    const tierChips = (items, tier) => `<div class="chips">${items.map((x) => `<a class="chip tier-${tier}" href="#/vocab/${encodeURIComponent(x.word)}">${esc(x.word)}</a>`).join('')}</div>`;
    let html = '<h3>🔁 Thesaurus</h3><p class="small muted" style="margin-top:-4px">Synonyms sorted from the most challenging to the most everyday. Tap one to explore it.</p>';
    groups.forEach(({ m, list, hint }) => {
      const label = clsInfo(m.cls).label.toLowerCase();
      html += `<div class="group"><h4>${badge(m.cls, `Synonyms as ${/^[aeiou]/.test(label) ? 'an' : 'a'} ${label}`)}</h4>`;
      if (hint) html += `<p class="small muted" style="margin:0 0 8px">Synonyms for “${esc(hint.base)}”, changed to match “${esc(info.word)}”.</p>`;
      if (!list.length) {
        html += `<p class="muted small">No synonyms found for it as ${/^[aeiou]/.test(label) ? 'an' : 'a'} ${label}.</p>`;
      } else {
        TIERS.forEach(([tier, title, note]) => {
          const items = list.filter((x) => x.tier === tier).slice(0, 8);
          if (items.length) html += `<p class="tier-h">${title} <span class="muted">– ${note}</span></p>${tierChips(items, tier)}`;
        });
      }
      html += '</div>';
    });
    if (!groups.length) html += '<p class="muted">This kind of word doesn’t really have synonyms. It does an important job in the sentence.</p>';
    if (t && t.antonyms.length) html += `<div class="group"><h4>↔️ Opposites (antonyms)</h4>${chipList(t.antonyms.slice(0, 8))}</div>`;
    if (t && t.describedBy.length && classes.includes('noun')) {
      html += `<div class="group"><h4>🎨 Adjectives to describe a ${esc(info.word)}</h4>${chipList(t.describedBy.slice(0, 8))}</div>`;
    }
    if (t && t.describes.length && classes.includes('adjective')) {
      html += `<div class="group"><h4>🧩 Things that can be ${esc(info.word)}</h4>${chipList(t.describes.slice(0, 8))}</div>`;
    }
    el.innerHTML = html;
  }

  // ---------------------------------------------------------- spelling and word history (both levels)
  function wordHistCard() {
    return `<section class="card wordhist" id="wordhist" aria-label="Spelling and word history">
      <div class="loading"><span class="spinner"></span> Looking at the spelling and history…</div>
    </section>`;
  }

  async function fillWordHistory(info, upper) {
    const WH = window.WordHistory;
    const word = info.word.toLowerCase();
    const card = $('#wordhist');
    if (!card) return;
    let entry = null; let parts = null;
    const isWord = (w, min) => window.Lookup.isWord(w, min == null ? 0.3 : min).catch(() => false);
    const draw = (loadingHistory) => {
      const x = $('#wordhist');
      if (!x || !$('#vocab-out') || !$('#vocab-out').contains(x)) return;
      const ipa = (entry && entry.ipa) || info.phonetic || '';
      const morph = parts && parts.parts.length > 1 ? parts.parts.map((p) => p.text) : null;
      const syl = WH.syllables(word, entry || (ipa ? { ipa } : null), morph && morph.join('').replace(/-/g, '') === word ? morph : null);
      const tips = WH.tips(word, ipa, (entry && entry.parts) || (morph || []));
      const sum = entry ? WH.summary(info.word, entry, { proto: upper }) : null;

      // the word, letter by letter, with the tricky bits numbered
      let letters = '';
      for (let i = 0; i < word.length;) {
        const n = tips.findIndex((t) => t.start === i);
        if (n >= 0) {
          const t = tips[n];
          letters += `<span class="wh-tricky" title="Tip ${n + 1}"><span>${esc(word.slice(t.start, t.end))}</span><sup>${n + 1}</sup></span>`;
          i = t.end;
        } else { letters += esc(word[i]); i++; }
      }
      const sylHtml = syl.parts.map((p) => `<span class="wh-syl">${esc(p)}</span>`).join('<span class="wh-dot" aria-hidden="true">·</span>');
      const nSyl = syl.parts.length;

      // word parts: the word detective's parts, or the parts from the word's history
      let partsHtml = '';
      if (parts && parts.parts.length) {
        partsHtml = `<div class="parts">${parts.parts.map((p) => `
          <div class="part part-${p.type}">
            <span class="pt">${esc(p.text)}</span>
            <span class="pk">${{ prefix: 'prefix', suffix: 'suffix', root: 'root', base: 'base word' }[p.type]}</span>
            ${p.meaning && p.type !== 'base' ? `<span class="pm">${esc(p.meaning)}${p.origin ? ` <em>(${esc(p.origin)})</em>` : ''}</span>` : ''}
          </div>`).join('<span class="plus" aria-hidden="true">+</span>')}</div>`;
      } else if (entry && entry.parts.length > 1) {
        partsHtml = `<div class="parts">${entry.parts.map((p) => {
          const type = /-$/.test(p) ? 'prefix' : /^-/.test(p) ? 'suffix' : 'base';
          return `<div class="part part-${type}"><span class="pt">${esc(p)}</span><span class="pk">${{ prefix: 'prefix', suffix: 'suffix', base: 'base word' }[type]}</span></div>`;
        }).join('<span class="plus" aria-hidden="true">+</span>')}</div>`;
      } else if (parts) {
        partsHtml = `<p class="muted" style="margin:0">We didn’t find a prefix or suffix in <strong>${esc(word)}</strong>. Can you think of other words built from it?</p>`;
      } else partsHtml = '<div class="loading"><span class="spinner"></span> Looking for prefixes and suffixes…</div>';

      // history
      let histHtml;
      if (loadingHistory) histHtml = '<div class="loading"><span class="spinner"></span> Finding out where it comes from…</div>';
      else if (!sum || (!sum.fact && !sum.timeline.length)) histHtml = `<p class="muted" style="margin:0">${entry === false ? 'The word’s history needs an internet connection.' : 'We couldn’t find the history of this word.'}</p>`;
      else {
        const steps = sum.timeline.map((t) => `
          <li class="${t.proto ? 'proto' : ''}">
            <span class="wh-lang">${esc(t.lang)}</span>
            ${t.combo ? `<span class="wh-old">${t.combo.map((c) => `${c.word ? `<em>${esc(c.word)}</em> ` : ''}${c.gloss ? `‘${esc(c.gloss)}’` : ''}`).join(' + ')}</span>`
              : `${t.word ? `<em class="wh-old">${esc(t.word)}</em>` : ''}${t.gloss && t.gloss.toLowerCase() !== word ? ` <span class="wh-gloss">‘${esc(t.gloss.replace(/;/g, ',').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 3).join(', '))}’</span>` : ''}`}
            ${t.note ? `<span class="wh-note">${esc(t.note)}</span>` : ''}
          </li>`).join('');
        histHtml = `
          ${sum.fact ? `<p class="wh-fact">${esc(sum.fact)}</p>` : ''}
          ${sum.timeline.length ? `<ol class="wh-time">${steps}<li class="now"><span class="wh-lang">English today</span> <strong>${esc(info.word)}</strong></li></ol>` : ''}
          ${upper && sum.text ? `<details class="wh-more"><summary>📖 The full story</summary><p>${esc(sum.text)}</p></details>` : ''}`;
      }

      x.innerHTML = `
        <h3>🔤 Spelling and word history</h3>
        <div class="wh-grid">
          <div class="wh-box">
            <h4>✏️ How to spell it</h4>
            <div class="wh-word" id="wh-word" style="font-size:${word.length > 13 ? 24 : word.length > 10 ? 29 : word.length > 7 ? 34 : 38}px" aria-label="${esc(word.split('').join(' '))}">${letters}</div>
            <p class="wh-syl-row"><span class="sub-h" style="margin:0">👏 Syllables:</span> ${sylHtml} <span class="muted small">(${nSyl} syllable${nSyl === 1 ? '' : 's'}${syl.sure ? '' : ': clap it to check'})</span></p>
            <div class="wh-actions">
              <button class="btn small" id="wh-spell">🔡 Spell it out</button>
              <button class="btn small" id="wh-cover">🙈 Look, cover, write, check</button>
            </div>
            <div id="wh-lcwc" hidden>
              <p class="small" style="margin:8px 0 6px">Look at the word, say it, then cover it and write it from memory.</p>
              <div class="input-actions" style="margin:0">
                <input type="text" id="wh-try" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Write the word">
                <button class="btn small primary" id="wh-check">✅ Check</button>
              </div>
              <div id="wh-result" aria-live="polite"></div>
            </div>
          </div>
          <div class="wh-box">
            <h4>🧩 Prefixes and suffixes</h4>
            ${partsHtml}
          </div>
          <div class="wh-box">
            <h4>📜 Where does it come from?</h4>
            ${histHtml}
          </div>
        </div>
        ${tips.length ? `<div class="wh-tips"><h4>💡 Spelling tips</h4><ol>${tips.map((t) => `<li><strong>${esc(word.slice(t.start, t.end))}</strong>: ${esc(t.tip)}${t.examples ? ` <span class="muted">e.g. ${esc(t.examples)}</span>` : ''}</li>`).join('')}</ol></div>` : ''}
        ${entry ? '<p class="source" style="margin:8px 0 0">Word history and syllables from Wiktionary (CC BY-SA).</p>' : ''}`;
      wireWordHistory(word);
    };

    draw(true);
    const partsP = window.WordParts.analyse(word, isWord).then((r) => { parts = r; }).catch(() => { parts = { parts: [], base: word }; });
    const entryP = Promise.race([
      WH.lookup(word).then((e) => { entry = e; }).catch(() => { entry = false; }),
      new Promise((r) => setTimeout(r, 9000)),
    ]);
    await partsP; draw(true);
    await entryP; draw(false);
  }

  function wireWordHistory(word) {
    const on = (id, fn) => { const x = $('#' + id); if (x) x.onclick = fn; };
    on('wh-spell', () => speak(word.split('').join(', ')));
    on('wh-cover', () => {
      const box = $('#wh-lcwc'); const w = $('#wh-word');
      const open = box.hidden;
      box.hidden = !open;
      w.classList.toggle('covered', open);
      $('#wh-cover').textContent = open ? '👀 Show the word again' : '🙈 Look, cover, write, check';
      if (open) { $('#wh-try').value = ''; $('#wh-result').innerHTML = ''; $('#wh-try').focus(); }
    });
    const check = () => {
      const t = $('#wh-try').value.trim().toLowerCase();
      if (!t) return;
      $('#wh-word').classList.remove('covered');
      if (t === word) {
        $('#wh-result').innerHTML = '<div class="feedback good">🎉 Perfect spelling!</div>';
        celebrate();
      } else {
        const marked = t.split('').map((c, i) => (c === word[i] ? esc(c) : `<mark>${esc(c)}</mark>`)).join('');
        $('#wh-result').innerHTML = `<div class="feedback try">Nearly! You wrote <span class="wh-attempt">${marked}</span>. Compare it with the word above: the highlighted letters are different. Cover it and try again.</div>`;
      }
    };
    on('wh-check', check);
    const inp = $('#wh-try'); if (inp) inp.onkeydown = (e) => { if (e.key === 'Enter') check(); };
  }

  async function upperDetective(info, alive) {
    const isWord = (w, min) => window.Lookup.isWord(w, min == null ? 0.3 : min).catch(() => false);
    const [parts, phr] = await Promise.all([
      window.WordParts.analyse(info.word, isWord).catch(() => ({ parts: [], base: info.word })),
      window.Lookup.phrases(info.word).catch(() => []),
    ]);
    const famBase = parts.base && parts.base.length >= 4 ? parts.base : info.word;
    const fam = await window.Lookup.family(famBase).catch(() => []);
    const el = $('#detective');
    if (!alive() || !el) return;
    let html = '<h3>🕵️ Word detective</h3>';
    const famOthers = fam.filter((x) => x.word !== info.word);
    if (famOthers.length) {
      html += `<p class="sub-h">👪 Word family <span class="muted small" style="font-weight:400">– words built from the same root</span></p>
        <div class="chips">${famOthers.map((x) => `<a class="chip" href="#/vocab/${encodeURIComponent(x.word)}">${x.cls !== 'other' ? `<span class="swatch c-${x.cls}" title="${esc(clsInfo(x.cls).label)}"></span>` : ''}${esc(x.word)}</a>`).join('')}</div>`;
    }
    if (phr.length) {
      html += `<p class="sub-h">🔗 Often found together</p>
        <div class="chips">${phr.map((p) => `<span class="chip phrase">${markWord(p.text, [info.word])}</span>`).join('')}</div>`;
    }
    if (!famOthers.length && !phr.length) html += '<p class="muted">No extra clues found for this word.</p>';
    el.innerHTML = html;
  }

  function wireYourTurn(info, classes, forms) {
    const ta = $('#my-sentence');
    const res = $('#sentence-result');
    $('#hear-sentence').onclick = () => { if (ta.value.trim()) speak(ta.value.trim()); else toast('Write a sentence first!'); };
    $('#check-sentence').onclick = () => {
      const text = ta.value.trim();
      if (!text) { toast('Write a sentence first!'); ta.focus(); return; }
      const analysis = window.Grammar.analyse(text);
      const exact = formsRegex(forms, true);
      const tok = analysis.tokens.find((t) => exact.test(t.text.replace(/[’']s$/, '')));
      const tips = [];
      if (!/^["'“‘(]*[A-Z]/.test(text)) tips.push('Remember to start your sentence with a capital letter.');
      if (!/[.!?]["'”’)]*$/.test(text)) tips.push('Remember to end your sentence with a full stop, question mark or exclamation mark.');
      const tipHtml = tips.length ? `<ul class="tips">${tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
      if (!tok) {
        res.innerHTML = `<div class="feedback try">🔎 I can’t spot “${esc(info.from || info.word)}” in your sentence yet. Check the spelling and try again!</div>${tipHtml}`;
        return;
      }
      const ex = window.Grammar.explain(analysis, tok);
      const label = clsInfo(tok.cls).label.toLowerCase();
      const a = /^[aeiou]/.test(label) ? 'an' : 'a';
      const sentenceHtml = `<div class="context">${highlightInSentence(text, tok.text, tok.cls)}</div>`;
      if (classes.includes(tok.cls) || (tok.cls === 'propernoun' && classes.includes('noun'))) {
        const meaning = info.meanings.find((m) => m.cls === tok.cls);
        const entry = {
          word: info.word, cls: tok.cls, sentence: text,
          definition: meaning ? meaning.definitions[0].definition : '', example: '', synonyms: meaning ? meaning.synonyms.slice(0, 6) : [],
        };
        pulse($('#check-sentence'), true);
        res.innerHTML = `<div class="feedback good">🎉 ${SentenceBuilder.yayLine()} You used “${esc(tok.text)}” as ${a} <strong>${esc(label)}</strong>. ${esc(ex.reasons[0] || '')}</div>
          ${sentenceHtml}${tipHtml}
          <div style="margin-top:10px">${bankButton(entry, { small: true })}</div>`;
      } else {
        const list = classes.filter((c) => c !== 'other').map((c) => clsInfo(c).label.toLowerCase());
        res.innerHTML = `<div class="feedback try">🤔 The grammar checker thinks you used “${esc(tok.text)}” as ${a} <strong>${esc(label)}</strong>, but the dictionary lists it as: ${esc(list.join(', '))}. Have another look, or talk about it with your teacher. The checker can make mistakes too!</div>
          ${sentenceHtml}${tipHtml}`;
      }
    };
  }

  // ================================================================ LEVEL UP
  const LU_SAMPLES = [
    { title: 'At the park', text: 'It was a nice day so we went to the park. The big dog ran fast. I was very happy.' },
    { title: 'The spooky house', text: '"Who is there?" said Sam. He walked into the dark house. It was very cold. He was scared. Then he saw a strange thing on the floor.' },
    { title: 'Lunch time', text: 'I was very hungry. I ate my sandwich quickly. It was really good. Then I got a small cake and we had fun.' },
  ];
  // single sentences children can tap and level up on their own (every one has a word to swap and a ＋ in each way)
  const LU_SENTENCES = {
    fiction: [
      ['🧺', 'Red Riding Hood walked to her grandmother’s house.'],
      ['🐺', 'The big bad wolf ran into the dark woods.'],
      ['🥣', 'Goldilocks ate the hot porridge.'],
      ['🌱', 'Jack looked up at the big beanstalk.'],
      ['🧌', 'The angry giant jumped out of bed.'],
      ['🧜', 'The little mermaid swam in the cold sea.'],
    ],
    nonfiction: [
      ['🐆', 'Cheetahs run very fast.', 'fact'],
      ['🐘', 'Elephants are very big animals.', 'fact'],
      ['🦔', 'Hedgehogs eat slugs and beetles.', 'fact'],
      ['🐸', 'Frogs like wet places.', 'fact'],
      ['🍞', 'Cut the bread into small pieces.', 'instructions'],
      ['🦖', 'We saw a big dinosaur at the museum.', 'recount'],
    ],
  };
  const LU_TIER = {
    lower: ['⭐ Try one of these', ''],
    ambitious: ['✨ Ambitious', 'great for upgrading your writing'],
    challenge: ['🚀 Challenge', 'rare and impressive'],
  };
  const LU_MODES = {
    swap: {
      label: '🔁 Swap words',
      tip: { lower: 'Tap an underlined plain word and swap it for a more exciting one.', upper: 'Tap an underlined plain word and swap it for an ambitious or challenge word. Phrases like “very big” become one powerful word.' },
    },
    adverb: {
      label: '➕ Add adverbs',
      tip: { lower: 'An <strong>adverb</strong> tells us HOW something happens, like <em>quickly</em> or <em>quietly</em>. Tap a ＋ to add one next to a verb.', upper: 'An <strong>adverb</strong> shows exactly HOW an action happens. Choose one that fits the mood, but don’t overdo it: one adverb in a sentence is usually plenty! Tap a ＋ to add one.' },
    },
    opener: {
      label: '🎬 Sentence openers',
      tip: { lower: 'A <strong>sentence opener</strong> tells us WHEN, WHERE or HOW something happened. Tap a ＋ at the start of a sentence. Don’t forget the comma!', upper: 'A <strong>fronted adverbial</strong> is a word or phrase at the start of a sentence that tells us when, where or how. It is followed by a comma. Using different openers makes your writing flow. Tap a ＋ to add one.' },
    },
    conj: {
      label: '🔗 Conjunctions',
      tip: { lower: '<strong>Conjunctions</strong> join words and sentences together: <em>and</em>, <em>but</em>, <em>so</em> and <em>because</em>. Tap a ＋ to join two sentences or to add more to a sentence.', upper: '<strong>Coordinating conjunctions</strong> (FANBOYS) join two equal clauses. <strong>Subordinating conjunctions</strong> (because, although, while…) add a subordinate clause with extra information. Tap a ＋ to join sentences or extend one.' },
    },
    relative: {   // upper primary only
      label: '🧩 Relative clauses',
      tip: { upper: 'A <strong>relative clause</strong> tells the reader more about a noun. It starts with a relative pronoun, such as <em>who</em>, <em>which</em> or <em>where</em>. Tap a ＋ after a noun to add one. One in a sentence is usually enough.' },
    },
  };
  const luModes = (level) => Object.keys(LU_MODES).filter((m) => LU_MODES[m].tip[level]);
  const lu = {
    text: savedText('lutext'),
    analysis: null,
    units: [],
    adds: { adverb: {}, opener: {}, conj: {}, relative: {} },
    slots: { adverb: {}, opener: {}, conj: {}, relative: {} },
    mode: 'swap',
    editing: true,
  };

  function levelSwitch(level) {
    return `<div class="seg level-switch" role="group" aria-label="Level">
      ${Object.keys(LEVELS).map((l) => `<button data-level="${l}" aria-pressed="${l === level}">${LEVELS[l].emoji} ${LEVELS[l].label}</button>`).join('')}
    </div>`;
  }

  function renderLevelUp() {
    document.title = 'Level Up! · WordWise';
    const level = store.get('level', null);
    if (!LEVELS[level]) { renderLevelChoice('', 'levelup'); return; }
    if (lu.text && !lu.analysis) startLevelUp(lu.text);
    if (lu.editing || !lu.analysis) renderLevelUpInput(level);
    else renderLevelUpResult(level);
    $$('[data-level]').forEach((b) => {
      b.onclick = () => { store.set('level', b.dataset.level); renderLevelUp(); };
    });
  }

  function luHead(level) {
    return `<div class="page-head">
        <div>
          <h1>Level Up!</h1>
        </div>
        ${levelSwitch(level)}
      </div>`;
  }

  function renderLevelUpInput(level) {
    app.innerHTML = `
      ${luHead(level)}
      <p class="lead">Type or paste your writing, then level it up in ${level === 'upper' ? 'five' : 'four'} ways: <strong>swap plain words</strong>, <strong>add adverbs</strong>, <strong>add sentence openers</strong>${level === 'upper' ? ', <strong>join sentences with conjunctions</strong> and <strong>add relative clauses</strong>' : ' and <strong>join sentences with conjunctions</strong>'}.${level === 'upper' ? ' You’ll get ✨ ambitious and 🚀 challenge choices.' : ''}</p>
      <div class="card input-card">
        <textarea id="lu-in" placeholder="Type or paste your writing here…" spellcheck="true">${esc(lu.text)}</textarea>
        <div class="input-actions">
          <button class="btn primary" id="lu-go">⚡ Level up my writing</button>
          <button class="btn ghost" id="lu-clear">Clear</button>
        </div>
        <div class="samples">
          <h3>Need something to practise on? Try one of these:</h3>
          <div class="chips">${LU_SAMPLES.map((s, i) => `<button class="chip" data-lu-sample="${i}">${esc(s.title)}</button>`).join('')}</div>
        </div>
        <div class="samples lu-sentences">
          <h3>Or tap a sentence and level it up yourself:</h3>
          <div class="lu-sent-cols">
            ${[['fiction', '📖 Fiction', 'story sentences'], ['nonfiction', '📰 Non-fiction', 'facts, instructions and recounts']].map(([k, head, sub]) => `
            <div class="lu-sent-col ${k}">
              <p class="lu-sent-head">${head} <span>${sub}</span></p>
              ${LU_SENTENCES[k].map(([pic, text, type], i) => `<button class="lu-sent" data-lu-sentence="${k}:${i}"><span class="lu-sent-pic" aria-hidden="true">${pic}</span><span class="lu-sent-text">${esc(text)}</span>${type ? `<span class="lu-sent-type">${type}</span>` : ''}</button>`).join('')}
            </div>`).join('')}
          </div>
        </div>
      </div>`;
    const ta = $('#lu-in');
    ta.addEventListener('input', () => { lu.text = ta.value; store.set('lutext', ta.value); });
    $('#lu-clear').onclick = () => { ta.value = ''; lu.text = ''; store.set('lutext', ''); ta.focus(); };
    $$('[data-lu-sample]').forEach((b) => {
      b.onclick = () => { ta.value = LU_SAMPLES[b.dataset.luSample].text; lu.text = ta.value; store.set('lutext', ta.value); };
    });
    $$('[data-lu-sentence]').forEach((b) => {
      b.onclick = () => {
        const [k, i] = b.dataset.luSentence.split(':');
        ta.value = LU_SENTENCES[k][i][1]; lu.text = ta.value; store.set('lutext', ta.value); lu.mode = 'swap';
        $('#lu-go').onclick();
      };
    });
    $('#lu-go').onclick = () => {
      const text = ta.value.trim();
      if (!text) { toast('Type or paste some writing first!'); ta.focus(); return; }
      if (text.length > 5000) { toast('That’s a lot of writing! Try a shorter piece (under 5,000 characters).'); return; }
      startLevelUp(ta.value);
      lu.editing = false;
      renderLevelUp();
      window.scrollTo(0, 0);
    };
  }

  function startLevelUp(text) {
    lu.text = text;
    store.set('lutext', text);
    lu.analysis = window.Grammar.analyse(text);
    lu.units = window.LevelUp.findUnits(lu.analysis).map((u) => Object.assign(u, { chosen: null, tier: null }));
    lu.adds = { adverb: {}, opener: {}, conj: {}, relative: {} };
    lu.slots = {
      adverb: window.LevelUp.adverbSlots(lu.analysis),
      opener: window.LevelUp.openerSlots(lu.analysis),
      conj: window.LevelUp.conjunctionSlots(lu.analysis),
      relative: window.LevelUp.relativeSlots(lu.analysis),
    };
    // leave out nouns that an adverb follows (“said Sam nervously”) or that are part of a longer phrase to swap
    Object.keys(lu.slots.relative).forEach((k) => {
      const i = +k, a = lu.slots.adverb[lu.slots.relative[k].sentence];
      if ((a && a.pos === 'after' && a.at === i) || lu.units.some((u) => u.ids.includes(i) && (u.kind === 'fronted' || u.ids[u.ids.length - 1] !== i))) delete lu.slots.relative[k];
    });
  }

  // the text of a unit as the student wrote it ("very big")
  function unitOriginal(u) {
    const ts = u.ids.map((i) => lu.analysis.tokens[i]);
    return ts.map((t, k) => (k ? ts[k - 1].post + t.pre : '') + t.text).join('');
  }
  function unitAt() {
    const map = new Map();
    lu.units.forEach((u) => u.ids.forEach((id, k) => map.set(id, { u, first: k === 0 })));
    return map;
  }
  const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const upperFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // Is a sentence joined onto the one before it?
  function joinedInto(s) {
    return Object.keys(lu.adds.conj).some((k) => lu.adds.conj[k].kind === 'join' && lu.slots.conj[k] && lu.slots.conj[k].next === s);
  }

  /**
   * Build the levelled-up writing.
   * mode: 'html' (tappable, for the current way), 'after' (changes highlighted), 'plain' (text only).
   */
  // A capital at the start of a sentence that must stay when an opener or conjunction comes first:
  // names the tagger misses (Goldilocks), names of more than one word (Red Riding Hood) and
  // words written with a capital somewhere else in the middle of a sentence.
  const STORY_NAMES = window.LevelUp.STORY_NAMES;
  function keepsCapital(tokens, i) {
    const t = tokens[i];
    if (t.cls === 'propernoun' || t.tags.has('Person') || t.tags.has('Place')) return true;
    const w = t.text.toLowerCase();
    if (STORY_NAMES.includes(w)) return true;
    const next = tokens[i + 1];
    if (next && next.sentence === t.sentence && /^[A-Z]/.test(next.text) && next.text !== 'I' && !['determiner', 'pronoun', 'preposition', 'conjunction'].includes(t.cls)) return true;
    return tokens.some((x, k) => k !== i && x.text === t.text && k > 0 && tokens[k - 1].sentence === x.sentence && /^[A-Z]/.test(x.text));
  }

  // the relative clause already added to a sentence (one is enough)
  const relIn = (s) => Object.keys(lu.adds.relative).find((k) => lu.slots.relative[k] && lu.slots.relative[k].sentence === s);

  function buildLevelUp(mode) {
    const tokens = lu.analysis.tokens;
    const at = unitAt();
    const html = mode !== 'plain';
    const e = (s) => (html ? esc(s) : s);
    const firstOf = {};
    const lastOf = {};
    tokens.forEach((t, i) => {
      if (!/[a-z0-9]/i.test(t.text)) return;
      if (firstOf[t.sentence] == null) firstOf[t.sentence] = i;
      lastOf[t.sentence] = i;
    });
    const added = (kind, key, text, tier) => {
      if (mode === 'plain') return text;
      if (mode === 'after') return `<mark class="add">${esc(text)}</mark>`;
      return `<button class="lu-added add-${kind} tier-${tier || 'lower'}" data-add="${kind}:${key}">${esc(text)}</button>`;
    };
    const plus = (kind, key, label) => `<button class="lu-plus plus-${kind}" data-slot="${kind}:${key}" aria-label="${esc(label)}">＋</button>`;
    const paraOf = new Map();
    lu.analysis.paragraphs.forEach((p, pi) => p.tokens.forEach((t) => paraOf.set(t.id, pi)));

    const out = [];
    let para = -1;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      const s = t.sentence;
      const p = paraOf.get(t.id);
      if (p !== para) {
        if (para !== -1) out.push(mode === 'plain' ? '\n' : '</p><p>');
        para = p;
      }
      const hit = at.get(i);
      if (hit && !hit.first) continue;

      // ---- the word itself (a swap unit or a single token)
      let pre = t.pre;
      let post = t.post;
      let core;
      const startI = i;
      const isFirstWord = i === firstOf[s];
      const opener = lu.adds.opener[s] && !joinedInto(s) ? lu.adds.opener[s] : null;
      const lower = isFirstWord && (opener || joinedInto(s)) && t.text !== 'I' && !/^I[’']/.test(t.text) && !keepsCapital(tokens, i);
      if (hit) {
        const u = hit.u;
        const last = tokens[u.ids[u.ids.length - 1]];
        post = last.post;
        let shown = u.chosen || unitOriginal(u);
        if (lower) shown = lowerFirst(shown);
        if (u.chosen && u.kind === 'fronted' && !/^\s*,/.test(post)) post = ',' + post;
        if (mode === 'plain') core = shown;
        else if (mode === 'after') core = u.chosen ? `<mark class="swap">${esc(shown)}</mark>` : esc(shown);
        else if (u.chosen) core = `<button class="lu-word swapped tier-${u.tier}" data-unit="${lu.units.indexOf(u)}">${esc(shown)}</button>`;
        else if (lu.mode === 'swap') core = `<button class="lu-word plain" data-unit="${lu.units.indexOf(u)}" aria-label="${esc(shown)}, plain word, tap to level up">${esc(shown)}</button>`;
        else core = esc(shown);
        i = u.ids[u.ids.length - 1];
      } else {
        let text = t.text;
        if (lower) text = lowerFirst(text);
        const nextHit = at.get(i + 1);
        if (/^an?$/i.test(text) && nextHit && nextHit.first && nextHit.u.chosen) {
          const an = /^[aeiou]/i.test(nextHit.u.chosen) && !/^(uni|use|eu|one)/i.test(nextHit.u.chosen);
          text = (/^A/.test(text) ? 'A' : 'a') + (an ? 'n' : '');
        }
        if (mode === 'html' && lu.mode === 'swap' && ['noun', 'verb', 'adjective', 'adverb'].includes(t.cls) && /[a-z]/i.test(text)) {
          core = `<button class="lu-word other" data-tok="${i}">${esc(text)}</button>`;
        } else core = e(text);
      }
      const endI = i;   // last token covered by this word

      // ---- sentence opener (before the first word)
      let before = '';
      if (isFirstWord && !joinedInto(s)) {
        if (opener) before = added('opener', s, opener.text, opener.tier) + e(', ');
        else if (mode === 'html' && lu.mode === 'opener' && lu.slots.opener[s] != null) before = plus('opener', s, 'Add a sentence opener');
      }
      // ---- adverb before/after a verb
      const advSlot = lu.slots.adverb[s];
      const adv = lu.adds.adverb[s];
      let advBefore = '';
      let advAfter = '';
      if (advSlot && advSlot.at >= startI && advSlot.at <= endI) {
        if (adv) {
          if (advSlot.pos === 'before') advBefore = added('adverb', s, adv.word, adv.tier) + e(' ');
          else advAfter = e(' ') + added('adverb', s, adv.word, adv.tier);
        } else if (mode === 'html' && lu.mode === 'adverb') {
          if (advSlot.pos === 'before') advBefore = plus('adverb', s, 'Add an adverb') + ' ';
          else advAfter = ' ' + plus('adverb', s, 'Add an adverb');
        }
      }
      // ---- conjunction at the end of a sentence
      let conjHtml = '';
      const cSlot = lu.slots.conj[s];
      if (cSlot && cSlot.last === endI) {
        const c = lu.adds.conj[s];
        if (c) {
          const comma = window.LevelUp.COMMA_BEFORE.includes(c.conj) ? ',' : '';
          if (c.kind === 'join') {
            post = post.replace(/^\.\s*/, '');
            conjHtml = e(comma + ' ') + added('conj', s, c.conj, c.tier) + e(' ');
          } else {
            conjHtml = e(comma + ' ') + added('conj', s, `${c.conj} ${c.clause}`, c.tier);
          }
        } else if (mode === 'html' && lu.mode === 'conj') {
          conjHtml = ' ' + plus('conj', s, 'Add a conjunction');
        }
      }
      // ---- relative clause after a noun
      let relHtml = '';
      if (lu.slots.relative[endI]) {
        const r = lu.adds.relative[endI];
        if (r) {
          const c = lu.adds.conj[s];
          const next = conjHtml && c ? (window.LevelUp.COMMA_BEFORE.includes(c.conj) ? ',' : ' ') : endI === tokens.length - 1 && !post.trim() ? '' : post || ' ';
          const x = window.LevelUp.relativeText(r, next);
          relHtml = e(x.before) + added('relative', endI, x.clause, r.tier) + e(x.after);
        } else if (mode === 'html' && lu.mode === 'relative' && relIn(s) == null) relHtml = ' ' + plus('relative', endI, `Add a relative clause after ${t.text}`);
      }
      out.push(e(pre) + before + advBefore + core + relHtml + advAfter + conjHtml + e(post));
    }
    const joined = out.join('');
    return mode === 'plain' ? joined.replace(/[ \t]+\n/g, '\n').trim() : '<p>' + joined + '</p>';
  }

  function luCounts() {
    const plain = lu.units.filter((u) => !u.extra);
    return {
      plain,
      swaps: lu.units.filter((u) => u.chosen).length,
      levelled: plain.filter((u) => u.chosen).length,
      adverb: Object.keys(lu.adds.adverb).length,
      opener: Object.keys(lu.adds.opener).filter((s) => !joinedInto(+s)).length,
      conj: Object.keys(lu.adds.conj).length,
      relative: Object.keys(lu.adds.relative).length,
      tiers: [].concat(lu.units.filter((u) => u.chosen).map((u) => u.tier),
        ...['adverb', 'opener', 'conj', 'relative'].map((k) => Object.values(lu.adds[k]).map((a) => a.tier))),
    };
  }

  function renderLevelUpResult(level) {
    if (!LU_MODES[lu.mode].tip[level]) lu.mode = 'swap';
    const c = luCounts();
    const changes = c.swaps + c.adverb + c.opener + c.conj + c.relative;
    const challenge = c.tiers.filter((x) => x === 'challenge').length;
    const ambitious = c.tiers.filter((x) => x === 'ambitious').length;
    const slotCount = {
      swap: c.plain.length,
      adverb: Object.keys(lu.slots.adverb).length,
      opener: Object.keys(lu.slots.opener).length,
      conj: Object.keys(lu.slots.conj).length,
      relative: new Set(Object.values(lu.slots.relative).map((x) => x.sentence)).size,
    };
    const addName = { adverb: 'an adverb', opener: 'a sentence opener', conj: 'a conjunction', relative: 'a relative clause' }[lu.mode];
    const doneCount = { swap: c.levelled, adverb: c.adverb, opener: c.opener, conj: c.conj, relative: c.relative };
    const stars = c.plain.length ? c.plain.map((u) => (u.chosen ? '⭐' : '☆')).join('') : '';

    app.innerHTML = `
      ${luHead(level)}
      <div class="toolbar" role="toolbar" aria-label="Level up tools">
        <button class="btn small" id="lu-edit">✏️ Change writing</button>
        <span class="spacer"></span>
        <button class="btn small ghost" id="lu-hear">🔊 Read aloud</button>
        <button class="btn small ghost" id="lu-undo" ${changes ? '' : 'disabled'}>↩️ Undo all</button>
      </div>
      <div class="lu-modes n${luModes(level).length}" role="tablist" aria-label="Ways to level up">
        ${luModes(level).map((m) => `<button role="tab" aria-selected="${lu.mode === m}" data-mode="${m}">${LU_MODES[m].label}
          <span class="lu-count">${doneCount[m]}${slotCount[m] ? '/' + slotCount[m] : ''}</span></button>`).join('')}
      </div>
      <p class="lu-tip">💡 ${LU_MODES[lu.mode].tip[level]}</p>
      <div class="lu-summary">
        ${lu.mode === 'swap' ? (c.plain.length
          ? `<span class="stars" aria-hidden="true">${stars}</span> We found <strong>${c.plain.length}</strong> plain word${c.plain.length === 1 ? '' : 's'}. You’ve levelled up <strong>${c.levelled}</strong>!${c.levelled === c.plain.length ? ' 🎉' : ''}`
          : '🌟 No plain words found. You can still tap any word to look for an upgrade.')
          : slotCount[lu.mode] ? `Tap a <span class="lu-plus-demo">＋</span> to add ${addName}. ${doneCount[lu.mode] ? `You’ve added <strong>${doneCount[lu.mode]}</strong> so far!` : ''}`
            : `There’s nowhere obvious to add ${addName} in this writing. Try another way to level up!`}
        ${changes ? `<div class="lu-tally">🔁 ${c.swaps} swapped · ➕ ${c.adverb} adverb${c.adverb === 1 ? '' : 's'} · 🎬 ${c.opener} opener${c.opener === 1 ? '' : 's'} · 🔗 ${c.conj} conjunction${c.conj === 1 ? '' : 's'}${c.relative ? ` · 🧩 ${c.relative} relative clause${c.relative === 1 ? '' : 's'}` : ''}${level === 'upper' ? ` <span class="muted">· 🚀 ${challenge} challenge · ✨ ${ambitious} ambitious</span>` : ''}</div>` : ''}
      </div>
      <article class="reading lu-reading mode-${lu.mode}" id="lu-reading" lang="en">${buildLevelUp('html')}</article>
      ${changes ? `
        <section class="card lu-compare">
          <div class="lu-before"><h3>Before</h3>${lu.analysis.paragraphs.filter((p) => !p.blank).map((p) => `<p>${esc(p.tokens.map((t) => t.pre + t.text + t.post).join(''))}</p>`).join('')}</div>
          <div class="lu-after"><h3>⚡ After</h3>${buildLevelUp('after')}</div>
          <div class="input-actions">
            <button class="btn" id="lu-hear-new">🔊 Hear my new writing</button>
            <button class="btn" id="lu-copy">📋 Copy</button>
            <button class="btn primary" id="lu-save">📓 Save to my notebook</button>
          </div>
        </section>` : ''}`;

    $('#lu-edit').onclick = () => { lu.editing = true; renderLevelUp(); $('#lu-in').focus(); };
    readToggle($('#lu-hear'), () => buildLevelUp('plain'));
    $('#lu-undo').onclick = () => {
      if (!confirm('Undo all your changes?')) return;
      lu.units = lu.units.filter((u) => !u.extra);
      lu.units.forEach((u) => { u.chosen = null; u.tier = null; });
      lu.adds = { adverb: {}, opener: {}, conj: {}, relative: {} };
      renderLevelUp();
    };
    $$('[data-mode]').forEach((b) => { b.onclick = () => { lu.mode = b.dataset.mode; renderLevelUp(); }; });
    $('#lu-reading').addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.unit != null) openLevelUpPicker(lu.units[+b.dataset.unit], level);
      else if (b.dataset.tok != null) openApiPicker(+b.dataset.tok, level);
      else if (b.dataset.slot || b.dataset.add) {
        const [kind, s] = (b.dataset.slot || b.dataset.add).split(':');
        openAddPicker(kind, +s, level);
      }
    });
    if (changes) {
      readToggle($('#lu-hear-new'), () => buildLevelUp('plain'));
      $('#lu-copy').onclick = (e) => copyText(buildLevelUp('plain'), e.currentTarget);
      $('#lu-save').onclick = () => {
        const whole = buildLevelUp('plain');
        const done = lu.units.filter((u) => u.chosen);
        done.forEach((u) => {
          const word = u.chosen.replace(/,$/, '');
          bank.add({ word: word.toLowerCase() === word ? word : lowerFirst(word), cls: u.cls, replaced: unitOriginal(u), sentence: sentenceFor(u.chosen, whole), definition: '', example: '', synonyms: [] });
        });
        Object.values(lu.adds.adverb).forEach((a) => {
          bank.add({ word: a.word, cls: 'adverb', sentence: sentenceFor(a.word, whole), definition: '', example: '', synonyms: [] });
        });
        const original = lu.analysis.paragraphs.filter((p) => !p.blank).map((p) => p.tokens.map((t) => t.pre + t.text + t.post).join('').trim()).join('\n');
        bank.add({ word: whole, cls: 'levelup', kind: 'sentence', sub: 'Levelled-up writing', replaced: original, definition: '', example: '', sentence: '', synonyms: [] });
        const n = done.length + Object.keys(lu.adds.adverb).length;
        toast(`📓 Your writing${n ? ` and ${n} new word${n === 1 ? '' : 's'}` : ''} saved to your notebook`);
      };
    }
  }

  // the levelled-up sentence that contains a word
  function sentenceFor(word, whole) {
    const parts = whole.match(/[^.!?]+[.!?]+["'”’]?|[^.!?]+$/g) || [whole];
    return (parts.find((s) => s.includes(word)) || whole).trim();
  }

  function copyText(text, btn) {
    const done = () => {
      toast('📋 Copied! You can paste it into your work.');
      if (btn && !btn.classList.contains('copied')) {
        const label = btn.innerHTML; btn.classList.add('copied');
        swapContent(btn, '✓ Copied'); pulse(btn, true);
        setTimeout(() => { btn.classList.remove('copied'); swapContent(btn, label); }, 1800);
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('Sorry, copying isn’t allowed here.'); }
    ta.remove();
  }

  // a sentence of the original writing with some tokens highlighted
  function luSentenceHtml(s, markIds, cls) {
    const tokens = lu.analysis.tokens;
    const ts = tokens.map((t, i) => [t, i]).filter(([t]) => t.sentence === s);
    return ts.map(([t, i], k) => {
      const pre = k ? t.pre : t.pre.replace(/^\s+/, '');
      const post = k === ts.length - 1 ? t.post.trimEnd() : t.post;
      return esc(pre) + (markIds.includes(i) ? `<mark class="c-${cls}">${esc(t.text)}</mark>` : esc(t.text)) + esc(post);
    }).join('');
  }

  function optionGroups(groups, attr) {
    if (!groups.length || !groups.some((g) => g.words.length)) {
      return '<p class="muted">We couldn’t find any upgrades for this word. Sometimes the word you have is already the best one.</p>';
    }
    return groups.filter((g) => g.words.length).map((g) => `
      <h3>${g.title || LU_TIER[g.tier][0]} ${!g.title && LU_TIER[g.tier][1] ? `<span class="muted small" style="font-weight:400">– ${LU_TIER[g.tier][1]}</span>` : ''}</h3>
      <div class="lu-options">${g.words.map((w) => `<button class="lu-opt tier-${g.tier}" data-${attr || 'word'}="${esc(w)}" data-tier="${g.tier}">${esc(w)}</button>`).join('')}</div>`).join('');
  }

  function pickerShell(title, cls, badgeText, why, context, body, foot) {
    return `
      <div class="modal-head">
        <div>
          <h2 id="modal-title">${esc(title)}</h2>
          ${badge(cls, badgeText)}
        </div>
        <button class="close" data-close aria-label="Close">×</button>
      </div>
      <div class="modal-body">
        ${why ? `<section class="note">💡 ${why}</section>` : ''}
        ${context ? `<section><h3>📝 In your writing</h3><div class="context">${context}</div></section>` : ''}
        <section id="lu-options">${body}</section>
      </div>
      <div class="modal-foot">${foot}</div>`;
  }

  // ---- swapping a word
  function wireSwapPicker(modal, u) {
    $('#lu-hear-word', modal).onclick = () => speak(u.chosen || unitOriginal(u));
    $('#lu-keep', modal).onclick = () => {
      u.chosen = null; u.tier = null;
      if (u.extra) lu.units.splice(lu.units.indexOf(u), 1);
      closeModal();
      renderLevelUp();
    };
    $('#lu-options', modal).addEventListener('click', (ev) => {
      const b = ev.target.closest('.lu-opt');
      if (!b) return;
      const before = unitOriginal(u);
      u.chosen = b.dataset.word;
      u.tier = b.dataset.tier;
      if (u.extra && !lu.units.includes(u)) lu.units.push(u);
      closeModal();
      renderLevelUp();
      toast(`⚡ ${before} → ${u.chosen}`);
    });
  }
  const swapFoot = (u) => `<button class="btn" id="lu-hear-word">🔊 Hear it</button>
    <button class="btn" id="lu-keep" aria-label="Keep “${esc(unitOriginal(u))}”">↩️ Keep my word</button>`;

  function openLevelUpPicker(u, level) {
    const first = lu.analysis.tokens[u.ids[0]];
    const groups = window.LevelUp.suggestions(u, level, window.Grammar.inflect, /^[A-Z]/.test(first.text));
    const e = window.LevelUp.ENTRIES[u.key];
    const why = u.kind === 'very'
      ? `Instead of “${esc(unitOriginal(u))}”, use ONE powerful word. It makes your writing sharper!`
      : esc(e ? e.why : '');
    const modal = openModal(pickerShell(unitOriginal(u), u.cls, clsInfo(u.cls).label, why,
      luSentenceHtml(first.sentence, u.ids, u.cls), optionGroups(groups), swapFoot(u)), u.cls);
    wireSwapPicker(modal, u);
  }

  // any other word: look for synonyms online
  function openApiPicker(i, level) {
    const t = lu.analysis.tokens[i];
    const existing = lu.units.find((x) => x.ids.includes(i));
    if (existing) { openLevelUpPicker(existing, level); return; }
    const ex = window.Grammar.explain(lu.analysis, t);
    const u = { ids: [i], key: null, cls: t.cls, form: ex.form, kind: 'extra', extra: true, chosen: null, tier: null };
    const capital = /^[A-Z]/.test(t.text);
    const modal = openModal(pickerShell(t.text, t.cls, clsInfo(t.cls).label, '', luSentenceHtml(t.sentence, [i], t.cls),
      '<div class="loading"><span class="spinner"></span> Finding better words…</div>', swapFoot(u)), t.cls);
    wireSwapPicker(modal, u);
    const fix = (w) => window.LevelUp.shape(w, ex.form, window.Grammar.inflect, capital);
    const word = ex.lookup || t.text.toLowerCase();
    const req = level === 'upper'
      ? window.Lookup.richSynonyms(word, t.cls).then((list) => {
        const by = (tier) => list.filter((x) => x.tier === tier).map((x) => fix(x.word)).filter(Boolean).slice(0, 10);
        const groups = [{ tier: 'challenge', words: by('challenge') }, { tier: 'ambitious', words: by('ambitious') }];
        if (!groups[0].words.length && !groups[1].words.length) groups.push({ tier: 'lower', words: by('everyday') });
        return groups;
      })
      : window.Lookup.synonyms(word, t.cls).then((list) => [{ tier: 'lower', words: list.map(fix).filter(Boolean).slice(0, 8) }]);
    req.then((groups) => {
      const box = $('#lu-options', modal);
      if (!box || !modal.isConnected) return;
      groups.forEach((g) => { g.words = Array.from(new Set(g.words)).filter((w) => w.toLowerCase() !== t.text.toLowerCase()); });
      box.innerHTML = optionGroups(groups);
    }).catch(() => {
      const box = $('#lu-options', modal);
      if (box) box.innerHTML = offlineMsg();
    });
  }

  // ---- adding a relative clause after the noun at token `at` (upper primary)
  const REL_PRONOUNS = [
    ['who', 'people', 'was afraid of nothing'], ['which', 'things, animals', 'glittered in the sunlight'], ['whose', 'belonging', 'eyes shone like lanterns'],
    ['where', 'places', 'nobody dared to go'], ['when', 'times', 'the streets were empty'], ['that', 'people or things', 'had been hidden for years'],
  ];
  function relativePicker(at, foot) {
    const tokens = lu.analysis.tokens;
    const slot = lu.slots.relative[at];
    const old = lu.adds.relative[at];
    const noun = tokens[at].text;
    let commas = old ? old.commas : true;
    let pron = old ? old.pron : { person: 'who', name: 'who', place: 'where', time: 'when', thing: 'which' }[slot.kind];
    let warned = '';
    const why = `Add a <strong>relative clause</strong> to say more about <strong>${esc(noun)}</strong>. It needs a relative pronoun and a verb.`;
    const body = `
      ${slot.proper ? '' : `<h3 id="lu-rel-job">What will your clause do?</h3>
      <div class="lu-rel-jobs" role="group" aria-labelledby="lu-rel-job">
        <button data-commas="1"><strong>Add extra information</strong><span>Use commas. The sentence makes sense without it.</span></button>
        <button data-commas="0"><strong>Say which one I mean</strong><span>No commas. The reader needs it.</span></button>
      </div>`}
      <h3 id="lu-rel-pron">Choose a relative pronoun</h3>
      <div class="lu-rel-prons" role="group" aria-labelledby="lu-rel-pron">${REL_PRONOUNS.map(([p, use]) => `<button data-pron="${p}"><strong>${p}</strong><span>${use}</span></button>`).join('')}</div>
      <h3>Finish the clause</h3>
      <div class="lu-own">
        <span class="lu-own-conj rel" id="lu-own-pron"></span>
        <input id="lu-own-text" type="text" autocomplete="off" aria-label="Finish the relative clause" value="${old ? esc(old.clause) : ''}">
        <button class="btn primary" id="lu-own-add">${old ? 'Change' : 'Add'}</button>
      </div>
      <div class="lu-rel-msg" aria-live="polite"></div>`;
    const modal = openModal(pickerShell('Add a relative clause', 'relative', 'Relative clause', why, '<span class="lu-rel-see"></span>', body, foot), 'relative');
    const input = $('#lu-own-text', modal);
    const tidy = () => input.value.trim().replace(/^[,\s]+/, '').replace(/^(who|which|whose|where|when|that)\s+/i, (m, p) => (p.toLowerCase() === pron ? '' : m)).replace(/[\s,.;:!?]+$/, '');
    const show = () => {
      if (commas && pron === 'that') pron = ['person', 'name'].includes(slot.kind) ? 'who' : 'which';
      $$('[data-commas]', modal).forEach((b) => b.setAttribute('aria-pressed', (b.dataset.commas === '1') === commas));
      $$('[data-pron]', modal).forEach((b) => { b.setAttribute('aria-pressed', b.dataset.pron === pron); if (b.dataset.pron === 'that') b.hidden = commas; });
      $('#lu-own-pron', modal).textContent = pron;
      input.placeholder = 'e.g. ' + REL_PRONOUNS.find((p) => p[0] === pron)[2];
      const words = tokens.map((t, i) => [t, i]).filter(([t]) => t.sentence === slot.sentence);
      $('.lu-rel-see', modal).innerHTML = words.map(([t, i], k) => {
        const post = k === words.length - 1 ? t.post.trimEnd() : t.post;
        let add = '';
        if (i === at) { const x = window.LevelUp.relativeText({ pron, commas, clause: tidy() || '…' }, k === words.length - 1 ? post : post || ' '); add = esc(x.before) + `<mark class="add">${esc(x.clause)}</mark>` + esc(x.after); }
        return esc(k ? t.pre : t.pre.trimStart()) + (i === at ? `<mark class="c-relative">${esc(t.text)}</mark>` : esc(t.text)) + add + esc(post);
      }).join('');
      $('.lu-rel-msg', modal).innerHTML = slot.kind === 'person' && pron === 'which' ? '<p>Use ‘who’ for people and characters. ‘which’ is for things and animals.</p>'
        : slot.kind !== 'time' && pron === 'when' ? '<p>Use ‘when’ after a time, such as ‘the day’ or ‘midnight’.</p>'
          : slot.kind === 'person' && pron === 'where' ? '<p>Use ‘where’ after a place, such as ‘the forest’.</p>' : '';
    };
    $$('[data-commas]', modal).forEach((b) => { b.onclick = () => { commas = b.dataset.commas === '1'; show(); }; });
    $$('[data-pron]', modal).forEach((b) => { b.onclick = () => { pron = b.dataset.pron; warned = ''; show(); input.focus(); }; });
    input.addEventListener('input', () => { warned = ''; show(); });
    $('#lu-own-add', modal).onclick = () => {
      const clause = tidy();
      const say = (html) => { $('.lu-rel-msg', modal).innerHTML = `<p>${html}</p>`; input.focus(); };
      if (!clause) { say('Finish the clause first.'); return; }
      const start = ['who', 'which', 'that'].includes(pron) ? 'It ' : pron === 'whose' ? 'Its ' : '';
      const hasVerb = window.Grammar.analyse(start + clause + '.').tokens.some((t) => t.cls === 'verb');
      if (!hasVerb && warned !== clause) { warned = clause; say('A relative clause needs a verb, such as ‘was’, ‘had’ or ‘lived’. If yours has one, tap the button again.'); return; }
      const other = relIn(slot.sentence);
      if (other != null) delete lu.adds.relative[other];
      lu.adds.relative[at] = { pron, clause, commas, tier: 'challenge' };
      closeModal(); renderLevelUp();
      toast(`🧩 Added “${pron} ${clause}”`);
    };
    input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); $('#lu-own-add', modal).click(); } });
    show();
    return modal;
  }

  // ---- adding an adverb, opener, conjunction or relative clause
  function openAddPicker(kind, s, level) {
    const LU = window.LevelUp;
    const tokens = lu.analysis.tokens;
    const existing = lu.adds[kind][s];
    const removeBtn = existing ? `<button class="btn" id="lu-remove">🗑️ Remove “${esc(kind === 'conj' ? existing.conj : kind === 'relative' ? existing.pron + ' ' + existing.clause : existing.word || existing.text)}”</button>` : '<button class="btn" data-close>Not now</button>';
    const foot = `<button class="btn" id="lu-hear-sentence">🔊 Hear my writing</button>${removeBtn}`;
    let modal;

    if (kind === 'adverb') {
      const slot = lu.slots.adverb[s];
      const verb = tokens[slot.verb];
      const verbUnit = lu.units.find((u) => u.ids.includes(slot.verb) && u.chosen);
      const verbText = verbUnit ? verbUnit.chosen : verb.text;
      const groups = LU.adverbsFor(slot.group, level);
      const why = slot.group === 'feel'
        ? (level === 'upper'
          ? `‘${esc(verbText)}’ is a feeling. Add an adverb to show exactly HOW STRONG the feeling is. It will go just before the verb.`
          : `‘${esc(verbText)}’ is a feeling. Add an adverb to say HOW MUCH.`)
        : level === 'upper'
        ? `Add an adverb to show exactly HOW ${esc(`‘${verbText}’`)} happens. It will go ${slot.pos === 'before' ? 'just before' : 'just after'} the verb. Choose one that fits the mood of your writing.`
        : `Add an adverb to say HOW ${esc(`‘${verbText}’`)} happens.`;
      modal = openModal(pickerShell('Add an adverb', 'adverb', 'Adverb', why, luSentenceHtml(s, [slot.verb], 'verb'), optionGroups(groups), foot), 'adverb');
      $('#lu-options', modal).addEventListener('click', (ev) => {
        const b = ev.target.closest('.lu-opt');
        if (!b) return;
        lu.adds.adverb[s] = { word: b.dataset.word, tier: b.dataset.tier };
        closeModal(); renderLevelUp();
        toast(`➕ Added the adverb “${b.dataset.word}”`);
      });
    }

    if (kind === 'opener') {
      const sets = LU.openersFor(level);
      const legend = level === 'upper' ? '<p class="small muted" style="margin:0 0 6px"><span class="lu-dot tier-challenge"></span> 🚀 challenge &nbsp; <span class="lu-dot tier-ambitious"></span> ✨ ambitious</p>' : '';
      const body = legend + sets.map((set) => `<h3>${set.label}</h3>
        <div class="lu-options">${set.groups.map((g) => g.words.map((w) => `<button class="lu-opt tier-${g.tier}" data-word="${esc(w)}" data-tier="${g.tier}">${esc(w)}</button>`).join('')).join('')}</div>`).join('') + `
        <h3>✍️ Or write your own</h3>
        <div class="lu-own">
          <input id="lu-own-text" type="text" placeholder="e.g. Just after midnight" autocomplete="off" aria-label="Your own sentence opener">
          <button class="btn primary" id="lu-own-add">Add</button>
        </div>`;
      const why = level === 'upper'
        ? 'Start this sentence with a <strong>fronted adverbial</strong> to tell the reader when, where or how. A comma will be added after it.'
        : 'Start this sentence with an opener that tells us <strong>when</strong>, <strong>where</strong> or <strong>how</strong>. A comma will be added after it.';
      modal = openModal(pickerShell('Add a sentence opener', 'adverb', level === 'upper' ? 'Fronted adverbial' : 'Sentence opener', why,
        luSentenceHtml(s, [lu.slots.opener[s]], 'adverb'), body, foot), 'adverb');
      const choose = (text, tier) => {
        lu.adds.opener[s] = { text: upperFirst(text.trim().replace(/[,.]+$/, '')), tier };
        closeModal(); renderLevelUp();
        toast('🎬 Sentence opener added, with a comma.');
      };
      $('#lu-options', modal).addEventListener('click', (ev) => {
        const b = ev.target.closest('.lu-opt');
        if (b) choose(b.dataset.word, b.dataset.tier);
      });
      $('#lu-own-add', modal).onclick = () => {
        const v = $('#lu-own-text', modal).value.trim();
        if (!v) { toast('Type your own opener first'); return; }
        choose(v, 'own');
      };
    }

    if (kind === 'conj') {
      const slot = lu.slots.conj[s];
      const sets = LU.conjunctionsFor(level);
      const nextText = slot.join ? luSentenceHtml(slot.next, [], 'conjunction') : '';
      const coordTitle = level === 'upper' ? '🔗 Coordinating conjunctions' : '🔗 Conjunctions';
      const subTitle = level === 'upper' ? '🧩 Subordinating conjunctions' : '🧩 Conjunctions that explain';
      const tier = level === 'upper' ? 'ambitious' : 'lower';
      const joinPart = slot.join ? `
        <h3>➡️ Join it to the next sentence</h3>
        <p class="small muted" style="margin-top:0">Next sentence: “${nextText}”</p>
        ${optionGroups([{ title: coordTitle, tier, words: sets.coordinating.filter((w) => w !== 'nor') }, { title: subTitle, tier: level === 'upper' ? 'challenge' : 'lower', words: sets.subordinating }], 'join')}` : '';
      const pickChips = (words) => `<div class="chips lu-conj-pick">${words.map((c2) => `<button class="chip${c2 === 'because' ? ' on' : ''}" aria-pressed="${c2 === 'because'}" data-pick-conj="${esc(c2)}">${esc(c2)}</button>`).join('')}</div>`;
      const extendPart = `
        <h3>✍️ ${slot.join ? 'Or add' : 'Add'} more to this sentence</h3>
        <p class="small muted" style="margin-top:0">Choose a conjunction, then finish the sentence in your own words.</p>
        ${level === 'upper' ? `
        <div class="lu-conj-set co" role="group" aria-labelledby="lu-co"><h4 id="lu-co">Coordinating conjunctions (FANBOYS)</h4><p>These join two equal clauses.</p>${pickChips(sets.coordinating)}</div>
        <div class="lu-conj-set sub" role="group" aria-labelledby="lu-sub"><h4 id="lu-sub">Subordinating conjunctions</h4><p>These start a clause that adds extra information.</p>${pickChips(sets.subordinating)}</div>`
        : pickChips(sets.coordinating.concat(sets.subordinating))}
        <div class="lu-rel-msg" id="lu-conj-msg" aria-live="polite"></div>
        <div class="lu-own">
          <span class="lu-own-conj" id="lu-own-conj">because</span>
          <input id="lu-own-text" type="text" placeholder="…what happens next or why?" autocomplete="off" aria-label="Finish the sentence">
          <button class="btn primary" id="lu-own-add">Add</button>
        </div>`;
      const why = level === 'upper'
        ? 'Use a <strong>coordinating conjunction</strong> to join two equal clauses, or a <strong>subordinating conjunction</strong> to add a clause with extra information. Read it aloud afterwards to check it makes sense.'
        : 'Use a conjunction to make a longer sentence. Read it aloud afterwards to check it makes sense.';
      modal = openModal(pickerShell('Add a conjunction', 'conjunction', 'Conjunction', why, luSentenceHtml(s, [slot.last], 'conjunction'), joinPart + extendPart, foot), 'conjunction');
      let pickedConj = 'because';
      let norWarned = '';
      const conjSay = (text) => { $('#lu-conj-msg', modal).innerHTML = text ? `<p>${text}</p>` : ''; };
      const CONJ_HELP = {
        for: ['e.g. he was very tired', 'Here, ‘for’ means ‘because’. It gives a reason.'],
        nor: ['e.g. did he look back', `‘nor’ adds another negative idea. Put the verb first: nor <strong>did he</strong> look back.${LU.isNegative(luSentenceHtml(s, [], 'conjunction')) ? '' : ' It works best after a sentence with a word such as ‘not’ or ‘never’.'}`],
      };
      $$('[data-pick-conj]', modal).forEach((b) => {
        b.onclick = () => {
          pickedConj = b.dataset.pickConj;
          $('#lu-own-conj', modal).textContent = pickedConj;
          $$('[data-pick-conj]', modal).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
          const help = CONJ_HELP[pickedConj] || ['…what happens next or why?', ''];
          $('#lu-own-text', modal).placeholder = help[0];
          conjSay(help[1]);
          $('#lu-own-text', modal).focus();
        };
      });
      $('#lu-options', modal).addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-join]');
        if (!b) return;
        lu.adds.conj[s] = { kind: 'join', conj: b.dataset.join, tier: b.dataset.tier };
        delete lu.adds.opener[slot.next];
        closeModal(); renderLevelUp();
        toast(`🔗 Joined with “${b.dataset.join}”. Read it aloud to check it makes sense.`);
      });
      $('#lu-own-add', modal).onclick = () => {
        const v = $('#lu-own-text', modal).value.trim().replace(/[.!?]+$/, '');
        if (!v) { toast('Finish the sentence first!'); $('#lu-own-text', modal).focus(); return; }
        if (pickedConj === 'nor' && !LU.norOrder(v) && norWarned !== v) { norWarned = v; conjSay('After ‘nor’, the verb comes before the subject: nor <strong>did he</strong> look back. If yours is right, tap Add again.'); $('#lu-own-text', modal).focus(); return; }
        const sub = sets.subordinating.includes(pickedConj);
        lu.adds.conj[s] = { kind: 'extend', conj: pickedConj, clause: v, tier: level === 'upper' ? (sub ? 'challenge' : 'ambitious') : 'lower' };
        closeModal(); renderLevelUp();
        toast(`🔗 Added “${pickedConj} ${v}”`);
      };
    }

    if (kind === 'relative') modal = relativePicker(s, foot);

    $('#lu-hear-sentence', modal).onclick = () => speak(buildLevelUp('plain'));
    const rm = $('#lu-remove', modal);
    if (rm) rm.onclick = () => { delete lu.adds[kind][s]; closeModal(); renderLevelUp(); };
  }

  // ================================================================ FIGURATIVE
  let figTheme = '';
  let figSearch = '';
  const figPrompt = {};

  function figDevice(id) { return window.Figurative.DEVICES.find((d) => d.id === id); }
  const figStyle = (d) => `--dc:${d.colour};--ds:${d.soft}`;

  function figExampleHtml(d, e, showDevice) {
    const F = window.Figurative;
    const text = F.parts(e.t).map((p) => (p.mark ? `<mark>${esc(p.text)}</mark>` : esc(p.text))).join('');
    const plainText = F.plain(e.t);
    const entry = { word: plainText, cls: 'figurative', kind: 'sentence', sub: d.name, definition: e.m, example: '', sentence: '', synonyms: [] };
    return `
      <article class="fig-ex" style="${figStyle(d)}">
        ${showDevice ? `<a class="fig-dev-tag" href="#/figurative/${d.id}">${d.emoji} ${esc(d.name)}</a>` : ''}
        <p class="fig-text">${text}</p>
        ${e.x ? `<p class="fig-x">${d.id === 'imagery' ? 'Sense' : 'Sound'}: <strong>${esc(e.x)}</strong></p>` : ''}
        <dl class="fig-info">
          <dt>💭 What it means</dt><dd>${esc(e.m)}</dd>
          <dt>✍️ Use it when…</dt><dd>${esc(e.u)}</dd>
        </dl>
        <div class="fig-foot">
          <div class="fig-tags">${e.tags.map((t) => `<button class="fig-tag" data-theme="${t}">${esc(F.THEMES[t])}</button>`).join('')}</div>
          <div class="fig-actions">
            <button class="icon-btn" data-say="${esc(plainText)}" aria-label="Hear it">🔊</button>
            ${bankButton(entry, { small: true })}
          </div>
        </div>
      </article>`;
  }

  function figMatches(e) {
    const q = figSearch.trim().toLowerCase();
    return (!figTheme || e.tags.includes(figTheme)) &&
      (!q || window.Figurative.plain(e.t).toLowerCase().includes(q) || e.m.toLowerCase().includes(q) || e.u.toLowerCase().includes(q));
  }

  function themeChips(themes) {
    const F = window.Figurative;
    return `<button class="chip ${!figTheme ? 'on' : ''}" data-theme="">All themes</button>` +
      themes.map((t) => `<button class="chip ${figTheme === t ? 'on' : ''}" data-theme="${t}">${esc(F.THEMES[t])}</button>`).join('');
  }

  function renderFigurative(arg) {
    document.title = 'Figurative Language · WordWise';
    const d = arg && figDevice(arg);
    if (d) renderFigDevice(d); else renderFigHome();
  }

  function wireFigCommon(rerender) {
    app.onclick = (ev) => {
      const th = ev.target.closest('[data-theme]');
      if (th) { figTheme = figTheme === th.dataset.theme && th.classList.contains('fig-tag') ? '' : th.dataset.theme; rerender(); return; }
      const say = ev.target.closest('[data-say]');
      if (say) speak(say.dataset.say);
    };
  }

  function renderFigHome() {
    const F = window.Figurative;
    const filtering = figTheme || figSearch.trim();
    let results = '';
    if (filtering) {
      const groups = F.DEVICES.map((d) => ({ d, list: d.examples.filter(figMatches) })).filter((g) => g.list.length);
      const n = groups.reduce((a, g) => a + g.list.length, 0);
      results = `
        <div class="fig-results-head">
          <h2>${n} example${n === 1 ? '' : 's'}${figTheme ? ` for ${esc(F.THEMES[figTheme])}` : ''}${figSearch.trim() ? ` matching “${esc(figSearch.trim())}”` : ''}</h2>
          <button class="btn small" id="fig-clear">✕ Show all techniques</button>
        </div>
        ${groups.map((g) => `
          <section class="fig-group">
            <h3><a href="#/figurative/${g.d.id}" style="color:${g.d.colour}">${g.d.emoji} ${esc(g.d.name)}</a> <span class="muted small">– ${esc(g.d.short)}</span></h3>
            <div class="fig-grid">${g.list.map((e) => figExampleHtml(g.d, e)).join('')}</div>
          </section>`).join('') || '<p class="muted">No examples match. Try another theme or word.</p>'}`;
    }
    app.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Figurative Language</h1>
        </div>
      </div>
      <p class="lead">Figurative language means using words in a creative, imaginative way, not just for their everyday meaning. Explore 11 techniques, each with examples you can use in your own writing.</p>
      <section class="card fig-finder">
        <h2>✍️ What are you writing about?</h2>
        <p class="muted small" style="margin-top:0">Choose a theme to see examples of every technique that would fit your writing.</p>
        <div class="chips">${themeChips(Object.keys(F.THEMES))}</div>
        <input type="search" id="fig-search" placeholder="🔎 Search the examples, e.g. moon, rain, dragon…" value="${esc(figSearch)}" aria-label="Search the examples">
      </section>
      ${filtering ? results : `
        <div class="fig-devices">
          ${F.DEVICES.map((d) => `
            <a class="fig-device" href="#/figurative/${d.id}" style="${figStyle(d)}">
              <span class="fig-emoji">${Icons.svg(FIG_ICON[d.id] || 'pen-tool')}</span>
              <strong>${esc(d.name)}</strong>
              <span class="fig-short">${esc(d.short)}</span>
              <span class="fig-eg">“${esc(F.plain(d.examples[0].t))}”</span>
              <span class="go">${d.examples.length} examples →</span>
            </a>`).join('')}
        </div>`}`;
    wireFigCommon(renderFigHome);
    const s = $('#fig-search');
    s.oninput = () => {
      figSearch = s.value;
      const pos = s.selectionStart;
      renderFigHome();
      const s2 = $('#fig-search'); s2.focus(); s2.setSelectionRange(pos, pos);
    };
    const clear = $('#fig-clear');
    if (clear) clear.onclick = () => { figTheme = ''; figSearch = ''; renderFigHome(); };
  }

  function renderFigDevice(d) {
    const F = window.Figurative;
    const idx = F.DEVICES.indexOf(d);
    const prev = F.DEVICES[(idx - 1 + F.DEVICES.length) % F.DEVICES.length];
    const next = F.DEVICES[(idx + 1) % F.DEVICES.length];
    const themes = Object.keys(F.THEMES).filter((t) => d.examples.some((e) => e.tags.includes(t)));
    if (figTheme && !themes.includes(figTheme)) figTheme = '';
    const list = d.examples.filter((e) => !figTheme || e.tags.includes(figTheme));
    if (figPrompt[d.id] == null) figPrompt[d.id] = 0;
    const prompt = d.prompts[figPrompt[d.id] % d.prompts.length];
    const canCheck = F.check(d.id, 'test') !== null;
    document.title = `${d.name} · Figurative Language`;

    app.innerHTML = `
      <nav class="fig-nav" aria-label="Techniques">
        <a class="fig-back" href="#/figurative">← All techniques</a>
        <div class="fig-pills">${F.DEVICES.map((x) => `<a class="fig-pill ${x === d ? 'on' : ''}" href="#/figurative/${x.id}" style="${figStyle(x)}">${x.emoji} ${esc(x.name)}</a>`).join('')}</div>
      </nav>
      <div class="fig-hero" style="${figStyle(d)}">
        <span class="fig-emoji big">${Icons.svg(FIG_ICON[d.id] || 'pen-tool')}</span>
        <div>
          <p class="crumbs"><a href="#/figurative">Figurative Language</a></p>
          <h1>${esc(d.name)}</h1>
          <p class="fig-short">${esc(d.short)}</p>
        </div>
        <button class="btn small" id="fig-hear-def">🔊 Hear it</button>
      </div>
      <div class="fig-learn">
        <section class="card fig-what" style="${figStyle(d)}">
          <h2>📘 What is it?</h2>
          <p>${d.what}</p>
          <h3>🔍 How to spot it</h3>
          <p>${esc(d.spot)}</p>
          <h3>🛠️ How to write your own</h3>
          <ul>${d.recipe.map((r) => `<li>${r}</li>`).join('')}</ul>
          <h3>💡 Why writers use it</h3>
          <p>${esc(d.why)}</p>
        </section>
        <section class="card fig-try" style="${figStyle(d)}">
          <h2>✍️ Try it yourself</h2>
          <p class="fig-prompt"><strong>Challenge:</strong> <span id="fig-prompt-text">${esc(prompt)}</span>
            <button class="btn small ghost" id="fig-new-prompt">🔄 New idea</button></p>
          <textarea id="fig-own" rows="3" placeholder="Write your own ${esc(d.name.toLowerCase())} here…" spellcheck="true"></textarea>
          <div class="input-actions">
            ${canCheck ? '<button class="btn primary" id="fig-check">✅ Check it</button>' : ''}
            <button class="btn" id="fig-hear-own">🔊 Hear it</button>
            <button class="btn" id="fig-save-own">📓 Save to my notebook</button>
          </div>
          <div id="fig-feedback" aria-live="polite">${canCheck ? '' : `<p class="small muted">Read it aloud to a partner. Can they spot the ${esc(d.name.toLowerCase())}?</p>`}</div>
        </section>
      </div>
      <div class="fig-results-head">
        <h2>📚 ${list.length} example${list.length === 1 ? '' : 's'}${figTheme ? ` for ${esc(F.THEMES[figTheme])}` : ''}</h2>
      </div>
      <div class="chips fig-theme-row">${themeChips(themes)}</div>
      <div class="fig-grid">${list.map((e) => figExampleHtml(d, e)).join('')}</div>
      <nav class="fig-prevnext">
        <a class="btn" href="#/figurative/${prev.id}">← ${prev.emoji} ${esc(prev.name)}</a>
        <a class="btn" href="#/figurative/${next.id}">${next.emoji} ${esc(next.name)} →</a>
      </nav>`;

    wireFigCommon(() => renderFigDevice(d));
    $('#fig-hear-def').onclick = () => speak(`${d.name}. ${$('.fig-what p').textContent}`);
    $('#fig-new-prompt').onclick = () => {
      figPrompt[d.id] = (figPrompt[d.id] + 1) % d.prompts.length;
      $('#fig-prompt-text').textContent = d.prompts[figPrompt[d.id]];
    };
    const own = $('#fig-own');
    const fb = $('#fig-feedback');
    const chk = $('#fig-check');
    if (chk) {
      chk.onclick = () => {
        const v = own.value.trim();
        if (!v) { toast('Write your own example first!'); own.focus(); return; }
        const r = F.check(d.id, v);
        fb.innerHTML = `<div class="feedback ${r.ok ? 'good' : 'try'}">${r.ok ? '🎉' : '🤔'} ${esc(r.message)}</div>`;
      };
    }
    $('#fig-hear-own').onclick = () => { if (own.value.trim()) speak(own.value.trim()); else toast('Write your own example first!'); };
    $('#fig-save-own').onclick = () => {
      const v = own.value.trim();
      if (!v) { toast('Write your own example first!'); own.focus(); return; }
      bank.add({ word: v, cls: 'figurative', kind: 'sentence', sub: `${d.name} (my own)`, definition: '', example: '', sentence: '', synonyms: [] });
      toast('📓 Your example has been saved to your notebook');
    };
  }

  // ================================================================ ALAN PEAT SENTENCES
  let peatSet = '';
  // students' Alan Peat sentences are kept in their notebook
  const peatStore = {
    all() {
      const out = {};
      bank.all().filter((e) => e.cls === 'peat' && e.peatId).forEach((e) => {
        (out[e.peatId] = out[e.peatId] || []).push({ text: e.word, added: e.added });
      });
      return out;
    },
    list(id) { return this.all()[id] || []; },
    add(id, text) {
      const t = window.Peat.TYPES.find((x) => x.id === id);
      bank.add({ word: text, cls: 'peat', kind: 'sentence', sub: t ? t.name : 'Alan Peat sentence', peatId: id, definition: '', example: '', sentence: '', synonyms: [] });
    },
    remove(id, index) {
      const item = this.list(id)[index];
      if (item) bank.remove(item.text, 'peat');
    },
    count() { return Object.values(this.all()).reduce((n, l) => n + l.length, 0); },
  };
  const peatStyle = (t) => { const s = window.Peat.SETS[t.set]; return `--pc:${s.colour};--ps:${s.soft}`; };

  function peatExampleHtml(t, e) {
    const P = window.Peat;
    const ex = P.example(e);
    const text = P.parts(ex.t).map((p) => (p.mark ? `<mark>${esc(p.text)}</mark>` : esc(p.text))).join('');
    return `<li><span>${text}${ex.note ? ` <span class="peat-note">(${esc(ex.note)})</span>` : ''}</span>
      <button class="icon-btn" data-say="${esc(P.plain(ex))}" aria-label="Hear it">🔊</button></li>`;
  }

  function renderPeat(arg) {
    document.title = 'Alan Peat Sentences · WordWise';
    app.onclick = (ev) => {
      const say = ev.target.closest('[data-say]');
      if (say) speak(say.dataset.say);
    };
    if (arg === 'mine') { renderPeatMine(); return; }
    const t = arg && window.Peat.TYPES.find((x) => x.id === arg);
    if (t) renderPeatType(t); else renderPeatHome();
  }

  function renderPeatHome() {
    const P = window.Peat;
    const mine = peatStore.all();
    const total = peatStore.count();
    const list = P.TYPES.filter((t) => !peatSet || t.set === peatSet);
    app.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Alan Peat Sentences</h1>
        </div>
        <a class="btn" href="#/peat/mine">📒 My sentence collection${total ? ` (${total})` : ''}</a>
      </div>
      <p class="lead">${P.TYPES.length} sentence types to make your writing more varied and interesting. Open one to see how it works, read the examples, then write and save your own.</p>
      <div class="chips peat-sets" role="group" aria-label="Colour sets">
        <button class="chip ${!peatSet ? 'on' : ''}" data-set="">All sentence types</button>
        ${Object.keys(P.SETS).map((k) => `<button class="chip peat-set-chip ${peatSet === k ? 'on' : ''}" data-set="${k}" style="--pc:${P.SETS[k].colour};--ps:${P.SETS[k].soft}"><span class="peat-dot"></span>${esc(P.SETS[k].label)}<span class="peat-set-blurb">: ${esc(P.SETS[k].blurb)}</span></button>`).join('')}
      </div>
      <div class="peat-grid">
        ${list.map((t) => {
          const n = (mine[t.id] || []).length;
          return `<a class="peat-card" href="#/peat/${t.id}" style="${peatStyle(t)}">
            <span class="peat-set-label">${esc(P.SETS[t.set].label)}</span>
            <strong>${esc(t.name)}</strong>
            <span class="peat-plain">${esc(t.plain)}</span>
            <span class="peat-formula">${t.formula}</span>
            <span class="peat-eg">${esc(P.plain(t.examples[0]))}</span>
            <span class="peat-mine">${n ? `✏️ ${n} of my own` : 'Write your own →'}</span>
          </a>`;
        }).join('')}
      </div>`;
    $$('[data-set]').forEach((b) => { b.onclick = () => { peatSet = b.dataset.set; renderPeatHome(); }; });
  }

  function peatChecklist(t, text) {
    const res = window.Peat.check(t, text, window.Grammar);
    return res.map((r) => `<li class="${r.ok === null ? 'self' : r.ok ? 'ok' : 'no'}">
      <span class="tick" aria-hidden="true">${r.ok === null ? '👀' : r.ok ? '✓' : '○'}</span>${esc(r.text)}${r.ok === null ? ' <em class="muted">(check this yourself)</em>' : ''}</li>`).join('');
  }

  function renderPeatType(t) {
    const P = window.Peat;
    const set = P.SETS[t.set];
    const idx = P.TYPES.indexOf(t);
    const prev = P.TYPES[(idx - 1 + P.TYPES.length) % P.TYPES.length];
    const next = P.TYPES[(idx + 1) % P.TYPES.length];
    const mine = peatStore.list(t.id);
    document.title = `${t.name} · Alan Peat Sentences`;
    app.innerHTML = `
      <nav class="fig-nav">
        <a class="fig-back" href="#/peat">← All sentence types</a>
        <a class="fig-back" href="#/peat/mine">📒 My sentence collection</a>
      </nav>
      <div class="peat-hero" style="${peatStyle(t)}">
        <span class="peat-set-label">${esc(set.label)}: ${esc(set.blurb)} · ${idx + 1} of ${P.TYPES.length}</span>
        <h1>${esc(t.name)}</h1>
        <p class="peat-plain big">${esc(t.plain)}</p>
        <p class="peat-formula big">${t.formula}</p>
      </div>
      <div class="fig-learn">
        <section class="card peat-learn" style="${peatStyle(t)}">
          <h2>📘 What is it?</h2>
          <p>${t.what}</p>
          <h3>🧱 Building blocks</h3>
          <div class="peat-parts">${t.parts.map((p) => `<span class="peat-part">${esc(p)}</span>`).join('<span class="peat-arrow" aria-hidden="true">→</span>')}</div>
          <h3>📌 Examples</h3>
          <ul class="examples peat-examples">${t.examples.map((e) => peatExampleHtml(t, e)).join('')}</ul>
          <p class="tip">💡 <strong>Top tip:</strong> ${esc(t.tip)}</p>
        </section>
        <section class="card peat-try" style="${peatStyle(t)}">
          <h2>✍️ Your turn</h2>
          <p style="margin-top:0">Write your own <strong>${esc(t.name.replace(/ sentences?$/i, ''))}</strong> sentence. The checklist ticks off each part as you write!</p>
          <textarea id="peat-own" rows="4" placeholder="Write your sentence here…" spellcheck="true"></textarea>
          <ul class="peat-check" id="peat-check" aria-live="polite">${peatChecklist(t, '')}</ul>
          <div class="input-actions">
            <button class="btn primary" id="peat-add">➕ Add to my examples</button>
            <button class="btn" id="peat-hear">🔊 Hear it</button>
          </div>
        </section>
      </div>
      <section class="card peat-mine-list" style="${peatStyle(t)}">
        <h2>📒 My examples <span class="muted small" style="font-weight:400">(${mine.length}) · also saved in <a href="#/notebook/sentences">your notebook</a></span></h2>
        ${mine.length ? `<ul class="examples">${mine.map((m, i) => `
          <li><span>${esc(m.text)}</span>
            <span class="peat-mine-actions">
              <button class="icon-btn" data-say="${esc(m.text)}" aria-label="Hear it">🔊</button>
              <button class="icon-btn" data-peat-remove="${i}" aria-label="Remove this example">🗑️</button>
            </span></li>`).join('')}</ul>`
        : '<p class="muted" style="margin:0">You haven’t added any examples yet. Write one above and press <strong>➕ Add to my examples</strong>.</p>'}
      </section>
      <nav class="fig-prevnext">
        <a class="btn" href="#/peat/${prev.id}">← ${esc(prev.name)}</a>
        <a class="btn" href="#/peat/${next.id}">${esc(next.name)} →</a>
      </nav>`;

    const ta = $('#peat-own');
    const list = $('#peat-check');
    ta.addEventListener('input', () => { list.innerHTML = peatChecklist(t, ta.value); });
    $('#peat-hear').onclick = () => { if (ta.value.trim()) speak(ta.value.trim()); else toast('Write your sentence first!'); };
    $('#peat-add').onclick = () => {
      const v = ta.value.trim().replace(/\s+/g, ' ');
      if (!v) { toast('Write your sentence first!'); ta.focus(); return; }
      const res = P.check(t, v, window.Grammar);
      const missing = res.filter((r) => r.ok === false).length;
      if (missing && !confirm(`${missing} part${missing === 1 ? ' of the checklist is' : 's of the checklist are'} not ticked yet. Add it anyway?`)) return;
      peatStore.add(t.id, v);
      toast(missing ? '📓 Added to your examples and your notebook' : '🎉 Added to your examples and your notebook.');
      renderPeatType(t);
    };
    $$('[data-peat-remove]').forEach((b) => {
      b.onclick = () => {
        if (!confirm('Remove this example?')) return;
        peatStore.remove(t.id, +b.dataset.peatRemove);
        renderPeatType(t);
      };
    });
  }

  function renderPeatMine() {
    const P = window.Peat;
    const all = peatStore.all();
    const types = P.TYPES.filter((t) => (all[t.id] || []).length);
    const total = peatStore.count();
    document.title = 'My sentence collection · Alan Peat Sentences';
    app.innerHTML = `
      <nav class="fig-nav"><a class="fig-back" href="#/peat">← All sentence types</a></nav>
      <div class="page-head">
        <div>
          <p class="crumbs"><a href="#/peat">Alan Peat Sentences</a></p>
          <h1>My sentence collection</h1>
        </div>
        ${total ? `<div class="no-print" style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn small" id="peat-copy">📋 Copy all</button>
          <button class="btn small" id="peat-print">🖨️ Print</button>
        </div>` : ''}
      </div>
      ${total ? `<p class="lead">You have written <strong>${total}</strong> sentence${total === 1 ? '' : 's'} using <strong>${types.length}</strong> of the ${P.TYPES.length} sentence types.${types.length < P.TYPES.length ? ' Can you try a new one?' : ' You’ve tried them all!'}</p>
        <div class="peat-progress" aria-hidden="true">${P.TYPES.map((t) => `<a href="#/peat/${t.id}" class="${(all[t.id] || []).length ? 'done' : ''}" style="${peatStyle(t)}" title="${esc(t.name)}"></a>`).join('')}</div>
        ${types.map((t) => `
          <section class="card peat-mine-list" style="${peatStyle(t)}">
            <h2><a href="#/peat/${t.id}">${esc(t.name)}</a> <span class="peat-set-label">${esc(P.SETS[t.set].label)}</span></h2>
            <ul class="examples">${all[t.id].map((m) => `<li><span>${esc(m.text)}</span><button class="icon-btn" data-say="${esc(m.text)}" aria-label="Hear it">🔊</button></li>`).join('')}</ul>
          </section>`).join('')}`
      : `<div class="card empty">
          <div class="big" aria-hidden="true">📒</div>
          <h2>Your collection is empty</h2>
          <p class="muted">Open a sentence type, write your own example and press <strong>➕ Add to my examples</strong>. It will appear here.</p>
          <a class="btn primary" href="#/peat">🧱 Choose a sentence type</a>
        </div>`}
      <p class="small muted" style="margin-top:24px">Your sentences are saved on this device, in this browser.</p>`;
    if (total) {
      $('#peat-print').onclick = () => window.print();
      $('#peat-copy').onclick = (e) => copyText(types.map((t) => `${t.name}\n` + all[t.id].map((m) => `• ${m.text}`).join('\n')).join('\n\n'), e.currentTarget);
    }
  }

  // ================================================================ SENTENCE BUILDER
  // Year groups → units → Build (choose a word for each coloured, shaped slot) and Spot it (match each part to the key).
  const SB = window.SentenceBuilder;
  const SB_COLOUR = { noun: 'noun', propernoun: 'propernoun', pronoun: 'pronoun', determiner: 'determiner', adjective: 'adjective', verb: 'verb',
    adverb: 'adverb', preposition: 'preposition', conjunction: 'conjunction', interjection: 'interjection', main: 'main', sub: 'sub', punct: 'punct',
    rel: 'rel', paren: 'paren', speech: 'speech', report: 'report', contract: 'contract', stage: 'stage' };
  const sb = { key: '', pattern: 0, chosen: [], feedback: null, spot: null, celebrated: false, change: { i: 0, chosen: [], feedback: null, order: null } };

  // one tile in the shape and colour of its part
  function sbTile(part, w, o) {
    o = o || {};
    const P = SB.PARTS[part] || SB.PARTS.noun;
    const tag = o.tag || 'span';
    const cls = ['sb-tile', 'sh-' + P.shape, 'p-' + (SB_COLOUR[P.colour] || P.colour)];
    if (o.cls) cls.push(o.cls);
    if (o.emoji) cls.push('has-emo');
    if (part === 'punct') cls.push('is-punct');
    return `<${tag} class="${cls.join(' ')}" ${o.attrs || ''}>${o.emoji ? `<span class="sb-emo" aria-hidden="true">${o.emoji}</span>` : ''}<span class="sb-w">${esc(w)}</span></${tag}>`;
  }
  function sbMini(part) {
    const P = SB.PARTS[part];
    return `<span class="sb-tile sb-mini sh-${P.shape} p-${SB_COLOUR[P.colour] || P.colour}" aria-hidden="true"></span>`;
  }
  function sbLabel(part, w, text) {
    return `<span class="sb-lab">${sbMini(part)}${esc(text || SB.label(part, w))}</span>`;
  }
  function sbCell(part, w, o) {
    o = o || {};
    return `<span class="sb-cell ${o.cellCls || ''}">${o.marker ? '<span class="sb-marker" aria-hidden="true">▼</span>' : ''}${sbTile(part, w, o)}${o.noLabel ? '' : sbLabel(part, w, o.labelText)}${o.full ? `<span class="sb-full">= ${esc(o.full)}</span>` : ''}</span>`;
  }
  function sbRow(pairs) {
    return `<div class="sb-row">${pairs.map(([w, p]) => sbCell(p, w)).join('')}</div>`;
  }

  function renderBuilder(arg) {
    const [yearId, unitId, mode] = (arg || '').split('/');
    if (!yearId) return renderBuilderHome();
    const year = SB.YEARS.find((y) => y.id === yearId);
    if (!year) { location.replace('#/builder'); return; }
    if (!year.units) return renderBuilderHome(year);
    if (!unitId) return renderBuilderYear(year);
    const unit = SB.unit(yearId, unitId);
    if (!unit) { location.replace('#/builder/' + yearId); return; }
    renderBuilderUnit(year, unit, mode === 'spot' ? 'spot' : mode === 'change' && unit.changes ? 'change' : 'build');
  }

  function sbKeyHtml() {
    return SB.KEY_GROUPS.map(([g, title, blurb]) => `
      <section class="sb-key-group">
        <h3>${esc(title)}</h3>
        <p class="muted small">${esc(blurb)}</p>
        <div class="sb-key-grid">
          ${Object.entries(SB.PARTS).filter(([, P]) => P.group === g).map(([k, P]) => `
            <button class="sb-key-item" data-part="${k}" aria-label="${esc(P.name)}: ${esc(P.kid)}. Tap to find out more.">
              ${sbTile(k, k === 'punct' ? '.' : P.name)}
              <span class="sb-key-kid">${esc(P.shapeName)} · “${esc(P.kid)}”</span>
            </button>`).join('')}
        </div>
      </section>`).join('');
  }
  function wireKey(el) {
    $$('[data-part]', el).forEach((b) => { b.onclick = () => openPartCard(b.dataset.part); });
  }
  function openPartCard(part) {
    const P = SB.PARTS[part];
    openModal(`
      <div class="modal-head">
        <div><h2 id="modal-title">${esc(cap(P.name))}</h2><span class="badge c-other">“${esc(P.kid)}”</span></div>
        <button class="close" data-close aria-label="Close">×</button>
      </div>
      <div class="modal-body">
        <div class="sb-card-tile">${sbTile(part, part === 'punct' ? '. ? ! ,' : P.name)}</div>
        <section><h3>📘 What is it?</h3><p style="margin:0">${esc(P.explain)}</p></section>
        <section><h3>🔷 Its shape</h3><p style="margin:0"><strong>${esc(cap(P.shapeName))}.</strong> ${esc(P.shapeWhy)}</p></section>
        <section><h3>📌 Example</h3>${sbRow(P.example)}</section>
        <section class="note">🧪 <strong>Test it:</strong> ${esc(P.test)}</section>
      </div>
      <div class="modal-foot"><button class="btn wide" id="hear">🔊 Hear the example</button></div>`, 'other');
    $('#hear', modalRoot).onclick = () => speak(SB.text(P.example.map(([w]) => ({ w }))));
  }
  function openKeyModal() {
    const m = openModal(`
      <div class="modal-head"><div><h2 id="modal-title">🔑 Colour, shape and label key</h2></div><button class="close" data-close aria-label="Close">×</button></div>
      <div class="modal-body sb-key-modal">${sbKeyHtml()}</div>`, 'other');
    m.classList.add('wide-modal');
    $$('[data-part]', m).forEach((b) => { b.onclick = () => { closeModal(); openPartCard(b.dataset.part); }; });
  }

  function renderBuilderHome(soon) {
    document.title = 'Sentence Builder · WordWise';
    app.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Sentence Builder</h1>
        </div>
      </div>
      <p class="lead">Build sentences one part at a time, then spot the parts in a sentence. Every part of a sentence has its own colour, shape and label.</p>
      <h2 class="sb-h2">Choose a year group</h2>
      <div class="sb-years">
        ${SB.YEARS.map((y) => y.units
          ? `<a class="sb-year ready" href="#/builder/${y.id}"><span class="sb-year-ico" aria-hidden="true">${y.icon}</span><strong>${esc(y.name)}</strong><span class="sb-year-n">${y.units.length} sentence skill${y.units.length === 1 ? '' : 's'}</span></a>`
          : `<button class="sb-year" data-soon="${esc(y.name)}"><span class="sb-year-ico" aria-hidden="true">${y.icon}</span><strong>${esc(y.name)}</strong><span class="sb-year-n">Coming soon</span></button>`).join('')}
      </div>
      <section class="card sb-key" aria-labelledby="key-h">
        <h2 id="key-h">🔑 Colour, shape and label key</h2>
        <p style="margin-top:0">Each part of a sentence keeps the same colour, shape and label in every year group, so colour is never the only clue. Tap any part to find out what it means.</p>
        ${sbKeyHtml()}
      </section>`;
    $$('[data-soon]').forEach((b) => { b.onclick = () => toast(`${b.dataset.soon} is coming soon. Years 1 to 6 are ready to use now!`); });
    wireKey(app);
    if (soon) toast(`${soon.name} is coming soon. Years 1 to 6 are ready to use now!`);
  }

  function renderBuilderYear(year) {
    document.title = `${year.name} · Sentence Builder · WordWise`;
    const isSpelling = (u) => SB.SPELLING.includes(u.id);
    const groups = [['Sentences and punctuation', year.units.filter((u) => !isSpelling(u))], ['Spelling patterns', year.units.filter(isSpelling)]].filter(([, l]) => l.length);
    const card = (u) => {
      const ex = SB.randomBuild(u.patterns[0], () => 0) || [];
      const p = u.patterns[0];
      return `<a class="card sb-unit" href="#/builder/${year.id}/${u.id}">
        ${u.codes ? `<span class="sb-code">${esc(u.codes)}</span>` : ''}
        <h2>${esc(u.title)}</h2>
        <div class="sb-unit-ex" aria-hidden="true">${ex.map((c, i) => sbTile(SB.partOf(p.slots[i], c), c.w, { cls: 'sb-small' })).join('')}</div>
        <span class="go">${u.changes ? 'Build, spot and change →' : 'Build and spot →'}</span>
      </a>`;
    };
    app.innerHTML = `
      <div class="page-head">
        <div>
          <p class="crumbs"><a href="#/builder">Sentence Builder</a></p>
          <h1>${esc(year.name)}</h1>
        </div>
        <button class="btn small" id="sb-key">🔑 Key</button>
      </div>
      <p class="lead">Choose a sentence skill. In each one you can <strong>build</strong> sentences and <strong>spot</strong> the parts.</p>
      ${groups.map(([name, units]) => `${groups.length > 1 ? `<h2 class="sb-h2">${name}</h2>` : ''}<div class="sb-units">${units.map(card).join('')}</div>`).join('')}`;
    $('#sb-key').onclick = openKeyModal;
  }

  function renderBuilderUnit(year, unit, mode) {
    const key = year.id + '/' + unit.id;
    if (sb.key !== key) { sb.key = key; sb.pattern = 0; sb.chosen = []; sb.feedback = null; sb.spot = null; sb.change = { i: 0, chosen: [], feedback: null, order: null }; sb.matWords = {}; sb.gauge = null; sb.gaugeShown = null; }
    document.title = `${unit.short} · ${year.name} · Sentence Builder`;
    app.innerHTML = `
      <div class="page-head">
        <div>
          <p class="crumbs"><a href="#/builder">Sentence Builder</a><span aria-hidden="true">›</span><a href="#/builder/${year.id}">${esc(year.name)}</a></p>
          <h1>${esc(unit.title)}</h1>
          ${unit.codes ? `<p class="sb-codes">Curriculum objective: <strong>${esc(unit.codes)}</strong></p>` : ''}
          ${progressionHtml(year, unit)}
        </div>
        <button class="btn small" id="sb-key">🔑 Key</button>
      </div>
      <details class="card sb-teach">
        <summary>📘 Teach me: what do I need to know?</summary>
        <ul>${unit.teach.map((t) => `<li>${t}</li>`).join('')}</ul>
      </details>
      ${unitMats(unit).length > 1 && unitMats(unit).every((key) => SB.MATS[key].poster) ? '<div class="sb-posters">' : '<div>'}${unitMats(unit).map((key) => `<section class="card sb-mat ${SB.MATS[key].poster ? 'sb-poster' : ''}" aria-labelledby="mat-h-${key}" ${SB.MATS[key].poster ? `style="--mc:${SB.MATS[key].colour};--ms:${SB.MATS[key].soft}"` : ''}>
        <h2 id="mat-h-${key}">${esc(SB.MATS[key].title)}</h2>
        <p class="muted" style="margin:0 0 10px">${esc(SB.MATS[key].intro)}</p>
        <div class="sb-mat-body" id="sb-mat-${key}"></div>
      </section>`).join('')}</div>
      ${unit.gauge === 'modal' ? `<section class="card sb-gauge" aria-labelledby="gauge-h">
        <h2 id="gauge-h">🎚️ How strong is the modal verb?</h2>
        <p class="muted" style="margin:0 0 6px">From weakest (might) to strongest (have to). Tap a modal verb to find out more.</p>
        <div id="sb-gauge"></div>
      </section>` : ''}
      <div class="lu-modes sb-modes ${unit.changes ? 'three' : ''}" role="tablist" aria-label="Build, spot or change">
        <button role="tab" aria-selected="${mode === 'build'}" data-sbmode="build">🧱 Build it<span class="lu-count">Make a sentence</span></button>
        <button role="tab" aria-selected="${mode === 'spot'}" data-sbmode="spot">🔍 Spot it<span class="lu-count">Match the parts</span></button>
        ${unit.changes ? `<button role="tab" aria-selected="${mode === 'change'}" data-sbmode="change">🔄 Change it<span class="lu-count">Rewrite a sentence</span></button>` : ''}
      </div>
      <div id="sb-body"></div>`;
    $('#sb-key').onclick = openKeyModal;
    $$('[data-sbmode]').forEach((b) => {
      b.onclick = () => { location.hash = `#/builder/${year.id}/${unit.id}${b.dataset.sbmode === 'build' ? '' : '/' + b.dataset.sbmode}`; };
    });
    if (unit.gauge === 'modal') drawGauge(sb.gauge || null);
    unitMats(unit).forEach((key) => drawMat(year, unit, key, (sb.matWords || {})[key] || null));
    if (mode === 'spot') renderSpot(year, unit);
    else if (mode === 'change') renderChange(year, unit);
    else renderBuild(year, unit);
  }

  // ---------------------------------------------------------- Build it
  function renderBuild(year, unit, ctx) {
    // ctx is set for Change it: { p, st: {chosen, feedback}, rerender, intro, done, order }
    const st = ctx ? ctx.st : sb;
    const p = ctx ? ctx.p : unit.patterns[sb.pattern] || unit.patterns[0];
    const chosen = st.chosen;
    const cur = chosen.length;
    const done = cur >= p.slots.length;
    const body = $('#sb-body');

    // the frame: one cell per slot, with brackets under phrases
    const cells = p.slots.map((slot, i) => {
      const c = chosen[i];
      if (c) return sbCell(SB.partOf(slot, c), c.w, { tag: 'button', full: c.full, emoji: c.own ? '✍️' : c.emoji, attrs: `data-slot="${i}" aria-label="${esc(c.w)} (${esc(SB.label(SB.partOf(slot, c), c.w))}). Tap to change."` });
      const lab = slot.label || SB.label(slot.part);
      const marks = Array.from(new Set(slot.opts.filter((op) => SB.partOf(slot, op) === 'punct').map((op) => op.w))).slice(0, 3);
      const inside = slot.part === 'punct' ? (marks.length ? marks.join(' ') : '. ? !') : lab;
      return sbCell(slot.part, inside, { cls: 'sb-empty' + (i === cur ? ' sb-cur' : ''), marker: i === cur, labelText: lab, cellCls: i === cur ? 'is-cur' : '' });
    });
    let frame = '';
    for (let i = 0; i < cells.length; i++) {
      const br = (p.brackets || []).find((b) => b.from === i);
      if (br) {
        frame += `<span class="sb-group">${cells.slice(br.from, br.to + 1).join('')}<span class="sb-group-lab">${esc(br.label)}</span></span>`;
        i = br.to;
      } else frame += cells[i];
    }

    let choose = '';
    if (!done) {
      const slot = p.slots[cur];
      const { shown: shown0, hidden } = SB.options(p, cur, chosen);
      // students can type their own words for any slot except punctuation (not in Change it, where the answer is set)
      var canOwn = !ctx && slot.part !== 'punct' && slot.opts.length > 1;
      const shown = ctx && ctx.order ? ctx.order(shown0, cur) : shown0;
      const lab = slot.label || SB.label(slot.part);
      choose = `
        <div class="sb-choose">
          <h3>${esc(chooseLine(lab === 'punctuation' ? 'punctuation mark' : lab))} ${hidden && !ctx ? `<span class="sb-hidden">${hidden} hidden because they don’t fit with what you have chosen</span>` : ''}</h3>
          <div class="sb-opts">${shown.map((op) => sbTile(SB.partOf(slot, op), op.w, { tag: 'button', emoji: op.emoji, attrs: `data-opt="${esc(op.w)}"` })).join('')}</div>
          ${canOwn ? `
          <div class="sb-own">
            ${st.ownOpen ? `
              <label for="sb-own-in" class="sb-own-label">✍️ Write your own ${esc(lab === 'punctuation' ? 'punctuation mark' : lab)}:</label>
              <div class="sb-own-row">
                <input type="text" id="sb-own-in" value="${esc(st.ownText || '')}" autocomplete="off" spellcheck="true" placeholder="Type it here…">
                <button class="btn small primary" id="sb-own-check">✅ Check it</button>
                <button class="btn small ghost" id="sb-own-close">✕</button>
              </div>
              ${st.ownPending ? `<button class="btn small" id="sb-own-anyway">Use ‘${esc(st.ownPending)}’ anyway</button>` : ''}`
            : '<button class="btn small" id="sb-own-open">✍️ Write your own</button>'}
          </div>` : ''}
        </div>`;
    }
    const fb = st.feedback ? `<div class="sb-feedback ${st.feedback.good ? 'good' : 'bad'}" role="status">${st.feedback.good ? '💡' : '🤔'} ${esc(st.feedback.msg)}</div>` : '<div class="sb-feedback-space"></div>';
    const txt = SB.text(chosen, p);
    const inFull = chosen.some((c) => c && c.full) ? `<p class="sb-infull"><span class="sb-infull-lab">✨ In full:</span> ${fullHtml(chosen, p)}</p>` : '';

    body.innerHTML = `
      ${ctx ? ctx.intro : ''}
      ${!ctx && unit.patterns.length > 1 ? `<div class="sb-patterns" role="group" aria-label="Type of sentence">${unit.patterns.map((q, i) => `<button class="chip ${i === sb.pattern ? 'on' : ''}" aria-pressed="${i === sb.pattern}" data-pat="${i}">${esc(q.name)}</button>`).join('')}</div>` : ''}
      ${ctx ? '' : `<p class="sb-blurb">${esc(p.blurb)}</p>`}
      <div class="card sb-build">
        <div class="sb-frame">${frame}</div>
        <p class="sb-sofar" aria-live="polite">${chosen.length ? esc(txt) : ''}${done ? '' : ' <span class="sb-dots">……</span>'}</p>
        ${inFull}
      </div>
      ${fb}
      ${done ? (ctx ? ctx.done(txt) : `
        <div class="card sb-done">
          <p class="sb-done-big">🎉 Well built!</p>
          <p class="sb-done-sent">${esc(txt)}</p>
          ${inFull}
          <p class="muted" style="margin:0 0 14px">${esc(p.blurb)}</p>
          <div class="sb-actions">
            <button class="btn primary" id="sb-hear">🔊 Hear it</button>
            ${bankButton({ word: txt, cls: 'builder', kind: 'sentence', sub: `Sentence Builder · ${year.name} · ${unit.short}`, definition: '', example: '', sentence: '', synonyms: [] })}
            <button class="btn" id="sb-tospot">🔍 Spot the parts in this sentence</button>
            <button class="btn ghost" id="sb-again">🧱 Build another</button>
          </div>
        </div>`) : choose}
      <div class="sb-actions sb-tools">
        ${!done && chosen.length ? '<button class="btn small ghost" id="sb-hear">🔊 Hear it</button>' : ''}
        ${chosen.length ? '<button class="btn small ghost" id="sb-back">↶ Back one</button>' : ''}
        ${!done && !ctx ? '<button class="btn small ghost" id="sb-surprise">🎲 Surprise me</button>' : ''}
        ${chosen.length ? '<button class="btn small ghost" id="sb-reset">↺ Start again</button>' : ''}
      </div>`;

    const rerender = ctx ? ctx.rerender : () => renderBuild(year, unit);
    if (unit.gauge === 'modal') {
      const m = chosen.find((c) => c && SB.partOf(p.slots[chosen.indexOf(c)], c) === 'modal');
      const word = m ? m.w.toLowerCase().replace(/ have$/, '') : null;
      if (word && word !== sb.gaugeShown) drawGauge(word, true);
    }
    const on0 = (id, fn) => { const el = $('#' + id, body); if (el) el.onclick = fn; };
    $$('[data-pat]', body).forEach((b) => { b.onclick = () => { sb.pattern = +b.dataset.pat; sb.chosen = []; sb.feedback = null; rerender(); }; });
    const pickOpt = (op, fromOwn) => {
        const why = SB.problem(p, cur, op, chosen);
        if (why) {
          st.feedback = { good: false, msg: why };
          rerender();
          const again = $(`[data-opt="${CSS.escape(op.w)}"]`, body);
          if (again && !fromOwn) { again.classList.add('sb-shake'); again.focus(); }
          return;
        }
        st.chosen = chosen.concat([op]);
        st.feedback = op.note ? { good: true, msg: op.note } : fromOwn || null;
        st.ownOpen = false; st.ownText = ''; st.ownPending = '';
        rerender();
        if (st.chosen.length >= p.slots.length) { celebrate(); speak(SB.text(st.chosen, p)); }
        const next = $('[data-opt]', body) || $('#sb-tospot', body);
        if (next) next.focus({ preventScroll: true });
    };
    $$('[data-opt]', body).forEach((b) => {
      b.onclick = () => pickOpt(p.slots[cur].opts.find((x) => x.w === b.dataset.opt));
    });
    // write your own
    const ownIn = $('#sb-own-in', body);
    const checkOwn = () => {
      const typed = ownIn.value.trim();
      st.ownText = ownIn.value;
      if (!typed) { ownIn.focus(); return; }
      // if it's one of the suggestions, use that (with all its rules)
      const same = p.slots[cur].opts.find((x) => x.w.toLowerCase() === typed.toLowerCase() && x.w === typed);
      if (same) { pickOpt(same, { good: true, msg: `That’s one of the suggestions. Great choice!` }); return; }
      const r = SB.checkOwn(p, cur, typed, chosen, window.Grammar);
      if (r.ok) { pickOpt(r.option, { good: true, msg: r.msg }); return; }
      st.feedback = { good: false, msg: r.msg };
      st.ownPending = typed;
      rerender();
      const again = $('#sb-own-in', body); if (again) { again.focus(); again.select(); }
    };
    on0('sb-own-open', () => { st.ownOpen = true; st.ownPending = ''; rerender(); const x = $('#sb-own-in', body); if (x) x.focus(); });
    on0('sb-own-close', () => { st.ownOpen = false; st.ownText = ''; st.ownPending = ''; rerender(); });
    on0('sb-own-check', checkOwn);
    on0('sb-own-anyway', () => {
      const w = st.ownPending;
      pickOpt({ w, own: true }, { good: true, msg: `‘${w}’ has been added. The checker wasn’t sure about it, so talk it through with your teacher.` });
    });
    if (ownIn) {
      ownIn.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); checkOwn(); } };
      ownIn.oninput = () => { st.ownText = ownIn.value; if (st.ownPending) { st.ownPending = ''; const a = $('#sb-own-anyway', body); if (a) a.remove(); } };
    }
    $$('[data-slot]', body).forEach((b) => { b.onclick = () => { st.chosen = chosen.slice(0, +b.dataset.slot); st.feedback = null; rerender(); }; });
    const on = (id, fn) => { const el = $('#' + id, body); if (el) el.onclick = fn; };
    on('sb-hear', () => speak(SB.text(st.chosen, p)));
    on('sb-back', () => { st.chosen = chosen.slice(0, -1); st.feedback = null; st.ownPending = ''; rerender(); });
    on('sb-reset', () => { st.chosen = []; st.feedback = null; rerender(); });
    on('sb-again', () => { sb.chosen = []; sb.feedback = null; rerender(); window.scrollTo(0, 0); });
    on('sb-surprise', () => {
      const rest = sbFinish(p, chosen);
      if (!rest) { toast('Nothing fits from here. Try going back one step.'); return; }
      sb.chosen = rest; sb.feedback = null; rerender(); celebrate(); speak(SB.text(sb.chosen, p));
    });
    on('sb-tospot', () => {
      sb.spot = sbSpotFrom(p, sb.chosen, year.id);
      location.hash = `#/builder/${year.id}/${unit.id}/spot`;
    });
  }

  // ---------------------------------------------------------- Change it (rewrite a given sentence)
  function renderChange(year, unit) {
    const c = sb.change;
    const list = unit.changes;
    if (!c.order || c.order.length !== list.length) {
      c.order = list.map((_, i) => i).sort(() => Math.random() - 0.5);
      c.i = 0; c.chosen = []; c.feedback = null;
    }
    const item = list[c.order[c.i]];
    // shuffle each slot's choices once, so the right answer isn't always first
    if (!item._shuffle) item._shuffle = item.slots.map((sl) => sl.opts.map((_, i) => i).sort(() => Math.random() - 0.5));
    const order = (shown, k) => item._shuffle[k].map((i) => item.slots[k].opts[i]).filter((op) => shown.includes(op));
    const n = c.i + 1;
    renderBuild(year, unit, {
      p: item, st: c, order,
      rerender: () => renderChange(year, unit),
      intro: `
        <div class="card sb-given">
          <p class="sb-task"><span class="sb-step">${n} of ${list.length}</span> ${esc(item.task)}</p>
          <p class="sb-given-text">${esc(item.given)}</p>
        </div>`,
      done: (txt) => `
        <div class="card sb-done">
          <p class="sb-done-big">🎉 Changed correctly.</p>
          <p class="muted" style="margin:0">Before: ${esc(item.given)}</p>
          <p class="sb-done-sent">${esc(txt)}</p>
          <div class="sb-actions">
            <button class="btn primary" id="sb-next-change">🔄 ${n < list.length ? 'Next sentence' : 'Start again'}</button>
            <button class="btn" id="sb-hear-change">🔊 Hear it</button>
          </div>
        </div>`,
    });
    const body = $('#sb-body');
    const next = $('#sb-next-change', body);
    if (next) next.onclick = () => { c.i++; c.chosen = []; c.feedback = null; if (c.i >= list.length) c.order = null; renderChange(year, unit); window.scrollTo(0, 0); };
    const hear = $('#sb-hear-change', body);
    if (hear) hear.onclick = () => speak(SB.text(c.chosen, item));
  }

  // the sentence with each contraction written in full; the letters that were missed out are highlighted
  function fullHtml(chosen, p) {
    const bits = [];
    const swapped = chosen.map((c) => {
      if (!(c && c.full)) return c;
      bits.push(SB.missing(c.w, c.full).map((x) => (x.gone ? `<mark>${esc(x.t)}</mark>` : esc(x.t))).join(''));
      return Object.assign({}, c, { w: `@@${bits.length - 1}@@` });
    });
    return esc(SB.text(swapped, p)).replace(/@@(\d+)@@/g, (m, n) => bits[+n]);
  }

  // ---------------------------------------------------------- the adverbials for cohesion word mat
  const unitMats = (unit) => unit.mats || (unit.mat ? [unit.mat] : []);
  // a punctuation poster: the rule, a dashed 'e.g.' box of examples, and buttons
  function drawPoster(year, unit, key, state) {
    const el = $('#sb-mat-' + key);
    const M = SB.MATS[key];
    let [n, dash] = String(state || '0|0').split('|').map(Number);
    if (!(n >= 0 && n < M.sets.length)) n = 0;
    dash = M.dash && dash === 1;
    sb.matWords = sb.matWords || {};
    sb.matWords[key] = `${n}|${dash ? 1 : 0}`;
    const piece = ([t, role]) => {
      if (role === 'mark') {
        const mark = dash ? '–' : t.trim();
        return `${dash ? ' ' : ''}<span class="poster-mark" style="color:${M.roles.mark}">${esc(mark)}</span> `;
      }
      return role ? `<span style="color:${M.roles[role]}">${esc(t)}</span>` : esc(t);
    };
    const plain = (line) => line.map(([t, role]) => (role === 'mark' && dash ? ' – ' : t)).join('');
    const lines = M.sets[n];
    const builds = M.builds.map(([label, id]) => [label, unit.patterns.findIndex((q) => q.id === id)]).filter(([, i]) => i >= 0);
    el.innerHTML = `
      <p class="poster-rule">${M.rule.map(([t, role]) => (role ? `<strong style="color:${M.roles[role]}">${esc(t)}</strong>` : esc(t))).join('')}</p>
      <div class="poster-eg" aria-live="polite">
        <p class="poster-eg-h">e.g. <span class="muted">${n + 1} of ${M.sets.length}</span></p>
        ${lines.map((line, i) => `<p class="poster-line"><span class="poster-tag">${esc(dash ? `${M.tags[i]} · with a dash` : M.tags[i])}</span><span class="poster-text">${line.map(piece).join('')}</span></p>`).join('')}
      </div>
      ${M.watch ? `<p class="poster-watch">⚠️ ${esc(M.watch)}</p>` : ''}
      <div class="sb-actions" style="justify-content:center">
        <button class="btn small" data-poster-next>🔁 Another example</button>
        <button class="btn small" data-poster-say>🔊 Hear it</button>
        ${M.dash ? `<button class="btn small" data-poster-dash aria-pressed="${dash}">${dash ? '↩️ Back to a colon' : '➖ Swap for a dash'}</button>` : ''}
        ${builds.map(([label, i]) => `<button class="btn small" data-mat-build="${i}">${esc(label)}</button>`).join('')}
      </div>`;
    $('[data-poster-next]', el).onclick = () => drawPoster(year, unit, key, `${(n + 1) % M.sets.length}|${dash ? 1 : 0}`);
    $('[data-poster-say]', el).onclick = () => speak(lines.map(plain).join(' '));
    const d = $('[data-poster-dash]', el);
    if (d) d.onclick = () => drawPoster(year, unit, key, `${n}|${dash ? 0 : 1}`);
    $$('[data-mat-build]', el).forEach((go) => { go.onclick = () => {
      sb.pattern = +go.dataset.matBuild; sb.chosen = []; sb.feedback = null;
      if (!/\/(spot|change)$/.test(location.hash)) { renderBuild(year, unit); } else location.hash = `#/builder/${year.id}/${unit.id}`;
      setTimeout(() => { const bb = $('.sb-build'); if (bb) bb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    }; });
  }

  // a tabbed poster: one type at a time, so it isn't overwhelming
  function drawTabs(year, unit, key, state) {
    const el = $('#sb-mat-' + key);
    const M = SB.MATS[key];
    let [tk, word] = String(state || '').split('|');
    const T = M.tabs.find((t) => t.key === tk) || M.tabs[0];
    if (!(word in T.words)) word = '';
    sb.matWords = sb.matWords || {};
    sb.matWords[key] = `${T.key}|${word}`;
    const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const bold = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    const chip = (w) => `<button class="mat-word pt-word ${w === word ? 'on' : ''}" data-pt-word="${esc(w)}" aria-pressed="${w === word}">${esc(w)}</button>`;
    const tab = (t) => `<button class="pt-tab ${t === T ? 'on' : ''}" data-pt-tab="${t.key}" aria-pressed="${t === T}" style="--mc:${t.colour};--ms:${t.soft}">${esc(t.name)}</button>`;
    let words = `<div class="mat-words pt-words">${Object.keys(T.words).map(chip).join('')}</div>`;
    if (T.groups) words = `<div class="pt-groups">${T.groups.map(([label, ws]) => `<div class="pt-group-box"><p class="pt-group-label">${esc(label)}</p><div class="mat-words pt-words">${ws.map(chip).join('')}</div></div>`).join('')}</div>`;
    let examples = T.examples ? `<div class="pt-egs">${T.examples.map((lines) => `<div class="pt-eg">${lines.map((l, i) => `<p>${i && lines.length > 1 ? '<span class="pt-arrow" aria-hidden="true">→ </span>' : ''}${bold(l)}</p>`).join('')}</div>`).join('')}</div>` : '';
    if (T.grid) {
      examples = `<table class="pt-grid"><thead><tr><th></th><th scope="col">Single noun</th><th scope="col">Plural noun</th></tr></thead><tbody>${T.grid.map((row, r) => `<tr><th scope="row">${r ? 'Noun is far away' : 'Noun is close'}</th>${row.map((w) => `<td class="${w === word ? 'on' : ''}"><span class="pt-emoji ${r ? 'far' : ''}" aria-hidden="true">${T.emoji[w]}</span> ${bold(T.words[w].replace(new RegExp(`\\b${w}\\b`), `**${w}**`))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }
    const noun = M.noun || 'pronoun';
    const buildLabel = T.buildLabel || `${T.name.toLowerCase()} ${noun}s`;
    let info = `<p class="mat-info-empty">${esc(M.tapText || 'Tap a pronoun to see it in a sentence.')}</p>`;
    const pi = T.build ? unit.patterns.findIndex((q) => q.id === T.build) : -1;
    if (!Object.keys(T.words).length) {
      words = '';
      info = `<div class="sb-actions" style="justify-content:center">
          <button class="btn small" data-mat-say>🔊 Hear the examples</button>
          ${pi >= 0 ? `<button class="btn small" data-mat-build="${pi}">🧱 Build ${esc(buildLabel)}</button>` : ''}
        </div>`;
    }
    if (word) {
      const ex = T.words[word];
      const m = new RegExp(`\\b${reEsc(word)}\\b`, word === 'I' ? '' : 'i').exec(ex);
      const html = m ? esc(ex.slice(0, m.index)) + `<mark style="--mc:${T.colour};--ms:${T.soft}">${esc(m[0])}</mark>` + esc(ex.slice(m.index + m[0].length)) : esc(ex);
      info = `
        <p class="mat-info-type" style="--mc:${T.colour}"><strong>${esc(word)}</strong>: ${esc(T.wordKind || `${/^[aeiou]/i.test(T.name) ? 'an' : 'a'} ${T.name.toLowerCase()} ${noun}`)}</p>
        <p class="mat-info-ex">${html}</p>
        <div class="sb-actions" style="justify-content:center">
          <button class="btn small" data-mat-say>🔊 Hear it</button>
          ${pi >= 0 ? `<button class="btn small" data-mat-build="${pi}">🧱 Build ${T.buildLabel ? '' : 'with '}${esc(buildLabel)}</button>` : ''}
        </div>`;
    }
    el.innerHTML = `
      <div class="pt-tabs">
        ${M.tabs.some((t) => t.focus) ? `<div class="pt-tabgroup"><span class="pt-tabgroup-label">⭐ ${esc(M.focusLabel || 'Year 5 focus')}</span>${M.tabs.filter((t) => t.focus).map(tab).join('')}</div>
        <div class="pt-tabgroup"><span class="pt-tabgroup-label">🔎 Explore more</span>${M.tabs.filter((t) => !t.focus).map(tab).join('')}</div>` : `<div class="pt-tabgroup">${M.tabs.map(tab).join('')}</div>`}
      </div>
      <div class="pt-panel" style="--mc:${T.colour};--ms:${T.soft}">
        <h3 class="pt-title">${esc(T.title || `${T.name} ${noun}s`)}</h3>
        <p class="pt-rule">${esc(T.rule)}</p>
        ${words}
        ${examples}
        ${T.note ? `<p class="pt-note">💡 ${esc(T.note)}</p>` : ''}
        <div class="mat-info" aria-live="polite">${info}</div>
      </div>`;
    $$('[data-pt-tab]', el).forEach((b) => { b.onclick = () => drawTabs(year, unit, key, `${b.dataset.ptTab}|`); });
    $$('[data-pt-word]', el).forEach((b) => { b.onclick = () => { drawTabs(year, unit, key, `${T.key}|${b.dataset.ptWord}`); const i = $('.mat-info', el); if (i && i.getBoundingClientRect().top > innerHeight - 120) i.scrollIntoView({ block: 'center', behavior: 'smooth' }); }; });
    const say = $('[data-mat-say]', el); if (say) say.onclick = () => speak(word ? T.words[word] : (T.examples || []).flat().join(' ').replace(/\*\*/g, '').replace(/→/g, ''));
    const go = $('[data-mat-build]', el);
    if (go) go.onclick = () => {
      sb.pattern = +go.dataset.matBuild; sb.chosen = []; sb.feedback = null;
      if (!/\/(spot|change)$/.test(location.hash)) { renderBuild(year, unit); } else location.hash = `#/builder/${year.id}/${unit.id}`;
      setTimeout(() => { const bb = $('.sb-build'); if (bb) bb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    };
  }

  // the verb tenses grid (rows: simple, continuous, perfect; challenge row hidden until asked for)
  function drawTenseGrid(year, unit, key, state) {
    const el = $('#sb-mat-' + key);
    const M = SB.MATS[key];
    let [cell, ch] = String(state || '|0').split('|');
    let [r, c] = (cell || '').split(',').map(Number);
    const challenge = ch === '1';
    const rows = M.tenseGrid.filter((row) => challenge || !row[4]);
    if (!(rows[r] && rows[r][5][c])) { r = -1; c = -1; }
    sb.matWords = sb.matWords || {};
    sb.matWords[key] = `${r >= 0 ? `${r},${c}` : ''}|${challenge ? 1 : 0}`;
    const markIn = (text, v, row) => {
      const at = text.indexOf(v);
      return at < 0 ? esc(text) : esc(text.slice(0, at)) + `<mark style="--mc:${row[2]};--ms:${row[3]}">${esc(v)}</mark>` + esc(text.slice(at + v.length));
    };
    let info = '<p class="mat-info-empty">Tap a box to see when we use it.</p>';
    const pi = M.build ? unit.patterns.findIndex((q) => q.id === M.build) : -1;
    if (r >= 0) {
      const row = rows[r];
      const [does, v, more, mv] = row[5][c];
      info = `
        <p class="mat-info-type" style="--mc:${row[2]}"><strong>${esc(M.cols[c])} ${esc(row[1].toLowerCase())}</strong>: ${esc(does.replace(/^Describes/, 'describes'))}</p>
        <p class="mat-info-ex">${markIn(`I ${v} tennis.`, v, row)}</p>
        <p class="mat-info-ex">${markIn(more, mv, row)}</p>
        <div class="sb-actions" style="justify-content:center">
          <button class="btn small" data-mat-say>🔊 Hear it</button>
          ${pi >= 0 && !row[4] ? `<button class="btn small" data-mat-build="${pi}">🧱 Build with verb forms</button>` : ''}
        </div>`;
    }
    el.innerHTML = `
      <div class="tg" role="group" aria-label="Verb tenses">
        <div class="tg-corner"></div>${M.cols.map((col) => `<div class="tg-colhead">${esc(col)}</div>`).join('')}
        ${rows.map((row, ri) => `
          <div class="tg-rowhead" style="--mc:${row[2]}">${esc(row[1])}${row[4] ? '<span class="tg-star">⭐ challenge</span>' : ''}</div>
          ${row[5].map(([does, v], ci) => `<button class="tg-cell ${ri === r && ci === c ? 'on' : ''}" data-tg="${ri},${ci}" aria-pressed="${ri === r && ci === c}" style="--mc:${row[2]};--ms:${row[3]}">
            <span class="tg-col">${esc(M.cols[ci])}</span>
            <span class="tg-does">${esc(does)}</span>
            <span class="tg-eg">I ${esc(v)} tennis.</span>
          </button>`).join('')}`).join('')}
      </div>
      <div class="sb-actions" style="justify-content:center;margin-top:10px">
        <button class="btn small" data-tg-challenge aria-pressed="${challenge}">${challenge ? '🙈 Hide the challenge row' : '⭐ Challenge: show perfect continuous'}</button>
      </div>
      ${M.note ? `<p class="pt-note">💡 ${esc(M.note)}</p>` : ''}
      <div class="mat-info" aria-live="polite">${info}</div>`;
    $$('[data-tg]', el).forEach((b) => { b.onclick = () => { drawTenseGrid(year, unit, key, `${b.dataset.tg}|${challenge ? 1 : 0}`); const i = $('.mat-info', el); if (i && i.getBoundingClientRect().top > innerHeight - 120) i.scrollIntoView({ block: 'center', behavior: 'smooth' }); }; });
    $('[data-tg-challenge]', el).onclick = () => drawTenseGrid(year, unit, key, `${r >= 0 ? `${r},${c}` : ''}|${challenge ? 0 : 1}`);
    const say = $('[data-mat-say]', el);
    if (say) say.onclick = () => { const row = rows[r]; speak(`I ${row[5][c][1]} tennis. ${row[5][c][2]}`); };
    const go = $('[data-mat-build]', el);
    if (go) go.onclick = () => {
      sb.pattern = +go.dataset.matBuild; sb.chosen = []; sb.feedback = null;
      if (!/\/(spot|change)$/.test(location.hash)) { renderBuild(year, unit); } else location.hash = `#/builder/${year.id}/${unit.id}`;
      setTimeout(() => { const bb = $('.sb-build'); if (bb) bb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    };
  }

  // ---------------------------------------------------------- the moving-cat prepositions scene
  const CAT_SVG = `<svg viewBox="0 0 120 100" aria-hidden="true" focusable="false">
    <path d="M22 64 C6 58 2 34 14 20" fill="none" stroke="#7A3E00" stroke-width="9" stroke-linecap="round"/>
    <path d="M22 64 C6 58 2 34 14 20" fill="none" stroke="#F08C00" stroke-width="5" stroke-linecap="round"/>
    <rect x="30" y="74" width="10" height="20" rx="5" fill="#F08C00" stroke="#7A3E00" stroke-width="3"/>
    <rect x="70" y="74" width="10" height="20" rx="5" fill="#F08C00" stroke="#7A3E00" stroke-width="3"/>
    <ellipse cx="55" cy="66" rx="36" ry="22" fill="#F08C00" stroke="#7A3E00" stroke-width="3"/>
    <path d="M44 48 l4 16 M56 46 l2 18 M68 48 l-1 16" stroke="#C25E00" stroke-width="4" stroke-linecap="round"/>
    <rect x="42" y="76" width="10" height="20" rx="5" fill="#F08C00" stroke="#7A3E00" stroke-width="3"/>
    <rect x="80" y="74" width="10" height="20" rx="5" fill="#F08C00" stroke="#7A3E00" stroke-width="3"/>
    <path d="M78 30 L80 8 L94 24 Z M100 24 L112 8 L112 32 Z" fill="#F08C00" stroke="#7A3E00" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="96" cy="40" r="21" fill="#F08C00" stroke="#7A3E00" stroke-width="3"/>
    <circle cx="90" cy="36" r="3.5" fill="#1B1B1B"/><circle cx="104" cy="36" r="3.5" fill="#1B1B1B"/>
    <path d="M95 44 l3 3 l3 -3 Z" fill="#E64980"/>
    <path d="M90 48 q4 5 8 0 q4 5 8 0" fill="none" stroke="#7A3E00" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`;
  // 1000 × 437.5 units = a 16:7 room. Floor at y 402.5.
  const ROOM_SVG = `<svg class="pp-room" viewBox="0 0 1000 437.5" aria-hidden="true" focusable="false">
    <rect x="0" y="402.5" width="1000" height="35" fill="#E9D8C4"/>
    <line x1="0" y1="402.5" x2="1000" y2="402.5" stroke="#B08968" stroke-width="3"/>
    <rect x="66" y="116" width="148" height="142" rx="6" fill="none" stroke="#7F5539" stroke-width="10"/>
    <line x1="140" y1="118" x2="140" y2="256" stroke="#7F5539" stroke-width="6"/><line x1="68" y1="186" x2="212" y2="186" stroke="#7F5539" stroke-width="6"/>
    <rect x="56" y="256" width="168" height="12" rx="3" fill="#B08968" stroke="#7F5539" stroke-width="3"/>
    <rect x="380" y="98" width="240" height="12" rx="3" fill="#B08968" stroke="#7F5539" stroke-width="3"/>
    <path d="M405 110 v18 h18 M597 110 v18 h-18" fill="none" stroke="#7F5539" stroke-width="5"/>
    <path d="M60 340 h160 l-14 62 h-132 Z" fill="#E8B04B" stroke="#8C5A1A" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="140" cy="340" rx="80" ry="12" fill="#C98B2C" stroke="#8C5A1A" stroke-width="4"/>
    <path d="M800 340 h80 l-10 62 h-60 Z" fill="#D9480F" stroke="#842B09" stroke-width="4" stroke-linejoin="round"/>
    <path d="M840 340 C820 300 790 280 800 240 C830 260 840 300 840 340 C840 300 850 250 880 230 C890 270 860 300 840 340" fill="#40C057" stroke="#2B8A3E" stroke-width="4" stroke-linejoin="round"/>
    <rect x="352" y="323" width="18" height="80" rx="4" fill="#7F5539"/><rect x="650" y="323" width="18" height="80" rx="4" fill="#7F5539"/>
    <rect x="360" y="166" width="300" height="104" rx="22" fill="#4DABF7" stroke="#1864AB" stroke-width="5"/>
    <rect x="340" y="258" width="340" height="68" rx="16" fill="#74C0FC" stroke="#1864AB" stroke-width="5"/>
    <line x1="510" y1="262" x2="510" y2="322" stroke="#1864AB" stroke-width="4"/>
    <rect x="330" y="230" width="46" height="96" rx="18" fill="#4DABF7" stroke="#1864AB" stroke-width="5"/>
    <rect x="644" y="230" width="46" height="96" rx="18" fill="#4DABF7" stroke="#1864AB" stroke-width="5"/>
  </svg>`;
  const SKY_SVG = `<svg class="pp-sky" viewBox="0 0 1000 437.5" aria-hidden="true" focusable="false">
    <rect x="70" y="120" width="140" height="136" fill="#A5D8FF"/>
    <circle cx="186" cy="146" r="14" fill="#FFE066"/>
    <path d="M70 230 Q140 205 210 228 V256 H70 Z" fill="#69DB7C"/>
  </svg>`;
  const CUSHIONS_SVG = `<svg class="pp-cushions" viewBox="0 0 1000 437.5" aria-hidden="true" focusable="false">
    <rect x="512" y="214" width="58" height="56" rx="16" fill="#F783AC" stroke="#A61E4D" stroke-width="4" transform="rotate(-8 541 242)"/>
    <rect x="612" y="214" width="56" height="56" rx="16" fill="#FFD43B" stroke="#E67700" stroke-width="4" transform="rotate(8 640 242)"/>
    <rect x="556" y="244" width="64" height="40" rx="14" fill="#8CE99A" stroke="#2B8A3E" stroke-width="4"/>
  </svg>`;
  const BASKET_FRONT_SVG = `<svg class="pp-front" viewBox="0 0 1000 437.5" aria-hidden="true" focusable="false">
    <path d="M64 352 h152 l-10 50 h-132 Z" fill="#E8B04B" stroke="#8C5A1A" stroke-width="4" stroke-linejoin="round"/>
    <path d="M80 368 h120 M86 386 h108" stroke="#C98B2C" stroke-width="4"/>
  </svg>`;

  // smooth movement along a curved path (positions are [left %, bottom %, scale, layer])
  function animateCat(cat, scene, from, to, how, flip, midway) {
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const W = scene.clientWidth, H = scene.clientHeight;
    const pt = (p) => ({ x: (p[0] / 100) * W, y: -(p[1] / 100) * H });
    const a = pt(from), b = pt(to);
    const sx = flip ? -1 : 1;
    const rest = `translate(0px, 0px) rotate(0deg) scale(${to[2] * sx}, ${to[2]})`;
    cat.style.left = to[0] + '%'; cat.style.bottom = to[1] + '%'; cat.style.transform = rest;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    if (reduce || !cat.animate || dist < 2) { if (midway) midway(); return Promise.resolve(); }
    const run = how.run || (how.arc == null && from[1] < 12 && to[1] < 12);
    const peak = run ? null : (how.arc != null ? how.arc : Math.max(from[1], to[1]) + 10 + dist / W * 25);
    // a quadratic curve whose highest point is at 'peak'
    const c = run ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : { x: (a.x + b.x) / 2, y: 2 * -(peak / 100) * H - (a.y + b.y) / 2 };
    const ease = (t) => (run ? (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2) : 0.5 - Math.cos(Math.PI * t) / 2);
    const frames = [];
    const N = 36;
    for (let i = 0; i <= N; i++) {
      const e = ease(i / N), u = 1 - e;
      const x = u * u * a.x + 2 * u * e * c.x + e * e * b.x;
      const y = u * u * a.y + 2 * u * e * c.y + e * e * b.y;
      const dx = 2 * u * (c.x - a.x) + 2 * e * (b.x - c.x), dy = 2 * u * (c.y - a.y) + 2 * e * (b.y - c.y);
      let rot = run ? 0 : (Math.atan2(dy, Math.abs(dx) + 1) * 180 / Math.PI) * 0.45;
      rot = Math.max(-28, Math.min(28, rot)) * (flip ? -1 : 1);
      const s = from[2] + (to[2] - from[2]) * e;
      frames.push({ transform: `translate(${x - b.x}px, ${y - b.y}px) rotate(${rot}deg) scale(${s * sx}, ${s})` });
    }
    frames[N].transform = rest;
    cat.classList.toggle('walking', run);
    const duration = Math.max(650, Math.min(1800, (run ? 520 : 420) + dist * (run ? 1.9 : 1.3)));
    const anim = cat.animate(frames, { duration, easing: 'linear' });
    if (midway) setTimeout(midway, duration * 0.62);
    return anim.finished.then(() => cat.classList.remove('walking'), () => cat.classList.remove('walking'));
  }

  function drawPrepScene(year, unit, key, word) {
    const el = $('#sb-mat-' + key);
    const M = SB.MATS[key];
    const all = M.groups.flatMap(([, list]) => list);
    if (!all.some(([w]) => w === word)) word = null;
    sb.matWords = sb.matWords || {};
    sb.matWords[key] = word;
    const quiz = !!sb.ppQuiz;
    const hidden = quiz && word && !sb.ppRevealed;
    const sentence = word ? all.find(([w]) => w === word)[1] : '';
    const pi = unit.patterns.findIndex((q) => q.id === M.build);
    let html = esc(sentence);
    if (word) {
      const at = sentence.indexOf(` ${word} `) + 1;
      html = esc(sentence.slice(0, at)) + `<mark style="--mc:#0B7285;--ms:#E3FAFC">${esc(word)}</mark>` + esc(sentence.slice(at + word.length));
    }
    const going = word && M.groups[1][1].some(([w]) => w === word);
    el.innerHTML = `
      <div class="pp-scene" role="img" aria-label="${esc(hidden || !sentence ? 'A cat in a room with a sofa, cushions, a basket, a plant, a shelf and a window.' : sentence)}">
        ${SKY_SVG}
        ${ROOM_SVG}
        ${CUSHIONS_SVG}
        <div class="pp-cat" title="Drag me!">${CAT_SVG}</div>
        <div class="pp-guess" aria-hidden="true"></div>
        ${BASKET_FRONT_SVG}
      </div>
      <div class="sb-actions pp-tools">
        <span class="pp-hint">✋ Drag the cat, or tap a preposition.</span>
        <button class="btn small" data-pp-quiz aria-pressed="${quiz}">${quiz ? '👀 Quiz mode: on' : '🙈 Quiz the class'}</button>
      </div>
      ${M.groups.map(([label, list]) => `<p class="pp-group-label">${esc(label)}</p>
        <div class="mat-words pp-words">${list.map(([w]) => `<button class="mat-word pp-word ${w === word && !hidden ? 'on' : ''}" data-pp="${esc(w)}" aria-pressed="${w === word && !hidden}">${esc(w)}</button>`).join('')}</div>`).join('')}
      <div class="mat-info" aria-live="polite">${!word ? '<p class="mat-info-empty">Drag the cat or tap a preposition.</p>' : hidden ? `
        <p class="mat-info-ex">🤔 Where is the cat? Ask the class.</p>
        <div class="sb-actions" style="justify-content:center"><button class="btn small primary" data-pp-reveal>👀 Reveal</button></div>` : `
        <p class="mat-info-type" style="--mc:#0B7285"><strong>${esc(word)}</strong> is a preposition. It tells us ${going ? 'where the cat is going' : 'where the cat is'}.</p>
        <p class="mat-info-ex">${html}</p>
        <div class="sb-actions" style="justify-content:center">
          <button class="btn small" data-pp-again>🔁 Watch again</button>
          <button class="btn small" data-mat-say>🔊 Hear it</button>
          ${pi >= 0 ? `<button class="btn small" data-mat-build="${pi}">🧱 Build with prepositions</button>` : ''}
        </div>`}</div>`;
    const scene = $('.pp-scene', el);
    const cat = $('.pp-cat', el);
    const front = $('.pp-front', el);
    const cushions = $('.pp-cushions', el);
    const guess = $('.pp-guess', el);
    const layer = (p) => { cat.style.zIndex = String(p[3] === 5 ? 3 : p[3]); front.style.zIndex = p[3] === 2 ? '3' : '0'; cushions.style.zIndex = p[3] === 5 ? '4' : '2'; };
    const last = sb.catAt || M.places.start;
    const lastFlip = !!sb.catFlip;

    // move the cat to the chosen place
    const go = async () => {
      if (!word) { animateCat(cat, scene, last, last, {}, lastFlip); layer(last); return; }
      const target = M.places[word];
      const how = M.moves[word] || {};
      let from = last, flip = lastFlip;
      sb.catAt = target;
      const turn = (x0, x1) => (x1 < x0 - 0.5 ? true : x1 > x0 + 0.5 ? false : flip);
      cat.style.zIndex = '4';
      if (how.from && (Math.abs(how.from[0] - from[0]) > 0.5 || Math.abs(how.from[1] - from[1]) > 0.5)) {
        flip = turn(from[0], how.from[0]);
        await animateCat(cat, scene, from, how.from, {}, flip);
        from = how.from;
      }
      const stops = how.path || [target];
      for (const stop of stops) {
        flip = turn(from[0], stop[0]);
        const tucked = stop[3] === 1 || stop[3] === 2 || stop[3] === 5;
        if (!tucked) layer([0, 0, 0, Math.max(3, stop[3])]);
        await animateCat(cat, scene, from, stop, how.path ? { run: true } : how, flip, tucked ? () => layer(stop) : null);
        layer(stop);
        from = stop;
      }
      sb.catFlip = flip;
    };
    go();

    // drag the cat yourself
    const spots = M.groups[0][1].map(([w]) => w);
    const nearest = (l, bt) => spots.reduce((best, w) => {
      const p = M.places[w];
      const d = Math.hypot((p[0] - l) * 1, (p[1] - bt) * 0.75);
      return !best || d < best[1] ? [w, d] : best;
    }, null)[0];
    let drag = null;
    cat.onpointerdown = (e) => {
      e.preventDefault();
      // pick the cat up exactly where it is on screen, even in mid-jump
      const r = scene.getBoundingClientRect(), c = cat.getBoundingClientRect();
      cat.getAnimations().forEach((an) => an.cancel());
      cat.classList.remove('walking');
      const l0 = ((c.left + c.width / 2 - r.left) / r.width) * 100 - 5, b0 = ((r.bottom - c.bottom) / r.height) * 100;
      cat.style.left = l0 + '%'; cat.style.bottom = b0 + '%';
      cat.style.transform = `scale(${lastFlip ? -1.08 : 1.08}, 1.08)`;
      drag = { id: e.pointerId, dx: e.clientX - (c.left + c.width / 2), dy: e.clientY - c.bottom, moved: false, r };
      cat.setPointerCapture(e.pointerId);
      cat.classList.add('dragging');
      cat.style.zIndex = '5';
    };
    cat.onpointermove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { r } = drag;
      const l = Math.max(0, Math.min(90, ((e.clientX - drag.dx - r.left) / r.width) * 100 - 5));
      const bt = Math.max(0, Math.min(80, ((r.bottom - (e.clientY - drag.dy)) / r.height) * 100));
      drag.moved = drag.moved || Math.abs(l - parseFloat(cat.style.left)) > 0.5 || Math.abs(bt - parseFloat(cat.style.bottom)) > 0.5;
      drag.pos = [l, bt, 1, 5];
      cat.style.left = l + '%'; cat.style.bottom = bt + '%';
      cat.style.transform = `scale(${lastFlip ? -1.08 : 1.08}, 1.08)`;
      const w = nearest(l, bt);
      guess.textContent = quiz ? '?' : w;
      guess.style.left = (l + 5) + '%'; guess.style.bottom = (bt + 22) + '%';
      guess.classList.add('on');
    };
    const drop = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      cat.classList.remove('dragging'); guess.classList.remove('on');
      const d = drag; drag = null;
      if (!d.moved || !d.pos) { cat.style.transform = `scale(${lastFlip ? -1 : 1}, 1)`; return; }
      sb.catAt = [d.pos[0], d.pos[1], 1, 4];
      sb.ppRevealed = false;
      drawPrepScene(year, unit, key, nearest(d.pos[0], d.pos[1]));
    };
    cat.onpointerup = drop;
    cat.onpointercancel = drop;

    $$('[data-pp]', el).forEach((b) => { b.onclick = () => { sb.ppRevealed = false; drawPrepScene(year, unit, key, b.dataset.pp); }; });
    $('[data-pp-quiz]', el).onclick = () => { sb.ppQuiz = !quiz; sb.ppRevealed = false; sb.catAt = sb.catAt || M.places.start; drawPrepScene(year, unit, key, word); };
    const reveal = $('[data-pp-reveal]', el);
    if (reveal) reveal.onclick = () => { sb.ppRevealed = true; drawPrepScene(year, unit, key, word); };
    const again = $('[data-pp-again]', el);
    if (again) again.onclick = () => { sb.catAt = M.places.start; sb.catFlip = false; drawPrepScene(year, unit, key, word); };
    const say = $('[data-mat-say]', el); if (say) say.onclick = () => speak(sentence);
    const build = $('[data-mat-build]', el);
    if (build) build.onclick = () => {
      sb.pattern = +build.dataset.matBuild; sb.chosen = []; sb.feedback = null;
      if (!/\/(spot|change)$/.test(location.hash)) { renderBuild(year, unit); } else location.hash = `#/builder/${year.id}/${unit.id}`;
      setTimeout(() => { const bb = $('.sb-build'); if (bb) bb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    };
  }

  // ---------------------------------------------------------- comic-book sound bursts (onomatopoeia)
  function burstSvg(word, fill, edge) {
    let h = 0;
    for (const ch of word) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { h = (h * 1103515245 + 12345) >>> 0; return (h % 1000) / 1000; };
    const n = 13, pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI * 2 * i) / (n * 2) - Math.PI / 2;
      const r = i % 2 ? 0.62 + rnd() * 0.08 : 0.9 + rnd() * 0.12;
      pts.push(`${(80 + Math.cos(a) * r * 76).toFixed(1)},${(56 + Math.sin(a) * r * 52).toFixed(1)}`);
    }
    const label = word.toUpperCase() + (word === 'zzz' ? '…' : '!');
    const size = Math.min(30, 170 / Math.max(4, label.length));
    return `<svg viewBox="0 0 160 112" aria-hidden="true" focusable="false">
      <polygon points="${pts.join(' ')}" fill="${edge}" stroke="#1B1B1B" stroke-width="6" stroke-linejoin="round"/>
      <polygon points="${pts.join(' ')}" fill="${fill}" transform="translate(80 56) scale(0.86) translate(-80 -56)"/>
      <text x="80" y="${56 + size * 0.36}" text-anchor="middle" font-size="${size}" font-weight="900" font-family="'Arial Black', 'Helvetica Neue', Arial, sans-serif" fill="#fff" stroke="#1B1B1B" stroke-width="${size / 5.5}" stroke-linejoin="round" paint-order="stroke" transform="rotate(-6 80 56)">${esc(label)}</text>
    </svg>`;
  }

  const playSound = (w) => { if (!(window.SFX && SFX.play(w))) speak(w.replace(/-/g, ' ')); };
  function drawBursts(year, unit, key, word) {
    const el = $('#sb-mat-' + key);
    if (window.SFX && SFX.preload && !drawBursts.preloaded) { drawBursts.preloaded = true; SFX.preload(); }
    const M = SB.MATS[key];
    const all = M.groups.flatMap(([, fill, edge, list]) => list.map((it) => [...it, fill, edge]));
    const find = (w) => all.find((it) => it[0] === w);
    if (word && !find(word)) word = null;
    sb.matWords = sb.matWords || {};
    sb.matWords[key] = word;
    const quiz = sb.soundQuiz;
    const pi = unit.patterns.findIndex((q) => q.id === M.build);
    const card = (it, extra = '') => `<button class="sb-burst ${it[0] === word ? 'on' : ''}" ${extra || `data-burst="${esc(it[0])}"`} aria-pressed="${it[0] === word}" aria-label="${esc(it[0])}${extra ? '' : `, ${esc(it[2])}`}">
        ${burstSvg(it[0], it[4], it[5])}${extra ? '' : `<span class="sb-burst-pic" aria-hidden="true">${it[1]}</span>`}</button>`;
    let info = '';
    if (word && !quiz) {
      const it = find(word);
      const re = new RegExp(`\\b(${word.replace(/-/g, '\\-')})\\w*`, 'gi');
      info = `
        <div class="sb-burst-show"><span class="sb-burst-big" aria-hidden="true">${it[1]}</span>
          <div><p class="mat-info-type" style="--mc:${it[5]}"><strong>${esc(word)}</strong>: the sound of ${esc(it[2])}</p>
          <p class="mat-info-ex">${esc(it[3]).replace(re, `<mark style="--mc:${it[5]};--ms:#fff">$&</mark>`)}</p></div></div>
        <div class="sb-actions" style="justify-content:center">
          <button class="btn small" data-sfx="${esc(word)}">🔊 Play the sound again</button>
          <button class="btn small" data-mat-say>🗣️ Read the sentence</button>
          ${pi >= 0 ? `<button class="btn small" data-mat-build="${pi}">🧱 Build with a sound effect</button>` : ''}
        </div>`;
    }
    if (quiz) {
      const q = quiz;
      const target = find(q.answer);
      info = `
        <div class="sb-quiz" aria-live="polite">
          <p class="sb-quiz-q">👂 Listen! Which sound is it?</p>
          <button class="sb-quiz-play ${q.right ? 'yay' : ''}" data-sfx="${esc(target[0])}" aria-label="${q.right ? esc(target[2]) + ', play the sound again' : 'Play the mystery sound'}"><span class="sb-burst-big" aria-hidden="true">${q.right ? target[1] : '🔊'}</span><span class="sb-quiz-cap">${q.right ? esc(target[2]) : 'Tap to play the sound'}</span></button>
          <div class="sb-burst-row">${q.options.map((w) => card(find(w), `data-quiz="${esc(w)}"`)).join('')}</div>
          <p class="sb-quiz-fb ${q.right ? 'good' : q.wrong ? 'bad' : ''}">${q.right ? `🎉 ${esc(target[0].toUpperCase())}! ${SentenceBuilder.yayLine()} ${esc(target[3])}` : q.wrong ? `🤔 ${SentenceBuilder.nopeLine('try look')} That wasn’t ‘${esc(q.wrong)}’. Listen again and have another go.` : 'Tap the right sound!'}</p>
          <div class="sb-actions" style="justify-content:center">
            ${q.right ? '<button class="btn small primary" data-quiz-next>➡️ Next sound</button>' : ''}
            <button class="btn small" data-quiz-stop>✖️ Stop the quiz</button>
          </div>
        </div>`;
    }
    el.innerHTML = `
      <div class="sb-actions" style="justify-content:center;margin:0 0 6px">
        ${quiz ? '' : '<button class="btn small primary" data-quiz-start>🎯 Sound quiz</button>'}
      </div>
      ${quiz ? `<div class="mat-info">${info}</div>` : `<p class="mat-info-empty sb-burst-hint">👆 Tap a sound to hear it and see what makes it.</p>` + M.groups.map(([label, fill, edge, list]) => `<p class="sb-burst-group">${esc(label)}</p>
        <div class="sb-burst-row">${list.map((it) => card([...it, fill, edge])).join('')}</div>
        ${info && list.some((it) => it[0] === word) ? `<div class="mat-info sb-burst-info">${info}</div>` : ''}`).join('')}
      ${!quiz && window.SFX && SFX.credits ? `<details class="sb-credits"><summary>🎵 Sound credits</summary>
        <p>The animal sounds are real recordings from Wikimedia Commons, trimmed to fit. The other sounds are made by WordWise.</p>
        <ul>${SFX.credits.map(([w, t, by, lic, url]) => `<li><strong>${esc(w)}</strong>: <a href="${esc(url)}" target="_blank" rel="noopener">${esc(t)}</a> by ${esc(by)}, ${esc(lic)}</li>`).join('')}</ul></details>` : ''}`;
    const pop = (b) => { if (b && b.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) b.animate([{ transform: 'scale(1) rotate(0deg)' }, { transform: 'scale(1.28) rotate(-6deg)' }, { transform: 'scale(0.94) rotate(3deg)' }, { transform: 'scale(1) rotate(0deg)' }], { duration: 520, easing: 'ease-out' }); };
    $$('[data-burst]', el).forEach((b) => { b.onclick = () => {
      drawBursts(year, unit, key, b.dataset.burst);
      pop($(`[data-burst="${b.dataset.burst}"]`, el));
      playSound(b.dataset.burst);
      const i = $('.mat-info', el); if (i && i.getBoundingClientRect().bottom > innerHeight - 8) i.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }; });
    const newQuestion = () => {
      const answer = all[Math.floor(Math.random() * all.length)];
      const others = all.filter((it) => it[4] !== answer[4]).sort(() => Math.random() - 0.5).slice(0, 2);
      sb.soundQuiz = { answer: answer[0], options: [answer, ...others].map((it) => it[0]).sort(() => Math.random() - 0.5), wrong: null, right: false };
      drawBursts(year, unit, key, null);
      setTimeout(() => playSound(answer[0]), 250);
    };
    const start = $('[data-quiz-start]', el); if (start) start.onclick = newQuestion;
    const next = $('[data-quiz-next]', el); if (next) next.onclick = newQuestion;
    const stopQ = $('[data-quiz-stop]', el); if (stopQ) stopQ.onclick = () => { sb.soundQuiz = null; drawBursts(year, unit, key, null); };
    $$('[data-quiz]', el).forEach((b) => { b.onclick = () => {
      const w = b.dataset.quiz;
      if (w === quiz.answer) { quiz.right = true; quiz.wrong = null; drawBursts(year, unit, key, null); pop($(`[data-quiz="${w}"]`, el)); celebrate(); playSound(w); }
      else { quiz.wrong = w; drawBursts(year, unit, key, null); const nb = $(`[data-quiz="${w}"]`, el); if (nb && nb.animate) nb.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 300 }); }
    }; });
    const say = $('[data-mat-say]', el); if (say) say.onclick = () => speak(find(word)[3]);
    $$('[data-sfx]', el).forEach((b) => { b.onclick = () => { playSound(b.dataset.sfx); pop(b); }; });
    const go = $('[data-mat-build]', el);
    if (go) go.onclick = () => {
      sb.pattern = +go.dataset.matBuild; sb.chosen = []; sb.feedback = null;
      if (!/\/(spot|change)$/.test(location.hash)) { renderBuild(year, unit); } else location.hash = `#/builder/${year.id}/${unit.id}`;
      setTimeout(() => { const bb = $('.sb-build'); if (bb) bb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    };
  }

  // ---- homophone notebook: one set of homophones per page, turned like a spiral notebook
  const HB_COLOURS = [['#1864AB', '#E7F5FF'], ['#C2255C', '#FFF0F6'], ['#237032', '#EBFBEE']];
  // ---- where this skill comes up in other year groups: one quiet line of year links
  function progressionHtml(year, unit) {
    const strands = SB.strandsFor ? SB.strandsFor(year.id, unit.id) : [];
    const byYear = new Map();   // other year → its units in these strands
    strands.forEach((st) => st.units.forEach(([y, u]) => {
      if (y === year.id || !SB.unit(y, u)) return;
      if (!byYear.has(y)) byYear.set(y, []);
      if (!byYear.get(y).some((x) => x[1] === u)) byYear.get(y).push([y, u]);
    }));
    if (!byYear.size) return '';
    const years = [...byYear.keys()].sort((p, q) => +p.slice(1) - +q.slice(1));
    return `<p class="sb-also">🔁 Also in: ${years.map((y) => {
      const units = byYear.get(y);
      const names = units.map(([yy, u]) => SB.unit(yy, u).title).join(' · ');
      return `<a href="#/builder/${y}/${units[0][1]}" title="${esc(names)}" aria-label="Year ${y.slice(1)}: ${esc(names)}">Year ${y.slice(1)}</a>`;
    }).join(' · ')}</p>`;
  }

  function drawHomoBook(year, unit, key, dir) {
    const el = $('#sb-mat-' + key);
    const M = SB.MATS[key];
    const B = M.book;
    sb.book = sb.book || {};
    const st = sb.book[key] = sb.book[key] || { page: 0, cover: false, shown: {} };
    const [words, tipAll] = B[st.page];
    const near = /Near-homophones:/.test(tipAll || '');
    const tip = (tipAll || '').replace(/\s*Near-homophones:.*$/, '');
    const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const mark = (sentence, w, c) => esc(sentence).replace(new RegExp(`(^|[^A-Za-z’'])(${reEsc(esc(w))})(?![A-Za-z])`, w === 'I' ? 'g' : 'gi'),
      (m, pre, x) => `${pre}<mark style="--mc:${c[0]};--ms:${c[1]}">${st.cover && !st.shown[w] ? '<span class="hb-blank">?</span>' : x}</mark>`);
    const names = words.map(([w]) => w);
    const join = (list) => (list.length > 2 ? list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] : list.join(' and '));
    const title = st.cover
      ? `<span class="hb-title-q">Which is which?</span> ${names.slice().sort().map((w) => `<span class="hb-chip">${esc(w)}</span>`).join(' ')}`
      : names.map((w, i) => `<span class="hb-w" style="color:${HB_COLOURS[i][0]}">${esc(w)}</span>`).reduce((a, x, i) => a + (i ? (i === names.length - 1 ? ' and ' : ', ') : '') + x, '');
    const cards = words.map(([w, pic, sentence, means], i) => {
      const c = HB_COLOURS[i];
      const hidden = st.cover && !st.shown[w];
      return `<div class="hb-card" style="--mc:${c[0]};--ms:${c[1]}">
          <div class="hb-pic" aria-hidden="true">${pic}</div>
          ${hidden ? `<button class="hb-word hb-reveal" data-hb-show="${esc(w)}" aria-label="Show the word">❓ Tap to check</button>` : `<p class="hb-word">${esc(w)}</p>`}
          ${means ? `<p class="hb-means"><span>means</span> ${esc(means)}</p>` : ''}
          <p class="hb-sent">${mark(sentence, w, c)}</p>
          <button class="hb-say" data-hb-say="${i}" aria-label="Read the sentence aloud">🔊</button>
        </div>`;
    }).join('');
    el.innerHTML = `
      <div class="hb">
        <div class="hb-bar">
          <label class="hb-jump">📑 <span class="hb-jump-t">Jump to</span> <select id="hb-jump-${key}">${B.map(([ws], i) => `<option value="${i}" ${i === st.page ? 'selected' : ''}>${i + 1}. ${esc(ws.map(([w]) => w).join(' / '))}</option>`).join('')}</select></label>
          <button class="btn small ${st.cover ? 'primary' : ''}" data-hb-cover aria-pressed="${st.cover}">🙈 Cover the words</button>
        </div>
        <div class="hb-book">
          <div class="hb-rings" aria-hidden="true">${'<i></i>'.repeat(9)}</div>
          <article class="hb-page" tabindex="0" aria-roledescription="notebook page" aria-label="Page ${st.page + 1} of ${B.length}: ${esc(join(names))}">
            <h3 class="hb-title">${title}</h3>
            ${near ? '<p class="hb-near">≈ Near-homophones: these sound <strong>almost</strong> the same</p>' : ''}
            <div class="hb-cards n${words.length}">${cards}</div>
            ${tip ? `<p class="hb-tip">💡 ${esc(tip)}</p>` : ''}
            <span class="hb-num" aria-hidden="true">${st.page + 1}</span>
          </article>
        </div>
        <div class="hb-nav">
          <button class="btn" data-hb-turn="-1" ${st.page === 0 ? 'disabled' : ''} aria-label="Previous page">◀ Back</button>
          <span class="hb-count" aria-live="polite">Page ${st.page + 1} of ${B.length}</span>
          <button class="btn primary" data-hb-turn="1" ${st.page === B.length - 1 ? 'disabled' : ''} aria-label="Turn the page">Turn the page ▶</button>
        </div>
      </div>`;
    const page = $('.hb-page', el);
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stretch = (d, from = 0) => {   // nothing before the first page (or after the last): stretch, then spring back
      if (reduce || !page.animate) { page.style.transform = ''; return; }
      const tilt = d < 0 ? 9 : -9;
      page.animate([{ transform: `rotateY(${from}deg)` }, { transform: `rotateY(${from || tilt}deg)`, offset: from ? 0 : 0.28 }, { transform: 'rotateY(0deg)' }], { duration: 650, easing: 'cubic-bezier(.34, 1.6, .5, 1)' }).onfinish = () => { page.style.transform = ''; };
    };
    const turn = (d, keyboard, fromDeg = 0) => {
      const next = st.page + d;
      if (next < 0 || next >= B.length) return stretch(d, fromDeg);
      const old = page.cloneNode(true);
      old.style.transform = '';
      st.page = next; st.shown = {};
      drawHomoBook(year, unit, key);
      const fresh = $('.hb-page', el);
      if (keyboard) fresh.focus({ preventScroll: true });
      if (reduce || !fresh.animate) return;
      old.classList.add('hb-ghost'); old.removeAttribute('tabindex'); old.setAttribute('aria-hidden', 'true');
      const book = $('.hb-book', el);
      if (d > 0) {
        book.appendChild(old);   // the old page lifts away over the new one
        old.animate([{ transform: `rotateY(${Math.min(0, fromDeg)}deg)`, filter: 'brightness(1)' }, { transform: 'rotateY(-178deg)', filter: 'brightness(.7)' }], { duration: 760, easing: 'cubic-bezier(.55, .05, .3, 1)' }).onfinish = () => old.remove();
        fresh.animate([{ boxShadow: 'inset 90px 0 70px -40px rgba(0, 0, 0, .28)' }, { boxShadow: 'inset 0 0 0 0 rgba(0, 0, 0, 0)' }], { duration: 760, easing: 'ease-out' });
      } else {
        old.style.zIndex = 1; fresh.style.zIndex = 2;   // the earlier page swings back down on top
        book.insertBefore(old, fresh);
        fresh.animate([{ transform: 'rotateY(-178deg)', filter: 'brightness(.7)' }, { transform: 'rotateY(0deg)', filter: 'brightness(1)' }], { duration: 760, easing: 'cubic-bezier(.55, .05, .3, 1)' }).onfinish = () => { old.remove(); fresh.style.zIndex = ''; };
      }
    };
    $$('[data-hb-turn]', el).forEach((b) => { b.onclick = () => turn(+b.dataset.hbTurn); });
    $('#hb-jump-' + key).onchange = (e) => { const to = +e.target.value; if (to !== st.page) turn(to - st.page); };
    $('[data-hb-cover]', el).onclick = () => { st.cover = !st.cover; st.shown = {}; drawHomoBook(year, unit, key); };
    $$('[data-hb-show]', el).forEach((b) => { b.onclick = () => {
      st.shown[b.dataset.hbShow] = true; drawHomoBook(year, unit, key);
      if (words.every(([w]) => st.shown[w])) celebrate();
    }; });
    $$('[data-hb-say]', el).forEach((b) => { b.onclick = () => speak(words[+b.dataset.hbSay][2]); });
    page.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); turn(1, true); } else if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1, true); } });
    // swipe: the page follows the finger, then turns (or springs back)
    let sx = null, sy = 0, deg = 0, swiping = false;
    page.addEventListener('pointerdown', (e) => { if (e.target.closest('button, a, input, select')) return; sx = e.clientX; sy = e.clientY; deg = 0; swiping = false; });
    page.addEventListener('pointermove', (e) => {
      if (sx == null || reduce) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!swiping && (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.5)) return;
      if (!swiping) { swiping = true; try { page.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ } }
      const atEnd = (dx > 0 && st.page === 0) || (dx < 0 && st.page === B.length - 1);
      deg = Math.max(-70, Math.min(atEnd ? 6 : 16, dx * (atEnd ? 0.06 : 0.28)));
      if (atEnd && dx < 0) deg = Math.max(-6, deg);
      page.style.transform = `rotateY(${deg}deg)`;
    });
    page.addEventListener('pointerup', (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1, false, deg);
      else if (swiping) stretch(dx < 0 ? 1 : -1, deg);
      swiping = false;
    });
    page.addEventListener('pointercancel', () => { sx = null; if (swiping) stretch(1, deg); swiping = false; });
  }

  // ---- Year 2 FANBOYS rainbow: all seven bands, with and / but / or bright and tappable
  function drawRainbow(year, unit, key, word) {
    const el = $('#sb-mat-' + key);
    const M = SB.MATS[key];
    const R = M.rainbow;
    const live = R.filter((r) => r[3]);
    if (word && !R.some((r) => r[0] === word)) word = null;
    sb.matWords = sb.matWords || {};
    sb.matWords[key] = word;
    const cx = 400, cy = 392, n = R.length, gap = 0.6, span = 180 / n;
    const pt = (r, a) => `${(cx + r * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(cy - r * Math.sin(a * Math.PI / 180)).toFixed(1)}`;
    const band = (r0, r1, a0, a1) => `M ${pt(r1, a0)} A ${r1} ${r1} 0 0 1 ${pt(r1, a1)} L ${pt(r0, a1)} A ${r0} ${r0} 0 0 0 ${pt(r0, a0)} Z`;
    const label = (r, a, text, cls) => { const [x, y] = pt(r, a).split(' '); return `<text class="${cls}" x="${x}" y="${y}" transform="rotate(${(90 - a).toFixed(1)} ${x} ${y})" text-anchor="middle" dominant-baseline="central">${esc(text)}</text>`; };
    const segs = R.map(([w, letter, colour, does], i) => {
      const a0 = 180 - i * span - (i ? gap : 0), a1 = 180 - (i + 1) * span + (i < n - 1 ? gap : 0), am = 180 - (i + 0.5) * span;
      const on = !!does, sel = w === word;
      return `<g class="rb-seg ${on ? 'on' : 'off'} ${sel ? 'sel' : ''}" style="--c:${colour}" ${on ? `role="button" tabindex="0" data-rb="${w}" aria-pressed="${sel}" aria-label="${w}: ${esc(does)}"` : 'aria-hidden="true"'}>
          <path class="rb-word" d="${band(236, 360, a0, a1)}"/>
          <path class="rb-letter" d="${band(160, 236, a0, a1)}"/>
          ${label(300, am, w, 'rb-wtext')}${label(198, am, letter, 'rb-ltext')}
        </g>`;
    }).join('');
    const it = word && R.find((r) => r[0] === word);
    const pi = unit.patterns.findIndex((q) => q.id === M.build);
    const info = it ? `
        <p class="mat-info-type" style="--mc:${it[2]}"><strong>${esc(it[0])}</strong> ${esc(it[3])}</p>
        <p class="mat-info-ex">${esc(it[4]).replace(new RegExp(`\\b${it[0]}\\b`), `<mark style="--mc:${it[2]};--ms:#fff">${it[0]}</mark>`)}</p>
        <div class="sb-actions" style="justify-content:center">
          <button class="btn small" data-rb-say>🔊 Hear it</button>
          ${pi >= 0 ? `<button class="btn small" data-mat-build="${pi}">🧱 Build with ‘${esc(it[0])}’</button>` : ''}
        </div>`
      : `<p class="mat-info-empty">Tap <strong>and</strong>, <strong>but</strong> or <strong>or</strong> on the rainbow. The pale ones are FANBOYS words you will meet when you are older.</p>`;
    el.innerHTML = `
      <div class="rb-wrap">
        <svg class="rb" viewBox="30 20 740 390" role="group" aria-label="FANBOYS rainbow: for, and, nor, but, or, yet, so">
          ${segs}
          <text class="rb-mid" x="${cx}" y="${cy - 58}" text-anchor="middle">${live.map((r) => r[0]).join(' · ')}</text>
          <text class="rb-mid small" x="${cx}" y="${cy - 22}" text-anchor="middle">join two main clauses</text>
        </svg>
      </div>
      <div class="mat-info">${info}</div>`;
    const pick = (w) => {
      drawRainbow(year, unit, key, w === word ? null : w);
      const g = $(`[data-rb="${w}"]`, el);
      if (g) { g.focus({ preventScroll: true }); if (g.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) g.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' }); }
    };
    $$('[data-rb]', el).forEach((g) => {
      g.addEventListener('click', () => pick(g.dataset.rb));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(g.dataset.rb); } });
    });
    const say = $('[data-rb-say]', el); if (say) say.onclick = () => speak(it[4]);
    const go = $('[data-mat-build]', el);
    if (go) go.onclick = () => {
      sb.pattern = +go.dataset.matBuild; sb.chosen = []; sb.feedback = null;
      if (!/\/(spot|change)$/.test(location.hash)) { renderBuild(year, unit); } else location.hash = `#/builder/${year.id}/${unit.id}`;
      setTimeout(() => { const bb = $('.sb-build'); if (bb) bb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    };
  }

  // ---- Year 2 A WHITE BUS: a bus with the letters in its windows; when / if / that / because are bright and tappable
  function drawBus(year, unit, key, word) {
    const el = $('#sb-mat-' + key);
    const M = SB.MATS[key];
    const W = M.bus;
    const live = W.filter((w) => w[1]);
    if (word && !live.some((w) => w[1] === word)) word = null;
    sb.matWords = sb.matWords || {};
    sb.matWords[key] = word;
    const x0 = 100, step = 80, ww = 66, wy = 70, wh = 92;
    const windows = W.map(([letter, w, colour, does], i) => {
      const x = x0 + i * step, on = !!w, sel = on && w === word;
      return `<g class="bus-win ${on ? 'on' : 'off'} ${sel ? 'sel' : ''}" ${on ? `style="--c:${colour}" role="button" tabindex="0" data-bus="${w}" aria-pressed="${sel}" aria-label="${w}: ${esc(does)}"` : 'aria-hidden="true"'}>
          ${on ? `<rect class="bus-hit" x="${x - 7}" y="${wy - 10}" width="${step}" height="${wh + 62}"/>` : ''}
          <rect class="bus-glass" x="${x}" y="${wy}" width="${ww}" height="${wh}" rx="10"/>
          <path class="bus-shine" d="M ${x + 8} ${wy + 30} l 22 -22 M ${x + 8} ${wy + 50} l 40 -40"/>
          <text class="bus-letter ${letter.length > 1 ? 'two' : ''}" x="${x + ww / 2}" y="${wy + wh / 2 + 2}" text-anchor="middle" dominant-baseline="central">${letter}</text>
          ${on ? `<rect class="bus-tag" x="${x - 3}" y="${wy + wh + 14}" width="${ww + 6}" height="34" rx="17"/><text class="bus-word ${w.length > 4 ? 'long' : ''}" x="${x + ww / 2}" y="${wy + wh + 32}" text-anchor="middle" dominant-baseline="central">${w}</text>` : ''}
        </g>`;
    }).join('');
    const wheel = (cx) => `<g class="bus-wheel" style="transform-origin:${cx}px 292px"><circle cx="${cx}" cy="292" r="42" class="bus-tyre"/><circle cx="${cx}" cy="292" r="20" class="bus-hub"/>
        <path class="bus-spoke" d="M ${cx - 20} 292 H ${cx + 20} M ${cx} 272 V 312"/></g>`;
    const it = word && live.find((w) => w[1] === word);
    const pi = unit.patterns.findIndex((q) => q.id === M.build);
    const info = it ? `
        <p class="mat-info-type" style="--mc:${it[2]}"><strong>${esc(it[1])}</strong> ${esc(it[3])}</p>
        <p class="mat-info-ex">${esc(it[4]).replace(new RegExp(`\\b${it[1]}\\b`), `<mark style="--mc:${it[2]};--ms:#fff">${it[1]}</mark>`)}</p>
        <div class="sb-actions" style="justify-content:center">
          <button class="btn small" data-bus-say>🔊 Hear it</button>
          ${pi >= 0 ? `<button class="btn small" data-mat-build="${pi}">🧱 Build with ‘${esc(it[1])}’</button>` : ''}
        </div>`
      : `<p class="mat-info-empty">Tap <strong>when</strong>, <strong>if</strong>, <strong>that</strong> or <strong>because</strong> on the bus. The pale windows are A WHITE BUS words you will meet when you are older.</p>`;
    el.innerHTML = `
      <div class="bus-wrap">
        <svg class="bus" viewBox="20 20 900 330" role="group" aria-label="A WHITE BUS: a bus with the letters A, WH, I, T, E, B, U, S in its windows">
          <line class="bus-road" x1="30" y1="336" x2="910" y2="336"/>
          <g class="bus-body-g">
            <path class="bus-body" d="M 88 40 H 790 Q 822 40 830 70 L 850 158 Q 900 164 902 200 V 286 Q 902 300 888 300 H 76 Q 62 300 62 286 V 66 Q 62 40 88 40 Z"/>
            <rect class="bus-stripe" x="62" y="222" width="840" height="10"/>
            <rect class="bus-stripe thin" x="62" y="240" width="840" height="5"/>
            <rect class="bus-front-win" x="748" y="70" width="70" height="92" rx="10"/>
            <circle class="bus-light" cx="890" cy="208" r="9"/>
            <rect class="bus-bumper" x="858" y="284" width="52" height="14" rx="7"/>
            <rect class="bus-bumper" x="52" y="284" width="30" height="14" rx="7"/>
            ${windows}
          </g>
          ${wheel(200)}${wheel(740)}
        </svg>
        <p class="bus-caption">${live.map((w) => `<span style="color:${w[2]}">${w[1]}</span>`).join(' · ')} <small>start a subordinate clause</small></p>
      </div>
      <div class="mat-info">${info}</div>`;
    const pick = (w) => {
      drawBus(year, unit, key, w === word ? null : w);
      const g = $(`[data-bus="${w}"]`, el);
      if (!g) return;
      g.focus({ preventScroll: true });
      if (w === word || !g.animate || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      $('.bus-body-g', el).animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-8px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-4px)' }, { transform: 'translateY(0)' }], { duration: 600, easing: 'ease-out' });
      $$('.bus-wheel', el).forEach((wh) => wh.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 600, easing: 'ease-in-out' }));
    };
    $$('[data-bus]', el).forEach((g) => {
      g.addEventListener('click', () => pick(g.dataset.bus));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(g.dataset.bus); } });
    });
    const say = $('[data-bus-say]', el); if (say) say.onclick = () => speak(it[4]);
    const go = $('[data-mat-build]', el);
    if (go) go.onclick = () => {
      sb.pattern = +go.dataset.matBuild; sb.chosen = []; sb.feedback = null;
      if (!/\/(spot|change)$/.test(location.hash)) { renderBuild(year, unit); } else location.hash = `#/builder/${year.id}/${unit.id}`;
      setTimeout(() => { const bb = $('.sb-build'); if (bb) bb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    };
  }

  // ---- Year 2 past tense jigsaws: drag (or tap) the past tense piece onto its present tense partner
  const JIG_COLOURS = ['#E8590C', '#2B8A3E', '#1971C2', '#C2255C', '#6741D9', '#B35C00'];
  const JIG_W = 150, JIG_H = 112;
  // a present piece has a knob on the right; a past piece has a matching socket on the left
  const jigKnob = `M3 3 H${JIG_W} V${JIG_H / 2 - 12} A16 16 0 1 1 ${JIG_W} ${JIG_H / 2 + 12} V${JIG_H - 3} H3 Z`;
  const jigSocket = `M3 3 H${JIG_W - 3} V${JIG_H - 3} H3 V${JIG_H / 2 + 12} A16 16 0 1 0 3 ${JIG_H / 2 - 12} Z`;
  function drawJigsaw(year, unit, key) {
    const el = $('#sb-mat-' + key);
    const M = SB.MATS[key];
    sb.jig = sb.jig || {};
    let st = sb.jig[key];
    const pairsOf = (set) => (M.sets[set].mix ? M.sets[set].mix.flatMap((k) => M.sets[k].pairs) : M.sets[set].pairs);
    const irregular = (id) => Object.values(M.sets).some((v) => v.irregular && v.pairs.some((p) => p[0] === id));
    const newRound = (set) => {
      const shuffle = (a) => a.slice().sort(() => Math.random() - 0.5);
      const grouped = () => {
        const groups = {}; M.sets[set].pairs.forEach((p) => { (groups[p[6]] = groups[p[6]] || []).push(p); });
        const pool = [], used = new Set();
        shuffle(Object.values(groups)).forEach((g) => { if (pool.length + g.length <= 6 && !g.some((p) => used.has(p[1]))) { pool.push(...g); g.forEach((p) => used.add(p[1])); } });
        return M.sets[set].ordered ? pool : shuffle(pool);
      };
      const pool = M.sets[set].grouped ? grouped() : M.sets[set].mix ? shuffle(M.sets[set].mix.flatMap((k) => shuffle(M.sets[k].pairs).slice(0, Math.ceil(6 / M.sets[set].mix.length)))).slice(0, 6) : shuffle(M.sets[set].pairs).slice(0, 6);
      // 'trickster' pieces: made-up past tenses (goed, runned) that fit nowhere
      // never a trickster spelled like a real piece in this round (hoping is real for 'hope' but a trickster for 'hop')
      const decoys = M.sets[set].decoys ? shuffle(pool).map((p) => p[5]).filter((w, i, a) => w && !pool.some((q) => q[1] === w) && a.indexOf(w) === i).slice(0, M.sets[set].decoys === true ? 2 : M.sets[set].decoys).map((w) => '~' + w) : [];
      sb.jig[key] = st = { set, round: pool.map((p) => p[0]), tray: shuffle(pool.map((p) => p[0]).concat(decoys)), placed: {}, selected: null, last: null, wrong: null };
    };
    if (!st || !M.sets[st.set]) newRound(Object.keys(M.sets)[0]);
    const trickOf = (id) => pairsOf(st.set).find((p) => p[5] === id.slice(1));
    const S = M.sets[st.set];
    const pair = (id) => (id[0] === '~' ? [trickOf(id)[0], id.slice(1), '', '', '', id.slice(1)] : pairsOf(st.set).find((p) => p[0] === id));
    const colourOf = (id) => JIG_COLOURS[st.round.indexOf(id) % JIG_COLOURS.length];
    const svg = (d, cls) => `<svg class="jz-shape" viewBox="0 0 ${d === jigKnob ? JIG_W + 28 : JIG_W} ${JIG_H}" preserveAspectRatio="none" aria-hidden="true"><path class="${cls}" d="${d}"/></svg>`;
    const pastPiece = (id, extra = '') => `<button class="jz-piece jz-past ${st.placed[id] ? 'done' : ''} ${st.selected === id ? 'sel' : ''}" data-jz-past="${id}" ${extra} style="--c:${colourOf(id)}" aria-label="${pair(id)[1]}${st.placed[id] ? ', matched' : ''}" aria-pressed="${st.selected === id}">${svg(jigSocket, 'jz-path')}<span class="jz-word ${S.picPieces ? (pair(id)[1].length >= 6 ? 'emo emo3' : 'emo') : pair(id)[1].length > 9 ? 'long' : pair(id)[1].length > 6 ? 'mid' : ''}${/^\S{11,}$/.test(pair(id)[1]) ? ' xlong' : ''}">${pair(id)[1]}</span></button>`;
    const rows = st.round.map((id) => {
      const [now, , pic] = pair(id);
      const done = st.placed[id];
      return `<div class="jz-row ${done ? 'done' : ''}" style="--c:${colourOf(id)}">
          <div class="jz-piece jz-now ${done ? 'done' : ''} ${S.clue ? 'jz-clue' : ''}" data-jz-now="${id}">${svg(jigKnob, 'jz-path')}<span class="jz-pic" aria-hidden="true">${pic}</span><span class="jz-word ${now.length > 9 ? 'long' : now.length > 6 ? 'mid' : ''}">${now}</span></div>
          ${done ? pastPiece(id, 'disabled') : `<button class="jz-slot ${st.selected ? 'ready' : ''}" data-jz-slot="${id}" aria-label="Put the ${S.slotWord || M.slotWord || 'past tense'} of ${now} here">${svg(jigSocket, 'jz-slot-path')}<span class="jz-q">?</span></button>`}
        </div>`;
    }).join('');
    const left = st.tray.filter((id) => !st.placed[id]);
    const all = st.round.every((id) => st.placed[id]);
    const tricks = st.tray.filter((id) => id[0] === '~').map((id) => id.slice(1));
    const last = st.last && pair(st.last);
    let msg;
    if (st.wrong) msg = `<p class="jz-msg bad">🤔 ${esc(st.wrong)}</p>`;
    else if (all) msg = `<p class="jz-msg good">🎉 All ${st.round.length} matched!${tricks.length ? ` 🕵️ And you left out the tricksters: ${tricks.map((t) => `‘${t}’`).join(', ').replace(/, ([^,]*)$/, ' and $1')}${S.trickEnd || ' aren’t real words.'}` : ''}</p>`;
    else if (last) msg = '';
    else msg = `<p class="jz-msg">💡 ${esc(S.tip)}</p>`;
    const lastHtml = last ? `<div class="jz-last" style="--c:${colourOf(last[0])}">
        ${S.clue ? `<span class="jz-last-pair"><b>${last[1]}</b></span>` : `<span class="jz-last-pair"><b>${last[0]}</b> → <b>${last[1]}</b></span>`}
        <span class="jz-last-sent">${esc(last[3]).replace(new RegExp(`(^|[^A-Za-z’'])(${last[1]})(?![A-Za-z’'])`, last[1] === 'I' ? '' : 'i'), '$1<mark>$2</mark>')}</span>
        ${last[4] ? `<span class="jz-rule">${esc(last[4])}</span>` : irregular(last[0]) ? '<span class="jz-rule irr">🔀 irregular: it changes!</span>' : st.set === 'mixed' ? '<span class="jz-rule reg">✅ regular: just add -ed</span>' : ''}
        <button class="btn small" data-jz-say aria-label="Hear the sentence">🔊</button>
      </div>` : '';
    const pi = unit.patterns.findIndex((q) => q.id === M.build);
    el.innerHTML = `
      <div class="jz">
        ${Object.values(M.sets).filter((v) => !v.hidden).length < 2 ? '' : `<div class="jz-sets" role="group" aria-label="Choose a set">${Object.entries(M.sets).filter(([, v]) => !v.hidden).map(([k, v]) => `<button class="chip ${k === st.set ? 'on' : ''}" data-jz-set="${k}" aria-pressed="${k === st.set}">${esc(v.label)}</button>`).join('')}</div>`}
        <div class="jz-board">${rows}</div>
        ${msg}${lastHtml}
        ${all ? `<div class="sb-actions" style="justify-content:center"><button class="btn primary" data-jz-new>🔀 New jigsaw</button>${pi >= 0 ? `<button class="btn" data-mat-build="${pi}">${esc(M.buildLabel || '🧱 Build a past tense sentence')}</button>` : ''}</div>`
          : `<p class="jz-tray-label">${esc(S.trayLabel || M.trayLabel || 'Past tense pieces:')}</p><div class="jz-tray">${left.map((id) => pastPiece(id)).join('')}</div><p class="jz-how">${esc(M.howTo || 'Drag a purple piece to its partner, or tap it and then tap the space.')}</p>`}
      </div>`;

    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // a piece that doesn't fit stretches back to the tray and settles with a little bounce
    const springFrom = (piece, from) => {
      const r = piece.getBoundingClientRect(), dx = from.left - r.left, dy = from.top - r.top;
      piece.animate([{ transform: `translate(${dx}px, ${dy}px) rotate(-3deg) scale(1.05)` }, { transform: `translate(${-dx * 0.07}px, ${-dy * 0.07}px) scale(.97, 1.04)`, offset: 0.72 }, { transform: 'none' }], { duration: 640, easing: 'cubic-bezier(.3, .9, .4, 1)' });
    };
    const tryMatch = (id, target, fromRect) => {
      if (id[0] === '~') {
        const real = trickOf(id);
        st.selected = null;
        st.wrong = S.trickMsg ? S.trickMsg(id.slice(1), real) : `‘${id.slice(1)}’ is a trickster. It isn’t a real word. The past tense of ‘${real[0]}’ is ‘${real[1]}’. Keep the tricksters in the tray.`;
        drawJigsaw(year, unit, key);
        const back = $(`.jz-tray [data-jz-past="${id}"]`, el);
        if (back && back.animate && !reduce) { if (fromRect) springFrom(back, fromRect); else back.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-10px) rotate(-3deg)' }, { transform: 'translateX(10px) rotate(3deg)' }, { transform: 'translateX(0)' }], { duration: 400 }); }
        return;
      }
      if (id === target) {
        st.placed[id] = true; st.selected = null; st.last = id; st.wrong = null;
        drawJigsaw(year, unit, key);
        const placed = $(`.jz-row [data-jz-past="${id}"]`, el), now = $(`[data-jz-now="${id}"]`, el);
        if (placed && placed.animate && !reduce) {
          if (fromRect) { const r = placed.getBoundingClientRect(); placed.animate([{ transform: `translate(${fromRect.left - r.left}px, ${fromRect.top - r.top}px)` }, { transform: 'translate(0, 0)' }], { duration: 320, easing: 'cubic-bezier(.3,.7,.4,1)' }); }
          [placed, now].forEach((p) => p && p.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 300, delay: fromRect ? 300 : 0, easing: 'ease-out' }));
          [placed, now].forEach((p) => p && p.animate([{ filter: 'drop-shadow(0 0 0 rgba(47, 158, 68, 0))' }, { filter: 'drop-shadow(0 0 14px rgba(47, 158, 68, .95))' }, { filter: 'drop-shadow(0 0 0 rgba(47, 158, 68, 0))' }], { duration: 700, delay: fromRect ? 300 : 0 }));
        }
        if (st.round.every((x) => st.placed[x])) setTimeout(celebrate, 350);
      } else {
        const [chosenNow, chosenPast] = pair(id);
        st.selected = null;
        st.wrong = S.wrongMsg ? S.wrongMsg(chosenNow, chosenPast, pair(target)) : irregular(id) ? `${SentenceBuilder.nopeLine()} ‘${chosenPast}’ is the past tense of ‘${chosenNow}’. It’s irregular, so it changes. Say it out loud: today I ${chosenNow}, yesterday I ${chosenPast}.`
          : st.set === 'tricky' ? `${SentenceBuilder.nopeLine('try')} ‘${chosenPast}’ is the past tense of ‘${chosenNow}’. Try again.` : `${SentenceBuilder.nopeLine('look')} ‘${chosenPast}’ is the past tense of ‘${chosenNow}’. Look for the verb hiding at the start.`;
        drawJigsaw(year, unit, key);
        const back = $(`.jz-tray [data-jz-past="${id}"]`, el);
        if (back && back.animate && !reduce) { if (fromRect) springFrom(back, fromRect); else back.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-10px) rotate(-3deg)' }, { transform: 'translateX(10px) rotate(3deg)' }, { transform: 'translateX(0)' }], { duration: 400 }); }
      }
    };

    $$('[data-jz-set]', el).forEach((b) => { b.onclick = () => { newRound(b.dataset.jzSet); drawJigsaw(year, unit, key); }; });
    const nw = $('[data-jz-new]', el); if (nw) nw.onclick = () => { newRound(st.set); drawJigsaw(year, unit, key); };
    const say = $('[data-jz-say]', el); if (say) say.onclick = () => speak(last[3]);
    $$('[data-jz-slot]', el).forEach((s) => { s.onclick = () => { if (st.selected) { const r = $(`.jz-tray [data-jz-past="${st.selected}"]`, el).getBoundingClientRect(); tryMatch(st.selected, s.dataset.jzSlot, r); } }; });
    $$('[data-jz-now]', el).forEach((n) => { n.onclick = () => { if (st.selected && !st.placed[n.dataset.jzNow]) { const r = $(`.jz-tray [data-jz-past="${st.selected}"]`, el).getBoundingClientRect(); tryMatch(st.selected, n.dataset.jzNow, r); } }; });
    // tray pieces: tap to pick up, or drag onto a space
    $$('.jz-tray [data-jz-past]', el).forEach((p) => {
      let start = null, ghost = null, moved = false;
      p.addEventListener('pointerdown', (e) => { start = { x: e.clientX, y: e.clientY, rect: p.getBoundingClientRect() }; moved = false; p.setPointerCapture(e.pointerId); });
      p.addEventListener('pointermove', (e) => {
        if (!start) return;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (!moved && Math.hypot(dx, dy) < 8) return;
        if (!moved) { moved = true; ghost = p.cloneNode(true); ghost.classList.add('jz-ghost'); ghost.style.width = start.rect.width + 'px'; ghost.style.height = start.rect.height + 'px'; document.body.appendChild(ghost); p.classList.add('lifted'); }
        ghost.style.transform = `translate(${start.rect.left + dx}px, ${start.rect.top + dy}px) rotate(-3deg)`;
        if (e.clientY > innerHeight - 70) window.scrollBy(0, 14); else if (e.clientY < 90) window.scrollBy(0, -14);   // scroll while dragging near the edge
        $$('.jz-slot', el).forEach((s) => { const r = s.getBoundingClientRect(); s.classList.toggle('over', e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom); });
      });
      const end = (e, cancel) => {
        if (!start) return;
        const wasMoved = moved; const g = ghost; start = null; ghost = null; moved = false;
        if (!wasMoved) { st.selected = st.selected === p.dataset.jzPast ? null : p.dataset.jzPast; st.wrong = null; drawJigsaw(year, unit, key); const again = $(`.jz-tray [data-jz-past="${p.dataset.jzPast}"]`, el); if (again) again.focus({ preventScroll: true }); return; }
        const gr = g.getBoundingClientRect(); g.remove(); p.classList.remove('lifted');
        const slot = cancel ? null : $$('[data-jz-slot], [data-jz-now]', el).find((s) => { const r = s.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
        $$('.jz-slot', el).forEach((s) => s.classList.remove('over'));
        if (slot) { const target = slot.dataset.jzSlot || slot.dataset.jzNow; if (!st.placed[target]) return tryMatch(p.dataset.jzPast, target, gr); }
        if (p.animate && !reduce) springFrom(p, gr);   // dropped somewhere else: back to the tray
      };
      p.addEventListener('pointerup', (e) => end(e, false));
      p.addEventListener('pointercancel', (e) => end(e, true));
      p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); st.selected = st.selected === p.dataset.jzPast ? null : p.dataset.jzPast; st.wrong = null; drawJigsaw(year, unit, key); const s = st.selected && $('.jz-slot', el); if (s) s.focus(); } });
    });
    const go = $('[data-mat-build]', el);
    if (go) go.onclick = () => {
      sb.pattern = +go.dataset.matBuild; sb.chosen = []; sb.feedback = null;
      if (!/\/(spot|change)$/.test(location.hash)) { renderBuild(year, unit); } else location.hash = `#/builder/${year.id}/${unit.id}`;
      setTimeout(() => { const bb = $('.sb-build'); if (bb) bb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    };
  }

  // ---- Year 2 pronoun picture cards: tap a card to see the pronoun take the place of a noun
  function drawPronounCards(year, unit, key, word) {
    const el = $('#sb-mat-' + key);
    const M = SB.MATS[key];
    const C = M.pcards;
    if (word && !C.some((c) => c[0] === word)) word = null;
    sb.matWords = sb.matWords || {};
    sb.matWords[key] = word;
    const groups = [...new Set(C.map((c) => c[4]))];
    const cards = groups.map((g) => `<div class="pc-group"><p class="pc-group-label">${esc(g)}</p><div class="pc-row">${C.filter((c) => c[4] === g).map(([w, pic, who, colour]) => `
        <button class="pc-card ${w === word ? 'on' : ''}" data-pc="${esc(w)}" aria-pressed="${w === word}" style="--c:${colour}" aria-label="${esc(w)}: ${esc(who)}">
          <span class="pc-pic ${pic.length > 2 ? 'two' : ''}" aria-hidden="true">${pic}</span><span class="pc-word">${esc(w)}</span><span class="pc-who">${esc(who)}</span>
        </button>`).join('')}</div></div>`).join('');
    const it = word && C.find((c) => c[0] === word);
    const mark = (text, w, colour) => esc(text).replace(new RegExp(`(^|[^A-Za-z])(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![A-Za-z])`, w === 'I' ? '' : 'i'), `$1<mark style="--mc:${colour}">$2</mark>`);
    let info = '<p class="mat-info-empty">👆 Tap a picture card.</p>';
    if (it) {
      const [w, pic, who, colour, , noun, first, second, build] = it;
      const pi = unit.patterns.findIndex((q) => q.id === build);
      const swap = noun ? `
          <div class="pc-story">
            <p class="pc-line"><span class="pc-line-pic" aria-hidden="true">${pic}</span> ${mark(first, noun, colour)}</p>
            <p class="pc-arrow" aria-hidden="true">⬇️</p>
            <p class="pc-line">${mark(second, w, colour)}</p>
          </div>
          <p class="pc-why">‘<strong>${esc(w[0].toUpperCase() + w.slice(1))}</strong>’ takes the place of ‘<strong>${esc(noun)}</strong>’, so we don’t repeat it.</p>`
        : `<div class="pc-story"><p class="pc-line"><span class="pc-line-pic" aria-hidden="true">${pic}</span> ${mark(second, w, colour)}</p></div>
          <p class="pc-why">${w === 'I' ? '‘<strong>I</strong>’ is about me, the person talking, and it is <strong>always a capital letter</strong>!' : '‘<strong>you</strong>’ is about the person I am talking to.'}</p>`;
      info = `<p class="mat-info-type" style="--mc:${colour}"><strong>${esc(w)}</strong>: ${esc(who)}</p>${swap}
        <div class="sb-actions" style="justify-content:center">
          <button class="btn small" data-pc-say>🔊 Hear it</button>
          ${pi >= 0 ? '<button class="btn small" data-mat-build="' + pi + '">🧱 Build with pronouns</button>' : ''}
        </div>`;
    }
    el.innerHTML = `<div class="pc-cards">${cards}</div><div class="mat-info pc-info">${info}</div>`;
    $$('[data-pc]', el).forEach((b) => { b.onclick = () => {
      drawPronounCards(year, unit, key, b.dataset.pc === word ? null : b.dataset.pc);
      const nb = $(`[data-pc="${b.dataset.pc}"]`, el);
      if (nb) { nb.focus({ preventScroll: true }); if (nb.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) nb.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08) rotate(-2deg)' }, { transform: 'scale(1)' }], { duration: 350, easing: 'ease-out' }); }
    }; });
    const say = $('[data-pc-say]', el); if (say) say.onclick = () => speak(it[6] ? `${it[6]} ${it[7]}` : it[7]);
    const go = $('[data-mat-build]', el);
    if (go) go.onclick = () => {
      sb.pattern = +go.dataset.matBuild; sb.chosen = []; sb.feedback = null;
      if (!/\/(spot|change)$/.test(location.hash)) { renderBuild(year, unit); } else location.hash = `#/builder/${year.id}/${unit.id}`;
      setTimeout(() => { const bb = $('.sb-build'); if (bb) bb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    };
  }

  // ---- Year 2 quantifier cards: see all / most / some as ten pictures, then play How many?
  function drawQuantCards(year, unit, key, word) {
    const el = $('#sb-mat-' + key);
    const M = SB.MATS[key];
    const Q = M.qcards;
    sb.qz = sb.qz || {};
    const qz = sb.qz[key];
    if (word && !Q.some((c) => c[0] === word)) word = null;
    sb.matWords = sb.matWords || {};
    sb.matWords[key] = word;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ten = (pic, n, places) => `<span class="qc-ten" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<span class="qc-item ${(places ? places.includes(i) : i < n) ? 'on' : 'off'}">${pic}</span>`).join('')}</span>`;
    const cards = Q.map(([w, colour, means, n]) => `
        <button class="qc-card ${w === word ? 'on' : ''}" data-qc="${w}" aria-pressed="${w === word}" style="--c:${colour}" aria-label="${w.toLowerCase()}: ${esc(means)}">
          <span class="qc-word">${w.toLowerCase()}</span>${ten('🍎', n)}<span class="qc-means">${esc(means)}</span>
        </button>`).join('');
    const it = word && Q.find((c) => c[0] === word);
    let info = '<p class="mat-info-empty">👆 Tap a card, or play the <strong>How many?</strong> game.</p>';
    if (qz) {
      const [pic, noun, rest] = M.quiz[qz.item];
      const answer = qz.n === 10 ? 'All' : qz.n >= 7 ? 'Most' : 'Some';
      const colourOf = (w) => Q.find((c) => c[0] === w)[1];
      const fb = qz.right ? `<p class="qc-fb good">🎉 Yes! <strong>${answer}</strong> of the ${noun} ${rest}. ${qz.n === 10 ? 'Every single one!' : `${qz.n} out of 10: ${Q.find((c) => c[0] === answer)[2]}.`}</p>`
        : qz.wrong ? `<p class="qc-fb bad">🤔 ${SentenceBuilder.nopeLine('look')} Count the bright ones: <strong>${qz.n} out of 10</strong>. ${qz.n === 10 ? 'That’s every single one, so it’s All.' : qz.n >= 7 ? 'That’s nearly all of them, so it’s Most.' : 'That’s a few, but not all, so it’s Some.'}</p>` : '';
      info = `<div class="qc-quiz" aria-live="polite">
          <p class="qc-q">🎯 How many?</p>
          <div class="qc-scene">${ten(pic, qz.n, qz.places)}</div>
          <p class="qc-sentence"><span class="qc-gap ${qz.right ? 'filled' : ''}" style="--c:${qz.right ? colourOf(answer) : '#868E96'}">${qz.right ? answer : '?'}</span> of the ${noun} ${rest}.</p>
          ${qz.right ? '' : `<div class="qc-choices">${Q.map(([w, colour]) => `<button class="qc-choice" data-qc-pick="${w}" style="--c:${colour}">${w}</button>`).join('')}</div>`}
          ${fb}
          <div class="sb-actions" style="justify-content:center">${qz.right ? '<button class="btn primary" data-qc-next>➡️ Next picture</button>' : ''}<button class="btn small" data-qc-stop>✖️ Stop the game</button></div>
        </div>`;
    } else if (it) {
      const [w, colour, means, n, pic, sentence, caption] = it;
      const pi = unit.patterns.findIndex((q) => q.id === M.build);
      info = `<p class="mat-info-type" style="--mc:${colour}"><strong>${w.toLowerCase()}</strong>: ${esc(means)}</p>
        <div class="qc-scene">${ten(pic, n)}</div>
        <p class="qc-sentence">${esc(sentence).replace(w, `<mark style="--mc:${colour}">${w}</mark>`)}</p>
        <p class="qc-caption">${esc(caption)}</p>
        <div class="sb-actions" style="justify-content:center">
          <button class="btn small" data-qc-say>🔊 Hear it</button>
          ${pi >= 0 ? `<button class="btn small" data-mat-build="${pi}">🧱 Build with quantifiers</button>` : ''}
        </div>`;
    }
    el.innerHTML = `
      <div class="qc-cards">${cards}</div>
      <div class="sb-actions" style="justify-content:center;margin:12px 0 0">${qz ? '' : '<button class="btn primary" data-qc-start>🎯 How many? game</button>'}</div>
      <div class="mat-info qc-info">${info}</div>`;

    const pop = (b) => { if (b && b.animate && !reduce) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' }); };
    const bounce = () => { if (reduce) return; $$('.qc-scene .qc-item.on', el).forEach((x, i) => x.animate && x.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-8px)' }, { transform: 'translateY(0)' }], { duration: 380, delay: i * 40, easing: 'ease-out' })); };
    const newQ = () => {
      const counts = [10, 10, 7, 8, 8, 9, 2, 3, 3, 4];   // never 5 or 6: half-ish is neither clearly most nor clearly some
      const n = counts[Math.floor(Math.random() * counts.length)];
      let item; do { item = Math.floor(Math.random() * M.quiz.length); } while (qz && item === qz.item && M.quiz.length > 1);
      const places = Array.from({ length: 10 }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, n);
      sb.qz[key] = { item, n, places, right: false, wrong: null };
      drawQuantCards(year, unit, key, null);
    };
    $$('[data-qc]', el).forEach((b) => { b.onclick = () => { sb.qz[key] = null; drawQuantCards(year, unit, key, b.dataset.qc === word ? null : b.dataset.qc); pop($(`[data-qc="${b.dataset.qc}"]`, el)); bounce(); }; });
    const st = $('[data-qc-start]', el); if (st) st.onclick = newQ;
    const nx = $('[data-qc-next]', el); if (nx) nx.onclick = newQ;
    const sp = $('[data-qc-stop]', el); if (sp) sp.onclick = () => { sb.qz[key] = null; drawQuantCards(year, unit, key, null); };
    $$('[data-qc-pick]', el).forEach((b) => { b.onclick = () => {
      const answer = qz.n === 10 ? 'All' : qz.n >= 7 ? 'Most' : 'Some';
      if (b.dataset.qcPick === answer) { qz.right = true; qz.wrong = null; drawQuantCards(year, unit, key, null); bounce(); celebrate(); }
      else { qz.wrong = b.dataset.qcPick; drawQuantCards(year, unit, key, null); const nb = $(`[data-qc-pick="${b.dataset.qcPick}"]`, el); if (nb && nb.animate && !reduce) nb.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 350 }); }
    }; });
    const say = $('[data-qc-say]', el); if (say) say.onclick = () => speak(it[5]);
    const go = $('[data-mat-build]', el);
    if (go) go.onclick = () => {
      sb.pattern = +go.dataset.matBuild; sb.chosen = []; sb.feedback = null;
      if (!/\/(spot|change)$/.test(location.hash)) { renderBuild(year, unit); } else location.hash = `#/builder/${year.id}/${unit.id}`;
      setTimeout(() => { const bb = $('.sb-build'); if (bb) bb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    };
  }

  // ---- Climb the ladder: put words in order, weakest first
  function drawLadder(year, unit, key, at) {
    const el = $('#sb-mat-' + key), M = SB.MATS[key], n = at || 0, S = M.ladder[n];
    const mix = () => { let a; do { a = S.words.map((w) => [Math.random(), w]).sort((p, q) => p[0] - q[0]).map((p) => p[1]); } while (a.every((w, i) => w === S.words[i])); return a; };
    const pool = mix(), done = [];
    const say = (html) => { $('.ld-msg', el).innerHTML = html; };
    // each rung is a stronger tint of the ladder's colour; the text turns white once that is easier to read
    const tint = (i) => { const t = 0.18 + (0.82 * i) / (S.words.length - 1); return [1, 3, 5].map((k) => Math.round(parseInt(S.colour.slice(k, k + 2), 16) * t + 255 * (1 - t))); };
    const light = (rgb) => { const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    el.innerHTML = `
      <div class="jz-sets" role="group" aria-label="Choose a ladder">${M.ladder.map((s, i) => `<button class="chip" data-ld-set="${i}" aria-pressed="${i === n}">${esc(s.label)}</button>`).join('')}</div>
      <div class="ld" style="--lc:${S.colour}">
        <div class="ld-ladder"><p class="ld-end">${esc(S.high)}</p><ol class="ld-rungs" reversed>${S.words.map((_, i) => i).reverse().map((i) => `<li data-ld-rung="${i}"><span class="ld-n">${i + 1}</span></li>`).join('')}</ol><p class="ld-end">${esc(S.low)}</p></div>
        <div class="ld-side"><div class="ld-pool" role="group" aria-label="Words to put in order">${pool.map((w) => `<button data-ld="${esc(w[0])}">${esc(w[0])}</button>`).join('')}</div><div class="ld-msg" aria-live="polite"><p>Which word is the <strong>${esc(S.low)}</strong>? Tap it first.</p></div></div>
      </div>`;
    const about = (w) => `<p><strong>${esc(w[0])}</strong>: ${esc(w[1])}</p><p class="ld-ex">${esc(w[2]).replace(new RegExp(`\\b${w[0]}\\b`, 'i'), '<mark>$&</mark>')}</p>`;
    const finish = () => {
      const pi = unit.patterns.findIndex((q) => q.id === M.build);
      $('.ld-pool', el).innerHTML = `<button class="btn small" data-ld-again>🔁 Play again</button>${n + 1 < M.ladder.length ? '<button class="btn small primary" data-ld-next>➡️ Next ladder</button>' : ''}${pi >= 0 ? `<button class="btn small" data-mat-build="${pi}">🧱 Build a sentence</button>` : ''}`;
      say('<p>The ladder is complete. Tap a word on the ladder to see what it means.</p>');
      $('[data-ld-again]', el).onclick = () => drawLadder(year, unit, key, n);
      const nx = $('[data-ld-next]', el); if (nx) nx.onclick = () => drawLadder(year, unit, key, n + 1);
      wireBuild(el, year, unit);
      celebrate();
    };
    $$('[data-ld-set]', el).forEach((b) => { b.onclick = () => { drawLadder(year, unit, key, +b.dataset.ldSet); const again = $(`[data-ld-set="${b.dataset.ldSet}"]`, el); if (again) again.focus({ preventScroll: true }); }; });
    $$('[data-ld]', el).forEach((b) => { b.onclick = () => {
      const w = S.words.find((x) => x[0] === b.dataset.ld), want = S.words[done.length];
      if (w !== want) { b.classList.add('no'); say(`<p>Not yet. <strong>${esc(w[0])}</strong>: ${esc(w[1])}</p><p>Which word comes before it?</p>`); return; }
      $$('[data-ld].no', el).forEach((x) => x.classList.remove('no'));
      const i = done.length; done.push(w); b.disabled = true; b.classList.add('used');
      const r = $(`[data-ld-rung="${i}"]`, el); r.classList.add('on'); const c = tint(i); r.style.background = `rgb(${c.join()})`; r.classList.toggle('dark', light(c) < 0.18);
      r.innerHTML = `<button data-ld-word="${i}"><span class="ld-n">${i + 1}</span>${esc(w[0])}</button>`;
      $('button', r).onclick = () => { say(about(w) + '<button class="btn small" data-ld-say>🔊 Hear it</button>'); $('[data-ld-say]', el).onclick = () => speak(`${w[0]}. ${w[2]}`); };
      if (done.length === S.words.length) finish(); else say(`${about(w)}<p>Which word comes next?</p>`);
    }; });
  }
  function wireBuild(el, year, unit) {
    const go = $('[data-mat-build]', el);
    if (go) go.onclick = () => {
      sb.pattern = +go.dataset.matBuild; sb.chosen = []; sb.feedback = null;
      if (!/\/(spot|change)$/.test(location.hash)) renderBuild(year, unit); else location.hash = `#/builder/${year.id}/${unit.id}`;
      setTimeout(() => { const bb = $('.sb-build'); if (bb) bb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    };
  }

  // ---- Rule detective: look, work out the rule, test it, find the exception
  function drawDetective(year, unit, key, at) {
    const el = $('#sb-mat-' + key), M = SB.MATS[key], n = at || 0, C = M.detective[n];
    const mix = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    const STEPS = ['Look', 'Work out the rule', 'Test it', 'Find the exception'];
    const rule = C.rules.find((r) => r[1])[0]; let step = 0, t = 0;
    el.innerHTML = `
      <div class="jz-sets" role="group" aria-label="Choose a case">${M.detective.map((c, i) => `<button class="chip" data-dt-set="${i}" aria-pressed="${i === n}">${esc(c.name)}</button>`).join('')}</div>
      <ol class="dt-steps">${STEPS.map((s) => `<li>${s}</li>`).join('')}</ol>
      <div class="dt-look">${C.look.map((g, i) => `<div><b>Group ${i + 1}</b>${g.map((w) => `<span>${esc(w)}</span>`).join('')}</div>`).join('')}</div>
      <div class="dt-rule" hidden></div><div class="dt-task"></div><div class="dt-fb" aria-live="polite"></div>`;
    const task = $('.dt-task', el), fb = $('.dt-fb', el);
    const mark = () => $$('.dt-steps li', el).forEach((li, i) => { li.className = i < step ? 'done' : i === step ? 'now' : ''; if (i === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    const next = (label, fn) => { const b = document.createElement('button'); b.className = 'btn small primary'; b.textContent = label; b.onclick = () => { fb.innerHTML = ''; fn(); }; fb.appendChild(b); };
    const pick = (list, right, why, after) => {   // one question: a wrong choice explains itself, the right one moves on
      $$('[data-dt]', task).forEach((b) => { b.onclick = () => {
        const w = list[+b.dataset.dt], ok = right(w);
        b.classList.add(ok ? 'ok' : 'no'); fb.innerHTML = `<p>${ok ? 'Yes. ' : 'Not this one. '}${esc(why(w))}</p>`;
        if (!ok) { b.disabled = true; return; }
        $$('[data-dt]', task).forEach((x) => { x.disabled = true; }); after();
      }; });
    };
    const buttons = (list, text, cls) => `<div class="dt-opts ${cls || ''}">${list.map((x, i) => `<button data-dt="${i}">${esc(text(x))}</button>`).join('')}</div>`;
    const look = () => { step = 0; mark(); task.innerHTML = '<p class="dt-q">What is different about the two groups? Look at the ends of the words.</p><button class="btn primary" data-dt-go>I have an idea</button>'; $('[data-dt-go]', el).onclick = find; };
    const find = () => { step = 1; mark(); const l = mix(C.rules); task.innerHTML = `<p class="dt-q">Which rule fits every word?</p>${buttons(l, (r) => r[0], 'long')}`;
      pick(l, (r) => r[1], (r) => r[2], () => { const r = $('.dt-rule', el); r.hidden = false; r.innerHTML = `<b>The rule</b> ${esc(rule)}`; next('Test the rule', test); }); };
    const test = () => { step = 2; mark(); const [base, right, wrong, why] = C.tests[t], l = mix([right, wrong]);
      task.innerHTML = `<p class="dt-q"><small>Test ${t + 1} of ${C.tests.length}</small>${esc(base)} → ?</p>${buttons(l, (x) => x)}`;
      pick(l, (x) => x === right, () => why, () => { t++; if (t < C.tests.length) next('Next word', test); else next('Find the exception', odd); }); };
    const odd = () => { step = 3; mark(); const [words, ans, why] = C.odd, l = mix(words); task.innerHTML = `<p class="dt-q">Which word breaks the rule?</p>${buttons(l, (x) => x)}`;
      pick(l, (x) => x === ans, (x) => (x === ans ? why : `‘${x}’ follows the rule.`), () => {
        step = 4; mark(); const pi = unit.patterns.findIndex((q) => q.id === M.build);
        const box = document.createElement('div'); box.className = 'sb-actions';
        box.innerHTML = `${n + 1 < M.detective.length ? '<button class="btn small primary" data-dt-next>➡️ Next case</button>' : ''}<button class="btn small" data-dt-again>🔁 Start again</button>${pi >= 0 ? `<button class="btn small" data-mat-build="${pi}">🧱 Build a sentence</button>` : ''}`;
        fb.appendChild(box); const nx = $('[data-dt-next]', el); if (nx) nx.onclick = () => drawDetective(year, unit, key, n + 1);
        $('[data-dt-again]', el).onclick = () => drawDetective(year, unit, key, n); wireBuild(el, year, unit); celebrate();
      }); };
    $$('[data-dt-set]', el).forEach((b) => { b.onclick = () => { drawDetective(year, unit, key, +b.dataset.dtSet); const again = $(`[data-dt-set="${b.dataset.dtSet}"]`, el); if (again) again.focus({ preventScroll: true }); }; });
    look();
  }

  function drawMat(year, unit, key, word) {
    const el = $('#sb-mat-' + key);
    if (!el) return;
    const M = SB.MATS[key];
    if (M.book) return drawHomoBook(year, unit, key);
    if (M.rainbow) return drawRainbow(year, unit, key, word);
    if (M.bus) return drawBus(year, unit, key, word);
    if (M.jigsaw) return drawJigsaw(year, unit, key);
    if (M.ladder) return drawLadder(year, unit, key);
    if (M.detective) return drawDetective(year, unit, key);
    if (M.pcards) return drawPronounCards(year, unit, key, word);
    if (M.qcards) return drawQuantCards(year, unit, key, word);
    if (M.bursts) return drawBursts(year, unit, key, word);
    if (M.scene) return drawPrepScene(year, unit, key, word);
    if (M.tenseGrid) return drawTenseGrid(year, unit, key, word);
    if (M.poster) return drawPoster(year, unit, key, word);
    if (M.tabs) return drawTabs(year, unit, key, word);
    const C = M.types;
    if (word && !M.order.some((x) => C[x].words.includes(word))) word = null;
    sb.matWords = sb.matWords || {};
    sb.matWords[key] = word;
    const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let info = '<p class="mat-info-empty">Tap a word to see an example.</p>';
    if (word) {
      const k = M.order.find((x) => C[x].words.includes(word));
      const ex = M.example(word);
      // highlight it: up to the comma if it starts the sentence, otherwise just the word
      const re = new RegExp(`(^|[.!?]\\s+)(${reEsc(word)}[^,.!?]*)(,)|\\b(${reEsc(word)})\\b`, 'i');
      const m = re.exec(ex);
      let html = esc(ex);
      const given = M.highlight ? M.highlight(word) : '';
      if (given && ex.includes(given)) {
        const at = ex.indexOf(given);
        html = esc(ex.slice(0, at)) + `<mark style="--mc:${C[k].colour};--ms:${C[k].soft}">${esc(given)}</mark>` + esc(ex.slice(at + given.length));
      } else if (M.markAll) {
        html = esc(ex).replace(new RegExp(`\\b(${reEsc(esc(word))})\\b`, 'gi'), `<mark style="--mc:${C[k].colour};--ms:${C[k].soft}">$1</mark>`);
      } else if (m) {
        const hit = m[2] || m[4];
        const at = m.index + (m[1] ? m[1].length : 0);
        html = esc(ex.slice(0, at)) + `<mark style="--mc:${C[k].colour};--ms:${C[k].soft}">${esc(hit)}</mark>` + esc(ex.slice(at + hit.length));
      }
      const pid = M.patternId(k, word);
      const pi = pid ? unit.patterns.findIndex((q) => q.id === pid) : -1;
      const does = M.wordDoes ? M.wordDoes(word) : C[k].does;
      const what = M.what(C[k].label.toLowerCase(), word);
      info = `
        <p class="mat-info-type" style="--mc:${C[k].colour}"><strong>${esc(word)}</strong>: ${esc(what)}. It ${esc(does)}.</p>
        <p class="mat-info-ex">${html}</p>
        <div class="sb-actions" style="justify-content:center">
          <button class="btn small" data-mat-say>🔊 Hear it</button>
          ${pi >= 0 ? `<button class="btn small" data-mat-build="${pi}">🧱 Build with ${esc(M.buildWith ? M.buildWith(k, word) : M.letters || M.cards ? `‘${word}’` : what)}</button>` : ''}
        </div>`;
    }
    el.innerHTML = `
      ${M.cards ? `<div class="mat-cards ${M.cardCols === 5 ? 'five' : ''}">${M.order.map((k) => `<button class="mat-card ${C[k].words[0] === word ? 'on' : ''}" data-mat="${esc(C[k].words[0])}" aria-pressed="${C[k].words[0] === word}" style="--mc:${C[k].colour};--ms:${C[k].soft}"><span class="mc-word">${esc(C[k].label)}</span><span class="mc-does">${esc(C[k].does)}</span></button>`).join('')}</div>` : `<div class="mat-grid ${M.letters ? 'letters' : ''} ${M.gridClass || ''} ${M.order.length === 5 ? 'five' : ''}" style="--n:${M.order.length}">${M.order.map((k) => `
        <div class="mat-box" style="--mc:${C[k].colour};--ms:${C[k].soft}">
          <h3>${esc(C[k].label)}${C[k].name ? `<span class="mat-name">${esc(C[k].name)}</span>` : ''}</h3>
          <div class="mat-words">${C[k].words.map((w) => `<button class="mat-word ${w === word ? 'on' : ''}" data-mat="${esc(w)}" aria-pressed="${w === word}">${M.emoji && M.emoji[w] ? `<span aria-hidden="true">${M.emoji[w]}</span> ` : ''}${esc(w)}${M.from ? `<span class="mat-from">${esc(M.from(w))}</span>` : ''}</button>`).join('')}</div>
          ${C[k].eg ? `<div class="mat-box-eg">${[].concat(C[k].eg).map((e) => `<p>${esc(e).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</p>`).join('')}</div>` : ''}
          ${C[k].use ? `<p class="mat-box-use">${esc(C[k].use)}</p>` : ''}
        </div>`).join('')}
      </div>`}
      ${M.note && !M.tabs && !M.tenseGrid ? `<p class="pt-note">💡 ${esc(M.note)}</p>` : ''}
      <div class="mat-info" aria-live="polite">${info}</div>
      ${M.steps ? `<details class="seat-steps"${word ? '' : ' open'}><summary>🪜 SEAT step by step</summary><ol>${M.steps.map(([l, name, t]) => `<li><span class="seat-step" style="--mc:${C[l].colour}">${esc(l)}</span><span class="seat-step-name">${esc(name)}</span><span class="seat-line">${t.split('|').map((bit, n, arr) => {
        // |E|text| marks a coloured part
        if (n % 3 === 1 && C[bit]) return '';
        if (n % 3 === 2 && C[arr[n - 1]]) return `<span style="color:${C[arr[n - 1]].colour};font-weight:700">${esc(bit)}</span>`;
        return `<span style="color:${C.S.colour}">${esc(bit)}</span>`;
      }).join('')}</span></li>`).join('')}</ol></details>` : ''}`;
    $$('[data-mat]', el).forEach((b) => { b.onclick = () => { drawMat(year, unit, key, b.dataset.mat); const i = $('.mat-info', el); if (i && i.getBoundingClientRect().top > innerHeight - 120) i.scrollIntoView({ block: 'center', behavior: 'smooth' }); }; });
    const say = $('[data-mat-say]', el); if (say) say.onclick = () => speak(M.example(word));
    const go = $('[data-mat-build]', el);
    if (go) go.onclick = () => {
      sb.pattern = +go.dataset.matBuild; sb.chosen = []; sb.feedback = null;
      if (!/\/(spot|change)$/.test(location.hash)) { renderBuild(year, unit); } else location.hash = `#/builder/${year.id}/${unit.id}`;
      setTimeout(() => { const bb = $('.sb-build'); if (bb) bb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
    };
  }

  // ---------------------------------------------------------- the modal verb gauge (weakest → strongest)
  const GAUGE_COLOURS = ['#00924A', '#2BA84A', '#5CB947', '#8DC63F', '#F9C93C', '#F7A93B', '#F37A2E', '#F05A28', '#E8222A'];
  function drawGauge(word, fromBuild) {
    const el = $('#sb-gauge');
    if (!el) return;
    const scale = SB.MODAL_SCALE;
    const n = scale.length;
    const idx = scale.findIndex(([w]) => w === word);
    sb.gauge = word; sb.gaugeShown = word;
    const cx = 380, cy = 300, R = 190, r = 110;
    const pt = (rad, a) => [cx + rad * Math.cos(a), cy - rad * Math.sin(a)];
    const seg = (i) => {
      const a0 = Math.PI - (i * Math.PI) / n, a1 = Math.PI - ((i + 1) * Math.PI) / n;
      const [x0, y0] = pt(R, a0), [x1, y1] = pt(R, a1), [x2, y2] = pt(r, a1), [x3, y3] = pt(r, a0);
      return `<path d="M${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} L${x2} ${y2} A${r} ${r} 0 0 0 ${x3} ${y3} Z" fill="${GAUGE_COLOURS[i]}" stroke="#fff" stroke-width="3"/>`;
    };
    const labels = scale.map(([w], i) => {
      const a = Math.PI - ((i + 0.5) * Math.PI) / n;
      const x = cx + (R + 118) * Math.cos(a), y = cy - (R + 48) * Math.sin(a);   // an oval, so the labels don't overlap
      const wid = 22 + w.length * 12;
      const on = i === idx;
      return `<g class="gauge-word ${on ? 'on' : ''}" role="button" tabindex="0" data-modal="${esc(w)}" aria-label="${esc(w)}: ${esc(scale[i][1])}" aria-pressed="${on}">
        <rect x="${x - wid / 2}" y="${y - 19}" width="${wid}" height="38" rx="10" fill="${on ? GAUGE_COLOURS[i] : '#fff'}" stroke="${GAUGE_COLOURS[i]}" stroke-width="4"/>
        <text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="800" fill="${on && i !== 3 && i !== 4 && i !== 5 ? '#fff' : '#14213D'}">${esc(w)}</text></g>`;
    }).join('');
    const ang = idx >= 0 ? 180 - ((idx + 0.5) * 180) / n : 90;
    el.innerHTML = `
      <svg class="gauge-svg" viewBox="0 0 760 330" role="group" aria-label="Modal verb strength gauge, from might (weakest) to have to (strongest)">
        <path d="M${cx - R - 8} ${cy} A${R + 8} ${R + 8} 0 0 1 ${cx + R + 8} ${cy}" fill="none" stroke="#555" stroke-width="4"/>
        ${scale.map((_, i) => seg(i)).join('')}
        <path d="M${cx - r + 8} ${cy} A${r - 8} ${r - 8} 0 0 1 ${cx + r - 8} ${cy}" fill="none" stroke="#555" stroke-width="4"/>
        <g class="gauge-needle ${idx >= 0 ? '' : 'idle'}" style="transform: rotate(${-ang + 90}deg)">
          <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - R + 14}" stroke="#14213D" stroke-width="7" stroke-linecap="round"/>
        </g>
        <circle cx="${cx}" cy="${cy}" r="16" fill="#14213D"/>
        <text x="${cx - R}" y="${cy + 26}" text-anchor="middle" font-size="15" font-weight="700" fill="#4A5672">weakest</text>
        <text x="${cx + R}" y="${cy + 26}" text-anchor="middle" font-size="15" font-weight="700" fill="#4A5672">strongest</text>
        ${labels}
      </svg>
      <div class="gauge-chips" role="group" aria-label="Modal verbs from weakest to strongest">${scale.map(([w], i) => `<button class="gauge-chip ${i === idx ? 'on' : ''}" data-modal="${esc(w)}" aria-pressed="${i === idx}" style="--gc:${GAUGE_COLOURS[i]}">${esc(w)}</button>`).join('<span class="gauge-arrow" aria-hidden="true">→</span>')}</div>
      <div class="gauge-info" aria-live="polite">${idx >= 0
        ? `<strong style="--gc:${GAUGE_COLOURS[idx]}" class="gauge-chosen">${esc(scale[idx][0])}</strong> ${esc(scale[idx][1])} <span class="gauge-ex">e.g. ${esc(scale[idx][2])}</span> <button class="icon-btn" id="gauge-say" aria-label="Hear the example">🔊</button>`
        : (word ? `<strong>${esc(word)}</strong> ${word === 'won’t' ? 'says it is not going to happen. It’s off the bottom of the scale!' : ''}` : 'Tap a modal verb on the gauge.')}</div>`;
    $$('[data-modal]', el).forEach((g) => {
      const go = () => { drawGauge(g.dataset.modal); };
      g.onclick = go;
      g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    });
    const say = $('#gauge-say', el); if (say) say.onclick = () => speak(scale[idx][2]);
    if (fromBuild && idx >= 0) el.classList.add('pulse');
  }

  function chooseLine(lab) {
    if (/^(item|bullet) /.test(lab)) return `Choose ${lab}`;
    if (/\s/.test(lab) || /[^s]s$/.test(lab)) return `Choose the ${lab}`;
    return `Choose ${/^[aeiou]/i.test(lab) ? 'an' : 'a'} ${lab}`;
  }

  // finish a sentence at random from what has been chosen so far
  function sbFinish(p, start) {
    for (let tries = 0; tries < 200; tries++) {
      const chosen = start.slice();
      let ok = true;
      for (let i = chosen.length; i < p.slots.length; i++) {
        const good = SB.options(p, i, chosen).shown.filter((op) => !SB.problem(p, i, op, chosen));
        if (!good.length) { ok = false; break; }
        chosen.push(good[Math.floor(Math.random() * good.length)]);
      }
      if (ok) return chosen;
    }
    return null;
  }

  // ---------------------------------------------------------- Spot it
  const SPOT_EXTRAS = ['noun', 'verb', 'adjective', 'adverb', 'determiner', 'pronoun', 'preposition', 'propernoun', 'conjc', 'conjs'];
  const SPOT_EXTRAS_Y4 = ['subject', 'object', 'mainclause', 'subclause', 'nounphrase', 'verb', 'adjective', 'determiner', 'speech', 'conjs'];
  const SPOT_EXTRAS_Y6 = ['mainclause', 'subclause', 'relclause', 'parenthesis', 'subject', 'object', 'conjs', 'relpron', 'linker', 'nounphrase'];
  function sbSpotFrom(p, chosen, yearId) {
    const items = chosen.map((c, i) => ({ w: c.w, part: SB.partOf(p.slots[i], c), emoji: c.emoji }));
    items.forEach((it) => { it.done = it.part === 'punct'; it.miss = 0; });
    const parts = Array.from(new Set(items.filter((it) => !it.done).map((it) => it.part)));
    for (const x of (['y5', 'y6'].includes(yearId) ? SPOT_EXTRAS_Y6 : yearId === 'y4' ? SPOT_EXTRAS_Y4 : SPOT_EXTRAS)) { if (parts.length >= 6) break; if (!parts.includes(x)) parts.push(x); }
    const order = Object.keys(SB.PARTS);
    parts.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    return { text: SB.text(chosen, p), items, parts, sel: null, selPart: null, msg: null, good: null };
  }
  function renderSpot(year, unit) {
    if (!sb.spot) {
      const p = unit.patterns[Math.floor(Math.random() * unit.patterns.length)];
      sb.spot = sbSpotFrom(p, SB.randomBuild(p), year.id);
    }
    const s = sb.spot;
    const left = s.items.filter((it) => !it.done).length;
    const total = s.items.filter((it) => it.part !== 'punct').length;
    const firstTime = s.items.filter((it) => it.part !== 'punct' && it.miss === 0).length;
    const body = $('#sb-body');
    body.innerHTML = `
      <p class="sb-blurb">${left ? 'Tap a part of the sentence, then tap its label below. Can you match them all?' : ''}</p>
      <div class="card sb-build">
        <div class="sb-frame">
          ${s.items.map((it, i) => it.done
            ? sbCell(it.part, it.w, { emoji: it.emoji, cellCls: 'is-done' })
            : `<span class="sb-cell"><button class="sb-tile sh-rect sb-blank ${s.sel === i ? 'sel' : ''}" data-item="${i}" aria-pressed="${s.sel === i}">${it.emoji ? `<span class="sb-emo" aria-hidden="true">${it.emoji}</span>` : ''}<span class="sb-w">${esc(it.w)}</span></button><span class="sb-lab sb-q">?</span></span>`).join('')}
        </div>
      </div>
      ${s.msg ? `<div class="sb-feedback ${s.good ? 'good' : 'bad'}" role="status">${s.good ? '✅' : '🤔'} ${esc(s.msg)}</div>` : '<div class="sb-feedback-space"></div>'}
      ${left ? `
        <div class="sb-choose">
          <h3>Which part is it?</h3>
          <div class="sb-palette">${s.parts.map((k) => `<button class="sb-pal ${s.selPart === k ? 'sel' : ''}" data-ppart="${k}" aria-pressed="${s.selPart === k}">${sbTile(k, SB.PARTS[k].name, { cls: 'sb-small' })}</button>`).join('')}</div>
        </div>` : `
        <div class="card sb-done">
          <p class="sb-done-big">🌟 You spotted them all!</p>
          <p class="sb-done-sent">${esc(s.text)}</p>
          <p class="muted" style="margin:0 0 14px">${firstTime} out of ${total} right first time.</p>
          <div class="sb-actions">
            <button class="btn primary" id="sb-next">🔍 Next sentence</button>
            <button class="btn" id="sb-hear">🔊 Hear it</button>
            <button class="btn ghost" id="sb-build">🧱 Build my own</button>
          </div>
        </div>`}
      <div class="sb-actions sb-tools">${left ? '<button class="btn small ghost" id="sb-hear2">🔊 Hear it</button><button class="btn small ghost" id="sb-skip">⏭️ New sentence</button>' : ''}</div>`;

    const rerender = () => renderSpot(year, unit);
    const tryMatch = () => {
      if (s.sel == null || !s.selPart) return;
      const it = s.items[s.sel];
      const P = SB.PARTS[it.part];
      if (s.selPart === it.part) {
        it.done = true;
        s.good = true;
        s.msg = `Yes! ‘${it.w}’ is ${/^[aeiou]/i.test(P.name) ? 'an' : 'a'} ${P.name} (${P.kid}).`;
      } else {
        it.miss++;
        s.good = false;
        const W = SB.PARTS[s.selPart];
        s.msg = `${SentenceBuilder.nopeLine()} ‘${it.w}’ isn’t ${/^[aeiou]/i.test(W.name) ? 'an' : 'a'} ${W.name}. Clue: ${P.test}`;
      }
      s.sel = null; s.selPart = null;
      rerender();
      if (!s.items.some((x) => !x.done)) celebrate();
    };
    $$('[data-item]', body).forEach((b) => { b.onclick = () => { s.sel = s.sel === +b.dataset.item ? null : +b.dataset.item; s.msg = null; if (s.selPart) tryMatch(); else rerender(); }; });
    $$('[data-ppart]', body).forEach((b) => {
      b.onclick = () => {
        s.selPart = b.dataset.ppart;
        if (s.sel == null) {
          // a part was chosen first – if only one part of the sentence is left, use it; otherwise wait for a word
          const open = s.items.map((x, i) => (x.done ? -1 : i)).filter((i) => i >= 0);
          if (open.length === 1) s.sel = open[0];
          else { s.msg = 'Now tap the part of the sentence that matches.'; s.good = true; rerender(); return; }
        }
        tryMatch();
      };
    });
    const on = (id, fn) => { const el = $('#' + id, body); if (el) el.onclick = fn; };
    on('sb-hear', () => speak(s.text));
    on('sb-hear2', () => speak(s.text));
    on('sb-next', () => { sb.spot = null; rerender(); });
    on('sb-skip', () => { sb.spot = null; rerender(); });
    on('sb-build', () => { sb.chosen = []; sb.feedback = null; location.hash = `#/builder/${year.id}/${unit.id}`; });
  }

  // ---------------------------------------------------------- confetti
  function celebrate() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas');
    c.className = 'confetti';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    const ctx = c.getContext('2d');
    const W = c.width = window.innerWidth;
    const H = c.height = window.innerHeight;
    const colours = ['#F08C2E', '#2F9E44', '#E0B400', '#1C7ED6', '#D6336C', '#7048E8', '#0C8599', '#E03131'];
    const bits = Array.from({ length: 140 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35,
      vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 14 - 4,
      r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      w: 6 + Math.random() * 6, h: 10 + Math.random() * 8, col: colours[Math.floor(Math.random() * colours.length)],
    }));
    const start = performance.now();
    (function frame(t) {
      const age = t - start;
      ctx.clearRect(0, 0, W, H);
      bits.forEach((b) => {
        b.vy += 0.35; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r);
        ctx.globalAlpha = Math.max(0, 1 - age / 2600);
        ctx.fillStyle = b.col; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.restore();
      });
      if (age < 2600) requestAnimationFrame(frame); else c.remove();
    })(start);
  }

  // ================================================================ WRITING FOR A PURPOSE
  // Year → type of writing → Read, Plan, Write, Check. The content is in writing.js.
  // Drafts are kept on this device under 'writing'; each box is safety-checked before it is kept.
  const WR = window.Writing;
  const WR_STEPS = [['read', 'Read', 'See an example', 'book-open'], ['plan', 'Plan', 'Collect your ideas', 'layers'], ['write', 'Write', 'One part at a time', 'pen-line'], ['check', 'Check', 'Read and improve', 'circle-check']];
  const wrSafe = (t) => (window.Safety.check(t || '') ? '' : t || '');
  function wrDraft(key) {
    const d = (store.get('writing', {}) || {})[key] || {};
    const n = WR.PLANS[key.split('/')[1]].parts.length;
    const fill = (a) => Array.from({ length: n }, (_, i) => wrSafe(a && a[i]));
    return { plan: fill(d.plan), text: fill(d.text), ticks: d.ticks || {} };
  }
  function wrSave(key, d) {
    const all = store.get('writing', {}) || {};
    if (d) all[key] = { plan: d.plan.map(wrSafe), text: d.text.map(wrSafe), ticks: d.ticks }; else delete all[key];
    store.set('writing', all);
  }
  const wrStarted = (key) => { const d = (store.get('writing', {}) || {})[key]; return !!d && (d.plan || []).concat(d.text || []).some((t) => t && t.trim()); };
  const wrYear = (id) => SB.YEARS.find((y) => y.id === id);

  function renderWriting(arg) {
    const [yearId, planId, step] = (arg || '').split('/');
    if (!yearId) return renderWritingHome();
    if (!WR.YEARS[yearId]) { location.replace('#/writing'); return; }
    if (!planId) return renderWritingYear(wrYear(yearId));
    if (!WR.YEARS[yearId].includes(planId)) { location.replace('#/writing/' + yearId); return; }
    renderWritingPlan(wrYear(yearId), planId, WR_STEPS.some(([s]) => s === step) ? step : 'read');
  }

  function renderWritingHome() {
    document.title = 'Writing for a Purpose · WordWise';
    app.innerHTML = `
      <div class="page-head"><div><h1>Writing for a Purpose</h1></div></div>
      <p class="lead">Every piece of writing has a reader and a purpose. Read an example, plan your own, write it and check it.</p>
      <h2 class="sb-h2">Choose a year group</h2>
      <div class="sb-years wr-years">
        ${Object.keys(WR.YEARS).map(wrYear).map((y) => `<a class="sb-year ready" href="#/writing/${y.id}"><span class="sb-year-ico" aria-hidden="true">${y.icon}</span><strong>${esc(y.name)}</strong><span class="sb-year-n">${WR.YEARS[y.id].length} types of writing</span></a>`).join('')}
      </div>
      <h2 class="sb-h2">Why do we write?</h2>
      <div class="wr-why">
        ${Object.values(WR.PURPOSES).map((p) => `<div class="card wr-why-card" style="--pc:${p.colour};--ps:${p.soft}"><span class="wr-ico">${Icons.svg(p.icon)}</span><div><h3>${p.name}</h3><p>${p.does}</p></div></div>`).join('')}
      </div>`;
  }

  function renderWritingYear(year) {
    document.title = `${year.name} · Writing for a Purpose · WordWise`;
    app.innerHTML = `
      <div class="page-head"><div>
        <p class="crumbs"><a href="#/writing">Writing for a Purpose</a></p>
        <h1>${esc(year.name)}</h1>
      </div></div>
      <p class="lead">What do you want your writing to do?</p>
      ${Object.entries(WR.PURPOSES).map(([id, p]) => {
        const plans = WR.list(year.id, id);
        return plans.length ? `<section class="wr-group" style="--pc:${p.colour};--ps:${p.soft}" aria-labelledby="wr-h-${id}">
          <h2 id="wr-h-${id}">${p.name}</h2><p class="muted">${p.does}</p>
          <div class="wr-types">${plans.map((pid) => {
            const pl = WR.PLANS[pid];
            return `<a class="card wr-type" href="#/writing/${year.id}/${pid}"><span class="wr-ico">${Icons.svg(pl.icon)}</span>
              <span><strong>${esc(pl.name)}</strong><small>Example: ${esc(pl.title)}</small>${wrStarted(year.id + '/' + pid) ? '<span class="wr-started">You’ve started this</span>' : ''}</span></a>`;
          }).join('')}</div></section>` : '';
      }).join('')}`;
  }

  function renderWritingPlan(year, planId, step) {
    const key = `${year.id}/${planId}`, base = `#/writing/${key}`;
    const pl = WR.PLANS[planId], pu = WR.PURPOSES[pl.purpose], kit = WR.toolkit(year.id, planId);
    const at = WR_STEPS.findIndex(([s]) => s === step);
    const go = (s) => { stopSpeaking(); location.hash = `${base}/${s}`; };
    document.title = `${pl.name} · ${year.name} · Writing for a Purpose`;
    app.innerHTML = `
      <div class="wr-page" style="--pc:${pu.colour};--ps:${pu.soft}">
      <div class="page-head"><div>
        <p class="crumbs"><a href="#/writing">Writing for a Purpose</a><span aria-hidden="true">›</span><a href="#/writing/${year.id}">${esc(year.name)}</a></p>
        <h1>${esc(pl.name)}</h1>
        <p class="sb-codes">Curriculum objective: <strong>${esc(WR.codes(year.id, planId))}</strong></p>
      </div></div>
      <p class="wr-aim"><span><strong>Purpose:</strong> ${pu.name.toLowerCase()}</span><span><strong>Reader:</strong> ${esc(pl.reader.charAt(0).toLowerCase() + pl.reader.slice(1))}</span></p>
      <div class="lu-modes wr-steps no-print" role="tablist" aria-label="Steps">
        ${WR_STEPS.map(([s, name, sub, icon], i) => `<button role="tab" aria-selected="${s === step}" data-wrstep="${s}"><span>${Icons.svg(icon)} ${i + 1}. ${name}</span><span class="lu-count">${sub}</span></button>`).join('')}
      </div>
      <div id="wr-body"></div>
      <div class="wr-next no-print">
        ${at > 0 ? `<button class="btn ghost" data-wrstep="${WR_STEPS[at - 1][0]}">⬅️ Back: ${WR_STEPS[at - 1][1]}</button>` : ''}
        ${at < 3 ? `<button class="btn primary" data-wrstep="${WR_STEPS[at + 1][0]}">➡️ Next: ${WR_STEPS[at + 1][1]}</button>` : ''}
      </div></div>`;
    $$('[data-wrstep]').forEach((b) => { b.onclick = () => go(b.dataset.wrstep); });
    const body = $('#wr-body');
    ({ read: wrRead, plan: wrPlan, write: wrWrite, check: wrCheck })[step](body, { key, year, planId, pl, kit, d: wrDraft(key) });
  }

  const wrKit = (x, open) => `<details class="card wr-kit no-print" ${open ? 'open' : ''}><summary>🛠️ Grammar to use</summary><ul>${x.kit.map(([name, eg, unit]) =>
    `<li><a href="#/builder/${x.year.id}/${unit}">${esc(name)}</a><span>${esc(eg)}</span></li>`).join('')}</ul></details>`;

  // topic words beside the writing: choose a topic, then tap a word to add it where you were last writing
  const wrTopics = (x) => `<details class="card wr-kit wr-topics no-print"><summary>🧭 Topic words</summary>
    <div class="chips" role="group" aria-label="Topics">${TP.list(x.year.id).map((id) => `<button class="chip" data-wrtopic="${id}" aria-pressed="false">${esc(TP.BANKS[id].name)}</button>`).join('')}</div><div id="wr-twords"></div></details>`;
  function wrTopicsWire(body, keep) {
    let last = $('textarea', body);
    $$('textarea', body).forEach((t) => t.addEventListener('focus', () => { last = t; }));
    $$('[data-wrtopic]', body).forEach((b) => { b.onclick = () => {
      const id = b.dataset.wrtopic;
      $$('[data-wrtopic]', body).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      $('#wr-twords').innerHTML = `<p>Tap a word to add it to your writing.</p><div class="tp-tags">${TP.words(id).map((w) => `<button class="tp-tag" style="${tpCol(w.cls)}" data-tw="${esc(w.w)}" title="${esc(w.meaning)}">${esc(w.w)}</button>`).join('')}</div><p><a href="#/topics/${id}">See what the words mean</a></p>`;
      $$('[data-tw]', body).forEach((t) => { t.onclick = () => {
        const at = last.selectionStart, a = last.value.slice(0, at), z = last.value.slice(at), add = (a && !/\s$/.test(a) ? ' ' : '') + t.dataset.tw + (/^\s/.test(z) ? '' : ' ');
        last.value = a + add + z; last.setSelectionRange(at + add.length, at + add.length); keep(last);
        toast(`Added ‘${t.dataset.tw}’ to ${$('label[for="' + last.id + '"]').textContent}`);
      }; });
    }; });
  }

  // ---- 1. Read
  function wrRead(body, x) {
    body.innerHTML = `
      <div class="wr-cols"><article class="card wr-model" aria-labelledby="wr-model-h">
        <div class="wr-model-top"><h2 id="wr-model-h">${esc(x.pl.title)}</h2><button class="btn small" id="wr-hear">🔊 Read aloud</button></div>
        ${x.pl.note ? `<p class="muted">${esc(x.pl.note)}</p>` : ''}
        ${x.pl.parts.map((p) => `<section class="wr-mpart"><h3>${esc(p.title)}</h3><p>${esc(p.model)}</p></section>`).join('')}
      </article>${wrKit(x, true)}</div>`;
    readToggle($('#wr-hear'), () => x.pl.parts.map((p) => p.model).join('\n'));
  }

  // ---- 2. Plan
  function wrPlan(body, x) {
    body.innerHTML = `
      <p class="wr-tip">Write notes, not full sentences. A few words in each box is enough.</p>
      <div class="wr-planner ${x.pl.shape || ''}">
        ${x.pl.parts.map((p, i) => `<section class="card wr-box"><h2><label for="wr-p${i}">${esc(p.title)}</label></h2><p id="wr-q${i}">${esc(p.ask)}</p>
          <textarea id="wr-p${i}" data-i="${i}" rows="3" aria-describedby="wr-q${i}" placeholder=" " spellcheck="true">${esc(x.d.plan[i])}</textarea></section>`).join('')}
      </div>
      <div class="wr-tools no-print"><button class="btn small" id="wr-print">🖨️ Print this planner</button><button class="btn small ghost" id="wr-clear">🗑️ Start again</button></div>`;
    $$('textarea', body).forEach((t) => { t.oninput = () => { x.d.plan[+t.dataset.i] = t.value; wrSave(x.key, x.d); wrFit(t); }; wrFit(t); });
    $('#wr-print').onclick = () => window.print();
    wrClear(x, 'plan');
  }

  // ---- 3. Write
  function wrWrite(body, x) {
    body.innerHTML = `
      <p class="wr-tip">Use your plan. Tap a starter to add it to your writing, or begin in your own way.</p>
      ${wrKit(x, false)}
      ${wrTopics(x)}
      ${x.pl.parts.map((p, i) => `<section class="card wr-part">
        <h2><label for="wr-t${i}">${esc(p.title)}</label></h2>
        ${x.d.plan[i].trim() ? `<p class="wr-note"><strong>My plan:</strong> ${esc(x.d.plan[i])}</p>` : `<p class="wr-ask">${esc(p.ask)}</p>`}
        <div class="chips no-print" role="group" aria-label="Sentence starters">${p.starters.map((s) => `<button class="chip" data-wrstart="${i}" data-s="${esc(s)}">${esc(s)}${/^[•(]|:$/.test(s) ? '' : ' …'}</button>`).join('')}</div>
        <textarea id="wr-t${i}" data-i="${i}" rows="${x.pl.lines ? 3 : 4}" spellcheck="true" placeholder="Write here…">${esc(x.d.text[i])}</textarea>
        <details class="wr-eg no-print"><summary>See the example</summary><p>${esc(p.model)}</p></details>
      </section>`).join('')}
      <div class="wr-tools no-print"><span class="wr-count" id="wr-count" role="status"></span><button class="btn small ghost" id="wr-clear">🗑️ Start again</button></div>`;
    const count = () => { const n = (x.d.text.join(' ').match(/[\p{L}\p{N}][\p{L}\p{N}’'-]*/gu) || []).length; $('#wr-count').textContent = `${n} word${n === 1 ? '' : 's'}`; };
    const keep = (t) => { x.d.text[+t.dataset.i] = t.value; wrSave(x.key, x.d); wrFit(t); count(); };
    $$('textarea', body).forEach((t) => { t.oninput = () => keep(t); wrFit(t); });
    $$('[data-wrstart]', body).forEach((b) => {
      b.onclick = () => {
        const t = $('#wr-t' + b.dataset.wrstart), v = t.value;
        const gap = !v || /\s$/.test(v) ? '' : x.pl.lines || /^(\d\.|•|\()/.test(b.dataset.s) ? '\n' : ' ';
        t.value = v + gap + b.dataset.s + ' ';
        keep(t); t.focus(); t.setSelectionRange(t.value.length, t.value.length);
      };
    });
    count(); wrClear(x, 'text'); wrTopicsWire(body, keep);
  }

  // ---- 4. Check
  function wrCheck(body, x) {
    const text = WR.join(x.planId, x.d.text);
    if (!text) { body.innerHTML = '<div class="card wr-empty"><p>You haven’t written anything yet. Go back to step 3 and write your first part.</p></div>'; return; }
    const missing = x.pl.parts.filter((p, i) => !x.d.text[i].trim()).map((p) => p.title);
    const items = [['I read it aloud and it makes sense.', ''], ['I checked my capital letters, punctuation and spelling.', ''], [WR.FINAL[x.pl.purpose], '']]
      .concat(x.kit.map(([name, eg]) => [name, eg]));
    const tick = ([t, eg], i) => `<label class="wr-tick"><input type="checkbox" data-i="${i}" ${x.d.ticks[i] ? 'checked' : ''}><span>${esc(t)}${eg ? `<small>${esc(eg)}</small>` : ''}</span></label>`;
    body.innerHTML = `
      <div class="wr-cols"><article class="card wr-final"><h2 class="no-print">My writing</h2><div class="wr-text">${esc(text)}</div></article>
      <section class="card wr-list no-print" aria-labelledby="wr-list-h"><h2 id="wr-list-h">Check it yourself</h2>
        ${missing.length ? `<p class="wr-missing">Still to write: ${esc(missing.join(', '))}.</p>` : ''}
        ${items.map(tick).slice(0, 3).join('')}
        <h3>Grammar I have used</h3>
        ${items.map(tick).slice(3).join('')}
      </section></div>
      <div class="wr-tools no-print">
        <button class="btn" id="wr-hear">🔊 Read aloud</button><button class="btn" id="wr-punct">✏️ Check the punctuation</button><button class="btn" id="wr-level">⚡ Level up my words</button>
        <button class="btn" id="wr-copy">📋 Copy</button><button class="btn" id="wr-print">🖨️ Print</button></div>`;
    readToggle($('#wr-hear'), () => text);
    $$('input[type="checkbox"]', body).forEach((c) => { c.onchange = () => { x.d.ticks[c.dataset.i] = c.checked; wrSave(x.key, x.d); }; });
    $('#wr-copy').onclick = (e) => copyText(text, e.currentTarget);
    $('#wr-print').onclick = () => window.print();
    $('#wr-level').onclick = () => { if (!LEVELS[store.get('level', null)]) store.set('level', /y[123]/.test(x.year.id) ? 'lower' : 'upper'); startLevelUp(text); lu.editing = false; location.hash = '#/levelup'; };
    $('#wr-punct').onclick = () => {
      state.text = text; store.set('text', text); analyseGrammarText(text);
      state.filter.clear(); state.pfilter.clear(); state.editing = false;
      state.gmode = 'language'; store.set('gmode', state.gmode); location.hash = '#/grammar';
    };
  }

  /** grow a box to fit what is in it */
  function wrFit(t) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 4}px`; }
  /** Start again: a second tap is needed, so nothing is lost by accident */
  function wrClear(x, part) {
    const b = $('#wr-clear'); let sure = 0;
    b.onclick = () => {
      if (!sure) { sure = setTimeout(() => { sure = 0; if (b.isConnected) b.innerHTML = '🗑️ Start again'; }, 4000); b.textContent = `Tap again to clear ${part === 'plan' ? 'this plan' : 'this writing'}`; return; }
      clearTimeout(sure);
      x.d[part] = x.d[part].map(() => ''); if (part === 'text') x.d.ticks = {};
      wrSave(x.key, x.d.plan.concat(x.d.text).some((t) => t.trim()) ? x.d : null);
      route();
    };
  }

  // ================================================================ TOPIC WORDS
  // Topic → word bank, Which word?, Write, Word mat. The words are in topics.js.
  // Collected words and writing are kept on this device under 'topics'; writing is safety-checked before it is kept.
  const TP = window.Topics;
  const TP_MODES = [['words', 'Word bank', 'book-open'], ['play', 'Which word?', 'gamepad-2'], ['write', 'Write', 'pen-line'], ['mat', 'Word mat', 'layout-grid']];
  const tpCol = (cls) => `--c:var(--${cls});--l:var(--${cls}-line)`;
  const tpPic = (e) => (e ? `<span class="tp-e" aria-hidden="true">${e}</span>` : '');
  const tpYear = (id) => TP.YEARS.find(([y]) => y === TP.BANKS[id].year);
  function tpGet(id) {
    const d = (store.get('topics', {}) || {})[id] || {};
    return { mine: (d.mine || []).filter((w) => TP.find(id, w)), text: window.Safety.check(d.text || '') ? '' : d.text || '' };
  }
  function tpSet(id, d) {
    const all = store.get('topics', {}) || {};
    all[id] = { mine: d.mine, text: window.Safety.check(d.text) ? '' : d.text };
    store.set('topics', all);
  }

  function renderTopics(arg) {
    const [id, mode] = (arg || '').split('/');
    if (!id) return renderTopicsHome();
    if (!Object.prototype.hasOwnProperty.call(TP.BANKS, id)) { location.replace('#/topics'); return; }
    renderTopic(id, TP_MODES.some(([m]) => m === mode) ? mode : 'words');
  }

  function renderTopicsHome() {
    document.title = 'Topic Words · WordWise';
    app.innerHTML = `
      <div class="page-head"><div><h1>Topic Words</h1></div></div>
      <p class="lead">Choose a topic. Find out what each word means, collect the ones you like and use them in your writing.</p>
      ${TP.YEARS.map(([y, name]) => `<section class="tp-year" aria-labelledby="tp-${y}"><h2 id="tp-${y}">${name}</h2><div class="tp-topics">
        ${TP.list(y).map((id) => { const b = TP.BANKS[id], n = tpGet(id).mine.length;
          return `<a class="tp-topic" href="#/topics/${id}" style="--tc:${b.colour};--ts:${b.soft}"><span class="tp-top">${TP.band(id, '', 240)}</span><strong>${esc(b.name)}</strong><span>${n ? `${n} word${n === 1 ? '' : 's'} collected` : '16 words'}</span></a>`; }).join('')}
      </div></section>`).join('')}`;
  }

  function renderTopic(id, mode) {
    const b = TP.BANKS[id], [, year, code] = tpYear(id), d = tpGet(id);
    document.title = `${b.name} · ${year} · Topic Words`;
    app.innerHTML = `
      <div class="tp-page" style="--tc:${b.colour};--ts:${b.soft}">
      <div class="tp-screen">
        <p class="crumbs"><a href="#/topics">Topic Words</a><span aria-hidden="true">›</span><span>${year}</span></p>
        <h1>${esc(b.name)}</h1>
        <p class="sb-codes">Curriculum objective: <strong>${code}</strong></p>
        ${TP.band(id, 'wide')}
        <div class="tp-modes" role="group" aria-label="Activities">${TP_MODES.map(([m, l, i]) => `<a href="#/topics/${id}/${m}" ${m === mode ? 'aria-current="page"' : ''}>${Icons.svg(i)}<span>${l}</span></a>`).join('')}</div>
      </div>
      <div id="tp-body"></div></div>`;
    ({ words: tpWords, play: tpPlay, write: tpWrite, mat: tpMat })[mode]($('#tp-body'), id, b, d);
  }

  // ---- Word bank: tap a word and its meaning opens straight under that row
  function tpWords(body, id, b, d) {
    const all = TP.words(id), pics = !!all[0].pic; let open = -1;
    const mark = (w) => { const i = w.sentence.toLowerCase().indexOf(w.w.toLowerCase()); return `${esc(w.sentence.slice(0, i))}<mark>${esc(w.sentence.slice(i, i + w.w.length))}</mark>${esc(w.sentence.slice(i + w.w.length))}`; };
    body.innerHTML = TP.classes(id).map((cls) => `<section class="tp-group" style="${tpCol(cls)}"><h2><span class="tp-dot" aria-hidden="true"></span>${TP.NAMES[cls]}</h2>
      <div class="tp-grid ${pics ? 'pics' : ''}">${all.map((w, i) => (w.cls === cls ? `<button class="tp-w" data-tp="${i}" aria-expanded="false">${tpPic(w.pic)}<strong>${esc(w.w)}</strong>${pics ? '' : `<span class="m">${esc(w.meaning)}</span>`}<span class="got">${Icons.svg('check')}<span class="sr">in my words</span></span></button>` : '')).join('')}</div></section>`).join('')
      + '<section class="tp-tray no-print" aria-label="My words"><div id="tp-mine"></div></section>';
    const cards = $$('.tp-w', body);
    const tray = () => {
      cards.forEach((c, i) => c.classList.toggle('mine', d.mine.includes(all[i].w)));
      $('#tp-mine').innerHTML = `<b>My words</b><div class="tp-list">${d.mine.length ? d.mine.map((w) => `<button class="tp-tag" style="${tpCol(TP.find(id, w).cls)}" data-del="${esc(w)}" aria-label="Remove ${esc(w)}">${esc(w)}${Icons.svg('x')}</button>`).join('') : '<span>Tap a word, then add it here.</span>'}</div>${d.mine.length ? `<a class="btn small primary" href="#/topics/${id}/write">Write with ${d.mine.length === 1 ? 'it' : 'them'}</a>` : ''}`;
      $$('[data-del]', body).forEach((t) => { t.onclick = () => toggle(t.dataset.del); });
    };
    const toggle = (w) => { const i = d.mine.indexOf(w); if (i < 0) d.mine.push(w); else d.mine.splice(i, 1); tpSet(id, d); tray(); if (open >= 0) addButton(); };
    const addButton = () => { const a = $('#tp-add'); if (!a) return; const has = d.mine.includes(all[open].w); a.className = 'btn small' + (has ? '' : ' primary'); a.innerHTML = `${Icons.svg(has ? 'check' : 'plus')} ${has ? 'In my words' : 'Add to my words'}`; };
    const place = () => {
      const old = $('.tp-more', body); if (old) old.remove();
      cards.forEach((c, i) => { c.classList.toggle('on', i === open); c.setAttribute('aria-expanded', String(i === open)); });
      if (open < 0) return;
      const w = all[open], card = cards[open], row = cards.filter((c) => c.parentNode === card.parentNode && Math.abs(c.offsetTop - card.offsetTop) < 4);
      const m = document.createElement('div'); m.className = 'tp-more'; m.style.cssText = tpCol(w.cls);
      m.innerHTML = `${tpPic(w.pic)}<div><h3>${esc(w.w)}</h3><p>${esc(w.meaning)}</p><p class="s">${mark(w)}</p>${w.with.length ? `<p class="goes"><b>Goes well with</b>${w.with.map((g) => `<span>${esc(g)}</span>`).join('')}</p>` : ''}<div class="acts"><button class="btn small" id="tp-hear">🔊 Hear it</button><button id="tp-add"></button></div></div>`;
      row[row.length - 1].after(m); addButton();
      $('#tp-hear').onclick = () => speak(`${w.w}. ${w.sentence}`);
      $('#tp-add').onclick = () => toggle(w.w);
    };
    cards.forEach((c, i) => { c.onclick = () => { open = open === i ? -1 : i; place(); if (open >= 0 && pics) speak(all[i].w); }; });
    let wide = innerWidth;
    const size = () => { if (!body.isConnected) { removeEventListener('resize', size); return; } if (innerWidth !== wide) { wide = innerWidth; place(); } };
    addEventListener('resize', size);
    tray();
  }

  // ---- Which word?
  function tpPlay(body, id, b) {
    const mix = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    let n = 0, first = 0, tried = false; const qs = mix(b.quiz);
    const draw = () => {
      if (n >= qs.length) {
        body.innerHTML = `<div class="card tp-panel"><p class="q" tabindex="-1">You got ${first} of ${qs.length} right first time.</p><div class="acts"><button class="btn primary" id="tp-again">🔁 Play again</button><a class="btn" href="#/topics/${id}/write">Now write with the words</a></div></div>`;
        $('#tp-again').onclick = () => renderTopic(id, 'play'); $('.q', body).focus(); return;
      }
      const [text, right, wrong] = qs[n]; tried = false;
      body.innerHTML = `<div class="card tp-panel"><p class="muted">Question ${n + 1} of ${qs.length}</p><p class="q" tabindex="-1">${esc(text).replace('____', '<span class="tp-gap"><span class="sr">missing word</span></span>')}</p>
        <div class="tp-opts">${mix([right, ...wrong]).map((w) => `<button data-o="${esc(w)}">${tpPic(TP.find(id, w).pic)}${esc(w)}</button>`).join('')}</div><p class="tp-fb" role="status"></p></div>`;
      if (n) $('.q', body).focus({ preventScroll: true });
      $$('[data-o]', body).forEach((o) => { o.onclick = () => {
        const w = o.dataset.o, info = TP.find(id, w), fb = $('.tp-fb', body);
        if (w !== right) { tried = true; o.classList.add('no'); o.disabled = true; fb.innerHTML = `Not this one. <strong>${esc(cap(w))}</strong>: ${esc(info.meaning)} Try another word.`; return; }
        if (!tried) first++;
        o.classList.add('ok'); $$('[data-o]', body).forEach((x) => { x.disabled = true; }); $('.tp-gap', body).textContent = right;
        fb.innerHTML = `Yes. <strong>${esc(cap(right))}</strong>: ${esc(info.meaning)} <button class="btn small primary" id="tp-next">${n + 1 < qs.length ? 'Next question' : 'See how you did'}</button>`;
        $('#tp-next').onclick = () => { n++; draw(); };
      }; });
    };
    draw();
  }

  // ---- Write: each word is ticked off as it is used
  function tpWrite(body, id, b, d) {
    const mine = d.mine.length ? d.mine : TP.words(id).filter((w, i) => i === 0 || i === 8 || i === 12).map((w) => w.w);
    body.innerHTML = `<div class="card tp-panel tp-write"><h2><label for="tp-text">${esc(b.prompt)}</label></h2>
      <div class="tp-tags" id="tp-ticks" role="status"></div>
      ${d.mine.length ? '' : `<p class="muted">Here are three words to begin with. You can choose your own in the <a href="#/topics/${id}/words">word bank</a>.</p>`}
      <div class="chips" role="group" aria-label="Sentence starters">${b.starters.map((s) => `<button class="chip" data-st="${esc(s)}">${esc(s)} …</button>`).join('')}</div>
      <textarea id="tp-text" rows="7" spellcheck="true" placeholder="Write here…">${esc(d.text)}</textarea>
      <div class="acts"><button class="btn small" id="tp-read">🔊 Read aloud</button><button class="btn small" id="tp-copy">📋 Copy</button><button class="btn small ghost" id="tp-clear">🗑️ Start again</button></div>
      <p class="muted">Writing something longer? <a href="#/writing/${b.year}">Plan it in Writing for a Purpose</a>.</p></div>`;
    const t = $('#tp-text'); let was = '';
    const tick = () => {
      const got = mine.map((w) => TP.used(t.value, w)), key = got.join(); if (key === was) return; was = key;
      $('#tp-ticks').innerHTML = `<b>${got.filter(Boolean).length} of ${mine.length} used</b>` + mine.map((w, i) => `<span class="tp-tag ${got[i] ? 'used' : ''}" style="${tpCol(TP.find(id, w).cls)}">${got[i] ? Icons.svg('check') + '<span class="sr">used: </span>' : ''}${esc(w)}</span>`).join('');
    };
    const keep = () => { d.text = t.value; tpSet(id, d); tick(); };
    t.oninput = keep; tick();
    $$('[data-st]', body).forEach((s) => { s.onclick = () => { t.value += (t.value && !/\s$/.test(t.value) ? ' ' : '') + s.dataset.st + ' '; keep(); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }; });
    readToggle($('#tp-read'), () => t.value);
    $('#tp-copy').onclick = () => { if (!t.value.trim()) { toast('Write something first.'); return; } navigator.clipboard.writeText(t.value).then(() => toast('Copied'), () => toast('Sorry, this device can’t copy.')); };
    const c = $('#tp-clear'); let sure = 0;
    c.onclick = () => {
      if (!sure) { sure = setTimeout(() => { sure = 0; if (c.isConnected) c.innerHTML = '🗑️ Start again'; }, 4000); c.textContent = 'Tap again to clear this writing and my words'; return; }
      clearTimeout(sure); tpSet(id, { mine: [], text: '' }); renderTopic(id, 'write');
    };
  }

  // ---- Word mat: one A4 page, upright, with the topic's own border
  function tpMat(body, id, b) {
    const all = TP.words(id), pics = !!all[0].pic, [, year] = tpYear(id);
    const group = (cls) => { const ws = all.filter((w) => w.cls === cls);
      return `<section class="${ws.length > 4 ? 'big' : ''}"><h3><span class="tp-dot" style="${tpCol(cls)}" aria-hidden="true"></span>${TP.NAMES[cls]}</h3><ul>${ws.map((w) => `<li>${pics ? `<span class="ring">${tpPic(w.pic)}</span>` : ''}<strong>${esc(w.w)}</strong>${pics ? '' : `<span>${esc(w.meaning)}</span><em>${w.with.map(esc).join(' · ')}</em>`}</li>`).join('')}</ul></section>`; };
    body.innerHTML = `<style>@page { size: A4 portrait; margin: 8mm; }</style><p class="tp-bar no-print"><button class="btn primary" id="tp-print">🖨️ Print this word mat</button><span class="muted">One A4 page, upright</span></p>
      <div class="tp-paper"><article class="tp-mat ${pics ? 'pics' : ''}" aria-label="${esc(b.name)} word mat">
        ${TP.band(id)}
        <header><h2>${esc(b.name)}</h2><p>${year} topic words</p></header>
        <div class="tp-cols">${TP.classes(id).map(group).join('')}</div>
        <section class="own"><h3>My own words</h3><div><i></i><i></i><i></i><i></i><i></i><i></i></div></section>
        ${TP.band(id)}
      </article></div>`;
    $('#tp-print').onclick = () => window.print();
    const paper = $('.tp-paper', body), mat = $('.tp-mat', body);
    const fit = () => { if (!mat.isConnected) { removeEventListener('resize', fit); return; } const k = Math.min(1, paper.clientWidth / mat.offsetWidth); mat.style.setProperty('--k', k); paper.style.height = mat.offsetHeight * k + 'px'; };
    addEventListener('resize', fit); fit(); if (document.fonts) document.fonts.ready.then(fit);
  }

  // ================================================================ NOTEBOOK
  // My Notebook has two pages: a word bank of interesting words, and sentences.
  const SENTENCE_SOURCES = {
    own: { label: 'My sentence', chip: '✍️ My own' },
    peat: { label: 'Alan Peat sentence', chip: '🧱 Alan Peat' },
    figurative: { label: 'Figurative language', chip: '🎨 Figurative language' },
    levelup: { label: 'Levelled-up writing', chip: '⚡ Level Up!' },
    builder: { label: 'Sentence Builder', chip: '🧩 Sentence Builder' },
  };
  const isSentence = (e) => e.kind === 'sentence' || ['figurative', 'peat', 'levelup', 'own', 'builder'].includes(e.cls);
  let nbFilter = { words: '', sentences: '' };
  let nbSearch = { words: '', sentences: '' };

  function renderNotebook(tab) {
    tab = tab === 'sentences' ? 'sentences' : 'words';
    document.title = 'My Notebook · WordWise';
    const all = shownBank();
    const words = all.filter((e) => !isSentence(e));
    const sents = all.filter(isSentence);
    const items = tab === 'words' ? words : sents;
    const q = nbSearch[tab].toLowerCase();
    const f = nbFilter[tab];
    const list = items.filter((e) => (!f || e.cls === f) && (!q || e.word.toLowerCase().includes(q) || (e.definition || '').toLowerCase().includes(q)));

    const wordFilters = ORDER.filter((c) => words.some((e) => e.cls === c));
    const sentFilters = Object.keys(SENTENCE_SOURCES).filter((c) => sents.some((e) => e.cls === c));
    const filters = tab === 'words'
      ? wordFilters.map((c) => `<button class="chip ${f === c ? 'on' : ''}" data-f="${c}"><span class="swatch c-${c}"></span>${esc(clsInfo(c).label)}s</button>`).join('')
      : sentFilters.map((c) => `<button class="chip ${f === c ? 'on' : ''}" data-f="${c}">${esc(SENTENCE_SOURCES[c].chip)}</button>`).join('');

    app.innerHTML = `
      <div class="page-head">
        <div>
          <h1>My Notebook</h1>
        </div>
        ${items.length ? `<div class="no-print" style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn small" id="nb-copy">📋 Copy</button>
          <button class="btn small" id="nb-print">🖨️ Print</button>
        </div>` : ''}
      </div>
      <div class="nb-tabs" role="tablist" aria-label="Notebook pages">
        <a role="tab" href="#/notebook/words" aria-selected="${tab === 'words'}">📖 Word bank <span class="lu-count">${words.length}</span></a>
        <a role="tab" href="#/notebook/sentences" aria-selected="${tab === 'sentences'}">✍️ Sentences <span class="lu-count">${sents.length}</span></a>
      </div>
      <div class="nb-paper">
        <section class="nb-add no-print">
          ${tab === 'words' ? `
            <h2>➕ Add an interesting word</h2>
            <div class="nb-add-row">
              <input id="nb-word" type="text" placeholder="Word" autocomplete="off" autocapitalize="none" aria-label="Word">
              <input id="nb-meaning" type="text" placeholder="What it means (optional)" autocomplete="off" aria-label="What it means">
              <button class="btn primary" id="nb-add-word">Add</button>
            </div>` : `
            <h2>➕ Add a sentence</h2>
            <textarea id="nb-sentence" rows="2" placeholder="Write a brilliant sentence you want to remember…" spellcheck="true" aria-label="Your sentence"></textarea>
            <div class="input-actions" style="margin-top:8px"><button class="btn primary" id="nb-add-sentence">Add to my notebook</button></div>`}
        </section>
        ${items.length ? `
          <div class="bank-tools">
            <input type="search" id="nb-search" placeholder="${tab === 'words' ? 'Find a word…' : 'Find a sentence…'}" value="${esc(nbSearch[tab])}" aria-label="Search my notebook">
            <div class="chips">
              <button class="chip ${!f ? 'on' : ''}" data-f="">All (${items.length})</button>
              ${filters}
            </div>
          </div>
          ${tab === 'words'
            ? `<div class="bank-grid">${list.map(bankCard).join('') || '<p class="muted">No words match.</p>'}</div>`
            : `<ol class="nb-lines">${list.map(sentenceLine).join('') || '<p class="muted">No sentences match.</p>'}</ol>`}`
        : `<div class="empty">
            <div class="big" aria-hidden="true">${tab === 'words' ? '🌱' : '✍️'}</div>
            <h2>${tab === 'words' ? 'Your word bank is empty' : 'No sentences yet'}</h2>
            <p class="muted">${tab === 'words'
              ? 'Add a word above, or tap <strong>☆ Add to notebook</strong> on any word card.'
              : 'Write one above, or save sentences from Alan Peat Sentences, Figurative Language and Level Up!'}</p>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px">
              ${tab === 'words'
                ? '<a class="btn" href="#/grammar">✏️ Glorious Grammar</a><a class="btn" href="#/vocab">📖 Vivid Vocabulary</a>'
                : '<a class="btn" href="#/peat">🧱 Alan Peat Sentences</a><a class="btn" href="#/figurative">🎨 Figurative Language</a><a class="btn" href="#/levelup">⚡ Level Up!</a>'}
            </div>
          </div>`}
      </div>
      <p class="small muted no-print" style="margin-top:24px">Your notebook is saved on this device, in this browser.
        ${items.length ? `<button class="linkish" id="nb-clear">Empty the ${tab === 'words' ? 'word bank' : 'sentences page'}</button>` : ''}</p>`;

    app.onclick = (ev) => {
      const say = ev.target.closest('[data-say]');
      if (say) { speak(say.dataset.say); return; }
      const rm = ev.target.closest('[data-remove]');
      if (rm) {
        const [w, cl] = JSON.parse(rm.dataset.remove);
        if (tab === 'sentences' && !confirm('Remove this sentence from your notebook?')) return;
        bank.remove(w, cl);
        toast(tab === 'words' ? `Removed “${w}”` : 'Sentence removed');
        renderNotebook(tab);
      }
    };
    $$('[data-f]').forEach((b) => { b.onclick = () => { nbFilter[tab] = b.dataset.f; renderNotebook(tab); }; });
    const s = $('#nb-search');
    if (s) s.oninput = () => {
      nbSearch[tab] = s.value;
      const pos = s.selectionStart;
      renderNotebook(tab);
      const s2 = $('#nb-search'); s2.focus(); s2.setSelectionRange(pos, pos);
    };
    const pr = $('#nb-print'); if (pr) pr.onclick = () => window.print();
    const cp = $('#nb-copy');
    if (cp) cp.onclick = (e) => copyText(tab === 'words'
      ? list.map((e) => `${e.word} (${(e.sub || clsInfo(e.cls).label).toLowerCase()})${e.definition ? `: ${e.definition}` : ''}`).join('\n')
      : list.map((e) => `• ${e.word}`).join('\n'), e.currentTarget);
    const clr = $('#nb-clear');
    if (clr) clr.onclick = () => {
      if (!confirm(`Remove everything from your ${tab === 'words' ? 'word bank' : 'sentences page'}? This can’t be undone.`)) return;
      store.set('bank', bank.all().filter((e) => (tab === 'words' ? isSentence(e) : !isSentence(e))));
      updateCount();
      renderNotebook(tab);
    };

    if (tab === 'words') {
      const wIn = $('#nb-word');
      const add = () => {
        const w = wIn.value.trim().replace(/\s+/g, ' ');
        if (!w) { toast('Type a word first!'); wIn.focus(); return; }
        const tok = /\s/.test(w) ? null : window.Grammar.analyse(w).tokens[0];
        const cls = tok && tok.cls !== 'other' ? tok.cls : 'other';
        bank.add({ word: w, cls, kind: 'word', definition: $('#nb-meaning').value.trim(), example: '', sentence: '', synonyms: [], own: true });
        toast(`⭐ “${w}” added to your word bank`);
        renderNotebook('words');
        $('#nb-word').focus();
      };
      $('#nb-add-word').onclick = add;
      [wIn, $('#nb-meaning')].forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); }));
    } else {
      $('#nb-add-sentence').onclick = () => {
        const v = $('#nb-sentence').value.trim().replace(/\s+/g, ' ');
        if (!v) { toast('Write a sentence first!'); $('#nb-sentence').focus(); return; }
        bank.add({ word: v, cls: 'own', kind: 'sentence', sub: 'My sentence', definition: '', example: '', sentence: '', synonyms: [] });
        toast('✍️ Sentence added to your notebook');
        renderNotebook('sentences');
      };
    }
  }

  function sentenceLine(e) {
    const date = e.added ? new Date(e.added).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
    const src = SENTENCE_SOURCES[e.cls];
    const label = e.sub || (src ? src.label : 'Sentence');
    return `
      <li class="nb-line c-${esc(e.cls)}">
        <div class="nb-line-head">
          <span class="nb-src">${esc(label)}</span>
          <span class="date">${esc(date)}</span>
        </div>
        <p class="nb-text">${esc(e.word)}</p>
        ${e.definition ? `<p class="nb-meta">💭 ${esc(e.definition)}</p>` : ''}
        ${e.replaced ? `<p class="nb-meta">⚡ Before levelling up: “${esc(e.replaced)}”</p>` : ''}
        <div class="nb-actions">
          <button class="icon-btn" data-say="${esc(e.word)}" aria-label="Hear it">🔊</button>
          <button class="icon-btn" data-remove='${esc(JSON.stringify([e.word, e.cls]))}' aria-label="Remove this sentence">🗑️</button>
        </div>
      </li>`;
  }

  function bankCard(e) {
    const date = e.added ? new Date(e.added).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
    return `
      <article class="card bank-card c-${esc(e.cls)}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          ${badge(e.cls, e.sub ? cap(e.sub) : clsInfo(e.cls).label)}
          <span class="date">${esc(date)}</span>
        </div>
        <h3 class="${e.word.length > 24 ? 'long' : ''}">${esc(e.word)}</h3>
        ${e.definition ? `<p class="def">${esc(e.definition)}</p>` : ''}
        ${e.sentence ? `<p class="ctx">“${highlightInSentence(e.sentence, e.word, e.cls)}”</p>` : e.example ? `<p class="ctx">“${esc(e.example)}”</p>` : ''}
        ${e.replaced ? `<p class="syn"><strong>⚡ Levelled up from:</strong> ${esc(e.replaced)}</p>` : ''}
        ${e.synonyms && e.synonyms.length ? `<p class="syn"><strong>Synonyms:</strong> ${esc(e.synonyms.join(', '))}</p>` : ''}
        <div class="row">
          <button class="btn small" data-say="${esc(e.word)}">🔊 Hear it</button>
          ${e.cls !== 'propernoun' ? `<a class="btn small" href="#/vocab/${encodeURIComponent(e.word)}">📖 Look up</a>` : ''}
          <button class="btn small ghost" data-remove='${esc(JSON.stringify([e.word, e.cls]))}' aria-label="Remove ${esc(e.word)}">🗑️</button>
        </div>
      </article>`;
  }

  // sentences saved in the old Alan Peat collection move into the notebook
  function migratePeat() {
    const old = store.get('peat', null);
    if (!old || !Object.keys(old).length || !window.Peat) return;
    Object.keys(old).forEach((id) => {
      const t = window.Peat.TYPES.find((x) => x.id === id);
      (old[id] || []).slice().reverse().forEach((m) => {
        bank.add({ word: m.text, cls: 'peat', kind: 'sentence', sub: t ? t.name : 'Alan Peat sentence', peatId: id, definition: '', example: '', sentence: '', synonyms: [], added: m.added });
      });
    });
    store.set('peat', {});
  }

  // ------------------------------------------------------------ start
  migratePeat();
  updateCount();
  applyFont();
  route();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
})();
