import { recording } from '../creation/audio';
import { Presentation } from './Presentation';
import { passages, spoken } from './encounter';
import React, { lazy, Suspense, useMemo, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Box, Film, MessagesSquare, Heart, GraduationCap, BookOpen, ChevronLeft, ChevronRight, Play, Square, Volume2 } from 'lucide-react';
import { adjacent, alternative, Book, books, Chapter, fetchBook, slug, total, url, variant } from './catalog';
import { Picker } from './Picker';

const Study=lazy(()=>import('./Study'));
const Conversation=lazy(()=>import('../manna/Conversation').then(x=>({default:x.Conversation})));
const modes=[['watch','Watch',Film],['explore','Explore',Box],['ask','Ask',MessagesSquare],['study','Study',GraduationCap],['apply','Apply',Heart]] as const;

function Reader() {
  const { book, chapter, verse } = useParams();
  const b = books.find(item=>slug(item)===book);
  const c = Number(chapter), v = Number(verse ?? 1);
  if (!b || !Number.isInteger(c) || !b.counts[c-1] || !Number.isInteger(v) || v<1 || v>total(b,c)) {
    return <div className="page max-w-2xl"><h1 className="mb-5 text-3xl">Passage unavailable</h1><Picker/></div>;
  }
  return <BookView key={b.id} b={b} c={c} v={verse?v:undefined}/>;
}
export default Reader;

