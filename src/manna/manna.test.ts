import fs from 'fs';
import path from 'path';
import cues from '../data/story.manna.cues.json';
import { misquoted, missing, versesIn } from '../learning/citations';
import { line, lines, QUESTIONS } from './talk';
test('every line has a recording and real references, and quotes nothing wrongly', () => lines.forEach(l => { expect(fs.existsSync(path.join(__dirname, '../../public/audio/manna', `${l.id}.mp3`))).toBe(true); expect((cues as Record<string, unknown>)[l.id]).toBeDefined(); l.references?.forEach(r => { expect(versesIn(r).length).toBeGreaterThan(0); expect(missing(versesIn(r))).toEqual([]); }); expect(misquoted(l.text, (l.references || []).flatMap(r => versesIn(r)))).toEqual([]); }));
test('the questions exist, and the place is before Sinai', () => { QUESTIONS.forEach(q => expect(line(q).question).toBeTruthy()); expect(line('q_where').text).toMatch(/not come to the mountain yet/); expect(line('q_real').text).toMatch(/made up/); });
