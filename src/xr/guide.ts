import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import cuesJson from '../data/guide.cues.json';
import { Textures, tiled } from './assets';
import type { Sound } from './sound';

type Cue = [number, string];
const CUES = cuesJson as unknown as Record<string, { seconds: number; cues: Cue[] }>;
/** Rhubarb's mouth shapes, expressed with the character's own expression controls. */
export const MOUTH: Record<string, Partial<Record<string, number>>> = {
  A: { press: 0.45 }, B: { jawOpen: 0.10, wide: 0.35, lipsApart: 0.30 }, C: { jawOpen: 0.34, wide: 0.20, lipsApart: 0.15 },
  D: { jawOpen: 0.60, wide: 0.10 }, E: { jawOpen: 0.30, pucker: 0.35 }, F: { jawOpen: 0.12, pucker: 0.80 },
  G: { jawOpen: 0.06, lipsApart: 0.25, press: 0.10 }, H: { jawOpen: 0.26, wide: 0.12 }, X: {},
};
export const shapeAt = (cues: Cue[], time: number): string => {
  let low = 0, high = cues.length - 1, found = 'X';
  while (low <= high) { const mid = (low + high) >> 1; if (cues[mid][0] <= time) { found = cues[mid][1]; low = mid + 1; } else high = mid - 1; }
  return found;
};
export interface Guide {
  object: THREE.Group; speak(id: string, sound: Sound | null): Promise<void>; quiet(): void; speaking(): boolean;
  update(time: number, dt: number, viewer: THREE.Vector3): void;
}
const SPEECH = ['jawOpen', 'wide', 'pucker', 'lipsApart', 'press'];

