import script from '../data/story.manna.json';
export type Who = 'noa' | 'elon' | 'gran';
export interface Line { id: string; who: Who; text: string; references?: string[]; question?: string; words?: string }
export const lines = script as Line[];
export const line = (id: string): Line => { const l = lines.find(x => x.id === id); if (!l) throw new Error(`No line ${id}`); return l; };
export const NAME: Record<Who, string> = { noa: 'Noa', elon: 'Elon', gran: 'The grandmother' };
export const DEED = { gather: 'Gather', search: 'Search the ground', sit: 'Sit by the fire until the sun is hot', measure: 'Measure it', eat: 'Share it all out', keep: 'Keep some for the morning', prepare: 'Bake, boil, and lay up the rest', open: 'Open the jar', clean: 'Tip it out', sleep: 'Sleep until morning' };
/** What the visitor can do from where they stand. */
export type Deed = keyof typeof DEED;
export const deedLabel = (d: Deed, day: number, hour: string) => d === 'eat' && day === 7 ? 'Eat together' : d === 'eat' && hour === 'hot' ? 'Eat what they gathered' : DEED[d];
/** Questions anyone in the tent will take. The one asked answers with their own line, or passes it on. */
export const QUESTIONS = ['q_what', 'q_why', 'q_hungry', 'q_where', 'q_real'];
