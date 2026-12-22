'use strict';
const ACCENTS = {
  yellow: ['#f7c948', '#a86a00'], orange: ['#f2994a', '#b4531a'], green: ['#8fd17a', '#2f7d3a'],
  blue: ['#74c7ff', '#1f5f9e'], pink: ['#ff9db5', '#c23b5e'], purple: ['#c3a6ff', '#6a3fb5'],
};
const A = (k) => ({ accent: ACCENTS[k][0], accentInk: ACCENTS[k][1] });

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
    setTimeout(() => toast('raak!'), 300);
  }
}


function spots(n) {
  const seek = n === 'seekpage';
  return cast(n).filter(item=>item.act).map(({w,x,y,act})=>({
    act,w,lx:x,ly:y,hidden:seek || (w==='mat' && n!==4) || (w==='poes' && n===3),
    sound:w==='mus'?'tjit':'ping',anim:'a-hop',after:seek?seekAfter:undefined
  }));
}
const PAGES=[
  {kind:'cover',scene:'cover',vb:'0 0 640 860',par:'xMidYMid meet',title:['wat zit','in de zak?'],...A('yellow'),
    hotspots:['pip','zak','mat'].map(w=>({w,act:w,anim:'a-hop'}))},
  {kind:'van',...A('blue'),hotspots:[]},
  ...STORY.map((text,i)=>({num:i+1,text,scene:'draw',hotspots:spots(i+1),...A(Object.keys(ACCENTS)[i%6])})),
  {kind:'klaar',scene:'draw',text:'dat was het.\nwat zit in de zak?',cls:'klaar',...A('green'),
   extraIn:'<button class="big-btn" data-nav="restart" type="button">weer!</button>',hotspots:spots('klaar')},
  {kind:'woorden',scene:'woorden',vb:'0 0 1000 420',...A('pink'),hotspots:[]},
  {kind:'seekpage',scene:'draw',text:'zoek maar.\nwat is dat?',...A('orange'),hotspots:spots('seekpage')}
];
PAGES.forEach((p) => { if (p.i === undefined) p.i = PAGES.indexOf(p); });

/** alle woordjes van het verhaal (voor de oefenpagina) */
const WORDLIST = Array.from(new Set(
  PAGES.filter((p) => p.num).flatMap((p) => p.text.replace(/\n/g, ' ').split(' ').map(cleanWord))
)).filter(Boolean).sort((a, b) => a.localeCompare(b, 'nl'));

/** zoekplaat: de te vinden woordjes in volgorde */
const SEEK_PAGE = PAGES.find((p) => p.kind === 'seekpage') || PAGES[PAGES.length - 1];
const SEEK_WORDS = (SEEK_PAGE.hotspots || []).map((h) => ({ act: h.act, w: h.w }));
