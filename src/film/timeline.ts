import film from './manna.json';
import cues from '../data/story.manna.cues.json';
import { line, NAME } from '../manna/talk';
import type { Cues } from '../people/voices';

export { film };
export function stamp(t: number) {
  return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
}
export const dialogue = film.dialogue.map(([start, key]) => {
  const at = Number(start), l = line(String(key)), track = (cues as unknown as Cues)[l.id];
  const end = at + track.seconds;
  // Avoid covering the actors with long paragraphs on a portrait screen.
  const words = l.text.split(' '), count = Math.ceil(words.length / 14);
  const chunks = Array.from({ length: count }, (_, i) =>
    words.slice(Math.floor(i * words.length / count), Math.floor((i + 1) * words.length / count)).join(' '));
  return { at, end, ...l, track, chunks };
});
export const titles = film.titles.map(([from, to, copy, ref]) =>
  ({ at: Number(from), end: Number(to), text: String(copy), reference: String(ref) }));
export const activeLine = (t: number) => dialogue.find(l => t >= l.at && t < l.end);
export function frame(t: number) {
  const section = film.sequence.reduce((a, b) => t >= b.at ? b : a);
  const title = titles.find(v => t >= v.at && t < v.end);
  const l = activeLine(t);
  const caption = l && l.chunks[Math.floor((t - l.at) * l.chunks.length / (l.end - l.at))];
  return { section, title, caption, speaker: l && NAME[l.who] };
}
