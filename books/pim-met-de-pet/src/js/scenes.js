function garden() {
  return `<rect width="1000" height="900" fill="#a2e8d2"/>
    <circle cx="742" cy="145" r="91" fill="#fff3aa"/>
    <path d="M0 450Q250 136 548 439Q936 212 1000 338V900H0" fill="#55b898"/>
    <path d="M0 507Q446 388 1000 497V900H0" fill="#aed567"/>
    ${Array.from({length:29},(_,i)=>`<g transform="translate(${i*137%1000} ${490+i*71%210})"><path d="M-12 0l12 10 8-17" stroke="#689f60" stroke-width="7" fill="none"/><circle cy="-8" r="7" fill="#fff4b1"/></g>`).join('')}`;
}

function meadow(u,p) {
  const n=p.num || 14, seek=p.kind==='seekpage';
  const low=n===10 || n===11;
  const x=n===3?490:n===5?420:340;
  const y=n===3?465:n===9?385:450;
  const angle=n===5?17:n===9?-12:0;
  let art=garden();
  if(n>=8 && n!==10) {
    art+=prop('tak',746,287,'<path d="M-155 0Q35 20 270 -65" fill="none" stroke="#84462e" stroke-width="30" stroke-linecap="round"/><path d="M73 -15q0 -90 78 -83q0 52 -78 83" fill="#247855"/>');
    art+=mus({x:694,y:n===12?197:236,s:3,flip:true,flying:n===12});
  }
  if((n>=4 && n<=7)||n>=11) art+=hen(703,n===12?413:490);
  art+=mole(x,y,angle);
  if(n===1) art+=cap(660,565,8);
  else if(n===13) art+=prop('pet',670,383,'<g transform="scale(.68)">'+cap(0,0,-8).replace('data-act="pet"','')+'</g>');
  else art+=cap(x+(low?12:0),n===2?237:n===12?159:y-(low?21:88),low?9:angle-5);
  if((n>=4 && n<=6)||seek) art+=koek({x:n===4?565:522,y:n===5?485:574,s:n===4?1.35:1});
  return art;
}

const SCENES={
  meadow,
  cover:()=>garden()+mole(305,535,0)+cap(305,448,-7),
  woorden:()=>garden()+mole(480,260,0)+cap(480,175,-6)
};
function labelsOf(p) {
  return (p.hotspots || []).filter((h) => h.lx !== undefined && !h.noLabel)
    .map((h) => label({ x: h.lx, y: h.ly, w: h.w, act: h.act, hidden: !!h.hidden })).join('');
}
