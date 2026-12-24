#!/usr/bin/env node
/* smoke-test.js - opens index.html in headless Chrome and taps everything a child can tap:
   every word, word label, picture object and button on every page. It also checks the avi
   start rules on the words as rendered, the text layout, the page turn, the thumbnails, the
   read-aloud and sound buttons, and the rotate-to-landscape hint.

   Usage: node tools/smoke-test.js
   Needs Node.js 22+ (global WebSocket) and Google Chrome; set CHROME=/path/to/chrome to override. */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { checkWord } = require('./avi-check.js');

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BOOK_URL = 'file://' + path.join(__dirname, '..', 'index.html');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const VISIBLE_PAGES = "[...document.querySelectorAll('.page.slot')].filter((p) => getComputedStyle(p).display !== 'none')";

if (typeof WebSocket === 'undefined') {
  console.error('smoke-test: Node.js 22 or newer is needed (global WebSocket).');
  process.exit(2);
}

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });
}

class Session {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        this.errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
      }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        this.errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
      }
    };
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evaluate(expression, userGesture = false) {
    const result = await this.send('Runtime.evaluate', { expression, userGesture, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    }
    return result.result.value;
  }
}

async function main() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'book-smoke-'));
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--window-size=1600,1087', '--no-first-run', 'about:blank'], { stdio: 'ignore', detached: true });
  const results = [];
  const record = (name, ok, info = '') => {
    results.push({ name, ok });
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`);
  };
  let session;
  try {
    let page;
    for (let i = 0; i < 80 && !page; i++) {
      if (chrome.exitCode !== null) throw new Error('Chrome exited with code ' + chrome.exitCode);
      try {
        const port = parseInt(fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8'), 10);
        const targets = await getJson(`http://127.0.0.1:${port}/json`);
        page = targets.find(t => t.type === 'page');
      } catch { /* Chrome may still be starting. */ }
      if (!page) await sleep(250);
    }
    if (!page) throw new Error('No Chrome page available after 20 seconds');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve) => { ws.onopen = resolve; });
    session = new Session(ws);
    const ev = (expression) => session.evaluate(expression);
    const click = async (selector, wait = 300) => {
      const found = await session.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; })()`, true);
      await sleep(wait);
      return found;
    };
    const key = async (name, wait = 1300) => {
      await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(name)} }))`);
      await sleep(wait);
    };
    const errorsSince = (mark) => session.errors.slice(mark);

    await session.send('Runtime.enable');
    await session.send('Page.enable');
    // Promises that nobody catches stay invisible to the exception events; log them as errors.
    await session.send('Page.addScriptToEvaluateOnNewDocument', {
      source: "window.addEventListener('unhandledrejection', (e) => console.error('unhandled rejection: ' + ((e.reason && e.reason.stack) || e.reason)));",
    });
    await session.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });
    await session.send('Page.navigate', { url: BOOK_URL });
    for (let i = 0; i < 40; i++) {
      if (await ev(`document.querySelectorAll('.thumb').length > 0`).catch(() => false)) break;
      await sleep(250);
    }
    await sleep(800);

    // 1. structure
    const structure = await ev(`({ pages: PAGES.length, thumbs: document.querySelectorAll('.thumb').length })`);
    record('the book has an even number of pages of at least 4', structure.pages >= 4 && structure.pages % 2 === 0, `${structure.pages} pages`);
    record('every page except the name page has a thumbnail', structure.thumbs === structure.pages - 1, `${structure.thumbs} thumbnails`);

    // 2. walk through every spread: check the words as rendered, the layout, and tap everything
    const wordProblems = [];
    const layoutProblems = [];
    const missingPictures = [];
    const tapErrors = [];
    const visited = [];
    for (let guard = 0; guard < 60; guard++) {
      const mark = session.errors.length;
      const texts = await ev(`(() => ${VISIBLE_PAGES}.flatMap((page) => [...page.querySelectorAll('.w, .lbl-t, .bub-t, .chip, .seekslot')]
        .map((el) => ({ page: +page.dataset.idx, text: el.textContent.trim() })).filter((t) => t.text)))()`);
      for (const { page, text } of texts) {
        if (/[A-Z]/.test(text)) wordProblems.push(`page ${page}: capital letter in "${text}"`);
        for (const word of text.split(/\s+/)) {
          const checked = checkWord(word);
          if (checked.problems.length) wordProblems.push(`page ${page}: "${word}" -> ${checked.problems.join(', ')}`);
        }
      }
      const layout = await ev(`(() => ${VISIBLE_PAGES}.flatMap((page) => {
        const out = [];
        page.querySelectorAll('.line').forEach((line) => {
          if (line.getBoundingClientRect().height > parseFloat(getComputedStyle(line).fontSize) * 1.6) out.push(+page.dataset.idx);
        });
        if (!page.querySelector('.illus svg') && PAGES[+page.dataset.idx].kind !== 'van') out.push('no picture on ' + page.dataset.idx);
        return out;
      }))()`);
      layout.forEach((item) => (typeof item === 'number' ? layoutProblems : missingPictures).push(item));
      visited.push(...await ev(`(${VISIBLE_PAGES}).map((p) => +p.dataset.idx)`));
      const taps = await ev(`(async () => {
        const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        const tap = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        const pages = ${VISIBLE_PAGES};
        let words = 0, labels = 0, objects = 0;
        for (const page of pages) {
          for (const el of page.querySelectorAll('.w, .chip, .seekslot')) { tap(el); words++; await wait(50); }
          for (const el of page.querySelectorAll('.label')) { tap(el); labels++; await wait(120); }
          for (const el of page.querySelectorAll('[data-act]')) {
            if (el.classList.contains('label') || el.classList.contains('w') || el.classList.contains('seekslot') || el.closest('[data-nav]')) continue;
            tap(el); objects++; await wait(120);
          }
        }
        return { words, labels, objects };
      })()`);
      for (const error of errorsSince(mark)) tapErrors.push(`pages ${visited.slice(-2).join('+')}: ${String(error).split('\n')[0]}`);
      const nextDisabled = await ev(`document.querySelector('[data-nav="next"]').disabled`);
      if (nextDisabled) break;
      await key('ArrowRight');
    }
    record('every page was visited', visited.length === structure.pages, `${visited.length} of ${structure.pages}`);
    record('rendered story words, labels, bubbles, chips and seek slots follow the avi start rules', wordProblems.length === 0, wordProblems.slice(0, 4).join(' | '));
    record('no sentence wraps and every page has a picture', layoutProblems.length === 0 && missingPictures.length === 0,
      [...new Set(layoutProblems)].join(', ') + missingPictures.join(', '));
    record('tapping every word, label and object raises no error', tapErrors.length === 0, tapErrors.slice(0, 3).join(' | '));
    record('no page-turn element is left behind', await ev(`document.querySelectorAll('.turner').length`) === 0);

    // 3. keyboard, thumbnails, buttons
    const before = await ev(`(${VISIBLE_PAGES}).map((p) => p.dataset.idx).join(',')`);
    await key('ArrowLeft');
    const after = await ev(`(${VISIBLE_PAGES}).map((p) => p.dataset.idx).join(',')`);
    record('ArrowLeft turns back a page', before !== after, `${after} -> ${before}`);
    await click('.thumb[data-idx="0"]', 900);
    record('the first thumbnail opens the cover', await ev(`(${VISIBLE_PAGES}).some((p) => p.dataset.idx === '0')`));
    await click('.thumb:last-child', 900);
    record('the last thumbnail opens the last page', await ev(`(${VISIBLE_PAGES}).some((p) => +p.dataset.idx === PAGES.length - 1)`));
    await click('[data-nav="read"]', 500);
    if (await ev('TTS.recorded')) {
      record('narration playback advances after a click', await ev('TTS.audio?.currentTime > 0 && !TTS.audio.paused'));
      record('the read-aloud button switches on', await ev(`
        document.querySelector('[data-nav="read"].on')?.getAttribute('aria-pressed') === 'true'
      `));
      await click('[data-nav="read"]', 200);
    } else {
      record('no installed speech pack: message shown and read-aloud stays off', await ev(`
        document.querySelector('#toast.show')?.textContent.includes('voorlezen gaat niet') &&
        document.querySelector('[data-nav="read"]:not(.on)')?.getAttribute('aria-pressed') === 'false'
      `));
    }
    await click('[data-nav="mute"]', 200);
    record('the sound button switches sound off', await ev(`document.querySelector('[data-nav="mute"]').classList.contains('muted')`));
    await click('[data-nav="mute"]', 200);
    await click('[data-nav="home"]', 900);
    record('the home button returns to the cover', await ev(`(${VISIBLE_PAGES}).some((p) => p.dataset.idx === '0')`));

    const pressSpace = async () => {
      for (const type of ['rawKeyDown', 'keyUp']) {
        await session.send('Input.dispatchKeyEvent', {
          type, key: ' ', code: 'Space', windowsVirtualKeyCode: 32,
        });
      }
      await sleep(1200);
    };
    await ev(`document.querySelector('[data-nav="mute"]').focus()`);
    await pressSpace();
    record('Space activates the focused mute button without leaving the cover', await ev(`
      !!document.querySelector('[data-nav="mute"].muted') && !!document.querySelector('.page.slot.cover')
    `));
    await click('[data-nav="mute"]', 200);
    await ev('document.activeElement.blur()');
    await pressSpace();
    record('Space outside a button turns the page', await ev(`!!document.querySelector('.page.slot[data-idx="2"]')`));
    record('active word changes colour and has an outline without resizing', await ev(`(async () => {
      const word = document.querySelector('.page.slot.story .text .w');
      const before = word.getBoundingClientRect();
      const background = getComputedStyle(word).backgroundColor;
      word.click();
      await new Promise(resolve => setTimeout(resolve, 250));
      const style = getComputedStyle(word);
      const after = word.getBoundingClientRect();
      return style.backgroundColor !== background && style.outlineStyle === 'solid' &&
        parseFloat(style.outlineWidth) > 0 && before.width === after.width && before.height === after.height;
    })()`));
    await click('.thumb[data-idx="15"]', 1200);
    await click('[data-nav="restart"]', 1200);
    record('restart returns to the cover', await ev(`!!document.querySelector('.page.slot.cover')`));

    // 3b. the offline clip pack: every embedded clip decodes with normal amplitude
    const pack = await ev(`(async () => {
      if (typeof CLIPS === 'undefined' || !CLIPS || typeof GENERATED_WORD_CLIPS === 'undefined' || !GENERATED_WORD_CLIPS) return { present: false };
      const ctx = new OfflineAudioContext({ numberOfChannels: 1, length: 1, sampleRate: 24000 });
      const problems = [];
      let total = 0;
      for (const [key, b64] of Object.entries(CLIPS)) {
        const raw = atob(b64);
        const bytes = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
        try {
          const buf = await ctx.decodeAudioData(bytes.buffer);
          const channel = buf.getChannelData(0);
          let peak = 0;
          for (let i = 0; i < channel.length; i++) { const amp = Math.abs(channel[i]); if (amp > peak) peak = amp; }
          total++;
          if (peak < 0.0005 || buf.duration < 0.05) problems.push(key + ' (peak ' + peak.toFixed(4) + ', ' + buf.duration.toFixed(2) + ' s)');
        } catch (error) {
          problems.push(key + ' (undecodable)');
        }
      }
      return { present: true, total, problems };
    })()`);
    if (pack.present) record(`every embedded clip decodes loud enough to hear (${pack.total} clips)`, pack.problems.length === 0, pack.problems.slice(0, 4).join(' | '));
    else record('the smoke run carried no offline clip pack', true);

    // 4. portrait: rotate hint, then one page per view
    await session.send('Emulation.setDeviceMetricsOverride', { width: 768, height: 1024, deviceScaleFactor: 2, mobile: true });
    await sleep(800);
    record('portrait shows the rotate hint', await ev(`document.body.classList.contains('portrait') && getComputedStyle(document.querySelector('#nudge')).display === 'flex'`));
    await click('#nudge-skip', 800);
    record('"toch lezen" switches to one page per view', await ev(`document.body.classList.contains('single') && getComputedStyle(document.querySelector('#nudge')).display === 'none'`));
    const singleBefore = await ev(`(${VISIBLE_PAGES}).map((p) => +p.dataset.idx)[0]`);
    await key('ArrowRight', 900);
    const singleAfter = await ev(`(${VISIBLE_PAGES}).map((p) => +p.dataset.idx)[0]`);
    record('pages turn in one-page view too', singleAfter === singleBefore + 1, `${singleBefore} -> ${singleAfter}`);
    await session.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });
    await sleep(800);
    record('landscape restores the two-page spread', await ev(`document.body.classList.contains('spread') && !document.body.classList.contains('portrait')`));

    // Compare settled word boxes across actual page turns, including ancestor scaling.
    await session.send('Animation.enable');
    await session.send('Animation.setPlaybackRate', { playbackRate: 10 });
    const pages = await ev('PAGES.filter(p => p.text).map(p => p.i)');
    for (const [width, height] of [[1600, 1000], [1024, 700], [768, 1024], [844, 390], [640, 600], [360, 640]]) {
      await session.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await sleep(400);
      const sizes = new Set(), problems = [];
      for (const idx of pages) {
        const target = `.thumb[data-idx="${idx}"]`;
        await click(target, 150);
        // Single-page turns also use a timer independent of animation playback rate.
        for (let retry = 0; retry < 40; retry++) {
          if (await ev(`!!document.querySelector('${target}.cur')`)) break;
          await sleep(50);
        }
        const result = await ev(`(async () => {
          await document.fonts.ready;
          const page = ${VISIBLE_PAGES}.find(p => +p.dataset.idx === ${idx});
          const panel = page?.querySelector('.text');
          if (!panel) return null;
          const rect = panel.getBoundingClientRect();
          const words = [...panel.querySelectorAll('.line .w')];
          const fits = [...panel.querySelectorAll('.line')].every(line =>
            line.offsetHeight < parseFloat(getComputedStyle(line).fontSize) * 1.6);
          return words.map(word => {
            const box = word.getBoundingClientRect();
            const style = getComputedStyle(word);
            const size = parseFloat(style.fontSize) * box.height /
              (parseFloat(style.lineHeight) + parseFloat(style.paddingBottom));
            return fits && box.left >= rect.left - 1 && box.right <= rect.right + 1 &&
              box.top >= rect.top - 1 && box.bottom <= rect.bottom + 1 ? size.toFixed(1) : null;
          });
        })()`);
        if (!result?.length || result.includes(null)) problems.push(idx);
        else result.forEach(size => sizes.add(size));
      }
      record(`uniform unwrapped sentences at ${width}x${height}`, sizes.size === 1 && !problems.length,
        `effective px ${[...sizes]}, problem pages [${problems}]`);
    }

    const vocab = await ev("PAGES.find(p => p.kind === 'woorden').i");
    for (const [width, height] of [[640, 600], [844, 390], [360, 640], [1600, 1000]]) {
      await session.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await sleep(400);
      await click(`.thumb[data-idx="${vocab}"]`, 1200);
      const reachable = await ev(`(() => {
        const panel = document.querySelector('.page.slot.woorden .chips');
        if (!panel || panel.children.length !== WORDLIST.length) return false;
        const bounds = panel.getBoundingClientRect();
        return [...panel.children].every(button => {
          const r = button.getBoundingClientRect();
          return r.top >= bounds.top - 1 && r.bottom <= bounds.bottom + 1 &&
            r.left >= bounds.left - 1 && r.right <= bounds.right + 1 &&
            button.scrollWidth <= button.clientWidth && button.scrollHeight <= button.clientHeight &&
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === button;
        });
      })()`);
      record(`all vocabulary buttons fit and can be tapped at ${width}x${height}`, reachable);
    }

    record('no JavaScript error occurred', session.errors.length === 0, session.errors.slice(0, 3).map((e) => String(e).split('\n')[0]).join(' | '));
  } catch (error) {
    record('the test itself ran to the end', false, error.message);
  } finally {
    try { if (session) session.ws.close(); } catch (error) { /* already closed */ }
    try { process.kill(-chrome.pid, 'SIGKILL'); } catch (error) { try { chrome.kill('SIGKILL'); } catch (second) { /* already gone */ } }
    await sleep(300);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (error) { /* leave it to the temp cleaner */ }
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(failed ? `\n${failed} check(s) failed` : `\nall ${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
}

main();
