import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TERRAIN, Textures, tiled } from './assets';
import { ALTAR, ARK, BASIN, COURT, CUBIT, INCENSE, LAMPSTAND, TABLE, TENT, TENT_WEST_X, VEIL_X } from './plan';

/** The court is built in cubits and scaled by `root`. The setting around it is in metres. */
const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export interface World {
  /** Everything made of gold, so the engine can give it a golden room to reflect. */
  golden: THREE.MeshStandardMaterial[];
  root: THREE.Group; model: THREE.Group; setting: THREE.Group; roof: THREE.Group; lights: THREE.Group;
  furnishings: { id: string; object: THREE.Object3D }[]; altarPosition: THREE.Vector3;
  update(time: number, camera: THREE.Camera): void;
}

const FLAME = {
  vertex: `varying vec2 vUv; uniform float size; uniform float aspect;
    void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.); vec3 s=vec3(length(modelMatrix[0].xyz)); mv.xy+=vec2(position.x*aspect,position.y+.5)*size*s.x; gl_Position=projectionMatrix*mv; }`,
  fragment: `varying vec2 vUv; uniform float time; uniform float seed; uniform sampler2D noiseMap;
    void main(){ vec2 p=vUv; float n=texture2D(noiseMap,vec2(p.x*.55+seed,p.y*.38-time*.55)).a*1.0; float m=texture2D(noiseMap,vec2(p.x*.9-seed,p.y*.6-time*.9)).a;
      float x=(p.x-.5)*2.+(n-.4)*p.y*1.1; float w=mix(.78,.04,pow(p.y,.72)); float body=1.-smoothstep(w*.35,w,abs(x)); body*=smoothstep(0.,.07,p.y)*(1.-smoothstep(.5,1.,p.y+(m-.4)*.7));
      vec3 c=mix(vec3(1.,.20,.02),vec3(1.,.62,.14),body); c=mix(c,vec3(1.,.93,.66),smoothstep(.62,1.,body*(1.15-p.y))); gl_FragColor=vec4(c*2.1,body*.95);
      #include <colorspace_fragment>
    }`,
};

/** Materials and shapes shared by every scene. */
export const makeKit = (t: Textures, clock: { value: number }) => {
  const metal = (color: string, roughness: number, bump = 0.35) => new THREE.MeshStandardMaterial({
    color, metalness: 1, roughness, normalMap: t.hammeredNormal, normalScale: new THREE.Vector2(bump, bump), roughnessMap: t.metalRough,
  });
  const gold = metal('#f3bd55', 0.55, 0.10), wall = metal('#edb64f', 0.72, 0.045), bronze = metal('#b87a43', 0.8, 0.16), silver = metal('#d5d3cc', 0.7);
  const wood = new THREE.MeshStandardMaterial({ color: '#7a5636', roughness: 0.9, normalMap: t.rockNormal, normalScale: new THREE.Vector2(0.3, 0.3) });
  const char = new THREE.MeshStandardMaterial({ color: '#241812', roughness: 1, normalMap: t.rockNormal });
  const bread = new THREE.MeshStandardMaterial({ color: '#b98448', roughness: 0.95, normalMap: t.rockNormal, normalScale: new THREE.Vector2(0.5, 0.5) });

  /** Cloth that stirs slightly in the wind: still at the top, freer at the hem. */
  const fabric = (color: THREE.Texture, normal: THREE.Texture, x: number, y: number, sway: number, tint = '#ffffff') => {
    const m = new THREE.MeshStandardMaterial({ map: tiled(color, x, y), normalMap: tiled(normal, x, y), color: tint, roughness: 0.95, side: THREE.DoubleSide });
    m.onBeforeCompile = shader => {
      shader.uniforms.clock = clock;
      shader.vertexShader = `uniform float clock;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
        float hang = 1. - uv.y; float gust = .6 + .4 * sin(clock * .37 + position.x * .05);
        transformed.z += hang * hang * ${sway.toFixed(3)} * gust * (sin(clock * 1.3 + position.x * .9) + .5 * sin(clock * 2.3 + position.x * 2.1));`);
    };
    m.customProgramCacheKey = () => `cloth${sway}`;
    return m;
  };
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  /** A box with softened edges and sensible texture scale, so metal catches the light. */
  const block = (w: number, h: number, d: number, bevel = 0.04) => {
    const s = new THREE.Shape(); const a = w / 2 - bevel, b = h / 2 - bevel;
    s.moveTo(-a, -h / 2 + bevel); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1 });
    g.translate(0, 0, -(d - bevel * 2) / 2);
    const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.6, uv.getY(i) * 0.6);
    return g;
  };
  const box = (parent: THREE.Object3D, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, bevel?: number) => add(parent, block(w, h, d, bevel ?? Math.min(0.04, w / 5, h / 5, d / 5)), m, x, y, z);
  const curtain = (parent: THREE.Object3D, m: THREE.Material, length: number, height: number, x: number, z: number, along: 'x' | 'z', post = 5, pleat = 0.13) => {
    const nx = Math.min(420, Math.round(length * 6)), g = new THREE.PlaneGeometry(length, height, nx, 6);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i) / height + 0.5, between = Math.abs(((u + length / 2) % post) / post - 0.5) * 2;
      p.setZ(i, (Math.sin(u * 5.1 + Math.sin(u * 1.3) * 1.4) * pleat + Math.sin(u * 11.7) * pleat * 0.22) * (0.55 + 0.6 * (1 - v)) - (1 - between * between) * 0.10);
      p.setY(i, p.getY(i) - (1 - between * between) * 0.20 * v);
    }
    g.computeVertexNormals();
    const mesh = add(parent, g, m, x, height / 2, z); if (along === 'z') mesh.rotation.y = Math.PI / 2; return mesh;
  };
  const at = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z);
  const merged = (parent: THREE.Object3D, parts: THREE.BufferGeometry[], m: THREE.Material) => add(parent, mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g))), m);
  const lathe = (points: [number, number][], n = 40) => new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), n);

  const flames: THREE.ShaderMaterial[] = [];
  const flame = (parent: THREE.Object3D, size: number, x: number, y: number, z: number, aspect = 0.62) => {
    const m = new THREE.ShaderMaterial({ vertexShader: FLAME.vertex, fragmentShader: FLAME.fragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: clock, seed: { value: Math.random() }, size: { value: size }, aspect: { value: aspect }, noiseMap: { value: noise } } });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); mesh.position.set(x, y, z); mesh.userData.flame = true; mesh.raycast = () => undefined; parent.add(mesh); flames.push(m); return mesh;
  };
  const noise = t.smoke.clone(); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.needsUpdate = true;
  return { metal, gold, wall, bronze, silver, wood, char, bread, fabric, add, block, box, curtain, at, merged, lathe, flame };
};

