import { missing, versesIn } from '../learning/citations';
import { sinai } from '../data/events.sinai';
import { line } from './story';
import { Director, random, STATES } from './events';
const fresh = (seed = 1) => { const d = new Director(sinai, seed); d.tick(200); return d; };
test('every event is complete, honest about what is invented, and rests on verses we hold', () => sinai.forEach(e => {
  expect(e.question.endsWith('?')).toBe(true); expect(e.fiction).toMatch(/invented|storytelling/i); expect(e.routes.length).toBeGreaterThan(1); expect(e.actions.length).toBeGreaterThan(1); [e.cue.see, e.cue.hear, e.access, e.interrupted, e.resolution, e.learn].forEach(x => expect(x).toBeTruthy());
  e.references.forEach(r => { expect(versesIn(r).length).toBeGreaterThan(0); expect(missing(versesIn(r))).toEqual([]); }); Object.keys(e.signs).forEach(s => expect(STATES).toContain(s));
  Object.values(e.signs).flat().filter(x => x.startsWith('says ')).forEach(x => { const [who, id] = x.slice(5).split(': '); expect([x, line(id).who]).toEqual([x, who]); });
}));
test('the refused gift goes from cue to answer', () => { const d = fresh(), at = (f: string) => { d.tell(f); return d.state('refused'); };
  expect(d.state('refused')).toBe('AVAILABLE'); expect(at('the older woman is turned away')).toBe('ANTICIPATION'); expect(at('says guide: intro')).toBe('INVITATION'); expect(at('visitor offers scarlet to weaver')).toBe('ENGAGEMENT'); expect(at('visitor finds the store')).toBe('DISCOVERY'); expect(at('says guide: explain')).toBe('RESOLUTION'); expect(at('opens reflection')).toBe('COMPLETED'); });
test('finding the answer early, or missing the opening, still works', () => { const d = fresh(); d.tell('visitor finds the store'); expect(d.state('refused')).toBe('DISCOVERY'); d.tell('says weaver: another'); expect(d.state('refused')).toBe('DISCOVERY');
  const e = fresh(); e.tell('says herald: cry'); expect(e.state('refused')).toBe('DISCOVERY'); });
test('nothing is finished before it is answered, and a broken-off line loses nothing', () => { const d = fresh(); d.tell('says guide: building'); d.tell('opens reflection'); expect(d.state('refused')).not.toBe('COMPLETED'); d.tell('says guide: explain'); d.tell('interrupted explain'); expect(d.state('refused')).toBe('RESOLUTION'); expect(d.cut).toEqual(['explain']); });
test('one thing at a time: the goat waits until the opening has moved on', () => { const d = fresh(); d.tell('says weaver: another'); expect(d.mayBegin('goat')).toBe(false); d.tick(241); expect(d.mayBegin('goat')).toBe(true); const e = fresh(); e.tell('says weaver: another'); e.tell('says guide: intro'); expect(e.mayBegin('goat')).toBe(true); d.tell('a goat leaves the herd'); expect(d.mayBegin('goat')).toBe(false); });
test('the same seed gives the same morning, another seed another one', () => { const draw = (s: number) => { const r = random(s); return [r(), r(), r()]; }; expect(draw(7)).toEqual(draw(7)); expect(draw(7)).not.toEqual(draw(8));
  const begins = (s: number) => { const d = new Director(sinai, s); let t = 0; while (d.state('goat') === 'DORMANT') d.tick(t += 0.5); return t; }; expect(begins(3)).toBe(begins(3)); const all = Array.from({ length: 30 }, (_, i) => begins(i)); expect(Math.min(...all)).toBeGreaterThanOrEqual(52); expect(Math.max(...all)).toBeLessThanOrEqual(75); expect(new Set(all).size).toBeGreaterThan(8); });
