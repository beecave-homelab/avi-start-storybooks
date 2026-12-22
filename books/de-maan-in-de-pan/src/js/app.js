/* ============================================================
   app.js — lay-out, bladwijzen, navigatie en interactie
   ============================================================ */
(function () {
'use strict';

const app = $('#app'), stage = $('#stage'), book = $('#book');
const leftSlot = $('.page.left'), rightSlot = $('.page.right');
const thumbsEl = $('#thumbs'), pnumEl = $('#pnum'), nudgeScreen = $('#nudge-screen');
const btnPrev = $('[data-nav="prev"]'), btnNext = $('[data-nav="next"]');
const btnRead = $('[data-nav="read"]'), btnMute = $('[data-nav="mute"]');

const LH = 1000, NAV_H = 128, TOPBAR = 84;
const PAGE_MAX_W = 640, PAGE_MAX_H = 840, PAGE_MIN_AR = 0.68;
const ARROW = 96, ARROW_GAP = 14, ARROW_MARGIN = 30;

/**
 * De paginavolgorde staat in PAGES (src/js/pages.js):
 * [voorkant, naam-pagina, verhaalpagina's ..., einde, woordjes, zoekplaat].
 * De eerste dubbele pagina toont de naam-pagina naast de voorkant, daarna komen paren.
 * Het boek heeft dus een even aantal pagina's nodig.
 */
const PAGE_COUNT = PAGES.length;
if (PAGE_COUNT < 4 || PAGE_COUNT % 2 !== 0) {
  throw new Error(`Het boek heeft een even aantal pagina's nodig (minstens 4); PAGES heeft er nu ${PAGE_COUNT}.`);
}
const SPREADS = [[1, 0]];
for (let i = 2; i < PAGE_COUNT; i += 2) SPREADS.push([i, i + 1]);
/** enkele pagina's (portrait / klein scherm) */
const FLAT = PAGES.map((_, i) => i);
/** miniaturen: alles behalve de naam-pagina */
const THUMB_ORDER = FLAT.filter((i) => i !== 1);
const KIND_LABEL = { cover: 'voorkant', woorden: 'woordjes', seekpage: 'zoekplaat' };

const S = {
  W: 1600, s: 1, mode: 'spread', pageW: 640, pageH: 840, spread: 0, pos: 0, busy: false,
  autoRead: false, reading: false, override: false, ignoreClicksUntil: 0, ready: false, forceSingle: false,
};
const params = new URLSearchParams(location.search);
S.forceSingle = params.get('single') === '1';
if (S.forceSingle) S.override = true; // testmodus: enkele pagina zonder draai-hint
S.freeze = parseInt(params.get('freeze'), 10) || 0;

const IC = {
  tap: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="currentColor"/><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h14M13 6l6 6-6 6"/></svg>',
  speak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6"/><path d="M18 6.5a8 8 0 0 1 0 11"/></svg>',
};

/* ---------- opslag (naampje op de binnenkant) ---------- */
function safeGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* niks */ } }

