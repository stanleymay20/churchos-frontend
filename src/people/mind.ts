import type { Ground, Spot } from './ground';
import type { Person, Act } from './person';

/** One thing a person is doing. It is called every frame and says when it is finished. */
export type Step = (dt: number) => boolean;
export type Doing = Generator<Step, void, unknown>;

/** A person's own life. The routine always carries on by itself. Anything else, such as a visitor
 *  with a question, is laid on top and the routine picks up where it stopped. */
export class Mind {
  private stack: { doing: Doing; step: Step | null }[] = [];
  constructor(readonly person: Person, private routine: () => Doing) {}
  get busy() { return this.stack.length > 1; }
  interrupt(doing: Doing) { if (this.stack.length > 1) this.drop(); this.stack.push({ doing, step: null }); this.person.stop(); }
  drop() { while (this.stack.length > 1) { const top = this.stack.pop(); top?.doing.return(undefined); } }
  restart(routine: () => Doing) { this.stack.reverse().forEach(s => s.doing.return(undefined)); this.stack = []; this.routine = routine; this.person.stop(); }
  update(dt: number) {
    if (!this.stack.length) this.stack.push({ doing: this.routine(), step: null });
    for (let guard = 0; guard < 8; guard++) {
      const top = this.stack[this.stack.length - 1];
      if (!top.step) { const n = top.doing.next(); if (n.done) { this.stack.pop(); if (!this.stack.length) return; continue; } top.step = n.value; }
      if (!top.step(dt)) return; top.step = null; dt = 0;
    }
  }
}

export interface Around { ground: Ground; visitor(): Spot; blockedByVisitor?(p: Person): void }
export const wait = (seconds: number): Step => { let left = seconds; return dt => { left -= dt; return left <= 0; }; };
export const until = (test: () => boolean, limit = Infinity): Step => { let left = limit; return dt => { left -= dt; return test() || left <= 0; }; };
export const act = (p: Person, a: Act, seconds: number): Step => { let left = seconds; return dt => { p.act = a; left -= dt; if (left <= 0) p.act = 'rest'; return left <= 0; }; };
export const face = (p: Person, x: number, z: number): Step => { let left = 1.8; return dt => { left -= dt; p.stop(); p.face = Math.atan2(x - p.x, z - p.z); const off = Math.atan2(Math.sin(p.face - p.object.rotation.y), Math.cos(p.face - p.object.rotation.y)); return Math.abs(off) < 0.12 || left <= 0; }; };
/** Walk there round whatever is in the way. If the visitor stands in the path, stop, and then go round. */
export const go = (p: Person, around: Around, x: number, z: number, pace = 1.15, near = 0.25): Step => {
  let path: Spot[] | null = null, held = 0, stuck = 0, last = Infinity;
  return dt => {
    if (p.distance(x, z) < near) { p.stop(); return true; }
    if (!path) { path = around.ground.path([p.x, p.z], [x, z]); if (!path) { p.stop(); return true; } }
    const [vx, vz] = around.visitor(), dx = vx - p.x, dz = vz - p.z, d = Math.hypot(dx, dz), ahead = (dx * Math.sin(p.object.rotation.y) + dz * Math.cos(p.object.rotation.y)) / (d || 1);
    if (d < 1.15 && ahead > 0.55) {
      p.stop(); held += dt; if (held > 0.9) { around.blockedByVisitor?.(p); path = around.ground.path([p.x, p.z], [x, z], [vx, vz, 1.0]) || path; held = -2.5; }
      if (held >= 0) return false;
    }
    const next = path[0], left = p.distance(next[0], next[1]); stuck = left < last - 0.002 ? 0 : stuck + dt; last = left;
    if (stuck > 2.5) { path = null; stuck = 0; last = Infinity; return false; }
    if (left < (path.length > 1 ? 0.45 : near)) { path.shift(); last = Infinity; if (!path.length) { p.stop(); return true; } return false; }
    if (!p.goal || p.goal.x !== next[0] || p.goal.y !== next[1]) p.walkTo(next[0], next[1], pace); else p.pace = pace;
    return false;
  };
};
