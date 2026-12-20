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
function moonGround(u, { mood = 'wow', moods, act = 'maan', put = true } = {}) {
  const list = moods || [mood];
  return `<g class="anim-c mood-g mood-${mood}" data-act="${act}" data-mood="${mood}" style="transform-box:view-box;transform-origin:500px 460px">
    ${put === false ? '' : `<g class="anim-c" data-act="put" style="transform-box:view-box;transform-origin:300px 540px"><ellipse cx="300" cy="540" rx="46" ry="17" fill="#f0c257" opacity=".9"/><ellipse cx="292" cy="535" rx="27" ry="8" fill="#ffe9a8" opacity=".75"/></g>`}
    <circle cx="500" cy="1180" r="720" fill="url(#${u}-moon)"/>
    <path d="M100 581 Q 500 339 900 581" fill="none" stroke="#fff3c4" stroke-width="10" opacity=".7"/>
    <g fill="#f0c257" opacity=".75">
      <ellipse cx="700" cy="560" rx="56" ry="20"/><ellipse cx="190" cy="600" rx="40" ry="14"/><ellipse cx="800" cy="610" rx="46" ry="16"/><ellipse cx="420" cy="505" rx="20" ry="7"/>
    </g>
    <g fill="#ffe9a8" opacity=".55"><ellipse cx="688" cy="554" rx="34" ry="10"/><ellipse cx="792" cy="606" rx="28" ry="9"/></g>
    <g transform="translate(500 560) scale(1.7)">${list.map((m) => `<g class="face-mood face-${m}">${MOON_FACES[m]}</g>`).join('')}</g>
  </g>`;
}

/* ---------- poes ---------- */
let CAT_HOT = null; // welke onderdelen tikbaar zijn ('oor', 'poot')
function catHead(eyes = 'open') {
  let e;
  switch (eyes) {
    case 'closed':
      e = `<g><path d="M-22 -2 q 9 7 18 0 M8 -2 q 9 7 18 0" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/></g>`; break;
    case 'sleepy':
      e = `<g><ellipse cx="-13" cy="-3" rx="8" ry="7" fill="${INK}"/><ellipse cx="17" cy="-3" rx="8" ry="7" fill="${INK}"/><path d="M-23 -7 a 10 10 0 0 1 20 0 z M7 -7 a 10 10 0 0 1 20 0 z" fill="${CAT}"/></g>`; break;
    case 'wide':
      e = `<g class="eyes"><ellipse cx="-13" cy="-8" rx="10" ry="13" fill="#fff"/><circle cx="-12" cy="-7" r="7.5" fill="${INK}"/><circle cx="-9" cy="-11" r="2.6" fill="#fff"/><ellipse cx="17" cy="-8" rx="10" ry="13" fill="#fff"/><circle cx="18" cy="-7" r="7.5" fill="${INK}"/><circle cx="21" cy="-11" r="2.6" fill="#fff"/></g>`; break;
    default:
      e = `<g class="eyes"><ellipse cx="-13" cy="-8" rx="8" ry="10.5" fill="${INK}"/><circle cx="-10.5" cy="-12" r="3" fill="#fff"/><ellipse cx="17" cy="-8" rx="8" ry="10.5" fill="${INK}"/><circle cx="19.5" cy="-12" r="3" fill="#fff"/></g>`;
  }
  return `
    <path d="M-34 -22 L-42 -68 L-2 -44 Z" fill="${CAT}"/><path d="M-32 -32 L-36 -56 L-18 -46 Z" fill="${PINK}"/>
    <g class="part" ${CAT_HOT && CAT_HOT.includes('oor') ? 'data-act="oor"' : ''}><path d="M10 -44 L46 -64 L42 -22 Z" fill="${CAT}"/><path d="M20 -45 L40 -57 L37 -38 Z" fill="${PINK}"/></g>
    <circle r="42" fill="${CAT}"/>
    <path d="M-10 -41 v 11 M2 -43 v 13 M14 -41 v 11" stroke="${CAT_DK}" stroke-width="5.5" stroke-linecap="round"/>
    <ellipse cx="14" cy="16" rx="21" ry="14" fill="${CREAM}"/>
    ${e}
    <path d="M8 11 l 12 0 l -6 8 z" fill="${NOSE}"/>
    <path d="M14 19 q 0 6 -7 6 M14 19 q 0 6 7 6" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M-6 12 l -24 -5 M-6 18 l -24 2 M34 12 l 24 -5 M34 18 l 24 2" stroke="#fff6e6" stroke-width="2" stroke-linecap="round" opacity=".95"/>`;
}

