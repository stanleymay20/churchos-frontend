import { duration as cueLength } from '../creation/audio';
import { beat, beats } from '../creation/chapter';
import { Link } from 'react-router';
import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Pause, Play, Plus, Volume2, X } from 'lucide-react';
import type { Passage } from './encounter';
import type { Route } from './Study';
import type { Kind, terrace } from './world';

type Props = {
  entries:Passage[]; start:number; speaking?:number; error:string; book:string;
  space?:'watch'|'explore'; go:Route;
  listen:(verse:number)=>void; stop:()=>void; close:(n:number)=>void;
};
export function Presentation({entries,start,speaking,error,listen,stop,close,space,go,book}:Props) {
  const box=useRef<HTMLDialogElement>(null), body=useRef<HTMLDivElement>(null);
  const host=useRef<HTMLDivElement>(null);
  const [world,load]=useState<ReturnType<typeof terrace>>(), [notice,say]=useState('');
  const [support,offer]=useState<Kind[]>([]), [xr,session]=useState('');
  const [overflow,more]=useState(false);
  const [n,setN]=useState(start), [auto,run]=useState(false);
  const p=entries[n-1], last=n>1?n-1:undefined, next=n<entries.length?n+1:undefined;
  const timed=entries.slice(n).find(a=>!a.note)?.n;
  const advance=(v?:number)=>{
    run(false);stop();if(v) setN(v);
  };
  const genesis=entries[0].ref==='Genesis 1:1';
  const cut=genesis && space?beat(n):undefined;
  const walk=space==='explore', spatial=!!space;
  useEffect(()=>{
    const dialog=box.current!;
    dialog.showModal();
    const hidden=()=>{if(document.hidden) run(false);};
    document.addEventListener('visibilitychange',hidden);
    return ()=>{dialog.close();document.removeEventListener('visibilitychange',hidden);};
  },[]);
  useEffect(()=>{
    if(!spatial) return;
    let disposed=false, active:ReturnType<typeof terrace>|undefined;
    import('./world').then(({terrace})=>{
      if(disposed || !host.current) return;
      active=terrace(host.current,book,d=>setN(i=>Math.max(1,Math.min(i+d,entries.length))),()=>session(''),genesis);
      load(active);
      (['immersive-vr','immersive-ar'] as Kind[]).forEach(kind=>{
        navigator.xr?.isSessionSupported(kind).then(ok=>{if(ok && !disposed) offer(list=>[...list,kind]);}).catch(()=>{});
      });
    }).catch(()=>{if(!disposed) say('3D unavailable. Continue with the text or narration.');});
    return ()=>{disposed=true;active?.dispose();};
  },[spatial,book,entries.length,genesis]);
  useEffect(()=>{if(speaking) setN(speaking);},[speaking]);
  useEffect(()=>{world?.update(p,walk,auto||!!speaking,!next);},[world,p,walk,auto,speaking,next]);
  useEffect(()=>{
    const node=body.current!;
    node.scrollTop=0;
    const measure=()=>more(node.scrollHeight>node.clientHeight+1);
    const observer=new ResizeObserver(measure);
    observer.observe(node);observer.observe(node.firstElementChild!);
    return ()=>observer.disconnect();
  },[n]);
  // Step by full lines so a long caption remains readable even with
  // reduced motion. A touch or wheel takes over until the next verse.
  useEffect(()=>{
    if(!overflow || !(auto || speaking)) return;
    const node=body.current!, line=parseFloat(getComputedStyle(node.querySelector('p:last-child')!).lineHeight);
    const height=Math.max(line,Math.floor(node.clientHeight/line-1)*line);
    const pages=1+Math.ceil((node.scrollHeight-node.clientHeight)/height);
    const duration=genesis && speaking ? cueLength(n) : Math.max(4500,p.text.trim().split(/\s+/).length*(auto?440:345)+1200);
    let page=0;
    node.scrollTop=0;
    const id=window.setInterval(()=>{
      node.scrollTop=++page*height;
      if(page>=pages-1) clearInterval(id);
    },duration/pages);
    const cancel=()=>clearInterval(id);
    node.addEventListener('pointerdown',cancel);node.addEventListener('wheel',cancel);
    return ()=>{cancel();node.removeEventListener('pointerdown',cancel);node.removeEventListener('wheel',cancel);};
  },[overflow,auto,speaking,p,genesis,n]);
  useEffect(()=>{
    if(!auto) return;
    const wait=Math.max(4500,p.text.trim().split(/\s+/).length*440+1200);
    const id=setTimeout(()=>{if(timed) setN(timed);else run(false);},wait);
    return ()=>clearTimeout(id);
  },[auto,timed,p]);
  const enter=async(kind:Kind)=>{
    advance();say('');session(kind);
    try {await world!.begin(kind);} catch {session('');say('Could not start the headset session. Try again or stay here.');}
  };
  return <dialog ref={box} aria-label={space?'3D Scripture reading':'Chapter presentation'} className="m-auto h-[100dvh] max-h-none w-screen max-w-none overscroll-contain bg-ink text-linen"
    onCancel={e=>{e.preventDefault();close(n);}} onKeyDown={e=>{
      if(e.target instanceof HTMLSelectElement) return;
      if(['ArrowRight','PageDown','ArrowLeft','PageUp'].includes(e.key)) {
        e.preventDefault();advance(e.key==='ArrowRight'||e.key==='PageDown'?next:last);
      }
    }}>
    <div className={'mx-auto flex h-full max-w-6xl flex-col '+(space?'gap-2 px-3 pt-2':'gap-3 p-5 sm:p-8')} style={{paddingBottom:'max(.75rem, env(safe-area-inset-bottom))'}}>
      <header className="flex items-center justify-between gap-2"><div><h2 className="text-xl text-scroll-300 sm:text-3xl">{p.ref}</h2>
        {space && <p className="text-xs">{genesis?'Artistic scene · Synthetic narration':'3D Scripture reading · Artistic setting'}</p>}</div>
        <button className="btn-quiet px-3" aria-label={space?'Exit reading':'End presentation'} onClick={()=>close(n)}><X size={20}/></button></header>
      {cut && <div className="flex items-center justify-between gap-2 text-sm">
        <select className="field min-w-0 flex-1 py-1 text-sm" aria-label="Creation sequence" value={cut.from} onChange={e=>advance(+e.target.value)}>
          {beats.map(b=><option key={b.from} value={b.from}>{b.from}–{b.to} · {b.title}</option>)}
        </select>
        <span className="shrink-0 tabular-nums">{n} / 31</span>
      </div>}
      {space && <div className="relative min-h-[150px] flex-1 overflow-hidden rounded-xl bg-tent">
        <div ref={host} className="absolute inset-0" aria-hidden/>
        {!world && <span className="absolute left-3 top-3 text-sm" role="status">{notice||(genesis?'Opening Creation…':'Opening the terrace…')}</span>}
        {world && walk && <>
          <div className="absolute left-2 top-2 flex gap-1">{support.map(kind=><button key={kind} className="btn-quiet bg-ink/90 px-3" disabled={!!xr} onClick={()=>enter(kind)}>{kind==='immersive-vr'?'Enter VR':'AR / MR'}</button>)}</div>
          <div className="absolute bottom-2 right-2 flex gap-1 rounded-xl bg-ink/90">
            <button className="btn-quiet px-3" aria-label="Move closer" onClick={()=>world.zoom(-.55)}><Plus size={16}/></button>
            <button className="btn-quiet px-2 text-sm" onClick={world.home}>Reset view</button>
            <button className="btn-quiet px-3" aria-label="Move away" onClick={()=>world.zoom(.55)}><Minus size={16}/></button>
          </div></>}
      </div>}
      {walk && world && <p className="text-center text-xs text-linen/75">{notice || (xr?'In headset · Select to advance, squeeze to go back':'Drag to look around · Use + and − to move')}</p>}
      <div ref={body} tabIndex={0} role="region" aria-label="Passage text" className={'flex flex-col overflow-y-auto '+(space && (world || !notice)?'max-h-[33dvh] min-h-[62px] shrink-0':'min-h-[80px] flex-1')} aria-live="polite">
        <div className="my-auto text-center">
          {p.heading && <p className="mb-1 text-scroll-300">{p.heading}</p>}
          {p.note && <p className="mb-1 text-scroll-300">{p.label}</p>}
          <p style={{fontFamily:'Georgia, serif',fontSize:space?'clamp(1.16rem, 3.3vh, 2rem)':'clamp(1.6rem, min(5vw,7vh), 4.5rem)',lineHeight:1.35}}>{p.text}</p>
        </div>
      </div>
      {space && <p className="text-center text-xs text-linen/75">{!p.note && 'World English Bible'}{overflow && ' · Scroll for full verse'}</p>}
      {error && <p role="status" className="text-center text-sm">{error}</p>}
      {!space && <p className="text-center text-sm text-linen/80">World English Bible · Automatic playback skips edition notes</p>}
      {cut ? <input className="h-5 w-full shrink-0 accent-scroll-400" type="range" min={1} max={31} value={n} aria-label="Go to verse" onChange={e=>advance(+e.target.value)} onKeyDown={e=>e.stopPropagation()}/> : <div className="h-1 shrink-0 overflow-hidden rounded-full bg-linen/15"><div className="h-full bg-scroll-400" style={{width:100*n/entries.length+'%'}}/></div>}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button className="btn-quiet px-2.5" aria-label="Previous verse" disabled={!last} onClick={()=>advance(last)}><ChevronLeft size={20}/></button>
        {speaking || auto ? <button className="btn" onClick={()=>advance()}><Pause size={17}/>Pause</button> :
          <>{!walk && (timed ? <button className="btn px-3" onClick={()=>cut?listen(n):run(true)}><Play size={16}/>{space?'Play':'Auto'}</button> : <button className="btn px-3" onClick={()=>advance(1)}>Restart</button>)}
          {cut && !walk && timed ? <button className="btn-quiet px-3" onClick={()=>run(true)}>Silent</button> :
          <button className="btn-quiet px-3" onClick={()=>listen(n)}><Volume2 size={16}/>Listen</button>}</>}
        <button className="btn-quiet px-2.5" aria-label="Next verse" disabled={!next} onClick={()=>advance(next)}><ChevronRight size={20}/></button>
      </div>
      {cut && n===31 && <Link className="text-center text-sm text-scroll-300 underline" to="/bible/genesis/2/1">Continue to the seventh day · Genesis 2</Link>}
      {space && <div className="flex justify-center gap-1">{[walk?'watch':'explore','ask','study','apply'].map(m=>
        <button key={m} className="min-h-[44px] px-3 text-sm capitalize text-scroll-300" onClick={()=>{advance();go(m,n);}}>{m}</button>)}</div>}
    </div>
  </dialog>;
}
