/* ============================================================
   art.js — SVG-bouwstenen voor de prenten
   Coördinaten: viewBox 1000 × 700, veilig gebied x 150–850, y 50–700
   ============================================================ */
'use strict';

const INK = '#2b2140';
const CAT = '#f59a4a', CAT2 = '#ef8f40', CAT_DK = '#d9732b', CAT_TAIL = '#f08a3c';
const CREAM = '#fff0d9', PINK = '#ffb0b8', NOSE = '#e8707a', MOON_EYE = '#5a4326';
const SPARK = 'M0 -10 L2.6 -2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6 -2.6 Z';

function star5Path(ro, ri) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? ri : ro, a = -Math.PI / 2 + (i * Math.PI) / 5;
    d += (i ? 'L' : 'M') + (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1) + ' ';
  }
  return d + 'Z';
}

/* ---------- verlopen ---------- */
function defs(u) {
  return `<defs>
    <linearGradient id="${u}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141b3e"/><stop offset=".55" stop-color="#2b3a74"/><stop offset="1" stop-color="#5f6fb8"/></linearGradient>
    <radialGradient id="${u}-moon" cx=".42" cy=".38" r=".72"><stop offset="0" stop-color="#fff8da"/><stop offset=".65" stop-color="#ffe18c"/><stop offset="1" stop-color="#f5c352"/></radialGradient>
    <radialGradient id="${u}-glow"><stop offset="0" stop-color="#fff0b0" stop-opacity=".55"/><stop offset="1" stop-color="#fff0b0" stop-opacity="0"/></radialGradient>
    <radialGradient id="${u}-neb"><stop offset="0" stop-color="#8a7ae0" stop-opacity=".32"/><stop offset="1" stop-color="#8a7ae0" stop-opacity="0"/></radialGradient>
    <radialGradient id="${u}-lampglow"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>
    <linearGradient id="${u}-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b4f86"/><stop offset="1" stop-color="#463c6e"/></linearGradient>
    <linearGradient id="${u}-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6448"/><stop offset="1" stop-color="#6a4a34"/></linearGradient>
    <linearGradient id="${u}-zee" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#355fb8"/><stop offset="1" stop-color="#1a2d6b"/></linearGradient>
    <linearGradient id="${u}-shoot" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="120" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>`;
}

/* ---------- lucht ---------- */
function skyBase(u) {
  return `<rect x="-400" y="-400" width="1800" height="1700" fill="url(#${u}-sky)"/>
    <ellipse cx="260" cy="180" rx="260" ry="120" fill="url(#${u}-neb)" transform="rotate(-20 260 180)"/>
    <ellipse cx="800" cy="110" rx="230" ry="100" fill="url(#${u}-neb)" transform="rotate(15 800 110)"/>`;
}

function starField(seed, { n = 24, maxY = 600, maxX = 1000, minX = 0, minY = 20 } = {}) {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = minX + r() * (maxX - minX), y = minY + r() * (maxY - minY);
    const sz = .45 + r() * .85, d = (r() * 4).toFixed(2), dur = (2.2 + r() * 2.2).toFixed(2);
    s += r() < .7
      ? `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${sz.toFixed(2)})"><path class="tw" style="animation-delay:-${d}s;animation-duration:${dur}s" d="${SPARK}" fill="#fff6c7" opacity=".85"/></g>`
      : `<circle class="tw" style="animation-delay:-${d}s;animation-duration:${dur}s" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2.2 * sz).toFixed(1)}" fill="#fff" opacity=".8"/>`;
  }
  return `<g class="stars">${s}</g>`;
}

function bigStar({ x, y, s = 1, act = '' }) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><g class="anim-c" data-act="${act}"><path class="tw" d="${SPARK}" fill="#fff6c7" stroke="#f3d27a" stroke-width="1.5"/><circle r="26" fill="transparent"/></g></g>`;
}

function shootingStar(x = 850, y = 90, delay = 0, u) {
  return `<g transform="translate(${x} ${y})"><g class="shoot" style="animation-delay:${delay}s"><g transform="rotate(-30)"><line x1="0" y1="0" x2="110" y2="0" stroke="url(#${u}-shoot)" stroke-width="3" stroke-linecap="round"/><circle r="5" fill="#fff"/></g></g></g>`;
}

function cloud({ x, y, s = 1, act = 'wolk', op = .95, drift = true, c1 = '#b9c4ee', c2 = '#cfd7f7', c3 = '#e2e7fb' }) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><g class="${drift ? 'cloud-drift' : ''}"><g class="anim-c" ${act ? `data-act="${act}"` : ''} opacity="${op}">
    <ellipse cx="-52" cy="8" rx="42" ry="24" fill="${c1}"/><ellipse cx="48" cy="10" rx="46" ry="24" fill="${c1}"/>
    <ellipse cx="0" cy="-14" rx="44" ry="32" fill="${c2}"/><ellipse cx="-10" cy="12" rx="60" ry="22" fill="${c1}"/>
    <ellipse cx="-20" cy="-22" rx="22" ry="14" fill="${c3}" opacity=".85"/>
  </g></g></g>`;
}