const CAT_POSES = {
  sit(eyes) {
    return `
    <path class="tail" style="transform-origin:100% 100%" d="M-44 -28 C -92 -26 -108 -86 -72 -122" fill="none" stroke="${CAT_TAIL}" stroke-width="20" stroke-linecap="round"/>
    <ellipse cx="-22" cy="-28" rx="38" ry="30" fill="${CAT}"/>
    <ellipse cx="-4" cy="-70" rx="44" ry="60" fill="${CAT}"/>
    <path d="M-42 -100 q 12 -8 22 -2 M-46 -78 q 12 -8 22 -2 M-46 -56 q 10 -8 20 -3" stroke="${CAT_DK}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <ellipse cx="12" cy="-56" rx="22" ry="36" fill="${CREAM}"/>
    <rect x="2" y="-52" width="14" height="52" rx="7" fill="${CAT}"/><rect x="22" y="-50" width="14" height="50" rx="7" fill="${CAT}"/>
    <g class="part" ${CAT_HOT && CAT_HOT.includes('poot') ? 'data-act="poot"' : ''}><ellipse cx="9" cy="-3" rx="11" ry="6" fill="${CREAM}"/><ellipse cx="29" cy="-3" rx="11" ry="6" fill="${CREAM}"/></g>
    <g transform="translate(12 -134)">${catHead(eyes)}</g>`;
  },
  lie(eyes) {
    return `
    <path class="tail" style="transform-origin:35% 0%" d="M-78 -30 C -120 -28 -128 4 -80 10 C -40 15 -5 12 14 6" fill="none" stroke="${CAT_TAIL}" stroke-width="20" stroke-linecap="round"/>
    <ellipse cx="-12" cy="-36" rx="76" ry="38" fill="${CAT}"/>
    <path d="M-72 -50 q 12 -8 22 -2 M-50 -64 q 12 -8 22 -2 M-26 -70 q 12 -8 22 -2" stroke="${CAT_DK}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <ellipse cx="8" cy="-6" rx="22" ry="9" fill="${CREAM}"/>
    <g transform="translate(58 -46) rotate(6)">${catHead(eyes)}</g>`;
  },
  jump(eyes) {
    return `
    <g transform="rotate(-18)">
      <path class="tail" style="transform-origin:100% 100%" d="M-58 -52 C -100 -58 -118 -96 -92 -124" fill="none" stroke="${CAT_TAIL}" stroke-width="19" stroke-linecap="round"/>
      <g transform="rotate(24 -60 -46)"><rect x="-110" y="-54" width="56" height="15" rx="7.5" fill="${CAT2}"/><ellipse cx="-106" cy="-46" rx="11" ry="7" fill="${CREAM}"/></g>
      <g transform="rotate(8 -62 -30)"><rect x="-114" y="-38" width="58" height="15" rx="7.5" fill="${CAT}"/><ellipse cx="-110" cy="-30" rx="11" ry="7" fill="${CREAM}"/></g>
      <ellipse cx="-12" cy="-60" rx="60" ry="38" fill="${CAT}"/>
      <path d="M-56 -80 q 12 -8 22 -2 M-40 -92 q 12 -8 22 -2 M-20 -96 q 12 -8 22 -2" stroke="${CAT_DK}" stroke-width="6" fill="none" stroke-linecap="round"/>
      <ellipse cx="0" cy="-46" rx="40" ry="16" fill="${CREAM}"/>
      <g transform="rotate(-30 36 -66)"><rect x="36" y="-74" width="54" height="15" rx="7.5" fill="${CAT}"/><ellipse cx="86" cy="-66" rx="11" ry="7" fill="${CREAM}"/></g>
      <g transform="rotate(-12 38 -50)"><rect x="38" y="-58" width="56" height="15" rx="7.5" fill="${CAT2}"/><ellipse cx="90" cy="-50" rx="11" ry="7" fill="${CREAM}"/></g>
      <g transform="translate(64 -100) rotate(-8)">${catHead(eyes)}</g>
    </g>`;
  },
  stand(eyes) {
    return `
    <path class="tail" style="transform-origin:100% 100%" d="M-58 -62 C -96 -72 -102 -112 -74 -130" fill="none" stroke="${CAT_TAIL}" stroke-width="19" stroke-linecap="round"/>
    <rect x="-48" y="-56" width="14" height="56" rx="7" fill="${CAT2}"/><rect x="-28" y="-54" width="14" height="54" rx="7" fill="${CAT}"/>
    <rect x="18" y="-56" width="14" height="56" rx="7" fill="${CAT2}"/><rect x="38" y="-54" width="14" height="54" rx="7" fill="${CAT}"/>
    <ellipse cx="-6" cy="-64" rx="60" ry="36" fill="${CAT}"/>
    <path d="M-50 -82 q 12 -8 22 -2 M-30 -92 q 12 -8 22 -2 M-8 -96 q 12 -8 22 -2" stroke="${CAT_DK}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <ellipse cx="0" cy="-50" rx="38" ry="14" fill="${CREAM}"/>
    <g transform="translate(62 -100)">${catHead(eyes)}</g>`;
  },
};

