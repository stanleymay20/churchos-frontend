import * as THREE from 'three';
import { Textures, tiled } from '../xr/assets';
import type { makeKit } from '../xr/world';

/** The workshop at Sinai, in metres. The materials are named in Exodus 25 and 35; the layout, tools and furniture are reconstruction. */
export const BENCH = { x: -0.9, z: -1.7, top: 0.8 }, HEARTH = { x: 4.6, z: -5.6 }, STONE = { x: 3.3, z: -5.9, top: 0.72 }, LOOM = { x: -3.1, z: 1.5 }, STORE = { x: -6.6, z: 0.4 }, STOOL = { x: 2.35, z: 2.5, top: 0.5 }, SPIN = { x: 1.5, z: 1.7 }, LOGS = { x: 8.2, z: -7.4 }, COILS = { x: 10.6, z: 3.4 };
const box = (x: number, z: number, cx: number, cz: number, rx: number, rz: number) => Math.abs(x - cx) < rx && Math.abs(z - cz) < rz;
export const TENTS: [number, number, number, number][] = [[17, -9, 0.7, 7], [12.5, 11.5, 2.6, 7.5], [22, 7, 2.0, 7], [25, -3.8, 1.2, 7.5], [-3, 13, 3.1, 8], [-13, 9.5, -2.4, 7], [-13, -8.5, -0.8, 7.5], [-1.5, -14.5, 0.1, 8], [8.5, -15.5, 0.3, 7], [31, 11, 2.2, 8], [33, -10, 0.9, 8], [-22, 1, -1.6, 8], [20, 19, 2.5, 8], [4, 22, 2.9, 7], [18, -20, 0.5, 8], [-12, 21, -2.8, 8], [-14, -21, -0.4, 7]];
export const blockedAt = (x: number, z: number): boolean => {
  if (box(x, z, BENCH.x, BENCH.z, 1.45, 0.72) || box(x, z, LOOM.x, LOOM.z, 0.55, 1.55) || Math.hypot(x - HEARTH.x, z - HEARTH.z) < 0.95 || Math.hypot(x - STONE.x, z - STONE.z) < 0.55 || Math.hypot(x - STOOL.x, z - STOOL.z) < 0.42 || box(x, z, STORE.x, STORE.z, 1.15, 2.7) || Math.hypot(x - LOGS.x, z - LOGS.z) < 1.0 || Math.hypot(x - COILS.x, z - COILS.z) < 0.55) return true;
  if ([[4.4, 3.6], [4.4, -3.6], [-4.6, 3.6], [-4.6, -3.6], [0, 3.7], [0, -3.7]].some(([a, b]) => Math.hypot(x - a, z - b) < 0.35)) return true;
  if (box(x, z, 5.6, 2.7, 0.75, 0.6) || Math.hypot(x - 7.4, z + 2.6) < 0.7) return true;
  return TENTS.some(([a, b, r, w]) => { const c = Math.cos(r), s = Math.sin(r), dx = x - a, dz = z - b, u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) < w / 2 + 0.5 && Math.abs(v) < 2.9; });
};

