import data from './scripture.web.json';

const verses = data.verses as Record<string, string>;
export const TRANSLATION = data.translation;

/** "Exodus 25:8" or "Exodus 25:8-9". Throws on a verse we do not hold: a missing
 *  quotation must fail a test, never be filled in with something plausible. */
export const passage = (reference: string): { verse: number; text: string }[] => {
  const match = /^(.+) (\d+):(\d+)(?:-(\d+))?$/.exec(reference);
  if (!match) throw new Error(`Unreadable reference: ${reference}`);
  const [, book, chapter, first, last] = match;
  const rows = [];
  for (let v = Number(first); v <= Number(last || first); v++) {
    const text = verses[`${book} ${chapter}:${v}`];
    if (!text) throw new Error(`Verse not held: ${book} ${chapter}:${v}`);
    rows.push({ verse: v, text });
  }
  return rows;
};
export const plainText = (reference: string) => passage(reference).map(v => v.text).join(' ');
