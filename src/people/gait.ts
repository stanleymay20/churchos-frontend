/** How a person walks, as plain numbers so it can be tested. Angles turn about the body's own
 *  axes: x runs to the left, y up, z forward. A limb swings forward with a negative x turn. */
export interface Legs { hipDrop: number; sway: number; twist: number; lean: number; thigh: [number, number]; shin: [number, number]; foot: [number, number] }
/** Half the angle between the legs at full stride. */
export const swing = (speed: number) => (speed < 0.02 ? 0 : Math.min(0.52, 0.16 + speed * 0.21));
/** Radians of the walk cycle per metre, chosen so the standing foot stays where it was put. */
export const cadence = (speed: number, leg: number) => (speed < 0.02 ? 0 : Math.PI / (2 * leg * Math.sin(swing(speed))));

export const stride = (phase: number, speed: number, leg: number): Legs => {
  const a = swing(speed), side = (p: number): [number, number, number, number] => {
    // First half of the cycle: foot on the ground, moving back at an even pace. Second half: swinging through.
    const t = ((p / Math.PI) % 2 + 2) % 2, ground = t < 1, u = ground ? t : t - 1, ease = u * u * (3 - 2 * u);
    const reach = Math.sin(a) * (ground ? 1 - 2 * u : -1 + 2 * ease), whole = -Math.asin(reach);
    const bend = ground ? 0.10 * Math.sin(Math.PI * u) * (a / 0.4) : Math.sin(Math.PI * Math.min(1, u * 1.15)) * (0.35 + a * 1.25) * Math.min(1, a / 0.12);
    const thigh = whole - bend * 0.5, shin = bend;
    const toe = ground ? Math.max(0, (u - 0.72) / 0.28) * a * 1.1 : (1 - u) * a * 1.0 - Math.max(0, u - 0.7) * a * 0.8;
    return [thigh, shin, -(thigh + shin) * (ground ? 1 : 0.75) + toe, ground ? Math.cos(whole) * Math.cos(bend / 2) : 0];
  };
  const l = side(phase), r = side(phase + Math.PI);
  return { hipDrop: leg * (Math.max(l[3], r[3]) - 1), sway: Math.sin(phase) * a * 0.05, twist: Math.cos(phase) * a * 0.28, lean: speed * 0.035, thigh: [l[0], r[0]], shin: [l[1], r[1]], foot: [l[2], r[2]] };
};