export const buildWorkshop = (t: Textures, kit: ReturnType<typeof makeKit>, tent: (w: number, d: number, peak: number) => THREE.BufferGeometry, golden: THREE.Texture) => {
  const group = new THREE.Group(), { add, block, at, merged, lathe, flame, bronze, gold, wood, char, fabric } = kit; gold.envMap = golden; gold.envMapIntensity = 0.6;
  const wool = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, normalMap: tiled(t.linenNormal, 9, 1.2), normalScale: new THREE.Vector2(1.5, 1.5) });
  const dye = { blue: wool('#1c3f8f'), purple: wool('#5a2170'), scarlet: wool('#a5121c'), white: wool('#e3d8c0') };
  const pale = new THREE.MeshStandardMaterial({ color: '#b98d5c', roughness: 0.85, normalMap: tiled(t.rockNormal, 0.4, 3), normalScale: new THREE.Vector2(0.35, 0.35), map: tiled(t.sandColor, 0.3, 2) });
  const cordStuff = new THREE.MeshStandardMaterial({ color: '#a98a5c', roughness: 1, normalMap: tiled(t.goatNormal, 14, 1), normalScale: new THREE.Vector2(1.4, 1.4) });
  const wicker = new THREE.MeshStandardMaterial({ color: '#9c7440', roughness: 1, normalMap: tiled(t.goatNormal, 7, 3), normalScale: new THREE.Vector2(1.6, 1.6), side: THREE.DoubleSide });
  const linen = new THREE.MeshStandardMaterial({ map: tiled(t.linenColor, 3, 3), normalMap: tiled(t.linenNormal, 3, 3), roughness: 0.95, side: THREE.DoubleSide }), goat = new THREE.MeshStandardMaterial({ map: tiled(t.goatColor, 6, 12), normalMap: tiled(t.goatNormal, 6, 12), roughness: 1, side: THREE.DoubleSide });
  let seed = 11; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  /** A twist of thread: loops gathered and folded, not a smooth ring. */
  const skein = (size = 1, strands = 5, along = 44, round = 7) => {
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < strands; k++) {
      const a = k / strands * Math.PI * 2, pts = Array.from({ length: 25 }, (_, i) => { const u = i / 24 * Math.PI * 2, tw = u * 2.5 + a; return new THREE.Vector3(Math.cos(u) * 0.105 + Math.cos(tw) * 0.02 * Math.cos(u), Math.sin(tw) * 0.021, Math.sin(u) * 0.052 + Math.cos(tw) * 0.02 * Math.sin(u)); });
      parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0, 24), true), along, 0.0145 * Math.sqrt(5 / strands), round, true));
    }
    parts.push(new THREE.TorusGeometry(0.036, 0.008, 6, 14).rotateY(Math.PI / 2).translate(0.105, 0, 0)); const g = merged(new THREE.Group(), parts, dye.white).geometry; g.scale(size, size, size); return g;
  };
  const twist = skein(), plain = skein(1, 3, 18, 4);
  // Awning: goat hair on poles, stirred by the wind
  const poles: THREE.BufferGeometry[] = [], posts: [number, number, number][] = [[4.4, 3.6, 2.5], [4.4, -3.6, 2.5], [-4.6, 3.6, 2.35], [-4.6, -3.6, 2.35], [0, 3.7, 2.75], [0, -3.7, 2.75]];
  posts.forEach(([x, z, h]) => poles.push(at(new THREE.CylinderGeometry(0.045, 0.06, h, 9), x, h / 2, z))); merged(group, poles, wood);
  const roof = new THREE.PlaneGeometry(9.8, 8, 46, 34), rp = roof.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), a = Math.abs(((x + 4.6) % 4.6) / 4.6 - 0.5) * 2, b = Math.abs(y) / 3.65; rp.setXYZ(i, x, 2.72 - Math.abs(x) * 0.07 - (1 - Math.min(1, a) ** 2) * (0.10 + 0.24 * Math.min(1, b)) - Math.max(0, b - 0.98) * 3.4, y); }
  roof.computeVertexNormals(); const cloth = fabric(t.goatColor, t.goatNormal, 16, 13, 0.0, '#ffe9cf'); cloth.onBeforeCompile = shader => { shader.uniforms.clock = breeze; shader.vertexShader = `uniform float clock;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
        float edge = smoothstep(1.5, 4.1, abs(position.z)); float gust = .5 + .5 * sin(clock * .41 + position.x * .2);
        transformed.y += (.03 + .10 * edge) * gust * (sin(clock * 1.7 + position.x * 1.1 + position.z * .7) + .4 * sin(clock * 3.9 + position.x * 2.7)) - .03;`); }; cloth.customProgramCacheKey = () => 'awning';
  cloth.emissive.set('#8a6240'); cloth.emissiveIntensity = 0.8; cloth.emissiveMap = cloth.map; // sun coming through the weave
  add(group, roof, cloth);
  const ropes: THREE.BufferGeometry[] = [], pegs: THREE.BufferGeometry[] = [];
  posts.forEach(([x, z, h]) => { const s = Math.sign(z), a = new THREE.Vector3(x, h, z), b = new THREE.Vector3(x * 1.12, 0, z + s * 2.0); ropes.push(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, 0.011, 5)); pegs.push(at(new THREE.CylinderGeometry(0.02, 0.012, 0.22, 5), b.x, 0.06, b.z)); }); merged(group, ropes, cordStuff); merged(group, pegs, wood);

  const shade = new THREE.PointLight('#ffdcb4', 5.5, 7.5, 1.5); shade.position.set(3.0, 1.9, 2.4); group.add(shade); // sand throws light back up under the awning
  // Bench, with the marks of work on it
  const B = BENCH; add(group, block(2.5, 0.07, 0.95, 0.012), pale, B.x, B.top - 0.035, B.z); merged(group, [-1, 1].flatMap(a => [-1, 1].map(b => at(block(0.09, B.top - 0.07, 0.09, 0.01), B.x + a * 1.1, (B.top - 0.07) / 2, B.z + b * 0.36))), wood); add(group, block(2.2, 0.06, 0.06, 0.01), wood, B.x, 0.25, B.z);
  // Upright loom with a half-made curtain
  const L = LOOM; merged(group, [at(new THREE.CylinderGeometry(0.05, 0.06, 2.1, 9), L.x, 1.05, L.z - 1.25), at(new THREE.CylinderGeometry(0.05, 0.06, 2.1, 9), L.x, 1.05, L.z + 1.25), at(new THREE.CylinderGeometry(0.045, 0.045, 2.8, 9).rotateX(Math.PI / 2), L.x, 2.02, L.z), at(new THREE.CylinderGeometry(0.035, 0.035, 2.7, 9).rotateX(Math.PI / 2), L.x + 0.05, 0.95, L.z), at(new THREE.CylinderGeometry(0.045, 0.045, 2.6, 9).rotateX(Math.PI / 2), L.x, 0.22, L.z)], wood);
  const warp: THREE.BufferGeometry[] = []; for (let i = 0; i < 92; i++) warp.push(at(new THREE.CylinderGeometry(0.0022, 0.0022, 0.98, 3), L.x + (i % 2) * 0.02, 0.71, L.z - 1.1 + i * 0.0242)); merged(group, warp, new THREE.MeshStandardMaterial({ color: '#dccdae', roughness: 1 }));
  const web = new THREE.PlaneGeometry(2.22, 0.84, 30, 10).rotateY(Math.PI / 2); add(group, web, new THREE.MeshStandardMaterial({ map: tiled(t.embroideryColor, 0.9, 0.32), normalMap: tiled(t.embroideryNormal, 0.9, 0.32), roughness: 0.95, side: THREE.DoubleSide }), L.x + 0.012, 1.6, L.z);
  // Baskets
  const basket = lathe([[0, 0.012], [0.2, 0.012], [0.235, 0.05], [0.275, 0.17], [0.285, 0.29], [0.305, 0.325], [0.29, 0.335], [0.262, 0.29], [0.25, 0.17], [0.2, 0.05], [0, 0.04]], 30);
  { const p = basket.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) + Math.sin(a * 3) * 0.008); } basket.computeVertexNormals(); }
  const baskets: THREE.BufferGeometry[] = [], piles: Record<keyof typeof dye, THREE.BufferGeometry[]> = { blue: [], purple: [], scarlet: [], white: [] }, tones = ['blue', 'purple', 'scarlet', 'white'] as const;
  const fill = (x: number, z: number, s: number, colour: keyof typeof dye, heap: number) => {
    baskets.push(basket.clone().rotateY(r() * 6).scale(s, s, s).translate(x, 0, z)); const n = 7 + heap * 7;
    for (let i = 0; i < n; i++) { const up = i / n, a = r() * 6.28, d = Math.sqrt(r()) * 0.16 * s * (1 - up * 0.6); piles[colour].push(plain.clone().rotateX((r() - 0.5) * 1.2).rotateZ((r() - 0.5) * 1.1).rotateY(r() * 6.28).translate(x + Math.cos(a) * d, 0.25 * s + up * (0.11 + heap * 0.10) * s, z + Math.sin(a) * d)); }
    if (heap > 1) for (let i = 0; i < 4; i++) { const a = r() * 6.28; piles[colour].push(plain.clone().rotateX((r() - 0.5) * 0.4).rotateY(r() * 6.28).translate(x + Math.cos(a) * 0.4 * s, 0.03, z + Math.sin(a) * 0.4 * s)); } // spilled over
  };
  const S = STORE; for (let j = 0; j < 7; j++) for (let i = 0; i < 2; i++) fill(S.x + 0.55 - i * 0.72 + (r() - 0.5) * 0.12, S.z - 2.25 + j * 0.74 + (r() - 0.5) * 0.12, 0.95 + r() * 0.25, tones[(j + i * 2) % 4], 1 + (r() > 0.45 ? 1 : 0));
  fill(5.45, 2.95, 1, 'purple', 1); fill(5.85, 2.4, 0.9, 'blue', 1); fill(-3.2, -0.6, 0.9, 'white', 1);
  // The cloth she draws back
  const cover = new THREE.PlaneGeometry(2.0, 5.4, 22, 40).rotateX(-Math.PI / 2), cp = cover.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), z = cp.getZ(i), e = Math.max(0, Math.abs(z) - 2.3) / 0.4, f = Math.max(0, Math.abs(x) - 0.7) / 0.3; cp.setY(i, 0.62 + 0.06 * Math.sin(z * 8.3) * Math.cos(x * 4) + 0.02 * Math.sin(z * 19) - 0.5 * Math.min(1, e) ** 1.4 - 0.5 * Math.min(1, f) ** 1.5); }
  cover.computeVertexNormals(); const veil = new THREE.Mesh(cover, goat); veil.castShadow = true; veil.position.set(S.x + 0.2, 0.02, S.z); group.add(veil);
  merged(group, baskets, wicker); tones.forEach(k => { if (piles[k].length) merged(group, piles[k], dye[k]); });
  // Folded cloth, skins, boards and jars behind and beside
  const fold = (w: number, d: number, n: number) => { const g: THREE.BufferGeometry[] = []; for (let i = 0; i < n; i++) g.push(at(block(w - r() * 0.03, 0.028, d - r() * 0.03, 0.012), (r() - 0.5) * 0.015, 0.016 + i * 0.029, (r() - 0.5) * 0.015)); return g; };
  merged(group, fold(0.6, 0.45, 9).map(g => at(g, S.x - 0.9, 0, S.z + 3.2)), linen); merged(group, fold(0.65, 0.5, 7).map(g => at(g, S.x - 0.1, 0, S.z + 3.25)), goat); merged(group, fold(0.7, 0.55, 6).map(g => at(g, S.x + 0.8, 0, S.z + 3.3)), new THREE.MeshStandardMaterial({ color: '#8c2f20', roughness: 0.8, normalMap: t.rockNormal }));
  const boards: THREE.BufferGeometry[] = []; for (let i = 0; i < 9; i++) boards.push(new THREE.BoxGeometry(4.5, 0.09, 0.32).rotateY((r() - 0.5) * 0.05).translate(-1.4 + (r() - 0.5) * 0.2, 0.05 + Math.floor(i / 3) * 0.1, -4.6 - (i % 3) * 0.36)); merged(group, boards, pale);
  const jar = lathe([[0, 0], [0.1, 0], [0.2, 0.14], [0.24, 0.32], [0.19, 0.48], [0.095, 0.56], [0.1, 0.62], [0.125, 0.65], [0.1, 0.65], [0.07, 0.56], [0, 0.5]], 26), clay = new THREE.MeshStandardMaterial({ color: '#a8633d', roughness: 0.95, normalMap: t.rockNormal, normalScale: new THREE.Vector2(0.25, 0.25) });
  merged(group, [[7.3, -2.8, 1], [7.7, -2.4, 0.8], [7.2, -2.2, 0.7], [14.5, 9.2, 0.9], [19, -6.4, 1]].map(([x, z, s]) => jar.clone().scale(s, s, s).translate(x, 0, z)), clay);
  // Hearth, stone and the vessel being worked
  const stone = new THREE.MeshStandardMaterial({ map: t.rockColor, normalMap: t.rockNormal, roughness: 1 }), ring: THREE.BufferGeometry[] = []; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28; ring.push(new THREE.IcosahedronGeometry(0.15 + r() * 0.05, 1).scale(1, 0.8, 1).rotateY(r() * 6).translate(HEARTH.x + Math.cos(a) * 0.62, 0.09, HEARTH.z + Math.sin(a) * 0.62)); } merged(group, ring, stone);
  add(group, new THREE.CylinderGeometry(0.55, 0.55, 0.07, 22), new THREE.MeshStandardMaterial({ color: '#4b3a30', roughness: 1, emissive: '#ff4a0c', emissiveIntensity: 0.6, emissiveMap: t.rockColor, map: t.rockColor }), HEARTH.x, 0.05, HEARTH.z);
  const logs: THREE.BufferGeometry[] = []; for (let i = 0; i < 6; i++) logs.push(new THREE.CylinderGeometry(0.045, 0.055, 0.7, 7).rotateZ(Math.PI / 2 + (r() - 0.5) * 0.4).rotateY(r() * 6).translate(HEARTH.x + (r() - 0.5) * 0.2, 0.13 + i * 0.03, HEARTH.z + (r() - 0.5) * 0.2)); merged(group, logs, char);
  const fires = [[0, 0.8, 0], [0.2, 0.5, 0.1], [-0.2, 0.6, -0.1], [0.05, 0.55, 0.2]].map(([x, s, z]) => flame(group, s, HEARTH.x + x, 0.12, HEARTH.z + z, 0.95)), glow = new THREE.PointLight('#ff8a3a', 9, 8, 1.8); glow.position.set(HEARTH.x, 0.8, HEARTH.z); group.add(glow);
  add(group, new THREE.IcosahedronGeometry(0.42, 2).scale(1, 0.9, 0.85), stone, STONE.x, 0.36, STONE.z); add(group, lathe([[0.02, 0.05], [0.12, 0.03], [0.21, 0.02], [0.245, 0.05], [0.25, 0.075], [0.235, 0.075], [0.2, 0.045], [0.02, 0.06]], 30), bronze, STONE.x, STONE.top - 0.02, STONE.z);
  const pile: THREE.BufferGeometry[] = []; for (let i = 0; i < 26; i++) pile.push(new THREE.CylinderGeometry(0.045 + r() * 0.03, 0.05 + r() * 0.03, 0.9 + r() * 0.3, 7).rotateZ(Math.PI / 2).rotateY((r() - 0.5) * 0.35).translate(LOGS.x + (r() - 0.5) * 0.1, 0.06 + Math.floor(i / 7) * 0.11, LOGS.z - 0.42 + (i % 7) * 0.14)); merged(group, pile, wood);
  // Stool, mats
  add(group, new THREE.CylinderGeometry(0.24, 0.21, 0.5, 16), wicker, STOOL.x, 0.25, STOOL.z); add(group, new THREE.PlaneGeometry(2.6, 1.9).rotateX(-Math.PI / 2), tiledMat(t, '#a87f5e'), SPIN.x - 0.1, 0.012, SPIN.z + 0.2).castShadow = false; add(group, new THREE.PlaneGeometry(2.9, 1.6).rotateX(-Math.PI / 2), tiledMat(t, '#7c6a52'), BENCH.x, 0.010, BENCH.z + 1.0).castShadow = false;
  // Tents close by, each a little different
  const near = TENTS.map(([x, z, yaw, w], i) => tent(w, 4.8, 2.3 + (i % 3) * 0.15).rotateY(yaw).translate(x, 0, z)), dark = new THREE.MeshStandardMaterial({ map: tiled(t.goatColor, 0.7, 0.7), normalMap: tiled(t.goatNormal, 0.7, 0.7), roughness: 1, side: THREE.DoubleSide }), light = dark.clone(); light.color.set('#d6b48a'); merged(group, near.filter((_, i) => i % 3), dark); merged(group, near.filter((_, i) => i % 3 === 0), light);
  merged(group, TENTS.flatMap(([x, z, yaw, w]) => [-0.32, 0, 0.32].map(k => new THREE.CylinderGeometry(0.035, 0.04, 1.6, 6).translate(k * w, 0.8, 2.3).rotateY(yaw).translate(x, 0, z))), wood);
  // Acacia and desert broom
  const leaf = new THREE.MeshStandardMaterial({ map: leaves(), alphaTest: 0.3, side: THREE.DoubleSide, roughness: 1 }), trunks: THREE.BufferGeometry[] = [], crowns: THREE.BufferGeometry[] = [], bushes: THREE.BufferGeometry[] = [];
  [[14, -14, 1.1], [28, 3, 1.3], [-18, 13, 1], [9, 17.5, 0.9], [37, -3, 1.2], [-9, -17, 1.1]].forEach(([x, z, s]) => {
    for (let b = 0; b < 4; b++) { const a = b * 1.57 + r(), q = new THREE.Vector3(Math.cos(a) * 1.5 * s, (2.7 + r() * 0.5) * s, Math.sin(a) * 1.5 * s); trunks.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(q.x * 0.12, 0.9 * s, q.z * 0.12), new THREE.Vector3(q.x * 0.55, 1.9 * s, q.z * 0.55), q]), 10, 0.055 * s, 6).translate(x, 0, z)); }
    for (let k = 0; k < 34; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 2.3 * s; crowns.push(new THREE.PlaneGeometry(1.5 * s, 1.1 * s).rotateX(-1.35 + (r() - 0.5) * 0.7).rotateY(r() * 6.28).translate(x + Math.cos(a) * d, (3.05 + (1 - (d / (2.3 * s)) ** 2) * 0.55 + (r() - 0.5) * 0.35) * s, z + Math.sin(a) * d)); }
  });
  for (let k = 0; k < 46; k++) { const a = r() * 6.28, d = 12 + r() * 34, x = Math.cos(a) * d, z = Math.sin(a) * d; if (blockedAt(x, z) || Math.abs(z) < 2.5) continue; const k2 = 0.7 + r() * 0.8; for (let i = 0; i < 4; i++) bushes.push(new THREE.PlaneGeometry(1.0 * k2, 0.75 * k2).rotateX((r() - 0.5) * 0.3).rotateY(i * 0.8 + r()).translate(x, 0.35 * k2, z)); }
  merged(group, trunks, wood); merged(group, crowns, leaf); merged(group, bushes, new THREE.MeshStandardMaterial({ map: broom(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 1 }));
  // Worn ground and footprints where people really walk
  const worn = new THREE.Mesh(new THREE.PlaneGeometry(56, 56).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: footmarks(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); worn.position.set(6, 0.006, 0); worn.receiveShadow = true; group.add(worn);
  const smoke = Array.from({ length: 9 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t.smoke, color: '#9a9187', transparent: true, depthWrite: false, opacity: 0 })); s.raycast = () => undefined; s.userData.i = i; group.add(s); return s; });
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(Array.from({ length: 420 }, (_, i) => (i % 3 === 1 ? r() * 2.6 : (r() - 0.5) * 16))), 3)), new THREE.PointsMaterial({ color: '#ffe6bf', size: 0.012, transparent: true, opacity: 0.45, depthWrite: false })); dust.raycast = () => undefined; group.add(dust);

  // Things that can be picked up
  const objects: Record<string, THREE.Object3D> = {}, thing = (id: string, make: (g: THREE.Group) => void) => { const g = new THREE.Group(); g.userData.thing = id; make(g); objects[id] = g; group.add(g); return g; };
  thing('scarlet', g => { add(g, twist, dye.scarlet, 0, 0.022, 0); add(g, twist.clone().rotateY(0.5), dye.scarlet, 0.01, 0.058, 0.012); });
  thing('blue', g => { add(g, twist, dye.blue, 0, 0.022, 0); add(g, twist.clone().rotateY(-0.4), dye.blue, 0, 0.058, 0); });
  const whorl = (g: THREE.Object3D) => { add(g, new THREE.CylinderGeometry(0.0055, 0.004, 0.30, 8), wood); add(g, lathe([[0.005, -0.016], [0.028, -0.012], [0.031, 0], [0.026, 0.012], [0.005, 0.015]], 20), new THREE.MeshStandardMaterial({ color: '#8b7a66', roughness: 0.7 }), 0, 0.10, 0); add(g, lathe([[0.006, -0.08], [0.019, -0.04], [0.021, 0.01], [0.007, 0.07]], 16), dye.scarlet); };
  thing('spindle', g => { const h = new THREE.Group(); whorl(h); h.rotation.z = Math.PI / 2; h.position.y = 0.032; g.add(h); });
  thing('gold', g => { add(g, lathe([[0, 0], [0.09, 0.004], [0.13, 0.03], [0.125, 0.032], [0.085, 0.012], [0, 0.009]], 28), clay); for (let i = 0; i < 9; i++) add(g, new THREE.TorusGeometry(0.014 + r() * 0.012, 0.0032, 8, 22).rotateX(1.3 + r() * 0.5).rotateY(r() * 6), gold, (r() - 0.5) * 0.12, 0.018 + r() * 0.012, (r() - 0.5) * 0.12); });
  thing('mirror', g => { add(g, new THREE.CylinderGeometry(0.095, 0.095, 0.008, 40), new THREE.MeshStandardMaterial({ color: '#d59a55', metalness: 1, roughness: 0.16 }), 0, 0.012, 0); add(g, new THREE.CylinderGeometry(0.011, 0.014, 0.13, 10).rotateX(Math.PI / 2), bronze, 0, 0.012, 0.155); });
  thing('board', g => { add(g, block(0.34, 0.05, 0.12, 0.004), pale, 0, 0.026, 0); });
  thing('linen', g => { fold(0.26, 0.2, 4).forEach(x => add(g, x, linen)); }); thing('goat', g => { fold(0.28, 0.21, 3).forEach(x => add(g, x, goat)); });
  // A stone held in the hand, not a hammer with a handle: see the evidence entry
  const cobble = () => { const c = new THREE.IcosahedronGeometry(0.05, 4), q = c.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 1 + Math.sin(x * 61 + y * 23) * 0.035 + Math.sin(z * 47 - x * 31) * 0.03; q.setXYZ(i, x * k * 0.92, Math.max(-0.043, y * k * 1.12), z * k * 0.86); } c.computeVertexNormals(); return c; }, pebble = new THREE.MeshStandardMaterial({ color: '#8f8a82', normalMap: t.rockNormal, roughness: 0.75 });
  thing('hammer', g => { add(g, cobble(), pebble, 0, 0.042, 0); });
  const coil = (g: THREE.Group) => { for (let i = 0; i < 6; i++) add(g, new THREE.TorusGeometry(0.15 + (i % 2) * 0.012, 0.0125, 7, 34).rotateX(Math.PI / 2), cordStuff, (i % 3) * 0.004, 0.014 + i * 0.022, (i % 2) * 0.006); [0, 2.1, 4.2].forEach(a => add(g, new THREE.TorusGeometry(0.075, 0.009, 6, 16).scale(0.42, 1, 1).rotateY(-a), cordStuff, Math.cos(a) * 0.155, 0.07, Math.sin(a) * 0.155)); };
  ['coil1', 'coil2', 'coil3'].forEach(id => thing(id, coil));
  thing('wood', g => { for (let i = 0; i < 6; i++) add(g, new THREE.CylinderGeometry(0.03 + r() * 0.012, 0.035 + r() * 0.012, 0.62, 7).rotateZ(Math.PI / 2), wood, 0, 0.035 + Math.floor(i / 3) * 0.06, -0.07 + (i % 3) * 0.07); });
  thing('bundle', g => { add(g, twist.clone().scale(1.5, 1.5, 1.5), dye.purple, 0, 0.04, 0); add(g, twist.clone().scale(1.5, 1.5, 1.5).rotateY(0.6), dye.blue, 0, 0.09, 0); });
  const spinning = new THREE.Group(); whorl(spinning); group.add(spinning); const thread = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: '#c22a30' })); thread.frustumCulled = false; group.add(thread);
  const tool = new THREE.Group(); add(tool, cobble(), pebble); group.add(tool);
  let open = 0, target = 0, heat = 1;
  return {
    group, objects, spinning, thread, tool, veil,
    draw: () => { target = 1; }, cover: () => { target = 0; open = 0; }, feed: () => { heat = 2.2; },
    update: (time: number, dt: number) => {
      breeze.value = time; open += (target - open) * (1 - Math.exp(-1.6 * dt)); heat += (1 - heat) * dt * 0.05;
      veil.position.x = STORE.x + 0.2 - open * 1.35; veil.scale.x = 1 - open * 0.72; veil.position.y = 0.02 - open * 0.12;
      fires.forEach((f, i) => f.scale.setScalar(0.85 + 0.25 * heat + Math.sin(time * 3 + i) * 0.03)); glow.intensity = 7 * heat * (0.85 + Math.sin(time * 11) * 0.08 + Math.sin(time * 17.3) * 0.08);
      smoke.forEach(s => { const k = (time * 0.09 + s.userData.i / 9) % 1; s.position.set(HEARTH.x + k * k * 4, 0.9 + k * 6, HEARTH.z + Math.sin(time * 0.4 + s.userData.i) * k * 0.8); s.scale.setScalar(0.5 + k * 3.2); (s.material as THREE.SpriteMaterial).opacity = Math.min(1, k * 6) * (1 - k) ** 1.5 * 0.24 * heat; });
      dust.position.set((time * 0.12) % 4 - 2, Math.sin(time * 0.3) * 0.1, Math.sin(time * 0.17) * 0.5);
    },
  };
};
const breeze = { value: 0 };
const tiledMat = (t: Textures, tint: string) => new THREE.MeshStandardMaterial({ map: tiled(t.linenColor, 2, 1.4), normalMap: tiled(t.linenNormal, 5, 4), color: tint, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 });
const canvas = (w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) => { const e = document.createElement('canvas'); e.width = w; e.height = h; paint(e.getContext('2d') as CanvasRenderingContext2D); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** Desert broom: many thin, nearly leafless twigs rising from one root. */
export const broom = () => canvas(256, 192, c => { let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; c.lineCap = 'round'; for (let i = 0; i < 150; i++) { let x = 128 + (r() - 0.5) * 22, y = 190, a = -Math.PI / 2 + (r() - 0.5) * 1.9; const n = 10 + r() * 12; c.strokeStyle = `hsl(${52 + r() * 26},${16 + r() * 14}%,${27 + r() * 24}%)`; c.lineWidth = 1.1 + r() * 1.6; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < n; k++) { a += (r() - 0.5) * 0.35; x += Math.cos(a) * 9; y += Math.sin(a) * 9; c.lineTo(x, y); } c.stroke(); } });
export const leaves = () => canvas(256, 192, c => { let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 620; i++) { const a = r() * 6.28, d = Math.sqrt(r()); c.fillStyle = `hsl(${60 + r() * 26},${24 + r() * 14}%,${30 + r() * 24}%)`; c.save(); c.translate(128 + Math.cos(a) * d * 116, 96 + Math.sin(a) * d * 84); c.rotate(r() * 6); c.fillRect(-7, -2.2, 14, 4.4); c.restore(); } });
const footmarks = () => canvas(2048, 2048, c => {
  let s = 9; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, P = (x: number, z: number): [number, number] => [(x - 6 + 28) / 56 * 2048, (z + 28) / 56 * 2048];
  const ways: [number, number][][] = [[[34, 0], [15, 0.4], [6, 0.6], [3, 0.9]], [[10.4, 2.7], [6.8, 1.6], [2, 0], [-0.8, -0.6]], [[8, -6.3], [5.8, -4.4], [3.4, -4.6]], [[2.4, 1], [-1.6, 0], [-5.2, 0.4]], [[14, 9], [8, 4], [4, 1.4]], [[6, 0.5], [14, -7]], [[-5, 3.6], [-10, 8]], [[4, -8], [0, -12]], [[16, 1], [22, 4]]];
  ways.forEach(w => { for (let pass = 0; pass < 5; pass++) { c.beginPath(); w.forEach(([x, z], i) => { const [a, b] = P(x + (r() - 0.5) * 0.7, z + (r() - 0.5) * 0.7); if (i) c.lineTo(a, b); else c.moveTo(a, b); }); c.strokeStyle = 'rgba(96,66,40,.055)'; c.lineWidth = 34 + r() * 30; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
    for (let k = 0; k < w.length - 1; k++) { const [ax, az] = w[k], [bx, bz] = w[k + 1], d = Math.hypot(bx - ax, bz - az), n = Math.floor(d / 0.16); for (let i = 0; i < n; i++) { const f = i / n, side = (i % 2 ? 1 : -1) * 0.11 + (r() - 0.5) * 1.1, x = ax + (bx - ax) * f - (bz - az) / d * side, z = az + (bz - az) * f + (bx - ax) / d * side, [a, b] = P(x, z), back = r() > 0.5 ? Math.PI : 0; c.save(); c.translate(a, b); c.rotate(Math.atan2(bz - az, bx - ax) + back + (r() - 0.5) * 0.4); c.fillStyle = `rgba(58,38,22,${0.14 + r() * 0.16})`; c.beginPath(); c.ellipse(0, 0, 4.8, 1.8, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,232,196,.10)'; c.beginPath(); c.ellipse(1.2, 1.8, 4.4, 0.8, 0, 0, 7); c.fill(); c.restore(); } } });
  const g = c.createRadialGradient(...P(0, 0), 60, ...P(0, 0), 230); g.addColorStop(0, 'rgba(96,66,40,.20)'); g.addColorStop(1, 'rgba(96,66,40,0)'); c.fillStyle = g; c.fillRect(0, 0, 2048, 2048);
});
