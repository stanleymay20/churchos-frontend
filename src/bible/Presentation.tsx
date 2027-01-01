import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, X } from 'lucide-react';
import { Chapter, variant } from './catalog';

// A chapter reading for a class or family. Manual, timed and narrated
// playback are mutually exclusive. Notes never become narrated Scripture.
type Props = {
  title:string; chapter:Chapter; start:number; speaking?:number; error:string;
  listen:(verse:number)=>void; stop:()=>void; close:()=>void;
};
export function Presentation({title,chapter,start,speaking,error,listen,stop,close}:Props) {
  const box=useRef<HTMLDialogElement>(null), body=useRef<HTMLDivElement>(null);
  const [n,setN]=useState(start), [auto,run]=useState(false);
  const nextText=(step:1|-1)=>{
    let v=n+step;
    while(v>0 && v<=chapter.verses.length && !chapter.verses[v-1]) v+=step;
    return v>=1 && v<=chapter.verses.length?v:undefined;
  };
  const last=nextText(-1), next=nextText(1), text=chapter.verses[n-1];
  const note=variant(title+' '+n);
  const advance=(v?:number)=>{
    run(false);stop();if(v) setN(v);
  };
  useEffect(()=>{
    const dialog=box.current!;
    dialog.showModal();
    const hidden=()=>{if(document.hidden) run(false);};
    document.addEventListener('visibilitychange',hidden);
    return ()=>{dialog.close();document.removeEventListener('visibilitychange',hidden);};
  },[]);
  useEffect(()=>{if(speaking) setN(speaking);},[speaking]);
  useEffect(()=>{if(body.current) body.current.scrollTop=0;},[n]);
  useEffect(()=>{
    if(!auto) return;
    const wait=Math.max(4500,text.trim().split(/\s+/).length*440+1200);
    const id=setTimeout(()=>{if(next) setN(next);else run(false);},wait);
    return ()=>clearTimeout(id);
  },[auto,next,text]);
  return <dialog ref={box} aria-label="Chapter presentation" className="m-auto h-[100dvh] max-h-none w-screen max-w-none bg-ink text-linen"
    onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>{
      if(['ArrowRight','PageDown','ArrowLeft','PageUp'].includes(e.key)) {
        e.preventDefault();advance(e.key==='ArrowRight'||e.key==='PageDown'?next:last);
      }
    }}>
    <div className="mx-auto flex h-full max-w-6xl flex-col gap-3 p-5 sm:p-8" style={{paddingBottom:'max(1.25rem, env(safe-area-inset-bottom))'}}>
      <header className="flex items-center justify-between gap-2"><h2 className="text-xl text-scroll-300 sm:text-3xl">{title}:{n}</h2>
        <button className="btn-quiet px-3" aria-label="End presentation" onClick={close}><X size={20}/></button></header>
      <div ref={body} className="flex min-h-0 flex-1 flex-col overflow-y-auto" aria-live="polite">
        <div className="my-auto py-3 text-center">
          {chapter.heading[n] && <p className="mb-4 text-lg text-scroll-300">{chapter.heading[n]}</p>}
          {note && <p className="mb-3 text-scroll-300">Alternate manuscript reading · World English Bible Updated footnote</p>}
          <p style={{fontFamily:'Georgia, serif',fontSize:'clamp(1.6rem, min(5vw,7vh), 4.5rem)',lineHeight:1.35}}>{text || note?.reading}</p>
        </div>
      </div>
      {error && <p role="status" className="text-center text-sm">{error}</p>}
      <p className="text-center text-sm text-linen/80">World English Bible · Main text playback</p>
      <div className="h-1 overflow-hidden rounded-full bg-linen/15"><div className="h-full bg-scroll-400" style={{width:100*n/chapter.verses.length+'%'}}/></div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button className="btn-quiet px-2.5" aria-label="Previous verse" disabled={!last} onClick={()=>advance(last)}><ChevronLeft size={20}/></button>
        {speaking || auto ? <button className="btn" onClick={()=>advance()}><Pause size={17}/>Pause</button> :
          <><button className="btn px-3" disabled={!next || !text} onClick={()=>run(true)}><Play size={16}/>Auto</button>
          <button className="btn-quiet px-3" disabled={!text} onClick={()=>listen(n)}><Volume2 size={16}/>Listen</button></>}
        <button className="btn-quiet px-2.5" aria-label="Next verse" disabled={!next} onClick={()=>advance(next)}><ChevronRight size={20}/></button>
      </div>
    </div>
  </dialog>;
}
