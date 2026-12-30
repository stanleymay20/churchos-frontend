import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ALTAR, ARK, BASIN, COURT, CUBIT, INCENSE, LAMPSTAND, TABLE, TENT, TENT_WEST_X, VEIL_X } from './plan';

/** Everything below is built in cubits and scaled to metres by the root group. */
const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const canvasTexture = (size: number, draw: (c: CanvasRenderingContext2D, n: number) => void, repeat?: [number, number]) => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d') as CanvasRenderingContext2D, size);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (repeat) t.repeat.set(...repeat);
  return t;
};
const weave = (base: string, dark: string) => (c: CanvasRenderingContext2D, n: number) => {
  c.fillStyle = base; c.fillRect(0, 0, n, n);
  c.strokeStyle = dark; c.lineWidth = 1;
  for (let i = 0; i < n; i += 4) {
    c.globalAlpha = 0.10 + 0.08 * Math.sin(i);
    c.beginPath(); c.moveTo(i, 0); c.lineTo(i, n); c.moveTo(0, i); c.lineTo(n, i); c.stroke();
  }
  c.globalAlpha = 1;
};
/** Blue, purple, scarlet and white linen: the colours Exodus names. The pattern is ours. */
const embroidery = (c: CanvasRenderingContext2D, n: number) => {
  const colours = ['#24407f', '#5b2a6d', '#9c2430', '#e9dfc9'];
  const band = n / 8;
  for (let i = 0; i < 8; i++) {
    c.fillStyle = colours[i % 4]; c.fillRect(i * band, 0, band, n);
    c.fillStyle = i % 4 === 3 ? '#9c7a35' : '#d9b765';
    for (let y = band / 2; y < n; y += band) {
      c.beginPath(); c.moveTo((i + 0.5) * band, y - band * 0.28); c.lineTo((i + 0.72) * band, y);
      c.lineTo((i + 0.5) * band, y + band * 0.28); c.lineTo((i + 0.28) * band, y); c.fill();
    }
  }
  c.globalAlpha = 0.14; c.strokeStyle = '#000';
  for (let y = 0; y < n; y += 3) { c.beginPath(); c.moveTo(0, y); c.lineTo(n, y); c.stroke(); }
  c.globalAlpha = 1;
};
const sand = (c: CanvasRenderingContext2D, n: number) => {
  const r = rng(7);
  c.fillStyle = '#c9a676'; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = r() > 0.5 ? 'rgba(255,232,190,.20)' : 'rgba(96,62,30,.18)';
    const s = 1 + r() * 2.4; c.fillRect(r() * n, r() * n, s, s);
  }
};

const noise = (x: number, y: number) => {
  const h = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return h(xi, yi) * (1 - u) * (1 - v) + h(xi + 1, yi) * u * (1 - v) + h(xi, yi + 1) * (1 - u) * v + h(xi + 1, yi + 1) * u * v;
};
const ridges = (x: number, y: number) => {
  let total = 0, size = 1, f = 1;
  for (let i = 0; i < 6; i++) { total += (1 - Math.abs(noise(x * f, y * f) * 2 - 1)) * size; size *= 0.5; f *= 2.1; }
  return total;
};

export interface World {
  root: THREE.Group; model: THREE.Group; setting: THREE.Group; roof: THREE.Group;
  guide: THREE.Group; lights: THREE.Group; update(time: number, viewer: THREE.Vector3): void;
}