/* ---------- maan ---------- */
const CRATERS = `<circle cx="-80" cy="-50" r="16" fill="#f0c257" opacity=".75"/><circle cx="-84" cy="-55" r="9" fill="#ffe9a8" opacity=".6"/>
  <circle cx="72" cy="-62" r="12" fill="#f0c257" opacity=".75"/><circle cx="-90" cy="42" r="10" fill="#f0c257" opacity=".7"/>
  <circle cx="86" cy="50" r="14" fill="#f0c257" opacity=".75"/><circle cx="90" cy="45" r="8" fill="#ffe9a8" opacity=".5"/>
  <circle cx="12" cy="-96" r="9" fill="#f0c257" opacity=".7"/>`;

function moonFaces() {
  const blush = `<ellipse cx="-64" cy="20" rx="16" ry="9" fill="#ff9aa2" opacity=".55"/><ellipse cx="64" cy="20" rx="16" ry="9" fill="#ff9aa2" opacity=".55"/>`;
  const arcEye = (x, up) => `<path d="M${x - 14} ${up ? -6 : -12} q 14 ${up ? -22 : 14} 28 0" fill="none" stroke="${MOON_EYE}" stroke-width="6" stroke-linecap="round"/>`;
  const smile = (d) => `<path d="${d}" fill="none" stroke="${MOON_EYE}" stroke-width="6" stroke-linecap="round"/>`;
  return {
    sleep: arcEye(-40, false) + arcEye(26, false) + smile('M-20 32 Q 0 46 20 32') + blush,
    sad: `<ellipse cx="-40" cy="-8" rx="9" ry="12" fill="${MOON_EYE}"/><circle cx="-40" cy="-4" r="3" fill="#fff"/><ellipse cx="40" cy="-8" rx="9" ry="12" fill="${MOON_EYE}"/><circle cx="40" cy="-4" r="3" fill="#fff"/>
      <path d="M-60 -36 q 18 -4 30 8 M60 -36 q -18 -4 -30 8" fill="none" stroke="${MOON_EYE}" stroke-width="5" stroke-linecap="round"/>
      ${smile('M-24 46 Q 0 26 24 46')}
      <g class="tear" transform="translate(-50 4)"><path d="M0 0 C 6 10 8 16 0 22 C -8 16 -6 10 0 0 Z" fill="#9ed8ff"/></g>`,
    wow: `<circle cx="-40" cy="-12" r="15" fill="#fff" stroke="${MOON_EYE}" stroke-width="4"/><circle cx="-40" cy="-12" r="6" fill="${MOON_EYE}"/><circle cx="40" cy="-12" r="15" fill="#fff" stroke="${MOON_EYE}" stroke-width="4"/><circle cx="40" cy="-12" r="6" fill="${MOON_EYE}"/>
      <path d="M-58 -40 q 16 -10 32 -2 M26 -42 q 16 -8 32 2" fill="none" stroke="${MOON_EYE}" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="0" cy="38" rx="11" ry="14" fill="${MOON_EYE}"/>${blush}`,
    happy: arcEye(-40, true) + arcEye(26, true) + `<path d="M-36 26 Q 0 70 36 26 Z" fill="${MOON_EYE}"/><path d="M-12 44 q 12 14 24 0 z" fill="#f08080"/>` + blush,
    laugh: arcEye(-40, true) + arcEye(26, true) + `<path d="M-42 20 Q 0 80 42 20 Z" fill="${MOON_EYE}"/><path d="M-14 40 q 14 16 28 0 z" fill="#f08080"/>` + blush,
    love: arcEye(-40, true) + arcEye(26, true) + smile('M-26 28 Q 0 52 26 28') +
      `<ellipse cx="-66" cy="22" rx="19" ry="11" fill="#ff8a95" opacity=".6"/><ellipse cx="66" cy="22" rx="19" ry="11" fill="#ff8a95" opacity=".6"/>`,
    sleepyhappy: `<ellipse cx="-40" cy="-6" rx="10" ry="9" fill="${MOON_EYE}"/><ellipse cx="40" cy="-6" rx="10" ry="9" fill="${MOON_EYE}"/><path d="M-54 -10 a 14 12 0 0 1 28 0 z M26 -10 a 14 12 0 0 1 28 0 z" fill="#fbd77f"/>` +
      smile('M-22 30 Q 0 48 22 30') + blush,
  };
}
const MOON_FACES = moonFaces();

