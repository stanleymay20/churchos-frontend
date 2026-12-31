import cuesJson from '../data/guide.cues.json';
import script from '../data/guide.tabernacle.json';
import { go, Mind, Doing, face, wait } from '../people/mind';
import { Ground, Spot } from '../people/ground';
import { Cues, Spoken, Voices } from '../people/voices';
import * as THREE from 'three';
import type { Textures } from './assets';
import { CUBIT, solid } from './plan';
import type { Sound } from './sound';

/** Rhubarb's mouth shapes, expressed with the character's own expression controls. */
export const MOUTH: Record<string, Partial<Record<string, number>>> = {
  A: { press: 0.45 }, B: { jawOpen: 0.10, wide: 0.35, lipsApart: 0.30 }, C: { jawOpen: 0.34, wide: 0.20, lipsApart: 0.15 },
  D: { jawOpen: 0.60, wide: 0.10 }, E: { jawOpen: 0.30, pucker: 0.35 }, F: { jawOpen: 0.12, pucker: 0.80 },
  G: { jawOpen: 0.06, lipsApart: 0.25, press: 0.10 }, H: { jawOpen: 0.26, wide: 0.12 }, X: {},
};
export const shapeAt = (cues: [number, string][], time: number): string => {
  let low = 0, high = cues.length - 1, found = 'X';
  while (low <= high) { const mid = (low + high) >> 1; if (cues[mid][0] <= time) { found = cues[mid][1]; low = mid + 1; } else high = mid - 1; }
  return found;
};
export interface Guide {
  object: THREE.Group; speak(id: string): Promise<void>; quiet(): void; speaking(): boolean;
  /** Walk to a place, in metres. He never jumps. */
  goTo(x: number, z: number): void; at(): Spot; walking(): boolean;
  update(time: number, dt: number, viewer: THREE.Vector3): void;
}
export const loadGuide = async (t: Textures, sound: () => Sound | null, visitor: () => Spot, onLine: (l: Spoken | null) => void = () => undefined): Promise<Guide> => {
  const { loadBody, Person } = await import('../people/person'), person = new Person(await loadBody('guide', true, t)), ground = new Ground(-24, -16, 34, 16, 0.2, (x, z) => solid(x / CUBIT, z / CUBIT));
  let now = 0, target: Spot | null = null; const viewer = new THREE.Vector3(), around = { ground, visitor };
  function* day(): Doing { for (;;) { if (target) { const [x, z] = target; target = null; yield go(person, around, x, z, 1.45, 0.3); } const [vx, vz] = visitor(); if (person.distance(vx, vz) < 7) yield face(person, vx, vz); yield wait(0.4); } }
  const mind = new Mind(person, day), voices = new Voices('guide', cuesJson as unknown as Cues, sound, l => { person.act = l ? 'talk' : 'rest'; onLine(l); }, () => now);
  return {
    object: person.object, speaking: () => Boolean(voices.now), quiet: () => voices.hush(), at: () => [person.x, person.z], walking: () => person.speed > 0.05,
    speak: async id => { const l = (script as { id: string; reply: string }[]).find(x => x.id === id); if (l) await voices.say({ id, who: 'guide', text: l.reply }, person); },
    goTo: (x, z) => { target = [x, z]; mind.restart(day); },
    update: (time, dt, eye) => { now = time; viewer.copy(eye); const near = person.distance(eye.x, eye.z) < 9; person.gaze = near ? viewer : null; person.smile = near && person.speed < 0.1 ? 0.3 : 0.1; mind.update(dt); voices.tick(); person.update(time, dt); },
  };
};
