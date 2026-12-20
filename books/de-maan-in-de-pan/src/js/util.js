/* ============================================================
   util.js — helpers, geluidseffecten (Web Audio) en voorlezen
   ============================================================ */
'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const wait = (ms) => new Promise((res) => setTimeout(res, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let _uidCounter = 0;
/** uniek id voor svg-verlopen / filters, zodat pagina's naast elkaar kunnen bestaan */
function newUid(prefix = 'u') { return prefix + (++_uidCounter); }

/** deterministische pseudo-random generator (mulberry32) */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** start een css-animatie opnieuw (klasse = naam van de keyframes) */
function restartAnim(el, cls, delay = 0) {
  if (!el || !cls) return;
  el.classList.remove(cls);
  void el.getBoundingClientRect();
  if (delay) setTimeout(() => el.classList.add(cls), delay);
  else el.classList.add(cls);
}
document.addEventListener('animationend', (e) => {
  if (/^a-/.test(e.animationName)) e.target.classList.remove(e.animationName);
});

const cleanWord = (w) => String(w == null ? '' : w).toLowerCase().replace(/[^a-zà-ÿ'-]/g, '');

/** meldinkje onderin het scherm */
let toastTimer = null;
function toast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/** gedeelde stand (ook bereikbaar voor pages.js): gevonden woordjes per bladzijde */
const STATE = { found: {} };

/* ------------------------------------------------------------
   Geluid: alles wordt gesynthetiseerd, geen bestanden nodig.
   ------------------------------------------------------------ */
const AK = {
  ctx: null, out: null, muted: false,
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.out = this.ctx.createGain();
    this.out.gain.value = 0.6;
    this.out.connect(this.ctx.destination);
    return true;
  },
  ok() { return !!this.ctx && !this.muted; },
  /** één toon met eventueel glijdende toonhoogte en vibrato */
  osc({ type = 'sine', f = 440, f1 = null, dur = .3, vol = .2, at = 0, attack = .008, vib = 0, vibHz = 6 }) {
    if (!this.ok()) return;
    const c = this.ctx, t0 = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (f1 !== null) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    if (vib) {
      const l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = vibHz; lg.gain.value = vib;
      l.connect(lg); lg.connect(o.frequency); l.start(t0); l.stop(t0 + dur + .1);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.out);
    o.start(t0); o.stop(t0 + dur + .05);
  },
  /** ruis met filter (voor purr, whoosh, papier, ritseling) */
  noise({ dur = .3, vol = .2, at = 0, type = 'lowpass', f = 1000, f1 = null, q = 1, am = 0, amHz = 25 }) {
    if (!this.ok()) return;
    const c = this.ctx, t0 = c.currentTime + at;
    const len = Math.ceil(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, t0);
    if (f1 !== null) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + .02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (am) {
      const l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = amHz; lg.gain.value = am;
      l.connect(lg); lg.connect(g.gain); l.start(t0); l.stop(t0 + dur);
    }
    src.connect(fl); fl.connect(g); g.connect(this.out);
    src.start(t0); src.stop(t0 + dur);
  },
};

const SFX = {
  ping() { AK.osc({ f: 1320, dur: .35, vol: .18 }); AK.osc({ f: 1980, dur: .25, vol: .06, at: .05 }); },
  twinkle() { [1047, 1319, 1568, 2093].forEach((f, i) => AK.osc({ f, dur: .3, vol: .1, at: i * .08 })); },
  chime() { [523, 659, 784].forEach((f, i) => AK.osc({ f, dur: .6, vol: .12, at: i * .09 })); AK.osc({ f: 1047, dur: .7, vol: .08, at: .27 }); },
  hop(i = 0) { const f = [523, 587, 659, 784, 880, 1047][i % 6]; AK.osc({ f, dur: .5, vol: .16 }); AK.osc({ f: f * 2, dur: .3, vol: .05, at: .03 }); },
  boing() { AK.osc({ type: 'triangle', f: 220, f1: 660, dur: .12, vol: .22 }); AK.osc({ type: 'triangle', f: 660, f1: 300, dur: .3, vol: .18, at: .12, vib: 25, vibHz: 14 }); },
  pop() { AK.osc({ f: 900, f1: 250, dur: .09, vol: .25 }); },
  click() { AK.osc({ type: 'square', f: 1600, dur: .03, vol: .07 }); AK.osc({ f: 800, dur: .06, vol: .1, at: .03 }); },
  meow() {
    AK.osc({ type: 'sawtooth', f: 420, f1: 880, dur: .22, vol: .07, vib: 12, vibHz: 7 });
    AK.osc({ type: 'sawtooth', f: 880, f1: 380, dur: .38, vol: .07, at: .22, vib: 16, vibHz: 6 });
    AK.osc({ type: 'triangle', f: 1260, f1: 760, dur: .6, vol: .05, vib: 10, vibHz: 7 });
  },
  purr() { AK.noise({ dur: 1.3, vol: .5, f: 180, am: .5, amHz: 24 }); },
  hoot() { AK.osc({ f: 392, dur: .22, vol: .18, attack: .03, vib: 6, vibHz: 5 }); AK.osc({ f: 370, dur: .5, vol: .18, at: .3, attack: .04, vib: 8, vibHz: 5 }); },
  whoosh() { AK.noise({ dur: .4, vol: .14, type: 'bandpass', f: 300, f1: 1800, q: .8 }); },
  page() { AK.noise({ dur: .3, vol: .12, f: 2500, f1: 600 }); AK.noise({ dur: .25, vol: .08, at: .25, type: 'bandpass', f: 800, f1: 2400, q: 1 }); },
  laugh() { [660, 720, 690, 760, 700].forEach((f, i) => AK.osc({ type: 'triangle', f, dur: .1, vol: .12, at: i * .11 })); },
  sniff() { AK.noise({ dur: .18, vol: .12, type: 'bandpass', f: 1200, q: 2 }); AK.osc({ f: 330, f1: 260, dur: .25, vol: .08, at: .1 }); },
  blub() { AK.osc({ f: 300, f1: 900, dur: .12, vol: .15 }); AK.osc({ f: 600, f1: 300, dur: .15, vol: .12, at: .14 }); },
  rustle() { AK.noise({ dur: .45, vol: .12, type: 'bandpass', f: 3000, f1: 1500, q: .7 }); },
  knock() { AK.osc({ type: 'triangle', f: 180, f1: 90, dur: .12, vol: .25 }); },
  yawn() { AK.osc({ f: 300, f1: 200, dur: .5, vol: .1, vib: 8, vibHz: 5 }); AK.osc({ f: 200, f1: 280, dur: .25, vol: .08, at: .5 }); },
  deny() { AK.osc({ f: 300, dur: .15, vol: .12 }); AK.osc({ f: 220, dur: .25, vol: .12, at: .16 }); },
  tjit() { AK.osc({ f: 3000, f1: 2400, dur: .07, vol: .08 }); AK.osc({ f: 3200, f1: 2500, dur: .08, vol: .08, at: .11 }); AK.osc({ f: 2900, f1: 2300, dur: .07, vol: .06, at: .24 }); },
  munch() { AK.noise({ dur: .16, vol: .28, type: 'bandpass', f: 900, q: 1.2 }); AK.noise({ dur: .14, vol: .2, at: .13, type: 'bandpass', f: 700, q: 1.2 }); AK.osc({ type: 'triangle', f: 160, f1: 90, dur: .12, vol: .18 }); },
  water() { AK.noise({ dur: .55, vol: .12, type: 'lowpass', f: 900, f1: 350 }); AK.osc({ f: 500, f1: 260, dur: .3, vol: .05, at: .1 }); },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => AK.osc({ f, dur: .5, vol: .14, at: i * .1 })); AK.osc({ f: 1568, dur: .9, vol: .14, at: .5 }); },
};

