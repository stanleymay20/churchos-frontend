import scripture from '../data/scripture.web.json';

const verses = scripture.verses as Record<string, string>, BOOKS = [...new Set(Object.keys(verses).map(k => k.replace(/ \d+:\d+$/, '')))];
const plain = (s: string) => s.toLowerCase().replace(/[“”‘’"',.;:!?()]/g, '').replace(/\s+/g, ' ').trim();
/** Every verse named in a piece of text: "Exodus 27:13-16", "Exodus 28:12, 29", or a bare "10:3" after a book has been named. */
export const versesIn = (text: string, book?: string): string[] => {
  const out: string[] = []; let last = book, chapter = '';
  const re = new RegExp(`(?:(${[...BOOKS, 'Psalm'].join('|')}) )?(\\d+):(\\d+)(?:-(\\d+))?((?:, \\d+(?:-\\d+)?(?!:|\\d))*)`, 'g');
  for (const m of text.matchAll(re)) { last = (m[1] === 'Psalm' ? 'Psalms' : m[1]) || last; chapter = m[2]; if (!last) continue; const add = (a: number, b: number) => { for (let v = a; v <= b; v++) out.push(`${last} ${chapter}:${v}`); }; add(+m[3], +(m[4] || m[3])); (m[5] || '').split(', ').filter(Boolean).forEach(x => { const [a, b] = x.split('-').map(Number); add(a, b || a); }); }
  return out;
};
/** Quotations that are not in the verses cited beside them. Being elsewhere in the Bible does not count. */
export const misquoted = (text: string, cited: string[]): string[] => {
  const held = plain(cited.map(v => verses[v] || '').join(' ')); return [...text.matchAll(/“([^”]+)”/g)].map(m => m[1]).filter(q => !held.includes(plain(q)));
};
export const missing = (cited: string[]) => cited.filter(v => !verses[v]);
