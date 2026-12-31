import { evidence, forThing, KIND, sources } from './evidence';
import { missing, versesIn } from '../learning/citations';
test('the first three objects are covered, each separating Scripture from comparison, reasoning and art', () => {
  ['scarlet', 'spindle', 'gate'].forEach(id => { const kinds = forThing(id)!.points.map(p => p.kind); ['scripture', 'inference', 'artistic'].forEach(k => expect(kinds).toContain(k)); });
  expect(forThing('gate')!.points.some(p => p.kind === 'theological')).toBe(true); expect(Object.keys(KIND)).toHaveLength(7);
});
test('every claim can be followed up', () => evidence.forEach(e => { expect(e.review).toBe('not reviewed by a specialist'); expect(e.licence).toBeTruthy(); e.points.forEach(p => {
  if (p.kind === 'scripture' || p.kind === 'theological') expect(p.references?.length).toBeGreaterThan(0);
  if (p.kind === 'comparative') expect(sources[p.source!].link).toMatch(/^https:/);
  p.references?.forEach(r => { expect(versesIn(r).length).toBeGreaterThan(0); expect(missing(versesIn(r))).toEqual([]); }); }); }));
test('no find is said to come from the tabernacle, and the flat looms are not used to support the upright one', () => {
  evidence.forEach(e => e.points.filter(p => p.source).forEach(p => expect(p.text).not.toMatch(/belonged to|from the tabernacle|proves/i)));
  expect(forThing('loom')!.points.find(p => p.source === 'meketre')!.text).toMatch(/do not support/);
});
