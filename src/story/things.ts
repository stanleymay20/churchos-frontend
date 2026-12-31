/** Who has what. Each object is in exactly one place: with a person, with the visitor, or set down. */
export type Holder = 'visitor' | 'guide' | 'weaver' | 'smith' | 'elder' | null;
export interface Thing { id: string; name: string; holder: Holder; at: [number, number, number]; home: [number, number, number]; reading?: string }
export class Things {
  private all = new Map<string, Thing>();
  add(id: string, name: string, home: [number, number, number], reading?: string): Thing { if (this.all.has(id)) throw new Error(`Two things called ${id}`); const t: Thing = { id, name, holder: null, at: [...home], home, reading }; this.all.set(id, t); return t; }
  get(id: string): Thing { const t = this.all.get(id); if (!t) throw new Error(`No such thing: ${id}`); return t; }
  list() { return [...this.all.values()]; }
  heldBy(who: Exclude<Holder, null>) { return this.list().find(t => t.holder === who) || null; }
  /** Fails if someone else has it or the hands are full, so nothing is ever in two places. */
  take(id: string, who: Exclude<Holder, null>) { const t = this.get(id); if (t.holder || this.heldBy(who)) return false; t.holder = who; return true; }
  give(id: string, from: Exclude<Holder, null>, to: Exclude<Holder, null>) { const t = this.get(id); if (t.holder !== from || this.heldBy(to)) return false; t.holder = to; return true; }
  put(id: string, at?: [number, number, number]) { const t = this.get(id); t.holder = null; t.at = at ? [...at] : [...t.home]; }
  reset() { this.list().forEach(t => { t.holder = null; t.at = [...t.home]; }); }
}
