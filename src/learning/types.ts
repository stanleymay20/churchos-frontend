/** The reusable biblical experience schema. A new scene supplies one of these. */
export type Basis = 'scripture' | 'inference' | 'artistic';
export type Level = 'beginner' | 'intermediate' | 'advanced' | 'pastoral';
export interface Station {
  id: string; name: string; summary: string; passages: string[];
  basis: { what: string; kind: Basis; source: string }[];
  /** Where the visitor stands and looks, in cubits (x east, z south, y up). */
  stand: [number, number]; look: [number, number, number];
  openRoof?: boolean;
}
export interface Question { id: string; prompt: string; options: string[]; answer: number; why: string; reference: string }
export interface Experience {
  id: string; title: string; period: string; mainPassage: string;
  objectives: string[]; context: string[]; geography: string[];
  explanation: Record<Level, string[]>;
  interpretations: { topic: string; views: string[] }[];
  teachingOutline: string[]; crossReferences: { reference: string; note: string }[];
  stations: Station[]; questions: Question[]; reflection: string[]; application: string[];
  memoryVerses: string[]; furtherStudy: string[];
  guide: { id: string; question: string; reply: string; references: string[] }[];
  review: { theological: string; historical: string; assets: string };
}

/** A focused study that belongs to an experience. Kept separate from the scene so it also works alone. */
export interface Study {
  id: string; title: string; aim: string; passages: string[];
  /** What the text says, in our own words, each point with its reference. */
  says: { point: string; reference: string }[];
  /** How Christians have understood it. Always labelled as interpretation. */
  interpretation: string[];
  explanation: Record<Level, string>;
  meditate: { reference: string; prompt: string }; practise: string; questions: Question[];
}
