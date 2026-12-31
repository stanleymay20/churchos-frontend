import { missing, versesIn } from '../learning/citations';
import { commands } from '../data/commands';
import { Camp, manna, weekday } from '../data/scenario.manna';
import { BASIS, begin, choose, debrief, resume, Run, save } from './engine';
import { fresh, note, offer } from '../story/story';
const go = (...names: string[]): Run<Camp> => names.reduce((r, n) => { const next = choose(manna, r, n, true); expect([n, next.refused]).toEqual([n, null]); return next; }, begin(manna));
const saw = (r: Run<Camp>, rule: string) => r.outcomes.some(o => o.rule === rule), day = ['gatherMuch', 'measure', 'eat', 'sleep'];
const toSixth = [...day];

test('an ordinary day: gathered, measured, eaten, and more the next morning', () => { const r = go(...day); expect(r.world.jar).toEqual([]); expect(saw(r, 'foul')).toBe(false); expect(saw(r, 'again')).toBe(true); });
test('much or little, it measures the same (16:18)', () => expect(go('gatherMuch', 'measure').world.jar).toEqual(go('gatherLittle', 'measure').world.jar));
test('kept overnight on an ordinary day, it is foul in the morning, and the bread still comes (16:20-21)', () => { const r = go('gatherMuch', 'measure', 'keepSome', 'sleep'); expect(r.world.jar[0].state).toBe('foul'); expect(saw(r, 'foul') && saw(r, 'again')).toBe(true); expect(go('gatherMuch', 'measure', 'keepSome', 'sleep', 'clean', 'gatherLittle', 'measure', 'eat').world.eaten).toBe(true); });
test('whoever stays in bed is fed by the others, and their bread for the Sabbath keeps too', () => { const r = go(...toSixth, 'wait', 'share', 'sleep'); expect(saw(r, 'melted') && saw(r, 'sound')).toBe(true); });
test('nothing happens before the morning', () => { const r = go('gatherMuch', 'measure', 'keepSome'); expect(r.world.jar[0].state).toBe('good'); expect(saw(r, 'foul')).toBe(false); });
test('the sixth day: twice as much, laid up, and sound on the Sabbath (16:22-24)', () => { const r = go(...toSixth, 'gatherMuch', 'measure', 'prepare', 'sleep'); expect(weekday(r.world)).toBe(7); expect(saw(r, 'twice') && saw(r, 'sound')).toBe(true); expect(saw(r, 'foul')).toBe(false); expect(r.world.jar[0]).toMatchObject({ omers: 4, state: 'good' }); expect(choose(manna, r, 'eat').world.jar).toEqual([]); });
test('kept back on the sixth day by either wording, it stays sound', () => expect(saw(go(...toSixth, 'gatherLittle', 'measure', 'keepSome', 'sleep'), 'sound')).toBe(true));
test('the Sabbath: searching finds none, and nobody goes hungry (16:27)', () => { const r = go(...toSixth, 'gatherMuch', 'measure', 'prepare', 'sleep', 'search'); expect(saw(r, 'none')).toBe(true); expect(choose(manna, r, 'measure').refused).toBeTruthy(); expect(choose(manna, r, 'eat').refused).toBeNull(); });
test('late in the morning it has melted (16:21)', () => { const r = go('wait'); expect(saw(r, 'melted')).toBe(true); expect(choose(manna, r, 'gatherMuch').refused).toMatch(/melted/); });
test('not preparing is shown as a "what if", never as Scripture', () => { const r = go(...toSixth, 'gatherMuch', 'measure', 'eat'); const all = { ...r, world: { ...r.world, jar: [] } }; const next = choose(manna, all, 'sleep'); expect(next.outcomes.find(o => o.rule === 'unprepared')?.basis).toBe('hypothetical'); expect(choose(manna, next, 'eat').refused).toBeNull(); });
test('what the text leaves unsaid is said to be unsaid', () => { const r = go(...toSixth, 'gatherMuch', 'measure', 'prepare', 'sleep', 'sleep'); expect(r.outcomes.find(o => o.rule === 'silent')?.basis).toBe('inference'); expect(saw(r, 'foul')).toBe(false); });
test('a serious choice needs to be meant', () => { const r = go('gatherMuch', 'measure'), slip = choose(manna, r, 'keepSome'); expect(slip.refused).toBe('confirm'); expect(slip.world).toEqual(r.world); expect(slip.actions).toEqual(r.actions); });
test('saved and resumed, repeated, or replayed differently', () => { const r = go('gatherMuch', 'measure', 'keepSome', 'sleep'); expect(resume(manna, save(manna, r))).toEqual(r); expect(go('gatherMuch', 'measure', 'keepSome', 'sleep')).toEqual(r); expect(go(...day).world).not.toEqual(r.world); expect(resume(manna, '{"scenario":"manna","version":0,"actions":[]}')).toEqual(begin(manna)); expect(resume(manna, 'broken')).toEqual(begin(manna)); expect(begin(manna).world).toEqual(manna.start()); });
test('afterwards, what Scripture records is kept apart from what is ours', () => { const d = debrief(manna, go('gatherMuch', 'measure', 'keepSome', 'sleep')); expect(d.chose).toContain('Kept some back for the morning'); expect(d.recorded.every(o => o.references.length > 0)).toBe(true); expect(d.ours.map(o => o.basis)).toEqual(['artistic']); });
test('every rule names its command and verses, and the text is never put in as a verdict on the visitor', () => { const ids = commands.map(c => c.id); expect(new Set(ids).size).toBe(ids.length);
  commands.forEach(c => { expect(c.review).toBe('not reviewed by a theologian'); expect(c.recipients && c.covenant && c.mercy).toBeTruthy(); c.references.forEach(r => expect(missing(versesIn(r))).toEqual([])); });
  manna.rules.forEach(r => { expect(BASIS[r.basis]).toBeTruthy(); if (r.command) expect(ids).toContain(r.command); if (r.basis === 'direct') { expect(r.references?.length).toBeGreaterThan(0); r.references!.forEach(x => { expect(versesIn(x).length).toBeGreaterThan(0); expect(missing(versesIn(x))).toEqual([]); }); } else expect(r.references).toBeUndefined(); expect(r.tells).not.toMatch(/you (sinned|are cursed|are blessed)|God is (angry|pleased) with you|salvation|score|points/i); }); });
