import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { disposeTree } from './world';

/** The renderer, sky, haze and reflections shared by scenes. */
export const createStage = (host: HTMLElement, coarse: boolean) => {
  const renderer = new THREE.WebGLRenderer({ antialias: !coarse, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.66; renderer.xr.enabled = true;
  host.appendChild(renderer.domElement); renderer.domElement.setAttribute('aria-hidden', 'true'); renderer.domElement.style.touchAction = 'none';
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#dcc7a8', 60, 1100);
  const sky = new Sky(); sky.scale.setScalar(2400); const u = sky.material.uniforms;
  u.turbidity.value = 4.2; u.rayleigh.value = 1.25; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.84; u.sunPosition.value.set(34, 21, 24);
  const around = new THREE.Scene(); around.add(sky);
  const bounce = new THREE.Mesh(new THREE.CircleGeometry(900, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#b08658' })); bounce.position.y = -3; around.add(bounce);
  const pmrem = new THREE.PMREMGenerator(renderer), environment = pmrem.fromScene(around, 0.01, 0.1, 3000).texture;
  const room = new THREE.Scene(); room.add(new THREE.Mesh(new THREE.BoxGeometry(14, 5, 5), new THREE.MeshBasicMaterial({ color: '#e2c48c', side: THREE.BackSide })));
  [[-3, 0.4, -2], [0, 0.6, 2.2], [3.4, 0.2, -1.8]].forEach(([x, y, z]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(9) })); m.position.set(x, y, z); room.add(m); });
  const golden = pmrem.fromScene(room, 0.03, 0.1, 50).texture;
  scene.environment = environment; scene.environmentIntensity = 0.6; pmrem.dispose(); disposeTree(bounce); disposeTree(room); scene.add(sky);
  const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 2600), rig = new THREE.Group(); rig.add(camera); scene.add(rig);
  return { renderer, scene, sky, camera, rig, golden, dispose: () => { disposeTree(scene); environment.dispose(); golden.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); } };
};
