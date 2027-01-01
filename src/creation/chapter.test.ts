import { beat, beats, creationAnswer } from './chapter';
import { duration, verseAt } from './audio';
import cues from './cues.json';
import { periods } from '../data/registry';

test('Creation covers each verse once, with a guide, a comparison and a timed reading',()=>{
  const numbers=beats.flatMap(b=>Array.from({length:b.to-b.from+1},(_,i)=>b.from+i));
  expect(numbers).toEqual(Array.from({length:31},(_,i)=>i+1));
  for (const n of numbers) {
    const b=beat(n);
    expect(creationAnswer(b.prompt,n)?.numbers).toContain(n);
    expect(numbers).toContain(b.compare);
    expect(verseAt(cues.starts[n-1])).toBe(n);
    expect(verseAt(cues.starts[n-1]+duration(n)/1000-.01)).toBe(n);
    expect(duration(n)).toBeGreaterThan(1000);
  }
  expect(verseAt(cues.duration)).toBe(31);
  expect(()=>beat(32)).toThrow();
});
test('Genesis 2 is next and the seventh day remains outside chapter one',()=>{
  expect(periods.flatMap(p=>p.places).filter(x=>x.state==='next').map(x=>x.passage)).toEqual(['Genesis 2:1–25']);
  expect(creationAnswer('When did God rest?',31)?.message).toContain('Genesis 2:1–3');
  expect(creationAnswer('How long were the days?',5)?.message).toContain('differ');
  expect(creationAnswer('What are my private thoughts?',27)).toBeUndefined();
});
