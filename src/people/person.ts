import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MOUTH, shapeAt } from '../xr/guide';
import { Textures, tiled } from '../xr/assets';
import { cadence, stride } from './gait';

/** What the arms are doing. Hands are given points to reach, in metres from the middle of the chest. */
export type Act = 'rest' | 'talk' | 'beckon' | 'point' | 'refuse' | 'carry' | 'offer' | 'spin' | 'hammer' | 'call' | 'cloth' | 'place';
export interface Look { tunic: string; scarf: string; sash: string }
type Grip = 'loose' | 'pinch' | 'fist' | 'cradle' | 'flat';
type Hand = [number, number, number, number, number, Grip?]; // x outward, y, z, finger curl, wrist turn, and how the fingers close
/** How far each joint bends, in radians: index to little finger, then the thumb (across the palm, first bend, second bend). */
const GRIPS: Record<Grip, { fingers: [number, number, number][]; thumb: [number, number, number] }> = {
  loose: { fingers: [[0.8, 1.05, 0.6], [0.95, 1.2, 0.7], [1.05, 1.3, 0.75], [1.15, 1.35, 0.8]], thumb: [0.45, 0.4, 0.5] },
  pinch: { fingers: [[0.82, 0.8, 0.35], [0.95, 0.9, 0.45], [0.7, 0.85, 0.5], [0.55, 0.75, 0.45]], thumb: [0.75, 0.2, 0.3] },
  fist: { fingers: [[1.25, 1.55, 0.85], [1.35, 1.6, 0.9], [1.4, 1.6, 0.9], [1.45, 1.6, 0.9]], thumb: [0.95, 0.55, 0.7] },
  cradle: { fingers: [[0.32, 0.45, 0.3], [0.36, 0.5, 0.3], [0.42, 0.55, 0.32], [0.5, 0.6, 0.35]], thumb: [0.3, 0.15, 0.2] },
  flat: { fingers: [[0.06, 0.08, 0.05], [0.04, 0.06, 0.05], [0.06, 0.08, 0.05], [0.1, 0.1, 0.08]], thumb: [0.05, 0.05, 0.1] },
};
const REST: Hand = [0.23, -0.46, 0.06, 0.35, 0];

export interface Body { scene: THREE.Group; full: boolean }
export const unpack = async (path: string) => {
  const file = await fetch(`${process.env.PUBLIC_URL || ''}${path}`); if (!file.ok) throw new Error(path);
  let data = await file.arrayBuffer();
  if (new Uint8Array(data)[0] === 0x1f) data = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return data;
};
export const loadBody = async (name: string, full: boolean, t: Pick<Textures, 'linenColor' | 'linenNormal'>): Promise<Body> => {
  const { scene } = await new GLTFLoader().parseAsync(await unpack(`/models/${name}${full ? '' : '-far'}.glb.gz`), '');
  const cloth = { normal: tiled(t.linenNormal, 1, 1), map: tiled(t.linenColor, 1, 1) };
  scene.traverse(o => {
    const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = full; m.frustumCulled = false;
    const material = m.material as THREE.MeshStandardMaterial, kind = material.name;
    if (['tunic', 'scarf', 'sash'].includes(kind)) { if (full) { material.normalMap = cloth.normal; material.normalScale.set(0.28, 0.28); } material.map = cloth.map; material.side = THREE.DoubleSide; }
    if (kind === 'hair') { material.transparent = false; material.alphaTest = 0.4; material.depthWrite = true; material.side = THREE.DoubleSide; m.castShadow = false; }
    if (kind === 'eyes') material.roughness = 0.08;
    if (kind === 'skin') { material.roughness = 0.56; material.color.setRGB(1.42, 1.34, 1.27); } // the baked skin is dark in the shade of the awning
    if (kind === 'hair') material.color.setRGB(2.1, 1.9, 1.75);
    const shade = m.geometry.attributes.color as THREE.BufferAttribute | undefined, floor = kind === 'hair' ? 0.35 : kind === 'skin' ? 0.8 : 0.62;
    if (shade) { for (let i = 0; i < shade.count; i++) for (let k = 0; k < 3; k++) shade.setComponent(i, k, floor + (1 - floor) * shade.getComponent(i, k)); shade.needsUpdate = true; }
  });
  return { scene, full };
};