/**
 * Poes. (x,y) = plek van de pootjes. pose: sit | lie | jump | stand
 * poses: extra poses die ook getekend worden (om te wisselen via data-pose)
 */
function cat({ x, y, s = 1, pose = 'sit', poses, eyes = 'open', flip = false, rot = 0, act = 'cat', zzz = false, float = false, y2, parts }) {
  const list = Array.from(new Set([pose, ...(poses || [])]));
  CAT_HOT = parts || null;
  const body = list.map((p) => `<g class="pose pose-${p}">${CAT_POSES[p](eyes)}</g>`).join('');
  CAT_HOT = null;
  return `<g class="cat-wrap" data-cat data-pose="${pose}" data-x="${x}" data-y="${y}" ${y2 !== undefined ? `data-y2="${y2}"` : ''} style="transform:translate(${x}px,${y}px)">
    <g class="${float ? 'float' : ''}">
      <g class="anim-b" ${act ? `data-act="${act}"` : ''}>
        <g transform="rotate(${rot}) scale(${flip ? -s : s},${s})">
          ${body}
        </g>
      </g>
    </g>
    ${zzz ? `<g class="zzz-g" transform="translate(${x + 96 * s}px,${y - 118 * s}px)"><text class="z z1" x="0" y="0">z</text><text class="z z2" x="20" y="-26">z</text><text class="z z3" x="44" y="-54">z</text></g>` : ''}
  </g>`;
}