export const buildWorld = (detail: 'full' | 'light'): World => {
  const root = new THREE.Group();
  const model = new THREE.Group(); // the court and all it holds: also used for tabletop AR
  const setting = new THREE.Group(); // desert, mountain, camp
  const roof = new THREE.Group();
  const lights = new THREE.Group();
  root.scale.setScalar(CUBIT);

  const linen = new THREE.MeshStandardMaterial({ map: canvasTexture(256, weave('#efe6d2', '#8d7c5c'), [6, 1]), roughness: 0.95 });
  const colours = new THREE.MeshStandardMaterial({ map: canvasTexture(512, embroidery, [2, 1]), roughness: 0.85 });
  const gold = new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 0.85, roughness: 0.32 });
  const bronze = new THREE.MeshStandardMaterial({ color: '#a8693a', metalness: 0.75, roughness: 0.42 });
  const silver = new THREE.MeshStandardMaterial({ color: '#cfd2d6', metalness: 0.85, roughness: 0.35 });
  const skins = new THREE.MeshStandardMaterial({ map: canvasTexture(256, weave('#5d4030', '#20130b'), [4, 4]), roughness: 1 });
  const flame = new THREE.MeshStandardMaterial({ color: '#ffd68a', emissive: '#ff9a2e', emissiveIntensity: 2.4 });
  const bread = new THREE.MeshStandardMaterial({ color: '#c08a4c', roughness: 0.95 });

  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
    return mesh;
  };
  const box = (parent: THREE.Object3D, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) =>
    add(parent, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  /** Hanging cloth with soft folds, running along x or z. */
  const cloth = (parent: THREE.Object3D, m: THREE.Material, length: number, height: number, x: number, z: number, along: 'x' | 'z') => {
    const g = new THREE.BoxGeometry(length, height, 0.12, Math.max(8, Math.round(length * 1.6)), 1, 1);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 2.4) * 0.14 + Math.sin(p.getX(i) * 0.7) * 0.08);
    g.computeVertexNormals();
    const mesh = add(parent, g, m, x, height / 2, z);
    if (along === 'z') mesh.rotation.y = Math.PI / 2;
    return mesh;
  };
  const merged = (parent: THREE.Object3D, parts: THREE.BufferGeometry[], m: THREE.Material) => add(parent, mergeGeometries(parts), m);
  const at = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z);

  // The court: hangings, pillars, bronze sockets, silver caps (Ex 27:9-18)
  const L = COURT.length / 2, W = COURT.width / 2, H = COURT.height;
  cloth(model, linen, COURT.length, H, 0, -W, 'x');
  cloth(model, linen, COURT.length, H, 0, W, 'x');
  cloth(model, linen, COURT.width, H, -L, 0, 'z');
  cloth(model, linen, 15, H, L, -17.5, 'z');
  cloth(model, linen, 15, H, L, 17.5, 'z');
  const posts: [number, number][] = [];
  for (let i = 0; i < 20; i++) posts.push([-L + 2.5 + i * 5, -W], [-L + 2.5 + i * 5, W]);
  for (let i = 0; i < 10; i++) posts.push([-L, -W + 2.5 + i * 5]);
  [-22.5, -17.5, -12.5, 12.5, 17.5, 22.5].forEach(z => posts.push([L, z]));
  [-7.5, -2.5, 2.5, 7.5].forEach(z => posts.push([L, z]));
  merged(model, posts.map(([x, z]) => at(new THREE.CylinderGeometry(0.16, 0.18, H + 0.4, 8), x, (H + 0.4) / 2, z)), bronze);
  merged(model, posts.map(([x, z]) => at(new THREE.BoxGeometry(0.8, 0.35, 0.8), x, 0.17, z)), bronze);
  merged(model, posts.map(([x, z]) => at(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 8), x, H + 0.4, z)), silver);
  // The gate screen, drawn to both sides so the way in is open
  cloth(model, colours, 5, H, L, -7.4, 'z');
  cloth(model, colours, 5, H, L, 7.4, 'z');
  box(model, colours, 0.12, 0.9, 20, L, H - 0.3, 0);

  // Altar (Ex 27:1-8)
  const A = ALTAR.size;
  box(model, bronze, A, ALTAR.height, A, ALTAR.x, ALTAR.height / 2, 0);
  box(model, bronze, A + 0.5, 0.2, A + 0.5, ALTAR.x, ALTAR.height / 2, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(model, new THREE.ConeGeometry(0.32, 1, 4), bronze, ALTAR.x + sx * (A / 2 - 0.35), ALTAR.height + 0.5, sz * (A / 2 - 0.35));
  }
  const wood = new THREE.MeshStandardMaterial({ color: '#3b2415', roughness: 1 });
  for (let i = 0; i < 5; i++) {
    const log = add(model, new THREE.CylinderGeometry(0.2, 0.2, 3.4, 7), wood, ALTAR.x, ALTAR.height + 0.15 + (i % 2) * 0.3, -1.2 + i * 0.6);
    log.rotation.z = Math.PI / 2; log.rotation.y = i % 2 ? 0.5 : -0.2;
  }
  const altarFire = [0, 1, 2].map(i => add(model, new THREE.ConeGeometry(0.55 - i * 0.12, 1.7 - i * 0.3, 7), flame, ALTAR.x - 0.6 + i * 0.6, ALTAR.height + 1.1, (i - 1) * 0.5));

  // Basin (Ex 30:18): shape and size are artistic
  add(model, new THREE.CylinderGeometry(0.5, 1, 1.2, 20), bronze, BASIN.x, 0.6, 0);
  add(model, new THREE.CylinderGeometry(1.5, 0.7, 1, 28), bronze, BASIN.x, 1.7, 0);
  add(model, new THREE.CylinderGeometry(1.36, 1.36, 0.04, 28), new THREE.MeshStandardMaterial({ color: '#6fa3b5', metalness: 0.4, roughness: 0.08 }), BASIN.x, 2.2, 0);

  // The tent: gold-covered boards on silver sockets (Ex 26:15-30)
  const boards: THREE.BufferGeometry[] = [], sockets: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 20; i++) for (const side of [-1, 1]) {
    const x = TENT.doorX - 0.75 - i * 1.5, z = side * (TENT.width / 2 + 0.25);
    boards.push(at(new THREE.BoxGeometry(1.44, TENT.height, 0.4), x, TENT.height / 2, z));
    sockets.push(at(new THREE.BoxGeometry(1.4, 0.5, 0.8), x, 0.25, z));
  }
  for (let i = 0; i < 8; i++) boards.push(at(new THREE.BoxGeometry(0.4, TENT.height, 1.31), TENT_WEST_X - 0.25, TENT.height / 2, -4.59 + i * 1.311));
  merged(model, boards, gold);
  merged(model, sockets, silver);
  [-4, -2, 0, 2, 4].forEach(z => add(model, new THREE.CylinderGeometry(0.2, 0.2, TENT.height, 10), gold, TENT.doorX, TENT.height / 2, z));
  cloth(model, colours, 3, TENT.height, TENT.doorX, -4, 'z');
  cloth(model, colours, 3, TENT.height, TENT.doorX, 4, 'z');
  [-3.75, -1.25, 1.25, 3.75].forEach(z => add(model, new THREE.CylinderGeometry(0.2, 0.2, TENT.height, 10), gold, VEIL_X, TENT.height / 2, z));
  cloth(model, colours, TENT.width, TENT.height, VEIL_X - 0.4, 0, 'z');
  // Coverings (Ex 26:1-14)
  const centre = TENT.doorX - TENT.length / 2;
  box(roof, colours, TENT.length, 0.1, TENT.width + 0.4, centre, TENT.height + 0.05, 0);
  box(roof, skins, TENT.length + 1, 0.3, TENT.width + 2, centre, TENT.height + 0.3, 0);
  for (const side of [-1, 1]) {
    const flap = box(roof, skins, TENT.length + 1, TENT.height - 0.8, 0.2, centre, TENT.height / 2 + 0.8, side * (TENT.width / 2 + 1.05));
    flap.rotation.x = -side * 0.05;
  }
  box(roof, skins, 0.2, TENT.height - 0.8, TENT.width + 2, TENT_WEST_X - 0.7, TENT.height / 2 + 0.8, 0);
  model.add(roof);

  // Table and bread (Ex 25:23-30)
  box(model, gold, TABLE.length, 0.14, TABLE.width, TABLE.x, TABLE.height, TABLE.z);
  box(model, gold, TABLE.length - 0.2, 0.2, TABLE.width - 0.2, TABLE.x, TABLE.height - 0.2, TABLE.z);
  for (const sx of [-0.88, 0.88]) for (const sz of [-0.38, 0.38]) box(model, gold, 0.12, TABLE.height, 0.12, TABLE.x + sx, TABLE.height / 2, TABLE.z + sz);
  for (let i = 0; i < 12; i++) add(model, new THREE.CylinderGeometry(0.34, 0.36, 0.09, 14), bread, TABLE.x + (i < 6 ? -0.45 : 0.45), TABLE.height + 0.12 + (i % 6) * 0.1, TABLE.z);

  // Lampstand (Ex 25:31-37)
  const lamp = new THREE.Group();
  lamp.position.set(LAMPSTAND.x, 0, LAMPSTAND.z); model.add(lamp);
  const top = LAMPSTAND.height;
  add(lamp, new THREE.CylinderGeometry(0.12, 0.6, 0.3, 16), gold, 0, 0.15, 0);
  add(lamp, new THREE.CylinderGeometry(0.07, 0.09, top, 10), gold, 0, top / 2, 0);
  [0.45, 0.9, 1.35].forEach(r => {
    const arc = add(lamp, new THREE.TorusGeometry(r, 0.055, 8, 28, Math.PI), gold, 0, top, 0);
    arc.rotation.z = Math.PI;
    [-r, 0, r].forEach(x => add(lamp, new THREE.SphereGeometry(0.1, 10, 8), gold, x * 0.71, x === 0 ? top - r : top - r * 0.71, 0));
  });
  const lampFlames = [-1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35].map(x => {
    add(lamp, new THREE.CylinderGeometry(0.15, 0.06, 0.14, 12), gold, x, top + 0.05, 0);
    return add(lamp, new THREE.ConeGeometry(0.055, 0.26, 7), flame, x, top + 0.25, 0);
  });

  // Altar of incense (Ex 30:1-6)
  box(model, gold, INCENSE.size, INCENSE.height, INCENSE.size, INCENSE.x, INCENSE.height / 2, 0);
  box(model, gold, INCENSE.size + 0.16, 0.12, INCENSE.size + 0.16, INCENSE.x, INCENSE.height, 0);
  for (const sx of [-0.42, 0.42]) for (const sz of [-0.42, 0.42]) add(model, new THREE.ConeGeometry(0.08, 0.28, 4), gold, INCENSE.x + sx, INCENSE.height + 0.2, sz);

  // The ark (Ex 25:10-22). Its long side runs north to south here, which is a choice.
  const ark = new THREE.Group();
  ark.position.set(ARK.x, 0, 0); model.add(ark);
  box(ark, gold, ARK.width, ARK.height, ARK.length, 0, ARK.height / 2 + 0.15, 0);
  box(ark, gold, ARK.width + 0.14, 0.14, ARK.length + 0.14, 0, ARK.height + 0.2, 0);
  for (const sx of [-0.85, 0.85]) {
    const pole = add(ark, new THREE.CylinderGeometry(0.06, 0.06, 6, 8), gold, sx, 0.45, 0);
    pole.rotation.x = Math.PI / 2;
  }
  for (const end of [-1, 1]) { // plain shapes: Exodus gives their pose and wings, not their bodies
    add(ark, new THREE.ConeGeometry(0.26, 0.8, 12), gold, 0, ARK.height + 0.65, end * 0.95);
    add(ark, new THREE.SphereGeometry(0.15, 12, 10), gold, 0, ARK.height + 1.1, end * 0.88);
    for (const sx of [-1, 1]) {
      const wing = add(ark, new THREE.SphereGeometry(0.5, 16, 8), gold, sx * 0.24, ARK.height + 1.35, end * 0.5);
      wing.scale.set(0.42, 0.07, 1.15); wing.rotation.x = end * 0.42;
    }
  }
  root.add(model);

  // Setting: every part of this is artistic
  const ground = add(setting, new THREE.CircleGeometry(900, 64), new THREE.MeshStandardMaterial({ map: canvasTexture(512, sand, [130, 130]), roughness: 1 }), 0, -0.02, 0);
  ground.rotation.x = -Math.PI / 2; ground.castShadow = false; ground.name = 'ground';
  const segments = detail === 'full' ? 170 : 90;
  const land = new THREE.PlaneGeometry(1300, 620, segments, Math.round(segments / 2));
  land.rotateX(-Math.PI / 2);
  const p = land.attributes.position as THREE.BufferAttribute;
  const tint = new Float32Array(p.count * 3), low = new THREE.Color('#b98d62'), high = new THREE.Color('#7d4a35'), mix = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const peak = Math.exp(-((x + 30) ** 2 / 26000 + (z + 40) ** 2 / 11000));
    const range = Math.exp(-((z + 90) ** 2) / 15000) * 0.45;
    const front = THREE.MathUtils.smoothstep(290 - z, 0, 170);
    const r = ridges(x * 0.0105 + 3, z * 0.0105 + 9);
    const y = (peak * (120 + r * 72) + range * r * 78) * front - 4;
    p.setY(i, y);
    mix.copy(low).lerp(high, THREE.MathUtils.clamp(y / 170 + (r - 1) * 0.35, 0, 1)).toArray(tint, i * 3);
  }
  land.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  const faceted = land.toNonIndexed(); faceted.computeVertexNormals();
  const mountain = add(setting, faceted, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), -330, 0, 0);
  mountain.rotation.y = Math.PI / 2; mountain.castShadow = false;

  const r = rng(42), tents: THREE.BufferGeometry[] = [];
  const count = detail === 'full' ? 260 : 120;
  while (tents.length < count) {
    const angle = r() * Math.PI * 2, d = 80 + r() * 190;
    const x = Math.cos(angle) * d * 1.15, z = Math.sin(angle) * d;
    if ((x > 0 && Math.abs(z) < 16) || x < -170) continue;
    const g = new THREE.ConeGeometry(4 + r() * 2.5, 4 + r() * 1.6, 4, 1);
    g.rotateY(Math.PI / 4); g.scale(1.45, 1, 1); g.rotateY(r() * 0.8 - 0.4);
    tents.push(at(g, x, 2, z));
  }
  merged(setting, tents, new THREE.MeshStandardMaterial({ color: '#6b4c38', roughness: 1, flatShading: true }));
  root.add(setting);

  // Cloud over the tent (Ex 40:34), kept simple and still
  const puff = canvasTexture(128, (c, n) => {
    const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    g.addColorStop(0, 'rgba(255,250,240,.85)'); g.addColorStop(1, 'rgba(255,250,240,0)');
    c.fillStyle = g; c.fillRect(0, 0, n, n);
  });
  const cloud = new THREE.Group();
  for (let i = 0; i < 22; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: 0.5, depthWrite: false }));
    s.position.set(-25 + (r() - 0.5) * 40, 16 + r() * 8, (r() - 0.5) * 26);
    s.scale.set(20 + r() * 12, 9 + r() * 5, 1); cloud.add(s);
  }
  setting.add(cloud);

  // The guide: an invented educational helper, not a biblical person
  const guide = new THREE.Group();
  const robe = new THREE.MeshStandardMaterial({ map: canvasTexture(128, weave('#8a5a3a', '#3a2314'), [3, 3]), roughness: 1 });
  const wrap = new THREE.MeshStandardMaterial({ color: '#e6d9bd', roughness: 1 });
  const skin = new THREE.MeshStandardMaterial({ color: '#8d5a3b', roughness: 0.75 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1e130d', roughness: 0.8 });
  add(guide, new THREE.LatheGeometry([[0, 0], [0.72, 0], [0.6, 0.9], [0.46, 1.9], [0.52, 2.6], [0.4, 2.95], [0.14, 3.1]].map(([x, y]) => new THREE.Vector2(x, y)), 22), robe);
  add(guide, new THREE.TorusGeometry(0.48, 0.07, 8, 24), wrap, 0, 1.95, 0).rotation.x = Math.PI / 2;
  const head = new THREE.Group(); head.position.y = 3.4; guide.add(head);
  add(head, new THREE.SphereGeometry(0.27, 24, 18), skin).scale.set(0.9, 1.12, 0.96);
  const veilCloth = add(head, new THREE.SphereGeometry(0.33, 24, 16, 0, Math.PI * 2, 0, 1.75), wrap, 0, 0.05, -0.06);
  veilCloth.scale.set(1, 1.05, 1.02); veilCloth.rotation.x = -0.42;
  add(head, new THREE.CylinderGeometry(0.3, 0.42, 0.55, 20, 1, true, Math.PI * 0.62, Math.PI * 1.76), wrap, 0, -0.2, -0.06);
  add(head, new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI * 2, 1.45, 1.5), dark, 0, -0.1, 0.09);
  add(head, new THREE.ConeGeometry(0.045, 0.12, 8), skin, 0, 0, 0.27);
  const eyes = [-0.09, 0.09].map(x => add(head, new THREE.SphereGeometry(0.028, 8, 8), dark, x, 0.07, 0.235));
  const arms = [-1, 1].map(s => {
    const arm = new THREE.Group(); arm.position.set(s * 0.44, 2.75, 0);
    add(arm, new THREE.CylinderGeometry(0.13, 0.2, 1.05, 12), robe, 0, -0.5, 0);
    add(arm, new THREE.SphereGeometry(0.09, 10, 8), skin, 0, -1.08, 0);
    arm.rotation.z = s * 0.16; guide.add(arm); return arm;
  });
  guide.position.set(44, 0, -4.5); root.add(guide);

  // Light
  const sun = new THREE.DirectionalLight('#ffe2b8', 3.1);
  sun.position.set(26, 30, 20); sun.target.position.set(0, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(detail === 'full' ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 24, bottom: -24, near: 1, far: 90 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  lights.add(sun, sun.target, new THREE.HemisphereLight('#c7d9ec', '#a97f52', 1.15));
  const lampLight = new THREE.PointLight('#ffb35c', 14, 9, 1.8);
  lampLight.position.set(LAMPSTAND.x * CUBIT, 1.6, LAMPSTAND.z * CUBIT - 0.3);
  const arkLight = new THREE.PointLight('#ffd9a0', 7, 6, 1.8);
  arkLight.position.set((ARK.x + 2.5) * CUBIT, 2.6, 0);
  lights.add(lampLight, arkLight);

  const target = new THREE.Vector3(), local = new THREE.Vector3();
  const update = (time: number, viewer: THREE.Vector3) => {
    const flicker = 0.9 + Math.sin(time * 9) * 0.05 + Math.sin(time * 23) * 0.05;
    lampFlames.forEach((f, i) => f.scale.setScalar(0.92 + Math.sin(time * 8 + i * 1.7) * 0.08));
    altarFire.forEach((f, i) => { f.scale.y = 0.9 + Math.sin(time * 7 + i * 2) * 0.16; f.rotation.y = time * 0.7 + i; });
    lampLight.intensity = 14 * flicker;
    // The guide breathes, blinks and turns to face a visitor who comes near
    guide.scale.y = 1 + Math.sin(time * 1.5) * 0.004;
    const blink = time % 4.2 < 0.12 ? 0.12 : 1;
    eyes.forEach(e => { e.scale.y = blink; });
    arms[1].rotation.x = -0.35 + Math.sin(time * 0.9) * 0.07;
    guide.getWorldPosition(target); local.copy(viewer).sub(target);
    if (local.length() < 12) {
      const want = Math.atan2(local.x, local.z);
      const turn = Math.atan2(Math.sin(want - guide.rotation.y), Math.cos(want - guide.rotation.y));
      guide.rotation.y += turn * 0.05;
    }
  };
  return { root, model, setting, roof, guide, lights, update };
};

export const disposeTree = (object: THREE.Object3D) => object.traverse(o => {
  const m = o as THREE.Mesh;
  if (m.geometry) m.geometry.dispose();
  (Array.isArray(m.material) ? m.material : [m.material]).filter(Boolean).forEach(mat => {
    const map = (mat as THREE.MeshStandardMaterial).map;
    if (map) map.dispose();
    mat.dispose();
  });
});
