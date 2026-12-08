/* Cartoon sound effects for the onomatopoeia bursts.
 * Every sound is made on the device with the Web Audio API, so there are no
 * audio files to download or license, and it works offline. */
(function (root) {
  let ctx = null, out = null, noiseBuf = null;

  function audio() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    out = ctx.createGain();
    out.gain.value = 0.7;
    out.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  // an envelope: quick attack, then fade away
  function env(g, t, peak, attack, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  // a tone that slides from f0 to f1 (f2 = optional middle point)
  function tone(at, { type = 'sine', f0, f1 = f0, f2, dur = 0.3, gain = 0.5, attack = 0.01, filter, vib }) {
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f2) { o.frequency.exponentialRampToValueAtTime(f2, t + dur / 2); o.frequency.exponentialRampToValueAtTime(f1, t + dur); }
    else o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = vib[0]; lg.gain.value = vib[1];
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05);
    }
    let node = o;
    if (filter) { const f = ctx.createBiquadFilter(); f.type = filter[0]; f.frequency.value = filter[1]; f.Q.value = filter[2] || 1; o.connect(f); node = f; }
    node.connect(g); g.connect(out);
    env(g, t, gain, attack, dur);
    o.start(t); o.stop(t + dur + 0.05);
  }

  // a burst of noise through a filter that can sweep (f0 → f1, or f0 → f2 → f1)
  function noise(at, { type = 'lowpass', f0 = 1000, f1 = f0, f2, q = 1, dur = 0.3, gain = 0.5, attack = 0.005, trem }) {
    const t = ctx.currentTime + at;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f2) { f.frequency.exponentialRampToValueAtTime(f2, t + dur / 2); f.frequency.exponentialRampToValueAtTime(f1, t + dur); }
    else f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(f); f.connect(g);
    let last = g;
    if (trem) {
      const tg = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = trem[0]; lg.gain.value = trem[1]; tg.gain.value = 1 - trem[1];
      l.connect(lg); lg.connect(tg.gain); g.connect(tg); last = tg; l.start(t); l.stop(t + dur + 0.05);
    }
    last.connect(out);
    env(g, t, gain, attack, dur);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  const clicks = (n, span, opts) => { for (let i = 0; i < n; i++) noise(rand(0, span), Object.assign({ type: 'bandpass', f0: rand(1500, 5000), q: 2, dur: 0.03, gain: rand(0.2, 0.6) }, opts)); };
  const bloop = (at, f0, f1, gain = 0.5, dur = 0.09) => tone(at, { f0, f1, dur, gain, attack: 0.005 });

  const SOUNDS = {
    // superhero sounds
    pow() { noise(0, { type: 'bandpass', f0: 1400, f1: 400, q: 0.7, dur: 0.2, gain: 2.2 }); tone(0, { type: 'square', f0: 220, f1: 55, dur: 0.24, gain: 0.6 }); },
    wham() { noise(0, { f0: 2500, f1: 150, dur: 0.4, gain: 1.8 }); tone(0, { type: 'sawtooth', f0: 180, f1: 50, dur: 0.35, gain: 0.35, filter: ['lowpass', 900] }); },
    zap() { tone(0, { type: 'sawtooth', f0: 2400, f1: 90, dur: 0.38, gain: 0.7 }); tone(0.02, { type: 'square', f0: 1200, f1: 60, dur: 0.36, gain: 0.4 }); },
    kapow() { SOUNDS.pow(); noise(0.13, { f0: 900, f1: 60, dur: 0.9, gain: 0.9 }); tone(0.13, { f0: 110, f1: 35, dur: 0.9, gain: 0.8 }); },
    whoosh() { noise(0, { type: 'bandpass', f0: 250, f2: 3200, f1: 300, q: 1.6, dur: 0.85, gain: 0.9, attack: 0.25 }); },
    boom() { tone(0, { f0: 130, f1: 32, dur: 1.4, gain: 1 }); noise(0, { f0: 700, f1: 60, dur: 1.2, gain: 0.8 }); },
    // loud and sudden
    crash() { noise(0, { type: 'highpass', f0: 1500, f1: 3000, dur: 0.9, gain: 0.8 }); noise(0, { f0: 1200, f1: 200, dur: 0.3, gain: 0.8 }); for (let i = 0; i < 7; i++) tone(rand(0.02, 0.5), { type: 'triangle', f0: rand(2500, 5000), dur: 0.12, gain: 0.15 }); },
    bang() { noise(0, { f0: 3500, f1: 200, dur: 0.45, gain: 1 }); tone(0, { f0: 160, f1: 45, dur: 0.35, gain: 0.8 }); },
    pop() { noise(0, { type: 'bandpass', f0: 1600, q: 0.7, dur: 0.07, gain: 2.2 }); bloop(0, 700, 160, 0.9, 0.09); },
    thud() { tone(0, { f0: 95, f1: 38, dur: 0.3, gain: 1 }); noise(0, { f0: 350, f1: 80, dur: 0.12, gain: 0.7 }); },
    crack() { noise(0, { type: 'highpass', f0: 1800, dur: 0.05, gain: 1 }); noise(0.035, { type: 'highpass', f0: 2500, dur: 0.04, gain: 0.6 }); },
    // water
    splash() { noise(0, { type: 'highpass', f0: 700, f1: 1500, dur: 0.7, gain: 0.8, attack: 0.02 }); for (let i = 0; i < 6; i++) bloop(rand(0.1, 0.6), rand(900, 1500), rand(1800, 2800), 0.18, 0.06); },
    drip() { for (const at of [0, 0.38, 0.76]) bloop(at, 800, 1900, 0.5, 0.1); },
    gurgle() { for (let i = 0; i < 14; i++) bloop(rand(0, 1), rand(250, 500), rand(600, 1100), 0.35, 0.06); },
    'pitter-patter'() { clicks(34, 1.4, { type: 'highpass', f0: 2500, dur: 0.02 }); },
    splosh() { noise(0, { f0: 1500, f1: 250, dur: 0.5, gain: 0.9, attack: 0.02 }); bloop(0.05, 320, 140, 0.4, 0.15); },
    // animals and insects
    buzz() { tone(0, { type: 'sawtooth', f0: 210, f1: 230, dur: 1.1, gain: 0.3, attack: 0.08, filter: ['lowpass', 1400], vib: [9, 12] }); },
    hiss() { noise(0, { type: 'highpass', f0: 4000, f1: 5000, dur: 1.1, gain: 0.6, attack: 0.15 }); },
    woof() { for (const at of [0, 0.28]) { tone(at, { type: 'sawtooth', f0: 330, f1: 170, dur: 0.16, gain: 0.6, filter: ['lowpass', 1000, 2] }); noise(at, { type: 'bandpass', f0: 700, q: 1, dur: 0.1, gain: 0.3 }); } },
    quack() { for (const at of [0, 0.26]) tone(at, { type: 'square', f0: 560, f1: 420, dur: 0.18, gain: 1.6, filter: ['bandpass', 1100, 2] }); },
    moo() { tone(0, { type: 'sawtooth', f0: 150, f2: 165, f1: 105, dur: 1.3, gain: 0.45, attack: 0.18, filter: ['lowpass', 700, 3] }); },
    squeak() { tone(0, { f0: 2200, f2: 3400, f1: 2500, dur: 0.22, gain: 0.35 }); tone(0.3, { f0: 2400, f2: 3600, f1: 2700, dur: 0.15, gain: 0.3 }); },
    tweet() { for (const at of [0, 0.14, 0.5, 0.64]) tone(at, { f0: 2600, f1: 4200, dur: 0.08, gain: 0.3 }); },
    roar() { tone(0, { type: 'sawtooth', f0: 95, f2: 120, f1: 70, dur: 1.3, gain: 0.5, attack: 0.2, filter: ['lowpass', 600, 2], vib: [7, 6] }); noise(0, { f0: 900, f1: 300, dur: 1.2, gain: 0.5, attack: 0.2 }); },
    // everyday sounds
    sizzle() { noise(0, { type: 'highpass', f0: 3500, dur: 1.4, gain: 0.35, attack: 0.05, trem: [23, 0.6] }); clicks(24, 1.3, { type: 'highpass', f0: 3000, dur: 0.015, gain: 0.4 }); },
    'tick-tock'() { [0, 0.45, 0.9, 1.35].forEach((at, i) => noise(at, { type: 'bandpass', f0: i % 2 ? 1300 : 3200, q: 2, dur: 0.05, gain: 2.5 })); },
    crackle() { clicks(40, 1.4, { gain: 0.5 }); noise(0, { f0: 500, dur: 1.4, gain: 0.15, attack: 0.1 }); },
    crunch() { for (const base of [0, 0.45]) for (let i = 0; i < 6; i++) noise(base + rand(0, 0.25), { type: 'bandpass', f0: rand(1800, 4000), q: 1.5, dur: 0.05, gain: 0.8 }); },
    'ding-dong'() { for (const [at, f] of [[0, 784], [0.55, 622]]) { tone(at, { f0: f, dur: 1.4, gain: 0.5 }); tone(at, { f0: f * 2.76, dur: 0.6, gain: 0.12 }); } },
    boing() { tone(0, { type: 'triangle', f0: 140, f2: 420, f1: 260, dur: 0.75, gain: 0.55, vib: [14, 60] }); },
    slurp() { noise(0, { type: 'bandpass', f0: 400, f1: 1800, q: 3, dur: 0.6, gain: 6, attack: 0.05, trem: [28, 0.6] }); },
    zzz() { for (const at of [0, 0.75, 1.5]) tone(at, { type: 'sawtooth', f0: 95, f1: 85, dur: 0.6, gain: 0.3, attack: 0.25, filter: ['lowpass', 380, 2], vib: [30, 5] }); },
  };

  // real recordings for the animals (see audio/sfx/CREDITS.md); the synthesised sound is the fallback
  const CLIPS = { moo: 1, quack: 1, woof: 1, buzz: 1, tweet: 1, roar: 1, squeak: 1 };
  const buffers = {}, loading = {};
  function load(name) {
    if (buffers[name]) return Promise.resolve(buffers[name]);
    if (!loading[name]) {
      loading[name] = fetch(`audio/sfx/${name}.mp3`)
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then((data) => new Promise((ok, bad) => ctx.decodeAudioData(data, ok, bad)))
        .then((buf) => { buffers[name] = buf; return buf; })
        .catch(() => { loading[name] = null; return null; });
    }
    return loading[name];
  }
  function playClip(buf) {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buf; g.gain.value = 0.8;
    s.connect(g); g.connect(out); s.start();
  }

  root.SFX = {
    has: (name) => !!SOUNDS[name],
    play(name) {
      if (!SOUNDS[name] || !audio()) return false;
      if (CLIPS[name]) {
        load(name).then((buf) => { if (buf) playClip(buf); else try { SOUNDS[name](); } catch (e) { /* no sound */ } });
        return true;
      }
      try { SOUNDS[name](); return true; } catch (e) { return false; }
    },
    // fetch the recordings in advance (decoding waits for the first tap, when sound is allowed)
    credits: [
      ['woof', 'Dog barking', 'Dr. Nono YesMaybe', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Dog_barking.webm'],
      ['tweet', 'House sparrow (XC86749)', 'Jonathon Jongsma', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Passer_domesticus_-_House_Sparrow_XC86749.mp3'],
      ['quack', 'Mallard (XC62258)', 'Jonathon Jongsma', 'CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Anas_platyrhynchos_-_Mallard_XC62258.mp3'],
      ['roar', 'Lion roar', 'J. Growcott, A. Lobora, A. Markham, C. E. Searle, J. Wahlström, M. Wijers, B. I. Simmons', 'CC BY 4.0', 'https://commons.wikimedia.org/wiki/File:Lionroar.wav'],
      ['buzz', 'Zumbido de abejorro (bumblebee)', 'Luis Alvaz', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Zumbido_de_abejorro.wav'],
      ['squeak', 'Cuyes comiendo (guinea pigs)', 'Carlo Brescia', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Cuyes_comiendo_en_distrito_de_9_de_Julio,_Concepci%C3%B3n.wav'],
      ['moo', 'Cow in Antefasy', 'Gasybeaugosse2020', 'CC0 (public domain)', 'https://commons.wikimedia.org/wiki/File:Cow_in_Antefasy.wav'],
    ],
    preload() { Object.keys(CLIPS).forEach((n) => fetch(`audio/sfx/${n}.mp3`).catch(() => {})); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