/* ---------- boom, huis, heuvels, hek, bloem ---------- */
function tree({ x, y, s = 1, act = 'boom' }) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><g class="anim-c" data-act="${act}" style="transform-box:view-box;transform-origin:${x}px ${y}px">
    <path d="M-26 0 C -30 -90 -18 -170 -8 -250 L 24 -250 C 34 -170 36 -90 28 0 Z" fill="#6b4a34"/>
    <path d="M-10 -40 C -14 -110 -6 -170 0 -220 M12 -60 C 10 -120 14 -170 16 -230" stroke="#5a3d2a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M6 -170 q 56 -24 124 -10" stroke="#6b4a34" stroke-width="16" fill="none" stroke-linecap="round"/>
    <path data-act="tak" class="hs" d="M-6 -150 q -50 -20 -100 -8" stroke="#6b4a34" stroke-width="14" fill="none" stroke-linecap="round"/>
    <g class="canopy">
      <circle cx="-80" cy="-300" r="82" fill="#2f6b4f"/><circle cx="70" cy="-310" r="90" fill="#2f6b4f"/><circle cx="0" cy="-350" r="95" fill="#357a59"/>
      <circle cx="-125" cy="-250" r="60" fill="#2a5f46"/><circle cx="125" cy="-255" r="65" fill="#2a5f46"/>
      <circle cx="-50" cy="-345" r="40" fill="#3f8f68" opacity=".8"/><circle cx="45" cy="-375" r="36" fill="#3f8f68" opacity=".7"/><circle cx="-110" cy="-270" r="22" fill="#3f8f68" opacity=".6"/>
      <circle cx="-30" cy="-300" r="5" fill="#8fd3a8" opacity=".5"/><circle cx="40" cy="-320" r="5" fill="#8fd3a8" opacity=".5"/><circle cx="90" cy="-280" r="4" fill="#8fd3a8" opacity=".5"/><circle cx="-90" cy="-320" r="4" fill="#8fd3a8" opacity=".5"/>
    </g>
    <g class="leaf leaf-fall" style="transform-origin:0 0" transform="translate(100 -220)"><path d="M0 0 C 10 -12 24 -12 26 0 C 24 12 10 12 0 0 Z" fill="#8fd3a8"/></g>
  </g></g>`;
}

function house({ x, y, s = 1, act, win = 'raam', roof = 'dak' }) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-130" y="-160" width="260" height="162" rx="6" fill="#f1dfc3" ${act ? `data-act="${act}" class="hs" style="cursor:pointer"` : ''}/>
    <path d="M-130 -160 h 260" stroke="#d9c3a2" stroke-width="4"/>
    <rect x="-40" y="-100" width="78" height="102" rx="6" fill="#8a5a3c"/><circle cx="26" cy="-50" r="4" fill="#ffd56b"/>
    <g class="win-g" ${win ? `data-act="${win}"` : ''} style="cursor:pointer">
      <rect x="58" y="-138" width="66" height="66" rx="8" fill="#ffd56b" class="win"/>
      <path d="M91 -138 v 66 M58 -105 h 66" stroke="#8a5a3c" stroke-width="5"/>
      <rect x="58" y="-138" width="66" height="66" rx="8" fill="none" stroke="#8a5a3c" stroke-width="6"/>
    </g>
    <g class="anim-c" data-act="${roof}" style="transform-box:view-box;transform-origin:${x}px ${y - 160 * s}px">
      <rect x="78" y="-258" width="40" height="80" fill="#7b4a3a"/><rect x="72" y="-266" width="52" height="14" rx="3" fill="#5e382b"/>
      <g class="smoke"><g class="puff"><circle cx="0" cy="0" r="13" fill="#dfe4f5"/><circle cx="16" cy="-12" r="17" fill="#dfe4f5"/><circle cx="-4" cy="-24" r="19" fill="#e8ecf8"/></g><g class="puff p2"><circle cx="0" cy="0" r="11" fill="#dfe4f5"/><circle cx="-12" cy="-12" r="15" fill="#e8ecf8"/></g></g>
      <path d="M-165 -160 L 0 -270 L 165 -160 Z" fill="#b5533c"/>
      <path d="M-110 -160 L 0 -234 L 110 -160" fill="none" stroke="#9a4330" stroke-width="5"/>
      <path d="M-55 -160 L 0 -197 L 55 -160" fill="none" stroke="#9a4330" stroke-width="5"/>
      <path d="M-82 -160 L -55 -178 M55 -160 L 82 -178 M-137 -160 L -110 -178 M110 -160 L 137 -178 M-55 -197 L -28 -215 M28 -215 L 55 -197" stroke="#9a4330" stroke-width="4" opacity=".7"/>
      <path d="M-165 -160 L 0 -270 L 165 -160" fill="none" stroke="#8a3a2a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </g>`;
}

function hills({ y = 560, c1 = '#2b4d3e', c2 = '#35614b' } = {}) {
  return `<path d="M0 700 L0 ${y} Q 250 ${y - 90} 500 ${y} T 1000 ${y - 30} L1000 700 Z" fill="${c1}"/>
          <path d="M0 700 L0 ${y + 70} Q 300 ${y + 10} 600 ${y + 80} T 1000 ${y + 60} L1000 700 Z" fill="${c2}"/>`;
}

