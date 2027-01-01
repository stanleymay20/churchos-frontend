import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, BookOpen } from 'lucide-react';
import { books, Book, resolve, total, url } from './catalog';
export function Picker({book=books[0], chapter=1, verse}: {book?:Book;chapter?:number;verse?:number}) {
  const [b,setBook]=useState(book), [c,setChapter]=useState(chapter), [v,setVerse]=useState(verse||0);
  const [q,setQ]=useState(''), [invalid,setInvalid]=useState(false);
  const go=useNavigate();
  return <form className="space-y-3" onSubmit={e=>{
    e.preventDefault();
    const path=q.trim()?resolve(q):url(b,c,v);
    if (!path) { setInvalid(true); return; }
    go(path);
  }}>
    <div className="flex items-center gap-2">
      <input className="field min-w-0" value={q} aria-label="Find a passage" placeholder="Try John 3:16" onChange={e=>{setQ(e.target.value); setInvalid(false);}}/>
      <button className="btn" type="submit">Open <ArrowRight size={17} aria-hidden/></button>
    </div>
    {invalid && <p role="alert">Check the book name and numbers, or choose from the lists below.</p>}
    {!q.trim() && <div className="grid gap-2" style={{gridTemplateColumns:'minmax(0,2fr) minmax(0,1fr) minmax(0,1fr)'}}>
      <label className="text-sm">Book<select className="field mt-1 px-2" value={b.title} onChange={e=>{setBook(books[e.target.selectedIndex]);setChapter(1); setVerse(0);}}>
        {[books.slice(0,39),books.slice(39)].map((group,i)=><optgroup key={i} label={i?'New Testament':'Old Testament'}>{group.map(x=><option key={x.id}>{x.title}</option>)}</optgroup>)}
      </select></label>
      <label className="text-sm">Chapter<select className="field mt-1 px-2" value={c} onChange={e=>{setChapter(+e.target.value);setVerse(0);}}>{b.counts.map((_,i)=><option key={i}>{i+1}</option>)}</select></label>
      <label className="text-sm">Verse<select className="field mt-1 px-2" value={v} onChange={e=>setVerse(+e.target.value)}><option value={0}>All</option>{Array.from({length:total(b,c)},(_,i)=><option key={i}>{i+1}</option>)}</select></label>
    </div>}
  </form>;
}
export function Library() {
  return <section className="card mt-5 max-w-3xl">
    <h2 className="flex items-center gap-2 text-2xl"><BookOpen size={23} className="text-scroll-300" aria-hidden/> Read the Bible</h2>
    <p className="mb-4 mt-1 text-sm text-linen/80">World English Bible · 66 books · 1,189 chapters</p>
    <Picker/>
    <p className="mt-3 text-sm text-linen/80">Open any passage to watch a 3D reading, explore, ask questions, study or practise a verse. Selected stories also have films and historical scenes.</p>
    <div className="mt-4 flex flex-wrap gap-2"><Link className="btn-quiet" to="/bible/genesis/1">Genesis 1</Link>
      <Link className="btn-quiet" to="/bible/exodus/16">Exodus 16</Link><Link className="btn-quiet" to="/bible/revelation/22">Revelation 22</Link></div>
    <details className="mt-2"><summary className="cursor-pointer py-3 text-scroll-300">Browse all 66 books</summary>
      {['Old Testament','New Testament'].map((testament,i)=><div key={testament}><h3 className="my-3 text-xl">{testament}</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(i?books.slice(39):books.slice(0,39)).map(b=>
          <Link className="flex min-h-[44px] items-center justify-between gap-1 rounded-lg bg-linen/5 px-2 text-sm hover:bg-linen/10" key={b.id} to={url(b,1)}>{b.title}<span className="text-scroll-300">{b.counts.length}</span></Link>)}</div></div>)}
    </details>
  </section>;
}
