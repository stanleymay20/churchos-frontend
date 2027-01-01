import { alternative, variant } from '../bible/catalog';
export type Index = Record<string, Record<string, string>>;
export type Reading = { reference: string; text: string };
let request: Promise<Index> | undefined;
export function getIndex(): Promise<Index> {
  if (!request) request = fetch('/reading-web-1.json').then(async response => {
    if (!response.ok) throw Error('Could not read the text');
    const data = await response.json();
    if (Object.keys(data).length !== 66 || !data.Exodus?.['16:1']) throw Error('Reading data unavailable');
    return data;
  }).catch(error => { request = undefined; throw error; });
  return request;
}
const ref = /^(?:read\s+|show\s+|what does\s+)?([123]?\s*[a-z ]+?)\s*(\d{1,3}):(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?(?:\s+say)?[?.!]*$/i;
export const isReference = (text: string) => ref.test(text.trim());
const clean = (name: string) => name.toLowerCase().replace(/ /g, '').replace(/^psalm$/, 'psalms').replace(/^songofsongs$/, 'songofsolomon');
export function lookup(index: Index, input: string): Reading[] {
  const match = input.trim().match(ref);
  if (match) {
    const [, name, chapter, first, last] = match;
    const book = Object.keys(index).find(k => clean(k) === clean(name));
    const a = Number(first), b = Number(last || first);
    if (!book || b < a || b-a >= 30) return [];
    const result = [];
    for (let n = a; n <= b; n++) {
      const key = Number(chapter) + ':' + n, reference = book + ' ' + key;
      const text = index[book][key], alias = alternative(reference), note = variant(reference);
      if (text) result.push({reference, text});
      else if (alias && index.Romans['14:'+alias]) result.push({reference,text:'Alternate numbering. See Romans 14:'+alias+' in this edition. '+index.Romans['14:'+alias]});
      else if (note && key in index[book]) result.push({reference,text:'Manuscript variant from the World English Bible Updated footnote. '+note.reading});
      else return [];
    }
    return result;
  }
  if (input.includes(':')) return [];
  const ignore = new Set('what when who which why how there where does will from give with they some have then that this these about into were shall would should could please tell said your their them bible verse verses says biblical'.split(' '));
  const terms = Array.from(new Set(input.toLowerCase().match(/[a-z]{3,}/g) || [])).filter(t => !ignore.has(t));
  if (!terms.length || terms.length > 8) return [];
  const words = terms.map(term => new RegExp('\\b' + term + '\\b', 'i'));
  const found: Reading[] = [];
  for (const [book, rows] of Object.entries(index)) {
    for (const [key, text] of Object.entries(rows)) {
      if (words.every(re => re.test(text))) found.push({ reference: book + ' ' + key, text });
      if (found.length === 5) return found;
    }
  }
  return found;
}
