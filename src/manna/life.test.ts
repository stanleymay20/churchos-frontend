import { studies } from './life';
import { answer } from './questions';
import { plainText } from '../data/scripture';
import { spokenReference } from './spokenReference';

test('all study references exist and each why has a second source-based explanation', () => {
  for (const s of studies) {
    const deeper = answer('noa','Why?',5,s.title);
    expect(deeper.note).toBe(s.deeper);
    expect(deeper.study).toBe(true);
    expect(deeper.refs.length).toBeGreaterThan(1);
    deeper.refs.forEach(r=>expect(plainText(r)).toBeTruthy());
  }
});
test('life issues go to the guide even when the visitor is talking to Pharaoh', () => {
  for (const [q, ref] of [
    ['Why does God not answer my prayers?','Psalms 13:1-6'],
    ['Why should I forgive someone who hurt me?','Ephesians 4:31-32'],
    ['I am worried about tomorrow','Psalms 56:3-4'],
    ['What about my marriage?', 'Genesis 2:24'],
    ['Does money mean God favours me?', '1 Timothy 6:9-10'],
    ['Why did Jesus die?', 'Romans 5:8'],
    ['Does God care when I suffer?', 'John 9:1-3']
  ]) {
    const a=answer('pharaoh',q,5);
    expect(a.refs).toContain(ref);
    expect(a.line).toBeUndefined();
  }
  expect(answer('pharaoh','Prophesy about my marriage',5).refs).toEqual([]);
  expect(answer('pharaoh','Why make them work harder?',5).line).toBeTruthy();
});
test('spoken chapter and verse numbers are normalised only for clear references',()=>{
  expect(spokenReference('Read John chapter three verse sixteen.')).toBe('john 3:16');
  expect(spokenReference('First Corinthians chapter thirteen verses four to seven')).toBe('1 corinthians 13:4-7');
  expect(spokenReference('Psalm one hundred and nineteen verse 105')).toBe('psalm 119:105');
  expect(spokenReference('What does John 3 verse 16 say?')).toBe('john 3:16');
  expect(spokenReference('John 3:16')).toBe('John 3:16');
  expect(spokenReference('Why do we forgive?')).toBe('Why do we forgive?');
});