/* ---------- pagina's tekenen ---------- */
function svgFor(p, u, withLabels) {
  return `<svg viewBox="${p.vb || '0 0 1000 700'}" preserveAspectRatio="${p.par || 'xMidYMax slice'}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${SCENES[p.scene](u, p)}${withLabels ? labelsOf(p) : ''}</svg>`;
}
function wordSpans(line, p) {
  return line.split(' ').map((w) => {
    const hs = p.hotspots.find((h) => h.w && cleanWord(h.w) === cleanWord(w));
    return `<span class="w" data-w="${cleanWord(w)}"${hs ? ` data-act="${hs.act}"` : ''}>${w}</span>`;
  }).join(' ');
}
/* tekstgrootte per bladzijde: de grootste letter waarop elke zin op één regel past (echt gemeten) */
const FONT_TIERS = [54, 50, 46, 43, 38, 34, 30, 27];
const TIER_NAMES = ['xl', 'l', '', 'mid', 'small', 'xs', 'xxs', 'xxxs'];
const measCtx = (() => { try { return document.createElement('canvas').getContext('2d'); } catch (e) { return null; } })();
function lineWidth(line, fs) {
  const words = line.split(' ').filter(Boolean);
  if (measCtx) {
    measCtx.font = `800 ${fs}px Nunito, 'Trebuchet MS', Verdana, sans-serif`;
    // letters + tikkingsrand per woord (.36em) + tussenruimte (.6em)
    return measCtx.measureText(line).width * 1.02 + (words.length - 1) * 0.6 * fs + words.length * 0.36 * fs;
  }
  return words.join('').length * 0.58 * fs + (words.length - 1) * 0.6 * fs;
}
function textTier(p) {
  if (p.cls === 'klaar') return '';
  const avail = S.pageW - 52;
  const lines = p.text.split('\n');
  const maxFs = lines.length >= 3 ? 48 : 54; // drie regel tekst moet ook in de hoogte passen
  const i = FONT_TIERS.findIndex((fs) => fs <= maxFs && lines.every((l) => lineWidth(l, fs) <= avail));
  return TIER_NAMES[i < 0 ? TIER_NAMES.length - 1 : i];
}
function pageInner(idx) {
  const p = PAGES[idx], u = newUid(`p${idx}_`);
  if (p.kind === 'cover') {
    return `<div class="illus">${svgFor(p, u, false)}</div>
      <div class="cover-title">${p.title.map((line) => `<div class="line">${wordSpans(line, p)}</div>`).join('')}</div>
      <button class="hint" type="button" data-nav="next" aria-label="beginnen met lezen">lees <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>`;
  }
  if (p.kind === 'van') {
    return `<h2>dit boek is van</h2>
      <div class="name-line" contenteditable="true" role="textbox" aria-label="je naam" spellcheck="false" autocapitalize="none" autocomplete="off"></div>
      <div class="tips">
        <div class="tip"><span class="ic">${IC.tap}</span><span>tik op een woord. dan hoor je het woord.</span></div>
        <div class="tip"><span class="ic">${IC.eye}</span><span>tik in de prent. dan gebeurt er iets.</span></div>
        <div class="tip"><span class="ic">${IC.arrow}</span><span>veeg of tik op de pijl. dan komt de volgende bladzijde.</span></div>
        <div class="tip"><span class="ic">${IC.speak}</span><span>tik op de speaker. dan leest het boek voor.</span></div>
      </div>
      <div class="van-art"><svg viewBox="0 0 400 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${mus({x:200,y:90,s:2.5})}</svg></div>
      <div class="lvl">avi start · kleine letters · korte woordjes · korte zinnetjes</div>`;
  }
  if (p.kind === 'woorden') {
    return `<div class="illus">${svgFor(p, u, false)}</div>
      <div class="chips">${WORDLIST.map((w) => `<button class="chip" type="button" data-w="${w}">${w}</button>`).join('')}</div>`;
  }
  const lines = p.text.split('\n');
  const tier = textTier(p);
  let extra = p.extra || '';
  if (p.kind === 'seekpage') {
    extra = `<div class="seekbar">${SEEK_WORDS.map((s) => `<button class="seekslot" type="button" data-w="${s.w}" data-act="${s.act}">${s.w}</button>`).join('')}<span class="count">0 / ${SEEK_WORDS.length}</span></div>`;
  }
  return `<div class="illus">${svgFor(p, u, true)}</div><div class="bar"></div>
    <div class="text ${tier} ${p.cls || ''}">${lines.map((l) => `<div class="line">${wordSpans(l, p)}</div>`).join('')}${p.extraIn || ''}</div>
    ${extra}${p.num ? `<div class="pnum">${p.num}</div>` : ''}`;
}
function styleVars(idx) { return `--accent:${PAGES[idx].accent};--accent-ink:${PAGES[idx].accentInk}`; }
function pageDiv(idx) { return `<div class="page ${PAGES[idx].kind || 'story'}" style="${styleVars(idx)}">${pageInner(idx)}</div>`; }

function setPage(slot, idx) {
  const p = PAGES[idx];
  slot.dataset.idx = idx;
  slot.className = `page slot ${slot === leftSlot ? 'left' : 'right'} ${p.kind || 'story'}`;
  slot.style.setProperty('--accent', p.accent);
  slot.style.setProperty('--accent-ink', p.accentInk);
  delete slot.dataset.climb; delete slot.dataset.hops; delete slot.dataset.cheered;
  slot.innerHTML = pageInner(idx);
  if (p.kind === 'van') {
    const nl = $('.name-line', slot);
    nl.textContent = safeGet('pan-name');
    nl.addEventListener('input', () => safeSet('pan-name', nl.textContent.slice(0, 30)));
    nl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); nl.blur(); } });
  }
  const found = STATE.found[idx];
  if (found) {
    for (const a of found) { const l = $(`.label[data-act="${a}"]`, slot); if (l) l.classList.add('found'); }
    if (p.kind === 'seekpage') { const slots = $$('.seekbar .seekslot', slot); if (slots.every((s) => found.has(s.dataset.act))) slot.dataset.cheered = '1'; }
  }
  if (p.kind === 'seekpage') seekAfter(slot);
}