/** A shawl with woven bands, so it reads as cloth and not as hair. */
let bands: THREE.CanvasTexture | null = null;
const striped = () => {
  if (bands) return bands; const e = document.createElement('canvas'); e.width = 128; e.height = 512; const c = e.getContext('2d') as CanvasRenderingContext2D;
  c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, 128, 512); [[40, 34, '#7d2a25'], [82, 8, '#2c3f6b'], [98, 5, '#7d2a25'], [250, 6, '#2c3f6b'], [264, 14, '#7d2a25'], [286, 6, '#2c3f6b'], [430, 9, '#7d2a25']].forEach(([y, h, k]) => { c.fillStyle = k as string; c.fillRect(0, y as number, 128, h as number); });
  for (let i = 0; i < 5200; i++) { c.fillStyle = i % 2 ? 'rgba(60,40,20,.10)' : 'rgba(255,250,235,.10)'; c.fillRect((i * 37) % 128, (i * 91) % 512, i % 3 ? 1 : 3, i % 3 ? 3 : 1); }
  bands = new THREE.CanvasTexture(e); bands.colorSpace = THREE.SRGBColorSpace; bands.wrapS = bands.wrapT = THREE.RepeatWrapping; bands.repeat.set(1, 0.16); bands.anisotropy = 8; return bands;
};
const SPEECH = ['jawOpen', 'wide', 'pucker', 'lipsApart', 'press'];
const v = () => new THREE.Vector3(), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const approach = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));

export class Person {
  // Normalised weights from the gathering sequence. The walking rig is unchanged
  // for people without a bowl.
  harvest: { bend: number; reach: number; pour: number; carry: number } | null = null;
  get scale() { return this.size; }
  private hipZ = 0;
  private gatherPoint = v();
  object = new THREE.Group(); act: Act = 'rest'; aim: THREE.Vector3 | null = null; gaze: THREE.Vector3 | null = null; /** Something held in a hand whatever else the person is doing. */ holds: Partial<Record<'L' | 'R', Grip>> = {}; /** A place in the world that a hand goes to, whatever else is happening. */ reachTo: Partial<Record<'L' | 'R', { at: THREE.Vector3; grip: Grip }>> = {}; smile = 0; nod = 0; shake = 0; surprise = 0; face: number | null = null;
  speed = 0; pace = 1.15; goal: THREE.Vector2 | null = null; phase: number; holding: THREE.Object3D | null = null; blocked: (x: number, z: number, self: Person) => [number, number] = () => [0, 0]; strike = 0; steps = 0;
  private bones: Record<string, THREE.Bone> = {}; private rest: Record<string, THREE.Quaternion> = {}; private model: Record<string, THREE.Quaternion> = {}; private at: Record<string, THREE.Vector3> = {};
  private faces: THREE.Mesh[] = []; private mouth: Record<string, number> = {}; private hands: [Hand, Hand] = [[...REST], [...REST]]; private leg: number; private size: number; private hipY: number;
  private turnHead = [0, 0]; private blinkAt: number; private seed: number; private cues: [number, string][] | null = null; private clock: (() => number) | null = null; private lastBeat = 0; private chestTurn = new THREE.Quaternion(); private chestAt = v(); private worldScale = 1; private ratio = 1; private bow = 0; private fine = false; private grips: Record<string, number[]> = { L: [], R: [] };
  constructor(body: Body, look?: Look, seed = 1) {
    const rig = body.full ? body.scene : (cloneRig(body.scene) as THREE.Group); this.object.add(rig); this.seed = seed; this.phase = seed * 2.4; this.blinkAt = 1 + seed;
    rig.updateMatrixWorld(true);
    rig.traverse(o => {
      if ((o as THREE.Bone).isBone) { this.bones[o.name] = o as THREE.Bone; this.rest[o.name] = o.quaternion.clone(); this.model[o.name] = o.getWorldQuaternion(new THREE.Quaternion()); this.at[o.name] = o.getWorldPosition(v()); }
      const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
      if (m.morphTargetDictionary) this.faces.push(m);
      const mat = m.material as THREE.MeshStandardMaterial, colour = look?.[mat.name as keyof Look];
      if (colour) { m.material = mat.clone(); (m.material as THREE.MeshStandardMaterial).color.set(colour === 'striped' ? '#ffffff' : colour); if (colour === 'striped') (m.material as THREE.MeshStandardMaterial).map = striped(); }
    });
    this.fine = Boolean(this.bones.f21L); if (this.fine) for (const s of ['L', 'R']) { this.at[`knuckle${s}`] = [2, 3, 4, 5].reduce((a, i) => a.add(this.at[`f${i}1${s}`]), v()).multiplyScalar(0.25); this.at[`thumb${s}`] = this.at[`f12${s}`].clone(); }
    this.worldScale = this.bones.chest.getWorldScale(v()).y;
    this.leg = this.at.thighL.y - this.at.footL.y; this.size = this.at.armL.y / 1.42; this.hipY = this.bones.hips.position.y; this.hipZ = this.bones.hips.position.z;
  }
  get x() { return this.object.position.x; } get z() { return this.object.position.z; }
  get speaking() { return Boolean(this.clock); }
  walkTo(x: number, z: number, pace = 1.15) { this.goal = new THREE.Vector2(x, z); this.pace = pace; this.face = null; }
  stop() { this.goal = null; }
  distance(x: number, z: number) { return Math.hypot(x - this.x, z - this.z); }
  say(cues: [number, string][] | null, clock: (() => number) | null) { this.cues = cues; this.clock = clock; }
  headAt(out = v()) { return this.bones.head.getWorldPosition(out).add(new THREE.Vector3(0, 0.1 * this.size, 0)); }