test('the workshop keeps its own recorded outcome: the offering stays refused', () => { expect(commands.find(c => c.id === 'stop-giving')!.simulation).toBe('playable'); const m = fresh(); note(m, 'explain'); for (let i = 0; i < 4; i++) expect(offer(m, 'weaver', 'scarlet').some(l => ['decline', 'still'].includes(l))).toBe(true); });
describe('faults found by an independent review on 31 December 2026', () => {
  const told = (r: Run<Camp>, step: number) => r.outcomes.filter(o => o.step === step).map(o => o.rule);
  test('A. the sixth-day measure says two omers, and never one as well', () => { const r = go(...toSixth, 'gatherMuch', 'measure'), said = told(r, r.actions.length - 1); expect(said).toContain('twice'); expect(said).not.toContain('even'); expect(r.outcomes.filter(o => o.step === r.actions.length - 1 && /an omer for each person/i.test(o.tells))).toEqual([]); const fifth = go('gatherMuch', 'measure'); expect(told(fifth, 1)).toEqual(['even']); });
  test('B. searching on the Sabbath is remembered as a search that found nothing', () => { const r = go(...toSixth, 'gatherMuch', 'measure', 'prepare', 'sleep', 'search'); expect(debrief(manna, r).chose.slice(-1)).toEqual(['Went out to look, and found nothing']); expect(saw(r, 'none')).toBe(true); expect(r.world.hands).toBe(0); expect(choose(manna, r, 'gatherLittle').refused).toBeTruthy(); expect(choose(manna, r, 'gatherMuch').refused).toBeTruthy(); expect(choose(manna, begin(manna), 'search').refused).toBeTruthy(); });
  test('C. the family feeding a late riser is listed as ours', () => { const d = debrief(manna, go('wait', 'share')); expect(d.ours.map(o => o.basis)).toContain('artistic'); expect(d.ours.some(o => /shared|gathered/i.test(o.tells))).toBe(true); });
  test('D. spoiled bread stays until someone tips it out', () => { const spoiled = go('gatherMuch', 'measure', 'keepSome', 'sleep', 'gatherMuch'), foul = (r: Run<Camp>) => r.world.jar.filter(p => p.state === 'foul').length; expect(foul(spoiled)).toBe(1); const measured = choose(manna, spoiled, 'measure'), stored = choose(manna, measured, 'prepare'); expect(foul(stored)).toBe(1); expect(stored.refused).toMatch(/jar/i); const clean = choose(manna, choose(manna, measured, 'clean'), 'prepare'); expect(clean.refused).toBeNull(); expect(foul(clean)).toBe(0); expect(clean.world.jar).toEqual([{ omers: 4, from: 6, state: 'good' }]); });
});

