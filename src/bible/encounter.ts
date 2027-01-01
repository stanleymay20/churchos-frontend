import { alternative, Book, Chapter, variant } from './catalog';

// A question invites investigation. It makes no claim that a particular
// theme occurs in every verse or that a scene took place in our study space.
export const questions:Record<string,string>={
  GEN:'What begins here, and who will live with the consequences?',
  EXO:'Where do freedom, dependence and responsibility meet?',
  LEV:'Who is addressed, and what is being set apart?',
  NUM:'What does this detail tell you about living as a community on the move?',
  DEU:'What should the next generation remember, and why?',
  JOS:'Who is affected by the decisions about land and loyalty?',
  JDG:'Which behaviour has become a pattern? Who bears its cost?',
  RUT:'Whose quiet act of care changes another person’s options?',
  '1SA':'What separates the appearance of leadership from faithful action?',
  '2SA':'Who can challenge a person in power here?',
  '1KI':'What makes a king successful in the eyes of the narrator?',
  '2KI':'What warning or turning point would a later generation notice?',
  '1CH':'Whose names and service does the community preserve?',
  '2CH':'How does the writer connect public leadership with worship?',
  EZR:'What is restored, and what remains difficult?',
  NEH:'Whose work, objections or needs might the reader overlook?',
  EST:'Who has power to speak now, and what might it cost?',
  JOB:'Whose voice are we hearing? Does the rest of the book affirm that voice?',
  PSA:'What can the speaker bring to God without hiding it?',
  PRO:'What kind of situation would make this advice especially wise?',
  ECC:'What is the speaker testing or questioning about a good life?',
  SNG:'Who is speaking to whom? What does the imagery communicate?',
  ISA:'What do judgment and hope mean for the people first addressed?',
  JER:'What response does the message ask of its first hearers?',
  LAM:'What loss is being named? What would it mean to listen before replying?',
  EZK:'Which details belong to a vision, a symbolic act or a direct address?',
  DAN:'How does the passage portray faithfulness under pressure?',
  HOS:'How do relationships shape the language of this message?',
  JOL:'How does a shared crisis affect the community’s response?',
  AMO:'What might a comfortable listener prefer to ignore?',
  OBA:'How does a nation respond to a neighbour’s suffering?',
  JON:'Whom does the reader find it hardest to see receiving mercy?',
  MIC:'Whose actions shape the wellbeing of the community?',
  NAM:'How might the same news sound to an oppressor and to a victim?',
  HAB:'What question is being asked, and what remains unresolved?',
  ZEP:'What change is being called for while time remains?',
  HAG:'What do the community’s priorities reveal?',
  ZEC:'Where does the text itself explain an image?',
  MAL:'What objection or question does the speaker answer?',
  MAT:'What do the actions or words here reveal about the kingdom of heaven?',
  MRK:'What do people do immediately after encountering Jesus?',
  LUK:'Who is noticed, invited or heard in this account?',
  JHN:'Which detail might change how a witness understands Jesus?',
  ACT:'Where does the message travel, and who responds?',
  ROM:'Which earlier claim is this part of the argument building on?',
  '1CO':'What shared problem is the church being asked to face?',
  '2CO':'What does strength look like from the writer’s perspective?',
  GAL:'What is at stake in the argument about belonging?',
  EPH:'How does identity shape the way people are to treat one another?',
  PHP:'What attitude would change how this community lives together?',
  COL:'What claims about Christ shape the writer’s appeal?',
  '1TH':'What encouragement does this young community need?',
  '2TH':'What misunderstanding or difficulty is being addressed?',
  '1TI':'Who is entrusted with care, and for whose benefit?',
  '2TI':'What is worth passing on even under pressure?',
  TIT:'How might the community’s conduct affect its public witness?',
  PHM:'How might the different people named hear this appeal?',
  HEB:'What earlier passage or practice does the writer draw on?',
  JAS:'What would putting these words into action look like?',
  '1PE':'How are the readers encouraged to respond to hardship?',
  '2PE':'How might the readers distinguish trustworthy teaching?',
  '1JN':'What does the writer give as evidence of love?',
  '2JN':'How are truth, love and hospitality held together?',
  '3JN':'Whose example is being commended or challenged?',
  JUD:'Which examples does the writer expect the reader to recognise?',
  REV:'What is seen, what is heard and what is explained within the vision?'
};
export type Passage = {ref:string; n:number; text:string; label:string; note:boolean; heading:string};
export function passages(b:Book,c:number,data:Chapter[]):Passage[] {
  const ch=data[c-1];
  const result=ch.verses.map((text,i)=>{
    const n=i+1, ref=b.title+' '+c+':'+n;
    const note=variant(ref), alt=alternative(ref);
    return {ref,n,text:note?.reading || (alt ? data[13].verses[alt-1] : text),
      label:note?'Manuscript variant · WEB Updated footnote':alt?'Alternate numbering · Romans 14:'+alt:'World English Bible',
      note:!!(alt || note),heading:ch.heading[n]||''};
  });
  // Alternate addresses are available to direct visitors. They never replay
  // automatically at the end of the main text of Romans.
  if(b.id==='ROM' && c===16) for(const n of [26,27]) result.push({
    ref:'Romans 16:'+n,n,text:data[13].verses[n-2],label:'Alternate numbering · Romans 14:'+(n-1),note:true,heading:''
  });
  return result;
}
export function spoken(p:Passage) {
  return p.note ? p.label.replace('·', '.')+'. '+p.text : p.text;
}
export type Selection = {book:Book; c:number; entries:Passage[]; n:number};
export function quiz(p:Passage,entries:Passage[]) {
  const words:string[]=p.text.match(/[\p{L}’']+/gu)||[];
  const word=words.reduce((best,w)=>w.length>best.length?w:best,'');
  const choices=[word];
  for(const entry of entries) {
    for(const w of entry.text.match(/[\p{L}’']+/gu)||[]) {
      if(w.length>=3 && !choices.some(x=>x.toLowerCase()===w.toLowerCase()) && !p.text.toLowerCase().includes(w.toLowerCase())) choices.push(w);
      if(choices.length===3) break;
    }
    if(choices.length===3) break;
  }
  return {word, choices:choices.sort((a,b)=>a.localeCompare(b)),clue:p.text.replace(word,'_____')};
}
export function contextAnswer(s:Selection, raw:string) {
  const q=raw.toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  const here=s.entries[s.n-1];
  const next=s.entries[s.n], before=s.entries[s.n-2];
  const row=(p:Passage)=>({reference:p.ref,text:spoken(p)});
  if(/^(what (comes|came|happens|happened) (next|after)|next verse|what follows)$/.test(q)) return next?[row(next)]:[];
  if(/^(what (comes|came|happens|happened) before|previous verse|what precedes)$/.test(q)) return before?[row(before)]:[];
  if(/^(read (this|the) (verse|passage)|what does (this|the) verse say|read it again)$/.test(q)) return [row(here)];
  if(/^(context|show (me )?(the )?context|what is the context|what surrounds this verse)$/.test(q))
    return s.entries.slice(Math.max(0,s.n-2),s.n+1).map(row);
  const term=/^(?:where (?:is|does it say)|find|look for|search for) (.+?)(?: in this chapter)?$/.exec(q)?.[1];
  if(term && term.length>=2) {
    const phrase=new RegExp('\\b'+term.split(' ').join('\\s+')+'\\b','i');
    return s.entries.filter(p=>phrase.test(p.text)).slice(0,5).map(row);
  }
}
