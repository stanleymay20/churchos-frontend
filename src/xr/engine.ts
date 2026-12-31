import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { Station } from '../learning/types';
import { loadEnvironment } from './assets';
import { loadGuide } from './guide';
import { canWalk, CUBIT, EYE, TENT, TENT_WEST_X } from './plan';
import { createSound, Sound } from './sound';
import { buildWorld, disposeTree } from './world';

export interface Stats { calls: number; triangles: number; fps: number }
export interface Engine {
  goTo(station: Station): void; setRoof(open: boolean): void; approachGuide(): void;
  speak(id: string): Promise<void>; quiet(): void; setSound(on: boolean): void;
  /** A preset sets the exact size. Only `scale` is relative to the size now. */
  adjustAR(change: { rotate?: number; scale?: number; preset?: 'table' | 'full' }): number;
  enterVR(): Promise<void>; enterAR(overlay: HTMLElement): Promise<void>; exportForPhone(): Promise<Blob>;
  /** Pixels of the view covered by panels, so the subject sits in the part you can see. */
  setInset(right: number, bottom: number): void;
  guideAt(): [number, number] | null; roofVisible(): boolean; arScaleNow(): number;
  stats(): Stats; position(): { x: number; z: number }; dispose(): void;
}
interface Options {
  stations: Station[]; reducedMotion: boolean; fullQuality?: boolean; onStation(id: string): void; onGuide(): void; onSay(): void; onStep(by: number): void;
  onSession(mode: 'none' | 'vr' | 'ar'): void; onMove(): void;
}

export const AR_SIZE = { table: 0.02, full: 1 };