function BookView({b,c,v}:{b:Book;c:number;v?:number}) {
  const [data,setData] = useState<Chapter[]>(), [failed,setFailed]=useState(false), [attempt,retry]=useState(0);
  useEffect(()=>{
    const request = new AbortController();
    fetchBook(b,request.signal).then(result=>{if (!request.signal.aborted) setData(result);})
      .catch(()=>{if (!request.signal.aborted) setFailed(true);});
    return ()=>request.abort();
  },[b,attempt]);
  if (!data) return <div className="page" role="status">{failed ? <>Could not load {b.title}. <button className="btn" onClick={()=>{setFailed(false);retry(i=>i+1);}}>Retry</button></> : 'Opening '+b.title+'…'}</div>;
  return <Reading key={c+'-'+v} b={b} c={c} v={v} data={data}/>;
}
function Reading({b,c,v,data}:{b:Book;c:number;v?:number;data:Chapter[]}) {
  const [presenting,present]=useState<number>();
  const navigate=useNavigate(), [params]=useSearchParams();
  const [playing,play]=useState<number>(), [message,notify]=useState('');
  const [practice,practise]=useState(params.get('mode')==='memory'), [covered,cover]=useState(false);
  const track=useRef<ReturnType<typeof recording>>();
  const current=useRef<SpeechSynthesisUtterance>(), timer=useRef<number>();
  const prev=adjacent(b,c,-1), next=adjacent(b,c,1), title=b.title+' '+c;
  const mode=params.get('mode'), space=mode==='watch'||mode==='explore'?mode:undefined;
  const {heading}=data[c-1];
  const entries=useMemo(()=>passages(b,c,data),[b,c,data]);
  const selection={book:b,c,entries,n:v||1};
  const go=(m:string,n:number)=>{
    stop();practise(false);present(undefined);notify('');
    navigate(url(b,c,n)+(m?'?mode='+m:''),{replace:!!mode});
  };
  const manna=b.id==='EXO' && c===16;
  const passage=(n:number)=>entries[n-1]?.text;
  const focus=playing || v;
  const stop=()=>{
    track.current?.stop();
    clearTimeout(timer.current);
    if (current.current) { current.current=undefined; window.speechSynthesis?.cancel(); }
    play(undefined);
  };
  useEffect(()=>{
    const away=()=>{if (document.hidden) stop();};
    document.addEventListener('visibilitychange',away);
    return ()=>{document.removeEventListener('visibilitychange',away);stop();track.current?.dispose();track.current=undefined;};
  },[]);
  useEffect(()=>{
    if(presenting || (mode && mode!=='memory')) return;
    const root = document.documentElement, before=root.style.scrollBehavior;
    root.style.scrollBehavior='auto';
    if (focus) document.getElementById('verse-'+focus)?.scrollIntoView({block:'center',behavior:'auto'});
    else window.scrollTo({top:0,behavior:'auto'});
    root.style.scrollBehavior=before;
  },[focus,presenting,mode]);
  useEffect(()=>()=>{stop();},[mode]);
  function read(n:number,direct=true) {
    if(b.id==='GEN' && c===1){
      if(!track.current)track.current=recording(play,notify);
      track.current.start(n);
      return;
    }
    notify('');
    const voice = window.speechSynthesis?.getVoices().find(x=>x.localService && /^en(-|_|$)/.test(x.lang));
    const failed=()=>{stop();notify('Local speech is unavailable. You can still read the passage.');};
    if (!voice || !window.SpeechSynthesisUtterance) return failed();
    // A directly chosen note is announced as such. Chapter playback skips notes.
    while(!direct && entries[n-1]?.note) n++;
    if (!entries[n-1]) { stop(); notify('End of chapter.'); return; }
    try {
      const u=new SpeechSynthesisUtterance(spoken(entries[n-1]));
      current.current=u; u.voice=voice; u.lang=voice.lang; play(n);
      u.onstart=()=>{if (current.current===u) clearTimeout(timer.current);};
      u.onend=()=>{if (current.current===u) {clearTimeout(timer.current);read(n+1,false);}};
      u.onerror=()=>{if (current.current===u) failed();};
      timer.current=window.setTimeout(()=>{if(current.current===u) failed();},8000);
      window.speechSynthesis.speak(u);
    } catch { failed(); }
  }
  const linkClass="btn-quiet px-2 text-sm";
  return <article className="page max-w-3xl">
    <Link className="inline-flex min-h-[44px] items-center gap-1 text-scroll-300" to="/bible"><ChevronLeft size={17} aria-hidden/>All books</Link>
    <h1 className="text-4xl">{title}{v?':'+v:''}</h1>
    <Suspense fallback={<p role="status">Opening passage…</p>}>
      {(presenting || space) && <Presentation entries={entries} start={presenting||selection.n} space={space} go={go} book={b.id}
        error={message} speaking={playing} listen={read} stop={stop} close={n=>{if(space) go('',n);else {stop();present(undefined);notify('');}}}/>}
      {(mode==='study' || mode==='apply') && <Study key={mode} selection={selection} apply={mode==='apply'} go={go}/>}
      {mode==='ask' && <Conversation passage={selection} initial={b.id==='EXO'?'noa':b.id==='GEN'?'joseph':b.id==='PSA'?'david':'paul'} day={1} sound={false} close={()=>go('',selection.n)}/>}
    </Suspense>
    <p className="mt-1 text-sm text-linen/75">World English Bible · Chapter {c} of {b.counts.length}</p>

    <details className="my-2 rounded-xl border border-linen/15 px-3 open:pb-3"><summary className="cursor-pointer py-3 text-scroll-300">Go to another passage</summary><Picker book={b} chapter={c} verse={v}/></details>
    {b.id==='GEN' && c===1 && <section className="my-4 rounded-2xl bg-tent p-4">
      <h2 className="text-xl">In the beginning</h2>
      <p className="mt-1 text-linen/80">Follow the six days in 3D. The scenery is imagined. Play includes a recorded synthetic reading of the World English Bible. Choose Silent for captions alone.</p>
      <div className="mt-3 flex flex-wrap gap-2"><button className="btn text-sm" onClick={()=>go('watch',v||1)}>Watch Creation</button>
      <button className={linkClass} onClick={()=>go('explore',v||1)}>Explore Creation</button></div>
    </section>}
    {manna && <section className="my-4 rounded-2xl bg-tent p-4">
      <h2 className="text-xl">Will there be enough tomorrow?</h2>
      <p className="mb-3 mt-1 text-linen/80">An imagined family faces a choice about the last handful of food. Follow the story, then see what changes before the Sabbath.</p>
      <div className="flex flex-wrap gap-2"><Link className="btn text-sm" to="/episodes/manna/watch"><Play size={16} aria-hidden/>Watch · 2:38</Link>
        <Link className={linkClass} to="/episodes/manna">Enter in 3D</Link><Link className={linkClass} to="/episodes/manna?talk=noa">Ask Noa</Link>
        <Link className={linkClass} to="/learn/manna">Study and apply</Link></div>
    </section>}
    {b.id==='EXO' && c>=25 && c<=40 && <div className="mb-3 flex flex-wrap gap-2">
      <Link to="/holy-land/tabernacle" className={linkClass}>Explore the Tabernacle</Link>
      {(c===35 || c===36) && <Link to="/episodes/enough" className={linkClass}>Visit the workshop</Link>}</div>}
    <div className="sticky top-14 z-10 border-y border-linen/15 bg-ink py-2">
      {focus && <p className="pb-1 text-sm text-scroll-300">{title}:{focus}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {playing ? <button className="btn" onClick={stop}><Square size={15} aria-hidden/>Stop · {playing}</button>
          : <button className={linkClass} onClick={()=>{practise(false);read(v||1);}}><Volume2 size={17} aria-hidden/> {v ? 'Listen from '+v : 'Listen'}</button>}
        {v ? <button className={linkClass} onClick={()=>{stop();practise(!practice);cover(false);}}>{practice?'End practice':'Memorise'}</button>
          : <button className={linkClass} onClick={()=>go('memory',focus||1)}>Memorise</button>}
        <button className={linkClass} onClick={()=>{stop();notify('');practise(false);present(focus||1);}}>{v?'Present':'Present chapter'}</button>
        {v && <Link className="ml-auto py-2 text-sm text-scroll-300" aria-label="All verses" to={url(b,c)}>All</Link>}
      </div>
      <nav aria-label="Passage activities" className="mt-2 grid grid-cols-5 gap-1">
        {modes.map(([id,label,Icon])=><button key={id} onClick={()=>go(id,focus||1)} className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-lg bg-linen/5 text-xs hover:bg-linen/15 sm:flex-row sm:gap-2 sm:text-sm">
          <Icon aria-hidden size={18} className="text-scroll-300"/>{label}</button>)}
      </nav>
      {message && <p role="status" className="pt-1 text-sm">{message}</p>}
    </div>
    <div className="mt-3 space-y-1">
    {Array.from({length:total(b,c)},(_,i)=>{
      const n=i+1, ref=title+':'+n, note=variant(ref), alt=alternative(ref);
      const active=focus===n;
      return <section key={n} id={'verse-'+n} className={'rounded-xl border-l-2 py-2 pr-2 '+(active?'border-scroll-400 bg-scroll-400/10':'border-transparent')}>
        {heading[n] && <h2 className="ml-11 py-3 text-lg text-scroll-300">{heading[n]}</h2>}
        <div className="flex items-start">
          <Link className="flex h-11 w-11 shrink-0 items-center justify-center text-sm font-bold text-scroll-300" aria-label={'Select '+ref}
            aria-current={active?'location':undefined} to={url(b,c,n)}>{n}</Link>
          <div className="min-w-0 flex-1 pt-1">
            {practice && covered && active ? <p>{entries[n-1].note?entries[n-1].label+' · ':''}Recite the verse from memory.</p> : note ? <aside><strong className="text-scroll-300">Manuscript variant</strong><p className="my-1">The main text has no words here. A reading preserved in the publisher’s note follows.</p>
              <p className="italic">{note.reading}</p><a className="inline-block py-2 text-scroll-300 underline" href={note.url}>World English Bible Updated · note {c}:{n}</a></aside>
            : alt ? <aside><strong className="text-scroll-300">Alternate numbering</strong>
              <p>The closing blessing appears at <Link className="text-scroll-300 underline" to={'/bible/romans/14/'+alt}>Romans 14:{alt}</Link> in this edition.</p>
              <p className="my-2 italic">{data[13].verses[alt-1]}</p>
              <a className="text-scroll-300 underline" href="https://ebible.org/engwebp/ROM16.htm">Publisher’s note on Romans 16:25–27</a></aside>
            : <p className="text-xl leading-relaxed" style={{fontFamily:'Georgia, serif'}}>{passage(n)}</p>}
            {active && practice && <button className="btn-quiet mt-2" onClick={()=>cover(!covered)}>{covered?'Check the words':'Hide the words'}</button>}
            {active && manna && <Link className="mt-2 inline-flex items-center gap-1 py-2 text-scroll-300" to={'/episodes/manna/watch?from='+n}><Play size={15} aria-hidden/>Watch related scene</Link>}
          </div>
        </div>
      </section>;
    })}
    </div>
    <nav aria-label="Chapter navigation" className="mt-6 flex justify-between gap-2 border-t border-linen/15 pt-5">
      {prev && <Link className={linkClass} to={prev.to}><ChevronLeft size={16} aria-hidden/>{prev.name}</Link>}
      {next && <Link className={linkClass+' ml-auto'} to={next.to}>{next.name}<ChevronRight size={16} aria-hidden/></Link>}
    </nav>
    <details className="mt-5"><summary className="cursor-pointer py-3 text-scroll-300">Discuss this chapter</summary>
      <p>Read the verses around your selection. What do you notice? What is said directly, and what are you inferring? Which question would you bring to your family or church?</p>
      <p className="mt-2">Name one response you can practise this week. If you wish, pray about it privately.</p></details>
    <Link to="/bible" className="inline-flex items-center gap-2 py-3 text-scroll-300"><BookOpen size={17} aria-hidden/>Back to the Bible</Link>
  </article>;
}
