// Canonical order and per-chapter boundaries are pinned independently in
// books.json from world-english-bible@1.0.1/verse-counts.ts. Never fill gaps.
const fs = require('fs'), path = require('path');
const dir = path.join(path.dirname(require.resolve('world-english-bible/package.json')), 'json');
const books = require('../src/bible/books.json');
const notes = require('../src/bible/variants.json');
const index = {}, missing = [], register = [];
const folder = path.join(__dirname, '../public/chapters');
fs.mkdirSync(folder,{recursive:true});
let textCount = 0, headings = 0;
for (const {title,id,counts} of books) {
  const name = title.toLowerCase().replace(/ /g,'');
  const book = index[title] = {}, titles = {};
  let heading = [];
  for (const {type,chapterNumber:c, verseNumber:v, value} of JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'))) {
    if (!value) continue;
    if (type === 'header') { heading.push(value); headings++; continue; }
    if (!c || !v || !counts[c-1] || v > counts[c-1]) throw Error('Unexpected text in '+title+' '+c+':'+v);
    if (heading.length && value.trim()) { (titles[c] ||= {})[v] = heading.join(' '); heading = []; }
    const key = c+':'+v;
    book[key] = (book[key] || '') + value;
  }
  if (heading.length) throw Error('Unattached heading in '+title);
  const chapters = counts.map((length,i) => {
    const c = i+1, verses = [];
    for (let v=1; v<=length; v++) {
      const key = c+':'+v, ref = title+' '+key;
      if (!(key in book)) throw Error('Missing '+ref);
      const text = book[key] = book[key].replace(/\s+/g,' ').trim();
      if (text) textCount++;
      else {
        missing.push(ref);
        if (!notes[ref]?.reading && ref !== 'Romans 16:25') throw Error('Unexplained blank at '+ref);
      }
      verses.push(text);
    }
    const slug = title.toLowerCase().replace(/ /g,'-');
    const opening=id==='GEN' && c===1;
    register.push({sequence:register.length+1,adaptation:opening?'creation-draft':id==='GEN' && c===2?'next':id==='EXO' && c===16?'prototype':'pending',
      book:title,chapter:c,route:'/bible/'+slug+'/'+c,first:1,last:length,
      mainText:verses.filter(Boolean).length,notes:verses.flatMap((v,i)=>v?[]:[i+1]),
      sharedModes:['read','listen','memory','present','watch','explore','ask','study','apply'],
      lastAddress:id==='ROM' && c===16?27:length,
      film:id==='EXO' && c===16, study:id==='EXO' && c===16,
      relatedScenes:opening?['creation']:id!=='EXO'?[]:c===16?['manna']:c>=25 && c<=40?['tabernacle',...([35,36].includes(c)?['enough']:[])]:[]});
    return {heading:titles[c] || {}, verses};
  });
  fs.writeFileSync(path.join(folder,id+'.json'),JSON.stringify({title,chapters}));
}
if (Object.keys(index).length!==66 || register.length!==1189 || textCount!==31098 || headings!==138 || missing.length!==5)
  throw Error('Edition boundaries changed. Review source and footnotes before publishing.');
const cues=require('../src/creation/cues.json');
const digest=bytes=>require('crypto').createHash('sha256').update(bytes).digest('hex');
const openingText=Array.from({length:31},(_,i)=>index.Genesis['1:'+(i+1)]).join('\n');
if(cues.starts.length!==31 || cues.starts[0]!==0 || cues.starts.some((s,i)=>s>=(cues.starts[i+1]??cues.duration)) ||
  digest(openingText)!==cues.source || digest(fs.readFileSync(path.join(__dirname,'../public/audio/creation-web.mp3')))!==cues.audio)
  throw Error('Genesis 1 audio, cues or edition mismatch. Rebuild and review the recording.');
if(register[0].route!=='/bible/genesis/1' || register[1188].route!=='/bible/revelation/22' || register[1188].last!==21)
  throw Error('Review chapter order and boundaries');
const {verses} = require('../src/data/scripture.web.json');
for (const [ref,text] of Object.entries(verses)) {
  const at = ref.lastIndexOf(' ');
  if (index[ref.slice(0,at)][ref.slice(at+1)] !== text) throw Error('Reading mismatch at '+ref);
}
fs.writeFileSync(path.join(__dirname,'../public/reading-web-1.json'),JSON.stringify(index));
fs.writeFileSync(path.join(folder,'coverage.json'),JSON.stringify({edition:'world-english-bible@1.0.1',textCount,missing,register}));
console.log(register.length+' chapters, '+textCount+' main-text verses, '+headings+' headings. All lesson excerpts match. Edition notes: '+missing.join(', '));
