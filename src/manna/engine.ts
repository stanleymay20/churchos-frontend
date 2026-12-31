/* eslint-disable no-loop-func -- the routines below are generators that never run in parallel */
import { Speech, AudioStatus } from '../people/speech';
import { Exchange, Neighbours, personHit } from '../people/neighbours';
import * as THREE from 'three';
import cues from '../data/story.manna.cues.json';
import { begin, choose, Outcome, resume, Run } from '../consequence/engine';
import { Camp, manna, weekday } from '../data/scenario.manna';
import { act, Doing, face, go, Mind, until, wait } from '../people/mind';
import { Ground, Spot } from '../people/ground';
import { loadBody, Person } from '../people/person';
import { Self } from '../people/self';
import { Cues, Voices } from '../people/voices';
import { loadEnvironment } from '../xr/assets';
import { createExplorer } from '../xr/explore';
import { createSound, Sound } from '../xr/sound';
import { createSigns } from '../xr/signs';
import { buildSetting, makeKit } from '../xr/world';
import { BED, blocked, buildCamp, FIELD, FIRE, JAR, MAT } from './camp';
import { GatheringBowl } from './gather';
import { Deed, deedLabel, Line, line, NAME, QUESTIONS, Who } from './talk';

export interface View { walking: boolean; engaged: boolean; neighbour: Exchange | null; caption: Line | null; near: Who | null; ask: Line[]; deeds: Deed[]; day: number; hour: Camp['hour']; scoops: number; session: 'none' | 'vr'; done: boolean; outcomes: Outcome[]; chose: string[] }
export interface MannaEngine {
  /** Presses a sign as a controller would. For tests. */ press(id: string): void;
  deed(d: Deed, meant?: boolean): void; ask(id: string): void; replay(): void; pause(on: boolean): void; setSound(on: boolean): void; testSound(): void; retrySound(): void;
  stop(): void; steer(forward: number, right: number): void; endTalk(): void; followUp(): void; enterVR(): Promise<void>; dispose(): void;
  state(): Record<string, unknown>; log(): { t: number; what: string }[]; manual(on: boolean): void; step(dt: number): void; sim(dt: number): void; put(x: number, z: number): void; look(yaw: number, pitch: number): void; camera(a: [number, number, number] | null, b?: [number, number, number]): void; stats(): { calls: number; triangles: number; fps: number };
}
interface Options { onAudio(s: AudioStatus): void; onView(v: View): void; onFade(text: string | null): void; reducedMotion: boolean; fullQuality: boolean; saved?: string }
const DAYS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];

