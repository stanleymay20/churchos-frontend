/** The tabernacle's plan in cubits. x runs east, z runs south, y runs up; the centre of
 *  the court is 0,0. Values with a reference are stated in Exodus. The rest are marked. */
export const CUBIT = 0.45; // metres; ancient cubits varied (about 0.44 to 0.53 m)
export const COURT = { length: 100, width: 50, height: 5, gate: 20 }; // Ex 27:9-18
export const TENT = {
  length: 30, height: 10, // Ex 26:15-18: twenty boards of 1.5 cubits, 10 high
  width: 10, // inferred from Ex 26:22-25
  doorX: -10, // inferred: Exodus does not say how far inside the court the tent stood
  holyPlace: 20, // inferred from Ex 26:33: the veil hangs under the clasps
};
export const VEIL_X = TENT.doorX - TENT.holyPlace;
export const TENT_WEST_X = TENT.doorX - TENT.length;
export const ALTAR = { size: 5, height: 3, x: 22 }; // Ex 27:1; x inferred
export const BASIN = { x: 2 }; // between tent and altar, Ex 30:18
export const TABLE = { length: 2, width: 1, height: 1.5, x: -20, z: -3 }; // Ex 25:23; north, Ex 40:22
export const LAMPSTAND = { x: -20, z: 3, height: 3 }; // south, Ex 40:24; height is artistic
export const INCENSE = { size: 1, height: 2, x: VEIL_X + 2 }; // Ex 30:2, 6
export const ARK = { length: 2.5, width: 1.5, height: 1.5, x: -35.5 }; // Ex 25:10
export const EYE = 1.6; // metres

const HALF_TENT = TENT.width / 2 + 0.5;
const inTent = (x: number) => x > TENT_WEST_X - 0.5 && x < TENT.doorX;

/** Can a visitor walk from a to b? Coordinates in cubits. */
export const canWalk = (ax: number, az: number, bx: number, bz: number): boolean => {
  if (bx < -47 || bx > 72 || Math.abs(bz) > 34) return false;
  const insideA = ax < COURT.length / 2;
  const insideB = bx < COURT.length / 2;
  if (insideA !== insideB && Math.abs(bz) > COURT.gate / 2 - 1) return false; // only through the gate
  if (insideB && Math.abs(bz) > COURT.width / 2 - 1.5) return false;
  const tentA = inTent(ax) && Math.abs(az) < HALF_TENT;
  const tentB = inTent(bx) && Math.abs(bz) < HALF_TENT;
  if (tentA !== tentB) return Math.abs(bz) < TENT.width / 2 - 1 && Math.abs(bx - TENT.doorX) < 4; // only by the door
  if (tentB && Math.abs(bz) > TENT.width / 2 - 0.8) return false;
  const blocked = (cx: number, cz: number, rx: number, rz: number) => Math.abs(bx - cx) < rx && Math.abs(bz - cz) < rz;
  return !(blocked(ALTAR.x, 0, 3.5, 3.5) || blocked(BASIN.x, 0, 2, 2) || blocked(TABLE.x, TABLE.z, 1.8, 1.4)
    || blocked(LAMPSTAND.x, LAMPSTAND.z, 1.5, 1.3) || blocked(INCENSE.x, 0, 1.2, 1.2) || blocked(ARK.x, 0, 1.8, 2.2));
};

/** Is this spot inside a wall, a post line or a furnishing? For people who find their own way. */
export const solid = (x: number, z: number): boolean => {
  if (Math.abs(x - COURT.length / 2) < 0.9 && Math.abs(z) > COURT.gate / 2 - 1 && Math.abs(z) < COURT.width / 2 + 2) return true;
  if (Math.abs(x + COURT.length / 2) < 1.2 && Math.abs(z) < COURT.width / 2 + 2) return true;
  if (Math.abs(Math.abs(z) - COURT.width / 2) < 1.2 && Math.abs(x) < COURT.length / 2 + 0.9) return true;
  if (x > TENT_WEST_X - 1.2 && x < TENT.doorX + 0.6 && Math.abs(Math.abs(z) - HALF_TENT) < 1.1) return true;
  if (Math.abs(x - TENT_WEST_X) < 1.2 && Math.abs(z) < HALF_TENT) return true;
  return !canWalk(x, z, x, z);
};
