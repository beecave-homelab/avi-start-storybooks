'use strict';

function garden(u,seed) {
  return defs(u)+skyBase(u)+starField(seed,{n:42,maxY:385})+
    cloud({x:110,y:190,s:.85,act:''})+cloud({x:869,y:266,s:.75,act:''})+
    `<path fill="#196372" d="M0 368Q270 188 591 388T1000 296V710H0Z"/>
    <path fill="#124959" d="M0 415Q154 300 422 429T1000 366V710H0Z"/>
    <path fill="#31887f" d="M0 496Q460 397 1000 469V710H0Z"/>`+
    Array.from({length:24},(_,i)=>`<path d="M${(i*179)%1000} ${492+i*9}q8-30 20-30l-7 27 24-19-9 24Z" fill="#61b795" opacity=".58"/>`).join('');
}

// Elke regel bepaalt de uitsnede, de blik van Pip en wat het water laat zien.
const shots = {
  1: {mat:true,pip:[480,280,1.16,'happy',-6]},
  2: {pip:[318,296,1,'wow',12],pan:[640,481,.78,'empty']},
  3: {pan:[500,366,1.37,'full']},
  4: {pip:[361,242,1.18,'happy',14],pan:[601,471,.86,'full']},
  5: {pan:[500,389,1.3,'splash'], finger:true},
  6: {pip:[648,229,1.05,'wow',-17],pan:[394,452,.99,'empty']},
  7: {pip:[500,244,1.13,'sip',-8],pan:[500,511,.72,'empty']},
  8: {moonOffset:75,pip:[363,216,1.05,'happy',8],pan:[551,458,1,'full']},
  9: {pip:[347,375,.87,'up',-19],bird:[472,233,1.6],sky:[680,158,104]},
  10:{sky:[506,149,111],pan:[500,482,.88,'full']},
  11:{pip:[355,281,1.04,'wow',9],cup:[632,430,.8,'empty']},
  12:{bird:[345,219,1.65],cup:[551,358,.98,'full']},
  13:{pip:[325,295,.84,'happy',8],pan:[355,499,.64,'full'],cup:[681,510,.46,'full'],bird:[700,402,1.65],sky:[584,132,88]},
  klaar:{birdOffset:100,sky:[500,202,135],bird:[520,473,2.1]},
  seekpage:{mat:true,pip:[320,287,.84,'happy',-9],sky:[663,158,98],bird:[511,319,1.35],pan:[356,494,.63,'full'],cup:[682,483,.53,'full']},
};
function draw(u,p) {
  const shot=shots[p.num || p.kind];
  let svg=garden(u,17+p.i);
  const {sky,bird,pan,cup,finger}=shot;
  if(sky) svg+=moon(u,{x:sky[0],y:sky[1],r:sky[2],mood:p.kind==='klaar'?'sleep':'happy'});
  svg+=`<g data-act="mat"><ellipse cx="500" cy="572" rx="352" ry="99" fill="#dc8069"/>
    <ellipse cx="500" cy="565" rx="334" ry="88" fill="#ffb982" stroke="#ffe0a6" stroke-dasharray="14 12" stroke-width="9"/></g>`;
  if(shot.pip) svg+=pip(...shot.pip);
  if(bird) svg+=mus({x:bird[0],y:bird[1],s:bird[2],flying:p.num===9 || p.num===12 || p.kind==="klaar" || p.kind==="seekpage",flip:p.num===13});
  if(pan) svg+=vessel(u,...pan.slice(0,3),false,pan[3],p.kind==='seekpage');
  if(cup) svg+=vessel(u,...cup.slice(0,3),true,cup[3],p.kind==='seekpage');
  if(finger) svg+=`<g pointer-events="none" transform="rotate(-32 500 377)">
    <rect x="470" y="185" width="60" height="192" rx="30" fill="#da8858"/>
    <rect x="422" y="118" width="151" height="149" rx="62" fill="#da8858"/>
    <rect x="408" y="-180" width="180" height="363" rx="42" fill="#ffbf35"/></g>`;
  return svg+flower({x:209,y:637});
}

const SCENES = {
  cover(u) {
    return defs(u)+skyBase(u)+starField(11,{n:44,maxX:640,maxY:820})+
      pip(292,391,1.02,'wow',9)+mus({x:505,y:454,s:1.55,flip:true})+
      vessel(u,320,578,1,false,'full');
  },
  draw,
  woorden(u) {
    return garden(u,44)+moon(u,{x:499,y:200,r:137,mood:'happy'})+
      mus({x:281,y:263,s:1.8,flying:true});
  },
};
function labelsOf(p) {
  return p.hotspots.filter(h=>h.lx).map(h=>label({...h,x:h.lx,y:h.ly})).join('');
}