export const createManna = async (host: HTMLElement, o: Options): Promise<MannaEngine> => {
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) throw new Error('no-graphics'); probe.getExtension('WEBGL_lose_context')?.loseContext();
  const coarse = window.matchMedia('(pointer: coarse)').matches, { textures: t, heights } = await loadEnvironment(), clock = { value: 0 };
  const [mother, father, oldWoman, farMan, farWoman, farChild] = await Promise.all([loadBody('noa', true, t), loadBody('elon', true, t), loadBody('gran', true, t), loadBody('guide', false, t), loadBody('weaver', false, t), loadBody('child', false, t)]);
  const people: Record<Who, Person> = { noa: new Person(mother, undefined, 5), elon: new Person(father, undefined, 6), gran: new Person(oldWoman, undefined, 7) }, names = Object.keys(people) as Who[];
  const crowd: { person: Person; mind: Mind; bowl: GatheringBowl; restart(): void }[] = [], ground = new Ground(-34, -14, 34, 34, 0.25, blocked);
  let run: Run<Camp> = o.saved ? resume(manna, o.saved) : begin(manna), scoops = 0, opened = false, done = false, searched = false, talking: Who | null = null, caption: Line | null = null, sound: Sound | null = null, wantSound = false, key = '', dark = false, paused = false, said: string[] = [];
  const events: { t: number; what: string }[] = [], record = (what: string) => { events.push({ t: Math.round(x.now() * 100) / 100, what }); };
  const x = createExplorer(host, coarse, {
    ground, start: { x: -0.7, z: 0.2, yaw: Math.PI }, reducedMotion: o.reducedMotion, fullQuality: o.fullQuality,
    free: (a, b) => !names.some(n => people[n].distance(a, b) < 0.42 && people[n].distance(a, b) < people[n].distance(x.visitor.x, x.visitor.z)),
    tapped: hit => tapped(hit), used: () => { const d = deeds()[0]; if (d && d !== 'keep') deed(d); }, spoke: () => { const n = near(); if (n) attendTo(n); }, stepped: () => sound?.tap('step', [x.visitor.x, 0.05, x.visitor.z], 0.35),
    update: (dt, now) => update(dt, now), session: () => tell(),
  });
  const { scene, sky } = x.stage, kit = makeKit(t, clock), v = x.visitor;
  // The wilderness of Sin lies before Sinai (Exodus 16:1), so there is no great mountain here, only broken hills
  const land = buildSetting(t, heights, coarse ? 'light' : 'full', kit, false, h => 46 * (1 - Math.exp(-h / 26))); scene.add(land.setting);
  const camp = buildCamp(t, kit, coarse); scene.add(camp.group);
  const sun = new THREE.DirectionalLight('#ffd9a8', 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 110 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; const fill = new THREE.HemisphereLight('#b9cdea', '#edc79c', 1.4); scene.add(sun, sun.target, fill);
  names.forEach(n => scene.add(people[n].object)); const me = new Self(father, { tunic: '#7a6a55', scarf: '#cdbd9d', sash: '#3b2a20' }); scene.add(me.person.object); let walkedBefore = 0, stoop = 0, stoopFor = 0; const reachAt = new THREE.Vector3(), grasp = new THREE.Vector3();

  // ---- Light for each part of the day
  const LIGHT = { early: { dir: [46, 7.5, 40], sun: '#ffc48c', power: 2.5, sky: '#a9bfe2', low: '#d9b48e', fill: 1.55, haze: '#d8c2ae', air: 1.9 }, hot: { dir: [14, 52, 22], sun: '#fff1da', power: 4.6, sky: '#c4d6ee', low: '#edc79c', fill: 1.9, haze: '#e6d6ba', air: 1.1 }, evening: { dir: [-50, 6, 26], sun: '#ff8a48', power: 2.6, sky: '#a79cc0', low: '#d98f68', fill: 1.2, haze: '#d9a98a', air: 3.4 } };
  const dir = new THREE.Vector3(...(LIGHT.early.dir as [number, number, number])), aim = new THREE.Vector3(), tint = new THREE.Color();
  const light = (dt: number) => { const l = LIGHT[run.world.hour], k = dt < 0 ? 1 : 1 - Math.exp(-0.8 * dt); dir.lerp(aim.set(...(l.dir as [number, number, number])), k); sun.color.lerp(tint.set(l.sun), k); sun.intensity += (l.power - sun.intensity) * k; fill.color.lerp(tint.set(l.sky), k); fill.groundColor.lerp(tint.set(l.low), k); fill.intensity += (l.fill - fill.intensity) * k; (scene.fog as THREE.Fog).color.lerp(tint.set(l.haze), k); sky.material.uniforms.sunPosition.value.copy(dir); sky.material.uniforms.rayleigh.value += (l.air - sky.material.uniforms.rayleigh.value) * k; sun.position.set(v.x, 0, v.z).add(aim.copy(dir).normalize().multiplyScalar(52)); sun.target.position.set(v.x, 0, v.z); };

  // ---- Speaking
  const speech = new Speech(`${process.env.PUBLIC_URL || ''}/audio/manna/wake.mp3`, o.onAudio, () => sound);
  const visitors = new Neighbours(() => wantSound);
  const voices = new Voices('manna', cues as unknown as Cues, () => speech, l => { caption = l ? line(l.id) : null; if (l) visitors.end(); if (l) record(`says ${l.who}: ${l.id}`); tell(); }, () => x.now());
  const toVisitor = (p: Person) => p.distance(v.x, v.z);
  /** One line, spoken when nobody else is speaking. Waits its turn, and is dropped if the day has moved on. */
  function* say(id: string, facing = true): Doing { const l = line(id), p = people[l.who], day = run.world.day; yield until(() => !voices.now || run.world.day !== day, 20); if (run.world.day !== day || dark) return; let over = false; said.push(id); if (facing) yield turn(p); p.act = p.act === 'carry' ? 'carry' : 'talk'; voices.say(l, p).then(() => { over = true; if (p.act === 'talk') p.act = 'rest'; }); yield () => { p.gaze = x.eye; return over; }; p.gaze = null; }
  const turn = (p: Person) => toVisitor(p) < 9 ? face(p, v.x, v.z) : () => true;
  function* conversation(...ids: string[]): Doing { for (const id of ids) { yield* say(id); yield wait(0.4); } }
  const queue: string[][] = []; let talkingNow = false;
  function* host_(): Doing { for (;;) { yield until(() => queue.length > 0 && !dark); const ids = queue.shift() as string[]; talkingNow = true; yield* conversation(...ids); talkingNow = false; } }
  const family = new Mind(people.noa, host_); // lines the household says about what has happened, one set at a time
  const tellAll = (...ids: string[]) => { queue.push(ids); };

  // ---- What the household does by itself
  const around = { ground, visitor: (): Spot => [v.x, v.z] }, walk = (p: Person, a: number, b: number, pace = 1) => go(p, around, a, b, pace, 0.3), quiet = (p: Person) => !p.speaking;
  const early = () => run.world.hour === 'early' && !run.world.measured, rest = () => weekday(run.world) === 7;
  function* noaDay(): Doing { const p = people.noa; for (;;) {
    if (run.world.hour === 'evening') { yield walk(p, MAT.x + 0.9, MAT.z - 0.4); yield face(p, MAT.x, MAT.z); yield wait(4); continue; }
    if (rest()) { yield walk(p, MAT.x + 1.1, MAT.z + 0.4, 0.8); yield face(p, 2, 9); yield wait(6); continue; }
    yield walk(p, MAT.x + 0.1, MAT.z - 1.0); yield face(p, MAT.x, MAT.z); if (quiet(p)) yield act(p, 'cloth', 7); yield wait(1.5); yield walk(p, FIRE.x - 1.1, FIRE.z - 0.2); yield face(p, FIRE.x, FIRE.z); if (quiet(p)) yield act(p, 'cloth', 5); yield wait(2.5); } }
  const fatherBowl = new GatheringBowl(people.elon, camp.basket, 5);
  // A finite morning errand. The contents are illustrative and never change
  // the visitor's inventory. The household stops collecting once it has enough.
  function* collect(bowl: GatheringBowl, i: number, patch: Spot, home: Spot): Doing {
    const p = bowl.p, child = i < 8 && others[i][2] === 2;
    const steps = (child ? 2 : 3 + i % 3) + (weekday(run.world) === 6 ? 2 : 0);
    const pace = 0.81 + (i * 3 % 5) * 0.085;
    bowl.returning = false;
    bowl.pose(0, 0);
    yield wait(0.35 + (i * 7 % 11) * 0.63);
    for (let j = 0; j < steps && early() && !rest(); j++) {
      const angle = 2.4 * j + i * 0.93, distance = j ? 1.65 + 0.38 * (i % 3) : 0;
      const a = patch[0] + distance * Math.cos(angle), b = patch[1] + distance * Math.sin(angle);
      yield walk(p, a, b, pace);
      if (!early() || rest()) break;
      yield face(p, p.x + Math.sin(angle), p.z + Math.cos(angle));
      yield wait(0.27 + 0.19 * ((j + i) % 4));
      if (!early() || rest()) break;
      let t = 0, lifted = false;
      const duration = 3.4 + (i * 17 + j * 7) % 9 * 0.14;
      yield dt => {
        if (!early() && !lifted) {
          t = Math.max(0, t - dt / 1.9);
          bowl.pose(t, j / steps);
          return t === 0;
        }
        t = Math.min(1, t + dt / duration);
        if (!lifted && t >= 0.43) {
          lifted = true;
          const q = p.pinch('R');
          camp.taken(q.x, q.z);
        }
        bowl.pose(t, (j + THREE.MathUtils.smoothstep(t, 0.79, 0.87)) / steps);
        return t >= 1;
      };
      yield wait(0.28 + (i * 2 + j * 5) % 6 * 0.26);
    }
    bowl.returning = true;
    yield walk(p, home[0], home[1], pace * 0.89);
    yield face(p, home[0], home[1] - 2);
    yield wait(0.65);
    let lowering = 0;
    yield dt => { lowering = Math.min(1, lowering + dt / 1.5); bowl.lower(lowering); return lowering === 1; };
    yield wait(0.18);
    bowl.setDown();
    yield dt => { lowering = Math.max(0, lowering - dt / 1.35); bowl.lower(lowering); return lowering === 0; };
  }
  function* elonDay(): Doing {
    const p = people.elon;
    if (early() && !rest()) yield* collect(fatherBowl, 8, [-3.4, FIELD + 1.4], [-1.4, 3.45]);
    for (;;) {
      yield walk(p, FIRE.x + 1.2, FIRE.z + 0.5); yield face(p, FIRE.x, FIRE.z); yield wait(7);
      yield face(p, 6, 20); yield wait(5);
    }
  }
  function* granDay(): Doing { const p = people.gran; for (;;) { yield walk(p, JAR.x - 0.9, JAR.z + 0.9, 0.7); yield face(p, 0, 9); yield wait(8); yield face(p, MAT.x, MAT.z); if (quiet(p)) yield act(p, 'cloth', 6); yield wait(4); } }
  const minds: Record<Who, Mind> = { noa: new Mind(people.noa, noaDay), elon: new Mind(people.elon, elonDay), gran: new Mind(people.gran, granDay) };
  names.forEach(n => { people[n].blocked = (a, b, self) => { let px = 0, pz = 0; const push = (q: number, w: number, r: number) => { const dx = a - q, dz = b - w, d = Math.hypot(dx, dz); if (d > 0.01 && d < r) { const f = (r - d) / r * 1.5; px += dx / d * f - dz / d * f * 0.6; pz += dz / d * f + dx / d * f * 0.6; } }; names.forEach(m => { if (people[m] !== self) push(people[m].x, people[m].z, 0.9); }); push(v.x, v.z, 0.85); return [px, pz]; }; });
  const others: [number, number, number][] = [[-9, 10.5, 0], [-12.5, 13, 1], [7.5, 11, 0], [11, 9.6, 1], [13.5, 14, 2], [-6.5, 15.5, 1], [4.5, 16.5, 2], [17, 11, 0]];
  // Spread the destinations around the entrances of the neighbouring tents.
  const homes: Spot[] = [[-10.9, 5.3], [-8.4, 4.7], [9, 4.2], [12.6, 5.2],
    [11.1, 4.3], [-12.4, 6], [7.6, 3.8], [14.2, 4.8]];
  others.slice(0, coarse ? 5 : 8).forEach(([a, b, kind], i) => { const p = new Person([farMan, farWoman, farChild][kind], [{ tunic: '#8d7352', scarf: '#d9cbb0', sash: '#4c2f22' }, { tunic: '#c9b48e', scarf: '#5b6b7a', sash: '#6a2b22' }, { tunic: '#86674f', scarf: '#e4d8bf', sash: '#33261d' }][(i + kind) % 3], 20 + i * 1.3); p.object.position.set(a, 0, b); p.blocked = people.noa.blocked; scene.add(p.object); const home = homes[i];
    const bowl = new GatheringBowl(p, camp.basket, i);
    function* routine(): Doing {
      if (!rest()) yield* collect(bowl, i, [a, b], home);
      else {
        if (i < 2) { yield face(p, 1, 15); yield wait(5 + i * 4); }
        yield walk(p, ...home);
      }
      for (;;) {
        yield face(p, home[0] - 1.8, 2);
        yield wait(7 + i);
        yield face(p, 0, FIELD + 3);
        yield wait(12 + i);
      }
    }
    const mind = new Mind(p, routine);
    crowd.push({ person: p, mind, bowl, restart() {
      mind.restart(routine); bowl.hide(); p.speed = 0; p.face = null;
      const start = rest() && i >= 2 ? home : [a, b];
      p.object.position.set(start[0], 0, start[1]); p.object.rotation.y = Math.PI;
    } });
  });

  // ---- What the visitor can do
  const near = (): Who | null => names.filter(n => toVisitor(people[n]) < 2.7 && x.facing(people[n].x, people[n].z, 0.55)).sort((a, b) => toVisitor(people[a]) - toVisitor(people[b]))[0] || null;
  const at = (a: { x: number; z: number }, r: number) => x.far(a.x, a.z) < r, w = () => run.world, held = () => w().jar.some(p => p.from < w().day);
  const good = () => w().jar.filter(p => p.state === 'good').reduce((n, p) => n + p.omers, 0), foul = () => w().jar.some(p => p.state === 'foul');
  const deeds = (): Deed[] => {
    if (dark) return []; const l: Deed[] = [], ordinary = weekday(w()) !== 7 && weekday(w()) !== 6;
    if (at(JAR, 2.0) && held() && !opened) l.push('open'); if (at(JAR, 2.0) && foul() && opened) l.push('clean');
    if (scoops && at(MAT, 2.3)) l.push('measure');
    if (w().measured && !w().eaten && at(MAT, 2.6)) { if (weekday(w()) === 6) { if (!foul()) l.push('prepare'); } else { l.push('eat'); if (ordinary && !foul()) l.push('keep'); } }
    if (weekday(w()) === 7 && opened && !w().eaten && !foul() && at(MAT, 2.8)) l.push('eat');
    if (w().hour === 'hot' && !w().eaten && !w().measured && at(MAT, 2.8) && !(weekday(w()) === 6 && foul())) l.push('eat');
    if (w().hour === 'early' && !w().measured && v.z > FIELD - 1.2 && scoops < 8) l.push(rest() ? 'search' : 'gather');
    if (w().hour === 'early' && !w().measured && !scoops && at(FIRE, 1.9) && !rest()) l.push('sit');
    if (w().eaten && !done && at(BED, 2.6)) l.push('sleep'); return rest() && searched ? l.filter(d => d !== 'search') : l;
  };
  const take = (name: string, meant = true) => { const next = choose(manna, run, name, meant); if (next.refused) { record(`refused ${name}: ${next.refused}`); return false; } const from = run.outcomes.length; run = next; record(`chose ${name}`); run.outcomes.slice(from).forEach(z => record(`follows: ${z.rule}`)); return true; };
  const busy = { left: 0 };
  const deed = (d: Deed, meant = false) => {
    if (!deeds().includes(d) || busy.left > 0) return; const sixth = weekday(w()) === 6, before = run.outcomes.some(z => z.rule === 'foul');
    if (d === 'gather') { const f = x.forward(); scoops += 1; busy.left = 0.95; stoopFor = 1.6; reachAt.set(v.x + f.x * 0.56 - f.z * 0.1, 0.08, v.z + f.z * 0.56 + f.x * 0.1); camp.taken(reachAt.x, reachAt.z); camp.carry(scoops); sound?.tap('cloth', [v.x + f.x, 0.1, v.z + f.z], 0.8); record(`gathers ${scoops}`); }
    if (d === 'search') { searched = true; take('search'); tellAll('looked'); }
    if (d === 'sit') { take('wait'); camp.ground(false, true); tellAll('melted'); }
    if (d === 'measure') { take(scoops > 3 ? 'gatherMuch' : 'gatherLittle'); take('measure'); const lot = scoops > 3; scoops = 0; camp.carry(-1); camp.serve(4); sound?.tap('wood', [MAT.x, 0.1, MAT.z], 0.5); if (sixth) tellAll('twice', ...(foul() ? ['first'] : []), 'layup', before ? 'after' : 'new'); else tellAll(lot ? 'much' : 'little', ...(said.includes('leave') ? [] : ['leave'])); }
    if (d === 'eat') { if (take(w().hour === 'hot' && !w().measured && !rest() ? 'share' : 'eat')) { camp.serve(0); camp.jar(false, good() ? 'good' : 'nothing'); if (rest()) { done = true; tellAll('rest'); } else { camp.ground(false, true); tellAll('taste', 'empty'); } } }
    if (d === 'keep') { if (!meant) return; if (take('keepSome', true)) { camp.serve(0); camp.jar(false, 'good'); camp.ground(false, true); opened = false; tellAll('putby'); } }
    if (d === 'prepare') { if (take('prepare')) { camp.serve(0); camp.jar(false, 'good'); camp.ground(false, true); opened = false; } }
    if (d === 'open') { opened = true; camp.jar(true, foul() ? 'foul' : 'good'); sound?.tap('wood', [JAR.x, 0.6, JAR.z], 0.7); record(`opens the jar: ${foul() ? 'foul' : 'good'}`); if (foul()) tellAll('worms', 'angry'); else tellAll('sound', 'none'); }
    if (d === 'clean') { take('clean'); camp.jar(true, 'nothing'); sound?.tap('cloth', [JAR.x, 0.1, JAR.z], 1); }
    if (d === 'sleep') sleep(); tell();
  };
  let nightLeft = 0;
  const sleep = () => { dark = true; nightLeft = 4.2; voices.hush(); queue.length = 0; record('sleeps'); const next = DAYS[weekday({ ...w(), day: w().day + 1 })]; o.onFade(`Morning. The ${next} day${next === 'seventh' ? '. A Sabbath' : ''}.`); };
  const wake = () => {
    take('sleep'); scoops = 0; opened = false; searched = false; family.restart(host_); queue.length = 0; talkingNow = false; const day = weekday(w());
    camp.ground(day !== 7, false); camp.carry(day === 7 ? -1 : 0); camp.serve(0); camp.jar(false, foul() ? 'foul' : good() ? 'good' : 'nothing'); placeAll(); light(-1); dark = false; o.onFade(null);
    if (foul()) tellAll('smell'); else if (day === 6) tellAll('again'); if (day === 7) { if (run.outcomes.some(z => z.rule === 'unprepared' && z.step === run.actions.length - 1)) { opened = true; tellAll('shared', 'none'); } } tell();
  };
  const placeAll = () => { fatherBowl.hide(); crowd.forEach(c => c.restart()); v.x = -0.7; v.z = 0.2; v.yaw = Math.PI; v.pitch = -0.05; v.path = []; ([['noa', 0.9, 3.4], ['elon', -2.6, 6.6], ['gran', -2.9, 2.9]] as [Who, number, number][]).forEach(([n, a, b]) => { people[n].object.position.set(a, 0, b); people[n].object.rotation.y = Math.PI; people[n].act = 'rest'; people[n].aim = null; people[n].gaze = null; people[n].smile = 0.25; people[n].stop(); }); minds.noa.restart(noaDay); minds.elon.restart(elonDay); minds.gran.restart(granDay); };
  const stop = () => { x.stop(); tell(); };
  let pendingElon: Doing | null = null;
  const interrupt = (n: Who, task: Doing) => {
    if (n === 'elon' && fatherBowl.midScoop) pendingElon = task;
    else minds[n].interrupt(task);
  };
  const endTalk = () => {
    pendingElon = null;
    visitors.end();
    queue.length = 0; talkingNow = false; family.restart(host_);
    if (talking) { minds[talking].drop(); people[talking].face = null; people[talking].smile = 0.2; }
    talking = null;
    voices.hush();
    names.forEach(n => { people[n].gaze = null; if (people[n].act === 'talk') people[n].act = 'rest'; });
    tell();
  };
  const attendTo = (n: Who) => { endTalk(); talking = n; people[n].smile = 0.7; interrupt(n, listen(n)); tell(); };
  function* listen(n: Who): Doing { const p = people[n]; p.stop(); yield face(p, v.x, v.z); let left = 7; yield dt => { p.gaze = (x.now() + n.length) % 5.6 > 4.6 ? null : x.eye; left -= p.speaking || voices.now ? 0 : dt; return left < 0 || toVisitor(p) > 3.8; }; p.gaze = null; p.smile = 0.2; if (talking === n) talking = null; }
  const ask = (id: string) => { const l = line(id); endTalk(); talking = l.who; record(`asks ${id}`); const p = people[l.who]; said.push(id); interrupt(l.who, (function* reply(): Doing { p.stop(); yield face(p, v.x, v.z); let over = false; p.act = 'talk'; voices.say(l, p).then(() => { over = true; if (p.act === 'talk') p.act = 'rest'; }); yield () => { p.gaze = x.eye; return over; }; yield* listen(l.who); })()); tell(); };
  const usable = (q: THREE.Object3D | null): string | null => { for (let z = q; z; z = z.parent) if (z.userData.use) return z.userData.use as string; return null; };
  const signs = createSigns(x.stage.scene, x.stage.camera); let sure = false;
  const tapped = (hit: THREE.Intersection): boolean => {
    visitors.waitFor(null);
    const sign = signs.hit(hit.object); if (sign) { if (sign === 'keep' && !sure) { sure = true; showSigns(); } else { const d = sign as Deed; if (sign.startsWith('q_')) ask(sign); else deed(d, d === 'keep' && sure); sure = false; } return true; }
    const index = personHit(hit.object, crowd);
    if (index >= 0) {
      const p = crowd[index].person;
      const visit = () => {
        if (toVisitor(p) > 5) return;
        endTalk();
        visitors.begin(p, rest() ? 'rest' : crowd[index].bowl.returning ? 'home' : others[index][2] === 2 ? 'child' : early() ? 'gatherer' : 'home');
        tell();
      };
      if (toVisitor(p) <= 4) visit(); else { x.walkTo(p.x, p.z, 1.8, visit); if (v.path.length) visitors.waitFor(p); }
      return true;
    }
    for (let q: THREE.Object3D | null = hit.object; q; q = q.parent) { const n = names.find(k => people[k].object === q); if (n) { x.walkTo(people[n].x, people[n].z, 1.7, () => attendTo(n)); return true; } }
    const u = usable(hit.object); if (!u) return false;
    if (u === 'field') { if (hit.distance < 3.2 && v.z > FIELD - 1.2) { const d = deeds().find(z => z === 'gather' || z === 'search'); if (d) { v.path = []; deed(d); return true; } } return false; }
    const go_: Record<string, [{ x: number; z: number }, Deed[]]> = { jar: [JAR, ['open', 'clean']], mat: [MAT, ['measure', 'prepare', 'eat']], fire: [FIRE, ['sit']], bed: [BED, ['sleep']] }, [place, can] = go_[u]; x.walkTo(place.x, place.z, u === 'fire' ? 1.5 : 1.1, () => { const d = deeds().find(z => can.includes(z)); if (d && !(d === 'eat' && deeds().includes('keep'))) deed(d); }); return true;
  };

  // ---- Every frame
  const hold = new THREE.Vector3(), steps = new Map<Person, number>(); let tellAt = 0, ducked = false, greeted = false, ruled = false;
  const footfall = (p: Person) => { if (steps.get(p) !== p.steps) { steps.set(p, p.steps); if (toVisitor(p) < 10) sound?.tap('step', [p.x, 0.05, p.z], 0.4); } };
  const update = (dt: number, now: number) => {
    clock.value = now; busy.left -= dt; if (dark) { nightLeft -= dt; if (nightLeft < 0) wake(); }
    if (!greeted && now > 1.2) { greeted = true; tellAll('wake'); } if (!ruled && w().day === 5 && v.z > 4.6) { ruled = true; tellAll('there', 'rule'); }
    voices.tick(); if (Boolean(voices.now) !== ducked) { ducked = Boolean(voices.now); sound?.duck(ducked); }
    light(dt); const f = x.eye, l = x.stage.camera.getWorldDirection(hold); sound?.listen(f.x, f.y, f.z, l.x, l.z);
    visitors.tick(dt, v.x, v.z, v.path.length > 0);
    if (talking && toVisitor(people[talking]) > 5) endTalk();
    if (!visitors.current) family.update(dt);
    names.forEach(n => { minds[n].update(dt); people[n].update(now, dt); footfall(people[n]); });
    crowd.forEach(c => {
      if (!visitors.holds(c.person) || c.bowl.midScoop) c.mind.update(dt);
      c.person.update(now, dt);
      c.bowl.sync();
      footfall(c.person);
    });
    fatherBowl.sync();
    if (pendingElon && !fatherBowl.midScoop) { minds.elon.interrupt(pendingElon); pendingElon = null; }
    camp.update(now, dt); stoopFor -= dt; stoop += ((stoopFor > 0 ? 1 : 0) - stoop) * Math.min(1, dt * 6); x.bend(stoop * 0.86);
    const mine = me.person.object, vr = x.mode() === 'vr'; mine.visible = !vr; if (!vr) { // both hands on the basket. To gather, one hand goes down to the ground and back
      const carries = camp.basket.visible, down = busy.left > 0.1 && stoop > 0.15; if (carries) { x.stage.camera.getWorldPosition(hold); me.spot(hold, v.yaw, v.pitch, grasp, { low: 0.55 - 0.13 * stoop, right: -0.2 * stoop }); grasp.y = Math.max(0.3, grasp.y); }
      me.update(now, dt, { x: v.x, z: v.z, yaw: v.yaw, moved: v.walked - walkedBefore, pitch: v.pitch, drop: o.reducedMotion ? 0 : stoop * 0.86, held: carries ? grasp : null, wide: 0.168, reach: down ? reachAt : null }); }
    walkedBefore = v.walked; if (camp.basket.visible) { if (vr) x.hands[0].getWorldPosition(hold); else hold.copy(grasp).setY(grasp.y - 0.1); camp.basket.position.copy(hold); camp.basket.rotation.y = v.yaw; }
    if (now > tellAt) { tellAt = now + 0.2; tell(); }
  };
  function questions(n: Who | null) {
    return n && !visitors.current && !voices.now && !talkingNow
      ? QUESTIONS.map(line).filter(l => l.who === n).sort((a,b) => Number(said.includes(a.id)) - Number(said.includes(b.id))).slice(0, 2)
      : [];
  }
  function showSigns() { const n = talking || near(), day = weekday(w()), l: [string, string][] = x.mode() === 'vr' ? [...deeds().map(d => [d, d === 'keep' && sure ? 'Moses said to leave none until the morning. Press again to keep some' : deedLabel(d, day, w().hour)] as [string, string]), ...(questions(n).map(q => [q.id, q.question as string] as [string, string]))] : []; signs.show(l, v.x, v.z, v.yaw); signs.caption(x.mode() === 'vr' && caption ? `${NAME[caption.who]}: ${caption.text}` : ''); }
  function tell() {
    const n = talking || near(), view: View = { walking: v.path.length > 0, engaged: Boolean(talking || talkingNow), neighbour: visitors.current, caption, near: n, ask: questions(n), deeds: deeds(), day: weekday(w()), hour: w().hour, scoops, session: x.mode(), done, outcomes: run.outcomes, chose: run.actions.map(a => manna.actions[a].label) };
    const k = JSON.stringify([view.walking, view.engaged, view.neighbour, caption?.id, n, view.ask.map(q => q.id), view.deeds, view.day, view.hour, scoops, view.session, done, run.actions.length]); if (k !== key) { key = k; if (!view.deeds.includes('keep')) sure = false; o.onView(view); showSigns(); }
  }
  camp.carry(0); camp.serve(0); camp.jar(false, 'nothing'); placeAll(); light(-1); x.start(); tell();
  return {
    stop, endTalk, steer: x.steer, deed, ask, press: id => { signs.press(id, tapped); }, replay: () => { endTalk(); stop(); voices.hush(); queue.length = 0; family.restart(host_); talkingNow = false; run = begin(manna); busy.left = stoop = stoopFor = scoops = 0; opened = done = searched = dark = greeted = ruled = false; said = []; camp.ground(true, false); camp.carry(0); camp.serve(0); camp.jar(false, 'nothing'); placeAll(); light(-1); greeted = false; record('replay'); tellAll('wake'); greeted = true; tell(); },
    pause: on => { paused = on; speech.pause(on); if (on) visitors.quiet(); x.pause(on); if (on) sound?.context.suspend().catch(() => undefined); else if (wantSound) sound?.context.resume().catch(() => undefined); },
    testSound: () => { void speech.test(); },
    retrySound: () => { visitors.quiet(); void speech.retry(); },
    followUp: () => { visitors.followUp(); tell(); },
    setSound: on => { wantSound = on; speech.enable(on); if (!on) visitors.quiet(); try { if (on && !sound) sound = createSound([FIRE.x, 0.4, FIRE.z]); sound?.setOn(on);
      } catch { sound?.dispose(); sound = null; } // native dialogue can still play
    }, enterVR: x.enterVR, dispose: () => { visitors.end(); speech.dispose(); voices.hush(); x.dispose(); sound?.dispose(); },
    state: () => ({ harvest: [fatherBowl, ...crowd.map(c => c.bowl)].map(b => ({ x: b.p.x, z: b.p.z, ...b.inspect() })), neighbour: visitors.current, walking: v.path.length > 0, now: x.now(), paused, stoop: Math.round(stoop * 100) / 100, hands: camp.basket.visible && x.mode() === 'none' ? me.gap(grasp) : null, reach: x.mode() === 'none' && busy.left > 0.1 ? me.gap(reachAt)[1] : null, visitor: { x: v.x, z: v.z, yaw: v.yaw }, day: weekday(w()), hour: w().hour, jar: w().jar, eaten: w().eaten, scoops, opened, done, dark, voice: voices.now?.id || null, deeds: deeds(), actions: run.actions, outcomes: run.outcomes.map(z => z.rule), grains: camp.grains.visible, signs: signs.list(), mode: x.mode(), people: Object.fromEntries(names.map(n => [n, { x: people[n].x, z: people[n].z, act: people[n].act }])) }),
    log: () => [...events], ...x.test,
  };
};
