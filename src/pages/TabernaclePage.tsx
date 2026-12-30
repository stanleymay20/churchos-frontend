import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Minus, Plus, Presentation, RotateCw, Volume2, VolumeX, X } from 'lucide-react';
import { FloorPlan } from '../components/FloorPlan';
import { Scripture } from '../components/Scripture';
import { passage, TRANSLATION } from '../data/scripture';
import { tabernacle as lesson } from '../learning/tabernacle';
import type { Engine } from '../xr/engine';

const BASIS = { scripture: 'Stated in Exodus', inference: 'Inferred', artistic: 'Artist’s choice' };
const STOP_LINE: Record<string, string> = { gate: 'gate', altar: 'offerings', basin: 'priests', lampstand: 'makers', table: 'priests', incense: 'atonement', ark: 'jesus' };
type Tab = 'read' | 'basis' | 'guide';
declare global { interface Window { __churchos?: Engine } }

/** Large slides for a projector: one passage at a time, moved by arrow keys or a clicker. */
const Slide: React.FC<{ reference: string }> = ({ reference }) => {
  const verses = passage(reference), long = verses.map(v => v.text).join(' ').length;
  return (
    <figure className="max-w-6xl">
      <blockquote className="leading-snug" style={{ fontSize: long > 700 ? 'clamp(1rem,1.9vw,2.1rem)' : long > 320 ? 'clamp(1.1rem,2.5vw,3rem)' : 'clamp(1.3rem,3.4vw,4.2rem)' }}>
        {verses.map(v => <span key={v.verse}>{v.text} </span>)}
      </blockquote>
      <figcaption className="mt-4 text-linen/80" style={{ fontSize: 'clamp(1rem,1.5vw,1.8rem)' }}>{reference}, {TRANSLATION}</figcaption>
    </figure>
  );
};

