/* Copies the verses the lessons quote out of the World English Bible (public domain),
   so no verse is ever typed by hand or produced by a language model. */
const fs = require('fs');
const path = require('path');
const dir = path.join(path.dirname(require.resolve('world-english-bible/package.json')), 'json');
const PASSAGES = [
  ['Exodus', 24, 16, 18], ['Exodus', 25, 8, 11], ['Exodus', 25, 17, 24], ['Exodus', 25, 30, 32], ['Exodus', 25, 37, 37],
  ['Exodus', 26, 15, 16], ['Exodus', 26, 18, 18], ['Exodus', 26, 30, 33], ['Exodus', 26, 36, 36], ['Exodus', 27, 1, 2],
  ['Exodus', 27, 16, 18], ['Exodus', 29, 42, 46], ['Exodus', 30, 1, 2], ['Exodus', 30, 6, 8], ['Exodus', 30, 17, 21],
  ['Exodus', 31, 1, 6], ['Exodus', 35, 20, 22], ['Exodus', 38, 8, 8], ['Exodus', 40, 17, 34],
  ['Leviticus', 16, 2, 2], ['Leviticus', 16, 34, 34], ['Numbers', 1, 1, 1], ['1 Kings', 19, 8, 8], ['John', 1, 14, 14],
  ['1 Corinthians', 6, 19, 20], ['Hebrews', 8, 5, 5], ['Hebrews', 9, 1, 9], ['Hebrews', 9, 11, 12], ['Hebrews', 9, 24, 24],
  ['Hebrews', 10, 19, 25],
];
const out = {};
for (const [book, chapter, first, last] of PASSAGES) {
  const rows = JSON.parse(fs.readFileSync(path.join(dir, `${book.toLowerCase().replace(/ /g, '')}.json`), 'utf8'));
  for (let verse = first; verse <= last; verse++) {
    const text = rows.filter(r => r.chapterNumber === chapter && r.verseNumber === verse && r.value)
      .map(r => r.value).join('').replace(/\s+/g, ' ').trim();
    if (!text) throw new Error(`Missing ${book} ${chapter}:${verse}`);
    out[`${book} ${chapter}:${verse}`] = text;
  }
}
const file = path.join(__dirname, '../src/data/scripture.web.json');
const body = JSON.stringify({ translation: 'World English Bible', source: 'npm world-english-bible@1.0.1', verses: out }, null, 1) + '\n';
if (process.argv.includes('--check')) {
  if (fs.readFileSync(file, 'utf8') !== body) { console.error('scripture.web.json differs from its source'); process.exit(1); }
  console.log(`${Object.keys(out).length} verses match their source`);
} else fs.writeFileSync(file, body);
