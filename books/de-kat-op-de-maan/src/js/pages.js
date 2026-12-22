/* ============================================================
   pages.js — het verhaal, de woordlabels en wat er gebeurt als je tikt

   LEESNIVEAU: avi start
   - alleen kleine letters
   - elk woord: één lettergreep, klankzuiver, zonder twee medeklinkers na elkaar
   - hooguit vier letters per woord (de, het, een, je en er zijn korte woordjes
     die kinderen direct uit het hoofd leren)
   - elke zin op een eigen regel, hooguit vijf woorden

   Dit bestand bevat het voorbeeldverhaal "de kat op de maan". Vervang de teksten, de
   pagina's en de hotspots door je eigen verhaal; de opbouw van een pagina staat in
   README.md. tools/avi-check.js controleert bij elke build of elk woord (ook labels,
   tekstballonnen, woordjes en de zoekplaat) aan de regels voldoet.
   ============================================================ */
'use strict';

const ACCENTS = {
  yellow: ['#f7c948', '#a86a00'], orange: ['#f2994a', '#b4531a'], green: ['#8fd17a', '#2f7d3a'],
  blue: ['#74c7ff', '#1f5f9e'], pink: ['#ff9db5', '#c23b5e'], purple: ['#c3a6ff', '#6a3fb5'],
};
const A = (k) => ({ accent: ACCENTS[k][0], accentInk: ACCENTS[k][1] });

/* ---------- wat er gebeurt bij een tik (geeft evt. een ander geluid terug) ---------- */
const MOODS = ['sleep', 'sad', 'wow', 'happy', 'laugh', 'love', 'sleepyhappy'];
function setMood(pageEl, mood) {
  const m = $('.mood-g', pageEl);
  if (!m) return;
  m.classList.remove(...MOODS.map((k) => 'mood-' + k));
  m.classList.add('mood-' + mood);
  m.dataset.mood = mood;
}
function catEl(pageEl) { return $('[data-cat]', pageEl); }
function hopAnim(c, x0, y0, x1, y1, top) {
  const land = () => { c.dataset.pose = 'sit'; restartAnim($('.anim-b', c), 'a-squash'); };
  try {
    const a = c.animate([
      { transform: `translate(${x0}px, ${y0}px)` },
      { transform: `translate(${(x0 + x1) / 2}px, ${top}px)`, offset: .5 },
      { transform: `translate(${x1}px, ${y1}px)` },
    ], { duration: 720, easing: 'ease-in-out' });
    a.onfinish = land;
  } catch (e) { land(); }
}

