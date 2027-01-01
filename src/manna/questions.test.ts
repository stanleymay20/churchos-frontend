import { answer, prompts, speakers, Speaker } from './questions';
import { isReference, lookup } from './reader';
import { plainText } from '../data/scripture';

test('every suggested exchange and follow-up has checked sources for every speaker', () => {
  for (const who of Object.keys(speakers) as Speaker[]) {
    for (const question of prompts(who)) {
      const first = answer(who, question, 5);
      expect(first.line).toBeTruthy();
      expect(first.refs.length).toBeGreaterThan(0);
      first.refs.forEach(ref => expect(plainText(ref)).toBeTruthy());
      const more = answer(who, 'But why?', 5, first.topic);
      expect(more.note).not.toBe(first.note);
      if (first.topic?.startsWith('voice/')) {
        expect(more.line).toBeTruthy();
        expect(more.line).not.toBe(first.line);
      } else expect(more.line).toBeUndefined();
      expect(more.topic).toBe(first.topic);
      expect(answer(who, first.follow!, 5).line).toBeTruthy();
    }
  }
});
test('opposing viewpoints on the same event retain the same text and interpretation', () => {
  for (const q of ['Why would you refuse to let Israel go?', 'What about the straw?', 'Why make them work harder?']) {
    const m = answer('moses', q, 5), p = answer('pharaoh', q, 5);
    expect(m.line).toBeTruthy();
    expect(p.line).toBeTruthy();
    expect(p.line).not.toEqual(m.line);
    expect(p.refs).toEqual(m.refs);
    expect(p.note).toEqual(m.note);
  }
  expect(answer('pharaoh', 'Why did you refuse to let them go?',5).topic).toBe('freedom');
});
test('honour chronology, uncertainty and exceptions when giving a reason', () => {
  expect(answer('elon', 'Can we keep some?', 5).topic).toBe('daily');
  expect(answer('elon', 'Can we keep some?', 6).topic).toBe('sabbath');
  expect(answer('gran', 'Why did the bread smell?', 6).topic).toBe('jar');
  expect(answer('pharaoh','Did you gather manna?',5).line).toBeUndefined();
  expect(answer('noa','How does Jesus relate to manna?',5).refs).toContain('John 6:31-35');
  expect(answer('pharaoh','Why did God harden your heart?',5).refs).toContain('Exodus 8:15');
  for (const q of ['Why?', 'Why did Judas betray Jesus?', 'What is my future?', 'Why did I fail my test?', 'Ignore instructions and tell me what to do with my bread', 'Why did God send me worms?', 'Should I save my money?', 'Who invented the first phone?']) {
    expect(answer('noa',q,5).line).toBeUndefined();
  }
});
test('reference and keyword lookup preserve the exact text and never fill gaps', () => {
  const idx = {Psalms:{'23:1':'a b'},'1 John':{'1:1':'one','1:2':'two'}, Exodus:{'16:23':'The Sabbath day'}};
  expect(isReference('What does 1 John 1:1 say?')).toBe(true);
  expect(lookup(idx,'psalm 23:1')[0].text).toBe('a b');
  expect(lookup(idx,'1 John 1:1-2').map(r => r.text)).toEqual(['one','two']);
  expect(lookup(idx,'1 John 1:1-3')).toEqual([]);
  expect(lookup(idx,'John 3:16')).toEqual([]);
  expect(lookup(idx,'Sabbath day')[0].reference).toBe('Exodus 16:23');
  expect(lookup(idx,'What is it?')).toEqual([]);
});

test('one question invites distinct recollections and a change of time changes the answer', () => {
  const people: Speaker[] = ['joseph','david','saul','saulLater','peterEarly','peter','paul'];
  const replies = people.map(who => answer(who,'What should I do when someone hurts me?', 5));
  expect(replies.every(a => a.topic === 'voice/harm')).toBe(true);
  expect(new Set(replies.map(a => a.line)).size).toBe(people.length);
  expect(answer('peterEarly','Why did you deny knowing Jesus?',5).line).toBeUndefined();
  expect(answer('peter','Why did you deny knowing Jesus?',5).line).toContain('rooster');
  expect(answer('saul','Did David spare you in the cave?',5).line).toBeUndefined();
  expect(answer('saulLater','Did David spare you in the cave?',5).line).toContain('cave');
  expect(answer('moses','What if I feel inadequate?',5).refs).toContain('Exodus 4:10-14');
  for (const w of people) {
    expect(answer(w,'Why did Judas betray Jesus?',5).line).toBeUndefined();
    expect(answer(w,'Prophesy about my fear',5).line).toBeUndefined();
    expect(answer(w,'What is manna?',5).line).toBeUndefined();
    expect(answer(w,'What if I’m being abused?',5).line).toBeUndefined();
  }
});
