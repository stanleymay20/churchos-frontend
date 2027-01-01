import { adjacent, books, resolve, url, variant, alternative } from './catalog';
import { filmEntry, lessons, timeParam } from './manna';
import { plainText } from '../data/scripture';

test('every canonical chapter and numbered verse has a stable address in both directions',()=>{
  let chapters=0, entries=0;
  expect(books).toHaveLength(66);
  for(const book of books) for(let c=1;c<=book.counts.length;c++) {
    chapters++;
    const next=adjacent(book,c,1), prev=adjacent(book,c,-1);
    expect(prev?.to).toBe(chapters===1?undefined:resolve(prev!.name));
    expect(next?.to).toBe(chapters===1189?undefined:resolve(next!.name));
    for(let n=1;n<=book.counts[c-1];n++) {
      entries++;
      const ref=book.title+' '+c+':'+n;
      if(resolve(ref)!==url(book,c,n)) throw Error('Cannot reach '+ref);
    }
  }
  expect(chapters).toBe(1189);
  expect(entries).toBe(31103);
});
test('alternate readings and numbering stay outside the main text',()=>{
  for(const ref of ['Acts 8:37','Acts 15:34','Acts 24:7','Luke 17:36']) {
    expect(variant(ref).url).toMatch(/^https:\/\/ebible\.org\/engwebp\//);
    expect(variant(ref).reading).toBeTruthy();
  }
  expect(alternative('Romans 16:27')).toBe(26);
  expect(resolve('Romans 16:27')).toBe('/bible/romans/16/27');
  expect(resolve('Psalm 119:176')).toBe('/bible/psalms/119/176');
  expect(resolve('Song of Songs 1:1')).toBe('/bible/song-of-solomon/1/1');
  for(const bad of ['Matthew 29','Jude 1:0','Genesis 0','Revelation 22:22','Romans 16:28','Jude 1:26']) expect(resolve(bad)).toBeUndefined();
});
test('Exodus study and film links have verified passages and bounded cues',()=>{
  for (const l of lessons) {
    expect(plainText(l.reading)).toBeTruthy();
    if(l.compare) expect(plainText(l.compare)).toBeTruthy();
    expect(l.options[l.correct]).toBeTruthy();
  }
  for(let n=1;n<=36;n++) expect(timeParam(String(filmEntry(n)))).toBeDefined();
  expect(timeParam('158')).toBeUndefined();
  expect(timeParam('-1')).toBeUndefined();
  expect(filmEntry(13)).toBe(15.5);
});

test('all daybreak and evening cues return a time in the film',()=>{
  expect(filmEntry(13)).toBeLessThan(filmEntry(14));
  expect(filmEntry(32)).toBe(146);
  expect(filmEntry(36)).toBe(152);
});