export const createEngine = async (host: HTMLElement, options: Options): Promise<Engine> => {
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) throw new Error('no-graphics');
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const { textures, heights } = await loadEnvironment();
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !coarse, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.62;
  renderer.xr.enabled = true;
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const fog = new THREE.Fog('#d9c3a4', 90, 1150);
  scene.fog = fog;
  const world = buildWorld(textures, heights, coarse ? 'light' : 'full');
  scene.add(world.root, world.setting, world.lights);
  const sky = new Sky(); sky.scale.setScalar(2400);
  const u = sky.material.uniforms;
  u.turbidity.value = 3.2; u.rayleigh.value = 1.15; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.82; u.sunPosition.value.set(30, 27, 24);
  // Reflections come from this scene's own sky and sand, so gold and bronze look as if they stand here
  const surround = new THREE.Scene(); surround.add(sky);
  const bounce = new THREE.Mesh(new THREE.CircleGeometry(900, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#b08658' })); bounce.position.y = -3; surround.add(bounce);
  const pmrem = new THREE.PMREMGenerator(renderer), environment = pmrem.fromScene(surround, 0.01, 0.1, 3000).texture;
  // Inside the tent, gold mostly reflects other gold. A small golden room stands in for that.
  const room = new THREE.Scene(), glow = (color: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.BackSide });
  room.add(new THREE.Mesh(new THREE.BoxGeometry(14, 5, 5), ['#e9c98f', '#e9c98f', '#f3ead8', '#94744c', '#dcb878', '#dcb878'].map((c, i) => glow(c, i === 2 ? 2.2 : 1))));
  [[-3, 0.4, -2], [0, 0.6, 2.2], [3.4, 0.2, -1.8], [5.5, 0.8, 1]].forEach(([x, y, z], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(i % 2 ? 0.5 : 0.32, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(9) })); m.position.set(x, y, z); room.add(m); });
  const goldLight = pmrem.fromScene(room, 0.03, 0.1, 50).texture; world.golden.forEach(m => { m.envMap = goldLight; m.envMapIntensity = 0.62; });
  scene.environment = environment; scene.environmentIntensity = 0.62; pmrem.dispose(); disposeTree(bounce); disposeTree(room); scene.add(sky);

  const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 2600);
  const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
  camera.position.y = EYE;
  let yaw = 0, pitch = 0;
  const applyLook = () => camera.rotation.set(pitch, yaw, 0, 'YXZ');

  // Markers on the ground, and a readable panel that follows the nearest one in a headset
  const markers = options.stations.map(s => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 40), new THREE.MeshBasicMaterial({ color: '#ffb866', transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(s.stand[0] * CUBIT, 0.02, s.stand[1] * CUBIT); m.userData.id = s.id;
    scene.add(m); return m;
  });
  const panelCanvas = document.createElement('canvas'); panelCanvas.width = 1024; panelCanvas.height = 640;
  const panelTexture = new THREE.CanvasTexture(panelCanvas); panelTexture.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9375), new THREE.MeshBasicMaterial({ map: panelTexture, transparent: true, toneMapped: false }));
  panel.visible = false; panel.renderOrder = 5; scene.add(panel);
  const BUTTONS: [string, number, () => void][] = [['Back', 48, () => options.onStep(-1)], ['Hear the guide', 330, () => options.onSay()], ['Next stop', 694, () => options.onStep(1)]];
  const drawPanel = (s: Station) => {
    const c = panelCanvas.getContext('2d'); if (!c) return;
    c.clearRect(0, 0, 1024, 640); c.fillStyle = 'rgba(24,16,11,.93)'; c.beginPath(); c.roundRect?.(0, 0, 1024, 640, 36); c.fill();
    c.fillStyle = '#ffb866'; c.font = '600 54px Cinzel, serif'; c.fillText(s.name, 48, 92, 928);
    c.fillStyle = '#fff6e8'; c.font = '36px Inter, sans-serif';
    let line = '', y = 160;
    s.summary.split(' ').forEach(word => {
      if (c.measureText(`${line}${word} `).width > 920) { c.fillText(line, 48, y); line = ''; y += 48; }
      line += `${word} `;
    });
    c.fillText(line, 48, y);
    c.fillStyle = '#e8c79a'; c.font = '30px Inter, sans-serif'; c.fillText(`Read: ${s.passages.join('; ')}`, 48, 470, 928);
    BUTTONS.forEach(([label, x], i) => { const w = i === 1 ? 336 : i === 0 ? 254 : 282; c.fillStyle = i === 2 ? '#f59347' : 'rgba(247,236,217,.16)'; c.beginPath(); c.roundRect?.(x, 520, w, 84, 20); c.fill(); c.fillStyle = i === 2 ? '#17100c' : '#fff6e8'; c.font = '600 34px Inter, sans-serif'; c.textAlign = 'center'; c.fillText(label, x + w / 2, 574, w - 16); c.textAlign = 'left'; });
    panelTexture.needsUpdate = true;
  };
  // Names float over the furnishings when you come near
  const labels = world.furnishings.filter(f => f.id !== 'gate').map(f => {
    const s = options.stations.find(i => i.id === f.id), c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
    if (g && s) { const text = s.name.replace(/^The |^Beyond the veil: the /, ''); g.font = '600 38px Cinzel, serif'; const w = Math.min(500, g.measureText(text).width + 44); g.fillStyle = 'rgba(24,16,11,.82)'; g.beginPath(); g.roundRect?.(256 - w / 2, 12, w, 70, 18); g.fill(); g.fillStyle = '#ffe6c2'; g.textAlign = 'center'; g.fillText(text, 256, 60, w - 20); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); sprite.scale.set(1.5, 0.28, 1); sprite.raycast = () => undefined;
    const b = new THREE.Box3().setFromObject(f.object); b.getCenter(sprite.position); sprite.position.y = b.max.y + (f.id === 'altar' ? 1.3 : 0.32); scene.add(sprite); return sprite;
  });

  let mode: 'none' | 'vr' | 'ar' = 'none';
  let nearest = '';
  const visit = (s: Station) => {
    nearest = s.id; placeGuide(s.id); world.roof.visible = roofForced === null ? !s.openRoof : !roofForced; drawPanel(s); options.onStation(s.id);
  };
  let roofForced: boolean | null = null;

  let glide: { from: THREE.Vector3; to: THREE.Vector3; yaw: [number, number]; pitch: [number, number]; t: number; done?: () => void } | null = null;
  const travel = (x: number, z: number, lookAt?: [number, number, number], done?: () => void) => {
    const to = new THREE.Vector3(x * CUBIT, 0, z * CUBIT);
    let toYaw = yaw, toPitch = pitch;
    if (lookAt) {
      const dx = lookAt[0] * CUBIT - to.x, dz = lookAt[2] * CUBIT - to.z, dy = lookAt[1] * CUBIT - EYE;
      toYaw = Math.atan2(-dx, -dz); toPitch = Math.atan2(dy, Math.hypot(dx, dz));
      toYaw = yaw + Math.atan2(Math.sin(toYaw - yaw), Math.cos(toYaw - yaw));
    }
    if (options.reducedMotion || mode === 'vr') {
      rig.position.copy(to);
      if (mode === 'none') { yaw = toYaw; pitch = toPitch; applyLook(); }
      if (done) done();
      return;
    }
    glide = { from: rig.position.clone(), to, yaw: [yaw, toYaw], pitch: [pitch, toPitch], t: 0, done };
  };

  let sound: Sound | null = null;
  const guide = await loadGuide(textures, () => sound, () => [rig.position.x, rig.position.z]).catch(e => { console.warn('The guide could not be loaded', e); return null; });
  const guideHome = new THREE.Vector3(44 * CUBIT, 0, -4.5 * CUBIT);
  if (guide) { guide.object.position.copy(guideHome); guide.object.rotation.y = Math.PI / 2; scene.add(guide.object); }
  // He waits near whichever stop you are at, so there is always someone to ask
  const guideSpots: Record<string, [number, number]> = { gate: [55, -3.4], altar: [27.5, -3.6], basin: [6.6, -3.2], lampstand: [-16.4, 3.2], table: [-16.4, -3.2], incense: [-24.4, 3], ark: [-25, 3.2] };
  const placeGuide = (id: string) => { const p = guideSpots[id]; if (guide && p) { guide.quiet(); guide.goTo(p[0] * CUBIT, p[1] * CUBIT); } }; // he walks there; he never jumps

  // Pointer: drag to look, tap to walk or to choose
  const pointer = new THREE.Vector2(), ray = new THREE.Raycaster();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  let drag: { id: number; x: number; y: number; moved: number } | null = null;
  const choose = (): void => {
    if (panel.visible) {
      const p = ray.intersectObject(panel)[0];
      if (p?.uv) { const x = p.uv.x * 1024, y = (1 - p.uv.y) * 640; if (y > 505) [...BUTTONS].reverse().find(b => x >= b[1])?.[2](); return; }
    }
    if (guide && ray.intersectObject(guide.object, true).length) { options.onGuide(); return; }
    const touched = world.furnishings.filter(f => f.id !== 'gate').map(f => ({ id: f.id, d: ray.intersectObject(f.object, true)[0]?.distance ?? Infinity })).sort((p, q) => p.d - q.d)[0];
    if (touched && touched.d < 9) { const wall = ray.intersectObject(world.model, true)[0]; const s = options.stations.find(i => i.id === touched.id); if (s && (!wall || wall.distance > touched.d - 0.05)) { api.goTo(s); return; } }
    const mark = ray.intersectObjects(markers)[0];
    if (mark) { const s = options.stations.find(i => i.id === mark.object.userData.id); if (s) api.goTo(s); return; }
    if (!ray.ray.intersectPlane(floor, hit)) return;
    const x = hit.x / CUBIT, z = hit.z / CUBIT;
    if (reachable(x, z)) { options.onMove(); travel(x, z); }
  };
  /** Checks the whole line, so a tap cannot pass through a wall. */
  const reachable = (x: number, z: number) => {
    let ax = rig.position.x / CUBIT, az = rig.position.z / CUBIT;
    const n = Math.max(1, Math.ceil(Math.hypot(x - ax, z - az) / 0.5)), sx = (x - ax) / n, sz = (z - az) / n;
    for (let i = 0; i < n; i++) { if (!canWalk(ax, az, ax + sx, az + sz)) return false; ax += sx; az += sz; }
    return true;
  };
  const el = renderer.domElement; el.style.touchAction = 'none';
  const down = (e: PointerEvent) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; el.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved < 6) return;
    glide = null;
    yaw += dx * 0.0042; pitch = THREE.MathUtils.clamp(pitch + dy * 0.0042, -1.3, 1.3); applyLook();
  };
  const up = (e: PointerEvent) => {
    if (drag && drag.moved < 6) {
      const b = el.getBoundingClientRect();
      pointer.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
      ray.setFromCamera(pointer, camera); choose();
    }
    drag = null;
  };
  const cancel = () => { drag = null; };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', cancel);

  // Keyboard works while the scene itself has focus, so it never traps the page
  const keys = new Set<string>();
  const MOVES = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  const keydown = (e: KeyboardEvent) => { if (MOVES.includes(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey) { keys.add(e.code); e.preventDefault(); } };
  const keyup = (e: KeyboardEvent) => keys.delete(e.code);
  const blur = () => keys.clear();
  host.addEventListener('keydown', keydown); host.addEventListener('keyup', keyup); host.addEventListener('blur', blur);

  // Headset controllers: point and pull the trigger to move, stick to turn in steps
  const beam = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -6)]);
  const turned = [false, false];
  const m4 = new THREE.Matrix4();
  const controllers = [0, 1].map(i => {
    const c = renderer.xr.getController(i);
    const line = new THREE.Line(beam, new THREE.LineBasicMaterial({ color: '#ffb866' })); line.visible = false; c.add(line);
    c.addEventListener('connected', () => { line.visible = mode === 'vr'; });
    c.addEventListener('disconnected', () => { line.visible = false; });
    c.addEventListener('select', () => {
      if (mode === 'ar') { placeModel(); return; }
      m4.identity().extractRotation(c.matrixWorld);
      ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(m4);
      choose();
    });
    rig.add(c); return c;
  });

  // AR: find a surface, then place the whole court as a tabletop model
  const reticle = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb866' }));
  reticle.matrixAutoUpdate = false; reticle.visible = false; scene.add(reticle);
  let hitSource: XRHitTestSource | null = null, anchor: XRAnchor | null = null, lastHit: XRHitTestResult | null = null, arScale = 0.02, arTurn = 0;
  const placeModel = () => {
    if (!reticle.visible) return;
    world.root.position.setFromMatrixPosition(reticle.matrix); world.root.visible = true;
    // Where the device supports anchors, tie the model to the real surface so it stays put
    anchor?.delete(); anchor = null; lastHit?.createAnchor?.()?.then(a => { anchor = a; }).catch(() => undefined);
  };
  const arLight = new THREE.HemisphereLight('#ffffff', '#b09a80', 2.6); arLight.visible = false; scene.add(arLight);
  const setMode = (next: typeof mode) => {
    mode = next;
    const ar = next === 'ar';
    sky.visible = world.setting.visible = world.lights.visible = !ar; if (guide) guide.object.visible = !ar;
    scene.fog = ar ? null : fog; arLight.visible = ar;
    markers.forEach(m => { m.visible = !ar; }); labels.forEach(l => { l.visible = !ar; });
    if (!ar) { anchor?.delete(); anchor = null; arTurn = 0; }
    world.root.rotation.y = 0; world.root.scale.setScalar(ar ? CUBIT * arScale : CUBIT); world.root.position.set(0, 0, 0); world.root.visible = !ar;
    if (ar) world.roof.visible = false; else { const s = options.stations.find(i => i.id === nearest); world.roof.visible = roofForced === null ? !s?.openRoof : !roofForced; arScale = AR_SIZE.table; }
    reticle.visible = false; panel.visible = next === 'vr';
    options.onSession(next);
  };
  const saved = { position: new THREE.Vector3(), yaw: 0 };
  const begin = async (kind: 'immersive-vr' | 'immersive-ar', init: XRSessionInit) => {
    if (!navigator.xr) throw new Error('unsupported');
    const session = await navigator.xr.requestSession(kind, init);
    saved.position.copy(rig.position); saved.yaw = yaw; glide = null; camera.clearViewOffset();
    renderer.xr.setReferenceSpaceType(kind === 'immersive-ar' ? 'local' : 'local-floor');
    session.addEventListener('end', () => {
      if (hitSource) { hitSource.cancel(); hitSource = null; }
      setMode('none'); rig.position.copy(saved.position); rig.rotation.y = 0; yaw = saved.yaw;
      camera.position.set(0, EYE, 0); applyLook(); resize();
    });
    if (kind === 'immersive-ar') { rig.position.set(0, 0, 0); rig.rotation.y = 0; } else rig.rotation.y = yaw;
    camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0);
    try { await renderer.xr.setSession(session); } catch (e) { await session.end().catch(() => undefined); throw e; }
    setMode(kind === 'immersive-ar' ? 'ar' : 'vr');
    return session;
  };

  let insetRight = 0, insetBottom = 0;
  const resize = () => {
    if (renderer.xr.isPresenting) return;
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 78 : 65;
    camera.setViewOffset(w, h, insetRight / 2, insetBottom / 2, w, h); // also updates the projection
  };
  const observer = new ResizeObserver(resize); observer.observe(host);

  const clock = new THREE.Clock(), viewer = new THREE.Vector3(), step = new THREE.Vector3(), forward = new THREE.Vector3();
  let frames = 0, since = performance.now(), fps = 0, slow = 0;
  const frame = (_: number, xrFrame?: XRFrame) => {
    const dt = Math.min(clock.getDelta(), 0.1);
    if (document.hidden && mode === 'none') return;
    if (glide) {
      glide.t = Math.min(1, glide.t + dt / 1.5);
      const k = glide.t * glide.t * (3 - 2 * glide.t);
      rig.position.lerpVectors(glide.from, glide.to, k);
      yaw = THREE.MathUtils.lerp(glide.yaw[0], glide.yaw[1], k); pitch = THREE.MathUtils.lerp(glide.pitch[0], glide.pitch[1], k); applyLook();
      if (glide.t === 1) { const { done } = glide; glide = null; if (done) done(); }
    } else if (mode === 'none' && keys.size) {
      const has = (...k: string[]) => (k.some(i => keys.has(i)) ? 1 : 0);
      const ahead = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'), side = has('KeyD') - has('KeyA');
      yaw += (has('ArrowLeft') - has('ArrowRight')) * dt * 1.5; applyLook();
      step.set(side, 0, -ahead);
      if (step.lengthSq()) {
        step.normalize().multiplyScalar(dt * 3.2).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
        const x = rig.position.x / CUBIT, z = rig.position.z / CUBIT;
        if (canWalk(x, z, x + step.x / CUBIT, z)) rig.position.x += step.x;
        if (canWalk(rig.position.x / CUBIT, z, rig.position.x / CUBIT, z + step.z / CUBIT)) rig.position.z += step.z;
      }
    }
    if (mode === 'vr') {
      const session = renderer.xr.getSession();
      session?.inputSources.forEach((source, i) => {
        const x = source.gamepad?.axes[2] || 0;
        if (i < 2) { if (Math.abs(x) > 0.7 && !turned[i]) rig.rotation.y -= Math.sign(x) * Math.PI / 6; turned[i] = Math.abs(x) > 0.7; }
      });
      camera.getWorldPosition(viewer); camera.getWorldDirection(forward); forward.y = 0; forward.normalize();
      panel.position.copy(viewer).addScaledVector(forward, 1.9).setY(viewer.y - 0.45); panel.lookAt(viewer);
    }
    if (mode === 'ar' && xrFrame) {
      const space = renderer.xr.getReferenceSpace();
      const found = hitSource && space ? xrFrame.getHitTestResults(hitSource)[0] : undefined; lastHit = found || null;
      const held = anchor && space ? xrFrame.getPose(anchor.anchorSpace, space) : undefined;
      if (held) world.root.position.set(held.transform.position.x, held.transform.position.y, held.transform.position.z);
      const pose = found && space ? found.getPose(space) : undefined;
      reticle.visible = Boolean(pose);
      if (pose) reticle.matrix.fromArray(pose.transform.matrix);
    }
    camera.getWorldPosition(viewer);
    const calm = options.reducedMotion ? 0 : clock.elapsedTime;
    world.update(calm, camera); if (guide && mode !== 'ar') guide.update(clock.elapsedTime, dt, viewer);
    camera.getWorldDirection(forward); sound?.listen(viewer.x, viewer.y, viewer.z, forward.x, forward.z);
    const cx = viewer.x / CUBIT, inside = cx < TENT.doorX - 1 && cx > TENT_WEST_X && Math.abs(viewer.z / CUBIT) < TENT.width / 2;
    scene.environmentIntensity += ((mode === 'ar' ? 1 : inside ? (world.roof.visible ? 0.22 : 0.42) : 0.62) - scene.environmentIntensity) * Math.min(1, dt * 2.5);
    if (mode !== 'ar') labels.forEach(l => { const d = l.position.distanceTo(viewer), m = l.material; m.opacity += ((d < 6.5 && d > 1.1 ? 1 : 0) - m.opacity) * Math.min(1, dt * 5); l.visible = m.opacity > 0.02; });
    if (mode !== 'ar' && !glide) {
      const near = options.stations.find((s, i) => Math.hypot(viewer.x - markers[i].position.x, viewer.z - markers[i].position.z) < 0.7);
      if (near && near.id !== nearest) visit(near);
    }
    renderer.render(scene, camera);
    frames += 1;
    if (performance.now() - since > 1000) { fps = Math.round((frames * 1000) / (performance.now() - since)); frames = 0; since = performance.now();
      // Trade sharpness for smooth movement on slower devices, one step at a time
      slow = fps < 28 && !document.hidden ? slow + 1 : 0;
      if (slow >= 3 && !options.fullQuality && !renderer.xr.isPresenting && renderer.getPixelRatio() > 0.75) { slow = 0; renderer.setPixelRatio(Math.max(0.75, renderer.getPixelRatio() * 0.8)); resize(); }
    }
  };

  const api: Engine = {
    goTo: s => { nearest = s.id; travel(s.stand[0], s.stand[1], s.look, () => visit(s)); if (s.openRoof && roofForced !== false) world.roof.visible = false; },
    speak: async id => { if (!sound) sound = createSound([world.altarPosition.x, world.altarPosition.y, world.altarPosition.z]); await guide?.speak(id); },
    quiet: () => guide?.quiet(),
    setSound: on => { if (!sound) sound = createSound([world.altarPosition.x, world.altarPosition.y, world.altarPosition.z]); sound?.setOn(on); if (!on) guide?.quiet(); },
    adjustAR: ({ rotate = 0, scale = 1, preset }) => { arTurn += rotate; arScale = preset ? AR_SIZE[preset] : THREE.MathUtils.clamp(arScale * scale, 0.005, 1); world.root.rotation.y = arTurn; world.root.scale.setScalar(CUBIT * arScale); return arScale; },
    setRoof: open => { roofForced = open; world.roof.visible = !open; },
    approachGuide: () => {
      if (!guide) return; const g = guide.object.position, d = new THREE.Vector3().copy(rig.position).sub(g).setY(0), n = d.length(); if (n < 1.9 && n > 1.1) { travel(rig.position.x / CUBIT, rig.position.z / CUBIT, [g.x / CUBIT, 3.55, g.z / CUBIT]); return; }
      d.normalize().multiplyScalar(1.5); const x = (g.x + d.x) / CUBIT, z = (g.z + d.z) / CUBIT; travel(x, z, [g.x / CUBIT, 3.55, g.z / CUBIT]);
    },
    enterVR: async () => { await begin('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'bounded-floor'] }); },
    enterAR: async overlay => {
      const session = await begin('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay', 'anchors'], domOverlay: { root: overlay } });
      const space = await session.requestReferenceSpace('viewer');
      hitSource = (await session.requestHitTestSource?.({ space })) || null;
    },
    exportForPhone: async () => {
      const { USDZExporter } = await import('three/examples/jsm/exporters/USDZExporter.js');
      const copy = new THREE.Group();
      const model = world.model.clone(true); copy.add(model);
      model.children.forEach(child => { if (child.type === 'Group' && child.children.length === world.roof.children.length) child.visible = false; });
      const hidden: THREE.Object3D[] = []; model.traverse(o => { if (!o.visible) hidden.push(o); }); hidden.forEach(o => o.removeFromParent());
      model.traverse(o => { if (o.userData.flame) o.visible = false; }); const flames: THREE.Object3D[] = []; model.traverse(o => { if (!o.visible) flames.push(o); }); flames.forEach(o => o.removeFromParent());
      model.scale.setScalar(CUBIT * 0.02); copy.updateMatrixWorld(true);
      const data = await new USDZExporter().parseAsync(copy, { maxTextureSize: 256 });
      return new Blob([data], { type: 'model/vnd.usdz+zip' });
    },
    setInset: (right, bottom) => { insetRight = right; insetBottom = bottom; resize(); },
    guideAt: () => guide?.at() || null, roofVisible: () => world.roof.visible, arScaleNow: () => arScale,
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, fps }),
    position: () => ({ x: rig.position.x / CUBIT, z: rig.position.z / CUBIT }),
    dispose: () => {
      renderer.setAnimationLoop(null); renderer.xr.getSession()?.end().catch(() => undefined); observer.disconnect();
      host.removeEventListener('keydown', keydown); host.removeEventListener('keyup', keyup); host.removeEventListener('blur', blur);
      controllers.forEach(c => c.clear());
      guide?.quiet(); sound?.dispose(); disposeTree(scene); environment.dispose(); goldLight.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove();
    },
  };
  const first = options.stations[0];
  rig.position.set(first.stand[0] * CUBIT, 0, first.stand[1] * CUBIT); yaw = Math.PI / 2; pitch = 0.05; applyLook(); resize();
  visit(first);
  renderer.setAnimationLoop(frame);
  return api;
};
