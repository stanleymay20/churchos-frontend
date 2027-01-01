import { quailFlight } from './quail';
import * as THREE from 'three';
import { loadBody, Person } from '../people/person';
import { loadEnvironment } from '../xr/assets';
import { createStage } from '../xr/stage';
import { buildSetting, makeKit } from '../xr/world';
import { buildCamp, JAR, MAT } from '../manna/camp';
import type { Who } from '../manna/talk';
import { GatheringBowl } from '../manna/gather';
import { activeLine, film } from './timeline';

type Lens = Who | 'valley' | 'camp' | 'field' | 'grains' | 'portions' | 'jar' | 'inside' | 'hearth' | 'family';
const cuts: [number, Lens][] = [
  [0, 'valley'], [6, 'gran'], [11, 'hearth'], [15.5, 'camp'], [20, 'field'],
  [24, 'noa'], [29, 'elon'], [33, 'grains'], [36, 'noa'], [41, 'field'],
  [45, 'noa'], [49, 'family'], [52, 'portions'], [55.5, 'noa'], [59, 'elon'],
  [65, 'jar'], [68, 'elon'], [74, 'hearth'], [78.7, 'elon'], [81, 'jar'],
  [83.5, 'gran'], [86, 'inside'], [90, 'noa'], [94.8, 'elon'], [98.6, 'field'],
  [102, 'elon'], [104.4, 'portions'], [107.6, 'noa'], [113, 'hearth'],
  [117.6, 'gran'], [121.5, 'jar'], [123.5, 'inside'], [126.3, 'noa'],
  [129, 'elon'], [131, 'field'], [134.5, 'gran'], [138, 'portions'],
  [140, 'gran'], [144, 'family'], [146, 'jar'], [152, 'valley']
];
const V = THREE.Vector3;
const cast: Who[] = ['noa', 'elon', 'gran'];

