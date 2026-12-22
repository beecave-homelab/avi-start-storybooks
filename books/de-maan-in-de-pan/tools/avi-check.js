#!/usr/bin/env node
/* Checks every word a child can read in the book against the avi start rules:
   story text, word labels in the pictures, speech bubbles, the word page and the seek page.
   The pages are built by loading src/js into a sandbox, so the labels are checked as drawn.

   Rules (sources: zwijsen.nl, bibliotheek.org, servicemedia.cb.nl, letterstart.nl):
   - lower-case letters only
   - one syllable, phonetically regular: letters of the first reading cores only
     (kern start up to 4: i k m s | p aa r e v | n t ee b oo | d oe z ij h | w o a u j),
     without the diphthong ij and with the vowel spellings a e i o u aa ee oo oe
   - never two consonants next to each other (spin, rent, ster arrive at avi m3)
   - never ending in b or d (heb, bed sound different from how they are written), and never in a
     single a, i, o or u (zo, nu, ja: one letter for a long sound)
   - at most four letters
   - at most five words per sentence, one sentence per line

   Usage: node tools/avi-check.js   (also run by build.js) */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RULES = {
  maxLetters: 4,
  maxWords: 5,
  letters: 'abdehijkmnoprstuvwz',
  vowels: ['aa', 'ee', 'oo', 'oe'],
  knownVowelTeams: ['aai', 'ooi', 'oei', 'aa', 'ee', 'oo', 'uu', 'eu', 'ie', 'oe', 'ui', 'ij', 'ei', 'ou', 'au'],
  singleVowels: 'aeiou',
};

function graphemes(word, vowels = RULES.vowels) {
  const ordered = [...vowels].sort((a, b) => b.length - a.length);
  const out = [];
  let i = 0;
  while (i < word.length) {
    const team = ordered.find((v) => word.startsWith(v, i));
    if (team) { out.push(team); i += team.length; } else { out.push(word[i]); i += 1; }
  }
  return out;
}

/** Returns the rule codes a single word breaks; empty when it passes. */
function checkWord(word, { letters = RULES.letters, vowels = RULES.vowels } = {}) {
  const raw = String(word == null ? '' : word).trim().replace(/^[.,!?;:…"'“”‘’«»()]+|[.,!?;:…"'“”‘’«»()]+$/g, '');
  const problems = [];
  if (/[A-Z]/.test(raw)) problems.push('capital letter');
  const w = raw.toLowerCase();
  if (!/^[a-z]+$/.test(w)) return { word: raw, problems: [...new Set(problems)] };
  if (w.length > RULES.maxLetters) problems.push(`${w.length} letters (max ${RULES.maxLetters})`);
  if (/[bd]$/.test(w)) problems.push('ends in b or d');
  if (/[aiou]$/.test(w)) problems.push('ends in a single vowel letter that sounds long (zo, nu, ja)');
  for (const ch of new Set([...w].filter((c) => !letters.includes(c)))) problems.push(`letter ${ch} is not in the first reading cores`);
  const later = RULES.knownVowelTeams.find((t) => w.includes(t) && !vowels.includes(t));
  if (later) problems.push(`vowel spelling ${later} arrives in a later core`);
  const parts = graphemes(w, vowels);
  const kinds = parts.map((g) => (vowels.includes(g) || RULES.singleVowels.includes(g) ? 'v' : 'c')).join('');
  if (kinds.includes('cc')) problems.push(`two consonants together (${parts.join('|')})`);
  if ((kinds.match(/v/g) || []).length !== 1 || /^([bcdfghjklmnpqrstvwz][aeiou])\1$/.test(w)) problems.push(`not one syllable (${parts.join('|')})`);
  return { word: raw, problems: [...new Set(problems)] };
}

function sandbox() {
  const ctx = {
    STORY: require('../story.js'),
    document: {
      addEventListener() {}, getElementById() { return null; },
      createElement() { return { getContext() { return null; }, style: {} }; },
      body: { classList: { toggle() {} } },
    },
    window: {}, console, setTimeout, clearTimeout,
    localStorage: { getItem() { return null; }, setItem() {} },
    sessionStorage: { getItem() { return null; }, setItem() {} },
  };
  vm.createContext(ctx);
  const dir = path.join(__dirname, '..', 'src', 'js');
  for (const f of ['util.js', 'art.js', 'scenes.js', 'pages.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
  return vm.runInContext('({ PAGES, WORDLIST, SEEK_WORDS, SCENES, labelsOf })', ctx);
}

function run() {
  const { PAGES, WORDLIST, SEEK_WORDS, SCENES, labelsOf } = sandbox();
  const errors = [];
  const count = new Map();
  const letters = new Set();
  const note = (where, word) => {
    const r = checkWord(word);
    if (!/^[a-z]+$/.test(r.word.toLowerCase())) return;
    if (r.problems.length) errors.push(`${where}: "${word}" -> ${r.problems.join(', ')}`);
    const key = r.word.toLowerCase();
    count.set(key, (count.get(key) || 0) + 1);
    for (const ch of key) letters.add(ch);
  };
  const sentence = (where, line) => {
    const words = line.replace(/[.,!?;:]+$/g, '').split(' ').filter(Boolean);
    if (/[A-Z]/.test(line)) errors.push(`${where}: capital letter in "${line}"`);
    if (words.length > RULES.maxWords) errors.push(`${where}: ${words.length} words in one sentence (max ${RULES.maxWords}): "${line}"`);
    words.forEach((w) => note(where, w));
  };

  PAGES.forEach((p) => {
    const where = p.num ? `page ${p.num}` : p.kind;
    (p.text || '').split('\n').forEach((l) => sentence(where, l));
    (p.title || []).forEach((l) => sentence('title', l));
    if (!SCENES[p.scene]) return; // pages without a picture (the name page)
    const svg = SCENES[p.scene]('check', p) + labelsOf(p);
    for (const m of svg.matchAll(/class="lbl-t"[^>]*>([^<]+)</g)) note(`${where} label`, m[1]);
    for (const m of svg.matchAll(/data-say="([^"]+)"/g)) m[1].split(' ').forEach((w) => note(`${where} speech bubble`, w));
  });
  WORDLIST.forEach((w) => note('word page', w));
  SEEK_WORDS.forEach((s) => note('seek page', s.w));

  const sorted = [...count.keys()].sort();
  const total = [...count.values()].reduce((a, b) => a + b, 0);
  console.log(`avi start check: ${sorted.length} distinct words, ${total} word places`);
  console.log(`  longest word: ${sorted.reduce((a, b) => (b.length > a.length ? b : a), '')} (${sorted.reduce((a, b) => Math.max(a, b.length), 0)} letters)`);
  console.log(`  letters used: ${[...letters].sort().join(' ')}`);
  console.log(`  words: ${sorted.join(' ')}`);
  if (errors.length) {
    console.error(`\n${errors.length} problem(s) with the reading level:`);
    errors.forEach((e) => console.error('  x ' + e));
    console.error('  See references/avi-start-rules.md of the avi-start-storybook skill for allowed words.');
  } else {
    console.log('  OK  every word follows the avi start rules');
  }
  return errors.length;
}

module.exports = { sandbox, checkWord, run, RULES };
if (require.main === module) process.exit(run() ? 1 : 0);
