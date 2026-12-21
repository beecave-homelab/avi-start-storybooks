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


function ripple(page) {
  for (const vessel of $$('.vessel',page)) {
    vessel.classList.remove('ripple');
    vessel.getBoundingClientRect();
    vessel.classList.add('ripple');
  }
  return 'blub';
}

function spots(n) {
  const shot=shots[n], list=[];
  function add(w,x,y) {
    list.push({act:w,w,lx:x,ly:y,hidden:n==='seekpage' || ['roos','mat'].includes(w),
      sound:w==='mus'?'tjit':'ping',anim:'a-wiggle',
      onTap:['pan','mok','maan'].includes(w)?ripple:undefined,
      after:n==='seekpage'?seekAfter:undefined});
  }
  if(shot.pip) add('pip',shot.pip[0],Math.max(58,shot.pip[1]-shot.pip[2]*132-40));
  if(shot.sky) add('maan',shot.sky[0],shot.sky[1]+shot.sky[2]+38);
  if(shot.bird) add('mus',shot.bird[0],shot.bird[1]+(shot.birdOffset ?? -81));
  for(const [w,v] of [['pan',shot.pan],['mok',shot.cup]]) {
    if(!v) continue;
    add(w,v[0],v[1]+(w==='pan'?115:155)*v[2]);
    if(v[3]==='full' && !shot.sky) add('maan',v[0]+(shot.moonOffset ?? 0),v[1]-112*v[2]-22);
  }
  if(shot.mat) add('mat',519,616);
  add('roos',229,530);
  return list;
}
const PAGES=[
  {kind:'cover',scene:'cover',vb:'0 0 640 860',par:'xMidYMid meet',title:['de maan','in de pan'],...A('yellow'),
    hotspots:['pip','maan','pan','mus'].map(w=>({w,act:w,onTap:['maan','pan'].includes(w)?ripple:undefined}))},
  {kind:'van',...A('blue'),hotspots:[]},
  ...STORY.map((text,i)=>({num:i+1,text,scene:'draw',hotspots:spots(i+1),...A(Object.keys(ACCENTS)[i%6])})),
  {kind:'klaar',scene:'draw',text:'dat was het.\nde maan in de pan',cls:'klaar',...A('green'),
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
