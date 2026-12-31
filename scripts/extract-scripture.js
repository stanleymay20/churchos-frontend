/* Copies the verses the lessons quote out of the World English Bible (public domain),
   so no verse is ever typed by hand or produced by a language model. */
const fs = require('fs');
const path = require('path');
const dir = path.join(path.dirname(require.resolve('world-english-bible/package.json')), 'json');
const PASSAGES = [
  ['Exodus', 7, 3, 5], ['Exodus', 8, 15, 15], ['Exodus', 9, 12, 12], ['Exodus', 10, 1, 2],
  ['Exodus', 3, 7, 10], ['Exodus', 5, 1, 9], ['Exodus', 5, 15, 19], ['John', 6, 31, 35], ['Deuteronomy', 8, 2, 3],
  ['Genesis', 14, 18, 20], ['Exodus', 16, 1, 36], ['Matthew', 6, 11, 11], ['Numbers', 11, 7, 9], ['Exodus', 19, 5, 6], ['Exodus', 12, 35, 36], ['Exodus', 24, 16, 18], ['Exodus', 25, 1, 24], ['Exodus', 25, 30, 36],
  ['Exodus', 25, 37, 37], ['Exodus', 26, 1, 2], ['Exodus', 26, 7, 7], ['Exodus', 26, 15, 16], ['Exodus', 26, 18, 18], ['Exodus', 26, 30, 33], ['Exodus', 26, 36, 36], ['Exodus', 27, 1, 3],
  ['Exodus', 27, 13, 18], ['Exodus', 28, 1, 6], ['Exodus', 28, 12, 12], ['Exodus', 28, 29, 30], ['Exodus', 28, 36, 38], ['Exodus', 29, 4, 9],
  ['Exodus', 29, 38, 46], ['Exodus', 30, 1, 2], ['Exodus', 30, 6, 8], ['Exodus', 30, 17, 21], ['Exodus', 31, 1, 6], ['Exodus', 35, 4, 5], ['Exodus', 35, 20, 35], ['Exodus', 36, 1, 8],
  ['Exodus', 38, 8, 8], ['Exodus', 39, 42, 43], ['Exodus', 40, 17, 34], ['Leviticus', 1, 2, 4], ['Leviticus', 2, 1, 2], ['Leviticus', 3, 1, 2], ['Leviticus', 4, 27, 31],
  ['Leviticus', 5, 15, 16], ['Leviticus', 16, 2, 34], ['Leviticus', 17, 11, 11], ['Leviticus', 24, 5, 8], ['Numbers', 1, 1, 1], ['1 Kings', 19, 8, 8],
  ['Psalms', 51, 16, 17], ['Psalms', 110, 4, 4], ['Micah', 6, 6, 8], ['Matthew', 27, 50, 51], ['John', 1, 14, 14], ['John', 1, 29, 29], ['Romans', 3, 23, 26],
  ['Romans', 12, 1, 2], ['1 Corinthians', 6, 19, 20], ['2 Corinthians', 8, 9, 9], ['2 Corinthians', 9, 7, 7], ['Hebrews', 4, 14, 16], ['Hebrews', 5, 1, 10], ['Hebrews', 7, 11, 14], ['Hebrews', 7, 23, 27],
  ['Hebrews', 8, 1, 13], ['Hebrews', 9, 1, 15], ['Hebrews', 9, 22, 28], ['Hebrews', 10, 1, 25], ['Hebrews', 13, 15, 16], ['1 Peter', 2, 4, 5],
  ['1 Peter', 2, 9, 9], ['1 John', 2, 1, 2], ['Revelation', 21, 3, 3], ['Revelation', 21, 22, 22],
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
