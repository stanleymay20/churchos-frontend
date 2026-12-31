import * as THREE from 'three';
import { Body, Look, Person } from './person';

const MINE: Look = { tunic: '#5f7078', scarf: '#cdbd9d', sash: '#3b2a20' };
/** The visitor's own body. Seen from inside, the head is left out and the hands follow what is held. */
export class Self {
  readonly person: Person; private goal = new THREE.Vector2(); private lookAt = new THREE.Vector3(); private within = true; private tooNear = { value: 0 };
  constructor(body: Body, look = MINE) { this.person = new Person({ ...body, full: false }, look, 9); this.person.blocked = () => [0, 0]; this.person.object.traverse(o => { o.userData.ignore = true; o.frustumCulled = false; const m = o as THREE.Mesh;
      // Seen from inside, nothing of the body is drawn closer than this, so the face never gets in the way. Its shadow stays whole.
      if (m.isMesh && !Array.isArray(m.material)) { const was = m.material, own = was.clone(); own.onBeforeCompile = (shader, gl) => { was.onBeforeCompile(shader, gl); shader.uniforms.tooNear = this.tooNear; shader.fragmentShader = 'uniform float tooNear;\n' + shader.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (length(vViewPosition) < tooNear) discard;'); }; own.customProgramCacheKey = () => `${was.customProgramCacheKey()} self`; m.material = own; } }); this.inside(true); }
  /** From inside, or from behind. */
  inside(on: boolean) { this.within = on; this.tooNear.value = on ? 0.34 : 0; }
  /** Where a held thing goes: low in view when looking ahead, and nearer the middle when looking down at it. */
  spot(eye: THREE.Vector3, yaw: number, pitch: number, out: THREE.Vector3, o: { far?: number; low?: number; right?: number } = {}) {
    const far = o.far ?? 0.56, a = Math.min(1.15, Math.max(0.1, (o.low ?? 0.42) - pitch * 0.55)), flat = Math.cos(a) * far, r = o.right ?? 0;
    return out.set(eye.x - Math.sin(yaw) * flat + Math.cos(yaw) * r, eye.y - Math.sin(a) * far, eye.z - Math.cos(yaw) * flat - Math.sin(yaw) * r);
  }
  /** How far each palm is from a point, in metres: the test that nothing floats. */
  gap(at: THREE.Vector3) { return (['L', 'R'] as const).map(side => Math.round(this.person.palm(side).distanceTo(at) * 100) / 100); }
  update(now: number, dt: number, o: { x: number; z: number; yaw: number; moved: number; /** Where the eyes point, down being less than nothing. */ pitch?: number; /** How far the body has stooped, in metres. */ drop?: number; /** The thing in both hands, and half its width. */ held: THREE.Vector3 | null; wide?: number; /** Something the right hand is reaching for. */ reach?: THREE.Vector3 | null }) {
    const lean = Math.min(1, (o.drop || 0) / 0.8) * Math.min(1, Math.max(0, ((o.pitch ?? 0) + 0.95) / 0.25)); if (this.within) this.tooNear.value = 0.17 + 0.22 * lean; // looking straight down, the body stays upright, so nothing is cut away
    const p = this.person, fx = -Math.sin(o.yaw), fz = -Math.cos(o.yaw), back = this.within ? 0.15 - 0.14 * lean : 0, speed = o.moved / Math.max(dt, 0.001);
    p.object.position.set(o.x - fx * back, -(o.drop || 0), o.z - fz * back); if (this.within) p.object.rotation.y = o.yaw + Math.PI;
    p.goal = speed > 0.05 ? this.goal.set(p.x + Math.sin(p.object.rotation.y) * 3, p.z + Math.cos(p.object.rotation.y) * 3) : null; p.pace = speed; p.act = 'rest'; p.reachTo = {};
    if (o.held) { const w = o.wide ?? 0.1, side = this.lookAt.set(-fz, 0, fx); p.reachTo.R = { at: o.held.clone().addScaledVector(side, w), grip: 'cradle' }; p.reachTo.L = { at: o.held.clone().addScaledVector(side, -w), grip: 'cradle' }; }
    if (o.reach) p.reachTo.R = { at: o.reach, grip: 'pinch' };
    const turn = p.object.rotation.y; p.update(now, dt); p.object.position.set(o.x - fx * back, -(o.drop || 0), o.z - fz * back); p.object.rotation.y = turn;
  }
}
