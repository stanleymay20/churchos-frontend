import { current, erase, finish, get, hasOld, keepAs, open, profiles, put } from './private';
import { load, save } from './memory';
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
test('one person never sees another person’s progress', () => {
  save([{ reference: 'a', step: 3, due: 9 }]); const ama = keepAs('Ama')!; expect(current()?.name).toBe('Ama'); expect(load(['a'])[0].step).toBe(3);
  finish(); expect(current()).toBeNull(); expect(load(['a'])[0].step).toBe(0); save([{ reference: 'a', step: 1, due: 1 }]); expect(sessionStorage.length).toBeGreaterThan(0);
  open(ama.id); expect(load(['a'])[0].step).toBe(3); erase(); expect(profiles()).toEqual([]); expect(load(['a'])[0].step).toBe(0); expect(JSON.stringify({ ...localStorage })).not.toContain('"step":3');
});
test('a new tab starts as a guest even when names are kept', () => { put('review', { x: 1 }); keepAs('Ama'); sessionStorage.clear(); expect(current()).toBeNull(); expect(get('review', null)).toBeNull(); });
test('old unnamed progress is reported but never shown', () => { localStorage.setItem('churchos.memory.v1', '[{"reference":"a","step":5,"due":1}]'); expect(hasOld()).toBe(true); expect(load(['a'])[0].step).toBe(0); });