/** maan als bol in de lucht */
function moon(u, { x, y, r = 120, mood = 'sleep', moods, act = 'maan', glow = true }) {
  const k = r / 120, list = moods || [mood];
  return `<g transform="translate(${x} ${y})">
    ${glow ? `<circle r="${(r * 1.8).toFixed(0)}" fill="url(#${u}-glow)" class="moon-glow"/>` : ''}
    <g class="anim-c mood-g mood-${mood}" ${act ? `data-act="${act}"` : ''} data-mood="${mood}">
      <circle r="${r}" fill="url(#${u}-moon)"/>
      <g transform="scale(${k.toFixed(3)})">${CRATERS}${list.map((m) => `<g class="face-mood face-${m}">${MOON_FACES[m]}</g>`).join('')}</g>
    </g>
  </g>`;
}

/** maan van bovenaf gezien (Poes staat er op) */
function flower({ x, y, c = '#e8465a', act = 'roos' }) {
  const petals = [0, 72, 144, 216, 288].map((a) => { const r = (a * Math.PI) / 180; return `<circle cx="${(10 * Math.cos(r)).toFixed(1)}" cy="${(10 * Math.sin(r)).toFixed(1)}" r="7" fill="${c}"/>`; }).join('');
  return `<g transform="translate(${x} ${y})"><g class="anim-b" data-act="${act}" style="transform-origin:0 0">
    <path d="M0 0 q -4 -18 0 -34" stroke="#4f9a6a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <g transform="translate(0 -40)">${petals}<circle r="6" fill="#ffd166"/></g>
    <circle cx="-8" cy="-14" r="5" fill="#4f9a6a"/><circle cx="9" cy="-20" r="5" fill="#4f9a6a"/>
  </g></g>`;
}

/* ---------- losse attributen ---------- */
function heart({ x, y, s = 1, act = '' }) {
  return `<g transform="translate(${x} ${y})"><g class="anim-b" data-act="${act}"><path style="transform-origin:0 0" d="M0 22 C -10 10 -36 0 -36 -18 C -36 -36 -10 -38 0 -22 C 10 -38 36 -36 36 -18 C 36 0 10 10 0 22 Z" fill="#ff7a8a" stroke="#e85a70" stroke-width="3" transform="scale(${s})"/></g></g>`;
}

/** woordlabel in de prent (tikbaar) */
function label({ x, y, w, act, hidden = false, fs = 34 }) {
  const width = Math.max(w.length * fs * 0.56, fs * 1.8) + 14, h = fs * 1.55;
  const x0 = (-width / 2).toFixed(0), y0 = (-h / 2).toFixed(0), hw = width.toFixed(0), hh = h.toFixed(0);
  return `<g transform="translate(${x} ${y})" class="label${hidden ? ' hidden' : ''}" data-act="${act}" data-w="${cleanWord(w)}">
    <g class="lbl-in"><rect class="lbl-bg" x="${x0}" y="${y0}" width="${hw}" height="${hh}" rx="${(h / 2).toFixed(0)}" fill="#fff" opacity="0"/>
    <text class="lbl-t" text-anchor="middle" dy=".36em" font-size="${fs}">${w}</text>
    <rect x="${x0}" y="${y0}" width="${hw}" height="${hh}" fill="transparent"/></g>
  </g>`;
}

/* ---------- binnenhuis (bladzijde 12) ---------- */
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

