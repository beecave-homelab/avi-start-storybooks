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

/** koek — grote ronde koek met chocoladestukjes (wordt kleiner bij elke hap) */
function koek({ x, y, s = 1, act = 'koek' }) {
  return `<g transform="translate(${x} ${y})"><g class="anim-c" data-act="${act}"><g class="koek-s"><g transform="scale(${s})">
    <circle r="46" fill="#d9a56a"/><circle r="46" fill="none" stroke="#b07a42" stroke-width="7"/>
    <circle cx="-15" cy="-13" r="6.5" fill="#4a2c18"/><circle cx="15" cy="-19" r="5.5" fill="#4a2c18"/><circle cx="20" cy="11" r="6.5" fill="#4a2c18"/>
    <circle cx="-10" cy="17" r="5.5" fill="#4a2c18"/><circle cx="1" cy="-1" r="4.5" fill="#4a2c18"/>
    <path d="M-28 -22 q 10 -10 22 -8" stroke="#f0c48e" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
  </g></g></g></g>`;
}

function prop(name,x,y,art,angle=0) {
  return `<g transform="translate(${x} ${y}) rotate(${angle})"><g class="anim-c" data-act="${name}">${art}</g></g>`;
}

function mole(x,y,angle) {
  return prop('pim',x,y,`<ellipse cy="143" rx="131" ry="22" fill="#135344" opacity=".23"/>
    <path d="M-112 110 Q-147 -128 0 -129 Q95 -128 153 -38 L94 8 Q135 177 0 145 Q-90 159 -112 110" fill="#352e48"/>
    <ellipse cy="72" rx="72" ry="75" fill="#72617a"/>
    <path d="M-18 -26 Q37 -63 141 -51 L141 -22 Q24 49 -18 -26" fill="#ffe2c4"/>
    <ellipse class="sniff" cx="141" cy="-40" rx="25" ry="19" fill="#ff7979"/>
    <circle cx="23" cy="-52" r="13" fill="#151329"/><circle cx="27" cy="-57" r="5" fill="white"/>
    <path d="M29 -13 Q43 3 62 -15" fill="none" stroke="#382336" stroke-width="6" stroke-linecap="round"/>
    ${[-1,1].map(s=>`<g transform="scale(${s} 1)"><ellipse cx="92" cy="61" rx="39" ry="29" fill="#ffa692"/>
    <path d="M66 70l8 29 10-26 10 29 8-29 12 22 4-30" fill="#fff1d2"/>
    <ellipse cx="67" cy="134" rx="46" ry="20" fill="#ffa692"/></g>`).join('')}`,angle);
}

function cap(x,y,angle) {
  return prop('pet',x,y,`<g class="visor">
    <path d="M-116 0A116 106 0 0 1 116 0Z" fill="#e93345"/>
    <path d="M0 -105Q-45 -77 -43 0H82Q76 -78 0 -105" fill="#ff6245"/>
    <circle cy="-106" r="13" fill="#ffca48"/>
    <path d="M-114 -8H190Q213 24 96 24L-114 9Z" fill="#b41c41"/>
    <path d="M12 -74l9 18 21 3-15 14 4 20-19-10-19 10 4-20-15-14 21-3Z" fill="#ffec94"/></g>`,angle);
}

function hen(x,y) {
  return prop('kip',x,y,`<path d="M-35 42v60h-27M20 45v57H0" fill="none" stroke="#e18121" stroke-width="12"/>
    <path d="M-72 -103q-38 -61 5 -40q25 -53 37 2q50 -10 15 45" fill="#e93345"/>
    <path d="M-98 -65Q-100 -144 -38 -118Q-5 -114 12 -46L102 -78Q115 93 -14 80Q-113 70 -98 -65" fill="#fff8dc"/>
    <path d="M-35 -13Q-32 58 66 8Z" fill="#f3cd85"/>
    <circle cx="-65" cy="-76" r="9" fill="#352e48"/><path d="M-95 -66l-39 14 39 15Z" fill="#ffad28"/>`);
}
