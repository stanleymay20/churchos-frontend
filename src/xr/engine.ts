import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Station } from '../learning/types';
import { canWalk, CUBIT, EYE } from './plan';
import { buildWorld, disposeTree } from './world';

export interface Stats { calls: number; triangles: number; fps: number }
export interface Engine {
  goTo(station: Station): void; setRoof(open: boolean): void; approachGuide(): void;
  enterVR(): Promise<void>; enterAR(overlay: HTMLElement): Promise<void>; exportForPhone(): Promise<Blob>;
  stats(): Stats; position(): { x: number; z: number }; dispose(): void;
}
interface Options {
  stations: Station[]; reducedMotion: boolean; onStation(id: string): void; onGuide(): void;
  onSession(mode: 'none' | 'vr' | 'ar'): void; onMove(): void;
}

export const createEngine = (host: HTMLElement, options: Options): Engine => {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !coarse, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.72;
  renderer.xr.enabled = true;
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const fog = new THREE.Fog('#dcc3a0', 60, 420);
  scene.fog = fog;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04).texture;
  scene.environment = environment; scene.environmentIntensity = 0.45;
  disposeTree(room); pmrem.dispose();

  const world = buildWorld(coarse ? 'light' : 'full');
  scene.add(world.root, world.lights);
  const sky = new Sky(); sky.scale.setScalar(900);
  const u = sky.material.uniforms;
  u.turbidity.value = 5; u.rayleigh.value = 1.3; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
  u.sunPosition.value.set(26, 30, 20); scene.add(sky);

  const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 1000);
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
  const panelCanvas = document.createElement('canvas'); panelCanvas.width = 1024; panelCanvas.height = 512;
  const panelTexture = new THREE.CanvasTexture(panelCanvas); panelTexture.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: panelTexture, transparent: true, toneMapped: false }));
  panel.visible = false; scene.add(panel);
  const drawPanel = (s: Station) => {
    const c = panelCanvas.getContext('2d'); if (!c) return;
    c.clearRect(0, 0, 1024, 512); c.fillStyle = 'rgba(24,16,11,.92)'; c.fillRect(0, 0, 1024, 512);
    c.fillStyle = '#ffb866'; c.font = '600 54px Cinzel, serif'; c.fillText(s.name, 48, 92, 928);
    c.fillStyle = '#fff6e8'; c.font = '36px Inter, sans-serif';
    let line = '', y = 160;
    s.summary.split(' ').forEach(word => {
      if (c.measureText(`${line}${word} `).width > 920) { c.fillText(line, 48, y); line = ''; y += 48; }
      line += `${word} `;
    });
    c.fillText(line, 48, y);
    c.fillStyle = '#e8c79a'; c.font = '30px Inter, sans-serif'; c.fillText(`Read: ${s.passages.join('; ')}`, 48, 460, 928);
    panelTexture.needsUpdate = true;
  };

  let mode: 'none' | 'vr' | 'ar' = 'none';
  let nearest = '';
  const visit = (s: Station) => {
    nearest = s.id; world.roof.visible = roofForced === null ? !s.openRoof : !roofForced; drawPanel(s); options.onStation(s.id);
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

  // Pointer: drag to look, tap to walk or to choose
  const pointer = new THREE.Vector2(), ray = new THREE.Raycaster();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  let drag: { id: number; x: number; y: number; moved: number } | null = null;
  const choose = (): void => {
    if (ray.intersectObject(world.guide, true).length) { options.onGuide(); return; }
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
  let hitSource: XRHitTestSource | null = null;
  const AR_SCALE = 0.02;
  const placeModel = () => {
    if (!reticle.visible) return;
    world.root.position.setFromMatrixPosition(reticle.matrix); world.root.visible = true;
  };
  const arLight = new THREE.HemisphereLight('#ffffff', '#b09a80', 2.6); arLight.visible = false; scene.add(arLight);
  const setMode = (next: typeof mode) => {
    mode = next;
    const ar = next === 'ar';
    sky.visible = world.setting.visible = world.guide.visible = world.lights.visible = !ar;
    scene.fog = ar ? null : fog; arLight.visible = ar;
    markers.forEach(m => { m.visible = !ar; });
    world.root.scale.setScalar(ar ? CUBIT * AR_SCALE : CUBIT); world.root.position.set(0, 0, 0); world.root.visible = !ar;
    if (ar) world.roof.visible = false;
    reticle.visible = false; panel.visible = next === 'vr';
    options.onSession(next);
  };
  const saved = { position: new THREE.Vector3(), yaw: 0 };
  const begin = async (kind: 'immersive-vr' | 'immersive-ar', init: XRSessionInit) => {
    if (!navigator.xr) throw new Error('unsupported');
    const session = await navigator.xr.requestSession(kind, init);
    saved.position.copy(rig.position); saved.yaw = yaw; glide = null;
    renderer.xr.setReferenceSpaceType(kind === 'immersive-ar' ? 'local' : 'local-floor');
    session.addEventListener('end', () => {
      if (hitSource) { hitSource.cancel(); hitSource = null; }
      setMode('none'); rig.position.copy(saved.position); rig.rotation.y = 0; yaw = saved.yaw;
      camera.position.set(0, EYE, 0); applyLook(); resize();
    });
    if (kind === 'immersive-ar') { rig.position.set(0, 0, 0); rig.rotation.y = 0; } else rig.rotation.y = yaw;
    camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0);
    await renderer.xr.setSession(session);
    setMode(kind === 'immersive-ar' ? 'ar' : 'vr');
    return session;
  };

  const resize = () => {
    if (renderer.xr.isPresenting) return;
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 78 : 65; camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize); observer.observe(host);

  const clock = new THREE.Clock(), viewer = new THREE.Vector3(), step = new THREE.Vector3(), forward = new THREE.Vector3();
  let frames = 0, since = performance.now(), fps = 0;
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
      const found = hitSource && space ? xrFrame.getHitTestResults(hitSource)[0] : undefined;
      const pose = found && space ? found.getPose(space) : undefined;
      reticle.visible = Boolean(pose);
      if (pose) reticle.matrix.fromArray(pose.transform.matrix);
    }
    camera.getWorldPosition(viewer);
    world.update(options.reducedMotion ? 0 : clock.elapsedTime, viewer);
    if (mode !== 'ar' && !glide) {
      const near = options.stations.find((s, i) => Math.hypot(viewer.x - markers[i].position.x, viewer.z - markers[i].position.z) < 0.7);
      if (near && near.id !== nearest) visit(near);
    }
    renderer.render(scene, camera);
    frames += 1;
    if (performance.now() - since > 1000) { fps = Math.round((frames * 1000) / (performance.now() - since)); frames = 0; since = performance.now(); }
  };

  const api: Engine = {
    goTo: s => { nearest = s.id; travel(s.stand[0], s.stand[1], s.look, () => visit(s)); if (s.openRoof && roofForced !== false) world.roof.visible = false; },
    setRoof: open => { roofForced = open; world.roof.visible = !open; },
    approachGuide: () => travel(49, -3, [44, 3, -4.5]),
    enterVR: async () => { await begin('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'bounded-floor'] }); },
    enterAR: async overlay => {
      const session = await begin('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: overlay } });
      const space = await session.requestReferenceSpace('viewer');
      hitSource = (await session.requestHitTestSource?.({ space })) || null;
    },
    exportForPhone: async () => {
      const { USDZExporter } = await import('three/examples/jsm/exporters/USDZExporter.js');
      const copy = new THREE.Group();
      const model = world.model.clone(true); copy.add(model);
      model.children.forEach(child => { if (child.type === 'Group' && child.children.length === world.roof.children.length) child.visible = false; });
      const hidden: THREE.Object3D[] = []; model.traverse(o => { if (!o.visible) hidden.push(o); }); hidden.forEach(o => o.removeFromParent());
      model.scale.setScalar(CUBIT * AR_SCALE); copy.updateMatrixWorld(true);
      const data = await new USDZExporter().parseAsync(copy, { maxTextureSize: 512 });
      return new Blob([data], { type: 'model/vnd.usdz+zip' });
    },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, fps }),
    position: () => ({ x: rig.position.x / CUBIT, z: rig.position.z / CUBIT }),
    dispose: () => {
      renderer.setAnimationLoop(null); renderer.xr.getSession()?.end().catch(() => undefined); observer.disconnect();
      host.removeEventListener('keydown', keydown); host.removeEventListener('keyup', keyup); host.removeEventListener('blur', blur);
      controllers.forEach(c => c.clear());
      disposeTree(scene); environment.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove();
    },
  };
  const first = options.stations[0];
  rig.position.set(first.stand[0] * CUBIT, 0, first.stand[1] * CUBIT); yaw = Math.PI / 2; pitch = 0.05; applyLook(); resize();
  visit(first);
  renderer.setAnimationLoop(frame);
  return api;
};
