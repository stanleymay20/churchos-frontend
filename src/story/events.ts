import type { Kind } from '../evidence/evidence';

/** Anticipation: something begins, the visitor wonders, and an honest answer can be found by more than one road.
 *  A Director listens to what really happens in the scene. It never locks the visitor in and never moves the camera. */
export const STATES = ['DORMANT', 'AVAILABLE', 'ANTICIPATION', 'INVITATION', 'ENGAGEMENT', 'DISCOVERY', 'RESOLUTION', 'REFLECTION', 'COMPLETED'] as const;
export type State = typeof STATES[number];
export interface StoryEvent {
  id: string; title: string; period: string; references: string[]; characters: string[];
  /** Seconds into the morning, [earliest, latest]. The seed picks one. `staged` events never begin together. */
  starts: { between: [number, number]; staged: boolean };
  cue: { see: string; hear: string }; motive: string; question: string; actions: string[]; routes: string[]; reactions: string;
  /** What must happen for each state. A trailing * matches anything. Any one is enough. */
  signs: Partial<Record<State, string[]>>;
  resolution: string; learn: string; apply: string | null; access: string; replay: string; interrupted: string; evidence: Kind; fiction: string;
}
/** A small repeatable random source, so a visit can be varied and still be replayed exactly. */
export const random = (seed: number) => { let a = (seed >>> 0) + 0x6d2b79f5; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const at = (s: State) => STATES.indexOf(s), fits = (sign: string, fact: string) => sign.endsWith('*') ? fact.startsWith(sign.slice(0, -1)) : sign === fact;

export class Director {
  private states: Record<string, State> = {}; private due: Record<string, number> = {}; private began: Record<string, number> = {}; private now = 0; cut: string[] = [];
  constructor(public events: StoryEvent[], seed: number) { this.reset(seed); }
  reset(seed: number, now = 0) { const r = random(seed); this.cut = []; this.events.forEach(e => { this.states[e.id] = 'DORMANT'; this.due[e.id] = now + e.starts.between[0] + r() * (e.starts.between[1] - e.starts.between[0]); }); }
  state(id: string): State { return this.states[id]; }
  all() { return this.events.map(e => ({ id: e.id, state: this.states[e.id] })); }
  tick(now: number) { this.now = now; this.events.forEach(e => { if (this.states[e.id] === 'DORMANT' && now >= this.due[e.id]) this.states[e.id] = 'AVAILABLE'; }); }
  /** May this event begin? Not while another is still building up, so that nothing competes for attention. Forty seconds is long enough to wait. */
  mayBegin(id: string) { return this.states[id] === 'AVAILABLE' && !this.events.some(e => e.id !== id && e.starts.staged && this.states[e.id] === 'ANTICIPATION' && this.now - this.began[e.id] < 40); }
  tell(fact: string) {
    if (fact.startsWith('interrupted ')) this.cut.push(fact.slice(12)); // the state is kept: a broken-off line loses nothing
    this.events.forEach(e => {
      const now = at(this.states[e.id]); let to = now;
      STATES.forEach((s, i) => { if (i <= to || !e.signs[s]?.some(x => fits(x, fact))) return; if (s === 'REFLECTION' && to < at('DISCOVERY')) return; if (s === 'COMPLETED' && to < at('RESOLUTION')) return; to = i; });
      if (to !== now) { this.states[e.id] = STATES[to]; this.began[e.id] = this.now; }
    });
  }
}