// Pip in een gele regenjas. Het anker ligt tussen de ogen.
function pip(x,y,s,emotion,tilt=0) {
  const sad=emotion==='sip', wow=emotion==='wow', up=emotion==='up';
  return `<g transform="translate(${x} ${y}) scale(${s})"><g data-act="pip" class="anim-b">
    <g fill="#20375a"><ellipse cx="-63" cy="215" rx="76" ry="38"/><ellipse cx="70" cy="214" rx="70" ry="39"/></g>
    <path d="M-104 221q-45 0-42 32h81v-32M100 221q45 0 42 32H65v-32" fill="#ec7963"/>
    <path d="M-102 183Q-92 60 0 50Q101 56 105 186Q12 221-102 183" fill="#fcb539"/>
    <path d="M-70 103Q0 154 73 102M0 123V191" fill="none" stroke="#dc7532" stroke-width="8"/>
    <path d="M-77 122Q-118 204 -36 195M75 132Q123 192 44 194" fill="none" stroke="#ffcd55" stroke-width="41" stroke-linecap="round"/>
    <g fill="#c77753"><circle cx="-35" cy="193" r="20"/><circle cx="40" cy="193" r="20"/></g>
    <g transform="rotate(${tilt})">
    <circle cy="-11" r="129" fill="#f4a32b"/><circle cy="-8" r="116" fill="#462238"/>
    <ellipse cy="9" rx="102" ry="92" fill="#d98c60"/>
    <g fill="#402237">${[-84,-46,-6,39,81].map((cx,i)=>`<circle cx="${cx}" cy="${[-44,-68,-72,-66,-44][i]}" r="${[28,38,33,40,26][i]}"/>`).join('')}</g>
    <g fill="#ec725d"><ellipse cx="-54" cy="44" rx="22" ry="12"/><ellipse cx="74" cy="44" rx="18" ry="11"/></g>
    ${[-27,51].map(cx=>`<g transform="translate(${cx} ${up?-2:18})"><ellipse rx="12" ry="17" fill="#321b29"/><circle cx="4" cy="-6" r="4" fill="white"/></g>`).join('')}
    ${wow?'<ellipse cx="15" cy="60" rx="11" ry="14" fill="#542139"/>':`<path d="M-4 58q18 ${sad?-20:24} 36 0" fill="none" stroke="#532237" stroke-width="7" stroke-linecap="round"/>`}
    <path d="M-96 -86q28-37 74-43" stroke="#ffe297" stroke-width="11" fill="none" stroke-linecap="round"/>
    </g></g></g>`;
}

function vessel(u,x,y,s,cup,phase,seek=false) {
  const color=cup?'#4ed5ba':'#f4614f', shade=cup?'#148b90':'#b63545';
  const base=cup?215:135;
  return `<g transform="translate(${x} ${y}) scale(${s})" class="vessel">
    <ellipse cy="${base+32}" rx="213" ry="56" fill="#211538" opacity=".34"/>
    <g data-act="${cup?'mok':'pan'}">
    <path d="${cup?'M170 35C340 -5 297 182 166 157':'M-180 25h-72q-56 5-24 47l95 6M180 25h72q56 5 24 47l-95 6'}" stroke="${shade}" stroke-width="31" fill="none"/>
    <path d="M-205 0L-177 ${base}q177 112 354 0L205 0" fill="${shade}"/>
    <path d="M-205 0L-177 ${base-14}Q-75 ${base+65} 136 ${base+17}L170 0" fill="${color}"/>
    <path d="M-158 82l6 34" stroke="#fff9dc" stroke-width="16" stroke-linecap="round" opacity=".55"/>
    <ellipse rx="203" ry="90" fill="#185076" stroke="#ffe2c2" stroke-width="13"/>
    <ellipse cy="9" rx="192" ry="72" fill="#3586a1"/>
    <path d="M-159 3q17-28 63-35M98 51l44-14" stroke="#93e7e4" stroke-width="9" stroke-linecap="round" fill="none"/>
    </g>
    ${phase==='full'?`<g transform="scale(1 .72)"><g class="reflection" pointer-events="${seek?'none':'auto'}">${moon(u,{x:0,y:8,r:85,mood:'happy',glow:false,act:seek?'':'maan'})}</g></g>`:''}
    <g class="rings ${phase==='splash'?'splash':''}" fill="none" stroke="#c1fbff" stroke-width="6" pointer-events="none">
    <ellipse rx="92" ry="36"/><ellipse rx="160" ry="60"/>
    <path d="M-46 -14l-32 -54m65 35 1-71m49 90 44-50" stroke-linecap="round" stroke-width="12"/>
    </g></g>`;
}