/* ---------- stand van het boek ---------- */
function currentPages() { return S.mode === 'spread' ? SPREADS[S.spread] : [FLAT[S.pos]]; }
function spreadOf(i) { return SPREADS.findIndex(([l, r]) => l === i || r === i); }
function render() {
  if (S.mode === 'spread') { const [l, r] = SPREADS[S.spread]; setPage(leftSlot, l); setPage(rightSlot, r); }
  else setPage(leftSlot, FLAT[S.pos]);
  updateUI();
}

/* ---------- lay-out & schaal ---------- */
function layout() {
  const oldW = S.pageW;
  const r = app.getBoundingClientRect();
  // veilige zone (thuisbalk) niet meettellen
  const sf = getComputedStyle($('#safe'));
  const insT = parseFloat(sf.paddingTop) || 0, insB = parseFloat(sf.paddingBottom) || 0;
  const insL = parseFloat(sf.paddingLeft) || 0, insR = parseFloat(sf.paddingRight) || 0;
  const vw = Math.max(320, r.width - insL - insR), vh = Math.max(240, r.height - insT - insB);
  const s = Math.min(vh / LH, vw / 640), W = vw / s;
  const portrait = vh > vw;
  const single = S.forceSingle || (portrait && S.override) || (!portrait && vh < 520 && vw < 1100);
  document.body.classList.toggle('portrait', portrait && !S.override);
  const mode = single ? 'single' : 'spread';
  const changed = mode !== S.mode;
  if (changed && S.ready) { // positie mee laten bewegen bij wisselen van modus
    if (mode === 'single') S.pos = FLAT.indexOf(S.spread === 0 ? 0 : SPREADS[S.spread][0]);
    else S.spread = Math.max(0, spreadOf(FLAT[S.pos]));
  }
  S.W = W; S.s = s; S.mode = mode;
  document.body.classList.toggle('single', single);
  document.body.classList.toggle('spread', !single);
  stage.style.width = W + 'px';
  stage.style.height = LH + 'px';
  stage.style.left = `calc(50% + ${(insL - insR) / 2}px)`;
  stage.style.top = `calc(50% + ${(insT - insB) / 2}px)`;
  stage.style.transform = `translate(-50%,-50%) scale(${s})`;

  if (!single) {
    const availW = W - 2 * (ARROW + ARROW_MARGIN);
    const pageW = Math.min(PAGE_MAX_W, availW / 2);
    const pageH = Math.min(PAGE_MAX_H, pageW / PAGE_MIN_AR);
    S.pageW = Math.floor(pageW); S.pageH = Math.floor(pageH);
    const bookW = S.pageW * 2;
    const bookLeft = Math.floor((W - bookW) / 2), bookTop = Math.floor((LH - NAV_H - S.pageH) / 2);
    book.style.cssText = `left:${bookLeft}px;top:${bookTop}px;width:${bookW}px;height:${S.pageH}px`;
    const cy = bookTop + S.pageH / 2 - ARROW / 2;
    btnPrev.style.cssText = `left:${Math.max(8, bookLeft - ARROW - ARROW_GAP)}px;top:${cy}px;bottom:auto;right:auto`;
    btnNext.style.cssText = `left:${Math.min(W - ARROW - 8, bookLeft + bookW + ARROW_GAP)}px;top:${cy}px;bottom:auto;right:auto`;
  } else {
    const pageH = Math.min(LH - TOPBAR - NAV_H - 24, (W - 48) / PAGE_MIN_AR);
    const pageW = clamp(pageH * 0.92, 360, Math.max(360, W - 48));
    S.pageW = Math.floor(pageW); S.pageH = Math.floor(pageH);
    book.style.cssText = `left:${Math.floor((W - S.pageW) / 2)}px;top:${TOPBAR + 12 + (LH - TOPBAR - NAV_H - 24 - pageH) / 2}px;width:${S.pageW}px;height:${S.pageH}px`;
    btnPrev.style.cssText = 'left:2em;bottom:2.6em;top:auto;right:auto';
    btnNext.style.cssText = 'right:2em;bottom:2.6em;top:auto;left:auto';
  }
  for (const slot of [leftSlot, rightSlot]) { slot.style.width = S.pageW + 'px'; slot.style.height = S.pageH + 'px'; }
  if (changed && S.ready) { S.busy = false; $$('.turner', book).forEach((t) => t.remove()); book.getAnimations().forEach((a) => a.cancel()); render(); }
  else if (!changed && S.ready && Math.abs(S.pageW - oldW) > 2) { stopRead(); S.busy = false; $$('.turner', book).forEach((t) => t.remove()); book.getAnimations().forEach((a) => a.cancel()); render(); if (S.autoRead) readAloud(); }
}

