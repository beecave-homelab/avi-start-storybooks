'use strict';

const path = require('node:path');
const book = path.resolve(process.argv[2]);
const { PAGES, SCENES, WORDLIST, SEEK_WORDS } = require(path.join(book, 'tools', 'avi-check.js')).sandbox();
const words = new Set([...WORDLIST, ...SEEK_WORDS.map(item => item.w)]);
const sentences = new Set();
for (const page of PAGES) {
  if (page.kind === 'woorden') continue;
  const lines = [...(page.title || []), ...(page.text || '').split('\n')].filter(Boolean);
  for (const line of lines) {
    sentences.add(line);
    for (const word of line.split(/\s+/)) words.add(word);
  }
  for (const { w } of page.hotspots || []) if (w) words.add(w);
  if (!SCENES[page.scene]) continue;
  const svg = SCENES[page.scene]('audio', page);
  for (const [, text] of svg.matchAll(/data-say="([^"]+)"/g)) sentences.add(text);
}
console.log(JSON.stringify({ words: [...words], sentences: [...sentences] }));