/* ------------------------------------------------------------
   Voorlezen: Web Speech API met Nederlandse stem.
   Zonder Nederlandse stem valt het boek stil terug op geluid.
   ------------------------------------------------------------ */
const TTS = {
  voice: null, token: 0, supported: 'speechSynthesis' in window,
  init() {
    if (!this.supported) return;
    const pick = () => {
      const vs = speechSynthesis.getVoices() || [];
      const nl = vs.filter((v) => v.localService === true && /^nl([-_]|$)/i.test(v.lang || ''));
      this.voice = nl.find((v) => /google|sanne|nora|xander|female|nederlands|dutch/i.test(v.name)) || nl[0] || null;
      document.body.classList.toggle('tts', !!this.voice);
    };
    pick();
    speechSynthesis.onvoiceschanged = pick;
    setTimeout(pick, 600);
  },
  /** iOS/Safari vereisen dat de eerste speak() binnen een tik gebeurt */
  unlock() {
    if (!this.supported || this.unlocked) return;
    this.unlocked = true;
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { /* niks */ }
  },
  cancel() {
    this.token++;
    this.stopClip?.();
    if (!this.supported) return;
    try { speechSynthesis.cancel(); } catch (e) { /* niks */ }
  },
  /** spreekt een tekst en wacht tot hij klaar is (met veiligheids-timeout) */
  speak(text, { reading = false, rate = this.slow ? .6 : .85 } = {}) {
    this.stopClip?.();
    const clip = !reading && !AK.muted && CLIPS[cleanWord(text)];
    if (clip) {
      if (this.supported) speechSynthesis.cancel();
      const audio = this.clip = new Audio("data:audio/mpeg;base64," + clip);
      audio.playbackRate = this.slow ? .78 : 1;
      return new Promise(resolve => {
        const finish = () => {
          if (this.clip === audio) { this.clip = null; this.stopClip = null; }
          resolve();
        };
        this.stopClip = () => { audio.pause(); finish(); };
        audio.onended = audio.onerror = finish;
        audio.play().catch(finish);
      });
    }
    return new Promise((res) => {
      if (!this.supported || !this.voice || AK.muted || !text) return res();
      let done = false;
      const fin = () => { if (!done) { done = true; res(); } };
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.voice = this.voice; u.lang = this.voice.lang; u.rate = rate; u.pitch = 1.1; u.volume = 1;
        u.onend = fin; u.onerror = fin;
        this.current = u;
        setTimeout(() => { if (!done) speechSynthesis.speak(u); }, 40);
        setTimeout(fin, 3200);
      } catch (e) { res(); }
    });
  },
};