const ACT = {
  win(pageEl) { const w = $('.win-g', pageEl); if (w) w.classList.toggle('off'); return 'click'; },
  lamp(pageEl) { const l = $('.lamp', pageEl); if (l) l.classList.toggle('off'); return 'click'; },
  fish(pageEl) { restartAnim($('.fish', pageEl), 'a-fish'); return 'blub'; },
  leaf(pageEl) { restartAnim($('.leaf-fall', pageEl), 'a-fall'); return 'rustle'; },
  tear(pageEl) { restartAnim($('.tear', pageEl), 'a-tear'); return 'sniff'; },
  laugh(pageEl) { const m = $('.mood-g', pageEl); if (m) restartAnim(m, 'a-bounce'); return 'laugh'; },
  wow(pageEl) { setMood(pageEl, 'wow'); return 'chime'; },
  yawn(pageEl) { return 'yawn'; },
  zzz(pageEl) { restartAnim($('.zzz-g', pageEl), 'a-pop'); return 'purr'; },
  zon(pageEl) { restartAnim($('.zon-g', pageEl), 'a-dip'); return 'water'; },
  zee(pageEl) { restartAnim($('.zee-g', pageEl), 'a-wave'); return 'water'; },
  /** van de koek knabbelen: bij elke tik een hapje kleiner */
  koek(pageEl) {
    const k = $('.koek-s', pageEl);
    if (k) { let s = +(k.dataset.s || 1) - .2; if (s < .45) s = 1; k.dataset.s = s; k.style.transform = `scale(${s})`; }
    return 'munch';
  },
  /** huppelen op de plek */
  hopIn(pageEl) {
    const c = catEl(pageEl);
    if (!c) return 'boing';
    const x = +c.dataset.x, y = +c.dataset.y;
    c.dataset.pose = 'jump';
    hopAnim(c, x, y, x, y, y - 120);
    return 'boing';
  },
  /** huppelen in de richting van de maan (drie hoppingen, dan kijkt de maan op) */
  hopNaar(pageEl) {
    const c = catEl(pageEl);
    if (!c) return 'boing';
    if (c.dataset.x0 === undefined) { c.dataset.x0 = c.dataset.x; c.dataset.y0 = c.dataset.y; }
    const n = Math.min((+pageEl.dataset.hops || 0) + 1, 3);
    pageEl.dataset.hops = n;
    const x0 = +c.dataset.x, y0 = +c.dataset.y;
    const x1 = +c.dataset.x0 + 85 * n, y1 = +c.dataset.y0 - 25 * n;
    c.dataset.x = x1; c.dataset.y = y1; c.dataset.pose = 'jump';
    c.style.transform = `translate(${x1}px, ${y1}px)`;
    hopAnim(c, x0, y0, x1, y1, Math.min(y0, y1) - 120);
    if (n >= 3) setTimeout(() => setMood(pageEl, 'wow'), 600);
    return () => SFX.hop(n);
  },
  land(pageEl) {
    const c = catEl(pageEl);
    if (c && c.dataset.pose === 'jump') {
      c.dataset.pose = 'sit';
      c.style.transform = `translate(${c.dataset.x}px, ${c.dataset.y2}px)`;
      setTimeout(() => restartAnim($('.anim-b', c), 'a-squash'), 480);
      setMood(pageEl, 'happy');
      return 'boing';
    }
    return 'meow';
  },
};

/** zoekplaat: telling bijwerken en juichen als alles gevonden is */
function seekAfter(pageEl) {
  const p = PAGES[+pageEl.dataset.idx];
  const found = STATE.found[p.i] || new Set();
  const slots = $$('.seekbar .seekslot', pageEl);
  slots.forEach((s) => s.classList.toggle('got', found.has(s.dataset.act)));
  const n = Math.min(found.size, slots.length);
  $('.seekbar .count', pageEl).textContent = `${n} / ${slots.length}`;
  if (n === slots.length && !pageEl.dataset.cheered) {
    pageEl.dataset.cheered = '1';
    AK.ensure(); SFX.fanfare();
    const m = $('.mood-g', pageEl); if (m) restartAnim(m, 'a-bounce');
    setTimeout(() => toast('alles gevonden!'), 300);
  }
}