const TabernaclePage: React.FC = () => {
  const host = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), overlay = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null), step = useRef<(by: number) => void>(() => undefined), say = useRef<() => void>(() => undefined);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [why, setWhy] = useState('');
  const [support, setSupport] = useState({ vr: false, ar: false });
  const [session, setSession] = useState<'none' | 'vr' | 'ar'>('none');
  const [tab, setTab] = useState<Tab>('read');
  const [line, setLine] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [open, setOpen] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 900);
  const [sound, setSound] = useState(false);
  const [roofOpen, setRoofOpen] = useState(false);
  const [note, setNote] = useState('');
  const [phoneModel, setPhoneModel] = useState('');
  const [present, setPresent] = useState(false);
  const [slide, setSlide] = useState(-1); // -1 shows the scene, 0 and up a passage
  const [blank, setBlank] = useState(false);
  const [arSize, setArSize] = useState(0.02);
  const station = lesson.stations[index], active = lesson.guide.find(g => g.id === line);
  const phoneAR = typeof document !== 'undefined' && Boolean(document.createElement('a').relList?.supports?.('ar'));

  useEffect(() => {
    let live = true;
    import('../xr/engine').then(async ({ createEngine }) => {
      if (!live || !host.current) return;
      const made = await createEngine(host.current, {
        stations: lesson.stations, fullQuality: new URLSearchParams(window.location.search).get('quality') === 'full', reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        onStation: id => { const i = lesson.stations.findIndex(s => s.id === id); setIndex(i); setRoofOpen(Boolean(lesson.stations[i].openRoof)); },
        onGuide: () => { setTab('guide'); setOpen(true); engine.current?.approachGuide(); }, onSay: () => say.current(), onStep: by => step.current(by), onSession: setSession, onMove: () => undefined,
      });
      if (!live) { made.dispose(); return; }
      engine.current = made; window.__churchos = made; setStatus('ready');
    }).catch(e => {
      if (!live) return;
      setWhy(e instanceof Error && e.message === 'no-graphics' ? 'This browser has 3D graphics turned off or does not support them.' : 'Part of the scene did not download. Check your connection and reload the page.'); setStatus('failed');
    });
    navigator.xr?.isSessionSupported('immersive-vr').then(vr => live && setSupport(s => ({ ...s, vr }))).catch(() => undefined);
    navigator.xr?.isSessionSupported('immersive-ar').then(ar => live && setSupport(s => ({ ...s, ar }))).catch(() => undefined);
    return () => { live = false; engine.current?.dispose(); engine.current = null; delete window.__churchos; };
  }, []);
  useEffect(() => () => { if (phoneModel) URL.revokeObjectURL(phoneModel); }, [phoneModel]);

  useEffect(() => {
    const fit = () => {
      const wide = window.innerWidth >= 768, shown = open && !present;
      engine.current?.setInset(shown && wide ? 380 : 0, shown && !wide ? window.innerHeight * 0.58 : 0);
    };
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit);
  }, [open, present, status]);

  const go = useCallback((i: number) => {
    const next = Math.max(0, Math.min(lesson.stations.length - 1, i));
    engine.current?.quiet(); setSpeaking(false); setLine(null); setIndex(next); setSlide(-1); engine.current?.goTo(lesson.stations[next]);
  }, []);
  const speak = async (id: string) => {
    setLine(id); setTab('guide'); setSpeaking(true);
    if (!sound) { setSound(true); engine.current?.setSound(true); }
    await engine.current?.speak(id); setSpeaking(false);
  };
  const stop = () => { engine.current?.quiet(); setSpeaking(false); };
  step.current = by => go(index + by); say.current = () => { speak(STOP_LINE[station.id]); };

  useEffect(() => {
    if (!present) return undefined;
    const key = (e: KeyboardEvent) => {
      const on = ['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key), back = ['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key);
      if (e.key === 'Escape') { setPresent(false); setBlank(false); setSlide(-1); return; }
      if (e.key.toLowerCase() === 'b' || e.key === '.') { setBlank(b => !b); return; }
      if (!on && !back) return;
      e.preventDefault(); setBlank(false);
      const last = station.passages.length - 1;
      if (on) { if (slide < last) setSlide(slide + 1); else if (index < lesson.stations.length - 1) go(index + 1); }
      else if (slide > -1) setSlide(slide - 1); else if (index > 0) go(index - 1);
    };
    window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true);
  }, [present, slide, index, station, go]);
  const startPresenting = () => { setPresent(true); setSlide(-1); stage.current?.requestFullscreen?.().catch(() => undefined); };
  const stopPresenting = () => { setPresent(false); setSlide(-1); setBlank(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined); };

  const start = async (kind: 'vr' | 'ar') => {
    setNote('');
    try {
      if (kind === 'vr') { engine.current?.setSound(true); setSound(true); await engine.current?.enterVR(); } else if (overlay.current) await engine.current?.enterAR(overlay.current);
    } catch { setNote(kind === 'vr' ? 'The headset session could not start. Check the headset is connected and allowed.' : 'AR could not start. Allow camera access and try again.'); }
  };
  const preparePhone = async () => {
    setNote('Preparing the model…');
    try { const blob = await engine.current?.exportForPhone(); if (blob) { setPhoneModel(URL.createObjectURL(blob)); setNote(''); } } catch { setNote('The model could not be prepared on this phone.'); }
  };
  const adjust = (change: { rotate?: number; scale?: number }) => setArSize(engine.current?.adjustAR(change) || 0.02);

  const tabs: [Tab, string][] = [['read', 'Read'], ['basis', 'Based on'], ['guide', 'Ask the guide']];
  const study = (
    <>
      <div role="tablist" aria-label="Study panel" className="flex gap-1 border-b border-linen/15 px-2">
        {tabs.map(([id, label]) => <button key={id} type="button" role="tab" id={`tab-${id}`} aria-controls="study" aria-selected={tab === id} onClick={() => setTab(id)}
          className={`min-h-[44px] flex-1 border-b-2 px-2 text-sm font-semibold ${tab === id ? 'border-scroll-400 text-scroll-300' : 'border-transparent text-linen/80'}`}>{label}</button>)}
      </div>
      <div role="tabpanel" id="study" aria-labelledby={`tab-${tab}`} tabIndex={0} className="min-h-0 flex-1 overflow-y-auto p-4">
        {tab === 'read' && <><h1 className="text-xl">{station.name}</h1><p className="mt-2 text-linen/90">{station.summary}</p>{station.passages.map(p => <Scripture key={p} reference={p} />)}
          {index === lesson.stations.length - 1 ? <Link className="btn mt-2 w-full" to="/learn/tabernacle#check">Check what you know</Link> : <Link className="btn-quiet mt-2 w-full" to="/learn/tabernacle">Open the full lesson</Link>}</>}
        {tab === 'basis' && <><h1 className="text-xl">What this is based on</h1><dl className="mt-3 space-y-4">{station.basis.map(b => <div key={b.what}><dt>{b.what}</dt><dd className="mt-1 text-sm"><span className="text-scroll-300">{BASIS[b.kind]}.</span> <span className="text-linen/80">{b.source}</span></dd></div>)}</dl></>}
        {tab === 'guide' && <><h1 className="text-xl">A helper in the camp</h1><p className="mt-1 text-sm text-linen/80">An invented character with written answers and a computer-made voice. Not a person from the Bible, and not a live AI.</p>
          <div aria-live="polite">{active && <div className="mt-4 rounded-xl bg-linen/10 p-3"><p className="font-semibold">{active.question}</p><p className="mt-1">{active.reply}</p>
            {speaking ? <button type="button" className="btn-quiet mt-3" onClick={stop}>Stop</button> : <button type="button" className="btn-quiet mt-3" onClick={() => speak(active.id)}>Hear it again</button>}
            {active.references.map(r => <Scripture key={r} reference={r} />)}</div>}</div>
          <div className="mt-4 flex flex-col gap-2">{lesson.guide.filter(g => g.id !== line).map(g => <button type="button" key={g.id} className="btn-quiet justify-start text-left" onClick={() => { engine.current?.approachGuide(); speak(g.id); }}>{g.question}</button>)}</div></>}
      </div>
    </>
  );

  if (status === 'failed') return (
    <div className="page"><h1 className="text-2xl">The 3D scene could not open here</h1><p className="mt-2">{why} Every stop and passage is below, and in <Link className="underline" to="/learn/tabernacle">the lesson</Link>.</p>
      {lesson.stations.map(s => <section key={s.id} className="mt-8 max-w-3xl"><h2 className="text-xl">{s.name}</h2><p className="mt-1">{s.summary}</p>{s.passages.map(p => <Scripture key={p} reference={p} />)}</section>)}</div>
  );
  const ready = status === 'ready';
  return (
    <div ref={stage} data-status={status} className="fixed inset-0 z-50 overflow-hidden bg-ink">
      <div ref={host} tabIndex={0} role="application" aria-label="3D tabernacle scene. Walk with the arrow keys or W A S D, or use the floor plan and the Next stop button." className="absolute inset-0" />
      {!ready && <div className="absolute inset-0 grid place-items-center p-6 text-center" role="status">Setting up the camp…</div>}

      {ready && !present && <>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <Link to="/holy-land" aria-label="Leave the scene" className="hud pointer-events-auto grid h-11 w-11 shrink-0 place-items-center"><ArrowLeft className="h-5 w-5" aria-hidden /></Link>
          <p className="hud px-3 py-2 text-center text-xs sm:text-sm">Reconstruction for study. Drag to look, tap to walk or touch things.</p>
          <div className="pointer-events-auto flex shrink-0 gap-2">
            <button type="button" className="hud grid h-11 w-11 shrink-0 place-items-center" aria-label={sound ? 'Turn sound off' : 'Turn sound on'} onClick={() => { engine.current?.setSound(!sound); if (sound) setSpeaking(false); setSound(!sound); }}>{sound ? <Volume2 className="h-5 w-5" aria-hidden /> : <VolumeX className="h-5 w-5" aria-hidden />}</button>
            <button type="button" className="hud grid h-11 w-11 shrink-0 place-items-center" aria-label="Present to a room" onClick={startPresenting}><Presentation className="h-5 w-5" aria-hidden /></button>
          </div>
        </div>

        <div className="absolute bottom-3 left-3 hidden w-72 md:block"><div className="hud p-3"><FloorPlan stations={lesson.stations} current={index} onPick={go} /></div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="hud min-h-[44px] px-3 text-sm font-semibold" aria-pressed={roofOpen} onClick={() => { engine.current?.setRoof(!roofOpen); setRoofOpen(!roofOpen); }}>{roofOpen ? 'Cover the tent' : 'Lift the coverings'}</button>
            {support.vr && <button type="button" className="hud min-h-[44px] px-3 text-sm font-semibold" onClick={() => start('vr')}>Enter VR</button>}
            {support.ar && <button type="button" className="hud min-h-[44px] px-3 text-sm font-semibold" onClick={() => start('ar')}>Place in your room (AR)</button>}
          </div></div>

        <aside aria-label="Study" className={`hud absolute flex flex-col overflow-hidden inset-x-0 bottom-0 rounded-b-none md:inset-x-auto md:bottom-3 md:right-3 md:w-[23rem] md:rounded-2xl ${open ? 'h-[58%] md:h-auto md:top-[4.5rem]' : ''}`}>
          <div className="flex items-center gap-2 p-2">
            <button type="button" className="btn-quiet px-3" disabled={index === 0} onClick={() => go(index - 1)} aria-label="Previous stop"><ChevronLeft aria-hidden /></button>
            <button type="button" className="flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1 text-center" aria-expanded={open} onClick={() => setOpen(!open)}>
              <span className="min-w-0"><span className="block truncate font-scroll text-sm" aria-live="polite">{station.name}</span><span className="block text-xs text-linen/80">Stop {index + 1} of {lesson.stations.length}</span></span>{open ? <ChevronDown className="h-4 w-4 shrink-0" aria-hidden /> : <ChevronUp className="h-4 w-4 shrink-0" aria-hidden />}
            </button>
            <button type="button" className="btn px-3" disabled={index === lesson.stations.length - 1} onClick={() => go(index + 1)} aria-label="Next stop"><ChevronRight aria-hidden /></button>
          </div>
          {open && <>{study}
            <div className="flex flex-wrap gap-2 border-t border-linen/15 p-2 md:hidden">
              <button type="button" className="btn-quiet flex-1 text-sm" aria-pressed={roofOpen} onClick={() => { engine.current?.setRoof(!roofOpen); setRoofOpen(!roofOpen); }}>{roofOpen ? 'Cover the tent' : 'Lift the coverings'}</button>
              {support.vr && <button type="button" className="btn-quiet flex-1 text-sm" onClick={() => start('vr')}>Enter VR</button>}
              {support.ar && <button type="button" className="btn-quiet flex-1 text-sm" onClick={() => start('ar')}>Place in your room (AR)</button>}
              {!support.ar && phoneAR && !phoneModel && <button type="button" className="btn-quiet flex-1 text-sm" onClick={preparePhone}>Prepare iPhone AR</button>}
              {/* Quick Look needs an image as the link's only child */}
              {phoneModel && <a rel="ar" href={phoneModel} className="btn-quiet p-1"><img src="/tabernacle.jpg" alt="Open the tabernacle in AR" className="h-11 rounded-lg" /></a>}
            </div></>}
        </aside>
        {note && <p role="status" className="hud absolute left-1/2 top-20 -translate-x-1/2 px-4 py-2 text-scroll-300">{note}</p>}
      </>}

      {ready && present && <div className={`absolute inset-0 ${slide >= 0 ? 'bg-ink/85' : ''}`}>
        {blank ? <div className="absolute inset-0 bg-black" /> : slide >= 0
          ? <div className="grid h-full place-items-center p-[5vw]"><Slide reference={station.passages[slide]} /></div>
          : <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink to-transparent p-[4vw] pt-[10vw]"><p className="font-scroll" style={{ fontSize: 'clamp(1.6rem,4.4vw,5rem)' }}>{station.name}</p><p className="mt-2 max-w-5xl" style={{ fontSize: 'clamp(1rem,1.9vw,2.2rem)' }}>{station.summary}</p></div>}
        <button type="button" className="hud absolute right-3 top-3 grid h-11 w-11 place-items-center opacity-60 hover:opacity-100 focus:opacity-100" aria-label="Stop presenting" onClick={stopPresenting}><X className="h-5 w-5" aria-hidden /></button>
        <p className="sr-only" role="status">Presenting. Use the right and left arrow keys to move, B to blank the screen and Escape to stop.</p>
      </div>}

      <div ref={overlay} className={session === 'ar' ? 'fixed inset-x-0 bottom-0 z-50 p-4 text-center' : 'hidden'}>
        <p className="hud mb-3 p-3">Move slowly over a table or floor. Tap when the ring appears.</p>
        <div className="flex justify-center gap-2" onPointerDown={e => e.stopPropagation()}>
          <button type="button" className="hud grid h-12 w-12 place-items-center" aria-label="Smaller" onClick={() => adjust({ scale: 0.8 })}><Minus aria-hidden /></button>
          <button type="button" className="hud grid h-12 w-12 place-items-center" aria-label="Turn" onClick={() => adjust({ rotate: Math.PI / 8 })}><RotateCw aria-hidden /></button>
          <button type="button" className="hud grid h-12 w-12 place-items-center" aria-label="Larger" onClick={() => adjust({ scale: 1.25 })}><Plus aria-hidden /></button>
          <button type="button" className="hud px-4 font-semibold" onClick={() => adjust({ scale: arSize > 0.9 ? 0.02 : 100 })}>{arSize > 0.9 ? 'Table size' : 'Full size'}</button>
        </div>
      </div>
    </div>
  );
};
export default TabernaclePage;