/* ---------- miniaturen ---------- */
function buildThumbs() {
  thumbsEl.innerHTML = THUMB_ORDER.map((i) => {
    const p = PAGES[i];
    return `<button class="thumb" type="button" data-idx="${i}" aria-label="${p.num ? 'bladzijde ' + p.num : (KIND_LABEL[p.kind] || 'bladzijde')}">
      <span class="mini">${svgFor(p, newUid(`t${i}_`), false)}</span>${p.num ? `<span class="num">${p.num}</span>` : ''}</button>`;
  }).join('');
}
function updateUI() {
  const cur = currentPages();
  let center = null;
  $$('.thumb').forEach((t) => { const on = cur.includes(+t.dataset.idx); t.classList.toggle('cur', on); if (on && !center) center = t; });
  const tc = $('.thumbs');
  if (center && tc.scrollWidth > tc.clientWidth) tc.scrollLeft = center.offsetLeft - (tc.clientWidth - center.offsetWidth) / 2;
  const max = S.mode === 'spread' ? SPREADS.length : FLAT.length;
  const at = S.mode === 'spread' ? S.spread : S.pos;
  btnPrev.disabled = at === 0;
  btnNext.disabled = at === max - 1;
  const nums = cur.map((i) => PAGES[i].num).filter(Boolean);
  const special = cur.map((i) => PAGES[i]).find((p) => KIND_LABEL[p.kind]);
  pnumEl.textContent = nums.length ? nums.join(' – ') : (special ? KIND_LABEL[special.kind] : '');
}

