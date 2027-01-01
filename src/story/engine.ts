/* eslint-disable no-loop-func -- the routines below are generators that never run in parallel */
import { Speech, AudioStatus } from '../people/speech';
import { Exchange, Neighbours, personHit, Role } from '../people/neighbours';
import * as THREE from 'three';
import cues from '../data/story.cues.json';
import { act, Doing, face, go, Mind, Step, until, wait } from '../people/mind';
import { Director, random, State } from './events';
import { sinai } from '../data/events.sinai';
import { Ground, Spot } from '../people/ground';
import { Body, loadBody, Look, Person } from '../people/person';
import { Self } from '../people/self';
import { Cues, Voices } from '../people/voices';
import { loadEnvironment } from '../xr/assets';
import { CUBIT, EYE, solid } from '../xr/plan';
import { createSound, Sound } from '../xr/sound';
import { createStage } from '../xr/stage';
import { buildSetting, buildWorld, makeKit, tentShape, World } from '../xr/world';
import { answer, fresh, greet, heard, line, Line, Memory, NAME, note, offer, seeStore, suggest, takes, Who } from './story';
import { character } from './characters';
import { Goat, loadGoat } from './goats';
import { Thing, Things } from './things';
import { BENCH, blockedAt, buildWorkshop, COILS, HEARTH, LOGS, LOOM, SPIN, STONE, STOOL, STORE } from './workshop';

export type Name = 'guide' | 'weaver' | 'smith' | 'elder';
export interface View { walking: boolean; engaged: boolean; neighbour: Exchange | null;
  caption: Line | null; near: Who | null; ask: Line[]; holding: Thing | null; inspecting: boolean; canOffer: Who | null; look: Thing | null; canOpen: boolean; canGo: boolean; canFeed: boolean; atGate: boolean; wondering: { id: string; state: State }[]; place: Memory['place']; session: 'none' | 'vr' | 'ar'; third: boolean;
}
export interface StoryEngine {
  /** Something the visitor did outside the scene, such as opening a card. */ noticed(what: string): void;
  ask(id: string): void; question(text: string): void; offer(): void; putBack(): void; feed(): void; inspect(on: boolean): void; use(): void; addressNearest(): void; finished(): Promise<void>; back(): Promise<void>; replay(): void;
  pause(on: boolean): void; setSound(on: boolean): void; testSound(): void; retrySound(): void;
  stop(): void; steer(forward: number, right: number): void; endTalk(): void; followUp(): void; third(on: boolean): void; enterVR(): Promise<void>; enterAR(overlay: HTMLElement, size: 'table' | 'life'): Promise<void>; arSize(kind: 'table' | 'life' | 'smaller' | 'larger'): number; dispose(): void;
  stats(): { calls: number; triangles: number; fps: number; frames: number[] }; state(): Record<string, unknown>; manual(on: boolean): void; step(dt: number): void; sim(dt: number): void; look(yaw: number, pitch: number): void; put(x: number, z: number): void; lab(name: string): void; camera(from: [number, number, number] | null, to?: [number, number, number]): void; log(): { t: number; what: string }[];
}
interface Options { onAudio(s: AudioStatus): void; onView(v: View): void; onFade(text: string | null): void; onSession(m: 'none' | 'vr' | 'ar'): void; reducedMotion: boolean; fullQuality: boolean; /** The same seed gives the same morning. */ seed: number; opening: 'a' | 'b' }

const CROWD: Look[] = [
  { tunic: '#8d7352', scarf: '#d9cbb0', sash: '#4c2f22' }, { tunic: '#6d5a48', scarf: '#8a4b34', sash: '#c9b185' }, { tunic: '#c9b48e', scarf: '#5b6b7a', sash: '#6a2b22' }, { tunic: '#4c5b63', scarf: '#d6c6a4', sash: '#8d6b3c' },
  { tunic: '#86674f', scarf: '#e4d8bf', sash: '#33261d' }, { tunic: '#b7a27c', scarf: '#6d3228', sash: '#574632' }, { tunic: '#6f6a4e', scarf: '#c7b38c', sash: '#7c3427' }, { tunic: '#d8c8a6', scarf: '#3f4d63', sash: '#8a5a32' },
];

