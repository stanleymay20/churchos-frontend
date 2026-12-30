import { answer, fresh, greet, line, lines, note, offer, seeStore, suggest } from './story';
import { Things } from './things';
import cues from '../data/story.cues.json';
import fs from 'fs';
import path from 'path';

test('every line has a recording, and every teaching line says where it comes from', () => { lines.forEach(l => { expect(fs.existsSync(path.join(__dirname, '../../public/audio/morning', `${l.id}.mp3`))).toBe(true); expect((cues as Record<string, unknown>)[l.id]).toBeDefined(); }); ['explain', 'told', 'colours', 'reveal', 'building', 'written', 'next', 'q_leads', 'q_give', 'q_jesus', 'reading'].forEach(id => expect(line(id).references?.length).toBeGreaterThan(0)); });
test('any order works: the store first, or the craftswoman first', () => {
  const a = fresh(); expect(seeStore(a, false)).toBe('found'); expect(seeStore(a, false)).toBeNull(); expect(greet(a, 'weaver', { behind: false, awayFor: 0 })).toBe('w_hello'); expect(offer(a, 'weaver', 'scarlet')).toEqual(['decline']);
  const b = fresh(); expect(greet(b, 'weaver', { behind: true, awayFor: 0 })).toBe('w_behind'); expect(offer(b, 'weaver', 'scarlet')).toEqual(['decline', 'decline2']); expect(seeStore(b, true)).toBeNull();
});
test('they remember: no second welcome, but they notice you coming back', () => { const m = fresh(); greet(m, 'weaver', { behind: false, awayFor: 0 }); expect(greet(m, 'weaver', { behind: false, awayFor: 3 })).toBeNull(); expect(greet(m, 'weaver', { behind: false, awayFor: 40 })).toBe('w_back'); });
test('a gift for the sanctuary is always refused; only a personal gift is accepted, and only once', () => { const m = fresh(); expect(offer(m, 'weaver', 'scarlet')[0]).toBe('decline'); expect(offer(m, 'weaver', 'scarlet')).toEqual(['decline2']); note(m, 'explain'); expect(offer(m, 'weaver', 'scarlet')).toEqual(['gift']); m.gifted = true; expect(offer(m, 'weaver', 'scarlet')).toEqual(['decline2']); });
test('typed questions find the written answer, or an honest "I do not know"', () => {
  const m = fresh(); ([['What are you doing?', 'weaver', 'spinning'], ['Why are you refusing the materials?', 'weaver', 'explain'], ['Who instructed you?', 'weaver', 'told'], ['What are these colours for?', 'weaver', 'colours'], ['What happened next?', 'guide', 'next'], ['Where is that written?', 'guide', 'written'], ['Why was the sanctuary necessary?', 'guide', 'building'], ['Is this real or invented?', 'guide', 'q_true'], ['How far is the moon?', 'guide', 'q_unknown'], ['Is God telling me to sell my house?', 'guide', 'q_unknown']] as const).forEach(([q, who, id]) => expect([q, answer(m, who, q)]).toEqual([q, id]));
});
test('no more than three suggestions, and never one already heard', () => { const m = fresh(); (['guide', 'weaver', 'smith'] as const).forEach(w => expect(suggest(m, w).length).toBeLessThanOrEqual(3)); note(m, 'cord'); expect(suggest(m, 'guide').some(l => l.id === 'cord')).toBe(false); });
test('a thing is only ever in one place', () => { const t = new Things(); t.add('scarlet', 'Thread', [1, 2, 3]); expect(() => t.add('scarlet', 'x', [0, 0, 0])).toThrow(); expect(t.take('scarlet', 'visitor')).toBe(true); expect(t.take('scarlet', 'weaver')).toBe(false); expect(t.give('scarlet', 'visitor', 'weaver')).toBe(true); expect(t.heldBy('visitor')).toBeNull(); t.put('scarlet'); expect(t.get('scarlet').at).toEqual([1, 2, 3]); t.take('scarlet', 'visitor'); t.reset(); expect(t.get('scarlet').holder).toBeNull(); });
