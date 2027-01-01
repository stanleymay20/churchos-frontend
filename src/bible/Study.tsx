import { beat } from '../creation/chapter';
import { Family } from '../creation/Family';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { variant } from './catalog';
import { questions, quiz, Selection } from './encounter';

export type Route = (mode:string,n:number)=>void;
const levels=['Discover','Understand','Deepen','Research'];
const steps=[
  ['Reflect','Which words stay with you? Read them slowly again. If you wish, bring one question to God in prayer.'],
  ['Discuss','Invite someone to read the surrounding verses. What did each of you notice that the other missed?'],
  ['Act','Name one small, loving action you could take this week. Who might it affect? How will you check whether it helped?']
];
export default function Study({selection,apply,go}:{selection:Selection;apply:boolean;go:Route}) {
  const box=useRef<HTMLDialogElement>(null);
  const [level,setLevel]=useState(0), [picked,pick]=useState(''), [step,choose]=useState('');
  const {book,c,entries,n}=selection, p=entries[n-1];
  const {clue,word,choices}=quiz(p,entries);
  const revealed=picked==='__reveal__';
  const test=!apply && level===0 && choices.length>1;
  const match=entries.filter(a=>a!==p && !a.note && a.text.toLowerCase().includes(word.toLowerCase())).slice(0,3);
  const creation=book.id==='GEN' && c===1?beat(n):undefined;
  const note=variant(p.ref);
  useEffect(()=>{
    const dialog=box.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  const close=()=>go('',n);
  return <dialog ref={box} aria-label={apply?'Apply':'Study'} className="m-auto max-h-[92dvh] w-full max-w-xl overscroll-contain rounded-2xl border border-linen/15 bg-ink text-linen backdrop:bg-black/60"
    onCancel={e=>{e.preventDefault();close();}}>
    <header className="sticky top-0 flex items-center justify-between bg-ink px-4 py-2"><h2 className="text-xl">{p.ref}</h2><button className="btn-quiet" onClick={close}>Close</button></header>
    <div className="space-y-4 px-4 pb-5">
      {!apply && <div className="grid grid-cols-4 gap-1">{levels.map((name,i)=><button key={name}
        className={'min-h-[44px] rounded-lg text-xs sm:text-sm '+(level===i?'bg-scroll-400 text-ink':'bg-linen/10')} aria-pressed={i===level}
        onClick={()=>setLevel(i)}>{name}</button>)}</div>}
      <section className="rounded-xl bg-tent p-4">
        <p className="mb-2 text-sm text-scroll-300">{p.label}</p>
        {p.heading && <h3>{p.heading}</h3>}
        <p className="font-serif text-xl leading-relaxed">{test && !revealed && picked!==word?clue:p.text}</p>
      </section>
      {apply ? <>
        <h3 className="text-xl">Take this passage into your day</h3>
        <p>{creation?.action || questions[book.id]}</p>
        {creation && <Family/>}
        <p>Who was addressed? Consider whether the passage describes an event, expresses a hope or calls for a response.</p>
        <div className="flex flex-wrap gap-2">{steps.map(([name])=><button key={name} className={step===name?'btn':'btn-quiet'} aria-pressed={name===step} onClick={()=>choose(name)}>{name}</button>)}</div>
        <p aria-live="polite">{steps.find(([name])=>name===step)?.[1]}</p>
        <p className="text-sm text-linen/75">Private reflection · No answer is recorded or graded.</p>
      </> : level===0 ? <>
        {test ? <><p>Which word completes this passage?</p>
          <div className="flex flex-wrap gap-2">{choices.map(x=><button key={x} className="btn-quiet" onClick={()=>pick(x)}>{x}</button>)}</div>
          <p role="status">{revealed?'Read the complete line aloud.':picked && (picked===word?'Yes. Read the complete line aloud.':'Try again. Read the words on either side of the gap.')}</p>
          <button className="text-scroll-300 underline" onClick={()=>pick(revealed || picked===word?'':'__reveal__')}>{revealed || picked===word?'Try again':'Reveal the word'}</button></> : <p>Read the line twice. What do you notice on the second reading?</p>}
      </> : level===1 ? <>
        <h3 className="text-xl">Read around the verse</h3>
        {entries.slice(Math.max(0,n-2),n+1).map(a=><p key={a.n} className={a===p?'text-scroll-300':''}><strong>{a.n}</strong> {a.note && a.label+' · '}{a.text}</p>)}
        {creation && <p className="text-scroll-300">Study guide · {creation.observation}</p>}
        <p>Who is speaking? Does the surrounding passage change your first impression?</p>
      </> : level===2 ? <>
        <h3 className="text-xl">A question for {book.title}</h3><p>{creation?.question || questions[book.id]}</p>
        {creation && <p><strong>{entries[creation.compare-1].ref}</strong> {entries[creation.compare-1].text}</p>}
        {match.length>0 ? <><p>Compare the wording around “{word}”. Is it used in the same sense?</p>
          {match.map(a=><p key={a.n}><strong>{a.ref}</strong> {a.text}</p>)}</> :
          <p>Compare this verse with {entries[n===1?entries.length-1:0].ref}. What changed between the two?</p>}
      </> : <>
        <h3 className="text-xl">What can the text establish?</h3>
        <p>Identify one observation, one interpretation and one question the text leaves open. What evidence would help you check it?</p>
        <p>Source · {p.note?p.label:'World English Bible · world-english-bible 1.0.1'}</p>
        {p.note && <a className="inline-block text-scroll-300 underline" href={note?.url || 'https://ebible.org/engwebp/ROM16.htm'}>Read the publisher’s note</a>}
        {creation && <p>{creation.art}</p>}
        <p>The prompts are for discussion. The 3D reading space is an artistic setting. Its details are not historical evidence.</p>
      </>}
      {book.id==='EXO' && c===16 && <Link className="btn-quiet" to={apply?'/episodes/manna':'/learn/manna'}>{apply?'Try the household choices':'Full Exodus 16 lesson'}</Link>}
      <footer className="flex flex-wrap gap-2 border-t border-linen/15 pt-3">
        {['ask','watch',apply?'study':'apply'].map(m=><button className="btn-quiet capitalize" key={m} onClick={()=>go(m,n)}>{m}</button>)}
      </footer>
    </div>
  </dialog>;
}