function fence({ x, y, n = 4, act = 'hek' }) {
  let posts = '';
  for (let i = 0; i < n; i++) posts += `<rect x="${x + i * 52}" y="${y - 62}" width="12" height="64" rx="3" fill="#8a6a4b"/><path d="M${x + i * 52} ${y - 62} l 6 -8 l 6 8" fill="#8a6a4b"/>`;
  const w = (n - 1) * 52 + 12;
  return `<g class="anim-c" data-act="${act}" style="transform-box:view-box;transform-origin:${x + w / 2}px ${y}px">${posts}<rect x="${x - 10}" y="${y - 50}" width="${w + 20}" height="10" rx="3" fill="#a07c58"/><rect x="${x - 10}" y="${y - 26}" width="${w + 20}" height="10" rx="3" fill="#a07c58"/></g>`;
}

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
function room(u) {
  let dots = '';
  const r = rng(21);
  for (let i = 0; i < 26; i++) dots += `<circle cx="${(120 + r() * 760).toFixed(0)}" cy="${(40 + r() * 480).toFixed(0)}" r="${(2 + r() * 2.5).toFixed(1)}" fill="#fff"/>`;
  return `<rect x="-400" y="-400" width="1800" height="960" fill="url(#${u}-wall)"/>
    <g opacity=".12">${dots}</g>
    <rect x="-400" y="560" width="1800" height="600" fill="url(#${u}-floor)"/>
    <path d="M-400 610 H 1400 M-400 660 H 1400" stroke="#5e4230" stroke-width="3" opacity=".5"/>
    <path d="M60 560 V 700 M330 560 V 700 M620 560 V 700 M900 560 V 700" stroke="#5e4230" stroke-width="2" opacity=".35"/>
    <path d="M-400 560 H 1400" stroke="#3a2f55" stroke-width="8"/>`;
}

function windowFrame(u, { x = 660, y = 190, act = 'raam', mood = 'love' }) {
  return `<g class="anim-c" data-act="${act}" style="transform-box:view-box;transform-origin:${x}px ${y}px">
    <rect x="${x - 110}" y="${y - 120}" width="220" height="240" rx="14" fill="#5a3d2a"/>
    <rect x="${x - 96}" y="${y - 106}" width="192" height="212" rx="6" fill="url(#${u}-sky)"/>
    ${starField(77, { n: 7, maxX: x + 90, minX: x - 90, maxY: y + 100 })}
    ${moon(u, { x, y: y - 20, r: 52, mood, glow: false })}
    <path d="M${x} ${y - 106} V ${y + 106} M${x - 96} ${y} H ${x + 96}" stroke="#5a3d2a" stroke-width="10"/>
    <rect x="${x - 96}" y="${y - 106}" width="192" height="212" rx="6" fill="none" stroke="#5a3d2a" stroke-width="8"/>
    <path d="M${x - 124} ${y - 124} h 248" stroke="#4a2f20" stroke-width="12" stroke-linecap="round"/>
    <path d="M${x - 120} ${y - 118} q -16 100 10 232 q 24 -60 12 -232 z" fill="#c9556a" opacity=".92"/>
    <path d="M${x + 120} ${y - 118} q 16 100 -10 232 q -24 -60 -12 -232 z" fill="#c9556a" opacity=".92"/>
  </g>`;
}

function lamp(u, { x = 560, y = 580, act = 'lamp' }) {
  return `<g transform="translate(${x} ${y})"><g class="lamp" data-act="${act}" style="cursor:pointer">
    <ellipse cx="0" cy="4" rx="46" ry="10" fill="#2a2350" opacity=".4"/>
    <path d="M0 0 V -230" stroke="#4a3b5e" stroke-width="10" stroke-linecap="round"/>
    <path d="M-34 0 H 34" stroke="#4a3b5e" stroke-width="12" stroke-linecap="round"/>
    <circle class="lamp-glow" cx="0" cy="-250" r="130" fill="url(#${u}-lampglow)"/>
    <path class="lamp-shade" d="M-56 -230 L -30 -302 L 30 -302 L 56 -230 Z" fill="#ffd166" stroke="#d9a441" stroke-width="4" stroke-linejoin="round"/>
  </g></g>`;
}

