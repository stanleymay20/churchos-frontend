import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Maximize, MessageCircle, X } from 'lucide-react';
import { Scripture } from '../components/Scripture';
import { tabernacle as lesson } from '../learning/tabernacle';
import type { Engine } from '../xr/engine';

const BASIS = { scripture: 'Stated in Exodus', inference: 'Inferred', artistic: 'Artist’s choice' };
declare global { interface Window { __churchos?: Engine } }

const TabernaclePage: React.FC = () => {
  const host = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), overlay = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [support, setSupport] = useState({ vr: false, ar: false });
  const [session, setSession] = useState<'none' | 'vr' | 'ar'>('none');
  const [guide, setGuide] = useState<number | null | undefined>(undefined);
  const [roofOpen, setRoofOpen] = useState(false);
  const [note, setNote] = useState('');
  const [phoneModel, setPhoneModel] = useState('');
  const station = lesson.stations[index];
  const phoneAR = typeof document !== 'undefined' && Boolean(document.createElement('a').relList?.supports?.('ar'));

  useEffect(() => {
    let live = true;
    import('../xr/engine').then(({ createEngine }) => {
      if (!live || !host.current) return;
      engine.current = createEngine(host.current, {
        stations: lesson.stations, reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        onStation: id => { const i = lesson.stations.findIndex(s => s.id === id); setIndex(i); setRoofOpen(Boolean(lesson.stations[i].openRoof)); },
        onGuide: () => setGuide(null), onSession: setSession, onMove: () => undefined,
      });
      window.__churchos = engine.current;
      setStatus('ready');
    }).catch(() => { if (live) setStatus('failed'); });
    navigator.xr?.isSessionSupported('immersive-vr').then(vr => live && setSupport(s => ({ ...s, vr }))).catch(() => undefined);
    navigator.xr?.isSessionSupported('immersive-ar').then(ar => live && setSupport(s => ({ ...s, ar }))).catch(() => undefined);
    return () => { live = false; engine.current?.dispose(); engine.current = null; delete window.__churchos; };
  }, []);
  useEffect(() => () => { if (phoneModel) URL.revokeObjectURL(phoneModel); }, [phoneModel]);

  const go = useCallback((i: number) => {
    const next = Math.max(0, Math.min(lesson.stations.length - 1, i));
    setIndex(next); setGuide(undefined); engine.current?.goTo(lesson.stations[next]);
  }, []);
  const start = async (kind: 'vr' | 'ar') => {
    setNote('');
    try {
      if (kind === 'vr') await engine.current?.enterVR();
      else if (overlay.current) await engine.current?.enterAR(overlay.current);
    } catch { setNote(kind === 'vr' ? 'The headset session could not start. Check the headset is connected and allowed.' : 'AR could not start. Allow camera access and try again.'); }
  };
  const preparePhone = async () => {
    setNote('Preparing the model…');
    try { const blob = await engine.current?.exportForPhone(); if (blob) { setPhoneModel(URL.createObjectURL(blob)); setNote(''); } }
    catch { setNote('The model could not be prepared on this phone.'); }
  };

  return (
    <div>
      <div ref={stage} className="relative bg-ink" data-status={status}>
        <div ref={host} tabIndex={0} role="application" aria-label="3D tabernacle scene. Use the arrow keys or W A S D to walk, or use the Next stop button below."
          className="h-[56vh] min-h-[320px] w-full overflow-hidden sm:h-[66vh]" />
        {status !== 'ready' && <div className="absolute inset-0 grid place-items-center p-6 text-center" role="status">
          {status === 'loading' ? 'Setting up the camp…' : <p>This device could not open the 3D scene. Every stop and passage is below, and in <Link className="underline" to="/learn/tabernacle">the lesson</Link>.</p>}
        </div>}
        {status === 'ready' && <>
          <p className="pointer-events-none absolute left-3 top-3 max-w-[75%] rounded-lg bg-ink/85 px-3 py-1.5 text-sm">Reconstruction for study. Drag to look, tap the ground to walk.</p>
          <button type="button" aria-label="Full screen for presenting" className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-lg bg-ink/85"
            onClick={() => (document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen?.())?.catch?.(() => undefined)}><Maximize className="h-5 w-5" aria-hidden /></button>
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-ink/85 px-3 py-2">
            <button type="button" className="btn-quiet px-3" disabled={index === 0} onClick={() => go(index - 1)} aria-label="Previous stop"><ChevronLeft aria-hidden /></button>
            <p className="text-center" aria-live="polite"><span className="block font-scroll sm:text-xl">{station.name}</span><span className="text-sm text-linen/75">Stop {index + 1} of {lesson.stations.length}</span></p>
            <button type="button" className="btn px-3" disabled={index === lesson.stations.length - 1} onClick={() => go(index + 1)} aria-label="Next stop"><ChevronRight aria-hidden /></button>
          </div>
        </>}
        <div ref={overlay} className={session === 'ar' ? 'fixed inset-x-0 bottom-0 z-50 p-6 text-center' : 'hidden'}>
          <p className="rounded-xl bg-ink/85 p-3">Move your phone slowly over a table or floor. Tap when the ring appears.</p>
        </div>
      </div>

      <div className="page">
        {status === 'ready' && <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-quiet" onClick={() => { engine.current?.approachGuide(); setGuide(null); }}><MessageCircle className="h-5 w-5" aria-hidden /> Ask the guide</button>
          <button type="button" className="btn-quiet" aria-pressed={roofOpen} onClick={() => { engine.current?.setRoof(!roofOpen); setRoofOpen(!roofOpen); }}>{roofOpen ? 'Cover the tent' : 'Lift the coverings'}</button>
          {support.vr && <button type="button" className="btn-quiet" onClick={() => start('vr')}>Enter VR</button>}
          {support.ar && <button type="button" className="btn-quiet" onClick={() => start('ar')}>Place on a table (AR)</button>}
          {!support.ar && phoneAR && !phoneModel && <button type="button" className="btn-quiet" onClick={preparePhone}>Prepare iPhone AR</button>}
          {/* Quick Look needs an image as the link's only child */}
          {phoneModel && <a rel="ar" href={phoneModel} className="btn-quiet p-1"><img src="/tabernacle.jpg" alt="Open the tabernacle in AR" className="h-11 rounded-lg" /></a>}
        </div>}
        {note && <p role="status" className="mt-3 text-scroll-300">{note}</p>}

        {guide !== undefined && <section className="card mt-5" aria-label="Guide">
          <div className="flex items-start justify-between gap-3">
            <div><h2 className="text-xl">A helper in the camp</h2><p className="text-sm text-linen/75">An invented character with written answers. Not a person from the Bible, and not an AI.</p></div>
            <button type="button" className="grid h-11 w-11 shrink-0 place-items-center" aria-label="Close guide" onClick={() => setGuide(undefined)}><X aria-hidden /></button>
          </div>
          <div aria-live="polite">{guide !== null && <div className="mt-3"><p className="font-semibold">{lesson.guide[guide].question}</p><p className="mt-1">{lesson.guide[guide].reply}</p>
            {lesson.guide[guide].references.map(r => <Scripture key={r} reference={r} />)}</div>}</div>
          <div className="mt-4 flex flex-col gap-2">{lesson.guide.map((g, i) => i !== guide && <button type="button" key={g.question} className="btn-quiet justify-start text-left" onClick={() => setGuide(i)}>{g.question}</button>)}</div>
        </section>}

        <article className="mt-6 max-w-3xl">
          <h1 className="text-2xl">{station.name}</h1>
          <p className="mt-2 text-lg text-linen/90">{station.summary}</p>
          {station.passages.map(p => <Scripture key={p} reference={p} />)}
          <details className="card mt-4"><summary className="cursor-pointer font-semibold">What this is based on</summary>
            <dl className="mt-3 space-y-3">{station.basis.map(b => <div key={b.what}><dt>{b.what}</dt><dd className="text-sm text-scroll-300">{BASIS[b.kind]}. <span className="text-linen/75">{b.source}</span></dd></div>)}</dl>
          </details>
          <div className="mt-6 flex flex-wrap gap-3">
            {index < lesson.stations.length - 1 ? <button type="button" className="btn" onClick={() => { go(index + 1); window.scrollTo({ top: 0 }); }}>Next: {lesson.stations[index + 1].name}</button>
              : <Link className="btn" to="/learn/tabernacle#check">Check what you know</Link>}
            <Link className="btn-quiet" to="/learn/tabernacle">Open the lesson</Link>
          </div>
        </article>
      </div>
    </div>
  );
};
export default TabernaclePage;
