import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Ground, Spot } from '../people/ground';
import { unpack } from '../people/person';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** A goat grazes, wanders, looks up, and walks on four legs in the order goats use. */
export class Goat {
  object = new THREE.Group(); goal: Spot[] = []; pace = 0.6; down = 1; alarm = 0; private phase: number; private speed = 0; private legs: THREE.Object3D[]; private head: THREE.Object3D; private neck = 0; private scale: number;
  constructor(model: THREE.Object3D, readonly seed: number, scale: number, coat: string) {
    const m = model.clone(true); this.object.add(m); this.phase = seed; this.scale = scale; this.object.scale.setScalar(scale);
    this.legs = ['legBL', 'legFL', 'legBR', 'legFR'].map(n => m.getObjectByName(n) as THREE.Object3D); this.head = m.getObjectByName('head') as THREE.Object3D;
    m.traverse(o => { const x = o as THREE.Mesh; if (!x.isMesh) return; x.castShadow = true; const old = x.material as THREE.MeshStandardMaterial; x.material = old.clone(); const k = x.material as THREE.MeshStandardMaterial; if (old.name === 'eye') { k.color.set('#1a120b'); k.roughness = 0.1; } else { k.color.set(coat); k.roughness = 0.92; } });
  }
  get x() { return this.object.position.x; } get z() { return this.object.position.z; }
  walk(ground: Ground, to: Spot, pace: number) { this.goal = ground.path([this.x, this.z], to) || []; this.pace = pace; }
  update(time: number, dt: number) {
    let want = 0; const next = this.goal[0];
    if (next) { const dx = next[0] - this.x, dz = next[1] - this.z, d = Math.hypot(dx, dz); if (d < 0.3) this.goal.shift(); else { const off = wrap(Math.atan2(dx, dz) - this.object.rotation.y); this.object.rotation.y += THREE.MathUtils.clamp(off, -3 * dt, 3 * dt); want = this.pace * Math.max(0.1, Math.cos(off)); } }
    this.speed += (want - this.speed) * Math.min(1, dt * 4); this.object.position.x += Math.sin(this.object.rotation.y) * this.speed * dt; this.object.position.z += Math.cos(this.object.rotation.y) * this.speed * dt;
    const swing = Math.min(0.55, this.speed * 0.42), stride = 4 * 0.42 * this.scale * Math.sin(Math.max(0.05, swing)); this.phase += this.speed * dt * (Math.PI * 2) / Math.max(0.12, stride);
    this.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.phase + i * Math.PI / 2) * swing; });
    const graze = this.speed < 0.08 && !this.alarm ? this.down : 0, t = time + this.seed * 3; this.neck += ((graze ? 1.45 + Math.sin(t * 5) * 0.05 : Math.sin(t * 0.7) * 0.08 + (this.speed > 0.1 ? Math.sin(this.phase * 2) * 0.05 : 0)) - this.neck) * Math.min(1, dt * 2.5); this.head.rotation.x = this.neck; this.head.rotation.y = graze ? 0 : Math.sin(t * 0.43) * 0.5; this.head.position.z = 0.43 + this.neck * 0.03; this.head.position.y = 0.80 - this.neck * 0.13;
  }
  /** Just in front of the mouth, for whatever it should not be eating. */
  mouth(out: THREE.Vector3) { return this.head.localToWorld(out.set(0, -0.03, 0.27)); }
}
export const loadGoat = async () => (await new GLTFLoader().parseAsync(await unpack('/models/goat.glb.gz'), '')).scene;