  /** Turn a bone about the body's axes, whatever way the bone itself points. */
  private turn(name: string, x: number, y = 0, z = 0) {
    const b = this.bones[name], parent = this.model[(b.parent as THREE.Bone)?.name] || ID;
    b.quaternion.copy(parent).invert().multiply(Q.setFromEuler(E.set(x, y, z, 'YXZ'))).multiply(parent).multiply(this.rest[name]);
  }
  /** Two-bone reach: shoulder and elbow turn so the wrist lands on the point. */
  private reach(side: 'L' | 'R', hand: Hand) {
    const s = side === 'L' ? 1 : -1, arm = this.bones[`arm${side}`], fore = this.bones[`fore${side}`], chest = this.bones.chest;
    chest.updateWorldMatrix(true, false); chest.matrixWorld.decompose(P, QC, SC); const n = SC.y / this.worldScale, k = this.size * n; this.ratio = n; this.object.getWorldQuaternion(QO);
    QT.copy(QC).multiply(QI.copy(this.model.chest).invert()); this.chestTurn.copy(QT); this.chestAt.copy(P); // how the chest has turned since it was modelled, in the world
    const root = A.copy(this.at[`arm${side}`]).sub(this.at.chest).multiplyScalar(n).applyQuaternion(QT).add(P);
    const point = B.set(s * hand[0] * k, (this.at.armL.y - this.at.chest.y) * 0.92 * n + hand[1] * k, hand[2] * k).applyQuaternion(QT).add(P);
    const gathering = this.harvest;
    if (gathering) {
      // Wrist targets in the grounded body frame. The left arm keeps the
      // vessel clear of the bent knee. The right traces an arc over its rim.
      const { bend, reach, pour, carry } = gathering;
      const bob = Math.sin(this.phase * 2) * this.speed * 0.012;
      const sideShift = 0.32 - 0.14 * carry + 0.055 * bend;
      const high = 1.075 - 0.65 * bend + bob, out = 0.315 + 0.14 * bend;
      const q = this.gatherPoint;
      if (side === 'L') q.set(sideShift, high, out);
      else {
        q.set(-0.2 - 0.08 * carry, 0.97 + 0.105 * carry + bob - 0.31 * bend, 0.19 + 0.125 * carry + 0.17 * bend);
        q.lerp(W2.set(-0.19, 0.115, 0.495), reach);
        q.lerp(W2.set(sideShift - 0.23, high + 0.18, out + 0.02), pour);
        q.y += 0.075 * Math.sin(Math.PI * pour);
      }
      // Two hands descend together when the bowl is set down at the tent.
      if (carry && bend) q.lerp(W2.set(side === 'L' ? 0.18 : -0.28, 0.18, 0.48), bend * carry);
      point.copy(this.object.localToWorld(q.multiplyScalar(this.size)));
      hand[3] = side === 'R' && !carry ? 0.36 : 0.72;
      hand[4] = side === 'L' ? -0.22 : -0.2 + 0.38 * reach;
      hand[5] = side === 'R' && !carry ? (pour > 0.85 ? 'loose' : 'pinch') : 'cradle';
    }
    const upper = this.at[`fore${side}`].distanceTo(this.at[`arm${side}`]) * n, lower = this.at[`hand${side}`].distanceTo(this.at[`fore${side}`]) * n;
    const d = C.copy(point).sub(root); let len = d.length(); len = Math.min(len, (upper + lower) * 0.985); d.normalize();
    const cos = THREE.MathUtils.clamp((upper * upper + len * len - lower * lower) / (2 * upper * len), -1, 1), bend = Math.acos(cos);
    const pole = D.set(s * 0.55, -0.8, -0.65).applyQuaternion(QT); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const elbow = F.copy(d).multiplyScalar(Math.cos(bend) * upper).addScaledVector(pole, Math.sin(bend) * upper).add(root), wrist = G.copy(d).multiplyScalar(len).add(root);
    this.aimBone(arm, `arm${side}`, `fore${side}`, W1.copy(elbow).sub(root).normalize(), QT);
    arm.updateWorldMatrix(false, false); this.aimBone(fore, `fore${side}`, `hand${side}`, W1.copy(wrist).sub(elbow).normalize(), QT);
    this.turn(`hand${side}`, hand[4], 0, 0); if (this.fine) this.close(side, hand[3], this.holds[side] || hand[5] || 'loose'); else this.curl(side, hand[3]);
  }
  private aimBone(b: THREE.Bone, from: string, to: string, want: THREE.Vector3, chestTurn: THREE.Quaternion) {
    const was = W2.copy(this.at[to]).sub(this.at[from]).normalize().applyQuaternion(chestTurn);
    Q2.setFromUnitVectors(was, want).multiply(chestTurn).multiply(this.model[from]); // wanted world turn
    (b.parent as THREE.Bone).getWorldQuaternion(QI).invert(); b.quaternion.copy(QI).multiply(Q2);
  }
  /** Fingers close towards the palm: about the axis across the knuckles. */
  private curl(side: 'L' | 'R', amount: number) {
    const hand = W1.copy(this.at[`knuckle${side}`]).sub(this.at[`hand${side}`]).normalize(), thumb = W2.copy(this.at[`thumb${side}`]).sub(this.at[`hand${side}`]).normalize();
    const palm = W3.crossVectors(hand, thumb).normalize().multiplyScalar(side === 'L' ? 1 : -1), across = W3.crossVectors(palm, hand).normalize();
    [`knuckle${side}`, `finger${side}`].forEach((n, i) => {
      const b = this.bones[n], parent = this.model[(b.parent as THREE.Bone).name];
      b.quaternion.copy(parent).invert().multiply(Q.setFromAxisAngle(across, -amount * (i ? 1.5 : 1.1))).multiply(parent).multiply(this.rest[n]);
    });
  }
  /** Every finger joint by itself, and a thumb that comes across the palm to meet them. */
  private close(side: 'L' | 'R', amount: number, grip: Grip) {
    const hand = W1.copy(this.at[`knuckle${side}`]).sub(this.at[`hand${side}`]).normalize(), thumb = W2.copy(this.at[`thumb${side}`]).sub(this.at[`hand${side}`]).normalize();
    const palm = PALM.crossVectors(hand, thumb).normalize().multiplyScalar(side === 'L' ? 1 : -1), across = W3.crossVectors(palm, hand).normalize(), g = GRIPS[grip], k = grip === 'loose' ? amount : 1, kept = this.grips[side]; let n = 0;
    const ease = (want: number) => { const now = kept[n] === undefined ? want : kept[n] + (want - kept[n]) * this.quick; kept[n] = now; n += 1; return now; };
    const joint = (name: string, axis: THREE.Vector3, angle: number) => { const b = this.bones[name], parent = this.model[(b.parent as THREE.Bone).name]; b.quaternion.copy(parent).invert().multiply(Q.setFromAxisAngle(axis, angle)).multiply(parent).multiply(this.rest[name]); };
    g.fingers.forEach((f, i) => f.forEach((a, j) => joint(`f${i + 2}${j + 1}${side}`, across, -ease(a * k))));
    const tip = THUMB.copy(this.at[`f13${side}`]).sub(this.at[`f11${side}`]).normalize(), over = OVER.crossVectors(tip, palm).normalize(), t = grip === 'loose' ? 0.35 + amount * 0.65 : 1; joint(`f11${side}`, over, ease(g.thumb[0] * t));
    const bend = THUMB.crossVectors(tip, hand).addScaledVector(over, 0.6).normalize(); joint(`f12${side}`, bend, ease(g.thumb[1] * t)); joint(`f13${side}`, bend, ease(g.thumb[2] * t));
  }
  private quick = 1;
  /** Where something held between finger and thumb should be. */
  pinch(side: 'L' | 'R', out = v()) { if (!this.fine) return this.hand(side).getWorldPosition(out); return this.bones[`f23${side}`].getWorldPosition(out).add(this.bones[`f13${side}`].getWorldPosition(W1)).multiplyScalar(0.5); }
  /** The hollow of a closed hand. */
  palm(side: 'L' | 'R', out = v()) { if (!this.fine) return this.hand(side).getWorldPosition(out); return this.bones[`f22${side}`].getWorldPosition(out).add(this.bones[`f42${side}`].getWorldPosition(W1)).add(this.bones[`hand${side}`].getWorldPosition(W1)).multiplyScalar(1 / 3); }
  /** A point in the world, as seen from the chest, in this person's own size. */
  private toHand(at: THREE.Vector3) { const q = W1.copy(at).sub(this.chestAt).applyQuaternion(QI.copy(this.chestTurn).invert()); q.y -= (this.at.armL.y - this.at.chest.y) * 0.92 * this.ratio; return q.divideScalar(this.size * this.ratio); }
  private wanted(time: number): [Hand, Hand] {
    const t = time + this.seed * 3.7, talk = this.speaking, p = this.phase, a = Math.min(1, this.speed / 1.1), l: Hand = [...REST], r: Hand = [...REST];
    l[2] += Math.sin(p) * -0.24 * a + 0.02 * a; r[2] += Math.sin(p) * 0.24 * a + 0.02 * a; l[1] += Math.abs(Math.sin(p)) * 0.035 * a; r[1] += Math.abs(Math.sin(p)) * 0.035 * a;
    if (this.speed < 0.05) { l[0] += Math.sin(t * 0.5) * 0.006; r[2] += Math.sin(t * 0.43) * 0.012; }
    const beat = Math.sin(t * 2.3) * 0.5 + Math.sin(t * 3.7) * 0.5;
    switch (this.act) {
      case 'talk': if (talk) return [[0.17, -0.27 + beat * 0.03, 0.27 + beat * 0.03, 0.25, -0.25], [0.2 + beat * 0.05, -0.2 + Math.sin(t * 2.9) * 0.06, 0.32, 0.15, -0.35]]; break;
      case 'beckon': return [l, [0.26, 0.02 + Math.sin(t * 5) * 0.05, 0.33 - Math.max(0, Math.sin(t * 5)) * 0.12, 0.3 + Math.max(0, Math.sin(t * 5)) * 0.5, -0.4]];
      case 'refuse': return [[0.10, -0.24, 0.17, 0.3, 0], [0.13 + Math.sin(t * 3.4) * 0.05, -0.02, 0.4, 0.02, -1.15, 'flat']];
      case 'offer': return [[0.12, -0.2, 0.42, 0.25, -0.2, 'cradle'], [0.12, -0.2, 0.42, 0.25, -0.2, 'cradle']];
      case 'carry': return [[0.13, -0.24, 0.29, 0.55, 0, 'cradle'], [0.13, -0.24, 0.29, 0.55, 0, 'cradle']];
      case 'spin': return [[0.27, 0.07 + Math.sin(t * 0.9) * 0.025, 0.35, 0.7, 0, 'pinch'], [0.03 + Math.sin(t * 7) * 0.012, -0.13 + Math.sin(t * 0.9) * 0.07, 0.29, 0.75, 0, 'pinch']];
      case 'cloth': return [[0.16 + Math.sin(t * 1.1) * 0.12, -0.3, 0.4, 0.3, 0, Math.sin(t * 1.1) > 0 ? 'pinch' : 'cradle'], [0.16 - Math.sin(t * 1.1) * 0.12, -0.3, 0.4, 0.3, 0, Math.sin(t * 1.1) > 0 ? 'cradle' : 'pinch']];
      case 'hammer': { const u = (t * 0.72) % 1, lift = u < 0.62 ? Math.sin((u / 0.62) * Math.PI * 0.5) : Math.max(0, 1 - (u - 0.62) / 0.11); return [[0.12, -0.33, 0.36, 0.5, 0], [0.11 + lift * 0.09, -0.29 + lift * 0.47, 0.4 - lift * 0.16, 1.0, 0, 'cradle']]; }
      case 'call': return [[0.11, 0.21, 0.23, 0.2, 0], [0.11, 0.21, 0.23, 0.2, 0]];
      case 'point': if (this.aim) {
        const q = W1.copy(this.aim); this.object.worldToLocal(q); q.y -= 1.3 * this.size; q.normalize(); const left = q.x > 0, reach: Hand = [Math.max(0.05, Math.abs(q.x) * 0.55), q.y * 0.55, Math.max(0.12, q.z * 0.55), 0.12, 0];
        return left ? [reach, r] : [l, reach];
      } break;
      case 'place': if (this.aim) {
        const q = this.toHand(this.aim);
        const one = (side: number): Hand => [Math.max(0.03, 0.13 + q.x * side), q.y + 0.07, Math.max(0.12, q.z - 0.06), 0.45, -0.2, 'cradle']; return [one(1), one(-1)];
      } break;
      default:
    }
    return [l, r];
  }
  update(time: number, dt: number) {
    // Walking: turn first, then go, and give way to what is in front
    let want = 0;
    if (this.goal) {
      const dx = this.goal.x - this.x, dz = this.goal.y - this.z, d = Math.hypot(dx, dz);
      if (d < 0.12) this.goal = null;
      else {
        const [px, pz] = this.blocked(this.x, this.z, this), heading = Math.atan2(dx / d + px, dz / d + pz), off = wrap(heading - this.object.rotation.y);
        this.object.rotation.y += THREE.MathUtils.clamp(off, -2.6 * dt, 2.6 * dt); want = Math.min(this.pace, Math.max(0.35, d * 1.6)) * Math.max(0, Math.cos(off)) ** 2;
      }
    } else if (this.face !== null) { const off = wrap(this.face - this.object.rotation.y); if (Math.abs(off) > 0.03) this.object.rotation.y += THREE.MathUtils.clamp(off * 3 * dt, -2 * dt, 2 * dt); }
    this.speed = approach(this.speed, want, want > this.speed ? 3 : 7, dt); if (this.speed < 0.015) this.speed = 0;
    this.object.position.x += Math.sin(this.object.rotation.y) * this.speed * dt; this.object.position.z += Math.cos(this.object.rotation.y) * this.speed * dt;
    const before = Math.floor(this.phase / Math.PI); this.phase += this.speed * dt * cadence(this.speed, this.leg); if (Math.floor(this.phase / Math.PI) !== before) this.steps += 1;
    const g = stride(this.phase, this.speed, this.leg), t = time + this.seed * 5.1, still = 1 - Math.min(1, this.speed / 0.5), breath = Math.sin(t * 1.5);
    this.bones.hips.position.y = this.hipY + g.hipDrop - still * 0.004; this.bones.hips.position.x = g.sway + Math.sin(t * 0.37) * 0.012 * still;
    this.turn('hips', g.lean * 0.4 + this.bow * 0.35, g.twist, Math.sin(t * 0.37) * 0.012 * still);
    this.turn('thighL', g.thigh[0], -g.twist, 0.015); this.turn('thighR', g.thigh[1], -g.twist, -0.015); this.turn('shinL', g.shin[0]); this.turn('shinR', g.shin[1]); this.turn('footL', g.foot[0]); this.turn('footR', g.foot[1]);
    const squat = this.harvest?.bend || 0;
    this.bones.hips.position.z = this.hipZ;
    if (squat) {
      // Flex the knees and ankles, then compensate pelvis translation to
      // keep the supporting foot in its original place relative to the sand.
      const hinge = squat * 0.26, thigh = squat * 1.23, shin = squat * 0.93;
      this.turn('hips', hinge, 0, 0);
      for (const side of ['L', 'R']) {
        this.turn('thigh' + side, -thigh - hinge, 0, side === 'L' ? 0.05 : -0.05);
        this.turn('shin' + side, thigh + shin);
        this.turn('foot' + side, -shin);
      }
      const foot = this.object.worldToLocal(this.bones.footL.getWorldPosition(W3));
      this.bones.hips.position.y += (this.at.footL.y - foot.y) / this.worldScale;
      this.bones.hips.position.z += (this.at.footL.z - foot.z) / this.worldScale;
    }
    const low = this.act === 'place' && this.aim ? THREE.MathUtils.clamp((0.95 - this.aim.y / this.ratio) * 1.05, 0, 0.95) : 0; this.bow = approach(this.bow, low, 4.5, dt);
    const work = (this.harvest ? squat * 1.09 : this.bow) + (this.act === 'hammer' ? 0.16 : this.act === 'cloth' ? 0.28 : 0); this.turn('chest', g.lean + breath * 0.008 + work, -g.twist * 1.7 + (this.act === 'hammer' ? Math.sin((t * 0.72 % 1) * 6.28) * 0.08 : 0), 0);
    const [wl, wr] = this.wanted(time); (['L', 'R'] as const).forEach((side, i) => { const go = this.reachTo[side]; if (!go) return; const q = this.toHand(go.at), into = i ? wr : wl, s = i ? -1 : 1; into[0] = q.x * s; into[1] = q.y - 0.02; into[2] = Math.max(0.1, q.z - 0.07); /* the wrist stops short, so that the palm meets the thing */ into[3] = 0.5; into[4] = go.grip === 'pinch' ? 0.2 : -0.25; into[5] = go.grip; });
    const rate = this.act === 'hammer' ? 26 : 6.5;
    this.hands.forEach((h, i) => { const w = i ? wr : wl; for (let k = 0; k < 5; k++) h[k] = approach(h[k] as number, w[k] as number, rate, dt); h[5] = w[5]; }); this.quick = Math.min(1, 9 * dt);
    this.object.updateMatrixWorld(); this.reach('L', this.hands[0]); this.reach('R', this.hands[1]);
    if (this.act === 'hammer') { const beat = Math.floor(t * 0.72 + 0.27); if (beat !== this.lastBeat) { this.strike += 1; this.lastBeat = beat; } }
    // Eyes and head find what the person is attending to
    let hx = Math.sin(t * 0.31) * 0.12, hy = Math.sin(t * 0.23) * 0.04;
    if (this.gaze) { const q = W1.copy(this.gaze); this.object.worldToLocal(q); hx = THREE.MathUtils.clamp(Math.atan2(q.x, q.z), -1.15, 1.15); hy = THREE.MathUtils.clamp(-Math.atan2(q.y - this.at.head.y - 0.08, Math.hypot(q.x, q.z)), -0.5, 0.5); }
    if (this.act === 'spin' && !this.gaze) hy = 0.25; if ((this.act === 'hammer' || this.act === 'cloth') && !this.gaze) { hy = 0.42; hx = 0; }
    if (squat) { hy = 0.38 - 0.55 * squat; hx *= 1 - 0.75 * squat; }
    this.turnHead[0] = approach(this.turnHead[0], hx, 4.2, dt); this.turnHead[1] = approach(this.turnHead[1], hy, 4.2, dt);
    this.shake = approach(this.shake, 0, 0.7, dt); this.nod = approach(this.nod, 0, 1.1, dt);
    const no = Math.sin(t * 7.5) * 0.2 * this.shake, yes = Math.max(0, Math.sin(t * 6)) * 0.22 * this.nod, lively = this.speaking ? 1 : 0;
    this.turn('neck', this.turnHead[1] * 0.4, this.turnHead[0] * 0.4 + no * 0.4, 0); this.turn('head', this.turnHead[1] * 0.6 + yes + Math.sin(t * 2.7) * 0.03 * lively, this.turnHead[0] * 0.6 + no * 0.6, Math.sin(t * 1.3) * 0.025 * (0.4 + lively));
    if (this.faces.length) this.express(time, dt);
  }
  private express(time: number, dt: number) {
    const set = (k: string, value: number) => this.faces.forEach(f => { const i = f.morphTargetDictionary?.[k]; if (i !== undefined && f.morphTargetInfluences) f.morphTargetInfluences[i] = value; });
    const shape = this.clock && this.cues ? MOUTH[shapeAt(this.cues, this.clock() + 0.03)] : {};
    SPEECH.forEach(k => { const w = shape[k] || 0; this.mouth[k] = approach(this.mouth[k] || 0, w, 20, dt); set(k, this.mouth[k]); });
    if (time > this.blinkAt + 0.17) this.blinkAt = time + 1.8 + ((time * 7.13 + this.seed) % 1) * 3.4;
    this.mouth.smile = approach(this.mouth.smile || 0, Math.max(0.14, this.smile), 2.5, dt); set('smile', this.mouth.smile * (this.clock ? 0.45 : 0.72)); // a full smile on moving lips looks forced
    set('blink', Math.min(1, Math.max(0, 1 - Math.abs(time - this.blinkAt - 0.08) / 0.075) + 0.13 + this.mouth.smile * 0.10)); this.surprise = approach(this.surprise, 0, 0.45, dt); set('browUp', Math.min(1, this.surprise) + (this.clock ? 0.15 + 0.25 * Math.max(0, Math.sin(time * 1.7)) : 0.05 + this.mouth.smile * 0.1) * (1 - Math.min(1, this.surprise)));
  }
  /** Where the hands meet, for something carried in front. */
  between(out = v()) { return this.bones.handL.getWorldPosition(out).add(this.bones.handR.getWorldPosition(W1)).multiplyScalar(0.5); }
  hand(side: 'L' | 'R') { return this.bones[this.fine ? `f31${side}` : `knuckle${side}`]; }
}
const ID = new THREE.Quaternion(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), QC = new THREE.Quaternion(), QO = new THREE.Quaternion(), QT = new THREE.Quaternion(), QI = new THREE.Quaternion(), E = new THREE.Euler();
const P = v(), SC = v(), A = v(), B = v(), C = v(), D = v(), F = v(), G = v(), W1 = v(), W2 = v(), W3 = v(), PALM = v(), THUMB = v(), OVER = v();
