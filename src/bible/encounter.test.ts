import { books, Chapter } from './catalog';
import { contextAnswer, passages, questions, quiz, spoken } from './encounter';

test('a passage question stays in the chapter with no invented before or after',()=>{
  const book=books[0], c=1;
  const entries=passages(book,c,[{heading:{},verses:['A beginning','New light','Light again']}]);
  const s={book,c,entries,n:1};
  expect(contextAnswer(s,'What came before?')).toEqual([]);
  expect(contextAnswer(s,'Find light in this chapter')?.map(v=>v.reference)).toEqual(['Genesis 1:2','Genesis 1:3']);
  expect(contextAnswer(s,'What comes next?')?.[0].text).toBe('New light');
  expect(contextAnswer({...s,n:3},'What comes next?')).toEqual([]);
  expect(contextAnswer(s,'Why am I worried?')).toBeUndefined();
  expect(Object.keys(questions).sort()).toEqual(books.map(b=>b.id).sort());
});
test('alternate addresses and footnotes carry audible labels even in isolation',()=>{
  const roman=books.find(b=>b.id==='ROM')!;
  const chapters:Chapter[]=roman.counts.map(n=>({heading:{},verses:Array.from({length:n},(_,i)=>'Sample '+(i+1))}));
  const ending=passages(roman,16,chapters).slice(-3);
  expect(ending.map(p=>p.text)).toEqual(['Sample 24','Sample 25','Sample 26']);
  expect(ending.every(p=>p.note && spoken(p).startsWith('Alternate numbering'))).toBe(true);
  const acts=books.find(b=>b.id==='ACT')!;
  const data=acts.counts.map(n=>({heading:{},verses:Array(n).fill('')}));
  expect(spoken(passages(acts,8,data)[36])).toMatch(/^Manuscript variant/);
});
test('a recall exercise uses exact words, including short passages',()=>{
  const entries=passages(books[0],1,[{heading:{},verses:['First line','The next line','A third example']}]);
  const test=quiz(entries[0],entries);
  expect(test.choices).toHaveLength(3);
  expect(test.clue.replace('_____',test.word)).toBe(entries[0].text);
});