/** A black goat-hair tent: a sagging roof over three rows of poles. */
export const tentShape = (w: number, d: number, peak: number) => {
  const g = new THREE.PlaneGeometry(w, d, 12, 10).rotateX(-Math.PI / 2), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / w, z = p.getZ(i) / d, near = Math.abs(((x + 0.5) * 3) % 1 - 0.5) * 2, ridge = Math.max(0, 1 - Math.abs(z) * 2);
    p.setY(i, 1.05 + (peak - 1.05) * ridge ** 1.5 * (0.72 + 0.28 * near ** 1.6) - (1 - near) * 0.10); if (Math.abs(z) > 0.499 && z < 0) p.setY(i, 0.12); if (Math.abs(x) > 0.499) p.setY(i, p.getY(i) * 0.35);
  }
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d); g.computeVertexNormals(); return g;
};

/** Land, mountain, camp and cloud, in metres. All of it is artistic.
 *  `clear` keeps the middle free of tents for whatever stands there. */
export const buildSetting = (t: Textures, heights: Int16Array, detail: 'full' | 'light', kit: ReturnType<typeof makeKit>, cloudOver = true, /** Changes the height of the land, for places without the mountain. */ shape: (h: number) => number = h => h) => {
  const { at, merged, wood } = kit, setting = new THREE.Group(), r = rng(7);
  // ---- Setting, in metres. All of it is artistic.
  const { cells, size } = TERRAIN, land = new THREE.PlaneGeometry(size, size, cells - 1, cells - 1).rotateX(-Math.PI / 2), lp = land.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < lp.count; i++) lp.setY(i, shape(heights[i] / 64) - 0.02);
  land.computeVertexNormals();
  const ground = new THREE.MeshStandardMaterial({ map: t.terrainColor, roughness: 1 });
  ground.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { bigNormal: { value: t.terrainNormal }, sandMap: { value: t.sandColor }, sandNormal: { value: t.sandNormal }, rockMap: { value: t.rockColor }, rockNormal: { value: t.rockNormal } });
    shader.vertexShader = `varying vec3 vGround;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position;');
    shader.fragmentShader = `varying vec3 vGround; uniform sampler2D bigNormal, sandMap, sandNormal, rockMap, rockNormal;\n${shader.fragmentShader}`
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 gn = texture2D(bigNormal, vMapUv).xyz * 2. - 1.; gn = normalize(vec3(gn.x, gn.z * .9, -gn.y));
        float steep = smoothstep(.10, .34, 1. - gn.y); float far = smoothstep(30., 160., vViewPosition.z);
        vec2 q = vGround.xz; vec3 sandC = texture2D(sandMap, q / 2.6).rgb; vec3 sandF = texture2D(sandMap, q / 23.).rgb;
        vec3 wall = mix(texture2D(rockMap, vGround.xy / 14.).rgb, texture2D(rockMap, vGround.zy / 14.).rgb, step(abs(gn.z), abs(gn.x)));
        vec3 grain = mix(mix(sandC, sandF, far * .8) / vec3(.50, .34, .20), wall / vec3(.24, .12, .075), steep);
        diffuseColor.rgb *= mix(vec3(1.), grain, mix(.85, .5, far));`)
      .replace('#include <normal_fragment_maps>', `
        vec3 dn = mix(texture2D(sandNormal, q / 2.6).xyz, texture2D(rockNormal, q / 11.).xyz, steep) * 2. - 1.;
        vec3 wn = normalize(gn + vec3(dn.x, 0., -dn.y) * mix(.75, .55, far)); normal = normalize((viewMatrix * vec4(wn, 0.)).xyz);`);
  };
  const terrain = new THREE.Mesh(land, ground); terrain.receiveShadow = true; setting.add(terrain);
  const heightAt = (x: number, z: number) => { const i = Math.round((x / size + 0.5) * (cells - 1)), j = Math.round((z / size + 0.5) * (cells - 1)); return shape(heights[Math.min(cells - 1, Math.max(0, j)) * cells + Math.min(cells - 1, Math.max(0, i))] / 64); };

  const tents: THREE.BufferGeometry[] = [], poles: THREE.BufferGeometry[] = [], wanted = detail === 'full' ? 170 : 90;
  for (let tries = 0; tents.length < wanted && tries < 4000; tries++) {
    const a = r() * Math.PI * 2, d = 46 + r() ** 1.4 * 210, x = Math.cos(a) * d * 1.1, z = Math.sin(a) * d; if ((x > 0 && Math.abs(z) < 11) || heightAt(x, z) > 5) continue;
    const w = 7 + r() * 5, y = heightAt(x, z), yaw = Math.atan2(-x, -z) + (r() - 0.5) * 0.7, g = tentShape(w, 4.5 + r() * 1.5, 2.2 + r() * 0.5); g.rotateY(yaw); tents.push(at(g, x, y, z));
    if (d < 110) [-0.32, 0, 0.32].forEach(k => { const c = new THREE.CylinderGeometry(0.04, 0.05, 1.5, 5); c.translate(k * w, 0.6, 2.2); c.rotateY(yaw); poles.push(at(c, x, y, z)); });
  }
  const tentCloth = new THREE.MeshStandardMaterial({ map: tiled(t.goatColor, 0.7, 0.7), normalMap: tiled(t.goatNormal, 0.7, 0.7), roughness: 1, side: THREE.DoubleSide });
  const camp = merged(setting, tents, tentCloth); camp.castShadow = false; merged(setting, poles, wood).castShadow = false;
  // The rest of the camp, far off: one simple shape drawn many times
  const farTents = new THREE.InstancedMesh(new THREE.PlaneGeometry(8, 5, 4, 2).rotateX(-Math.PI / 2), tentCloth, detail === 'full' ? 2600 : 1100), place = new THREE.Object3D(), tint = new THREE.Color();
  { const p = farTents.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const z = Math.abs(p.getZ(i)) / 2.5, x = Math.abs(p.getX(i)) / 4; p.setY(i, x > 0.99 ? 0.4 * (1 - z) : 0.35 + 2.1 * (1 - z)); } farTents.geometry.computeVertexNormals(); }
  let placed = 0;
  for (let tries = 0; placed < farTents.count && tries < 30000; tries++) {
    // Tribe by tribe: clusters with open ground between them (Numbers 2)
    const tribe = Math.floor(r() * 12), a = (tribe + 0.5) / 12 * Math.PI * 2 + (r() + r() - 1) * 0.21, d = 210 + r() * 330, x = Math.cos(a) * d, z = Math.sin(a) * d, y = heightAt(x, z); if (y > 9) continue;
    place.position.set(x, y, z); place.rotation.y = Math.atan2(-x, -z) + (r() - 0.5) * 1.2; place.scale.set(0.8 + r() * 0.6, 0.85 + r() * 0.3, 0.8 + r() * 0.5); place.updateMatrix(); farTents.setMatrixAt(placed, place.matrix); farTents.setColorAt(placed, tint.setHSL(0.07, 0.18, 0.42 + r() * 0.35)); placed += 1;
  }
  farTents.count = placed; farTents.frustumCulled = false; setting.add(farTents);
  // Boulders
  const stone = new THREE.MeshStandardMaterial({ map: t.rockColor, normalMap: t.rockNormal, roughness: 1 }), dummy = new THREE.Object3D();
  [1, 2, 3].forEach(k => {
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.22 * Math.sin(v.x * 3.1 + k * 2) * Math.cos(v.y * 2.7 + k) + 0.12 * Math.sin(v.z * 6.3 + k * 5) + 0.05 * Math.sin(v.x * 13 + v.y * 11); v.multiplyScalar(n); v.y *= 0.68; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); const n = detail === 'full' ? 170 : 90, rocks = new THREE.InstancedMesh(g, stone, n);
    for (let i = 0; i < n; i++) { const a = r() * 6.283, d = 34 + r() ** 1.2 * 330, x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d, s = 0.10 + r() ** 5 * (d > 150 ? 5 : 1.1), clear = x > 0 && Math.abs(z) < 7; dummy.position.set(x, heightAt(x, z) + s * 0.1, clear ? z + 14 : z); dummy.rotation.set(r() * 0.5, r() * 6.28, r() * 0.5); dummy.scale.setScalar(s); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix); }
    rocks.receiveShadow = true; setting.add(rocks);
  });
  // The cloud over the tent (Ex 40:34), kept simple
  const cloud = Array.from({ length: detail === 'full' ? 26 : 16 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t.smoke, color: '#fff6e8', transparent: true, opacity: 0.34, depthWrite: false, rotation: r() * 6 })); s.position.set(-11 + (r() - 0.5) * 17, 7.6 + r() * 3.4, (r() - 0.5) * 11); s.scale.set(9 + r() * 5, 4.4 + r() * 2.4, 1); s.userData.x = s.position.x; if (cloudOver) setting.add(s); return s; });

  const update = (time: number) => { if (cloudOver) cloud.forEach((s, i) => { s.position.x = s.userData.x + Math.sin(time * 0.05 + i) * 0.8; }); };
  return { setting, heightAt, update };
};

