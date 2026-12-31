import type { Scenario } from '../consequence/engine';

/** The Bread of the Morning, Exodus 16. Four people in the tent. The visitor wakes on the fifth day of the week, so that the sixth and the seventh follow. */
export interface Portion { omers: number; from: number; state: 'good' | 'foul' }
export interface Camp { day: number; hour: 'early' | 'hot' | 'evening'; heads: number; hands: number; measured: boolean; jar: Portion[]; eaten: boolean; laidUp: boolean; heard: string[]; mornings: number }
export const weekday = (w: Camp) => ((w.day - 1) % 7) + 1;
const SIXTH = 6, SEVENTH = 7, need = (w: Camp) => w.heads * (weekday(w) === SIXTH ? 2 : 1), good = (w: Camp) => w.jar.filter(p => p.state === 'good').reduce((n, p) => n + p.omers, 0);
const gather = (label: string) => ({ label, stops: (w: Camp) => w.hour === 'evening' ? 'It is evening.' : w.hands || w.measured ? 'You have already gathered today.' : null, apply: (w: Camp) => ({ ...w, hands: weekday(w) === SEVENTH || w.hour === 'hot' ? 0 : -1 }) });
export const manna: Scenario<Camp> = {
  id: 'manna', version: 2, hypothetical: false,
  start: () => ({ day: 5, hour: 'early', heads: 4, hands: 0, measured: false, jar: [], eaten: false, laidUp: false, heard: [], mornings: 1 }),
  actions: {
    gatherMuch: gather('Gathered a great deal'), gatherLittle: gather('Gathered a little'),
    wait: { label: 'Waited until the sun was hot', stops: w => w.hour === 'early' ? null : 'The morning has gone.', apply: w => ({ ...w, hour: 'hot' }) },
    measure: { label: 'Measured it with an omer', stops: w => w.hands ? null : 'There is nothing to measure.', apply: w => ({ ...w, hands: 0, measured: true, jar: [...w.jar, { omers: need(w), from: w.day, state: 'good' }] }) },
    eat: { label: 'Shared a meal', stops: w => w.eaten ? 'Everyone has eaten.' : good(w) >= w.heads ? null : 'There is not enough that is good to eat.', apply: w => { let left = w.heads; return { ...w, eaten: true, hour: 'evening', jar: w.jar.map(p => { if (p.state === 'foul') return p; const take = Math.min(left, p.omers); left -= take; return { ...p, omers: p.omers - take }; }).filter(p => p.omers > 0) }; } },
    share: { label: 'Ate what the others had gathered', stops: w => w.eaten ? 'Everyone has eaten.' : w.hour !== 'hot' ? 'There is still some on the ground.' : null, apply: w => ({ ...w, eaten: true, hour: 'evening', laidUp: weekday(w) === SIXTH, jar: [...w.jar, ...(weekday(w) === SIXTH ? [{ omers: w.heads, from: w.day, state: 'good' as const }] : [])] }) },
    /** Holding some back means that the tent eats less today, so that some is left. */
    keepSome: { label: 'Kept some back for the morning', serious: true, stops: w => w.eaten ? 'It has all been shared out.' : good(w) > 1 ? null : 'There is nothing to keep.', apply: w => ({ ...w, eaten: true, hour: 'evening', laidUp: true, jar: [{ omers: weekday(w) === SIXTH ? w.heads : 1, from: w.day, state: 'good' }, ...w.jar.filter(p => p.state === 'foul')] }) },
    prepare: { label: 'Baked and boiled, and laid up the rest', stops: w => weekday(w) !== SIXTH ? 'That is for the sixth day.' : w.laidUp ? 'It is done.' : good(w) > w.heads ? null : 'There is not enough to lay up.', apply: w => ({ ...w, eaten: true, hour: 'evening', laidUp: true, jar: [{ omers: w.heads, from: w.day, state: 'good' }] }) },
    clean: { label: 'Emptied the jar', stops: w => w.jar.some(p => p.state === 'foul') ? null : 'The jar is clean.', apply: w => ({ ...w, jar: w.jar.filter(p => p.state !== 'foul') }) },
    sleep: { label: 'Slept until morning', stops: () => null, apply: w => ({ ...w, day: w.day + 1, hour: 'early', hands: 0, measured: false, eaten: false, laidUp: false, mornings: w.mornings + 1 }) },
  },
  moments: a => a === 'sleep' ? ['dawn'] : [],
  rules: [
    { id: 'even', command: 'manna-daily', basis: 'direct', references: ['Exodus 16:17-18'], on: 'measure', when: () => true, tells: 'However much you picked up, it came to an omer for each person. Nothing over, and no lack.' },
    { id: 'twice', command: 'manna-sixth', basis: 'direct', references: ['Exodus 16:22'], on: 'measure', when: (_, w) => weekday(w) === SIXTH, tells: 'Today it came to two omers for each person.' },
    { id: 'melted', command: 'manna-daily', basis: 'direct', references: ['Exodus 16:21'], on: 'wait', when: (b) => weekday(b) !== SEVENTH, tells: 'The sun grew hot, and what was on the ground melted.' },
    { id: 'foul', command: 'manna-daily', basis: 'direct', references: ['Exodus 16:19-20'], on: 'dawn', when: (_, w) => weekday(w) !== SEVENTH && w.jar.some(p => p.from === w.day - 1 && p.state === 'good' && weekday(w) !== 1), then: w => ({ ...w, jar: w.jar.map(p => p.from === w.day - 1 ? { ...p, state: 'foul' as const } : p) }), tells: 'What was kept has bred worms, and it smells.' },
    { id: 'smell', command: null, basis: 'artistic', on: 'dawn', when: (_, w) => w.jar.some(p => p.state === 'foul'), tells: 'The family notices before you do. They are not cruel about it.' },
    { id: 'again', command: 'manna-daily', basis: 'direct', references: ['Exodus 16:21'], on: 'dawn', when: (_, w) => weekday(w) !== SEVENTH, tells: 'It is on the ground again this morning.' },
    { id: 'sound', command: 'manna-sixth', basis: 'direct', references: ['Exodus 16:23-24'], on: 'dawn', when: (_, w) => weekday(w) === SEVENTH && w.jar.some(p => p.from === w.day - 1), tells: 'What was laid up is still good. No worms, and no smell.' },
    { id: 'none', command: 'manna-sabbath', basis: 'direct', references: ['Exodus 16:25-27'], on: 'gatherMuch', when: b => weekday(b) === SEVENTH, tells: 'You search the ground. There is none.' },
    { id: 'none2', command: 'manna-sabbath', basis: 'direct', references: ['Exodus 16:25-27'], on: 'gatherLittle', when: b => weekday(b) === SEVENTH, tells: 'You search the ground. There is none.' },
    { id: 'unprepared', command: 'manna-sixth', basis: 'hypothetical', on: 'dawn', when: (_, w) => weekday(w) === SEVENTH && good(w) < w.heads, tells: 'There is not enough for today. Scripture tells of nobody who was in this position. A neighbour shares with you.', then: w => ({ ...w, jar: [...w.jar, { omers: w.heads, from: w.day, state: 'good' as const }] }) },
    { id: 'silent', command: 'manna-sixth', basis: 'inference', on: 'dawn', when: (_, w) => weekday(w) === 1 && w.jar.some(p => p.state === 'good'), tells: 'Some of the Sabbath bread is left. The text does not say what became of any that was kept longer. Today’s is on the ground.' },
  ],
};
