import fs from 'fs';
import path from 'path';
import cues from '../data/guide.cues.json';
import lines from '../data/guide.tabernacle.json';

jest.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({ GLTFLoader: class {} }));
const { MOUTH, shapeAt } = require('./guide') as typeof import('./guide');

test('the mouth shape follows the recording', () => {
  const track: [number, string][] = [[0, 'X'], [0.2, 'B'], [0.5, 'D']];
  expect([-1, 0, 0.19, 0.2, 0.49, 9].map(t => shapeAt(track, t))).toEqual(['X', 'X', 'X', 'B', 'B', 'D']);
});
test('every written answer has its recording and known mouth shapes', () => {
  (lines as { id: string }[]).forEach(({ id }) => {
    const c = (cues as unknown as Record<string, { seconds: number; cues: [number, string][] }>)[id];
    expect(c.seconds).toBeGreaterThan(2); c.cues.forEach(([, s]) => expect(MOUTH[s]).toBeDefined());
    expect(fs.existsSync(path.join(__dirname, '../../public/audio/guide', `${id}.mp3`))).toBe(true);
  });
});
