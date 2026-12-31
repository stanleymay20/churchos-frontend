// Optional verse lookup is fetched only on demand. Build from the same
// pinned edition as the lesson excerpts, without committing a second copy.
const fs = require('fs'), path = require('path');
const dir = path.join(path.dirname(require.resolve('world-english-bible/package.json')), 'json');
const index = {};
const labels = { songofsolomon: 'Song of Solomon' };
for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
  const name = file.slice(0, -5);
  const title = labels[name] || name.replace(/^(\d?)([a-z])/, (_, number, first) => (number ? number + ' ' : '') + first.toUpperCase());
  const book = index[title] = {};
  for (const {chapterNumber: c, verseNumber: v, value} of JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))) {
    if (!c || !v || !value) continue;
    const id = c + ':' + v;
    book[id] = (book[id] || '') + value;
  }
  for (const id of Object.keys(book)) book[id] = book[id].replace(/\s+/g, ' ').trim();
  if (!book['1:1']) throw Error('Missing opening verse for ' + title);
}
if (Object.keys(index).length !== 66) throw Error('Unexpected book count');
const {verses} = require('../src/data/scripture.web.json');
for (const [ref, text] of Object.entries(verses)) {
  const at = ref.lastIndexOf(' ');
  if (index[ref.slice(0, at)][ref.slice(at+1)] !== text) throw Error('Reading mismatch at ' + ref);
}
fs.writeFileSync(path.join(__dirname, '../public/reading-web-1.json'), JSON.stringify(index));
console.log('Prepared local lookup for 66 books. All lesson excerpts match.');
