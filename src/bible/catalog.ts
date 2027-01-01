import books from './books.json';
import variants from './variants.json';
export { books };
export type Book = typeof books[number];
export type Chapter = { heading: Record<number,string>; verses:string[] };
export const slug = (book:Book) => book.title.toLowerCase().replace(/ /g,'-');
export const url = (book:Book, chapter:number, verse?:number) =>
  '/bible/'+slug(book)+'/'+chapter+(verse ? '/'+verse : '');
export const total = (book:Book, chapter:number) => book.id==='ROM' && chapter===16 ? 27 : book.counts[chapter-1];
export function adjacent(book:Book,c:number,step:1|-1) {
  const b = book.counts[c+step-1] ? book : books[books.indexOf(book)+step];
  if (!b) return;
  const n = book===b ? c+step : step===1 ? 1 : b.counts.length;
  return {name:b.title+' '+n, to:url(b,n)};
}
export function resolve(q:string) {
  const m = /^([1-3]?\s*[a-z ]+?)(?:\s*(\d{1,3})(?:\s*:\s*(\d{1,3}))?)?$/i.exec(q.trim());
  if (!m) return;
  const name = m[1].toLowerCase().replace(/ /g,'').replace(/^psalm$/,'psalms').replace(/^songofsongs$/,'songofsolomon');
  const book = books.find(b=>b.title.toLowerCase().replace(/ /g,'')===name || b.id.toLowerCase()===name);
  const c = Number(m[2] ?? 1), v = Number(m[3] ?? 1);
  if (!book || !book.counts[c-1] || !v || v>total(book,c)) return;
  return url(book,c,m[3]?v:undefined);
}
export function variant(ref:string) {
  return (variants as Record<string,{reading:string;url:string}>)[ref];
}
export function alternative(ref:string) {
  const v = /^Romans 16:(25|26|27)$/.exec(ref);
  return v ? Number(v[1])-1 : undefined;
}
export async function fetchBook(book:Book, signal:AbortSignal):Promise<Chapter[]> {
  const r = await fetch('/chapters/'+book.id+'.json',{signal});
  if (!r.ok) throw Error('Book unavailable');
  const result = await r.json();
  if (result.title!==book.title || result.chapters?.length!==book.counts.length ||
    book.counts.some((n,i)=>result.chapters[i].verses.length!==n)) throw Error('Unexpected chapter contents');
  return result.chapters;
}
