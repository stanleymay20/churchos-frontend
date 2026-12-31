import type { Sound } from '../xr/sound';
import type { Person } from './person';

export type Cues = Record<string, { seconds: number; cues: [number, string][] }>;
export interface Spoken { id: string; who: string; text: string }
/** One voice at a time. Stopping a line stops the sound, the caption and the mouth together, and a
 *  recording that arrives late is thrown away. With sound off, the line runs silently at the same pace. */
export class Voices {
  private turn = 0; private stop: (() => void) | null = null; now: Spoken | null = null;
  constructor(private folder: string, private cues: Cues, private sound: () => (Pick<Sound, 'play' | 'isOn'> & { cancel?(): void }) | null, private onLine: (l: Spoken | null) => void, private clock: () => number) {}
  hush() { this.turn += 1; this.sound()?.cancel?.(); this.stop?.(); this.stop = null; if (this.now) { this.now = null; this.onLine(null); } }
  /** Resolves true when the line was finished, false when it was cut short. */
  async say(l: Spoken, person: Person | null, at?: [number, number, number]): Promise<boolean> {
    this.hush(); const mine = this.turn, c = this.cues[l.id], seconds = c?.seconds ?? Math.max(1.5, l.text.split(' ').length * 0.36), sound = this.sound();
    this.now = l; this.onLine(l);
    let halt: (() => void) | null = null, began = this.clock(), time = () => this.clock() - began;
    const ended = new Promise<void>(resolve => { this.stop = () => { halt?.(); person?.say(null, null); resolve(); }; });
    if (sound?.isOn()) {
      const spot: [number, number, number] = at || (person ? (person.headAt().toArray() as [number, number, number]) : [0, 1.6, 0]);
      try { const playing = await sound.play(`${process.env.PUBLIC_URL || ''}/audio/${this.folder}/${l.id}.mp3`, spot); if (mine !== this.turn) { playing.stop(); return false; } halt = playing.stop;
        // A media element stops its clock at the last sample. Continue on
        // scene time after that point, or if playback stalls mid-sentence.
        let position = 0, changed = this.clock(), done = false;
        playing.ended.then(() => { done = true; });
        time = () => {
          const t = playing.time(), now = this.clock();
          if (!done && t > position) { position = t; changed = now; }
          return done || now - changed > 0.6 ? position + now - changed : position;
        }; } catch { if (mine !== this.turn) return false; }
    }
    began = this.clock(); person?.say(c?.cues || null, time);
    const finished = new Promise<void>(resolve => { const check = () => { if (mine !== this.turn || time() >= seconds + 0.15) resolve(); else this.timers.push(check); }; check(); });
    await Promise.race([ended, finished]);
    if (mine !== this.turn) return false;
    halt?.(); person?.say(null, null); this.stop = null; this.now = null; this.onLine(null); return true;
  }
  private timers: (() => void)[] = [];
  /** Called every frame, so lines keep time with the scene even when it is paused or stepped. */
  tick() { const t = this.timers; this.timers = []; t.forEach(f => f()); }
}
