/** Study progress, kept apart for each person using a browser.
 *  Everyone starts as a guest, and a guest's progress goes when the tab is closed. Someone may keep
 *  theirs on this device under a name they choose, and it opens only when that name is chosen again. */
export interface Profile { id: string; name: string }
const LIST = 'churchos.study.names', NOW = 'churchos.study.now', OLD = ['churchos.memory.v1', 'churchos.review.v1'];
const read = <T,>(s: () => Storage, k: string, empty: T): T => { try { const v = JSON.parse(s().getItem(k) || 'null'); return v ?? empty; } catch { return empty; } };
const write = (s: () => Storage, k: string, v: unknown) => { try { s().setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const drop = (s: () => Storage, k: string) => { try { s().removeItem(k); } catch { /* storage blocked */ } };
const tab = () => sessionStorage, device = () => localStorage;
export const profiles = (): Profile[] => { const p = read<Profile[]>(device, LIST, []); return Array.isArray(p) ? p.filter(x => x && typeof x.id === 'string' && typeof x.name === 'string') : []; };
export const current = (): Profile | null => { const id = read<string | null>(tab, NOW, null); return profiles().find(p => p.id === id) || null; };
const place = (what: string): [() => Storage, string] => { const p = current(); return p ? [device, `churchos.study.${p.id}.${what}`] : [tab, `churchos.study.guest.${what}`]; };
export const get = <T,>(what: string, empty: T): T => read(...place(what), empty);
export const put = (what: string, v: unknown): boolean => write(...place(what), v);
const KINDS = ['memory', 'review'];
/** Keep the guest's progress on this device from now on. */
export const keepAs = (name: string): Profile | null => {
  const p = { id: Math.random().toString(36).slice(2, 10), name: name.trim().slice(0, 40) || 'My progress' }, held = KINDS.map(k => [k, get<unknown>(k, null)] as const);
  if (!write(device, LIST, [...profiles(), p])) return null; write(tab, NOW, p.id); held.forEach(([k, v]) => { if (v !== null) put(k, v); drop(tab, `churchos.study.guest.${k}`); }); return p;
};
export const open = (id: string) => { finish(); write(tab, NOW, id); };
/** End this person's turn. The next person starts as a guest with nothing showing. */
export const finish = () => { drop(tab, NOW); KINDS.forEach(k => drop(tab, `churchos.study.guest.${k}`)); };
export const erase = () => { const p = current(); if (p) { KINDS.forEach(k => drop(device, `churchos.study.${p.id}.${k}`)); write(device, LIST, profiles().filter(x => x.id !== p.id)); } finish(); };
/** Progress saved by an earlier version belongs to nobody we can name, so it is never shown. It can only be deleted. */
export const hasOld = () => { try { return OLD.some(k => localStorage.getItem(k) !== null); } catch { return false; } };
export const deleteOld = () => OLD.forEach(k => drop(device, k));