/* ---------- het boek ---------- */
const PAGES = [
  { i: 0, kind: 'cover', scene: 'cover', vb: '0 0 640 860', par: 'xMidYMid meet', title: ['de kat', 'op de maan'], ...A('yellow'),
    hotspots: [{ act: 'kat', w: 'kat', sound: 'meow' }, { act: 'maan', w: 'maan', sound: 'chime' }] },

  { i: 1, kind: 'van', ...A('blue'), hotspots: [] },

  { i: 2, num: 1, scene: 'roof', text: 'dit is poes.\npoes zit op het dak.', ...A('yellow'), hotspots: [
    { act: 'cat', w: 'poes', lx: 612, ly: 150, sound: 'meow' },
    { act: 'dak', w: 'dak', lx: 480, ly: 470, sound: 'boing', anim: 'a-wiggle' },
    { act: 'raam', w: 'raam', lx: 727, ly: 548, onTap: ACT.win },
    { act: 'hek', w: 'hek', lx: 250, ly: 652, hidden: true, sound: 'knock', anim: 'a-wiggle' },
    { act: 'roos', w: 'roos', lx: 430, ly: 616, hidden: true, sound: 'ping', anim: 'a-wiggle' },
    { act: 'mus', w: 'mus', lx: 262, ly: 486, hidden: true, sound: 'tjit' },
  ] },

  { i: 3, num: 2, scene: 'zee', text: 'de zon is in zee.\nwat is dat daar?\ndat is de maan.', ...A('blue'), hotspots: [
    { act: 'maan', w: 'maan', lx: 700, ly: 395, sound: 'chime', anim: 'a-glow' },
    { act: 'cat', w: 'poes', lx: 395, ly: 335, sound: 'meow' },
    { act: 'zon', w: 'zon', lx: 420, ly: 540, onTap: ACT.zon },
    { act: 'zee', w: 'zee', lx: 740, ly: 660, onTap: ACT.zee },
    { act: 'boot', w: 'boot', lx: 330, ly: 652, hidden: true, sound: 'boing' },
  ] },

  { i: 4, num: 3, scene: 'sip', text: 'de maan is sip.\nwat is er?', ...A('purple'), hotspots: [
    { act: 'maan', w: 'maan', lx: 230, ly: 360, sound: 'chime' },
    { act: 'maan', w: 'sip', lx: 760, ly: 300, onTap: ACT.tear },
    { act: 'cat', w: 'poes', noLabel: true, hidden: true, sound: 'meow' },
    { act: 'zeg', w: 'wat', noLabel: true, hidden: true, sound: 'pop' },
  ] },

  { i: 5, num: 4, scene: 'pak', text: 'ik mis een maat.\nik kom naar je toe.\nik pak een koek.', ...A('orange'), hotspots: [
    { act: 'maan', w: 'maan', lx: 520, ly: 200, sound: 'chime' },
    { act: 'cat', w: 'poes', lx: 300, ly: 660, sound: 'meow' },
    { act: 'tas', w: 'tas', lx: 450, ly: 660, sound: 'boing' },
    { act: 'koek', w: 'koek', lx: 565, ly: 662, onTap: ACT.koek },
    { act: 'zeg', w: 'maat', noLabel: true, hidden: true, sound: 'pop' },
    { act: 'zeg', w: 'toe', noLabel: true, hidden: true, sound: 'pop' },
  ] },

  { i: 6, num: 5, scene: 'boom', text: 'hop, poes, hop!\npoes zit in de boom.', ...A('green'), hotspots: [
    { act: 'cat', w: 'poes', lx: 450, ly: 398, sound: 'boing', anim: 'a-squash' },
    { act: 'boom', w: 'boom', lx: 780, ly: 600, sound: 'rustle', anim: 'a-wiggle' },
    { act: 'tak', w: 'tak', lx: 690, ly: 480, hidden: true, onTap: ACT.leaf },
    { act: 'hek', w: 'hek', lx: 460, ly: 520, hidden: true, sound: 'knock', anim: 'a-wiggle' },
    { act: 'roos', w: 'roos', lx: 700, ly: 588, hidden: true, sound: 'ping', anim: 'a-wiggle' },
  ] },

  { i: 7, num: 6, scene: 'rook', text: 'hop maar, poes!\npoes zit op de rook.', ...A('green'), hotspots: [
    { act: 'cat', w: 'poes', lx: 780, ly: 240, onTap: ACT.hopIn },
    { act: 'rook', w: 'rook', lx: 430, ly: 340, sound: 'whoosh' },
    { act: 'mus', w: 'mus', lx: 330, ly: 240, hidden: true, sound: 'tjit' },
    { act: 'dak', w: 'dak', lx: 420, ly: 480, hidden: true, sound: 'boing', anim: 'a-wiggle' },
  ] },

  { i: 8, num: 7, scene: 'nabij', text: 'daar is de maan!\nhop, poes, hop!', ...A('blue'), hotspots: [
    { act: 'maan', w: 'maan', lx: 690, ly: 545, onTap: ACT.wow },
    { act: 'cat', w: 'poes', lx: 280, ly: 410, onTap: ACT.hopNaar },
    { act: 'mus', w: 'mus', lx: 230, ly: 212, hidden: true, sound: 'tjit' },
  ] },

  { i: 9, num: 8, scene: 'land', text: 'poes zit op de maan.\neen maat!\neen maat!', ...A('yellow'), hotspots: [
    { act: 'cat', w: 'poes', lx: 370, ly: 400, onTap: ACT.land },
    { act: 'maan', w: 'maan', lx: 760, ly: 640, sound: 'chime', anim: 'a-glow' },
    { act: 'zeg', w: 'maat', noLabel: true, hidden: true, sound: 'pop' },
    { act: 'put', w: 'put', lx: 300, ly: 545, hidden: true, sound: 'pop' },
    { act: 'tas', w: 'tas', lx: 760, ly: 470, hidden: true, sound: 'boing' },
  ] },

  { i: 10, num: 9, scene: 'zoen', text: 'is de maan sip?\nnee hoor!\neen zoen van poes.', ...A('orange'), hotspots: [
    { act: 'maan', w: 'maan', lx: 760, ly: 650, onTap: ACT.laugh },
    { act: 'maan', w: 'sip', noLabel: true, hidden: true, onTap: ACT.tear },
    { act: 'cat', w: 'poes', lx: 350, ly: 400, sound: 'meow' },
    { act: 'zoen', w: 'zoen', lx: 760, ly: 385, sound: 'chime', anim: 'a-pop' },
    { act: 'poot', w: 'poot', lx: 590, ly: 505, hidden: true, sound: 'boing', anim: 'a-wiggle' },
  ] },

  { i: 11, num: 10, scene: 'koek', text: 'poes eet een koek.\nde maan eet mee.\nzoet!', ...A('pink'), hotspots: [
    { act: 'cat', w: 'poes', lx: 340, ly: 330, sound: 'meow' },
    { act: 'maan', w: 'maan', lx: 760, ly: 650, onTap: ACT.laugh },
    { act: 'maan', w: 'mee', noLabel: true, hidden: true, onTap: ACT.laugh },
    { act: 'koek', w: 'koek', lx: 580, ly: 340, onTap: ACT.koek },
    { act: 'koek', w: 'zoet', noLabel: true, hidden: true, onTap: ACT.koek },
    { act: 'tas', w: 'tas', lx: 250, ly: 530, hidden: true, sound: 'boing' },
    { act: 'put', w: 'put', lx: 790, ly: 545, hidden: true, sound: 'pop' },
  ] },

  { i: 12, num: 11, scene: 'moe', text: 'poes is moe.\nik kom weer.\neen zoen van de maan.', ...A('purple'), hotspots: [
    { act: 'cat', w: 'poes', lx: 350, ly: 400, onTap: ACT.yawn },
    { act: 'cat', w: 'moe', lx: 350, ly: 330, onTap: ACT.yawn },
    { act: 'maan', w: 'maan', lx: 760, ly: 650, sound: 'chime', anim: 'a-glow' },
    { act: 'zoen', w: 'zoen', noLabel: true, hidden: true, sound: 'chime' },
    { act: 'zeg', w: 'weer', noLabel: true, hidden: true, sound: 'pop' },
    { act: 'oor', w: 'oor', lx: 545, ly: 225, hidden: true, sound: 'ping', anim: 'a-wiggle' },
    { act: 'poot', w: 'poot', lx: 600, ly: 440, hidden: true, sound: 'boing', anim: 'a-wiggle' },
  ] },

  { i: 13, num: 12, scene: 'mat', text: 'poes zit op de mat.\nde maan is er weer.', ...A('blue'), hotspots: [
    { act: 'cat', w: 'poes', lx: 560, ly: 480, onTap: ACT.zzz },
    { act: 'mat', w: 'mat', lx: 230, ly: 662, sound: 'boing', anim: 'a-wiggle' },
    { act: 'maan', w: 'maan', lx: 660, ly: 262, sound: 'chime', anim: 'a-glow' },
    { act: 'raam', w: 'raam', lx: 770, ly: 345, sound: 'click', anim: 'a-wiggle' },
    { act: 'lamp', noLabel: true, hidden: true, onTap: ACT.lamp },
    { act: 'vis', w: 'vis', lx: 210, ly: 390, hidden: true, onTap: ACT.fish, anim: 'a-fish' },
    { act: 'mok', w: 'mok', lx: 800, ly: 415, hidden: true, sound: 'pop' },
  ] },

  { i: 14, num: 13, scene: 'maat', text: 'maan, mis je een maat?\nnee!\npoes is de maat.', ...A('yellow'), hotspots: [
    { act: 'maan', w: 'maan', lx: 560, ly: 530, sound: 'chime', anim: 'a-glow' },
    { act: 'cat', w: 'poes', lx: 330, ly: 385, sound: 'meow' },
    { act: 'cat', w: 'maat', lx: 340, ly: 450, sound: 'chime' },
    { act: 'mus', w: 'mus', lx: 420, ly: 545, hidden: true, sound: 'tjit' },
  ] },

  { i: 15, kind: 'klaar', scene: 'klaar', text: 'dat was het.\nde kat op de maan.', cls: 'klaar', ...A('green'),
    extraIn: '<button class="big-btn" data-nav="restart" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v5h5"/></svg>weer!</button>',
    hotspots: [
      { act: 'kat', w: 'kat', lx: 640, ly: 280, sound: 'meow' },
      { act: 'maan', w: 'maan', lx: 500, ly: 575, onTap: ACT.laugh },
    ] },

  { i: 16, kind: 'woorden', scene: 'woorden', vb: '0 0 1000 420', ...A('pink'), hotspots: [] },

  { i: 17, kind: 'seekpage', scene: 'seek', text: 'zoek maar.\nwat is dat?', ...A('orange'), hotspots: [
    { act: 'kat', w: 'kat', lx: 420, ly: 290, hidden: true, sound: 'meow', after: seekAfter },
    { act: 'dak', w: 'dak', lx: 200, ly: 390, hidden: true, sound: 'boing', anim: 'a-wiggle', after: seekAfter },
    { act: 'boom', w: 'boom', lx: 761, ly: 545, hidden: true, sound: 'rustle', anim: 'a-wiggle', after: seekAfter },
    { act: 'tak', w: 'tak', lx: 560, ly: 520, hidden: true, onTap: ACT.leaf, after: seekAfter },
    { act: 'mus', w: 'mus', lx: 620, ly: 445, hidden: true, sound: 'tjit', after: seekAfter },
    { act: 'maan', w: 'maan', lx: 520, ly: 280, hidden: true, sound: 'chime', anim: 'a-glow', after: seekAfter },
    { act: 'roos', w: 'roos', lx: 650, ly: 605, hidden: true, sound: 'ping', anim: 'a-wiggle', after: seekAfter },
    { act: 'hek', w: 'hek', lx: 450, ly: 556, hidden: true, sound: 'knock', anim: 'a-wiggle', after: seekAfter },
    { act: 'vis', w: 'vis', lx: 180, ly: 600, hidden: true, sound: 'blub', anim: 'a-fish', after: seekAfter },
    { act: 'pop', w: 'pop', lx: 545, ly: 608, hidden: true, sound: 'boing', after: seekAfter },
  ] },
];
PAGES.forEach((p) => { if (p.i === undefined) p.i = PAGES.indexOf(p); });

/** alle woordjes van het verhaal (voor de oefenpagina) */
const WORDLIST = Array.from(new Set(
  PAGES.filter((p) => p.num).flatMap((p) => p.text.replace(/\n/g, ' ').split(' ').map(cleanWord))
)).filter(Boolean).sort((a, b) => a.localeCompare(b, 'nl'));

/** zoekplaat: de te vinden woordjes in volgorde */
const SEEK_PAGE = PAGES.find((p) => p.kind === 'seekpage') || PAGES[PAGES.length - 1];
const SEEK_WORDS = (SEEK_PAGE.hotspots || []).map((h) => ({ act: h.act, w: h.w }));