// An independent stage. Watching, rewinding and seeking never issue a visitor
// action, write choices to the episode, or attach its movement listeners.
export async function makeFilm(host: HTMLElement) {
  const { textures, heights } = await loadEnvironment();
  const [mother, father, grandmother, woman, man] = await Promise.all([
    loadBody('noa', true, textures), loadBody('elon', true, textures),
    loadBody('gran', true, textures), loadBody('weaver', false, textures), loadBody('guide', false, textures)
  ]);
  if (!host.isConnected) return;
  const mobile = matchMedia('(pointer:coarse)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = createStage(host, mobile);
  const { scene, renderer, sky, camera } = stage;
  const clock = { value: 0 }, kit = makeKit(textures, clock);
  const land = buildSetting(textures, heights, 'light', kit, false, h => 46 * (1 - Math.exp(-h / 26)));
  const camp = buildCamp(textures, kit, mobile);
  const sun = new THREE.DirectionalLight('#ffdfaa', 3), ambient = new THREE.HemisphereLight('#e2e8ff', '#edb996', 1.65);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 120 });
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.025;
  const birds = quailFlight();
  scene.add(land.setting, camp.group, sun, ambient, birds.group);
  const actors = { noa: new Person(mother, undefined, 5), elon: new Person(father, undefined, 6), gran: new Person(grandmother, undefined, 7) };
  const gatherers = ['#57483a', '#8e5446', '#885e3e', '#49595a', '#7a6556'].map((tunic, i) => {
    const p = new Person(i % 2 ? man : woman, { tunic, scarf: i % 2 ? '#f5ead4' : '#714d37', sash: '#443024' }, i + 21);
    scene.add(p.object);
    return new GatheringBowl(p, camp.basket, i);
  });
  const elon = new GatheringBowl(actors.elon, camp.basket, 5);
  cast.forEach(n => scene.add(actors[n].object));
  const eye = new V(), aim = new V();
  let last = -1, lastLight = '', lastFood = '';
  function draw(time: number) {
    const t = clock.value = Math.max(0, Math.min(time, film.duration));
    const jump = last < 0 || last > t || t - last > 0.45;
    const dt = jump ? 0.25 : Math.min(t - last, 0.12);
    last = t;
    const index = cuts.reduce((k, row, i) => row[0] <= t ? i : k, 0);
    const [start, lens] = cuts[index], end = cuts[index + 1]?.[0] ?? film.duration;
    const u = reduced ? 0.5 : (t - start) / (end - start);
    const evening = t < 20 || (t >= 65 && t < 83.5) || (t >= 113 && t < 123.5) || t >= 152;
    const light = evening ? 'evening' : 'morning';
    if (light !== lastLight) {
      sun.position.set(evening ? -38 : 32, evening ? 8 : 19, 38);
      sun.color.set(evening ? '#ff9856' : '#ffdaae');
      ambient.intensity = evening ? 1.12 : 1.8;
      (scene.fog as THREE.Fog).color.set(evening ? '#e4a77b' : '#e1c4a0');
      sky.material.uniforms.sunPosition.value.copy(sun.position);
      sky.material.uniforms.rayleigh.value = evening ? 3.5 : 1.5;
      lastLight = light;
    }
    const field = (t >= 20 && t < 60) || (t >= 83.5 && t < 113);
    const open = (t >= 86 && t < 95) || (t >= 123.5 && t < 146);
    const spoiled = t >= 83.5 && t < 95;
    const food = [field, open, spoiled, t >= 52 && t < 81, t >= 102].join();
    if (food !== lastFood) {
      camp.ground(field, false); camp.serve((t >= 52 && t < 81) || t >= 102 ? 4 : 0);
      camp.jar(open, spoiled ? 'foul' : 'good');
      camp.carry(-1); lastFood = food;
    }
    camp.update(t, jump ? 1 : dt);
    birds.draw(t,reduced);
    gatherers.forEach((bowl, i) => {
      const p = bowl.p;
      p.object.visible = field || (t >= 129 && t < 134.5 && i < 2);
      if (!p.object.visible) return;
      const elapsed = t - (t >= 83.5 ? 83.5 : 20);
      const duration = 3.65 + (i * 3 % 5) * 0.22, cycle = duration + 1.6 + i * 0.22;
      const local = Math.max(0, elapsed - [1.1, 2.7, 0, 3.6, 1.9][i]);
      const step = Math.floor(local / cycle);
      const within = local - step * cycle;
      const phase = field && step < 5 ? Math.min(1, within / duration) : 0;
      const fill = field ? Math.min(1, (step + THREE.MathUtils.smoothstep(phase, 0.79, 0.87)) / 5) : 0;
      // Derive the path from film time, including on rewind. Take short
      // steps between patches and leave for camp after five deposits.
      const moving = THREE.MathUtils.smoothstep(within, duration, cycle);
      const distance = step < 5 ? (step + moving) * 0.91 : 4.55 + (local - 5 * cycle) * 0.95;
      const yaw = Math.PI + Math.sin(i * 5 + 1) * 0.35;
      const a = field ? i*4.7 - 9 + Math.sin(yaw) * distance : -0.65 + 2.4*i;
      const b = field ? 12 + i % 3 * 2.8 + Math.cos(yaw) * distance : 15.6 + 1.3*i;
      p.object.position.set(a, 0, b);
      p.object.rotation.y = field ? yaw : Math.PI + Math.sin(t * 0.85 + i) * 0.58;
      if (field && (within > duration || step >= 5)) p.walkTo(a + Math.sin(yaw), b + Math.cos(yaw), step >= 5 ? 0.95 : 0.83);
      else p.stop();
      if (jump) p.speed = 0;
      bowl.pose(phase, fill);
      p.update(t, dt);
      p.object.position.set(a, 0, b);
      bowl.sync();
    });
    const outside = (t >= 29 && t < 45) || (t >= 98.6 && t < 104.4) || (t >= 129 && t < 134.5);
    const positions = { noa: [-0.4, 1.88, -0.55], elon: outside ? [-2.4, 8.7, 2.8] : [-0.48, 4.12, -2.35], gran: [-2.93, 2.96, 1.43] };
    const l = activeLine(t);
    cast.forEach(n => {
      const p = actors[n], [a, b, yaw] = positions[n], speaking = l?.who === n;
      p.object.position.set(a, 0, b); p.object.rotation.y = yaw;
      p.say(speaking ? l.track.cues : null, speaking ? () => clock.value - l.at : null);
      p.act = speaking ? 'talk' : 'rest'; p.smile = t > 124 ? 0.68 : 0.14;
      p.gaze = new V(-1.5, t >= 84 && t < 92 ? 0.62 : 1.48, 3.05);
      if (n === 'elon' && outside) p.gaze.set(-1.1, 1.4, 5);
      if (lens === n) p.gaze.set(a + 2 * Math.sin(yaw), 1.52, b + 2 * Math.cos(yaw));
      if (n === 'elon') {
        if (outside) {
          const phase = THREE.MathUtils.clamp((t - 41) / 3.9, 0, 1);
          // Both of the story's mornings are reversible by seeking the film.
          const fill = t >= 129 ? 0 : t >= 98.6 ? 1 : 0.18 + 0.43 * THREE.MathUtils.smoothstep(phase, 0.79, 0.87);
          elon.pose(phase, fill);
        } else elon.hide();
      }
      p.update(t, dt);
      if (n === 'elon') elon.sync();
    });
    const portrait = camera.aspect < 0.95;
    switch (lens) {
      case 'valley': {
        const s = t > 150 ? 1 - u : u;
        eye.set(9 - 5*s, 8 - 3*s, 23 - 7*s); aim.set(0, 0.8, 1);
        break;
      }
      case 'camp': eye.set(-1.84+.16*u,.32,7.27-.47*u); aim.set(-2,.07+.22*(1-u),6.01); break;
      case 'hearth': eye.set(3.55, 0.58 + 0.5*u, 5.85); aim.set(2.55, 0.43, 4.25); break;
      case 'field':
        if (t >= 41 && t < 45) {
          const bend = actors.elon.harvest?.bend || 0;
          eye.set(-0.98 + u*0.22, 1.15 - bend*0.48, 6.96);
          aim.set(-2.36, 0.94 - bend*0.52, 8.48);
        } else {
          eye.set(-0.65 + u*0.85, 1.14 + u*0.27, 11.6); aim.set(0.32, 0.79, 15.9);
        }
        break;
      case 'grains': eye.set(-2 + u*0.3, 0.24, 8.5); aim.set(-2.05, 0, 9.05); break;
      case 'family': eye.set(-2.1 + u, 1.6, portrait ? 8.2 : 6.7); aim.set(-1.45, 1.14, 2.85); break;
      case 'jar': eye.set(-1.7 - u*0.3, 0.92, 3.12); aim.set(JAR.x, 0.42, JAR.z); break;
      case 'inside': eye.set(JAR.x + 0.05, 1.23 - 0.1*u, JAR.z + 0.17); aim.set(JAR.x, 0.57, JAR.z); break;
      case 'portions': eye.set(MAT.x + 0.15, portrait ? 1.95 : 1.06, 3.65 - u*0.2); aim.set(MAT.x + 0.1, 0.075, 2.89); break;
      default: {
        const p = actors[lens], yaw = p.object.rotation.y + (index % 2 ? 0.32 : -0.32) + 0.12 * u;
        const distance = (portrait ? 1.45 : 1.21) - 0.17 * u;
        const height = lens === 'elon' ? 1.58 : 1.47;
        eye.set(p.x + Math.sin(yaw) * distance, height + 0.05, p.z + Math.cos(yaw) * distance);
        aim.set(p.x, height - (portrait ? 0.19 : 0.13), p.z);

      }
    }
    camera.position.copy(eye); camera.lookAt(aim);
    renderer.render(scene, camera);
  }
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h); camera.aspect = w / h;
    camera.fov = camera.aspect < 0.95 ? 65 : 45;
    camera.updateProjectionMatrix(); draw(Math.max(0, last));
  };
  const observer = new ResizeObserver(resize);
  try { resize(); observer.observe(host); }
  catch (error) { stage.dispose(); throw error; }
  return { draw, dispose: () => { observer.disconnect(); stage.dispose(); } };
}