function fishbowl({ x = 210, y = 470, act = 'vis' }) {
  return `<g transform="translate(${x} ${y})">
    <rect x="-40" y="50" width="80" height="62" rx="6" fill="#8a5a3c"/>
    <path d="M-34 112 h 68" stroke="#6a4230" stroke-width="8" stroke-linecap="round"/>
    <circle r="50" fill="#bfe6ff" opacity=".5"/>
    <path d="M-46 10 a 46 46 0 0 0 92 0 z" fill="#6ec6ff" opacity=".7"/>
    <g class="anim-c fish" data-act="${act}"><path d="M-14 0 C -6 -12 14 -12 20 0 C 14 12 -6 12 -14 0 Z" fill="#ff8a3c"/><path d="M-14 0 l -12 -10 v 20 z" fill="#ef6c1f"/><circle cx="10" cy="-3" r="2.5" fill="${INK}"/></g>
    <g fill="#fff" opacity=".7"><circle cx="-10" cy="-20" r="3"/><circle cx="5" cy="-32" r="2.5"/><circle cx="12" cy="-14" r="2"/></g>
    <ellipse cx="0" cy="-50" rx="26" ry="7" fill="#dff3ff" opacity=".85"/>
    <path d="M-20 -30 q 10 -6 20 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
  </g>`;
}

/** bijzettafeltje met mok */
function tafeltje(u, { x = 790, y = 600, act = 'mok' }) {
  return `<g transform="translate(${x} ${y})">
    <ellipse cx="0" cy="4" rx="56" ry="10" fill="#2a2350" opacity=".35"/>
    <path d="M-44 -4 V -110 M44 -4 V -110" stroke="#5a3d2a" stroke-width="10" stroke-linecap="round"/>
    <rect x="-58" y="-118" width="116" height="14" rx="7" fill="#8a5a3c"/>
    <g class="anim-b" data-act="${act}"><g transform="translate(0 -120)">
      <path d="M22 -30 h 10 a 12 12 0 0 1 0 24 h -10" fill="none" stroke="#6ec6ff" stroke-width="7"/>
      <path d="M-22 -46 L 22 -46 L 18 0 L -18 0 Z" fill="#6ec6ff"/>
      <ellipse cx="0" cy="-46" rx="22" ry="6" fill="#4aa9ea"/><ellipse cx="0" cy="-46" rx="16" ry="4" fill="#8a5a3c"/>
      <path d="M-8 -58 q 4 -8 0 -14 M4 -60 q 4 -8 0 -14" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
    </g></g>
  </g>`;
}

function rug({ x = 420, y = 640 }) {
  return `<ellipse cx="${x}" cy="${y}" rx="230" ry="48" fill="#c9556a"/><ellipse cx="${x}" cy="${y}" rx="190" ry="36" fill="none" stroke="#e88a9a" stroke-width="6"/><ellipse cx="${x}" cy="${y}" rx="120" ry="22" fill="none" stroke="#e88a9a" stroke-width="5"/>`;
}

function confetti(seed = 5, n = 26) {
  const r = rng(seed);
  const cols = ['#ff8fab', '#ffd166', '#6ec6ff', '#8fd17a', '#c3a6ff'];
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = 160 + r() * 680, y = 40 + r() * 380, c = cols[i % cols.length], k = r();
    s += k < .5 ? `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="12" height="12" rx="2" fill="${c}" transform="rotate(${(r() * 90).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`
      : `<path d="${SPARK}" fill="${c}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${(.5 + r() * .6).toFixed(2)})"/>`;
  }
  return `<g class="confetti">${s}</g>`;
}

/* ============================================================
   extra bouwstenen voor het vereenvoudigde verhaal (avi start)
   ============================================================ */

/** mus — klein bruin vogeltje (naast de poes het enige dier in het verhaal) */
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

/** tas — rood tasje van de poes */
function tas({ x, y, s = 1, act = 'tas' }) {
  return `<g transform="translate(${x} ${y})"><g class="anim-b" data-act="${act}"><g transform="scale(${s})">
    <ellipse cx="0" cy="4" rx="46" ry="9" fill="#2a2350" opacity=".3"/>
    <path d="M-18 -62 C -18 -98 18 -98 18 -62" fill="none" stroke="#8a2a3c" stroke-width="7" stroke-linecap="round"/>
    <path d="M-36 -62 L 36 -62 L 44 0 L -44 0 Z" fill="#e0566a"/>
    <path d="M-36 -62 L 36 -62 L 40 -28 L -40 -28 Z" fill="#c9405a"/>
    <rect x="-11" y="-20" width="22" height="13" rx="3" fill="#fff0d9"/>
  </g></g></g>`;
}