export const createStory = async (host: HTMLElement, o: Options): Promise<StoryEngine> => {
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) throw new Error('no-graphics'); probe.getExtension('WEBGL_lose_context')?.loseContext();
  const coarse = window.matchMedia('(pointer: coarse)').matches, detail = coarse ? 'light' : 'full';
  const [{ textures: t, heights }, stage] = await Promise.all([loadEnvironment(), Promise.resolve(createStage(host, coarse))]);
  const { renderer, scene, sky, camera, rig } = stage, clock = { value: 0 }, kit = makeKit(t, clock);
  const [helper, crafts, smithy, farMan, farWoman, farChild, farSmith] = await Promise.all([loadBody('guide', true, t), loadBody('weaver', true, t), loadBody('smith', true, t), loadBody('guide', false, t), loadBody('weaver', false, t), loadBody('child', false, t), loadBody('smith', false, t)]);
  const [elderBody, goatModel] = await Promise.all([loadBody('elder', true, t).catch(() => null), loadGoat().catch(() => null)]);

  // Everything of the place itself hangs on one group, so AR can set it on a table
  const place = new THREE.Group(); scene.add(place);
  const land = buildSetting(t, heights, detail, kit, false); scene.add(land.setting);
  const shop = buildWorkshop(t, kit, tentShape, stage.golden); place.add(shop.group);
  const sun = new THREE.DirectionalLight('#ffd9a8', 4.3); sun.position.set(34, 21, 24); sun.castShadow = true; sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 90 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  const skyLight = new THREE.HemisphereLight('#b9cdea', '#edc79c', 1.95); scene.add(sun, sun.target, skyLight);

  const people: Record<Name, Person> = { guide: new Person(helper, undefined, 1), weaver: new Person(crafts, { tunic: '#5f7aa6', scarf: 'striped', sash: '#a5522f' }, 2), smith: new Person(smithy, { tunic: '#8f7257', scarf: '#c9b48e', sash: '#3b2a20' }, 3), elder: new Person(elderBody || { ...farWoman, full: false }, elderBody ? undefined : CROWD[1], 4) };
  const crowdSet = new Set<Person>(), crowd: { role: Role; person: Person; mind: Mind; load: THREE.Object3D | null; wait: number }[] = [];
  Object.values(people).forEach(p => place.add(p.object));
  let ground = new Ground(-32, -30, 44, 30, 0.25, blockedAt), memory: Memory = fresh();
  const things = new Things(), dist = (a: { x: number; z: number }, x: number, z: number) => Math.hypot(a.x - x, a.z - z);
  const spot = (id: string, name: string, x: number, y: number, z: number, reading?: string) => things.add(id, name, [x, y, z], reading);
  spot('scarlet', 'Scarlet thread', STOOL.x + 0.02, STOOL.top, STOOL.z); spot('blue', 'Blue thread', 5.85, 0.35, 2.4);
  spot('spindle', 'Spindle', BENCH.x + 0.95, BENCH.top, BENCH.z + 0.25, 'spindle'); spot('gold', 'Gold jewellery', BENCH.x + 0.55, BENCH.top, BENCH.z - 0.15, 'gold'); spot('mirror', 'Bronze mirror', BENCH.x + 0.1, BENCH.top, BENCH.z + 0.2, 'mirror');
  spot('board', 'Piece of acacia', BENCH.x - 0.95, BENCH.top, BENCH.z + 0.25, 'board'); spot('linen', 'Fine linen', BENCH.x - 0.5, BENCH.top, BENCH.z - 0.2, 'linen'); spot('goat', 'Goat hair cloth', BENCH.x - 1.0, BENCH.top, BENCH.z - 0.2, 'goat'); spot('hammer', 'Hammer stone', BENCH.x - 0.3, BENCH.top, BENCH.z + 0.28, 'hammer');
  ['coil1', 'coil2', 'coil3'].forEach((id, i) => spot(id, 'Coil of cord', COILS.x, i * 0.14, COILS.z, 'cord')); spot('wood', 'Firewood', LOGS.x - 0.1, 0.46, LOGS.z + 0.1); spot('bundle', 'Bundle of thread', 17, 0, -5);

  // ---- The visitor
  const visitor = { x: 15.4, z: 0.9, yaw: Math.PI / 2, pitch: -0.02, path: [] as Spot[], still: 0 }, me = new Self(smithy), avatar = me.person; place.add(avatar.object);
  let third = false, now = 0, paused = false, manual = false, mode: 'none' | 'vr' | 'ar' = 'none', inspecting = false, spin = [0, 0], talking: Name | null = null, silence = 0, sound: Sound | null = null, world: World | null = null, wantSound = false, override: { from: THREE.Vector3; to: THREE.Vector3 } | null = null, ledToStore = false, canGo = false, labOn = false;
  const opening = o.opening; let dawn = 0, seed = o.seed, chance = random(seed); const director = new Director(sinai, seed);
  const events: { t: number; what: string }[] = [], record = (what: string) => { events.push({ t: Math.round(now * 100) / 100, what }); if (events.length > 600) events.shift(); director.tell(what); };
  const left: Partial<Record<Name, number>> = {}, eye = new THREE.Vector3(); let caption: Line | null = null, viewKey = '';
  const who = (n: Name) => n as Who;
  const speech = new Speech(`${process.env.PUBLIC_URL || ''}/audio/morning/intro.mp3`, o.onAudio, () => sound);
  const visitors = new Neighbours(() => wantSound);
  const voices = new Voices('morning', cues as unknown as Cues, () => speech, l => { caption = l ? line(l.id) : null; if (l) visitors.end(); if (l) record(`says ${l.who}: ${l.id}`); tell(); }, () => now);
  const say = (n: Name, id: string) => { note(memory, id); if (id === 'building') canGo = true; const l = line(id); return voices.say(l, people[n]); };
  const toVisitor = (p: Person) => p.distance(visitor.x, visitor.z);
  const sees = (p: Person) => { const a = Math.atan2(visitor.x - p.x, visitor.z - p.z) - p.object.rotation.y; return Math.cos(a) > 0.15; };
  const around = { get ground() { return ground; }, visitor: (): Spot => [visitor.x, visitor.z], blockedByVisitor: (p: Person) => { if (p === people.guide && !voices.now && !heard(memory, 'excuse')) say('guide', 'excuse'); p.gaze = eye; } };
  const walk = (p: Person, x: number, z: number, pace?: number, near?: number) => go(p, around, x, z, pace, near);
  Object.values(people).forEach(p => { p.blocked = (x, z, self) => {
    let px = 0, pz = 0; const push = (ox: number, oz: number, r: number) => { const dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz); if (d > 0.01 && d < r) { const f = (r - d) / r * 1.5; px += dx / d * f - dz / d * f * 0.6; pz += dz / d * f + dx / d * f * 0.6; } };
    Object.values(people).forEach(q => { if (q !== self && q.object.visible) push(q.x, q.z, 0.95); }); crowd.forEach(c => { if (c.person !== self) push(c.person.x, c.person.z, 0.95); }); push(visitor.x, visitor.z, crowdSet.has(self) ? 3.4 : 0.9); return [px, pz];
  }; });

  // ---- What people do all morning, whether or not anyone is watching
  const heldFloor = new Set(['ate', 'ate2', 'ate3', 'sang', 'sang2', 'sang3', 'rows', 'rows2', 'green', 'green2', 'wood', 'bring', 'goaty', 'goatme', 'goatyou', 'e_look', 'e_welcome']);
  const speak = (n: Name, id: string, reach = 18): Step => { let started = false, over = false; return () => { if (!started) { if (visitors.current || voices.now || talking || (chatting && !heldFloor.has(id)) || toVisitor(people[n]) > reach || memory.place !== 'camp') return true; started = true; people[n].act = people[n].act === 'carry' ? 'carry' : 'talk'; say(n, id).then(() => { over = true; if (people[n].act === 'talk') people[n].act = 'rest'; }); } return over; }; };
  /** Small talk between people who know each other. Each piece is said once a visit, and never over someone else. */
  let chatting = false;
  function* banter(...ids: string[]): Doing { if (crying || chatting || heard(memory, ids[0]) || talking || voices.now || memory.place !== 'camp' || ids.some(i => minds[line(i).who as Name].busy && line(i).who !== line(ids[0]).who)) return; chatting = true; try { for (const id of ids) { const n = line(id).who as Name, q = people[n], other = people[ids.map(i => line(i).who as Name).find(m => m !== n) || n], from = q.gaze; if (talking) return; let first = true; yield during(speak(n, id), () => { if (first) { first = false; q.gaze = other.headAt(); } other.gaze = q.headAt(); }); yield wait(0.35); q.gaze = from; other.gaze = null; if (ids.indexOf(id) === ids.length - 1) { q.smile = other.smile = 0.6; yield wait(1.2); q.smile = other.smile = 0.1; } } } finally { chatting = false; } }
  const once = (f: () => void): Step => () => { f(); return true; };
  const during = (s: Step, f: (dt: number) => void): Step => dt => { f(dt); return s(dt); };
  function* lift(n: Name, id: string): Doing { const p = people[n], th = things.get(id); if (th.holder) return; yield face(p, th.at[0], th.at[2]); p.aim = new THREE.Vector3(...th.at); p.act = 'place'; yield wait(0.95); if (things.take(id, n)) record(`${n} takes ${id}`); p.act = things.heldBy(n) ? 'carry' : 'rest'; yield wait(0.5); }
  function* lay(n: Name, x: number, y: number, z: number): Doing { const p = people[n], th = things.heldBy(n); if (!th) return; yield face(p, x, z); p.aim = new THREE.Vector3(x, y, z); p.act = 'place'; yield wait(1.0); things.put(th.id, [x, y, z]); shop.objects[th.id].rotation.set(0, p.object.rotation.y, 0); record(`${n} puts down ${th.id}`); sound?.tap('wood', [x, y, z], 0.5); yield wait(0.35); p.act = 'rest'; p.aim = null; yield wait(0.4); }
  /** Walk ahead of the visitor, look back, and wait a while if they fall behind. */
  function* lead(x: number, z: number): Doing {
    const p = people.guide; let glance = 0, waited = false;
    for (;;) {
      let behind = 0; const s = walk(p, x, z, 1.05, 0.4); let arrived = false;
      yield during(dt => { arrived = s(dt); behind = toVisitor(p) > 6.2 ? behind + dt : 0; return arrived || behind > 0.8; }, dt => { glance += dt; p.gaze = glance % 4.2 < 1.1 ? eye : null; });
      if (arrived || waited) { if (!arrived) yield walk(p, x, z); break; }
      p.stop(); yield face(p, visitor.x, visitor.z); p.gaze = eye; const carrying = Boolean(things.heldBy('guide')); if (!carrying) p.act = 'beckon'; yield speak('guide', 'wait'); if (!carrying) p.act = 'rest';
      yield until(() => toVisitor(p) < 4.2, 9); waited = true; if (toVisitor(p) < 4.2) yield speak('guide', 'there'); else { yield speak('guide', 'later', 30); }
      p.gaze = null;
    }
    p.gaze = null;
  }
  let order = [false, false]; // which small talk comes first this morning
  const benchSpot: Record<string, [number, number]> = { coil1: [-0.55, -0.02], coil2: [0.3, -0.28], coil3: [-0.05, -0.28] };
  function* guideDay(): Doing {
    const p = people.guide; let n = 0;
    if (memory.seenStore && !memory.met.includes('guide')) memory.met.push('guide'); // no use inviting someone in who has already looked behind the loom
    if (!memory.met.includes('guide') && opening === 'b') { // he has been watching what just happened, and sees that you were too
      yield during(until(() => heard(memory, 'e_keep') || (director.state('refused') !== 'DORMANT' && director.state('refused') !== 'AVAILABLE' && !voices.now && !minds.weaver.busy), 24), () => { p.gaze = people.weaver.headAt(); p.smile = 0.5; });
      yield during(wait(0.7), () => { p.gaze = eye; });
      if (toVisitor(p) < 13) {
        const f = forward(); yield during(walk(p, visitor.x + f.x * 2.1 - f.z * 0.7, visitor.z + f.z * 2.1 + f.x * 0.7, 1.15, 0.5), dt => { silence += dt; p.gaze = Math.sin(now * 1.7) > 0.2 ? eye : people.weaver.headAt(); });
        yield face(p, visitor.x, visitor.z); p.gaze = eye; yield until(() => !voices.now, 6);
        if (toVisitor(p) < 7 && !memory.seenStore) { memory.met.push('guide'); p.smile = 0.9; yield speak('guide', 'intro'); const w = people.weaver; yield during(wait(1.5), () => { p.gaze = w.headAt(); if (!minds.weaver.busy) { w.gaze = p.headAt(); w.smile = 0.9; } }); if (!minds.weaver.busy) { w.gaze = null; w.smile = 0.15; } yield speak('guide', 'come'); yield* lead(BENCH.x + 0.3, BENCH.z + 1.15); }
      }
    } else if (!memory.met.includes('guide')) {
      yield during(walk(p, 12.3, 1.9, 1.0), () => { p.gaze = toVisitor(p) < 8 ? eye : null; p.smile = toVisitor(p) < 7 ? 0.8 : 0; });
      if (toVisitor(p) < 7) { yield face(p, visitor.x, visitor.z); yield wait(0.5); memory.met.push('guide'); yield speak('guide', 'intro'); p.smile = 0.35; yield wait(0.5); yield speak('guide', 'come'); yield* lead(BENCH.x + 0.3, BENCH.z + 1.15); }
    }
    for (;; n++) {
      const id = `coil${n % 3 + 1}`, [bx, bz] = benchSpot[id];
      p.smile = 0.1; p.gaze = null;
      if (things.heldBy('guide')?.id.startsWith('coil')) {
        yield walk(p, BENCH.x + bx, BENCH.z + 1.05); if (!heard(memory, 'where')) { yield speak('weaver', 'where'); yield during(wait(0.3), () => { p.gaze = people.weaver.headAt(); }); }
        yield* lay('guide', BENCH.x + bx, BENCH.top, BENCH.z + bz);
        if (heard(memory, 'where') && !heard(memory, 'twice')) { yield face(p, people.weaver.x, people.weaver.z); p.gaze = people.weaver.headAt(); yield speak('guide', 'once'); yield speak('weaver', 'twice'); p.smile = 0.9; yield wait(1.4); p.smile = 0.1; p.gaze = null; }
      }
      yield wait(1.5); yield walk(p, 6.4, -2.0); yield* banter(...(memory.fed || (heard(memory, 'wood') !== order[0]) ? ['green', 'green2'] : ['wood', 'bring'])); if (heard(memory, 'green')) yield* banter('wood', 'bring'); p.gaze = null;
      if (things.get('wood').holder === null && shop.objects.wood.visible) {
        yield walk(p, LOGS.x - 0.4, LOGS.z + 1.45); yield* lift('guide', 'wood'); yield walk(p, HEARTH.x + 0.9, HEARTH.z + 1.05); yield face(p, HEARTH.x, HEARTH.z); p.aim = new THREE.Vector3(HEARTH.x, 0.35, HEARTH.z); p.act = 'place'; yield wait(1.0);
        things.put('wood'); shop.objects.wood.visible = false; shop.feed(); record('guide feeds the fire'); p.act = 'rest'; yield during(wait(2.4), () => { p.gaze = new THREE.Vector3(HEARTH.x, 0.5, HEARTH.z); }); p.gaze = null;
      }
      yield walk(p, LOOM.x + 1.05, LOOM.z + 0.7); yield face(p, LOOM.x, LOOM.z + 0.7); yield during(act(p, 'cloth', 8), () => { p.gaze = new THREE.Vector3(LOOM.x, 1.45 + Math.sin(now * 0.6) * 0.3, LOOM.z + 0.6); }); p.gaze = null; yield* banter(...(heard(memory, 'rows') !== order[1] ? ['ate', 'ate2', 'ate3'] : ['rows', 'rows2'])); if (heard(memory, 'ate') && n) yield* banter('rows', 'rows2'); yield wait(1.0);
      if (things.get(id).holder === null && Math.abs(things.get(id).at[1] - BENCH.top) < 0.05) { yield walk(p, BENCH.x + bx, BENCH.z + 1.05); yield* lift('guide', id); yield walk(p, LOOM.x + 1.0, LOOM.z + 1.9); yield* lay('guide', LOOM.x + 0.5, 0, LOOM.z + 2.05); }
      yield walk(p, 6.9, 0.6); yield face(p, 20, 4); yield during(wait(6), () => { p.gaze = new THREE.Vector3(20, 1.5, 4 + Math.sin(now * 0.4) * 9); }); yield during(wait(4), () => { p.gaze = new THREE.Vector3(-60, 40, -20); }); p.gaze = null;
      const next = things.get(`coil${(n + 1) % 3 + 1}`);
      if (next.holder === null) { yield walk(p, next.at[0] + (next.at[0] > 5 ? -0.9 : 0.7), next.at[2] + (next.at[0] > 5 ? -0.35 : -0.1)); yield* lift('guide', next.id); if (next.at[0] < 5) { yield walk(p, COILS.x - 0.9, COILS.z - 0.3); yield* lay('guide', ...next.home); } }
      if (shop.objects.wood.visible === false) shop.objects.wood.visible = toVisitor(people.smith) > 3; // more has been cut
      if (!shop.objects.wood.visible) shop.objects.wood.visible = true;
    }
  }
  function* weaverDay(): Doing {
    const p = people.weaver;
    for (;;) {
      yield walk(p, SPIN.x, SPIN.z); yield face(p, 9, 2.4); yield during(act(p, 'spin', 15 + chance() * 11), () => { p.gaze = Math.sin(now * 0.35) > 0.93 && toVisitor(p) < 7 && sees(p) ? eye : null; }); p.gaze = null;
      p.act = 'offer'; yield during(wait(3.6), () => { p.gaze = p.between().add(new THREE.Vector3(0, -0.05, 0)); }); p.act = 'rest'; p.gaze = null; yield* banter('sang', 'sang2', 'sang3'); // holds the thread up to look at it
      yield face(p, STOOL.x, STOOL.z); yield during(act(p, 'cloth', 3), () => undefined);
      yield walk(p, LOOM.x + 1.0, LOOM.z - 0.55); yield face(p, LOOM.x, LOOM.z - 0.55); yield during(act(p, 'cloth', 11), () => { p.gaze = new THREE.Vector3(LOOM.x, 1.4, LOOM.z - 0.5 + Math.sin(now * 1.1) * 0.3); }); p.gaze = null; yield wait(1.3);
    }
  }
  function* smithDay(): Doing {
    const p = people.smith;
    for (;;) {
      yield walk(p, STONE.x, STONE.z + 0.95); yield face(p, STONE.x, STONE.z); yield act(p, 'hammer', 10 + chance() * 6); p.act = 'rest'; yield during(wait(2.6), () => { p.gaze = new THREE.Vector3(STONE.x, STONE.top, STONE.z); }); yield act(p, 'hammer', 6 + chance() * 6); p.gaze = null;
      yield walk(p, HEARTH.x - 0.75, HEARTH.z + 1.05); yield face(p, HEARTH.x, HEARTH.z); yield act(p, 'cloth', 4); yield during(wait(2), () => { p.gaze = people.guide.headAt(); }); p.gaze = null;
    }
  }
  function* elderDay(): Doing { // someone who has not heard the news. She comes once with a gift, and later with empty hands.
    const p = people.elder, w = people.weaver, soon = opening === 'b' && !heard(memory, 'another');
    if (!heard(memory, 'another')) {
      if (soon) { p.object.position.set(14.2, 0, -0.4); p.object.rotation.y = -Math.PI / 2; } else p.object.position.set(19.2, 0, -5.4);
      yield wait(soon ? 0.6 : 24); things.take('bundle', 'elder'); p.act = 'carry'; if (!soon) yield walk(p, 6.4, 0.2, 0.85);
      let seen = false; yield during(walk(p, SPIN.x + 1.95, SPIN.z - 0.9, soon ? 1.05 : 0.8), () => { p.gaze = w.distance(p.x, p.z) < 6 ? w.headAt() : null; if (!seen && w.distance(p.x, p.z) < 4.6 && !minds.weaver.busy) { seen = true; minds.weaver.interrupt(refuseElder()); } });
      yield face(p, w.x, w.z); p.gaze = w.headAt(); if (!seen) { yield until(() => !minds.weaver.busy, 25); if (!minds.weaver.busy) minds.weaver.interrupt(refuseElder()); }
      yield until(() => heard(memory, 'e_keep') || !minds.weaver.busy, 14); yield until(() => !voices.now, 5); p.nod = 1; p.smile = 0.8; yield wait(1.4); p.gaze = null;
    }
    yield walk(p, 10, -1.6, 0.85); yield walk(p, 19.2, -5.4, 0.85); p.smile = 0.1; if (things.heldBy('elder')) things.put('bundle'); p.act = 'rest';
    for (let n = 0; ; n++) {
      yield wait(50 + chance() * 25); yield walk(p, 6.4, 0.2, 0.85); yield walk(p, SPIN.x + 2.0, SPIN.z - 1.1, 0.8); yield face(p, w.x, w.z); p.gaze = w.headAt();
      if (!n && !minds.weaver.busy && w.distance(p.x, p.z) < 5) { p.smile = 0.6; yield* banter('e_look', 'e_welcome'); }
      yield during(wait(16), () => { p.gaze = w.distance(p.x, p.z) < 5 ? w.between() : new THREE.Vector3(LOOM.x, 1.3, LOOM.z); }); p.gaze = null; yield walk(p, 10, -1.6, 0.85); yield walk(p, 19.2, -5.4, 0.85);
    }
  }
  function* refuseElder(): Doing { // the spindle stops, she looks at the bundle, then at the woman, and only then speaks
    const p = people.weaver, e = people.elder; p.act = 'rest'; yield during(face(p, e.x, e.z), () => { p.gaze = e.between(); }); yield during(wait(0.5), () => { p.gaze = e.between(); }); p.gaze = e.headAt(); p.smile = 0.7; p.act = 'refuse'; p.shake = 0.8; record('the older woman is turned away');
    e.surprise = 1; yield during(speak('weaver', 'another'), () => { p.act = 'refuse'; p.gaze = e.headAt(); }); p.act = 'rest'; yield wait(0.35);
    yield during(speak('elder', 'e_new'), () => { e.gaze = p.headAt(); if (e.act === 'talk') e.act = 'carry'; }); yield during(wait(0.6), () => { p.gaze = e.between(); }); p.smile = 0.9; p.nod = 0.6; yield during(speak('weaver', 'e_keep'), () => { p.gaze = e.headAt(); });
    yield during(wait(1.2), () => { p.gaze = new THREE.Vector3(STORE.x, 0.7, STORE.z); }); p.act = 'rest'; p.smile = 0.2; p.gaze = null; // a glance at what is behind the loom
  }

  // ---- Meeting the visitor
  const inHand = () => { const th = things.heldBy('visitor'); return th ? shop.objects[th.id].position.clone() : eye; };
  function* attend(n: Name, ids: string[]): Doing {
    const p = people[n], carrying = things.heldBy(n); talking = n; silence = 0; p.stop(); p.act = carrying ? 'carry' : 'rest';
    yield during(face(p, visitor.x, visitor.z), () => { p.gaze = eye; }); p.smile = character(who(n))?.warmth ?? 0.6;
    const rest = () => { p.act = carrying ? 'carry' : 'rest'; };
    for (const id of ids) {
      if (id === 'decline') { yield during(wait(0.45), () => { p.gaze = inHand(); }); p.act = 'refuse'; p.surprise = 0.5; p.shake = 0.55; p.smile = 0.8; }
      let over = false; const from = now; say(n, id).then(() => { over = true; });
      yield () => { p.gaze = id === 'decline' && now - from > 2.4 && now - from < 3.6 ? new THREE.Vector3(STORE.x, 0.7, STORE.z) : eye; if (id === 'show') { p.act = 'spin'; p.gaze = p.between().add(new THREE.Vector3(0, 0.05, 0)); } else if (id !== 'decline' && !carrying) p.act = id === 'still' ? 'refuse' : 'talk'; return over || toVisitor(p) > 5; };
      if (toVisitor(p) > 5) { voices.hush(); break; }
      if (id === 's_thanks') { layOnFire(); p.nod = 1; }
      if (id === 'decline2') { rest(); yield* showStore(); }
      if (id === 'show') { p.act = 'rest'; yield act(p, 'spin', 3); }
      if (id === 's_show') { yield face(p, STONE.x, STONE.z); yield during(act(p, 'hammer', 5), () => { p.gaze = new THREE.Vector3(STONE.x, STONE.top, STONE.z); }); }
      if (id === 'store') { rest(); yield* takeToStore(); }
      yield wait(0.35);
    }
    rest(); silence = 0; tell();
    const about = () => things.heldBy('visitor') ? inHand() : n === 'smith' ? new THREE.Vector3(STONE.x, STONE.top, STONE.z) : new THREE.Vector3(LOOM.x, 1.3, LOOM.z); // nobody stares: now and then the eyes go to the work
    yield () => { p.gaze = (now + n.length) % 5.6 > 4.5 ? about() : eye; p.face = Math.atan2(visitor.x - p.x, visitor.z - p.z); return toVisitor(p) > 3.9 || silence > 7 || pending !== null; };
    p.gaze = null; p.smile = 0.15; p.face = null; if (talking === n) talking = null; tell();
  }
  function* showStore(): Doing { const p = people.weaver; ledToStore = true; p.act = 'beckon'; yield wait(1.1); p.act = 'rest'; yield walk(p, STORE.x + 1.75, STORE.z - 0.6); yield face(p, STORE.x, STORE.z); p.act = 'cloth'; yield wait(0.8); shop.draw(); sound?.tap('cloth', [STORE.x, 0.7, STORE.z]); record('the store is uncovered'); yield wait(1.2); p.act = 'point'; p.aim = new THREE.Vector3(STORE.x, 0.4, STORE.z + 0.8); yield until(() => toVisitor(p) < 4, 10); let over = false; say('weaver', 'reveal').then(() => { over = true; }); yield until(() => over, 9); p.act = 'rest'; p.aim = null; yield wait(1.5); if (toVisitor(p) < 5) memory.seenStore = true; if (memory.seenStore && !heard(memory, 'explain')) { talking = null; minds.guide.interrupt(explain()); } }
  function* takeToStore(): Doing { const p = people.guide; ledToStore = true; yield* lead(STORE.x + 1.8, STORE.z + 0.9); yield face(p, STORE.x, STORE.z); if (!things.heldBy('guide')) { p.act = 'point'; p.aim = new THREE.Vector3(STORE.x, 0.4, STORE.z); } shop.draw(); yield wait(2.2); p.act = things.heldBy('guide') ? 'carry' : 'rest'; p.aim = null; }
  function* explain(): Doing { const p = people.guide; yield walk(p, STORE.x + 2.0, STORE.z + 1.3, 1.25, 0.6); yield* attend('guide', heard(memory, 'found') || ledToStore ? ['explain'] : ['found', 'explain']); }
  const layOnFire = () => { if (things.heldBy('visitor')?.id !== 'wood') return; things.put('wood'); shop.objects.wood.visible = false; shop.feed(); memory.fed = true; sound?.tap('wood', [HEARTH.x, 0.3, HEARTH.z], 0.8); record('visitor feeds the fire'); };
  let pending: { n: Name; ids: string[] } | null = null;
  const address = (n: Name, ids?: string[]) => {
    visitors.end();
    const p = people[n], behind = !sees(p), away = left[n] ?? 0; let list = ids;
    if (!list) { const g = greet(memory, who(n), { behind, awayFor: away }); list = g ? (g === 'intro' ? ['intro', 'come'] : [g]) : voices.now && talking === n ? [] : []; }
    if (voices.now) { const cut = voices.now; voices.hush(); record(`interrupted ${cut.id}`); if (talking === n && ids && cut.who === n && !heard(memory, 'goon') && line(ids[0]).question && !['intro', 'come'].includes(cut.id)) list = ['goon', ...list]; }
    if (talking && talking !== n) { minds[talking].drop(); talking = null; }
    record(`visitor to ${n}: ${list.join(',') || 'attention'}`); minds[n].interrupt(attend(n, list));
  };
  const minds: Record<Name, Mind> = { guide: new Mind(people.guide, guideDay), weaver: new Mind(people.weaver, weaverDay), smith: new Mind(people.smith, smithDay), elder: new Mind(people.elder, elderDay) };

  // ---- People further off
  const far = [farMan, farWoman, farWoman, farMan, farSmith], errands: Spot[] = [[14, -6], [12, 8], [21, 11], [26, -1], [-8, 6.5], [-9, -5], [1, -10], [9.5, -11], [29, 7], [29, -6.5], [16, 14.5], [-17, 3], [6, 16], [20, -13]];
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.2, 14), new THREE.MeshStandardMaterial({ color: '#9c7440', roughness: 1, normalMap: t.goatNormal }));
  const addFar = (body: Body, look: Look, seed: number, day: (p: Person) => Doing, x: number, z: number, carry = false, role: Role = carry ? 'carrier' : 'neighbour') => { const p = new Person(body, look, seed); p.object.position.set(x, 0, z); p.blocked = people.guide.blocked; const load = carry ? basket.clone() : null; if (load) place.add(load); place.add(p.object); crowdSet.add(p); crowd.push({ role, person: p, mind: new Mind(p, () => day(p)), load, wait: 0 }); return p; };
  const roam = (seed: number, carry: boolean) => function* day(p: Person): Doing { let k = seed; for (;;) { do k = (k * (now - dawn < 32 ? 1 : 5) + 3) % errands.length; while (now - dawn < 32 && (errands[k][0] < 0) !== (p.x < 0)); // nobody crosses the opening
      if (carry) p.act = 'carry'; yield walk(p, errands[k][0], errands[k][1], 0.85 + (seed % 5) * 0.09, 0.6); yield wait(2 + (k * 3) % 9); } };
  const clear = errands.filter(([x]) => x < 0 || x > 13);
  for (let i = 0; i < (coarse ? 6 : 11); i++) addFar(far[i % far.length], CROWD[i % CROWD.length], 10 + i * 1.7, roam(i * 3 + 1, i % 3 === 0), ...clear[(i * 5) % clear.length], i % 3 === 0);
  const chat = (ox: number, oz: number, first: boolean) => function* day(p: Person): Doing { for (;;) { yield during(face(p, ox, oz), () => undefined); yield during(wait(3.4), () => { p.act = (Math.floor(now / 3.4) % 2 === 0) === first ? 'beckon' : 'rest'; p.gaze = new THREE.Vector3(ox, 1.5, oz); }); } };
  addFar(farMan, CROWD[2], 31, chat(12.9, -9.4, true), 11.8, -9.9); addFar(farWoman, CROWD[5], 32, chat(11.8, -9.9, false), 12.9, -9.4);
  addFar(farWoman, CROWD[4], 33, function* cook(p): Doing { for (;;) { yield face(p, 14.8, 7.9); yield act(p, 'cloth', 9); yield wait(3); } }, 14.2, 7.3, false, 'cook');
  for (let i = 0; i < 3; i++) addFar(farChild, CROWD[(i * 3 + 4) % 8], 40 + i, function* play(p): Doing { let a = i * 2.1; for (;;) { a += 0.9; yield walk(p, 24.5 + Math.cos(a) * 2.7, 13.5 + Math.sin(a) * 2.2, 2.3 + i * 0.12, 0.7); if (Math.sin(a * 1.7 + i) > 0.93) yield wait(1.4); } }, 24 + i, 12.4 + i, false, 'child');

  // ---- Goats. One of them would rather eat thread.
  const FIELD: Spot = [0.5, 11.5], goats = goatModel ? Array.from({ length: coarse ? 5 : 8 }, (_, i) => { const g = new Goat(goatModel, i * 1.37, i === 0 ? 0.62 : 0.88 + (i % 3) * 0.08, ['#ffffff', '#b98a62', '#f0dfc8', '#6f5a4a', '#ffffff', '#c9b79c', '#8b6a4d', '#fff4e2'][i]), at = ground.nearest(FIELD[0] + Math.cos(i * 2.4) * (1.5 + i * 0.42), FIELD[1] + Math.sin(i * 2.4) * (1 + i * 0.3)) || FIELD; g.object.position.set(at[0], 0, at[1]); g.object.rotation.y = i * 1.9; place.add(g.object); return g; }) : [], bite = new THREE.Group(); { const c = shop.objects.blue.clone(true); c.userData = {}; c.traverse(o => { o.userData = {}; }); c.scale.setScalar(0.8); c.rotation.x = 1.4; bite.add(c); bite.visible = false; place.add(bite); }
  let raid: 'grazing' | 'coming' | 'eating' | 'leaving' = 'grazing', raidFor = 0, owesThanks = false;
  function* shoo(): Doing { // she has to see to it herself
    const p = people.weaver, g = goats[0]; yield face(p, g.x, g.z); p.gaze = g.object.position.clone().setY(0.5); let over = false; talking = null; if (toVisitor(p) < 18) say('weaver', 'goaty').then(() => { over = true; }); else over = true; p.act = 'refuse'; yield until(() => over || raid === 'leaving', 4); p.act = 'rest'; yield until(() => raid === 'leaving', 5.5);
    if (raid !== 'leaving') { p.act = 'beckon'; yield walk(p, g.x - 0.9, g.z - 0.5, 1.5, 0.9); flee('weaver'); yield speak('weaver', 'goatme'); } else if (memory.goat === 'visitor' && owesThanks) { owesThanks = false; yield face(p, visitor.x, visitor.z); p.gaze = eye; p.smile = 0.9; yield speak('weaver', 'goatyou'); yield wait(1.2); }
    p.act = 'rest'; p.gaze = null; p.smile = 0.2;
  }
  function* thankForGoat(): Doing { const p = people.weaver; yield wait(0.6); yield face(p, visitor.x, visitor.z); p.gaze = eye; p.smile = 0.9; yield speak('weaver', 'goatyou'); yield wait(1.4); p.gaze = null; p.smile = 0.2; }
  const flee = (by: 'visitor' | 'weaver') => { if (raid === 'leaving') return; raid = 'leaving'; memory.goat = by; owesThanks = by === 'visitor'; goats[0].alarm = 1; goats[0].walk(ground, FIELD, 2.5); bite.visible = false; record(`the goat is chased off by the ${by}`); sound?.tap('goat', [goats[0].x, 0.5, goats[0].z], 0.8); };
  const herd = (dt: number) => {
    goats.forEach((g, i) => {
      if (i || raid === 'grazing') { if (!g.goal.length && Math.sin(now * 0.21 + g.seed * 2.3) > 0.985) { const a = now * 0.7 + g.seed * 5, to = ground.nearest(FIELD[0] + Math.cos(a) * 4.2, FIELD[1] + Math.sin(a) * 2.6); if (to) g.walk(ground, to, 0.5); } g.down = Math.sin(now * 0.33 + g.seed * 1.9) > -0.5 ? 1 : 0; if (dist(visitor, g.x, g.z) < 1.5 && !g.goal.length) { const to = ground.nearest(g.x + (g.x - visitor.x) * 2, g.z + (g.z - visitor.z) * 2); if (to) g.walk(ground, to, 1.3); } }
      g.update(now, dt);
    });
    const g = goats[0]; if (!g) return; const [bx, bz]: Spot = [5.75, 3.05]; raidFor += dt;
    if (owesThanks && !minds.weaver.busy && !talking && !voices.now && !chatting) { owesThanks = false; minds.weaver.interrupt(thankForGoat()); } // as soon as she is free
    if (raid === 'grazing' && director.mayBegin('goat') && !crying && memory.place === 'camp' && !talking && !voices.now && !labOn) { raid = 'coming'; raidFor = 0; g.alarm = 0; g.walk(ground, [bx + 0.2, bz + 0.75], 0.95); record('a goat leaves the herd'); }
    else if (raid === 'coming' && !g.goal.length) { raid = 'eating'; raidFor = 0; g.object.rotation.y = Math.atan2(5.85 - g.x, 2.4 - g.z); g.down = 0; g.alarm = 0; bite.visible = true; record('the goat takes some thread'); sound?.tap('goat', [g.x, 0.5, g.z], 0.8); }
    else if (raid === 'eating' && raidFor > 2.5 && !minds.weaver.busy && !talking && !voices.now && raidFor < 40) { minds.weaver.interrupt(shoo()); raidFor = 40; }
    else if (raid === 'leaving' && !g.goal.length) { raid = 'grazing'; g.alarm = 0; }
    if ((raid === 'eating' || raid === 'coming') && dist(visitor, g.x, g.z) < 1.7) flee('visitor');
    if (bite.visible) { g.mouth(held); place.worldToLocal(held); bite.position.copy(held); bite.rotation.y = g.object.rotation.y; }
  };

  /** The order of Exodus 36:6, carried through the camp. His words are the verse and nothing else. */
  let cryAt = 98, crying = false; const herald = addFar(farMan, { tunic: '#efe6d2', scarf: '#7b2f25', sash: '#7b2f25' }, 71, function* cry(p): Doing {
    p.object.position.set(30, 0, -7.5); yield until(() => now > cryAt && memory.place === 'camp' && (raid === 'grazing' || raid === 'leaving')); cryAt = Infinity; crying = true; record('a herald walks through the camp');
    yield walk(p, 13.2, -4.6, 1.3, 0.5); yield face(p, visitor.x * 0.5 + 3, visitor.z * 0.5); yield until(() => !voices.now && !talking && !chatting, 15);
    p.act = 'call'; let over = !(dist(p, visitor.x, visitor.z) < 26); if (!over) { note(memory, 'cry'); chatting = true; voices.say(line('cry'), p).then(() => { over = true; }); }
    yield () => { (Object.values(people) as Person[]).forEach(q => { if (q.distance(p.x, p.z) < 18) q.gaze = p.headAt(); }); return over; }; chatting = false; Object.values(people).forEach(q => { q.gaze = null; }); p.act = 'rest'; crying = false; yield wait(1.2);
    yield walk(p, 1, -12.5, 1.3, 0.6); yield walk(p, -14, -7, 1.3, 0.8); yield walk(p, -24, 4, 1.3, 1); yield until(() => cryAt < Infinity); // once each morning
  }, 30, -7.5, false, 'caller');

  const settle = (again = false) => { // where everyone is when the morning begins
    dawn = now; if (again) seed += 1; chance = random(seed); director.reset(seed, now); order = [chance() > 0.5, chance() > 0.5]; voices.hush(); talking = null; things.reset(); memory = fresh(); shop.cover(); shop.objects.wood.visible = true; ledToStore = canGo = inspecting = false; raid = 'grazing'; owesThanks = false; chatting = false; crying = false; cryAt = now + 78 + chance() * 16; { const h = crowd.find(c => c.person === herald); h?.mind.drop(); } bite.visible = false; Object.keys(left).forEach(k => delete left[k as Name]);
    people.guide.object.position.set(9.6, 0, 4.4); people.guide.object.rotation.y = 1.2; people.weaver.object.position.set(SPIN.x, 0, SPIN.z); people.weaver.object.rotation.y = 1.5; people.smith.object.position.set(STONE.x, 0, STONE.z + 0.95); people.smith.object.rotation.y = Math.PI; people.elder.object.position.set(19.2, 0, -5.4);
    things.take('coil1', 'guide'); (Object.keys(people) as Name[]).forEach(n => { people[n].act = 'rest'; people[n].gaze = null; people[n].smile = 0; people[n].stop(); }); people.guide.act = 'carry';
    minds.guide.restart(guideDay); minds.weaver.restart(weaverDay); minds.smith.restart(smithDay); minds.elder.restart(elderDay); if (opening === 'b') { people.guide.object.position.set(6.7, 0, -4.1); people.guide.object.rotation.y = -0.7; visitor.x = 7.5; visitor.z = 1.5; } else { visitor.x = 15.4; visitor.z = 0.9; } visitor.yaw = Math.PI / 2; visitor.pitch = -0.02; visitor.path = [];
  };
  settle();

  // ---- Looking, walking and touching
  const el = renderer.domElement, pointer = new THREE.Vector2(), ray = new THREE.Raycaster(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), keys = new Set<string>();
  const forward = () => new THREE.Vector3(-Math.sin(visitor.yaw), 0, -Math.cos(visitor.yaw));
  const personAt = (x: THREE.Object3D | null): Name | null => { for (let q = x; q; q = q.parent) { const n = (Object.keys(people) as Name[]).find(k => people[k].object === q); if (n) return n; } return null; };
  const thingAt = (x: THREE.Object3D | null): string | null => { for (let q = x; q; q = q.parent) if (q.userData.thing) return q.userData.thing as string; return null; };
  const approach = (x: number, z: number, gap: number) => { const d = dist(visitor, x, z), k = Math.max(0, (d - gap) / d); visitor.path = ground.path([visitor.x, visitor.z], [visitor.x + (x - visitor.x) * k, visitor.z + (z - visitor.z) * k]) || []; };
  const pick = (id: string) => {
    if (id === 'coil1' || id === 'coil2' || id === 'coil3' || id === 'bundle') { address('guide', id.startsWith('coil') ? ['cord'] : undefined); return; }
    const th = things.get(id); if (th.holder && th.holder !== 'visitor') return; if (dist(visitor, th.at[0], th.at[2]) > 3) { approach(th.at[0], th.at[2], 1.3); after = () => pick(id); return; }
    if (th.holder === 'visitor') { inspecting = !inspecting; tell(); return; }
    const had = things.heldBy('visitor'); if (had) things.put(had.id); things.take(id, 'visitor'); inspecting = id !== 'wood'; spin = [0.5, 0.4]; record(`visitor takes ${id}`);
    if (id === 'scarlet' && toVisitor(people.weaver) < 4.5 && !minds.weaver.busy && !heard(memory, 'side')) { if (!memory.met.includes('weaver')) memory.met.push('weaver'); address('weaver', ['side']); } else if (th.reading && toVisitor(people.guide) < 9 && !heard(memory, th.reading) && !voices.now) { note(memory, th.reading); say('guide', th.reading); people.guide.gaze = eye; }
    tell();
  };
  let after: (() => void) | null = null;
  const stick = { forward: 0, right: 0 };
  function stop() {
    visitors.waitFor(null); keys.clear(); visitor.path = []; after = null; drag = null;
    stick.forward = stick.right = 0;
    tell();
  }
  function endTalk() {
    visitors.end(); pending = null; metAt = now + 3;
    if (talking) {
      const p = people[talking];
      minds[talking].drop(); p.gaze = null; p.face = null; p.aim = null;
      p.act = things.heldBy(talking) ? 'carry' : 'rest';
    }
    talking = null; voices.hush(); tell();
  }
  const choose = () => {
    stop();
    if (mode === 'ar') { anchorHere(); return; }
    const seen = ray.intersectObjects(place.children, true).filter(h => { for (let q: THREE.Object3D | null = h.object; q; q = q.parent) if (!q.visible) return false; return h.object !== shop.thread && !(h.object as THREE.Sprite).isSprite && !h.object.userData.ignore; })[0];
    if (seen) {
      const id = thingAt(seen.object), n = personAt(seen.object);
      if (id) { pick(id); return; }
      const index = personHit(seen.object, crowd);
      if (n === 'elder' || index >= 0) {
        const p = n === 'elder' ? people.elder : crowd[index].person;
        const visit = () => {
          if (toVisitor(p) > 5) return;
          endTalk();
          const role = n === 'elder' ? 'elder' : crowd[index].role;
          visitors.begin(p, role); tell();
        };
        if (toVisitor(p) <= 4) visit(); else { approach(p.x, p.z, 1.9); if (visitor.path.length) { visitors.waitFor(p); after = visit; } }
        return;
      }
      if (n) { if (seen.distance < 4.2 || mode === 'vr') address(n); else { approach(people[n].x, people[n].z, 1.9); after = () => address(n); } return; }
      if (seen.object === shop.veil && dist(visitor, STORE.x, STORE.z) < 4.5) { openStore(); return; }
    }
    const p = ray.ray.intersectPlane(flat, hit) ? hit : null; if (!p || p.distanceTo(eye) > 45) return; place.worldToLocal(p); visitor.path = ground.path([visitor.x, visitor.z], [p.x, p.z]) || [];
  };
  const openStore = () => { shop.draw(); sound?.tap('cloth', [STORE.x, 0.7, STORE.z]); record('visitor uncovers the store'); };
  let drag: { id: number; x: number; y: number; moved: number } | null = null;
  const down = (e: PointerEvent) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; el.setPointerCapture(e.pointerId); host.focus({ preventScroll: true }); };
  const move = (e: PointerEvent) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); if (drag.moved < 6) return; if (inspecting) { spin[0] += dx * 0.012; spin[1] += dy * 0.012; } else { visitor.yaw += dx * 0.0042; visitor.pitch = THREE.MathUtils.clamp(visitor.pitch + dy * 0.0042, -1.35, 1.3); } };
  const up = (e: PointerEvent) => { if (drag && drag.moved < 6 && !paused) { const b = el.getBoundingClientRect(); pointer.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); scene.updateMatrixWorld(); ray.setFromCamera(pointer, camera); choose(); } drag = null; };
  const cancel = () => { drag = null; };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', cancel); el.addEventListener('lostpointercapture', cancel);
  const MOVES = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyR'];
  const keydown = (e: KeyboardEvent) => { if (paused || e.ctrlKey || e.metaKey || e.altKey) return; if (MOVES.includes(e.code)) { keys.add(e.code); e.preventDefault(); } else if (e.code === 'KeyE' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) use(); } else if (e.code === 'KeyT' && !e.repeat) address(nearest() || 'guide'); };
  const keyup = (e: KeyboardEvent) => keys.delete(e.code), blur = () => keys.clear();
  host.addEventListener('keydown', keydown); host.addEventListener('keyup', keyup); host.addEventListener('blur', blur);

  /** What is in front of the visitor and close enough to touch. */
  const facing = (x: number, z: number, wide = 0.75) => { const f = forward(), dx = x - visitor.x, dz = z - visitor.z, d = Math.hypot(dx, dz) || 1; return (dx * f.x + dz * f.z) / d > wide; };
  const aimed = (n: Name) => { const f = forward(), p = people[n], d = toVisitor(p) || 1; return ((p.x - visitor.x) * f.x + (p.z - visitor.z) * f.z) / d - d * 0.06 + (talking === n ? 0.06 : 0); }; // who you are looking at, not only who is closest
  const nearest = (): Name | null => (['guide', 'weaver', 'smith'] as Name[]).filter(n => people[n].object.visible && toVisitor(people[n]) < 3.2 && facing(people[n].x, people[n].z, 0.55)).sort((a, b) => aimed(b) - aimed(a))[0] || null;
  const looked = (): Thing | null => (memory.place !== 'camp' ? null : things.list().filter(th => !th.holder && !/coil|bundle/.test(th.id) && shop.objects[th.id].visible && dist(visitor, th.at[0], th.at[2]) < 2.3 && facing(th.at[0], th.at[2], 0.86)).sort((a, b) => dist(visitor, a.at[0], a.at[2]) - dist(visitor, b.at[0], b.at[2]))[0] || null);
  const use = () => { const held = things.heldBy('visitor'), n = nearest(); if (held && n && !inspecting && takes(who(n), held.id)) { api.offer(); return; } if (held) { inspecting = !inspecting; tell(); return; } const th = looked(); if (th) { pick(th.id); return; } if (dist(visitor, STORE.x, STORE.z) < 3.4 && facing(STORE.x, STORE.z)) { openStore(); return; } if (n) address(n); };
  const tell = () => {
    const near = talking ? who(talking) : nearest() ? who(nearest() as Name) : null, holding = things.heldBy('visitor'), quiet = !voices.now;
    const v: View = { walking: visitor.path.length > 0, engaged: Boolean(talking), neighbour: visitors.current, caption, near, ask: near && quiet && (talking || memory.met.includes(near)) ? suggest(memory, near) : [], holding, inspecting, canOffer: holding && near && near !== 'herald' && takes(who(near), holding.id) ? near : null, look: holding ? null : looked(), canOpen: memory.place === 'camp' && !memory.seenStore && dist(visitor, STORE.x, STORE.z) < 3.4 && facing(STORE.x, STORE.z), canGo: canGo && quiet, canFeed: holding?.id === 'wood' && dist(visitor, HEARTH.x, HEARTH.z) < 2.4, atGate: memory.place === 'sanctuary' && Math.abs(visitor.x - 50 * CUBIT) < 11, wondering: director.all(), place: memory.place, session: mode, third };
    const key = JSON.stringify([v.walking, v.engaged, v.neighbour, v.caption?.id, v.near, v.ask.map(a => a.id), holding?.id, inspecting, v.canOffer, v.look?.id, v.canOpen, v.canGo, v.canFeed, v.atGate, v.wondering.map(x => x.state).join(), v.place, mode, third]); if (key !== viewKey) { viewKey = key; o.onView(v); }
  };

  // ---- Headset and AR
  const sign = document.createElement('canvas'); sign.width = 1024; sign.height = 256; const signMap = new THREE.CanvasTexture(sign), panel = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.275), new THREE.MeshBasicMaterial({ map: signMap, transparent: true, depthTest: false, toneMapped: false })); panel.renderOrder = 9; panel.visible = false; panel.position.set(0, -0.42, -1.5); let signFor = '';
  const paint = () => { const text = caption ? `${NAME[caption.who]}: ${caption.text}` : ''; if (text === signFor) return; signFor = text; const c = sign.getContext('2d') as CanvasRenderingContext2D; c.clearRect(0, 0, 1024, 256); if (text) { c.fillStyle = 'rgba(20,14,10,.86)'; c.beginPath(); c.roundRect(0, 0, 1024, 256, 28); c.fill(); c.fillStyle = '#f7ecd9'; c.font = '40px Inter, sans-serif'; let row = '', y = 62; text.split(' ').forEach(w => { if (c.measureText(`${row}${w} `).width > 940) { c.fillText(row, 42, y); row = ''; y += 50; } row += `${w} `; }); c.fillText(row, 42, y); } signMap.needsUpdate = true; panel.visible = mode === 'vr' && Boolean(text); };
  const beam = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -6)]), m4 = new THREE.Matrix4(), turned = [false, false];
  const hands = [0, 1].map(i => { const c = renderer.xr.getController(i), l = new THREE.Line(beam, new THREE.LineBasicMaterial({ color: '#ffb866' })); l.visible = false; c.add(l); c.addEventListener('connected', () => { l.visible = mode === 'vr'; }); c.addEventListener('disconnected', () => { l.visible = false; });
    c.addEventListener('select', () => { m4.identity().extractRotation(c.matrixWorld); ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(m4); choose(); }); c.addEventListener('squeeze', () => use()); rig.add(c); return c; });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb866' })); ring.matrixAutoUpdate = false; ring.visible = false; scene.add(ring);
  let source: XRHitTestSource | null = null, lastHit: XRHitTestResult | null = null, anchor: XRAnchor | null = null, scale = 1; const kept = { fog: scene.fog, background: scene.background };
  const setScale = (s: number) => { scale = THREE.MathUtils.clamp(s, 0.01, 1); place.scale.setScalar(scale); return scale; };
  const anchorHere = () => { if (!ring.visible) return; place.position.setFromMatrixPosition(ring.matrix); if (scale === 1) { place.position.x -= SPIN.x + 1.6; place.position.z -= SPIN.z; } place.visible = true; anchor?.delete(); anchor = null; lastHit?.createAnchor?.()?.then(a => { anchor = a; }).catch(() => undefined); };
  const setMode = (m: 'none' | 'vr' | 'ar') => { mode = m; avatar.object.visible = m === 'none'; const ar = m === 'ar'; land.setting.visible = sky.visible = !ar; scene.fog = ar ? null : kept.fog; scene.background = kept.background; place.visible = !ar; ring.visible = false; hands.forEach(c => { c.children[0].visible = m === 'vr'; }); if (!ar) { setScale(1); place.position.set(0, 0, 0); place.quaternion.identity(); crowd.forEach(c => { c.person.object.visible = true; if (c.load) c.load.visible = true; }); } else crowd.forEach(c => { c.person.object.visible = false; if (c.load) c.load.visible = false; }); paint(); o.onSession(m); tell(); };
  const begin = async (kind: 'immersive-vr' | 'immersive-ar', init: XRSessionInit) => {
    if (!navigator.xr) throw new Error('unsupported'); const wasThird = third, session = await navigator.xr.requestSession(kind, init); third = false; me.inside(true); avatar.object.visible = false; renderer.xr.setReferenceSpaceType(kind === 'immersive-ar' ? 'local' : 'local-floor');
    session.addEventListener('end', () => { source?.cancel(); source = null; anchor = null; third = wasThird; setMode('none'); camera.position.set(0, EYE, 0); rig.rotation.y = 0; resize(); });
    camera.clearViewOffset(); if (kind === 'immersive-ar') { rig.position.set(0, 0, 0); rig.rotation.y = 0; } camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0); try { await renderer.xr.setSession(session); } catch (x) { await session.end().catch(() => undefined); throw x; } setMode(kind === 'immersive-ar' ? 'ar' : 'vr'); return session;
  };

  // ---- Every frame
  const resize = () => { if (renderer.xr.isPresenting) return; const w = host.clientWidth || 1, h = host.clientHeight || 1; renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 76 : 62; camera.updateProjectionMatrix(); };
  const observer = new ResizeObserver(resize); observer.observe(host); camera.position.set(0, EYE, 0); camera.add(panel); resize();
  const grasp = new THREE.Vector3(), WIDE: Record<string, number> = { scarlet: 0.1, blue: 0.1, spindle: 0.13, gold: 0.12, mirror: 0.09, board: 0.15, linen: 0.12, goat: 0.13, hammer: 0.055, wood: 0.2 };
  const held = new THREE.Vector3(), tmp = new THREE.Vector3(), steps = new Map<Person, number>(); let hum: ((l: number) => void) | null = null, bob = 0, walked = 0, strikes = 0, tellAt = 0;
  const footfalls = (p: Person) => { if (steps.get(p) !== p.steps) { steps.set(p, p.steps); if (toVisitor(p) < 12) sound?.tap('step', [p.x, 0.05, p.z], 0.5); } };
  const free = (x: number, z: number) => ground.free(x, z) && !(Object.values(people).some(p => p.object.visible && p.distance(x, z) < 0.42 && p.distance(x, z) < p.distance(visitor.x, visitor.z)));
  const moveVisitor = (dt: number) => {
    let f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0); visitor.yaw += ((keys.has('ArrowLeft') || keys.has('KeyQ') ? 1 : 0) - (keys.has('ArrowRight') || keys.has('KeyR') ? 1 : 0)) * dt * 1.5;
    if (mode === 'vr') renderer.xr.getSession()?.inputSources.forEach((src, i) => { const a = src.gamepad?.axes; if (!a || a.length < 4) return; if (src.handedness === 'left') { if (Math.abs(a[3]) > 0.2) f -= a[3]; if (Math.abs(a[2]) > 0.2) s += a[2]; } else if (Math.abs(a[2]) > 0.7) { if (!turned[i]) { visitor.yaw -= Math.sign(a[2]) * Math.PI / 6; turned[i] = true; } } else turned[i] = false; });
    f += stick.forward; s += stick.right;
    let dx = 0, dz = 0; const v = 1.75 * dt;
    if (f || s) { visitor.path = []; after = null; const h = mode === 'vr' ? camera.getWorldDirection(tmp).setY(0).normalize().clone() : forward(), n = Math.max(1, Math.hypot(f, s)); dx = (h.x * f - h.z * s) / n * v; dz = (h.z * f + h.x * s) / n * v; }
    else if (visitor.path.length) { const [x, z] = visitor.path[0], d = dist(visitor, x, z); if (d < 0.12 + v) { visitor.path.shift(); if (!visitor.path.length && after) { const go_ = after; after = null; go_(); } } else { dx = (x - visitor.x) / d * v; dz = (z - visitor.z) / d * v; } }
    const x0 = visitor.x, z0 = visitor.z; const way = dx || dz ? [0, 0.5, -0.5, 1.0, -1.0, 1.4, -1.4].map(q => [dx * Math.cos(q) - dz * Math.sin(q), dx * Math.sin(q) + dz * Math.cos(q)].map(k => k * Math.cos(q * 0.8))).find(([a, b]) => free(visitor.x + a, visitor.z + b)) : null; // slide round what is in the way
    if (way) { visitor.x += way[0]; visitor.z += way[1]; } else if (!dx && !dz) { /* standing */ } else if (visitor.path.length) stop();
    const moved = Math.hypot(visitor.x - x0, visitor.z - z0); visitor.still = moved > 0.0005 ? 0 : visitor.still + dt; walked += moved; bob += ((moved > 0.0005 && !o.reducedMotion && mode === 'none' ? 1 : 0) - bob) * Math.min(1, dt * 6); if (Math.floor(walked / 0.72) !== Math.floor((walked - moved) / 0.72)) sound?.tap('step', [visitor.x, 0.05, visitor.z], 0.35);
    pushed = moved; if (third) { avatar.object.position.set(visitor.x, 0, visitor.z); const turn = moved > 0.0005 ? Math.atan2(visitor.x - x0, visitor.z - z0) : avatar.object.rotation.y; avatar.object.rotation.y += Math.atan2(Math.sin(turn - avatar.object.rotation.y), Math.cos(turn - avatar.object.rotation.y)) * Math.min(1, dt * 8); }
  };
  let pushed = 0, metAt = 0;
  const meet = () => { // people notice when someone comes close, and only then
    if (visitors.current || memory.place !== 'camp' || talking || voices.now || now - metAt < 1 || labOn) return;
    (['weaver', 'smith'] as Name[]).forEach(n => { const p = people[n]; if (toVisitor(p) < 2.1 && visitor.still > 0.5 && !minds[n].busy && !talking && facing(p.x, p.z, 0.5) && (!memory.met.includes(who(n)) || (left[n] ?? 0) > 20)) { metAt = now; address(n); left[n] = 0; } });
    if (!memory.seenStore && dist(visitor, STORE.x, STORE.z) < 3.7 && facing(STORE.x, STORE.z, 0.35)) { const l = seeStore(memory, ledToStore); shop.draw(); record('visitor finds the store'); if (l || !heard(memory, 'explain')) minds.guide.interrupt(explain()); }
  };
  let ducked = false;
  const update = (dt: number) => {
    now += dt; clock.value = now; moveVisitor(dt); (['guide', 'weaver', 'smith'] as Name[]).forEach(n => { left[n] = toVisitor(people[n]) > 6 ? (left[n] ?? 0) + dt : talking === n || (left[n] ?? 0) < 20 ? 0 : left[n]; });
    visitors.tick(dt, visitor.x, visitor.z, visitor.path.length > 0);
    director.tick(now); if (Boolean(voices.now) !== ducked) { ducked = Boolean(voices.now); sound?.duck(ducked); }
    silence += voices.now ? 0 : dt; voices.tick(); meet();
    if (mode === 'none') { const y = EYE + Math.sin(walked * 8.7) * 0.018 * bob; if (override) { rig.position.set(0, 0, 0); camera.position.copy(override.from); camera.lookAt(override.to); } else if (third) { const f = forward(); rig.position.set(0, 0, 0); camera.position.set(visitor.x - f.x * 2.7 + f.z * -0.45, Math.max(0.4, 1.75 - visitor.pitch * 2.2), visitor.z - f.z * 2.7 + f.x * 0.45); camera.rotation.set(visitor.pitch * 0.8 - 0.05, visitor.yaw, 0, 'YXZ'); } else { rig.position.set(visitor.x, 0, visitor.z); camera.position.set(0, y, 0); camera.rotation.set(visitor.pitch, visitor.yaw, 0, 'YXZ'); } } else if (mode === 'vr') { rig.position.set(visitor.x, 0, visitor.z); rig.rotation.y = visitor.yaw; }
    camera.updateWorldMatrix(true, false); camera.getWorldPosition(eye); if (third && mode === 'none') avatar.headAt(eye); const look = camera.getWorldDirection(tmp); sound?.listen(eye.x, eye.y, eye.z, look.x, look.z);
    (Object.keys(people) as Name[]).forEach(n => { const p = people[n]; if (!p.object.visible) return; if (!visitors.holds(p)) minds[n].update(dt); p.update(now, dt); footfalls(p); });
    crowd.forEach(c => { if (!c.person.object.visible) return; const d = toVisitor(c.person), every = d < 14 ? 0 : d < 26 ? 0.034 : 0.07; c.wait += dt; if (c.wait < every) return; if (!visitors.holds(c.person)) c.mind.update(c.wait); c.person.update(now, c.wait); c.wait = 0; if (c.load) { c.person.between(held); place.worldToLocal(held); c.load.position.copy(held); c.load.rotation.y = c.person.object.rotation.y; } footfalls(c.person); });
    if (memory.place === 'camp' && mode !== 'ar') herd(dt);
    if (mode === 'none') { // the visitor's own body: hands round whatever is held, seen from inside or from behind
      const mine = things.heldBy('visitor'); let at: THREE.Vector3 | null = null; if (mine) { if (third) { const a = avatar.object.rotation.y; at = grasp.set(visitor.x + Math.sin(a) * 0.34, 1.08, visitor.z + Math.cos(a) * 0.34); } else { camera.getWorldPosition(grasp); at = me.spot(grasp.clone(), visitor.yaw, visitor.pitch, grasp, { far: inspecting ? 0.45 : 0.56, low: inspecting ? 0.2 : 0.42 }); } }
      me.update(now, dt, { x: visitor.x, z: visitor.z, yaw: third ? avatar.object.rotation.y - Math.PI : visitor.yaw, moved: pushed, held: at, wide: mine && WIDE[mine.id] ? WIDE[mine.id] : 0.09 });
    }
    // Objects go where their holder's hands are
    things.list().forEach(th => {
      const m = shop.objects[th.id]; if (th.holder === null) { m.position.lerp(tmp.set(...th.at), Math.min(1, dt * 9)); m.rotation.x *= 0.8; m.rotation.z *= 0.8; return; }
      if (th.holder === 'visitor') {
        if (third) { place.worldToLocal(held.copy(grasp)); m.position.copy(held); m.rotation.set(0, avatar.object.rotation.y, 0); return; }
        const q = held; if (mode === 'vr') { hands[0].getWorldPosition(q); q.y += 0.03; } else { q.copy(grasp); if (th.id === 'wood') q.y -= 0.1; } place.worldToLocal(q); m.position.lerp(q, 1 - Math.exp(-16 * dt)); if (inspecting) m.rotation.set(spin[1] + 0.5, visitor.yaw + spin[0], 0, 'YXZ'); else m.rotation.set(0.15, visitor.yaw + 0.3, 0, 'YXZ'); return;
      }
      const p = people[th.holder as Name]; p.between(held); place.worldToLocal(held); const low = p.act === 'place'; m.position.set(held.x + Math.sin(p.object.rotation.y) * 0.05, held.y - (low ? 0.05 : 0.02), held.z + Math.cos(p.object.rotation.y) * 0.05); m.rotation.set(0, p.object.rotation.y, 0);
    });
    // Her spindle turns only while she is spinning, and is quiet when it stops
    const w = people.weaver, hand = w.pinch('R', tmp), upper = w.pinch('L', held); place.worldToLocal(hand); place.worldToLocal(upper); const spun = w.act === 'spin'; w.holds = spun ? {} : { L: 'pinch' }; if (!spun) hand.copy(upper); shop.spinning.visible = w.object.visible; const drop = 0.125; // the shaft stays between her finger and thumb
    shop.spinning.position.set(hand.x, hand.y - drop, hand.z); if (spun) shop.spinning.rotation.y += dt * 24; shop.thread.visible = spun && w.object.visible; const line3 = shop.thread.geometry.attributes.position as THREE.BufferAttribute; line3.setXYZ(0, upper.x, upper.y, upper.z); line3.setXYZ(1, hand.x, hand.y + 0.02, hand.z); line3.needsUpdate = true; hum?.(spun && w.object.visible && !paused ? 1 : 0);
    const s = people.smith; s.palm('R', tmp); place.worldToLocal(tmp); tmp.y -= 0.018; shop.tool.position.copy(tmp); shop.tool.rotation.set(0, s.object.rotation.y, 0); shop.tool.visible = s.object.visible; if (s.strike !== strikes) { strikes = s.strike; if (s.act === 'hammer' && s.object.visible) sound?.tap('hammer', [STONE.x, STONE.top, STONE.z], 0.7); }
    if (memory.place === 'camp') shop.update(now, dt); else world?.update(now, camera);
    sun.position.set(visitor.x + 34, 21, visitor.z + 24); sun.target.position.set(visitor.x + forward().x * 5, 0, visitor.z + forward().z * 5); if (mode === 'ar') { sun.position.copy(place.position).add(tmp.set(3.4, 5, 2.4)); sun.target.position.copy(place.position); }
    if (now > tellAt) { tellAt = now + 0.2; tell(); } if (mode === 'vr') paint();
  };
  let last = performance.now(), fps = 0, frames = 0, since = last, slow = 0; const times: number[] = [];
  const draw = () => renderer.render(scene, camera);
  const loop = (_: number, frame?: XRFrame) => {
    const t1 = performance.now(), dt = Math.min(0.05, (t1 - last) / 1000); times.push(t1 - last); if (times.length > 600) times.shift(); last = t1; if (manual) return;
    if (mode === 'ar' && frame) { const space = renderer.xr.getReferenceSpace(); if (space && source) { const h = frame.getHitTestResults(source)[0], pose = h?.getPose(space); lastHit = h || null; ring.visible = Boolean(pose) && !place.visible; if (pose) ring.matrix.fromArray(pose.transform.matrix); } if (space && anchor) { const pose = frame.getPose(anchor.anchorSpace, space); if (pose && scale !== 1) place.position.set(pose.transform.position.x, pose.transform.position.y, pose.transform.position.z); } }
    if (!paused) update(dt); draw(); frames += 1;
    if (t1 - since > 1000) { fps = Math.round(frames * 1000 / (t1 - since)); frames = 0; since = t1; slow = fps < 28 && !document.hidden ? slow + 1 : 0; if (slow >= 3 && !o.fullQuality && !renderer.xr.isPresenting && renderer.getPixelRatio() > 0.7) { slow = 0; renderer.setPixelRatio(Math.max(0.7, renderer.getPixelRatio() * 0.8)); resize(); } }
  };

  // ---- The sanctuary, once it is finished
  function* sanctuaryDay(): Doing {
    const p = people.guide; yield during(face(p, visitor.x, visitor.z), () => { p.gaze = eye; }); p.smile = 0.6;
    const tellIt = function* (id: string): Doing { if (heard(memory, id)) return; let over = false; talking = 'guide'; say('guide', id).then(() => { over = true; }); yield () => { p.gaze = eye; if (p.act !== 'point') p.act = 'talk'; return over; }; p.act = 'rest'; talking = null; };
    yield wait(0.8); yield* tellIt('months'); yield wait(0.6); yield face(p, p.x + 0.6, -12); p.aim = new THREE.Vector3(50 * CUBIT, 1.4, -6 * CUBIT); p.act = 'point'; yield* tellIt('look'); p.act = 'rest'; yield walk(p, 27.2, -2.9); yield face(p, visitor.x, visitor.z); yield wait(2.5); yield* tellIt('meaning'); yield during(wait(7), () => { p.gaze = new THREE.Vector3(-10, 3, 0); }); yield* tellIt('goin');
    for (;;) { p.gaze = null; yield until(() => toVisitor(p) > 5.5, 6); if (toVisitor(p) > 5.5) { const f = forward(); yield walk(p, visitor.x - f.x * 1.6 - f.z * 1.2, visitor.z - f.z * 1.6 + f.x * 1.2, 1.35, 1.1); } else { yield during(wait(3), () => { p.gaze = toVisitor(p) < 3 ? eye : new THREE.Vector3(-14, 2, 0); }); } }
  }
  const pauseFor = (ms: number) => new Promise<void>(resolve => { const until = now + ms / 1000, look = () => { if (now >= until) resolve(); else setTimeout(look, 15); }; if (manual) look(); else setTimeout(resolve, ms); }); // when stepped by hand, time is the story's own
  const move2 = async (to: Memory['place']) => {
    if (memory.place === to) return; voices.hush(); talking = null; o.onFade(to === 'sanctuary' ? 'Later, when the work was completed (Exodus 40:17).' : 'Back to the morning in the workshop.'); await pauseFor(900);
    const camp = to === 'camp'; const th = things.heldBy('visitor'); if (th) things.put(th.id); inspecting = false; memory.place = to; canGo = false;
    if (!world && !camp) { world = buildWorld(t, heights, detail); world.golden.forEach(m => { m.envMap = stage.golden; m.envMapIntensity = 0.62; }); }
    goats.forEach(g => { g.object.visible = camp; }); bite.visible = false; shop.group.visible = camp; crowd.forEach(c => { c.person.object.visible = camp; if (c.load) c.load.visible = camp; }); (['weaver', 'smith', 'elder'] as Name[]).forEach(n => { people[n].object.visible = camp; });
    if (world) { if (camp) scene.remove(world.root); else scene.add(world.root); world.lights.children.filter(l => (l as THREE.PointLight).isPointLight).forEach(l => { (l as THREE.PointLight).visible = !camp; }); if (!camp) world.lights.children.filter(l => (l as THREE.PointLight).isPointLight).forEach(l => scene.add(l)); }
    ground = camp ? new Ground(-32, -30, 44, 30, 0.25, blockedAt) : new Ground(-24, -13, 36, 13, 0.2, (x, z) => solid(x / CUBIT, z / CUBIT)); events.length && record(`now at the ${to}`);
    const held_ = things.heldBy('guide'); if (held_) things.put(held_.id); people.guide.act = 'rest';
    if (camp) { minds.guide.restart(guideDay); people.guide.object.position.set(6.9, 0, 0.6); visitor.x = 9.5; visitor.z = 0.8; } else { minds.guide.restart(sanctuaryDay); people.guide.object.position.set(28.2, 0, -0.9); people.guide.object.rotation.y = 1.3; visitor.x = 31; visitor.z = 0.4; }
    visitor.yaw = Math.PI / 2; visitor.pitch = 0; visitor.path = []; tell(); await pauseFor(3200); o.onFade(null);
  };

  const api: StoryEngine = {
    stop, endTalk, steer: (f, s) => {
      if (paused) return;
      visitor.path = []; after = null; stick.forward = f; stick.right = s;
    },
    noticed: what => { record(what); tell(); },
    ask: id => { const l = line(id), n = (l.who === 'herald' ? 'guide' : l.who) as Name, to = talking && (l.who === 'guide' || l.who === who(talking)) && toVisitor(people[n]) > 6 ? talking : n; if (memory.place === 'sanctuary' || toVisitor(people[n]) < 7) { if (memory.place === 'sanctuary') { voices.hush(); talking = 'guide'; people.guide.gaze = eye; people.guide.act = 'talk'; say('guide', id).then(() => { people.guide.act = 'rest'; talking = null; }); } else address(n, [id]); } else { talking = to; say(to, id).then(() => { if (talking === to) talking = null; }); } },
    question: text => { const n = (nearest() || talking || 'guide') as Name; api.ask(answer(memory, who(n), text)); },
    offer: () => { const th = things.heldBy('visitor'), n = nearest() || talking; if (!th || !n || !takes(who(n), th.id)) return; inspecting = false; record(`visitor offers ${th.id} to ${n}`); const ids = offer(memory, who(n), th.id); if (!memory.met.includes(who(n))) memory.met.push(who(n)); address(n, ids); },
    putBack: () => { const th = things.heldBy('visitor'); if (!th) return; const f = forward(); if (dist(visitor, th.home[0], th.home[2]) < 4) things.put(th.id); else things.put(th.id, [visitor.x + f.x * 0.8, 0.01, visitor.z + f.z * 0.8]); inspecting = false; record(`visitor puts down ${th.id}`); tell(); },
    feed: () => { if (things.heldBy('visitor')?.id !== 'wood') return; layOnFire(); if (toVisitor(people.smith) < 5 && !minds.smith.busy) address('smith', ['s_thanks']); tell(); },
    inspect: on => { inspecting = on; tell(); }, use, addressNearest: () => { const n = nearest(); if (n) address(n); },
    finished: () => move2('sanctuary'), back: () => move2('camp'), replay: () => { endTalk(); stop(); const go_ = () => { settle(true); record('replay'); tell(); }; if (memory.place === 'sanctuary') move2('camp').then(go_); else go_(); },
    pause: on => { paused = on; speech.pause(on); if (on) visitors.quiet(); if (on) { stop(); sound?.context.suspend().catch(() => undefined); } else { last = performance.now(); if (wantSound) sound?.context.resume().catch(() => undefined); } },
    testSound: () => { void speech.test(); },
    retrySound: () => { visitors.quiet(); void speech.retry(); },
    followUp: () => { visitors.followUp(); tell(); },
    setSound: on => { wantSound = on; speech.enable(on); if (!on) visitors.quiet(); try { if (on && !sound) { sound = createSound([HEARTH.x, 0.4, HEARTH.z]); hum = sound?.whirr([SPIN.x, 1.1, SPIN.z]) || null; } sound?.setOn(on);
      } catch { sound?.dispose(); sound = null; } // native dialogue can still play
    },
    third: on => { third = on; me.inside(!on); avatar.object.position.set(visitor.x, 0, visitor.z); avatar.object.rotation.y = visitor.yaw + Math.PI; tell(); },
    enterVR: async () => { await begin('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'bounded-floor'] }); },
    enterAR: async (overlay, size) => { const s = await begin('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay', 'anchors', 'depth-sensing'], domOverlay: { root: overlay } } as XRSessionInit); setScale(size === 'life' ? 1 : 0.05); const space = await s.requestReferenceSpace('viewer'); source = (await s.requestHitTestSource?.({ space })) || null; },
    arSize: kind => setScale(kind === 'life' ? 1 : kind === 'table' ? 0.05 : scale * (kind === 'smaller' ? 0.8 : 1.25)),
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, fps, frames: [...times] }),
    state: () => ({ neighbour: visitors.current, walking: visitor.path.length > 0, now, seed, opening, hands: things.heldBy('visitor') && mode === 'none' ? me.gap(grasp) : null, events: Object.fromEntries(director.all().map(x => [x.id, x.state])), visitor: { x: visitor.x, z: visitor.z, yaw: visitor.yaw }, talking, mode, scale, place: memory.place, memory: JSON.parse(JSON.stringify(memory)), things: things.list().map(x => ({ id: x.id, holder: x.holder, at: x.at })), people: Object.fromEntries((Object.keys(people) as Name[]).map(n => [n, { x: people[n].x, z: people[n].z, act: people[n].act, speed: people[n].speed, busy: minds[n].busy, speaking: people[n].speaking, visible: people[n].object.visible }])), landVisible: land.setting.visible, placeVisible: place.visible, goat: goats[0] ? { x: goats[0].x, z: goats[0].z, doing: raid } : null, voice: voices.now?.id || null, uncovered: shop.veil.scale.x < 0.6 }),
    manual: on => { manual = on; last = performance.now(); }, step: dt => { if (!paused) update(dt); draw(); }, sim: dt => { if (!paused) update(dt); }, look: (yaw, pitch) => { visitor.yaw = yaw; visitor.pitch = pitch; }, put: (x, z) => { visitor.x = x; visitor.z = z; visitor.path = []; }, camera: (from, to) => { override = from && to ? { from: new THREE.Vector3(...from), to: new THREE.Vector3(...to) } : null; if (!override) camera.rotation.set(0, 0, 0); }, log: () => [...events],
    lab: () => { labOn = true; voices.hush(); talking = null; const p = people.guide; things.put('coil1'); p.object.position.set(9.7, 0, 3.0); p.object.rotation.y = 0.9; p.act = 'rest'; memory.met.push('guide');
      minds.guide.restart(function* walkTest(): Doing { // the movement sequence asked for in the directive
        yield wait(3.5); yield during(wait(1.6), () => { p.gaze = eye; }); yield face(p, visitor.x, visitor.z); p.smile = 0.8; yield wait(0.8); p.smile = 0.2; p.gaze = null; yield* lift('guide', 'coil1'); yield walk(p, 6.3, 1.2, 1.0); yield walk(p, BENCH.x - 0.6, BENCH.z + 1.05, 1.1); p.gaze = eye; yield wait(1.6); p.gaze = null; yield* lay('guide', BENCH.x - 0.6, BENCH.top, BENCH.z); yield wait(0.8); yield walk(p, LOOM.x + 1.05, LOOM.z + 0.7); yield face(p, LOOM.x, LOOM.z + 0.7); for (;;) { yield act(p, 'cloth', 8); yield wait(2); } }); },
    dispose: () => { visitors.end(); speech.dispose(); renderer.setAnimationLoop(null); renderer.xr.getSession()?.end().catch(() => undefined); observer.disconnect(); voices.hush(); host.removeEventListener('keydown', keydown); host.removeEventListener('keyup', keyup); host.removeEventListener('blur', blur); sound?.dispose(); stage.dispose(); },
  };
  tell(); renderer.setAnimationLoop(loop); return api;
};
