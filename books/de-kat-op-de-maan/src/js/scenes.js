/* ============================================================
   scenes.js — de prent van elke bladzijde
   Elke functie geeft de binnenkant van een <svg> terug.
   Coördinaten: 1000 × 700; veilig gebied x 150–850, y 50–700.
   ============================================================ */
'use strict';

const SCENES = {
  /** voorkant (eigen viewBox 640 × 860) */
  cover(u) {
    return defs(u) + skyBase(u) + starField(3, { n: 42, maxX: 640, maxY: 860 }) + shootingStar(560, 150, 1.5, u) +
      cloud({ x: 110, y: 720, s: .8, act: '' }) + cloud({ x: 540, y: 690, s: .7, act: '' }) +
      moon(u, { x: 320, y: 590, r: 150, mood: 'happy', act: 'maan' }) +
      cat({ x: 300, y: 442, s: 1.15, act: 'kat' });
  },

  /** 1 — dit is poes. poes zit op het dak. */
  roof(u) {
    return defs(u) + skyBase(u) + starField(11, { n: 26, maxY: 430 }) + shootingStar(820, 80, 2, u) +
      bigStar({ x: 410, y: 160, s: 1.6 }) + cloud({ x: 250, y: 200, s: .9, act: '' }) + hills({ y: 560 }) +
      fence({ x: 170, y: 600, n: 4 }) + flower({ x: 300, y: 640 }) + flower({ x: 340, y: 655, c: '#ff9db5' }) +
      house({ x: 600, y: 640 }) + mus({ x: 262, y: 537, s: .9 }) + cat({ x: 600, y: 368 });
  },

  /** 2 — de zon is in de zee. wat is dat daar? dat is de maan. */
  zee(u) {
    return defs(u) + skyBase(u) + starField(12, { n: 18, maxY: 400 }) + shootingStar(880, 60, 3.5, u) +
      zee(u, { y: 600 }) + zon({ x: 560, y: 602 }) + boot({ x: 430, y: 662, s: .9 }) +
      `<path d="M-100 700 L -100 620 Q 90 520 250 606 L 290 700 Z" fill="#2b4d3e"/>
       <path d="M-100 700 L -100 668 Q 120 600 300 660 L 330 700 Z" fill="#35614b"/>` +
      moon(u, { x: 700, y: 220, r: 125, mood: 'sleep' }) + cloud({ x: 400, y: 170, s: .8, act: '' }) +
      house({ x: 190, y: 640, s: .95, win: null, roof: null }) + cat({ x: 190, y: 386, s: .95 });
  },

  /** 3 — de maan is sip. wat is er? */
  sip(u) {
    return defs(u) + skyBase(u) + starField(13, { n: 12, maxY: 500 }) +
      cloud({ x: 760, y: 130, s: .9, op: .8, act: '' }) + cloud({ x: 300, y: 180, s: .7, op: .7, act: '' }) +
      moon(u, { x: 520, y: 300, r: 190, mood: 'sad' }) +
      house({ x: 220, y: 830, win: null, roof: null }) + cat({ x: 220, y: 562, s: .85 }) +
      bubble({ x: 450, y: 552, w: 240, lines: ['wat is er?'], tail: 'tl' });
  },

  /** 4 — ik mis een maat. ik kom naar je toe. ik pak een koek. */
  pak(u) {
    return defs(u) + skyBase(u) + starField(14, { n: 20, maxY: 300 }) +
      hills({ y: 560, c1: '#2f5342', c2: '#3a6851' }) +
      moon(u, { x: 720, y: 210, r: 120, mood: 'sad' }) +
      tas({ x: 450, y: 610 }) + koek({ x: 545, y: 577, s: .72 }) + cat({ x: 300, y: 610 }) +
      bubble({ x: 370, y: 360, w: 280, lines: ['ik kom naar je toe.', 'ik pak een koek.'], tail: 'bl' }) +
      bubble({ x: 672, y: 400, w: 260, lines: ['ik mis een maat.'], tail: 'tr', tint: '#fff6d8' });
  },

  /** 5 — hop, poes, hop! poes zit in de boom. */
  boom(u) {
    return defs(u) + skyBase(u) + starField(15, { n: 22, maxY: 400 }) + moon(u, { x: 800, y: 85, r: 40, act: '' }) +
      cloud({ x: 520, y: 150, s: .8, act: '' }) + hills({ y: 560 }) + fence({ x: 380, y: 610, n: 4 }) + flower({ x: 700, y: 640 }) +
      house({ x: 260, y: 740, win: null, roof: null }) + tree({ x: 780, y: 700, s: 1.05 }) +
      cat({ x: 470, y: 330, pose: 'jump', eyes: 'wide', float: true });
  },

  /** 6 — hop maar, poes! poes zit op de rook. */
  rook(u) {
    return defs(u) + skyBase(u) + starField(16, { n: 22, maxY: 400 }) + moon(u, { x: 230, y: 150, r: 60, act: '' }) +
      hills({ y: 560 }) + house({ x: 520, y: 700, win: 'raam', roof: '' }) +
      `<path d="M618 432 C 606 408 640 402 636 384" stroke="#e8ecf5" stroke-width="16" fill="none" stroke-linecap="round" opacity=".85"/>` +
      cloud({ x: 650, y: 340, s: 1.3, act: 'rook', op: .98, c1: '#dfe4ef', c2: '#eef1f8', c3: '#ffffff' }) +
      mus({ x: 330, y: 300, s: .9, flying: true }) + cat({ x: 650, y: 292, s: .9, poses: ['jump'] });
  },

  /** 7 — daar is de maan! hop, poes, hop! */
  nabij(u) {
    return defs(u) + skyBase(u) + starField(17, { n: 30, maxY: 650 }) + shootingStar(900, 60, 3, u) +
      bigStar({ x: 420, y: 150, s: 1.4 }) + bigStar({ x: 520, y: 560, s: 1.2 }) +
      moon(u, { x: 690, y: 330, r: 170, mood: 'sleep', moods: ['sleep', 'wow'] }) +
      mus({ x: 170, y: 120, s: .8, flying: true }) +
      cat({ x: 300, y: 330, pose: 'jump', eyes: 'wide', float: true, poses: ['sit'] });
  },

  /** 8 — poes zit op de maan. een maat! een maat! */
  land(u) {
    return defs(u) + skyBase(u) + starField(18, { n: 26, maxY: 440 }) + moonGround(u, { mood: 'wow', moods: ['wow', 'happy'] }) +
      tas({ x: 630, y: 436, s: .9 }) +
      cat({ x: 500, y: 330, pose: 'jump', eyes: 'wide', float: true, y2: 462, poses: ['sit'] }) +
      bubble({ x: 690, y: 225, w: 210, lines: ['een maat!'], tail: 'bl' }) +
      bubble({ x: 760, y: 560, w: 210, lines: ['een maat!'], tail: 'tr', tint: '#fff6d8' });
  },

  /** 9 — is de maan sip? nee hoor! poes doet een zoen. */
  zoen(u) {
    return defs(u) + skyBase(u) + starField(19, { n: 26, maxY: 440 }) + moonGround(u, { mood: 'laugh' }) +
      zoenMark({ x: 700, y: 560, s: .9 }) + heart({ x: 745, y: 500, s: .7, act: 'zoen' }) + heart({ x: 795, y: 448, s: .55, act: 'zoen' }) +
      cat({ x: 470, y: 462, parts: ['poot'] });
  },

  /** 10 — poes eet een koek. de maan eet mee. zoet! */
  koek(u) {
    return defs(u) + skyBase(u) + starField(20, { n: 24, maxY: 440 }) + moonGround(u, { mood: 'happy' }) +
      tas({ x: 320, y: 452, s: .9 }) + koek({ x: 580, y: 430 }) + cat({ x: 440, y: 462 });
  },

  /** 11 — poes is moe. ik kom weer. de maan doet een zoen. */
  moe(u) {
    return defs(u) + skyBase(u) + starField(21, { n: 26, maxY: 400 }) + moonGround(u, { mood: 'sleepyhappy' }) +
      heart({ x: 620, y: 470, s: .8, act: 'zoen' }) + heart({ x: 680, y: 400, s: .6, act: 'zoen' }) + heart({ x: 740, y: 350, s: .45, act: 'zoen' }) +
      cat({ x: 470, y: 462, eyes: 'sleepy', parts: ['oor', 'poot'] }) +
      bubble({ x: 720, y: 255, w: 250, lines: ['ik kom weer.'], tail: 'bl' });
  },

  /** 12 — poes zit op de mat. de maan is er weer. */
  mat(u) {
    return defs(u) + room(u) + rug({ x: 420, y: 645 }) + windowFrame(u, { x: 660, y: 190 }) +
      lamp(u, { x: 560, y: 580 }) + fishbowl({ x: 210, y: 470 }) + tafeltje(u, { x: 800, y: 600 }) +
      matje({ x: 400, y: 600 }) + cat({ x: 380, y: 580, eyes: 'sleepy' });
  },

  /** 13 — maan, mis je een maat? nee! poes is de maat. */
  maat(u) {
    return defs(u) + skyBase(u) + starField(22, { n: 30, maxY: 600 }) + shootingStar(780, 70, 1, u) +
      moon(u, { x: 560, y: 310, r: 180, mood: 'love' }) + heart({ x: 780, y: 210 }) + heart({ x: 340, y: 190, s: .7 }) +
      hills({ y: 600 }) + house({ x: 230, y: 800, s: .85, win: null, roof: null }) + mus({ x: 335, y: 560, s: .85 }) +
      cat({ x: 230, y: 572, s: .85 });
  },

  /** dat was het. de kat op de maan. */
  klaar(u) {
    return defs(u) + skyBase(u) + starField(23, { n: 30, maxY: 560 }) + confetti() +
      moon(u, { x: 500, y: 400, r: 140, mood: 'laugh', act: 'maan' }) + cat({ x: 480, y: 262, act: 'kat' });
  },

  /** woordjes (eigen viewBox 1000 × 420) */
  woorden(u) {
    return defs(u) + skyBase(u) + starField(24, { n: 16, maxY: 400 }) + cloud({ x: 470, y: 110, s: .7, act: '' }) +
      moon(u, { x: 680, y: 190, r: 100, mood: 'happy', act: '' }) + cloud({ x: 260, y: 400, s: 1, drift: false, act: '' }) +
      cat({ x: 260, y: 388, s: .95, act: '' });
  },

  /** zoekplaat — zoek maar. wat is dat? */
  seek(u) {
    return defs(u) + skyBase(u) + starField(25, { n: 22, maxY: 480 }) + bigStar({ x: 760, y: 100, s: 1.5 }) +
      cloud({ x: 190, y: 160, s: .8, act: '' }) + moon(u, { x: 520, y: 160, r: 85, mood: 'happy' }) + hills({ y: 520 }) +
      house({ x: 310, y: 560, s: .9, roof: 'dak', win: null }) + cat({ x: 310, y: 319, s: .8, act: 'kat' }) +
      tree({ x: 760, y: 600, s: .85 }) + mus({ x: 700, y: 461, s: .9 }) +
      vijver({ x: 180, y: 668 }) + fence({ x: 400, y: 650, n: 3 }) +
      pop({ x: 545, y: 700 }) + flower({ x: 660, y: 700 });
  },
};

/** alle woordlabels van een bladzijde (uit de hotspot-gegevens) */
function labelsOf(p) {
  return (p.hotspots || []).filter((h) => h.lx !== undefined && !h.noLabel)
    .map((h) => label({ x: h.lx, y: h.ly, w: h.w, act: h.act, hidden: !!h.hidden })).join('');
}