/** mat — zachte mat waar de poes op zit */
function matje({ x = 380, y = 600, act = 'mat' }) {
  return `<g transform="translate(${x} ${y})"><g class="anim-b" data-act="${act}">
    <ellipse cx="0" cy="14" rx="152" ry="18" fill="#2a2350" opacity=".3"/>
    <ellipse cx="0" cy="0" rx="150" ry="42" fill="#d9737f"/>
    <ellipse cx="0" cy="-10" rx="136" ry="32" fill="#e88a96"/>
    <ellipse cx="0" cy="-14" rx="100" ry="20" fill="#f2a6b0"/>
    <path d="M-136 -10 a 136 32 0 0 1 56 -27 M80 -37 a 136 32 0 0 1 56 27" stroke="#c9556a" stroke-width="3" fill="none" opacity=".6"/>
  </g></g>`;
}

/** zon — halve zon die in de zee zakt */
function zon({ x, y, r = 56, act = 'zon' }) {
  return `<g transform="translate(${x} ${y})"><g class="anim-c" data-act="${act}" style="transform-origin:0 0"><g class="zon-g">
    <path d="M${-r * 1.6} 0 a ${r * 1.6} ${r * 1.6} 0 0 1 ${r * 3.2} 0 z" fill="#ffb347" opacity=".22"/>
    <path d="M0 ${-r - 12} v -20 M${-r * .78} ${-r * .78 - 10} l -13 -13 M${r * .78} ${-r * .78 - 10} l 13 -13 M${-r - 12} -16 h -20 M${r + 12} -16 h 20" stroke="#ffd166" stroke-width="6" stroke-linecap="round"/>
    <path d="M${-r} 0 a ${r} ${r} 0 0 1 ${r * 2} 0 z" fill="#ffd166"/>
    <path d="M${-r * .68} 0 a ${r * .68} ${r * .68} 0 0 1 ${r * 1.36} 0 z" fill="#ffe6a6"/>
    <path d="M-22 -24 q 8 -9 16 0 M8 -24 q 8 -9 16 0" stroke="#b5651d" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M-13 -13 q 13 12 26 0" stroke="#b5651d" stroke-width="4" fill="none" stroke-linecap="round"/>
  </g></g></g>`;
}

/** zee — water met golfjes */
function zee(u, { y = 600, act = 'zee' } = {}) {
  let d = `M-100 ${y + 10}`;
  for (let i = 0; i < 12; i++) d += ` Q ${-100 + i * 120 + 60} ${y - 12} ${-100 + (i + 1) * 120} ${y + 4 + (i % 2) * 6}`;
  return `<g class="anim-c" data-act="${act}" style="transform-origin:0 0"><path d="${d} L 1340 720 L -100 720 Z" fill="url(#${u}-zee)"/>
    <g class="zee-g" stroke="#9db9ff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55">
      <path d="M330 ${y + 38} q 30 -12 60 0 M450 ${y + 64} q 30 -12 60 0 M660 ${y + 36} q 30 -12 60 0 M820 ${y + 66} q 30 -12 60 0 M560 ${y + 84} q 30 -12 60 0 M900 ${y + 40} q 30 -12 60 0"/>
    </g></g>`;
}

/** boot — klein zeilbootje */
function boot({ x, y, s = 1, act = 'boot' }) {
  return `<g transform="translate(${x} ${y})"><g class="anim-b" data-act="${act}"><g transform="scale(${s})">
    <path d="M0 -4 V -74" stroke="#5a3d2a" stroke-width="4"/>
    <path d="M3 -70 L 42 -10 L 3 -10 Z" fill="#fff6e6"/>
    <path d="M-3 -60 L -32 -10 L -3 -10 Z" fill="#ffd9a6"/>
    <path d="M-42 0 L 42 0 L 30 20 L -30 20 Z" fill="#c0392b"/>
    <path d="M-42 0 L 42 0" stroke="#8a2a22" stroke-width="4" stroke-linecap="round"/>
  </g></g></g>`;
}

