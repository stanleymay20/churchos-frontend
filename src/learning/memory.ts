/** Spaced repetition for Scripture memory. Stored only in this browser. It schedules
 *  reviews; it is not a score of a person or of their spiritual maturity. */
export interface Card { reference: string; step: number; due: number }
export type Recall = 'again' | 'hard' | 'good';
export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30, 60, 120];
const DAY = 86400000;
const KEY = 'churchos.memory.v1';

export const schedule = (card: Card, recall: Recall, now: number): Card => {
  if (recall === 'again') return { ...card, step: 0, due: now };
  const step = recall === 'good' ? Math.min(card.step + 1, INTERVAL_DAYS.length - 1) : Math.max(card.step, 1);
  return { ...card, step, due: now + INTERVAL_DAYS[step] * DAY };
};
export const load = (references: string[]): Card[] => {
  let saved: Card[] = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (Array.isArray(parsed)) saved = parsed;
  } catch { /* storage blocked or damaged: start fresh */ }
  return references.map(reference => {
    const old = saved.find(c => c && c.reference === reference);
    return old && Number.isInteger(old.step) && INTERVAL_DAYS[old.step] !== undefined && Number.isFinite(old.due)
      ? { reference, step: old.step, due: old.due } : { reference, step: 0, due: 0 };
  });
};
export const save = (cards: Card[]) => {
  try { localStorage.setItem(KEY, JSON.stringify(cards)); return true; } catch { return false; }
};
/** Shows the first letter of each word, the usual prompt for learning by heart. */
export const firstLetters = (text: string) =>
  text.replace(/[\p{L}’']+/gu, word => word[0] + '_'.repeat(Math.max(0, word.length - 1)));
