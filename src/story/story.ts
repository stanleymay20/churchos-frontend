import script from '../data/story.morning.json';

/** Episode One as plain rules: what each person knows, and what they would say next. No 3D here, so it can be tested. */
export type Who = 'guide' | 'weaver' | 'smith' | 'herald' | 'elder';
export interface Line { id: string; who: Who; text: string; references?: string[]; question?: string; words?: string }
export const lines = script as Line[];
export const line = (id: string): Line => { const l = lines.find(x => x.id === id); if (!l) throw new Error(`No line ${id}`); return l; };
export const NAME: Record<Who, string> = { guide: 'Hanan, helper', weaver: 'Adah, craftswoman', smith: 'Shemer, metalworker', herald: 'A voice in the camp', elder: 'The older woman' };

export interface Memory { met: Who[]; said: string[]; seenStore: boolean; declined: number; place: 'camp' | 'sanctuary'; goat: null | 'visitor' | 'weaver'; fed: boolean }
/** Lasts for this visit only. It is never saved or sent. */
export const fresh = (): Memory => ({ met: [], said: [], seenStore: false, declined: 0, place: 'camp', goat: null, fed: false });
export const heard = (m: Memory, id: string) => m.said.includes(id);
export const note = (m: Memory, id: string) => { if (!heard(m, id)) m.said.push(id); };

/** What someone says when the visitor comes up to them. */
export const greet = (m: Memory, who: Who, from: { behind: boolean; awayFor: number }): string | null => {
  if (!m.met.includes(who)) {
    m.met.push(who);
    if (who === 'guide') return m.place === 'camp' ? 'intro' : null;
    if (who === 'smith') return 'heat';
    return from.behind ? 'w_behind' : 'w_hello';
  }
  if (from.awayFor > 20) return who === 'weaver' ? 'w_back' : who === 'guide' ? 'returned' : null;
  if (from.behind && who === 'weaver' && !heard(m, 'w_behind')) return 'w_behind';
  return null;
};
export const offer = (m: Memory, who: Who, thing: string): string[] => {
  const thread = thing === 'scarlet' || thing === 'blue';
  if (who === 'weaver' && thread) {
    m.declined += 1;
    if (m.declined === 1) return m.seenStore ? ['decline'] : ['decline', 'decline2'];
    return heard(m, 'explain') || m.seenStore ? ['still'] : ['still', 'decline2']; // if she was cut off, she still shows them why; asking again never changes the answer (Exodus 36:6)
  }
  if (who === 'guide' && thread) return [heard(m, 'intro') && !m.seenStore ? 'store' : 'explain'];
  if (who === 'smith' && thread) return ['s_no'];
  if (who === 'smith' && thing === 'wood') return ['s_thanks'];
  return [];
};
/** Would this person answer if it were held out? If not, the choice is not shown: nobody is offered a thing and stays silent. */
export const takes = (who: Who, thing: string) => offer({ ...fresh() }, who, thing).length > 0;
export const seeStore = (m: Memory, led: boolean): string | null => { if (m.seenStore) return null; m.seenStore = true; return led ? null : 'found'; };

const STOP = new Set('the a an is are was were do does did to of in on it this that i me my can could would you your please for and so be'.split(' '));
const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, '');
/** Finds the written answer closest to a typed question. When nothing fits, the person says he does not know. */
export const answer = (m: Memory, who: Who, question: string): string => {
  const words = question.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w)).map(stem);
  const same = (l: Line) => (l.question || '').toLowerCase().replace(/[^a-z ]/g, '') === question.toLowerCase().replace(/[^a-z ]/g, '').trim(), asked = lines.filter(l => l.question && same(l)), exact = asked.find(l => l.who === who) || asked.find(l => l.who === 'guide' && who !== 'weaver'); if (exact) return exact.id;
  const scored = lines.filter(l => l.question && (l.who === who || l.who === 'guide')).map(l => {
    const bag = new Set((l.words || '').split(' ').map(stem)); return { id: l.id, n: words.filter(w => bag.has(w)).length + (l.who === who ? 0.25 : 0) };
  }).sort((a, b) => b.n - a.n);
  return scored[0] && scored[0].n >= 1 ? scored[0].id : 'q_unknown';
};
/** At most three things worth asking now. They change with what the visitor has seen and heard. */
export const suggest = (m: Memory, who: Who): Line[] => {
  const order = who === 'weaver' ? ['spinning', 'show', 'dye', m.declined ? 'told' : 'colours', 'colours', 'told', 'w_name', 'w_hanan', 'explain', 'q_who']
    : who === 'smith' ? [m.fed ? 's_doing' : 's_help', 's_show', 's_doing', 's_taught', 'q_leads', 'q_true']
      : m.place === 'sanctuary' ? ['q_jesus', 'q_life', 'next', 'q_pray', 'q_give', 'written', 'q_true']
        : m.declined || m.seenStore ? ['explain', 'written', 'building', 'q_give', 'q_moses', ...(m.met.includes('weaver') ? ['g_adah'] : []), 'q_true'] : ['cord', 'building', 'q_leads', 'q_who', 'q_true'];
  return [...new Set(order)].filter(id => !heard(m, id)).slice(0, 3).map(line);
};
