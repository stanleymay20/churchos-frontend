/** Decisions and what follows from them, inside a scene. Plain rules, no 3D and no AI: the same choices always give the same result.
 *  It says what a passage records. It never judges the visitor, and it holds no score. */
export const BASIS = {
  direct: 'Scripture records this', conditional: 'Scripture says this would follow', reconstruction: 'Supported by historical evidence', inference: 'Likely, but not stated',
  hypothetical: 'What if? Scripture does not say', artistic: 'Invented for the scene', interpretation: 'A Christian reading',
} as const;
export type Basis = keyof typeof BASIS;
/** One instruction, as given: to whom, when, and under which covenant. A record is not a rule for every reader. */
export interface Command {
  id: string; references: string[]; speaker: string; recipients: string; period: string; place: string; covenant: string;
  kind: 'instruction to Israel' | 'instruction to one person' | 'covenant law' | 'ceremonial' | 'civil' | 'moral teaching' | 'wisdom' | 'prophecy' | 'parable' | 'narrative' | 'apostolic teaching' | 'vision';
  conditions: string[]; required: string; prohibited: string | null; exceptions: string[]; kept: string; broken: string | null; timing: string; affects: string; mercy: string;
  notes: string; differences: string | null; review: 'not reviewed by a theologian' | 'reviewed'; simulation: 'recorded only' | 'rules tested' | 'playable';
}
export interface Action<W> { label: string; /** A choice with weight must be confirmed, so a slip of the hand or a turn of the head never counts. */ serious?: boolean; /** Why it cannot be done now, or null. */ stops(w: W): string | null; apply(w: W): W }
export interface Rule<W> { id: string; command: string | null; basis: Basis; references?: string[]; /** An action, or a moment such as "dawn". */ on: string; when(before: W, after: W): boolean; then?(w: W): W; tells: string }
export interface Scenario<W> { id: string; version: number; hypothetical: boolean; start(): W; actions: Record<string, Action<W>>; /** Moments an action brings about, in order. */ moments(action: string, w: W): string[]; rules: Rule<W>[] }
export interface Outcome { rule: string; basis: Basis; references: string[]; tells: string; after: string; step: number }
export interface Run<W> { world: W; outcomes: Outcome[]; actions: string[]; refused: string | null }

export const begin = <W>(s: Scenario<W>): Run<W> => ({ world: s.start(), outcomes: [], actions: [], refused: null });
export const choose = <W>(s: Scenario<W>, run: Run<W>, name: string, deliberate = false): Run<W> => {
  const a = s.actions[name]; if (!a) throw new Error(`No action ${name} in ${s.id}`);
  const no = a.stops(run.world) || (a.serious && !deliberate ? 'confirm' : null); if (no) return { ...run, refused: no };
  let world = a.apply(run.world); const outcomes = [...run.outcomes], step = run.actions.length;
  [name, ...s.moments(name, world)].forEach(on => { const before = on === name ? run.world : world; s.rules.filter(r => r.on === on).forEach(r => { if (!r.when(before, world)) return; if (r.then) world = r.then(world); outcomes.push({ rule: r.id, basis: r.basis, references: r.references || [], tells: r.tells, after: name, step }); }); });
  return { world, outcomes, actions: [...run.actions, name], refused: null };
};
/** A visit is saved as the choices made, not as a judgement. Playing them again gives the same world. */
export const save = <W>(s: Scenario<W>, run: Run<W>) => JSON.stringify({ scenario: s.id, version: s.version, actions: run.actions });
export const resume = <W>(s: Scenario<W>, saved: string): Run<W> => {
  try { const x = JSON.parse(saved); if (x.scenario !== s.id || x.version !== s.version || !Array.isArray(x.actions)) return begin(s); return (x.actions as string[]).reduce((r, a) => choose(s, r, a, true), begin(s)); } catch { return begin(s); }
};
/** What to talk over afterwards: what was chosen, what followed, and on what authority. */
export const debrief = <W>(s: Scenario<W>, run: Run<W>) => ({ chose: run.actions.map(a => s.actions[a].label), recorded: run.outcomes.filter(o => o.basis === 'direct' || o.basis === 'conditional'), ours: run.outcomes.filter(o => o.basis !== 'direct' && o.basis !== 'conditional') });
