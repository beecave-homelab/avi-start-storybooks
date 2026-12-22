/* ============================================================
   art.js — SVG-bouwstenen voor de prenten
   Coördinaten: viewBox 1000 × 700, veilig gebied x 150–850, y 50–700
   ============================================================ */
'use strict';

const INK = '#2b2140';
function label({ x, y, w, act, hidden = false, fs = 34 }) {
  const width = Math.max(w.length * fs * 0.56, fs * 1.8) + 14, h = fs * 1.55;
  const x0 = (-width / 2).toFixed(0), y0 = (-h / 2).toFixed(0), hw = width.toFixed(0), hh = h.toFixed(0);
  return `<g transform="translate(${x} ${y})" class="label${hidden ? ' hidden' : ''}" data-act="${act}" data-w="${cleanWord(w)}">
    <g class="lbl-in"><rect class="lbl-bg" x="${x0}" y="${y0}" width="${hw}" height="${hh}" rx="${(h / 2).toFixed(0)}" fill="#fff" opacity="0"/>
    <text class="lbl-t" text-anchor="middle" dy=".36em" font-size="${fs}">${w}</text>
    <rect x="${x0}" y="${y0}" width="${hw}" height="${hh}" fill="transparent"/></g>
  </g>`;
}


function mus({ x, y, s = 1, flying = false, act = 'mus', flip = false }) {
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s},${s})"><g class="anim-b" data-act="${act}">
    <path d="M-22 -4 l -16 -8 l 3 12 z" fill="#7a6a58"/>
    <ellipse cx="0" cy="0" rx="24" ry="17" fill="#a08f7a"/>
    <ellipse cx="5" cy="6" rx="14" ry="9" fill="#e6dcc8"/>
    <circle cx="18" cy="-12" r="13" fill="#a08f7a"/>
    <path d="M10 -20 a 13 13 0 0 1 14 -4 z" fill="#6b5a48"/>
    <circle cx="22" cy="-14" r="3" fill="${INK}"/><circle cx="23" cy="-15" r="1" fill="#fff"/>
    <path d="M30 -13 l 11 3 l -11 4 z" fill="#f0a030"/>
    ${flying
      ? `<g class="wing" style="transform-origin:50% 100%"><path d="M-14 -8 C -24 -36 -52 -48 -76 -38 C -60 -22 -40 -10 -12 -2 Z" fill="#7a6a58"/><path d="M-30 -20 C -42 -30 -54 -34 -66 -34" stroke="#5f5140" stroke-width="3" fill="none" stroke-linecap="round"/></g>`
      : `<path d="M-12 -8 C -4 -16 14 -14 16 -4 C 6 4 -8 4 -12 -8 Z" fill="#7a6a58"/><path d="M-6 -8 C 0 -11 8 -10 11 -6" stroke="#5f5140" stroke-width="2.5" fill="none" stroke-linecap="round"/>
         <path d="M-5 17 v 8 M5 17 v 8" stroke="#6b5a48" stroke-width="2.5" stroke-linecap="round"/>`}
  </g></g>`;
}

// Pip in een groene jas. Het anker ligt tussen de ogen.
function pip(x,y,s,emotion,tilt=0) {
  const sad=emotion==='sip', wow=emotion==='wow', up=emotion==='up';
  return `<g transform="translate(${x} ${y}) scale(${s})"><g data-act="pip" class="anim-b">
    <g fill="#20375a"><ellipse cx="-63" cy="215" rx="76" ry="38"/><ellipse cx="70" cy="214" rx="70" ry="39"/></g>
    <path d="M-104 221q-45 0-42 32h81v-32M100 221q45 0 42 32H65v-32" fill="#ec7963"/>
    <path d="M-102 183Q-92 60 0 50Q101 56 105 186Q12 221-102 183" fill="#22998a"/>
    <path d="M-70 103Q0 154 73 102M0 123V191" fill="none" stroke="#13615c" stroke-width="8"/>
    <path d="M-77 122Q-118 204 -36 195M75 132Q123 192 44 194" fill="none" stroke="#4bb6a5" stroke-width="41" stroke-linecap="round"/>
    <g fill="#c77753"><circle cx="-35" cy="193" r="20"/><circle cx="40" cy="193" r="20"/></g>
    <g transform="rotate(${tilt})">
    <circle cy="-11" r="129" fill="#167b73"/><circle cy="-8" r="116" fill="#462238"/>
    <ellipse cy="9" rx="102" ry="92" fill="#d98c60"/>
    <g fill="#402237">${[-84,-46,-6,39,81].map((cx,i)=>`<circle cx="${cx}" cy="${[-44,-68,-72,-66,-44][i]}" r="${[28,38,33,40,26][i]}"/>`).join('')}</g>
    <g fill="#ec725d"><ellipse cx="-54" cy="44" rx="22" ry="12"/><ellipse cx="74" cy="44" rx="18" ry="11"/></g>
    ${[-27,51].map(cx=>`<g transform="translate(${cx} ${up?-2:18})"><ellipse rx="12" ry="17" fill="#321b29"/><circle cx="4" cy="-6" r="4" fill="white"/></g>`).join('')}
    ${wow?'<ellipse cx="15" cy="60" rx="11" ry="14" fill="#542139"/>':`<path d="M-4 58q18 ${sad?-20:24} 36 0" fill="none" stroke="#532237" stroke-width="7" stroke-linecap="round"/>`}
    <path d="M-96 -86q28-37 74-43" stroke="#80dcca" stroke-width="11" fill="none" stroke-linecap="round"/>
    </g></g></g>`;
}

// Borduursteken, brede kleurvlakken en een zacht geruite voering.
function room(u) {
  return `<defs><pattern id="wall${u}" width="88" height="96" patternUnits="userSpaceOnUse">
    <rect width="88" height="96" fill="#ffe2a3"/>
    <path d="M44 38q-22-9-17-23 16 1 17 23m2 0q1-18 17-23 4 16-17 23" fill="#f3c67d"/>
    <circle cx="3" cy="73" r="4" fill="#efb96c"/></pattern></defs>
    <path fill="url(#wall${u})" d="M0 0H1000V700H0Z"/>
    <path fill="#fff5d5" d="M0 407H1000V451H0Z"/>
    <path fill="#da8653" d="M0 450H1000V870H0Z"/>
    <path stroke="#c57349" stroke-width="5" d="M0 500H1000M0 610H1000M100 450L-30 700M410 450L380 700M760 450L830 700"/>
    <g data-act="mat" class="anim-b"><ellipse cx="500" cy="563" rx="424" ry="104" fill="#14675f"/>
    <ellipse cx="500" cy="559" rx="394" ry="87" stroke="#88d6bb" stroke-width="13" stroke-dasharray="9 13" fill="#248c7c"/>
    <ellipse cx="500" cy="551" rx="343" ry="70" fill="#57bda5"/></g>`;
}

function sack(x,y,s,open=false) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><g data-act="zak" class="anim-b">
    <g class="${open?'':'hiccup'}">
    <path fill="#a93835" d="M-94-233Q-180-94-133-30C-102 21 112 9 140-32Q174-103 91-233Z"/>
    <path fill="#ed6041" d="M-97-227C-108-160-177-112-122-39Q-80-4 72-23Q137-40 114-128L80-228Z"/>
    <path d="M-75-197Q-161-40-71-41H70Q126-46 83-197" fill="none" stroke="#ffac68" stroke-dasharray="9 8" stroke-width="5"/>
    <path fill="#ffdb80" d="M0-163Q9-118 50-114Q9-105 0-63Q-8-104-48-114Q-8-121 0-163"/>
    <rect x="-126" y="-262" width="252" height="65" rx="29" fill="#ff9060"/>
    <ellipse cy="-250" rx="112" ry="23" fill="#712c30"/>
    <path d="M-109-225H105" stroke="#ffe2a3" stroke-width="7" stroke-dasharray="11 9"/></g></g></g>`;
}

