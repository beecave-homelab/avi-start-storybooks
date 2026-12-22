const fs = require('node:fs');
const path = require('node:path');
const manifest = path.join(__dirname, 'publish.json');
const text = fs.readFileSync(path.join(__dirname, 'story.txt'), 'utf8');
const pages = [];
for (const block of text.trim().split(/\r?\n\s*\r?\n/)) {
  const [heading, ...lines] = block.split(/\r?\n/);
  const match = /^## (?:bladzijde )?(\d+)$/.exec(heading.trim());
  if (!match) continue;
  const number = pages.length + 1;
  const story = lines.filter(line => !line.trimStart().startsWith('#')).join('\n');
  if (Number(match[1]) !== number || !story.trim()) {
    throw Error('Controleer nummer en tekst van bladzijde ' + number + ' in story.txt');
  }
  pages.push(story);
}
if (!pages.length) throw Error('Geen genummerde bladzijden in story.txt');
if (fs.existsSync(manifest)) {
  const { pages: expected } = require(manifest);
  if (pages.length !== expected) throw Error('Verwacht ' + expected + ' genummerde bladzijden in story.txt');
}
module.exports = pages;
