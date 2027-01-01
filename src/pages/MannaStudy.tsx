import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Play, ChevronLeft } from 'lucide-react';
import { Scripture } from '../components/Scripture';
import { lessons } from '../bible/manna';

export default function MannaStudy() {
  const [level,setLevel]=useState(0), [answer,pick]=useState<number>(), [decision,choose]=useState('');
  const lesson=lessons[level], correct=answer===lesson.correct;
  useEffect(()=>{window.scrollTo(0,0);},[]);
  const change=(n:number)=>{setLevel(n);pick(undefined);};
  return <article className="page max-w-3xl">
    <Link className="inline-flex min-h-[44px] items-center text-scroll-300" to="/bible/exodus/16"><ChevronLeft size={17} aria-hidden/>Exodus 16</Link>
    <p className="my-2 text-sm text-scroll-300">Family study · Draft for theological review</p>
    <h1 className="text-4xl">Will there be enough tomorrow?</h1>
    <p className="my-4 text-lg">Imagine a family with one meal left before payday. Someone knocks at the door. A neighbour needs food too. What would you do first?</p>
    <div className="flex flex-wrap gap-2">{['Share a meal','Plan for tomorrow','Ask for help'].map(d=><button key={d} className={decision===d?'btn':'btn-quiet'} aria-pressed={decision===d} onClick={()=>choose(d)}>{d}</button>)}</div>
    {decision && <p className="mt-3 border-l-2 border-scroll-400 pl-3" role="status">{decision==='Share a meal'?'Who else could help both households eat tomorrow?':decision==='Plan for tomorrow'?'What could you do for your neighbour while keeping your family fed?':'Who might be able to help without embarrassing either household?'} Keep that question in mind as you enter the camp.</p>}
    <div className="my-5 flex flex-wrap gap-2">
      <Link to="/episodes/manna/watch" className="btn"><Play size={16} aria-hidden/>Watch the film</Link>
      <Link to="/episodes/manna" className="btn-quiet">Walk the camp</Link>
      <Link to="/episodes/manna?talk=gran" className="btn-quiet">Ask Grandmother</Link>
    </div>
    <p className="mb-5 text-sm text-linen/80">The present-day dilemma and the film family are imagined. Read the chapter to see what happened to Israel.</p>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Study level">{lessons.map((l,i)=>
      <button key={l.label} className={level===i?'btn':'btn-quiet'} aria-pressed={level===i} onClick={()=>change(i)}>{l.label}</button>)}</div>
    <section className="mt-5 space-y-4">
      <h2 className="text-3xl">{lesson.title}</h2><p>{lesson.story}</p>
      <Scripture reference={lesson.reading}/>
      <div className="flex flex-wrap gap-3"><Link className="btn-quiet" to={'/bible/exodus/16/'+lesson.verse}>Read in context</Link>
        <Link className="btn-quiet" to={'/episodes/manna/watch?from='+lesson.watch}>Watch this part</Link></div>
      {lesson.compare && <><Scripture reference={lesson.compare}/><Link className="inline-block py-2 text-scroll-300 underline" to={lesson.path!}>Read {lesson.compare} in context</Link></>}
      <fieldset className="card"><legend className="sr-only">Check your understanding</legend>
        <h3 className="mb-3 text-xl">{lesson.question}</h3>
        <div className="grid gap-2">{lesson.options.map((o,i)=><button className={answer===i?'btn justify-start text-left':'btn-quiet justify-start text-left'} aria-pressed={answer===i} key={o} onClick={()=>pick(i)}>{o}</button>)}</div>
        {answer!==undefined && <p role="status" className="mt-3 text-linen"><strong className="text-scroll-300">{correct?'Yes. ':'Look again. '}</strong>{correct?lesson.why:'Check '+(lesson.compare || lesson.reading)+' and try another answer.'}</p>}
      </fieldset>
      <h3 className="text-xl">Talk together</h3><p>{lesson.discuss}</p>
      <h3 className="text-xl">Try this today</h3><p>{lesson.action}</p>
      <Link to="/bible/exodus/16/18" className="btn-quiet">Practise Exodus 16:18 from memory</Link>
      <h3 className="text-xl">A prayer you can use</h3>
      <p>Father, you know what we need. Help us trust you with tomorrow, notice who is hungry today and share what we can. Amen.</p>
      {decision && <p>At the beginning you chose “{decision}”. After this passage, what would you keep or change about your response?</p>}
      {level<3 && <button className="btn" onClick={()=>{change(level+1); document.querySelector('[aria-label="Study level"]')?.scrollIntoView({block:'center'});}}>Next · {lessons[level+1].label}</button>}
    </section>
  </article>;
}
