const fs = require('node:fs');
const text = fs.readFileSync(require('node:path').join(__dirname, 'story.txt'), 'utf8');
const pages = text.trim().split(/\n\s*\n/).filter(block => /^## \d+\n/.test(block));
if (pages.length !== 13) throw Error('Verwacht 13 genummerde bladzijden');
module.exports = pages.map(block => block.split('\n').slice(1).join('\n'));