export const loadGuide = async (t: Textures): Promise<Guide> => {
  // Zipped, and unpacked by the browser itself, so the site needs no WebAssembly permission in its security policy.
  const file = await fetch(`${process.env.PUBLIC_URL || ''}/models/guide.glb.gz`);
  if (!file.ok) throw new Error('guide');
  let data = await file.arrayBuffer();
  // Some hosts unzip it on the way, so look at the first bytes rather than assume
  if (new Uint8Array(data)[0] === 0x1f) data = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { scene } = await new GLTFLoader().parseAsync(data, '');
  const object = new THREE.Group(); object.add(scene);
  const faces: THREE.Mesh[] = [], bones: Record<string, THREE.Object3D> = {}, rest: Record<string, THREE.Quaternion> = {};
  scene.traverse(o => {
    if ((o as THREE.Bone).isBone) { bones[o.name] = o; rest[o.name] = o.quaternion.clone(); }
    const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    if (m.morphTargetDictionary) faces.push(m);
    const material = m.material as THREE.MeshStandardMaterial, name = material.name;
    material.envMapIntensity = name === 'eyes' ? 1 : 0.7;
    if (name === 'hair') { material.transparent = false; material.alphaTest = 0.4; material.depthWrite = true; material.side = THREE.DoubleSide; m.castShadow = false; }
    if (['tunic', 'scarf', 'sash'].includes(name)) { material.normalMap = tiled(t.linenNormal, 1, 1); material.normalScale.set(0.55, 0.55); material.map = tiled(t.linenColor, 1, 1); material.color.set(name === 'tunic' ? '#b99a74' : name === 'scarf' ? '#efe5d2' : '#7d2f26'); material.side = THREE.DoubleSide; }
    // Soften the shading baked into the cloth, and grey the beard a little
    const shade = m.geometry.attributes.color as THREE.BufferAttribute | undefined, floor = name === 'hair' ? 0.25 : 0.82;
    if (shade) { for (let i = 0; i < shade.count; i++) for (let k = 0; k < 3; k++) shade.setComponent(i, k, floor + (1 - floor) * shade.getComponent(i, k)); shade.needsUpdate = true; }
    if (name === 'eyes') { material.roughness = 0.08; }
    if (name === 'skin') { material.roughness = 0.58; material.normalScale.set(0.9, 0.9); }
  });
  // A soft light that travels with him, so his face reads in the shade of the tent
  const key = new THREE.PointLight('#ffe6c8', 2.6, 4.5, 1.6); key.position.set(0.7, 1.95, 1.5); object.add(key);
  const set = (key: string, value: number) => faces.forEach(f => { const i = f.morphTargetDictionary?.[key]; if (i !== undefined && f.morphTargetInfluences) f.morphTargetInfluences[i] = value; });
  const now: Record<string, number> = {}; let line: { id: string; time(): number; stop(): void } | null = null, turn = 0;
  const q = new THREE.Quaternion(), e = new THREE.Euler(), local = new THREE.Vector3(), spot = new THREE.Vector3();
  const pose = (name: string, x: number, y: number, z: number) => { const b = bones[name]; if (b) b.quaternion.copy(rest[name]).multiply(q.setFromEuler(e.set(x, y, z))); };
  let nextBlink = 2, look = 0, nod = 0;
  return {
    object, speaking: () => Boolean(line), quiet: () => { line?.stop(); line = null; },
    speak: async (id, sound) => {
      const token = ++turn; line?.stop(); line = null;
      const base = `${process.env.PUBLIC_URL || ''}/audio/guide/${id}.mp3`; object.getWorldPosition(spot);
      try { if (sound && sound.isOn()) { const playing = await sound.play(base, [spot.x, spot.y + 1.6, spot.z]); if (token !== turn) { playing.stop(); return; } line = { id, ...playing }; await playing.ended; if (token === turn) line = null; return; } } catch { /* fall through to a silent reading */ }
      const began = performance.now(); line = { id, time: () => (performance.now() - began) / 1000, stop: () => undefined };
      await new Promise(resolve => { setTimeout(resolve, (CUES[id]?.seconds || 0) * 1000); }); if (token === turn) line = null;
    },
    update: (time, dt, viewer) => {
      const talk = line && CUES[line.id] ? CUES[line.id] : null, target = talk && line ? MOUTH[shapeAt(talk.cues, line.time() + 0.03)] : {};
      SPEECH.forEach(k => { const want = target[k] || 0; now[k] = (now[k] || 0) + (want - (now[k] || 0)) * Math.min(1, dt * (want > (now[k] || 0) ? 24 : 17)); set(k, now[k]); });
      if (time > nextBlink + 0.17) nextBlink = time + 2.2 + ((time * 7.13) % 1) * 3.4;
      set('blink', Math.max(0, 1 - Math.abs(time - nextBlink - 0.08) / 0.075)); set('smile', talk ? 0.10 : 0.16); set('browUp', talk ? 0.18 + 0.22 * Math.max(0, Math.sin(time * 1.7)) : 0.05);
      object.getWorldPosition(spot); local.copy(viewer).sub(spot); const distance = Math.hypot(local.x, local.z), near = distance < 9;
      const want = near ? Math.atan2(local.x, local.z) - object.rotation.y : 0, angle = Math.atan2(Math.sin(want), Math.cos(want));
      if (near && Math.abs(angle) > 0.5) object.rotation.y += angle * Math.min(1, dt * 0.9);
      look += (THREE.MathUtils.clamp(angle, -0.85, 0.85) - look) * Math.min(1, dt * 3.2);
      const pitch = near ? THREE.MathUtils.clamp(Math.atan2(viewer.y - (spot.y + 1.64), Math.max(0.6, distance)), -0.35, 0.35) : 0; nod += (pitch - nod) * Math.min(1, dt * 3);
      const life = talk ? 1 : 0.4, breath = Math.sin(time * 1.45);
      pose('chest', 0.006 * breath, look * 0.08 + Math.sin(time * 0.43) * 0.012, Math.sin(time * 0.31) * 0.008);
      pose('neck', -nod * 0.35 + Math.sin(time * 1.1) * 0.012 * life, look * 0.36, 0);
      pose('head', -nod * 0.6 + (Math.sin(time * 1.9) * 0.026 + Math.sin(time * 3.1) * 0.012) * life, look * 0.54 + Math.sin(time * 0.77) * 0.03 * life, Math.sin(time * 0.9) * 0.022 * life);
      const g = talk ? 0.5 + 0.5 * Math.sin(time * 1.25) : 0; pose('foreR', -0.20 * g - breath * 0.006, 0, 0); pose('foreL', -0.10 * (talk ? 0.5 + 0.5 * Math.sin(time * 0.9 + 2) : 0) - breath * 0.006, 0, 0);
    },
  };
};
