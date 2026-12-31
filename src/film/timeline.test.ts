import { existsSync } from 'fs';
import { join } from 'path';
import { dialogue, film, frame, stamp, titles } from './timeline';
import { passage } from '../data/scripture';

test('the film has a seekable soundtrack, non-overlapping lines and complete captions', () => {
  expect(existsSync(join(__dirname, '../../public/audio/manna-film.mp3'))).toBe(true);
  expect(stamp(film.duration)).toBe('2:38');
  dialogue.forEach((l, i) => {
    expect(l.end).toBeLessThanOrEqual(dialogue[i + 1]?.at ?? film.duration);
    expect(l.chunks.join(' ')).toBe(l.text);
    expect(frame(l.at + 0.01).caption).toBe(l.chunks[0]);
    expect(frame(l.end - 0.01).caption).toBe(l.chunks[l.chunks.length - 1]);
    expect(titles.some(title => title.at < l.end && title.end > l.at)).toBe(false);
  });
});

test('each section and summary has a valid passage and the reader holds the full chapter', () => {
  expect(passage(film.reference)).toHaveLength(36);
  for (const {reference} of [...film.sequence, ...titles]) if (reference) expect(passage(reference).length).toBeGreaterThan(0);
  expect(frame(126).section.title).toBe('A day of rest');
  expect(frame(84).caption).toBe('What is that smell?');
  expect(frame(154).title?.reference).toBe('Exodus 16:35');
  expect(frame(0).section).toBe(film.sequence[0]);
});