/* ---------- bladzijden omslaan ---------- */
function turn(dir) {
  if (S.busy) return;
  let target;
  if (S.mode === 'spread') { target = S.spread + dir; if (target < 0 || target >= SPREADS.length) return; }
  else { target = S.pos + dir; if (target < 0 || target >= FLAT.length) return; }
  AK.ensure(); stopRead(); SFX.page(); S.busy = true;
  btnNext.classList.remove('hint'); btnPrev.classList.remove('hint');
  const D = 950;
  if (S.mode === 'spread') {
    const [ol, orr] = SPREADS[S.spread], [nl, nr] = SPREADS[target];
    const turner = document.createElement('div');
    turner.className = 'turner ' + (dir > 0 ? 'fwd' : 'bwd');
    turner.style.setProperty('--dur', D + 'ms');
    const front = document.createElement('div'); front.className = 'face front';
    const back = document.createElement('div'); back.className = 'face back';
    if (dir > 0) { setPage(rightSlot, nr); front.innerHTML = pageDiv(orr); back.innerHTML = pageDiv(nl); }
    else { setPage(leftSlot, nl); front.innerHTML = pageDiv(ol); back.innerHTML = pageDiv(nr); }
    turner.append(front, back);
    book.appendChild(turner);
    const anim = turner.animate(
      [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${dir > 0 ? -180 : 180}deg)` }],
      { duration: D, easing: 'cubic-bezier(.42,.08,.3,1)', fill: 'forwards' });
    const finish = () => {
      if (dir > 0) setPage(leftSlot, nl); else setPage(rightSlot, nr);
      turner.remove(); S.spread = target; S.busy = false; updateUI(); afterNav();
    };
    anim.finished.then(finish, finish);
    if (S.freeze) { anim.pause(); anim.currentTime = S.freeze; } // alleen voor test-schermafbeeldingen
  } else {
    book.animate([{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: `translateX(${-40 * dir}px)` }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => {
      S.pos = target; setPage(leftSlot, FLAT[target]);
      book.getAnimations().forEach((a) => a.cancel());
      const fin = book.animate([{ opacity: 0, transform: `translateX(${40 * dir}px)` }, { opacity: 1, transform: 'translateX(0)' }], { duration: 280, easing: 'ease-out' });
      fin.finished.then(() => { fin.cancel(); S.busy = false; updateUI(); afterNav(); }, () => { S.busy = false; updateUI(); afterNav(); });
    }, 220);
  }
}
function jumpTo(target) {
  if (S.busy) return;
  AK.ensure(); stopRead(); SFX.page(); S.busy = true;
  btnNext.classList.remove('hint'); btnPrev.classList.remove('hint');
  const out = book.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards', easing: 'ease-in' });
  out.finished.then(() => {
    if (S.mode === 'spread') S.spread = target; else S.pos = target;
    render();
    book.getAnimations().forEach((a) => a.cancel());
    const fin = book.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    fin.finished.then(() => { fin.cancel(); S.busy = false; afterNav(); }, () => { S.busy = false; afterNav(); });
  }, () => { S.busy = false; });
}
function afterNav() { if (S.autoRead) readAloud(); }

function goToPage(i) {
  if (S.mode === 'spread') {
    const k = Math.max(0, spreadOf(i));
    if (k === S.spread) return;
    if (Math.abs(k - S.spread) === 1) turn(k - S.spread); else jumpTo(k);
  } else {
    const k = FLAT.indexOf(i);
    if (k === S.pos) return;
    if (Math.abs(k - S.pos) === 1) turn(k - S.pos); else jumpTo(k);
  }
}

/* ---------- voorlezen ---------- */
const discoveries = new Set(PAGES.flatMap(p => (p.hotspots || [])
  .filter(h => h.w && !h.noLabel).map(h => h.w)));
const progressKey = 'de-maan-in-de-pan:words:1';
const found = new Set(safeGet(progressKey).split(',').filter(w => discoveries.has(w)));
function discover(word) {
  if (discoveries.has(word)) {
    found.add(word);
    safeSet(progressKey, [...found].join(','));
  }
  $('#stars').textContent = '★ ' + found.size + ' / ' + discoveries.size;
}
discover();
$('#slow').onclick = e => {
  TTS.slow = !TTS.slow;
  e.currentTarget.classList.toggle('on', TTS.slow);
  e.currentTarget.setAttribute('aria-pressed', String(TTS.slow));
  if (TTS.clip) TTS.clip.playbackRate = TTS.slow ? .78 : 1;
};
function speakWord(w) { if (S.reading) stopRead(); TTS.speak(w); }
function stopRead() {
  TTS.cancel(); S.reading = false;
  document.body.classList.remove('reading');
  $$('.w.lit').forEach((w) => w.classList.remove('lit'));
}
async function readAloud() {
  if (!TTS.voice) {
    toast('voorlezen gaat niet op dit apparaat. tik op een woord voor geluid.');
    S.autoRead = false; btnRead.classList.remove('on'); btnRead.setAttribute('aria-pressed', 'false');
    return;
  }
  if (S.reading) stopRead();
  S.reading = true;
  const token = TTS.token;
  const slots = S.mode === 'spread' ? [leftSlot, rightSlot] : [leftSlot];
  for (const slot of slots) {
    const idx = +slot.dataset.idx, p = PAGES[idx];
    const words = $$('.text .w, .cover-title .w', slot);
    if (!words.length) continue;
    await wait(380);
    if (token !== TTS.token) return;
    for (const w of words) {
      w.classList.add('lit');
      const hs = (p.hotspots || []).find((h) => h.w && !h.noLabel && cleanWord(h.w) === cleanWord(w.textContent));
      if (hs) activate(idx, hs, slot, { speak: false, sound: false });
      await TTS.speak(w.textContent, { reading: true });
      w.classList.remove('lit');
      if (token !== TTS.token) return;
      await wait(70);
    }
  }
  await wait(350);
  if (token !== TTS.token) return;
  stopRead();
}
function toggleRead() {
  AK.ensure();
  S.autoRead = !S.autoRead;
  btnRead.classList.toggle('on', S.autoRead);
  btnRead.setAttribute('aria-pressed', String(S.autoRead));
  if (S.autoRead) readAloud(); else stopRead();
}
function toggleMute() {
  AK.ensure();
  AK.muted = !AK.muted;
  btnMute.classList.toggle('muted', AK.muted);
  btnMute.setAttribute('aria-pressed', String(AK.muted));
  if (AK.muted) { stopRead(); toast('geluid uit'); } else { SFX.ping(); toast('geluid aan'); }
}

/* ---------- tikken op woorden en op de prent ---------- */
function activate(idx, hs, pageEl, { speak = true, sound = true, src = null, delay = 0 } = {}) {
  const found = STATE.found[idx] || (STATE.found[idx] = new Set());
  $$(`.label[data-act="${hs.act}"]`, pageEl).forEach((l) => {
    if (cleanWord(l.dataset.w) !== cleanWord(hs.w || '')) return;
    restartAnim($('.lbl-in', l), 'a-pop', delay);
    if (l.classList.contains('hidden')) { l.classList.add('found'); found.add(hs.act); }
    l.classList.add('hit');
    setTimeout(() => l.classList.remove('hit'), 1000 + delay);
  });
  if (hs.w) $$('.w', pageEl).forEach((w) => {
    if (cleanWord(w.textContent) !== cleanWord(hs.w)) return;
    w.classList.add('lit'); setTimeout(() => w.classList.remove('lit'), 1000 + delay);
  });
  const els = $$(`[data-act="${hs.act}"]`, pageEl).filter((el) => !el.classList.contains('label') && !el.classList.contains('w') && !el.classList.contains('seekslot'));
  let snd = hs.sound || 'ping';
  if (hs.onTap && els.length) {
    const r = hs.onTap(pageEl, src && els.includes(src) ? src : els[0]);
    if (r) snd = r;
  }
  els.forEach((el, i) => {
    const t = el.matches('.anim-b, .anim-c, .part') ? el : $('.anim-b, .anim-c', el);
    if (t) restartAnim(t, hs.anim || 'a-bounce', delay + i * 60);
  });
  if (sound) { AK.ensure(); if (typeof snd === 'function') snd(); else if (SFX[snd]) SFX[snd](); }
  if (speak && hs.w) speakWord(hs.w);
  if (hs.after) hs.after(pageEl);
}
function onAct(idx, act, pageEl, src) {
  const list = (PAGES[idx].hotspots || []).filter((h) => h.act === act);
  if (!list.length) {
    AK.ensure(); SFX.ping();
    const t = src && (src.classList.contains('anim-b') || src.classList.contains('anim-c')) ? src : src && $('.anim-b, .anim-c', src);
    if (t) restartAnim(t, 'a-bounce');
    return;
  }
  let hs;
  if (src && src.classList.contains('label')) hs = list.find((h) => h.w && cleanWord(h.w) === cleanWord(src.dataset.w)) || list[0];
  else hs = list.find((h) => !h.hidden && !h.noLabel) || list[0];
  if (hs.w && !hs.noLabel) discover(hs.w);
  activate(idx, hs, pageEl, { src });
}
function onWord(idx, wEl, pageEl) {
  const w = cleanWord(wEl.textContent), p = PAGES[idx];
  AK.ensure();
  wEl.classList.add('lit');
  setTimeout(() => wEl.classList.remove('lit'), 900);
  if (wEl.classList.contains('chip') || wEl.classList.contains('seekslot')) { SFX.ping(); speakWord(w); return; }
  const hs = (p.hotspots || []).find((h) => h.w && cleanWord(h.w) === w);
  if (hs) activate(idx, hs, pageEl, { speak: false });
  else SFX.ping();
  speakWord(w);
}

/* ---------- gebeurtenissen ---------- */
stage.addEventListener('click', (e) => {
  if (S.busy || Date.now() < S.ignoreClicksUntil) return;
  const nav = e.target.closest('[data-nav]');
  if (nav) {
    const c = nav.dataset.nav;
    if (c === 'next') turn(1); else if (c === 'prev') turn(-1);
    else if (c === 'home' || c === 'restart') { if (S.mode === 'spread' ? S.spread !== 0 : S.pos !== 0) jumpTo(0); }
    else if (c === 'read') toggleRead(); else if (c === 'mute') toggleMute();
    return;
  }
  const thumb = e.target.closest('.thumb');
  if (thumb) { AK.ensure(); goToPage(+thumb.dataset.idx); return; }
  if (e.target.closest('.name-line')) return;
  const pageEl = e.target.closest('.page');
  if (!pageEl || pageEl.closest('.turner')) return;
  const idx = +pageEl.dataset.idx;
  const wEl = e.target.closest('.w, .chip, .seekslot');
  if (wEl) { onWord(idx, wEl, pageEl); return; }
  const bub = e.target.closest('.bubble');
  if (bub) {
    AK.ensure(); SFX.pop();
    const t = $('.anim-c', bub); if (t) restartAnim(t, 'a-pop');
    // zinnetje voorlezen en de woorden in de tekst laten oplichten
    TTS.cancel();
    const words = $$('.w', pageEl), used = new Set();
    (bub.dataset.say || '').split(' ').forEach((w) => {
      const hit = words.find((el) => !used.has(el) && cleanWord(el.textContent) === cleanWord(w));
      if (hit) { used.add(hit); hit.classList.add('lit'); setTimeout(() => hit.classList.remove('lit'), 2600); }
    });
    TTS.speak(bub.dataset.say);
    return;
  }
  const hsEl = e.target.closest('[data-act]');
  if (hsEl) onAct(idx, hsEl.dataset.act, pageEl, hsEl);
});

/* vegen */
let pStart = null;
stage.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  pStart = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
});
stage.addEventListener('pointerup', (e) => {
  if (!pStart || e.pointerId !== pStart.id) { pStart = null; return; }
  const dx = e.clientX - pStart.x, dy = e.clientY - pStart.y, dt = Date.now() - pStart.t;
  pStart = null;
  if (S.busy || dt > 900 || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  if (e.target.closest('.thumbs, button, .name-line')) return;
  S.ignoreClicksUntil = Date.now() + 450;
  turn(dx < 0 ? 1 : -1);
});
stage.addEventListener('pointercancel', () => { pStart = null; });
stage.addEventListener('contextmenu', (e) => e.preventDefault());

/* toetsenbord */
document.addEventListener('keydown', (e) => {
  if (e.target.isContentEditable) return;
  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); turn(1); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); turn(-1); }
  else if (e.key === 'Home') { e.preventDefault(); jumpTo(0); }
  else if (e.key === 'End') { e.preventDefault(); jumpTo(S.mode === 'spread' ? SPREADS.length - 1 : FLAT.length - 1); }
  else if (e.key.toLowerCase() === 'm') toggleMute();
  else if (e.key.toLowerCase() === 'r') toggleRead();
});

/* geluid & spraak mogen pas na een tik starten (iPad / Safari) */
document.addEventListener('pointerdown', () => { AK.ensure(); TTS.unlock(); }, { capture: true });

/* scherm draaien / formaat */
let resizeTimer = null;
function onResize() { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 120); }
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', onResize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);

$('#nudge-skip').addEventListener('click', () => {
  S.override = true;
  try { sessionStorage.setItem('pan-override', '1'); } catch (e) { /* niks */ }
  layout();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stopRead(); });

/* ---------- start ---------- */
function init() {
  TTS.init();
  if (!S.forceSingle) { try { S.override = sessionStorage.getItem('pan-override') === '1'; } catch (e) { /* niks */ } }
  buildThumbs();
  nudgeScreen.innerHTML = svgFor(PAGES[0], 'nudge', false);
  const p0 = parseInt(params.get('p'), 10);
  if (!isNaN(p0)) { S.spread = clamp(p0, 0, SPREADS.length - 1); S.pos = clamp(p0, 0, FLAT.length - 1); }
  layout();
  render();
  btnNext.classList.add('hint');
  S.ready = true;
  if (S.freeze && !isNaN(p0)) setTimeout(() => turn(parseInt(params.get('dir'), 10) || 1), 300);
  // zodra de letters geladen zijn, nog eens meten (tekstgroottes)
  if (document.fonts && document.fonts.load) {
    Promise.all(['800 43px Nunito', '800 72px "Baloo 2"', '700 34px "Baloo 2"'].map((f) => document.fonts.load(f)))
      .catch(() => null)
      .then(() => { if (S.ready && !S.busy) render(); });
  }
}
init();
})();