function ear(x,y,dir) {
  return `<g transform="translate(${x} ${y}) scale(${dir} 1)"><g class="twitch">
    <path fill="#ea7773" d="M0 0Q-68-10-79-93Q-2-107 19-28Z"/>
    <path fill="#ae434f" d="M-7-18Q-54-36-57-75Q-11-71 2-33Z"/></g></g>`;
}

function snout(y) {
  return `<g transform="translate(0 ${y})"><ellipse rx="53" ry="35" fill="#ed7878"/>
    <ellipse cy="-5" rx="51" ry="32" fill="#ff9a97"/>
    <g fill="#8f3543"><ellipse cx="-18" cy="-5" rx="7" ry="13"/><ellipse cx="18" cy="-5" rx="7" ry="13"/></g></g>`;
}

function pig(x,y,s,startled) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><g data-act="big" class="anim-b">
    <path d="M95 83q64-8 43-38t-24 0q-1 25 52 3" fill="none" stroke="#e47573" stroke-width="10" stroke-linecap="round"/>
    <ellipse cy="67" rx="109" ry="81" fill="#ef8984"/>
    ${ear(-42,-26,1)}${ear(42,-26,-1)}
    <rect x="-114" y="-85" width="228" height="179" rx="87" fill="#ffb5a3"/>
    ${[-1,1].map(d=>`<g transform="translate(${d*65} 0)">
      <ellipse cy="-10" rx="${startled?14:9}" ry="${startled?19:12}" fill="#492234"/><circle cx="-3" cy="-14" r="3" fill="white"/>
      <ellipse cy="21" rx="20" ry="10" fill="#ff8d83"/>
      <rect x="-22" y="88" width="44" height="59" rx="21" fill="#ffb5a3"/><ellipse cy="139" rx="22" ry="14" fill="#743344"/></g>`).join('')}
    ${snout(20)}<path d="M-16 65q16 15 32 0" fill="none" stroke="#823743" stroke-width="6" stroke-linecap="round"/></g></g>`;
}

function kitten(tailOnly) {
  return `<g transform="translate(704 466)"><g class="anim-b" data-act="poes">
    <path d="M-45 38Q135 70 91-108T32-177" fill="none" stroke="#55354a" stroke-width="42" stroke-linecap="round"/>
    ${tailOnly?'':`<ellipse rx="77" ry="94" fill="#55354a"/>
    <path fill="#55354a" d="M-86-77L-91-191-39-158Q0-170 42-158L91-191 85-72Q77 1 0-3T-86-77"/>
    <ellipse cy="42" rx="45" ry="51" fill="#fff1d2"/>
    ${[-36,36].map(x=>`<circle cx="${x}" cy="-91" r="20" fill="#ffdf84"/><ellipse cx="${x-6}" cy="-91" rx="7" ry="15" fill="#302031"/><ellipse cx="${x}" cy="87" rx="28" ry="14" fill="#fff1d2"/>`).join('')}
    <path d="M-12-66H12L0-53Z" fill="#ffafa3"/>`}</g></g>`;
}

function say(x,y,text,speaker='',tip=[-48,65]) {
  const [dx,dy] = tip;
  return `<g transform="translate(${x} ${y})" class="bubble" data-speaker="${speaker}" data-say="${text}"><g class="anim-c">
    <path d="M-30 24L${dx} ${dy} 21 28" fill="#fffdf3"/><ellipse rx="80" ry="49" fill="#fffdf3"/>
    <text class="bub-t" text-anchor="middle" y="14" font-size="44" font-weight="900" fill="#762f37">${text}</text></g></g>`;
}