/** pop — poppetje op het gras */
function pop({ x, y, s = 1, act = 'pop' }) {
  return `<g transform="translate(${x} ${y})"><g class="anim-b" data-act="${act}"><g transform="scale(${s})">
    <path d="M-14 -26 l -17 14 M14 -26 l 17 14" stroke="#f6d2b0" stroke-width="7" stroke-linecap="round"/>
    <path d="M-8 10 l -3 17 M8 10 l 3 17" stroke="#f6d2b0" stroke-width="7" stroke-linecap="round"/>
    <path d="M-14 -30 L 14 -30 L 19 11 L -19 11 Z" fill="#ff9db5"/>
    <circle cx="0" cy="-46" r="16" fill="#f6d2b0"/>
    <path d="M-16 -48 a 16 16 0 0 1 32 0 z" fill="#8a4b2a"/><path d="M-16 -48 q -6 8 -2 16 M16 -48 q 6 8 2 16" stroke="#8a4b2a" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="-5" cy="-44" r="2" fill="${INK}"/><circle cx="5" cy="-44" r="2" fill="${INK}"/>
    <path d="M-5 -37 q 5 4 10 0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  </g></g></g>`;
}

/** zoen — rode zoenafdruk */
function zoenMark({ x, y, s = 1, act = 'zoen' }) {
  return `<g transform="translate(${x} ${y}) rotate(-14)"><g class="anim-c" data-act="${act}">
    <path style="transform-origin:0 0" d="M0 -10 C -8 -26 -40 -26 -44 -6 C -46 6 -20 22 0 30 C 20 22 46 6 44 -6 C 40 -26 8 -26 0 -10 Z" fill="#e8465a" transform="scale(${s})"/>
    <path style="transform-origin:0 0" d="M-36 -6 q 8 -6 16 -2 M-14 -8 q 6 -4 10 2 M14 -8 q 6 -4 10 2 M22 -4 q 8 -4 16 2" stroke="#fff" stroke-width="2.5" fill="none" opacity=".55" transform="scale(${s})"/>
  </g></g>`;
}

/** tekstballon met zinnetjes (tikken = voorlezen). tail: bl | br | tl | tr */
function bubble({ x, y, w = 280, lines = [], tail = 'bl', tint = '#fff', act = 'zeg' }) {
  const fs = 30, lh = 38, n = lines.length;
  const hh = n * lh + 26;
  const rx = 26;
  const tails = {
    bl: `<path d="M${-w / 2 + 34} ${hh / 2 - 4} l -26 36 l 60 -31 z" fill="${tint}"/>`,
    br: `<path d="M${w / 2 - 34} ${hh / 2 - 4} l 26 36 l -60 -31 z" fill="${tint}"/>`,
    tl: `<path d="M${-w / 2 + 34} ${-hh / 2 + 4} l -26 -36 l 60 31 z" fill="${tint}"/>`,
    tr: `<path d="M${w / 2 - 34} ${-hh / 2 + 4} l 26 -36 l -60 31 z" fill="${tint}"/>`,
  };
  const ty0 = -((n - 1) * lh) / 2 + fs * 0.36;
  return `<g transform="translate(${x} ${y})" class="bubble" data-say="${lines.join(' ')}" data-act="${act}"><g class="anim-c">
    ${tails[tail] || ''}<rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="${rx}" fill="${tint}" opacity=".97"/>
    ${lines.map((l, i) => `<text class="bub-t" x="0" y="${ty0 + i * lh}" text-anchor="middle">${l}</text>`).join('')}
  </g></g>`;
}

/** vijver met vis (zoekplaat) */
function vijver({ x = 180, y = 668, act = 'vis' }) {
  return `<g transform="translate(${x} ${y})">
    <ellipse rx="104" ry="30" fill="#1d3f8a"/><ellipse cy="-3" rx="92" ry="23" fill="#2f5bb5"/>
    <path d="M-60 -6 q 18 -8 36 0 M10 6 q 18 -8 36 0" stroke="#9db9ff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".7"/>
    <g class="anim-c" data-act="${act}" transform="translate(-4 -18)"><g class="fish"><path d="M-14 0 C -6 -12 14 -12 20 0 C 14 12 -6 12 -14 0 Z" fill="#ff8a3c"/><path d="M-14 0 l -12 -10 v 20 z" fill="#ef6c1f"/><circle cx="10" cy="-3" r="2.5" fill="${INK}"/></g></g>
  </g>`;
}
