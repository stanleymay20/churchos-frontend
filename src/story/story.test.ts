import { plainText } from '../data/scripture';
import { character, characters } from './characters';
import { answer, fresh, greet, line, lines, NAME, note, offer, seeStore, suggest } from './story';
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
test('an offering is refused every time, whatever was explained first, and no intention is assumed', () => {
  (['weaver', 'smith'] as const).forEach(who => (['blue', 'purple', 'scarlet'] as const).forEach(id => { const m = fresh(); note(m, 'explain'); for (let i = 0; i < 5; i++) offer(m, who, id).forEach(l => expect(['decline', 'decline2', 'still', 's_no']).toContain(l)); }));
  const m = fresh(); offer(m, 'weaver', 'scarlet'); expect(offer(m, 'weaver', 'scarlet')).toEqual(['still', 'decline2']); note(m, 'explain'); expect(offer(m, 'weaver', 'scarlet')).toEqual(['still']); expect(lines.some(l => l.id === 'gift' || /gift from you/i.test(l.text))).toBe(false);
});
test('the guide never says the invented woman made the gate, or how long the work took', () => { expect(line('look').text).toBe('Do you recognise the colours from the workshop? Look at the gate.'); lines.forEach(l => expect(l.text).not.toMatch(/\bher thread\b|months later|some months/i)); });
test('typed questions find the written answer, or an honest "I do not know"', () => {
  const m = fresh(); ([['What are you doing?', 'weaver', 'spinning'], ['Why are you refusing the materials?', 'weaver', 'explain'], ['Who instructed you?', 'weaver', 'told'], ['What are these colours for?', 'weaver', 'colours'], ['What happened next?', 'guide', 'next'], ['Where is that written?', 'guide', 'written'], ['Why was the sanctuary necessary?', 'guide', 'building'], ['Is this real or invented?', 'guide', 'q_true'], ['How far is the moon?', 'guide', 'q_unknown'], ['Is God telling me to sell my house?', 'guide', 'q_unknown']] as const).forEach(([q, who, id]) => expect([q, answer(m, who, q)]).toEqual([q, id]));
});
test('no more than three suggestions, and never one already heard', () => { const m = fresh(); (['guide', 'weaver', 'smith'] as const).forEach(w => expect(suggest(m, w).length).toBeLessThanOrEqual(3)); note(m, 'cord'); expect(suggest(m, 'guide').some(l => l.id === 'cord')).toBe(false); });
test('a thing is only ever in one place', () => { const t = new Things(); t.add('scarlet', 'Thread', [1, 2, 3]); expect(() => t.add('scarlet', 'x', [0, 0, 0])).toThrow(); expect(t.take('scarlet', 'visitor')).toBe(true); expect(t.take('scarlet', 'weaver')).toBe(false); expect(t.give('scarlet', 'visitor', 'weaver')).toBe(true); expect(t.heldBy('visitor')).toBeNull(); t.put('scarlet'); expect(t.get('scarlet').at).toEqual([1, 2, 3]); t.take('scarlet', 'visitor'); t.reset(); expect(t.get('scarlet').holder).toBeNull(); });

test('everyone in the workshop has a work, a wish, and ties to the others, and none is named as biblical', () => {
  expect(characters.map(c => c.who).sort()).toEqual(['elder', 'guide', 'smith', 'weaver']);
  characters.forEach(c => { expect(c.wants && c.day && c.temper).toBeTruthy(); expect(c.ties.length).toBeGreaterThan(0); c.ties.forEach(t => { expect(t.to).not.toBe(c.who); expect(character(t.to)).toBeDefined(); }); expect(NAME[c.who]).toContain(c.name); });
  expect(line('cry').text.replace('!', '.')).toBe(plainText('Exodus 36:6').match(/“(.+?)”/)?.[1]); // the herald says the verse and nothing else
});
test('wood is taken by the metalworker only, and questions follow what has happened', () => {
  const m = fresh(); expect(offer(m, 'smith', 'wood')).toEqual(['s_thanks']); expect(offer(m, 'smith', 'scarlet')).toEqual([]); expect(suggest(m, 'smith')[0].id).toBe('s_help'); m.fed = true; expect(suggest(m, 'smith').map(l => l.id)).not.toContain('s_help');
  expect(answer(m, 'weaver', 'what is your name')).toBe('w_name'); expect(answer(m, 'smith', 'can I help you')).toBe('s_help');
});