export const buildWorld = (t: Textures, heights: Int16Array, detail: 'full' | 'light'): World => {
  const root = new THREE.Group(), model = new THREE.Group(), roof = new THREE.Group(), lights = new THREE.Group();
  root.scale.setScalar(CUBIT);
  const clock = { value: 0 };
  const furnishings: World['furnishings'] = [];
  const furnish = (id: string) => { const g = new THREE.Group(); model.add(g); furnishings.push({ id, object: g }); return g; };
  const kit = makeKit(t, clock), { gold, wall, bronze, silver, wood, char, bread, fabric, add, box, curtain, at, merged, lathe, flame, block } = kit;

  // ---- Court (Ex 27:9-18)
  const L = COURT.length / 2, W = COURT.width / 2, H = COURT.height;
  const longLinen = fabric(t.linenColor, t.linenNormal, 70, 3.6, 0.10), shortLinen = fabric(t.linenColor, t.linenNormal, 35, 3.6, 0.10), endLinen = fabric(t.linenColor, t.linenNormal, 10.5, 3.6, 0.10);
  curtain(model, longLinen, 100, H, 0, -W, 'x'); curtain(model, longLinen, 100, H, 0, W, 'x'); curtain(model, shortLinen, 50, H, -L, 0, 'z');
  curtain(model, endLinen, 15, H, L, -17.5, 'z'); curtain(model, endLinen, 15, H, L, 17.5, 'z');
  const posts: [number, number][] = [];
  for (let i = 0; i < 20; i++) posts.push([-L + 2.5 + i * 5, -W - 0.22], [-L + 2.5 + i * 5, W + 0.22]);
  for (let i = 0; i < 10; i++) posts.push([-L - 0.22, -W + 2.5 + i * 5]);
  [-22.5, -17.5, -12.5, 12.5, 17.5, 22.5, -7.5, -2.5, 2.5, 7.5].forEach(z => posts.push([L + 0.22, z]));
  merged(model, posts.map(([x, z]) => at(new THREE.CylinderGeometry(0.15, 0.19, H + 0.35, 14), x, (H + 0.35) / 2, z)), wood);
  merged(model, posts.map(([x, z]) => at(lathe([[0, 0], [0.5, 0], [0.5, 0.12], [0.36, 0.3], [0.24, 0.42], [0.2, 0.44]], 16), x, 0, z)), bronze);
  merged(model, posts.map(([x, z]) => at(lathe([[0.16, 0], [0.24, 0.05], [0.25, 0.2], [0.17, 0.3], [0, 0.34]], 14), x, H + 0.3, z)), silver);
  // Cords and pegs, Ex 27:19; 35:18
  const cords: THREE.BufferGeometry[] = [], pegs: THREE.BufferGeometry[] = [];
  posts.slice(0, 40).forEach(([x, z]) => {
    const s = Math.sign(z), len = Math.hypot(H, 3), g = new THREE.CylinderGeometry(0.025, 0.025, len, 5);
    g.rotateX(s * -Math.atan2(3, H)); cords.push(at(g, x, H / 2 + 0.1, z + s * 1.5)); pegs.push(at(new THREE.CylinderGeometry(0.06, 0.03, 0.5, 6), x, 0.12, z + s * 3));
  });
  merged(model, cords, new THREE.MeshStandardMaterial({ color: '#b9a27a', roughness: 1 })); merged(model, pegs, bronze);
  // The gate screen, drawn aside so the way in is open
  const gate = furnish('gate'), screen = fabric(t.embroideryColor, t.embroideryNormal, 1.4, 1, 0.12);
  curtain(gate, screen, 5.4, H, L, -7.3, 'z', 5.4, 0.24); curtain(gate, screen, 5.4, H, L, 7.3, 'z', 5.4, 0.24);
  add(gate, new THREE.CylinderGeometry(0.07, 0.07, 20, 10).rotateX(Math.PI / 2), wood, L, H + 0.02, 0);

  // ---- Altar of burnt offering (Ex 27:1-8)
  const altar = furnish('altar'), A = ALTAR.size, h = ALTAR.height;
  [[A, 0.4, 0, -A / 2 + 0.2], [A, 0.4, 0, A / 2 - 0.2]].forEach(([w, d, x, z]) => box(altar, bronze, w, h, d, ALTAR.x + x, h / 2, z, 0.06));
  [-1, 1].forEach(s => box(altar, bronze, 0.4, h, A - 0.8, ALTAR.x + s * (A / 2 - 0.2), h / 2, 0, 0.05));
  [-1, 1].forEach(s => { box(altar, bronze, A + 0.5, 0.18, 0.25, ALTAR.x, h * 0.5, s * (A / 2 + 0.12)); box(altar, bronze, 0.25, 0.18, A + 0.5, ALTAR.x + s * (A / 2 + 0.12), h * 0.5, 0); });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const horn = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(sx * 0.22, 0.95, sz * 0.22)), 10, 0.2, 8);
    const p = horn.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const k = 1 - Math.min(1, p.getY(i)) * 0.82; const cx = sx * 0.22 * p.getY(i) ** 2, cz = sz * 0.22 * p.getY(i) ** 2; p.setX(i, cx + (p.getX(i) - cx) * k); p.setZ(i, cz + (p.getZ(i) - cz) * k); }
    horn.computeVertexNormals(); add(altar, horn, bronze, ALTAR.x + sx * (A / 2 - 0.24), h, sz * (A / 2 - 0.24));
  }
  const grate: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 11; i++) { grate.push(at(new THREE.CylinderGeometry(0.05, 0.05, A - 0.8, 6).rotateX(Math.PI / 2), ALTAR.x - 2 + i * 0.4, h - 0.45, 0)); grate.push(at(new THREE.CylinderGeometry(0.05, 0.05, A - 0.8, 6).rotateZ(Math.PI / 2), ALTAR.x, h - 0.4, -2 + i * 0.4)); }
  merged(altar, grate, bronze);
  add(altar, new THREE.CylinderGeometry(1.95, 1.95, 0.08, 24), new THREE.MeshStandardMaterial({ color: '#5a4a40', roughness: 1, emissive: '#ff4a0c', emissiveIntensity: 0.5, emissiveMap: t.rockColor, map: t.rockColor }), ALTAR.x, h - 0.32, 0);
  const r = rng(42), logs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) { const g = new THREE.CylinderGeometry(0.13 + r() * 0.06, 0.16 + r() * 0.06, 2.1 + r(), 8); g.rotateZ(Math.PI / 2 + (r() - 0.5) * 0.2); g.rotateY((i % 2 ? 1.4 : 0) + (r() - 0.5) * 0.6); logs.push(at(g, ALTAR.x + (r() - 0.5) * 1.4, h - 0.1 + Math.floor(i / 4) * 0.26, (r() - 0.5) * 1.5)); }
  merged(altar, logs, char);

  [[-0.6, 1.9, -0.5], [0.55, 2.3, 0.1], [0, 2.7, 0.35], [-0.15, 2, -0.1], [0.75, 1.7, -0.7]].forEach(([x, s, z]) => flame(altar, s, ALTAR.x + x, h - 0.15, z));
  const smoke = Array.from({ length: detail === 'full' ? 16 : 9 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t.smoke, color: '#8d857d', transparent: true, depthWrite: false, opacity: 0 }));
    s.userData = { phase: i, spin: r() * 6 }; s.raycast = () => undefined; root.add(s); return s;
  });

  // ---- Basin (Ex 30:18): shape and size are artistic
  const basin = furnish('basin');
  add(basin, lathe([[0, 0], [1.05, 0], [1.08, 0.12], [0.8, 0.26], [0.42, 0.6], [0.36, 1], [0.44, 1.25], [0.6, 1.35]]), bronze, BASIN.x, 0, 0);
  add(basin, lathe([[0.3, 1.3], [0.9, 1.4], [1.38, 1.75], [1.56, 2.2], [1.66, 2.28], [1.6, 2.34], [1.48, 2.24], [1.28, 1.8], [0.8, 1.52], [0, 1.46]]), bronze, BASIN.x, 0, 0);
  const water = add(basin, new THREE.CircleGeometry(1.45, 40).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#2f4a4c', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.86, normalMap: tiled(t.sandNormal, 1.4, 1.4), normalScale: new THREE.Vector2(0.10, 0.10) }), BASIN.x, 2.14, 0); water.castShadow = false;

  // ---- Tent boards on silver sockets (Ex 26:15-30)
  const boards: THREE.BufferGeometry[] = [], sockets: THREE.BufferGeometry[] = [], bars: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 20; i++) for (const s of [-1, 1]) {
    const x = TENT.doorX - 0.75 - i * 1.5, z = s * (TENT.width / 2 + 0.25);
    boards.push(at(block(1.47, TENT.height, 0.36, 0.05), x, TENT.height / 2 + 0.2, z)); sockets.push(at(block(0.68, 0.5, 0.85, 0.05), x - 0.36, 0.25, z), at(block(0.68, 0.5, 0.85, 0.05), x + 0.36, 0.25, z));
  }
  for (let i = 0; i < 8; i++) boards.push(at(block(0.36, TENT.height, 1.29, 0.05), TENT_WEST_X - 0.25, TENT.height / 2 + 0.2, -4.59 + i * 1.311));
  for (const s of [-1, 1]) for (const y of [2, 5, 8]) bars.push(at(new THREE.CylinderGeometry(0.11, 0.11, TENT.length, 10).rotateZ(Math.PI / 2), TENT.doorX - 15, y, s * (TENT.width / 2 + 0.52)));
  merged(model, boards, wall); merged(model, sockets, silver); merged(model, bars, gold);
  const pillar = (x: number, z: number, base: THREE.Material) => { add(model, new THREE.CylinderGeometry(0.2, 0.22, TENT.height, 20), gold, x, TENT.height / 2, z); add(model, lathe([[0, 0], [0.5, 0], [0.48, 0.2], [0.3, 0.4], [0.22, 0.45]], 20), base, x, 0, z); };
  [-4, -2, 0, 2, 4].forEach(z => pillar(TENT.doorX, z, bronze)); [-3.75, -1.25, 1.25, 3.75].forEach(z => pillar(VEIL_X, z, silver));
  const door = fabric(t.embroideryColor, t.embroideryNormal, 0.8, 2, 0.10), veil = fabric(t.embroideryColor, t.embroideryNormal, 2.4, 2.2, 0.05);
  curtain(model, door, 3, TENT.height, TENT.doorX, -3.9, 'z', 3, 0.22); curtain(model, door, 3, TENT.height, TENT.doorX, 3.9, 'z', 3, 0.22);
  curtain(model, veil, TENT.width, TENT.height, VEIL_X - 0.4, 0, 'z', 2.5, 0.16);
  // Coverings (Ex 26:1-14)
  const centre = TENT.doorX - TENT.length / 2, inner = fabric(t.embroideryColor, t.embroideryNormal, 4, 1.4, 0);
  const ceiling = add(roof, new THREE.PlaneGeometry(TENT.length, TENT.width + 0.4, 60, 12).rotateX(-Math.PI / 2), inner, centre, TENT.height + 0.22, 0);
  { const p = ceiling.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, -0.35 * (1 - (p.getZ(i) / 5.2) ** 2) - 0.05 * Math.sin(p.getX(i) * 4)); ceiling.geometry.computeVertexNormals(); }
  const over = new THREE.PlaneGeometry(TENT.length + 1.6, 32, 70, 60), op = over.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < op.count; i++) {
    const s = op.getY(i), x = op.getX(i), a = Math.abs(s), top = TENT.width / 2 + 0.75, side = Math.sign(s) || 1;
    const out = a <= top ? a : top + (a - top) * 0.10, y = a <= top ? TENT.height + 0.45 - 0.25 * (1 - (a / top) ** 2) : TENT.height + 0.45 - (a - top) * 0.985;
    op.setXYZ(i, x, Math.max(0.35 + 0.12 * Math.sin(x * 2.2), y), side * (out + (a > top ? Math.sin(x * 2.6 + side) * 0.09 * Math.min(1, (a - top) / 4) : 0)));
  }
  over.computeVertexNormals(); add(roof, over, fabric(t.goatColor, t.goatNormal, 13, 13, 0), centre, 0, 0);
  const back = curtain(roof, fabric(t.goatColor, t.goatNormal, 5, 4, 0.05), TENT.width + 1.6, TENT.height + 0.3, TENT_WEST_X - 0.85, 0, 'z', 3); back.position.y += 0.1;
  model.add(roof);

  // ---- Table (Ex 25:23-30; Lev 24:5-6)
  const table = furnish('table');
  box(table, gold, TABLE.length, 0.12, TABLE.width, TABLE.x, TABLE.height - 0.06, TABLE.z, 0.03); box(table, gold, TABLE.length + 0.08, 0.07, TABLE.width + 0.08, TABLE.x, TABLE.height + 0.01, TABLE.z, 0.02); box(table, gold, TABLE.length - 0.16, 0.2, TABLE.width - 0.16, TABLE.x, TABLE.height - 0.24, TABLE.z, 0.03);
  for (const sx of [-0.86, 0.86]) for (const sz of [-0.36, 0.36]) add(table, lathe([[0, 0], [0.09, 0.02], [0.05, 0.12], [0.075, 0.5], [0.06, 1], [0.085, 1.35]], 14), gold, TABLE.x + sx, 0, TABLE.z + sz);
  const loaves: THREE.BufferGeometry[] = []; for (let i = 0; i < 12; i++) { const g = lathe([[0, 0], [0.3, 0.01], [0.36, 0.045], [0.32, 0.085], [0, 0.1]], 24); g.scale(1 + r() * 0.05, 1, 1 + r() * 0.05); loaves.push(at(g, TABLE.x + (i < 6 ? -0.45 : 0.45) + (r() - 0.5) * 0.04, TABLE.height + 0.05 + (i % 6) * 0.095, TABLE.z + (r() - 0.5) * 0.04)); }
  merged(table, loaves, bread);

  // ---- Lampstand (Ex 25:31-37)
  const lamp = furnish('lampstand'), top = LAMPSTAND.height, stand = new THREE.Group(); stand.position.set(LAMPSTAND.x, 0, LAMPSTAND.z); lamp.add(stand);
  add(stand, lathe([[0, 0], [0.62, 0], [0.6, 0.06], [0.34, 0.16], [0.14, 0.34], [0.09, 0.5], [0.13, 0.6], [0.07, 0.72], [0.065, 1.4], [0.12, 1.5], [0.06, 1.6], [0.06, top - 0.1], [0.13, top]], 28), gold);
  const bud = lathe([[0.045, -0.09], [0.10, -0.03], [0.115, 0.03], [0.06, 0.09]], 14), cup = lathe([[0.04, -0.06], [0.08, 0], [0.17, 0.09], [0.155, 0.10], [0.05, 0.03], [0, 0.03]], 18);
  const buds: THREE.BufferGeometry[] = [], cups: THREE.BufferGeometry[] = [];
  [0.45, 0.9, 1.35].forEach(R => {
    const arm = add(stand, new THREE.TorusGeometry(R, 0.05, 12, 44, Math.PI), gold, 0, top - 0.04, 0); arm.rotation.z = Math.PI;
    [0.25, 0.5, 0.75, 1.0].forEach(a => [-1, 1].forEach(s => { const q = a * Math.PI / 2 * 0.92; const g = bud.clone(); g.rotateZ(s * (Math.PI / 2 - q)); buds.push(at(g, s * Math.sin(q) * R, top - 0.04 - Math.cos(q) * R, 0)); }));
  });
  const lamps = [-1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35]; lamps.forEach(x => cups.push(at(cup.clone(), x, top + 0.02, 0)));
  merged(stand, buds, gold); merged(stand, cups, gold); lamps.forEach(x => flame(stand, 0.34, x, top + 0.07, 0, 0.42));

  // ---- Altar of incense (Ex 30:1-6)
  const incense = furnish('incense');
  box(incense, gold, 0.9, INCENSE.height - 0.2, 0.9, INCENSE.x, INCENSE.height / 2, 0); box(incense, gold, 1.04, 0.12, 1.04, INCENSE.x, 0.08, 0); box(incense, gold, 1.06, 0.12, 1.06, INCENSE.x, INCENSE.height - 0.05, 0);
  for (const sx of [-0.42, 0.42]) for (const sz of [-0.42, 0.42]) add(incense, new THREE.ConeGeometry(0.075, 0.3, 10), gold, INCENSE.x + sx, INCENSE.height + 0.15, sz);
  add(incense, lathe([[0, 0], [0.2, 0.02], [0.3, 0.12], [0.27, 0.12], [0.16, 0.06], [0, 0.06]], 24), gold, INCENSE.x, INCENSE.height, 0);
  const wisps = Array.from({ length: 6 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t.smoke, color: '#efe6da', transparent: true, depthWrite: false, opacity: 0 })); s.userData.phase = i; s.raycast = () => undefined; root.add(s); return s; });

  // ---- Ark (Ex 25:10-22). Its long side runs north to south here, which is a choice.
  const ark = furnish('ark'), chest = new THREE.Group(); chest.position.set(ARK.x, 0, 0); ark.add(chest);
  box(chest, gold, ARK.width - 0.08, ARK.height - 0.1, ARK.length - 0.08, 0, ARK.height / 2 + 0.18, 0, 0.03); [0.22, ARK.height + 0.1].forEach(y => box(chest, gold, ARK.width + 0.06, 0.1, ARK.length + 0.06, 0, y, 0, 0.03)); box(chest, gold, ARK.width, 0.1, ARK.length, 0, ARK.height + 0.2, 0, 0.03);
  for (const sx of [-0.84, 0.84]) { add(chest, new THREE.CylinderGeometry(0.055, 0.055, 6.4, 14).rotateX(Math.PI / 2), gold, sx, 0.42, 0); [-0.95, 0.95].forEach(z => add(chest, new THREE.TorusGeometry(0.1, 0.025, 8, 20), gold, sx, 0.42, z)); }
  const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.bezierCurveTo(0.12, 0.34, 0.5, 0.42, 1.0, 0.24); wingShape.bezierCurveTo(0.84, 0.10, 0.6, 0.02, 0.4, -0.08); wingShape.bezierCurveTo(0.24, -0.12, 0.1, -0.1, 0, 0);
  for (const end of [-1, 1]) { // plain, faceless forms: Exodus gives their pose and wings, not their bodies
    add(chest, lathe([[0, 0], [0.3, 0], [0.27, 0.2], [0.17, 0.5], [0.13, 0.72], [0.05, 0.82], [0, 0.84]], 22), gold, 0, ARK.height + 0.24, end * 0.98);
    const head = add(chest, new THREE.SphereGeometry(0.125, 20, 14), gold, 0, ARK.height + 1.16, end * 0.92); head.scale.set(0.9, 1.15, 1);
    for (const sx of [-1, 1]) { const g = new THREE.ExtrudeGeometry(wingShape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 14 }); const w = add(chest, g, gold, sx * 0.08, ARK.height + 0.86, end * 0.96); w.rotation.set(sx * 0.5 * end, end > 0 ? Math.PI / 2 : -Math.PI / 2, 0); w.scale.setScalar(0.98); }
  }
  root.add(model);

  const land = buildSetting(t, heights, detail, kit), setting = land.setting;

  // ---- Light
  const sun = new THREE.DirectionalLight('#ffdcae', 4.2); sun.position.set(30, 27, 24); sun.castShadow = true; sun.shadow.mapSize.setScalar(detail === 'full' ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 24, bottom: -24, near: 1, far: 95 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  lights.add(sun, sun.target, new THREE.HemisphereLight('#b4c8e4', '#c79a69', 0.9));
  const lampLight = new THREE.PointLight('#ffb05a', 9, 9, 1.7), fireLight = new THREE.PointLight('#ff8a3a', 14, 10, 1.8), arkLight = new THREE.PointLight('#ffdcaa', 9, 8, 1.5);
  lampLight.position.set(LAMPSTAND.x * CUBIT, 1.75, LAMPSTAND.z * CUBIT - 0.45); fireLight.position.set(ALTAR.x * CUBIT, 2, 0); arkLight.position.set((ARK.x + 4.2) * CUBIT, 2.5, 0.9); lights.add(lampLight, fireLight, arkLight);

  const update = (time: number) => {
    clock.value = time;
    const flicker = 0.88 + Math.sin(time * 9) * 0.06 + Math.sin(time * 23.7) * 0.06; lampLight.intensity = 9 * flicker; fireLight.intensity = 14 * (0.8 + Math.sin(time * 11) * 0.1 + Math.sin(time * 17.3) * 0.1);
    smoke.forEach((s, i) => { const k = (time * 0.07 + i / smoke.length) % 1; s.position.set(ALTAR.x + k * k * 9 + Math.sin(time * 0.4 + i) * k * 1.4, h + 1.6 + k * 15, Math.cos(time * 0.3 + i * 2) * k * 1.6); s.scale.setScalar(1.6 + k * 8.5); s.material.rotation = s.userData.spin + time * 0.05; s.material.opacity = Math.min(1, k * 6) * (1 - k) ** 1.4 * 0.34; });
    wisps.forEach((s, i) => { const k = (time * 0.11 + i / wisps.length) % 1; s.position.set(INCENSE.x + Math.sin(time * 0.6 + i) * k * 0.25, INCENSE.height + 0.2 + k * 3.4, Math.cos(time * 0.5 + i) * k * 0.25); s.scale.setScalar(0.18 + k * 1.1); s.material.opacity = Math.min(1, k * 5) * (1 - k) * 0.30; });
    land.update(time);
    (water.material as THREE.MeshPhysicalMaterial).normalMap?.offset.set(time * 0.008, time * 0.005);
  };
  return { golden: [gold, wall], root, model, setting, roof, lights, furnishings, altarPosition: new THREE.Vector3(ALTAR.x * CUBIT, 1.6, 0), update };
};

export const disposeTree = (object: THREE.Object3D) => object.traverse(o => {
  const m = o as THREE.Mesh;
  if (m.geometry) m.geometry.dispose();
  (Array.isArray(m.material) ? m.material : [m.material]).filter(Boolean).forEach(mat => {
    Object.values(mat).forEach(v => { if (v instanceof THREE.Texture) v.dispose(); }); mat.dispose();
  });
});
