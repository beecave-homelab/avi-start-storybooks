#!/usr/bin/env node
/* Bundles src/ into one self-contained index.html and refuses to build when a word
   breaks the avi start rules. Usage: node build.js */
'use strict';
const fs = require('fs');
const path = require('path');

const root = __dirname;
const src = path.join(root, 'src');
const out = path.join(root, 'index.html');

// The story must follow the avi start rules before anything is built.
const aviProblems = require('./tools/avi-check.js').run();
if (aviProblems) {
  console.error('Build stopped: fix the words listed above in story.txt, src/js/pages.js and src/js/scenes.js.');
  process.exit(1);
}

let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(src, 'styles.css'), 'utf8');
const { clips, generated } = require('../../scripts/load-word-clips.js')(root);
console.log(Object.keys(clips).length, 'word recordings');
const scripts = ['util.js', 'art.js', 'scenes.js', 'pages.js', 'app.js']
  .map((f) => fs.readFileSync(path.join(src, 'js', f), 'utf8'));

scripts.unshift('const STORY = ' + JSON.stringify(require('./story.js')) + ';');
scripts.unshift('const CLIPS = ' + JSON.stringify(clips) + '; const GENERATED_WORD_CLIPS = ' + generated + ';');
html = html.replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}\n</style>`);
html = html.replace(/\s*<script src="js\/util\.js"><\/script>[\s\S]*?<script src="js\/app\.js"><\/script>/, () =>
  `\n<script>\n${scripts.join('\n\n/* ---------------------------------------------------------------- */\n\n')}\n</script>`);

if (html.includes('src="js/') || html.includes('href="styles.css"')) {
  console.error('Build failed: not every reference to a source file was replaced.');
  process.exit(1);
}
fs.writeFileSync(out, html);
console.log(`index.html built (${(Buffer.byteLength(html) / 1024).toFixed(1)} kB)`);
const {SCENES} = require('./tools/avi-check.js').sandbox();
fs.writeFileSync(path.join(root, 'cover.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 180 640 640">' + SCENES.cover('shelf').replace(/[ \t]+$/gm, '') + '</svg>');
