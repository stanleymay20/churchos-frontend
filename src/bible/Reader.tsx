import { Presentation } from './Presentation';
import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { BookOpen, ChevronLeft, ChevronRight, Play, Square, Volume2 } from 'lucide-react';
import { adjacent, alternative, Book, books, Chapter, fetchBook, slug, total, url, variant } from './catalog';
import { Picker } from './Picker';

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
  const [presenting,present]=useState(false);
  const [playing,play]=useState<number>(), [message,notify]=useState('');
  const [practice,practise]=useState(false), [covered,cover]=useState(false);
  const current=useRef<SpeechSynthesisUtterance>(), timer=useRef<number>();
  const prev=adjacent(b,c,-1), next=adjacent(b,c,1), title=b.title+' '+c;
  const {heading,verses}=data[c-1];
  const manna=b.id==='EXO' && c===16;
  const passage=(n:number)=>verses[n-1];
  const focus=playing || v;
  const stop=()=>{
    clearTimeout(timer.current);
    if (current.current) { current.current=undefined; window.speechSynthesis?.cancel(); }
    play(undefined);
  };
  useEffect(()=>{
    const away=()=>{if (document.hidden) stop();};
    document.addEventListener('visibilitychange',away);
    return ()=>{document.removeEventListener('visibilitychange',away);stop();};
  },[]);
  useEffect(()=>{
    if(presenting) return;
    const root = document.documentElement, before=root.style.scrollBehavior;
    root.style.scrollBehavior='auto';
    if (focus) document.getElementById('verse-'+focus)?.scrollIntoView({block:'center',behavior:'auto'});
    else window.scrollTo({top:0,behavior:'auto'});
    root.style.scrollBehavior=before;
  },[focus,presenting]);
  function read(n:number) {
    notify('');
    const voice = window.speechSynthesis?.getVoices().find(x=>x.localService && /^en(-|_|$)/.test(x.lang));
    const failed=()=>{stop();notify('Local speech is unavailable. You can still read the passage.');};
    if (!voice || !window.SpeechSynthesisUtterance) return failed();
    // Read the main text only. Editorial notes and alternative readings stay separate.
    while (n<=verses.length && !passage(n)) n++;
    if (n>verses.length) { stop(); notify('End of chapter.'); return; }
    try {
      const u=new SpeechSynthesisUtterance(passage(n));
      current.current=u; u.voice=voice; u.lang=voice.lang; play(n);
      u.onstart=()=>{if (current.current===u) clearTimeout(timer.current);};
      u.onend=()=>{if (current.current===u) {clearTimeout(timer.current);read(n+1);}};
      u.onerror=()=>{if (current.current===u) failed();};
      timer.current=window.setTimeout(()=>{if(current.current===u) failed();},8000);
      window.speechSynthesis.speak(u);
    } catch { failed(); }
  }
  const linkClass="btn-quiet px-2 text-sm";
  return <article className="page max-w-3xl">
    <Link className="inline-flex min-h-[44px] items-center gap-1 text-scroll-300" to="/bible"><ChevronLeft size={17} aria-hidden/>All books</Link>
    <h1 className="text-4xl">{title}{v?':'+v:''}</h1>
    {presenting && <Presentation title={title} chapter={data[c-1]} start={v && v<=verses.length && !(b.id==='ROM' && c===16 && v>=25)?v:1}
      error={message} speaking={playing} listen={read} stop={stop} close={()=>{stop();present(false);notify('');}}/>}
    <p className="mt-1 text-sm text-linen/75">World English Bible · Chapter {c} of {b.counts.length}</p>
    {(!v || !passage(v)) && <button className="btn-quiet my-2" onClick={()=>{stop();notify('');practise(false);present(true);}}>Present chapter</button>}
    <details className="my-2 rounded-xl border border-linen/15 px-3 open:pb-3"><summary className="cursor-pointer py-3 text-scroll-300">Go to another passage</summary><Picker book={b} chapter={c} verse={v}/></details>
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
          : <button className={linkClass} onClick={()=>{practise(false);read(v && passage(v) ? v : 1);}}><Volume2 size={17} aria-hidden/> {v && passage(v) ? 'Listen from '+v : 'Listen'}</button>}
        {v && passage(v) ? <button className={linkClass} onClick={()=>{stop();practise(!practice);cover(false);}}>{practice?'End practice':'Memorise'}</button>
          : <span className="text-sm text-linen/75">{v?'Edition note':'Tap a verse number'}</span>}
        {v && passage(v) && <button className={linkClass} onClick={()=>{stop();notify('');practise(false);present(true);}}>Present</button>}
        {v && <Link className="ml-auto py-2 text-sm text-scroll-300" aria-label="All verses" to={url(b,c)}>All</Link>}
      </div>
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
            {note ? <aside><strong className="text-scroll-300">Manuscript variant</strong><p className="my-1">The main text has no words here. A reading preserved in the publisher’s note follows.</p>
              <p className="italic">{note.reading}</p><a className="inline-block py-2 text-scroll-300 underline" href={note.url}>World English Bible Updated · note {c}:{n}</a></aside>
            : alt ? <aside><strong className="text-scroll-300">Alternate numbering</strong>
              <p>The closing blessing appears at <Link className="text-scroll-300 underline" to={'/bible/romans/14/'+alt}>Romans 14:{alt}</Link> in this edition.</p>
              <p className="my-2 italic">{data[13].verses[alt-1]}</p>
              <a className="text-scroll-300 underline" href="https://ebible.org/engwebp/ROM16.htm">Publisher’s note on Romans 16:25–27</a></aside>
            : <p className="text-xl leading-relaxed" style={{fontFamily:'Georgia, serif'}}>{practice && covered && active?'Recite the verse from memory.':passage(n)}</p>}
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
