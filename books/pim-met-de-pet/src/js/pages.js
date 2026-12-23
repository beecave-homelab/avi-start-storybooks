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
    setTimeout(() => toast('top!'), 300);
  }
}
const lines = [
  "dit is pim.\nwat is dat?",
  "een pet!\npim zet de pet op.",
  "waar is pim?\nzoek me maar!",
  "daar is kip.\nkip eet een koek.",
  "hap!\neen hap van de koek!",
  "hee, pim!\nook een hap?",
  "hoe kan dat?\nde pet is op!",
  "daar is mus.\nmus zit op een tak.",
  "boe!\nhee, pim!",
  "een ruk aan de pet!\nte ver!",
  "waar is kip?\nwaar is mus?",
  "boe!\nboe!",
  "daar ben je, kip!\nen daar is mus!\nmaar waar is de pet?"
];
function targets(n,hidden=false) {
  const {x,hatX,hatY}=pose(n);
  const label = n===12 ? [hatX-113,hatY+62] : n===13 ? [hatX-126,hatY-73] : [hatX,hatY-164];
  const items=[['pim',x,650],['pet',...label]];
  if(n>=4 && n<=7 || n>=11) items.push(['kip',790,628]);
  if(n>=4 && n<=6 || hidden) items.push(['koek',547,654]);
  if(n>=8 && n!==10) items.push(['mus',676,100],['tak',799,335]);
  return items.map(([w,lx,ly])=>({w,act:w,lx,ly,hidden,anim:'dig',sound:w==='mus'?'tjit':'boing',after:hidden?seekAfter:undefined}));
}

const PAGES=[
  {kind:'cover',scene:'cover',vb:'0 0 640 860',par:'xMidYMid meet',title:['pim met','de pet'],hotspots:targets(1).map(h=>({...h,noLabel:true}))},
  {kind:'van',hotspots:[]},
  ...lines.map((text,i)=>({num:i+1,text,scene:'meadow',hotspots:targets(i+1)})),
  {kind:'klaar',cls:'klaar',text:'dat was het.\npim met de pet.',scene:'meadow',
    extraIn:'<button class="big-btn" data-nav="restart" type="button">weer!</button>',hotspots:targets(14)},
  {kind:'woorden',scene:'woorden',vb:'0 0 1000 420',hotspots:[]},
  {kind:'seekpage',scene:'meadow',text:'zoek maar.\nwat is dat?',hotspots:targets(14,true)}
];
PAGES.forEach((p,i)=>Object.assign(p,{i,par:p.par || 'xMidYMax meet',accent:'#ff855e',accentInk:'#903223'}));
const WORDLIST = Array.from(new Set(
  PAGES.filter((p) => p.num).flatMap((p) => p.text.replace(/\n/g, ' ').split(' ').map(cleanWord))
)).filter(Boolean).sort((a, b) => a.localeCompare(b, 'nl'));

/** zoekplaat: de te vinden woordjes in volgorde */
const SEEK_PAGE = PAGES.find((p) => p.kind === 'seekpage') || PAGES[PAGES.length - 1];
const SEEK_WORDS = (SEEK_PAGE.hotspots || []).map((h) => ({ act: h.act, w: h.w }));
