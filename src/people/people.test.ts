import { cadence, stride, swing } from './gait';
import { Ground } from './ground';
import { Mind, wait } from './mind';
import { blockedAt, BENCH, LOOM, SPIN, STORE } from '../story/workshop';

test('the standing foot stays put while the body passes over it', () => {
  const leg = 0.84; [0.5, 0.9, 1.15, 1.4].forEach(speed => {
    const rate = speed * cadence(speed, leg), foot = (t: number) => { const s = stride(t * rate, speed, leg), a = -s.thigh[0], b = -(s.thigh[0] + s.shin[0]); return speed * t + leg / 2 * (Math.sin(a) + Math.sin(b)); };
    const time = Math.PI / rate, places = Array.from({ length: 21 }, (_, i) => foot(time * (0.02 + 0.94 * i / 20))); expect(Math.max(...places) - Math.min(...places)).toBeLessThan(0.05); // metres of slip in a whole step
  });
});
test('knees bend only the right way, and a person at rest stands straight', () => { for (let p = 0; p < 12.6; p += 0.1) stride(p, 1.2, 0.84).shin.forEach(k => { expect(k).toBeGreaterThanOrEqual(-1e-6); expect(k).toBeLessThan(1.5); }); expect(swing(0)).toBe(0); expect(Math.abs(stride(1, 0, 0.84).thigh[0])).toBeLessThan(1e-6); });
test('paths go round things, or stop as near as they can', () => {
  const g = new Ground(0, 0, 10, 10, 0.25, (x, z) => x > 4.5 && x < 5.5 && z < 8); const p = g.path([1, 1], [9, 1])!; expect(p.length).toBeGreaterThan(1); let from: [number, number] = [1, 1]; p.forEach(q => { expect(g.clear(from, q)).toBe(true); from = q; }); expect(Math.max(...p.map(q => q[1]))).toBeGreaterThan(7.9);
  const shut = new Ground(0, 0, 10, 10, 0.25, x => x > 4.5 && x < 5.5); expect(shut.path([1, 1], [9, 1])).toBeNull();
  expect(g.path([1, 9], [9, 9], [5, 9, 0.9])).not.toEqual([[9, 9]]); // someone standing in the way
});
test('everyone in the workshop can reach their work', () => { const g = new Ground(-32, -30, 44, 30, 0.25, blockedAt); ([[SPIN.x, SPIN.z], [BENCH.x, BENCH.z + 1.05], [LOOM.x + 1.05, LOOM.z + 0.7], [STORE.x + 1.8, STORE.z], [15.4, 0.9]] as [number, number][]).forEach(b => { expect(g.free(...b)).toBe(true); expect(g.path([9.6, 4.4], b)).not.toBeNull(); }); });
test('an interruption is laid on top, and the routine carries on where it stopped', () => {
  const did: string[] = [], person = { stop: () => undefined } as never; const m = new Mind(person, function* () { did.push('spin'); yield wait(1); did.push('weave'); yield wait(1); did.push('end'); }); m.update(0.5); m.interrupt((function* () { did.push('hello'); yield wait(3); })()); m.update(2); expect(m.busy).toBe(true); expect(did).toEqual(['spin', 'hello']); m.update(1.1); expect(m.busy).toBe(false); m.update(0.6); expect(did).toEqual(['spin', 'hello', 'weave']);
});
