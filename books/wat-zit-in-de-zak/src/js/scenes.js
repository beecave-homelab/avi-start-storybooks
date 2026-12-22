'use strict';

// Each object carries its drawing and label anchor together.
function cast(n) {
  const items = [];
  function add(w,x,y,svg,act=w) { items.push({w,x,y,svg,act}); }
  add('mat',500,638,'');
  if (n===3 || n===4) {
    add('poes',710,198,kitten(n===3));
    add('zak',410,186,sack(410,563,1.19));
  } else if (n===8 || n===9) {
    add('zak',500,545,sack(500,610,1.32,true));
    add('oor',337,125,`<g transform="translate(500 278) scale(1.33)"><g data-act="oor" class="anim-b">
      ${ear(-25,0,1)}${n===9?ear(25,0,-1)+snout(-12):''}</g></g>`);
  } else if (n>=10 || n==='klaar') {
    add('zak',245,602,sack(267,554,.78,true));
    add('pip',351,154,pip(548,273,1.22,n===11||n===13?'wow':'happy',n===12?-12:8));
    add(null,0,0,pig(n===10?494:611,n===10?474:455,.91,n===11),'big');
    if(n===11 || n===13) add(null,0,0,say(746,201,n===11?'boe!':'hik!','pip',[-89,80]));
    if(n===13) {
      add(null,0,0,say(800,374,'pip?','big',[-98,63]));
      add(null,0,0,say(342,251,'hik!','pip',[120,69]));
    }
    if(n==='klaar') add('mus',786,275,mus({x:780,y:365,s:1.75,flip:true}));
  } else {
    const perched=n===6, search=n==='seekpage';
    const x=n===2?310:340, y=perched?331:305;
    add('pip',x,perched||search?609:130,pip(x,y,1,n===7?'happy':'wow',n===2?-12:9));
    add('zak',660,n===2?517:605,sack(660,n===2?457:556,n===7?1.18:1,n===7));
    if(n===1 || n===2) add(null,0,0,say(751,n===2?107:179,'hik!'));
    if(perched || search) add('mus',505,146,mus({x:x+15,y:y-184,s:1.94}));
    if(n===5) add('veer',740,142,`<g transform="translate(704 219) rotate(33)"><g data-act="veer" class="anim-b"><path fill="#99624b" d="M0 50Q-65-5 0-80Q54-13 0 50"/><path stroke="#fff1d2" stroke-width="6" d="M0 67V-51M0 0L22-21M0 15L-20-4"/></g></g>`);
  }
  return items;
}

const SCENES = {
  cover(u) {
    return room(u)+`<path fill="#14675f" d="M0 0H640V196Q320 270 0 196Z"/>`+
      pip(188,435,1.17,'wow',12)+sack(435,678,1.24)+say(522,271,'hik!');
  },
  draw(u,p) { return room(u)+cast(p.num || p.kind).map(item=>item.svg).join(''); },
  woorden(u) { return room(u)+pig(500,218,1.26,false); }
};
function labelsOf(p) {
  return p.hotspots.filter(h=>h.lx).map(h=>label({...h,x:h.lx,y:h.ly})).join('');
}
