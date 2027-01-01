import * as THREE from 'three';
import type { Person } from '../people/person';

const ease = (t: number, a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);
/** First look, lower the hips, brush the sand, come up with a pinch,
 * cross the rim, release and recover. All timings are fractions of one scoop. */
export function scoop(t: number, style = 0) {
  // Some people begin to stoop sooner or keep their free arm out longer.
  // Leave the instant of contact and the release in sync with the grains.
  const bend = ease(t, 0.06 + style * 0.05, 0.37) - ease(t, 0.46, 0.78 + style * 0.04);
  const reach = ease(t, 0.16 - 0.05 * style, 0.38) - ease(t, 0.46, 0.62 + 0.04 * style);
  const pour = ease(t, 0.58, 0.75) - ease(t, 0.84, 0.98);
  const carry = 1 - ease(t, 0, 0.18) + ease(t, 0.88, 1);
  return { bend, reach, pour, carry };
}

// A vessel is a reconstruction for the animation. Its fill is visual only.
// It never supplies food to the visitor or changes the Exodus 16 rules.
export class GatheringBowl {
  private vessel: THREE.Group;
  private heap: THREE.Object3D;
  private pinch: THREE.Mesh;
  private phase = 0;
  private style: number;
  private left = new THREE.Vector3();
  private right = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private filled = 0;
  constructor(readonly p: Person, basket: THREE.Group, index: number) {
    this.style = ((index * 3) % 5 - 2) / 2;
    this.vessel = basket.clone();
    const [rim, heap] = this.vessel.children as THREE.Mesh[];
    this.heap = heap;
    const wicker = (rim.material as THREE.MeshStandardMaterial).clone();
    wicker.color.set(['#bd8952', '#a36c41', '#cc975a', '#ad7441'][index % 4]);
    rim.material = wicker;
    this.vessel.scale.setScalar(p.scale);
    this.pinch = new THREE.Mesh(new THREE.IcosahedronGeometry(0.031, 1), heap.material);
    this.pinch.userData.ignore = true;
    p.object.add(this.vessel, this.pinch);
    this.hide();
  }
  returning = false;
  private parked = false;
  private placing = false;
  get midScoop() { return this.placing || (this.phase > 0 && this.phase < 1); }
  lower(t: number) {
    this.placing = t > 0;
    this.p.harvest = t > 0 ? { bend: ease(t, 0, 1), reach: 0, pour: 0, carry: 1 } : null;
  }
  setDown() {
    this.p.object.parent!.attach(this.vessel);
    this.vessel.position.y = 0;
    this.parked = true;
  }
  hide() {
    if (this.parked) {
      this.p.object.add(this.vessel);
      this.vessel.rotation.set(0, 0, 0);
    }
    this.parked = this.placing = this.returning = false;
    this.phase = this.filled = 0;
    this.vessel.visible = this.pinch.visible = false;
    this.p.harvest = null;
    if (this.p.gaze === this.aim) this.p.gaze = null;
  }
  pose(phase: number, filled: number) {
    const p = this.p;
    this.phase = phase;
    this.filled = Math.min(1, filled);
    p.harvest = scoop(phase, this.style);
    this.vessel.visible = true;
    if (phase > 0 && phase < 0.95) {
      const across = ease(phase, 0.46, 0.7);
      this.aim.set(-0.18 + 0.36 * across, 0.04 + across, 0.58 - 0.21 * across);
      p.gaze = p.object.localToWorld(this.aim.multiplyScalar(p.scale));
    } else if (p.gaze === this.aim) p.gaze = null;
  }
  sync() {
    if (this.parked || !this.vessel.visible) return;
    const { p, phase, vessel } = this, k = p.scale;
    p.object.worldToLocal(p.palm('L', this.left));
    p.object.worldToLocal(p.pinch('R', this.right));
    vessel.position.copy(this.left);
    vessel.position.x -= 0.173 * k; vessel.position.y -= 0.126 * k;
    if (this.placing) vessel.position.y = Math.max(0, vessel.position.y);
    const u = ease(phase, 0.77, 0.84);
    const fill = this.filled;
    this.heap.visible = fill > 0;
    this.heap.scale.set(0.75 + 0.24 * fill, 0.17 + 0.88 * fill, 0.75 + 0.24 * fill);
    this.pinch.visible = phase >= 0.43 && phase < 0.84;
    if (this.pinch.visible) {
      this.pinch.position.copy(this.right).lerp(this.aimTarget.copy(vessel.position).setY(vessel.position.y + 0.12*k), u*u);
      this.pinch.scale.setScalar(k * (1 - 0.45*u));
    }
  }
  private aimTarget = new THREE.Vector3();
  inspect() {
    const base = this.vessel.position, k = this.p.scale;
    return { visible: this.vessel.visible && !this.parked, parked: this.parked, returning: this.returning, phase: this.phase, fill: this.filled,
      height: this.right.y, grip: Math.abs(Math.hypot(base.x - this.left.x, base.z - this.left.z) - 0.173*k),
      over: Math.hypot(this.right.x - base.x, this.right.z - base.z) / k,
      clearance: (this.right.y - base.y) / k - 0.145 };
  }
}
