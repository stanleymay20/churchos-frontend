import * as THREE from 'three';
import { Ground, Spot } from '../people/ground';
import { EYE } from './plan';
import { createStage } from './stage';

/** What every walkable scene needs: a visitor who can look, walk, tap and wear a headset, a clock that can be stepped by hand, and nothing about the story. */
export interface Visitor { x: number; z: number; yaw: number; pitch: number; path: Spot[]; still: number; walked: number }
export interface ExploreOptions {
  ground: Ground; start: Pick<Visitor, 'x' | 'z' | 'yaw'>; reducedMotion: boolean; fullQuality: boolean;
  /** Is this spot free of people and things that move? */ free(x: number, z: number): boolean;
  /** Tapped something. Return true if it was dealt with, otherwise the visitor walks there. */ tapped(hit: THREE.Intersection): boolean;
  used(): void; spoke(): void; stepped(): void; update(dt: number, now: number): void; session(m: 'none' | 'vr'): void;
}
export const createExplorer = (host: HTMLElement, coarse: boolean, o: ExploreOptions) => {
  const stage = createStage(host, coarse), { renderer, scene, camera, rig } = stage, el = renderer.domElement;
  const visitor: Visitor = { ...o.start, pitch: -0.05, path: [], still: 0, walked: 0 }, eye = new THREE.Vector3(), keys = new Set<string>();
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), spot = new THREE.Vector3(), tmp = new THREE.Vector3(), m4 = new THREE.Matrix4();
  let now = 0, lower = 0, paused = false, manual = false, mode: 'none' | 'vr' = 'none', after: (() => void) | null = null, bob = 0, override: [THREE.Vector3, THREE.Vector3] | null = null;
  const forward = () => new THREE.Vector3(-Math.sin(visitor.yaw), 0, -Math.cos(visitor.yaw)), far = (x: number, z: number) => Math.hypot(visitor.x - x, visitor.z - z);
  const facing = (x: number, z: number, least = 0.4) => { const d = far(x, z) || 1, f = forward(); return ((x - visitor.x) * f.x + (z - visitor.z) * f.z) / d > least; };
  const stick = { forward: 0, right: 0 };
  const stop = () => {
    visitor.path = []; after = null; keys.clear(); drag = null;
    stick.forward = stick.right = 0;
  };
  const steer = (forward: number, right: number) => {
    if (paused) return;
    visitor.path = []; after = null; stick.forward = forward; stick.right = right;
  };
  const walkTo = (x: number, z: number, gap = 0, then: (() => void) | null = null) => { const d = far(x, z), k = Math.max(0, (d - gap) / (d || 1)); visitor.path = o.ground.path([visitor.x, visitor.z], [visitor.x + (x - visitor.x) * k, visitor.z + (z - visitor.z) * k]) || []; after = then; if (!visitor.path.length) { after = null; if (d <= gap + 0.3) then?.(); } };
  const shown = (x: THREE.Object3D) => { for (let q: THREE.Object3D | null = x; q; q = q.parent) if (!q.visible) return false; return true; };
  const choose = () => { stop(); const hit = ray.intersectObjects(scene.children, true).filter(h => shown(h.object) && !(h.object as THREE.Sprite).isSprite && !h.object.userData.ignore)[0]; if (hit && o.tapped(hit)) return; const p = ray.ray.intersectPlane(flat, spot); if (p && p.distanceTo(eye) < 45) walkTo(p.x, p.z); };

  let drag: { x: number; y: number; moved: number } | null = null;
  const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; el.setPointerCapture?.(e.pointerId); };
  const move = (e: PointerEvent) => { if (!drag || paused) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); if (drag.moved < 6) return; visitor.yaw += dx * 0.0042; visitor.pitch = THREE.MathUtils.clamp(visitor.pitch + dy * 0.0036, -1.15, 0.9); };
  const up = () => { if (drag && drag.moved < 6 && !paused) { const b = el.getBoundingClientRect(); pointer.set(((drag.x - b.left) / b.width) * 2 - 1, -((drag.y - b.top) / b.height) * 2 + 1); scene.updateMatrixWorld(); ray.setFromCamera(pointer, camera); choose(); } drag = null; };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { drag = null; });
  const keydown = (e: KeyboardEvent) => { if (paused || e.ctrlKey || e.metaKey || e.altKey) return; if (/^(Key[WASDQR]|Arrow)/.test(e.code)) { keys.add(e.code); e.preventDefault(); } else if (!e.repeat && (e.code === 'KeyE' || e.code === 'Enter')) { e.preventDefault(); o.used(); } else if (!e.repeat && e.code === 'KeyT') o.spoke(); };
  const keyup = (e: KeyboardEvent) => { keys.delete(e.code); }, blur = () => keys.clear();
  host.addEventListener('keydown', keydown); host.addEventListener('keyup', keyup); host.addEventListener('blur', blur);

  const beam = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -6)]), turned = [false, false];
  const hands = [0, 1].map(i => { const c = renderer.xr.getController(i), l = new THREE.Line(beam, new THREE.LineBasicMaterial({ color: '#ffb866' })); l.visible = false; l.userData.ignore = true; c.add(l); c.addEventListener('connected', () => { l.visible = mode === 'vr'; }); c.addEventListener('select', () => { m4.identity().extractRotation(c.matrixWorld); ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(m4); choose(); }); c.addEventListener('squeeze', () => o.used()); rig.add(c); return c; });
  const enterVR = async () => {
    if (!navigator.xr) throw new Error('unsupported'); const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking'] }); renderer.xr.setReferenceSpaceType('local-floor');
    s.addEventListener('end', () => { mode = 'none'; hands.forEach(c => { c.children[0].visible = false; }); camera.position.set(0, EYE, 0); rig.rotation.y = 0; resize(); o.session('none'); });
    camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0); try { await renderer.xr.setSession(s); } catch (x) { await s.end().catch(() => undefined); throw x; } mode = 'vr'; hands.forEach(c => { c.children[0].visible = true; }); o.session('vr');
  };
  const resize = () => { if (renderer.xr.isPresenting) return; const w = host.clientWidth || 1, h = host.clientHeight || 1; renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 76 : 62; camera.updateProjectionMatrix(); };
  const observer = new ResizeObserver(resize); observer.observe(host); resize();

  const travel = (dt: number) => {
    let f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0); visitor.yaw += ((keys.has('ArrowLeft') || keys.has('KeyQ') ? 1 : 0) - (keys.has('ArrowRight') || keys.has('KeyR') ? 1 : 0)) * dt * 1.5;
    if (mode === 'vr') renderer.xr.getSession()?.inputSources.forEach((src, i) => { const a = src.gamepad?.axes; if (!a || a.length < 4) return; if (src.handedness === 'left') { if (Math.abs(a[3]) > 0.2) f -= a[3]; if (Math.abs(a[2]) > 0.2) s += a[2]; } else if (Math.abs(a[2]) > 0.7) { if (!turned[i]) { visitor.yaw -= Math.sign(a[2]) * Math.PI / 6; turned[i] = true; } } else turned[i] = false; });
    f += stick.forward; s += stick.right;
    let dx = 0, dz = 0; const v = 1.75 * dt, arrive = () => { const go = after; after = null; go?.(); };
    if (f || s) { visitor.path = []; after = null; const h = mode === 'vr' ? camera.getWorldDirection(tmp).setY(0).normalize().clone() : forward(), n = Math.max(1, Math.hypot(f, s)); dx = (h.x * f - h.z * s) / n * v; dz = (h.z * f + h.x * s) / n * v; }
    else if (visitor.path.length) { const [x, z] = visitor.path[0], d = far(x, z); if (d < 0.12 + v) { visitor.path.shift(); if (!visitor.path.length) arrive(); } else { dx = (x - visitor.x) / d * v; dz = (z - visitor.z) / d * v; } }
    const x0 = visitor.x, z0 = visitor.z, open = (x: number, z: number) => o.ground.free(x, z) && o.free(x, z);
    const way = dx || dz ? [0, 0.5, -0.5, 1.0, -1.0, 1.4, -1.4].map(q => [dx * Math.cos(q) - dz * Math.sin(q), dx * Math.sin(q) + dz * Math.cos(q)].map(k => k * Math.cos(q * 0.8))).find(([a, b]) => open(visitor.x + a, visitor.z + b)) : null;
    if (way) { visitor.x += way[0]; visitor.z += way[1]; } else if ((dx || dz) && visitor.path.length) { stop(); }
    const moved = Math.hypot(visitor.x - x0, visitor.z - z0), before = Math.floor(visitor.walked / 0.72); visitor.still = moved > 0.0005 ? 0 : visitor.still + dt; visitor.walked += moved; if (Math.floor(visitor.walked / 0.72) !== before) o.stepped(); bob += ((moved > 0.0005 && !o.reducedMotion && mode === 'none' ? 1 : 0) - bob) * Math.min(1, dt * 6);
  };
  const update = (dt: number) => {
    now += dt; travel(dt);
    if (mode === 'vr') { rig.position.set(visitor.x, 0, visitor.z); rig.rotation.y = visitor.yaw; } else if (override) { rig.position.set(0, 0, 0); camera.position.copy(override[0]); camera.lookAt(override[1]); } else { rig.position.set(visitor.x, 0, visitor.z); camera.position.set(0, EYE - lower + Math.sin(visitor.walked * 8.7) * 0.018 * bob, 0); camera.rotation.set(visitor.pitch, visitor.yaw, 0, 'YXZ'); }
    camera.updateWorldMatrix(true, false); camera.getWorldPosition(eye); o.update(dt, now);
  };
  let last = performance.now(), since = last, frames = 0, fps = 0, slow = 0;
  const loop = () => {
    const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t; if (manual) return; if (!paused) update(dt); renderer.render(scene, camera); frames += 1;
    if (t - since > 1000) { fps = Math.round(frames * 1000 / (t - since)); frames = 0; since = t; slow = fps < 28 && !document.hidden ? slow + 1 : 0; if (slow >= 3 && !o.fullQuality && !renderer.xr.isPresenting && renderer.getPixelRatio() > 0.7) { slow = 0; renderer.setPixelRatio(Math.max(0.7, renderer.getPixelRatio() * 0.8)); resize(); } }
  };
  return {
    /** Bend down, in metres. */ bend: (d: number) => { lower = o.reducedMotion ? 0 : d; },
    stop, steer, stage, visitor, eye, forward, far, facing, walkTo, hands, enterVR, mode: () => mode, start: () => renderer.setAnimationLoop(loop), now: () => now,
    pause: (on: boolean) => { paused = on; if (on) stop(); else last = performance.now(); },
    test: { manual: (on: boolean) => { manual = on; last = performance.now(); }, step: (dt: number) => { if (!paused) update(dt); renderer.render(scene, camera); }, sim: (dt: number) => { if (!paused) update(dt); }, put: (x: number, z: number) => { visitor.x = x; visitor.z = z; visitor.path = []; }, look: (yaw: number, pitch: number) => { visitor.yaw = yaw; visitor.pitch = pitch; }, camera: (a: [number, number, number] | null, b?: [number, number, number]) => { override = a && b ? [new THREE.Vector3(...a), new THREE.Vector3(...b)] : null; }, stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, fps }) },
    dispose: () => { renderer.setAnimationLoop(null); renderer.xr.getSession()?.end().catch(() => undefined); observer.disconnect(); host.removeEventListener('keydown', keydown); host.removeEventListener('keyup', keyup); host.removeEventListener('blur', blur); stage.dispose(); },
  };
};
export type Explorer = ReturnType<typeof createExplorer>;