test('every sequence of choices, for eight days, tells one consistent story', () => {
  type Seen = { run: Run<Camp> }; let edge: Seen[] = [{ run: begin(manna) }], visited = 0; const known = new Set<string>(), total = (w: Camp) => w.jar.reduce((n, p) => n + p.omers, 0), foul = (w: Camp) => w.jar.filter(p => p.state === 'foul').reduce((n, p) => n + p.omers, 0);
  while (edge.length) { const next: Seen[] = []; edge.forEach(({ run }) => Object.keys(manna.actions).forEach(name => {
    const r = choose(manna, run, name, true); if (r.refused) { expect(r.world).toBe(run.world); return; } visited += 1; const step = r.outcomes.filter(o => o.step === run.actions.length), ids = step.map(o => o.rule), a = run.world, b = r.world, where = [...r.actions].join(' > ');
    expect([where, ids.includes('even') && ids.includes('twice')]).toEqual([where, false]); expect([where, ids.includes('foul') && ids.includes('sound')]).toEqual([where, false]);
    if (foul(b) < foul(a)) expect([where, name]).toEqual([where, 'clean']); // spoiled bread never vanishes by itself
    if (total(b) > total(a)) expect([where, ['measure', 'share'].includes(name) || ids.includes('unprepared')]).toEqual([where, true]); // and bread never comes from nowhere
    if (/^Gathered/.test(manna.actions[name].label)) expect([where, b.hands > 0]).toEqual([where, true]); // nobody is said to have gathered what was not there
    if (['share'].includes(name) || ids.includes('unprepared') || ids.includes('smell')) expect([where, step.some(o => o.basis !== 'direct' && o.basis !== 'conditional')]).toEqual([where, true]); // our inventions are always owned up to
    if (name === 'sleep' && weekday(b) !== 7 && weekday(b) !== 1) expect([where, b.jar.some(p => p.state === 'good')]).toEqual([where, false]); if (weekday(b) === 7) b.jar.filter(p => p.from === b.day - 1).forEach(p => expect([where, p.state]).toEqual([where, 'good']));
    const key = JSON.stringify([b.day, b.hour, b.hands, b.measured, b.eaten, b.laidUp, b.jar]); if (b.day <= 12 && !known.has(key)) { known.add(key); next.push({ run: r }); } })); edge = next; }
  expect(visited).toBeGreaterThan(150); });

test('Sabbath meals use the stored portion, even when called outside the 3D interface', () => {
  const sabbath = go(...toSixth, 'gatherMuch', 'measure', 'prepare', 'sleep');
  expect(choose(manna, sabbath, 'wait').refused).toBeTruthy();
  const noon = { ...sabbath, world: { ...sabbath.world, hour: 'hot' as const } };
  expect(choose(manna, noon, 'share').refused).toBeTruthy();
  expect(choose(manna, noon, 'eat').world.jar).toEqual([]);
});
