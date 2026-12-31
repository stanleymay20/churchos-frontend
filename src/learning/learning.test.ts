import { passage } from '../data/scripture';
import scripture from '../data/scripture.web.json';
import { firstLetters, INTERVAL_DAYS, load, save, schedule } from './memory';
import { answered, choose, loadProgress } from './review';
import { studies } from './studies';
import { tabernacle as t } from './tabernacle';

const DAY = 86400000;
test('every quoted reference exists in the pinned translation', () => {
  const refs = [...t.stations.flatMap(s => s.passages), ...t.crossReferences.map(c => c.reference), ...t.memoryVerses,
    ...t.guide.flatMap(g => g.references), ...studies.flatMap(x => [...x.passages, x.meditate.reference]), 'Exodus 25:8-9', 'Exodus 40:33-34'];
  expect(refs.length).toBeGreaterThan(20);
  refs.forEach(r => expect(passage(r).length).toBeGreaterThan(0));
  expect(() => passage('Exodus 99:1')).toThrow();
});
test('words in quotation marks really are Scripture', () => {
  const clean = (s: string) => s.replace(/[.,;:]+$/, '').toLowerCase();
  const all = Object.values(scripture.verses).join(' ').toLowerCase();
  const notQuotes = ['scapegoat', 'the goat that goes away', 'tabernacle', 'let us', 'what this is based on'];
  const quotes = [...JSON.stringify([t, studies]).matchAll(/“([^”]+)”/g)].map(m => clean(m[1])).filter(q => !notQuotes.includes(q));
  expect(quotes.length).toBeGreaterThan(5);
  expect(quotes.filter(q => !all.includes(q))).toEqual([]);
});
test('the experience carries every part the education directive asks for', () => {
  (['objectives', 'context', 'geography', 'crossReferences', 'questions', 'reflection', 'application', 'furtherStudy', 'teachingOutline', 'memoryVerses'] as const)
    .forEach(k => expect(t[k].length).toBeGreaterThan(0));
  t.stations.forEach(s => expect(s.basis.some(b => b.kind === 'scripture')).toBe(true));
  t.questions.forEach(q => expect(q.options[q.answer]).toBeDefined());
  expect(new Set(t.questions.map(q => q.answer)).size).toBeGreaterThan(1);
});
test('spaced repetition', () => {
  let c = { reference: 'x', step: 0, due: 0 };
  c = schedule(c, 'good', 1000); expect(c).toEqual({ reference: 'x', step: 1, due: 1000 + DAY });
  c = schedule(c, 'good', 0); expect(c.due).toBe(3 * DAY);
  expect(schedule(c, 'hard', 0).due).toBe(3 * DAY);
  expect(schedule(c, 'again', 5)).toEqual({ reference: 'x', step: 0, due: 5 });
  for (let i = 0; i < 20; i++) c = schedule(c, 'good', 0);
  expect(c.step).toBe(INTERVAL_DAYS.length - 1);
});
test('damaged storage starts fresh and valid storage comes back', () => {
  sessionStorage.setItem('churchos.study.guest.memory', '{bad'); expect(load(['a'])[0].step).toBe(0);
  sessionStorage.setItem('churchos.study.guest.memory', '[{"reference":"a","step":99,"due":1}]'); expect(load(['a'])[0].step).toBe(0);
  save([{ reference: 'a', step: 2, due: 9 }]); expect(load(['a'])[0]).toEqual({ reference: 'a', step: 2, due: 9 });
  expect(firstLetters('Don’t be afraid.')).toBe('D____ b_ a_____.');
});

test('each study has four levels, sourced points, labelled interpretation and varied answers', () => {
  studies.forEach(s => {
    (['beginner', 'intermediate', 'advanced', 'pastoral'] as const).forEach(l => expect(s.explanation[l].length).toBeGreaterThan(80));
    s.says.forEach(p => expect(p.reference).toMatch(/\d+:\d+/)); expect(s.interpretation.length).toBeGreaterThan(0);
    expect(new Set(s.questions.map(q => q.answer)).size).toBeGreaterThan(1);
  });
  const ids = [...t.questions, ...studies.flatMap(s => s.questions)].map(q => q.id); expect(new Set(ids).size).toBe(ids.length);
});
test('review puts missed questions first and leaves known ones until they are due', () => {
  const qs = studies.flatMap(s => s.questions).slice(0, 4); let p = {};
  p = answered(p, qs[0].id, true, 0); p = answered(p, qs[2].id, false, 0); p = answered(p, qs[3].id, false, 0); p = answered(p, qs[3].id, false, 0);
  expect(choose(qs, p, 10, 5).map(q => q.id)).toEqual([qs[3].id, qs[2].id, qs[1].id]);
  expect(choose(qs, p, DAY + 1, 5).map(q => q.id)).toContain(qs[0].id);
  sessionStorage.setItem('churchos.study.guest.review', '{"x":{"step":999,"due":1,"missed":0},"y":null}'); expect(loadProgress()).toEqual({});
});
