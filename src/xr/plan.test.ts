import { tabernacle } from '../learning/tabernacle';
import { ALTAR, ARK, canWalk, COURT, INCENSE, LAMPSTAND, TABLE, TENT, VEIL_X } from './plan';

test('measurements are the ones Exodus gives', () => {
  expect(COURT).toEqual({ length: 100, width: 50, height: 5, gate: 20 });
  expect([ALTAR.size, ALTAR.height]).toEqual([5, 3]);
  expect([ARK.length, ARK.width, ARK.height]).toEqual([2.5, 1.5, 1.5]);
  expect([TABLE.length, TABLE.width, TABLE.height]).toEqual([2, 1, 1.5]);
  expect([INCENSE.size, INCENSE.height]).toEqual([1, 2]);
  expect([TENT.length, TENT.height]).toEqual([20 * 1.5, 10]);
});
test('furnishings stand where Exodus 40 puts them', () => {
  expect(TABLE.z).toBeLessThan(0); expect(LAMPSTAND.z).toBeGreaterThan(0); // north, south
  expect(INCENSE.x).toBeGreaterThan(VEIL_X); expect(ARK.x).toBeLessThan(VEIL_X);
});
test('visitors use the gate and the door, not the walls', () => {
  expect(canWalk(51, 0, 49, 0)).toBe(true);
  expect(canWalk(51, 20, 49, 20)).toBe(false);
  expect(canWalk(0, 23, 0, 26)).toBe(false);
  expect(canWalk(-20, 7, -20, 4)).toBe(false);
  expect(canWalk(-9.5, 0, -10.5, 0)).toBe(true);
  expect(canWalk(24, 5, 22, 0)).toBe(false);
  tabernacle.stations.forEach(s => expect(canWalk(s.stand[0], s.stand[1], s.stand[0], s.stand[1])).toBe(true));
});
