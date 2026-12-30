/** Adaptive review: questions a person misses come back sooner. Kept only on this device.
 *  It records what someone remembers of a passage. It is never a measure of faith. */
import { INTERVAL_DAYS } from './memory';
import { Question } from './types';

export interface Seen { step: number; due: number; missed: number }
export type Progress = Record<string, Seen>;
const KEY = 'churchos.review.v1', DAY = 86400000;
export const loadProgress = (): Progress => {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || '{}'); const clean: Progress = {};
    if (p && typeof p === 'object') Object.entries(p as Record<string, Seen>).forEach(([k, v]) => { if (v && INTERVAL_DAYS[v.step] !== undefined && Number.isFinite(v.due) && Number.isFinite(v.missed)) clean[k] = { step: v.step, due: v.due, missed: v.missed }; });
    return clean;
  } catch { return {}; }
};
export const saveProgress = (p: Progress) => { try { localStorage.setItem(KEY, JSON.stringify(p)); return true; } catch { return false; } };
export const answered = (p: Progress, id: string, correct: boolean, now: number): Progress => {
  const old = p[id] || { step: 0, due: 0, missed: 0 };
  return { ...p, [id]: correct ? { step: Math.min(old.step + 1, INTERVAL_DAYS.length - 1), due: now + INTERVAL_DAYS[Math.min(old.step + 1, INTERVAL_DAYS.length - 1)] * DAY, missed: old.missed } : { step: 0, due: now, missed: old.missed + 1 } };
};
/** Due questions first, the most often missed at the front, then new ones. */
export const choose = (all: Question[], p: Progress, now: number, count: number): Question[] => {
  const due = all.filter(q => p[q.id] && p[q.id].due <= now).sort((a, b) => p[b.id].missed - p[a.id].missed);
  return [...due, ...all.filter(q => !p[q.id])].slice(0, count);
};
