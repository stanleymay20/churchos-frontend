import guide from '../data/guide.tabernacle.json';
import story from '../data/story.morning.json';
import { missing, misquoted, versesIn } from './citations';
import { activities } from './activities';
import { studies } from './studies';
import { tabernacle } from './tabernacle';

/** Every string in a piece of teaching, with the verses cited beside it. */
const pieces = (x: unknown, book?: string, near: string[] = []): { text: string; cited: string[] }[] => {
  if (typeof x === 'string') return [{ text: x, cited: [...near, ...versesIn(x, book)] }];
  if (Array.isArray(x)) return x.flatMap(y => pieces(y, book, near));
  if (x && typeof x === 'object') { const o = x as Record<string, unknown>, own = [o.reference, ...(Array.isArray(o.references) ? o.references : [])].filter(r => typeof r === 'string').flatMap(r => versesIn(r as string)); return Object.values(o).flatMap(y => pieces(y, book, own.length ? own : near)); }
  return [];
};
const NOT_SCRIPTURE = ['“scapegoat”', '“the goat that goes away”', '“tabernacle”', '“What this is based on”', '“let us”'];
const all = [...pieces(tabernacle), ...studies.flatMap(s => pieces(s, s.id === 'hebrews' ? 'Hebrews' : s.id === 'atonement' ? 'Leviticus' : 'Exodus')), ...pieces(guide), ...pieces(story), ...pieces(activities)];

test('every quotation is in the verse cited beside it, not just somewhere in the Bible', () => {
  const bad = all.flatMap(({ text, cited }) => misquoted(NOT_SCRIPTURE.reduce((t, q) => t.replace(q, ''), text), cited).map(q => `${q} | ${text.slice(0, 90)}`));
  expect(bad).toEqual([]);
});
test('a true quotation with the wrong reference is caught', () => {
  expect(misquoted('“that I may dwell among them”', versesIn('Exodus 25:8'))).toEqual([]);
  expect(misquoted('“that I may dwell among them”', versesIn('Exodus 25:9'))).toHaveLength(1);
  expect(misquoted('“that I may dwell among them”', [])).toHaveLength(1);
});
test('references are read properly and every cited verse is held', () => {
  expect(versesIn('Exodus 28:12, 29')).toEqual(['Exodus 28:12', 'Exodus 28:29']); expect(versesIn('see 10:3-4', 'Hebrews')).toEqual(['Hebrews 10:3', 'Hebrews 10:4']); expect(versesIn('Leviticus 16:8-9, 15')).toEqual(['Leviticus 16:8', 'Leviticus 16:9', 'Leviticus 16:15']);
  expect([...new Set(missing(all.flatMap(p => p.cited)))]).toEqual([]);
});
test('the script spoken in the episode quotes Scripture word for word where it claims to', () => {
  const say = (id: string) => (story as { id: string; text: string; references?: string[] }[]).find(l => l.id === id)!;
  (['cry', 'reading'] as const).forEach(id => { const l = say(id); expect(misquoted(`“${l.text}”`, l.references!.flatMap(r => versesIn(r)))).toEqual([]); });
});
