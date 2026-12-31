import { VisitControls, CheckSpeech, Reply } from '../components/VisitControls';
import type { AudioStatus } from '../people/speech';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Menu, Minus, Pause, Play, Plus, Subtitles, Volume2, VolumeX, X } from 'lucide-react';
import { Scripture } from '../components/Scripture';
import type { StoryEngine, View } from '../story/engine';
import { EvidenceCard, EvidenceList } from '../components/EvidenceCard';
import { forThing } from '../evidence/evidence';
import { SceneButton as Button } from '../components/SceneButton';
import { Wondering } from '../components/Wondering';
import { characters } from '../story/characters';
import { NAME } from '../story/story';

declare global { interface Window { __story?: StoryEngine } }
const EMPTY: View = { walking: false, engaged: false, neighbour: null, caption: null, near: null, ask: [], holding: null, inspecting: false, canOffer: null, look: null, canOpen: false, canGo: false, canFeed: false, atGate: false, wondering: [], place: 'camp', session: 'none', third: false };
const REFLECT = ['What ability has God given you that could serve someone else?', 'Whose contribution have you overlooked?', 'How can a community practise generosity without pressure?', 'How can you serve without expecting to be noticed?', 'How should a leader respond when people have already given enough?', 'What does it mean to draw near to God?', 'How could you encourage someone this week?'];
type Sheet = null | 'wonder' | 'evidence' | 'people' | 'menu' | 'help' | 'scripture' | 'reflect' | 'study';

const MorningPage: React.FC = () => {
  const host = useRef<HTMLDivElement>(null), overlay = useRef<HTMLDivElement>(null), engine = useRef<StoryEngine | null>(null), closer = useRef<HTMLButtonElement>(null);
  const [audio, setAudio] = useState<AudioStatus>('off');
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading'), [why, setWhy] = useState(''), [view, setView] = useState<View>(EMPTY), [fade, setFade] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null), [paused, setPaused] = useState(false), [sound, setSound] = useState(false), [captions, setCaptions] = useState(true), [entered, setEntered] = useState(false), [note, setNote] = useState('');
  const [proof, setProof] = useState<string | null>(null), [typed, setTyped] = useState(''), [asking, setAsking] = useState(false), [support, setSupport] = useState({ vr: false, ar: false }), [size, setSize] = useState(1), [heardRefs, setHeardRefs] = useState<string[]>([]), [hint, setHint] = useState(true), [reflection, setReflection] = useState('');
  useEffect(() => {
    let live = true; const query = new URLSearchParams(window.location.search);
    import('../story/engine').then(async ({ createStory }) => {
      if (!live || !host.current) return;
      const made = await createStory(host.current, { onAudio: setAudio, onView: v => { setView(v); const refs = v.caption?.references; if (refs) setHeardRefs(r => [...new Set([...r, ...refs])]); }, onFade: setFade, onSession: () => undefined, reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches, fullQuality: query.get('quality') === 'full', seed: Number(query.get('seed')) || 1 + Math.floor(Math.random() * 9999), opening: query.get('opening') === 'a' ? 'a' : 'b' });
      if (!live) { made.dispose(); return; }
      engine.current = made; window.__story = made; setStatus('ready');
    }).catch(e => { if (!live) return; setWhy(e instanceof Error && e.message === 'no-graphics' ? 'This browser has 3D graphics turned off or does not support them.' : 'Part of the scene did not download. Check your connection and reload the page.'); setStatus('failed'); });
    navigator.xr?.isSessionSupported('immersive-vr').then(vr => live && setSupport(s => ({ ...s, vr }))).catch(() => undefined);
    navigator.xr?.isSessionSupported('immersive-ar').then(ar => live && setSupport(s => ({ ...s, ar }))).catch(() => undefined);
  return () => { live = false; engine.current?.dispose(); engine.current = null; delete window.__story; };
  }, []);
  const hold = paused || (sheet !== null && view.session === 'none') || !entered;
  useEffect(() => { engine.current?.pause(hold); }, [hold, status]);
  useEffect(() => { const away = () => { if (document.hidden) setPaused(true); }; document.addEventListener('visibilitychange', away); return () => document.removeEventListener('visibilitychange', away); }, []);
  useEffect(() => { if (sheet) closer.current?.focus(); else if (entered) host.current?.focus({ preventScroll: true }); }, [sheet, entered]);
  useEffect(() => { if (!entered) return undefined; const t = setTimeout(() => setHint(false), 14000); return () => clearTimeout(t); }, [entered]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key !== 'Escape' || !entered) return; if (asking) setAsking(false); else if (sheet) setSheet(null); else setSheet('menu'); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [sheet, entered, asking]);
  const enter = (withSound: boolean) => { setSound(withSound); engine.current?.setSound(withSound); setEntered(true); };
  const toggleSound = () => { engine.current?.setSound(!sound); setSound(!sound); };
  const ask = useCallback((e: React.FormEvent) => { e.preventDefault(); if (typed.trim()) engine.current?.question(typed); setTyped(''); setAsking(false); host.current?.focus({ preventScroll: true }); }, [typed]);
  const xr = async (kind: 'vr' | 'table' | 'life') => { setNote(''); setSheet(null); setPaused(false); try { if (kind === 'vr') await engine.current?.enterVR(); else if (overlay.current) { await engine.current?.enterAR(overlay.current, kind); setSize(kind === 'life' ? 1 : 0.05); } } catch { setNote(kind === 'vr' ? 'The headset session could not start. Check that the headset is connected and allowed.' : 'AR could not start. Allow the camera and try again.'); } };

  if (status === 'failed') return (
    <div className="page"><h1 className="text-2xl">The 3D world could not open</h1><p className="mt-2 max-w-prose">{why} This is not the experience itself. You can still read the whole episode.</p><Link className="btn mt-4" to="/episodes/enough/read">Read the episode</Link></div>
  );
  const e = engine.current, person = view.near && view.near !== 'herald' ? view.near : null, ar = view.session === 'ar';
  const about = view.holding ? forThing(view.holding.id)?.id : view.atGate ? 'gate' : view.caption?.id === 'show' ? 'spindle' : undefined; // what the Evidence button is about
  return (
    <div data-status={status} data-session={view.session} data-place={view.place} className="fixed inset-0 z-50 overflow-hidden bg-ink" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div ref={host} tabIndex={entered ? 0 : -1} role="application" aria-label="The workshop at Sinai. Move with W A S D or the arrow keys. Press E to use what is in front of you and T to speak to someone." className="absolute inset-0 outline-none" />

      {!entered && <div className="absolute inset-0 overflow-y-auto bg-gradient-to-t from-ink via-ink/70 to-ink/30"><div className="flex min-h-full flex-col justify-end p-6 sm:p-10">
        <Link to="/bible" className="mb-auto inline-flex min-h-[44px] w-fit items-center gap-2 text-linen"><ArrowLeft className="h-5 w-5" aria-hidden /> Genesis to Revelation</Link>
        <p className="text-scroll-300">Sinai. From Exodus 35 and 36</p><h1 className="mt-1 max-w-2xl text-4xl sm:text-5xl">The Morning They Said Enough</h1>
        <p className="mt-3 max-w-xl text-lg">A workshop full of busy people. So why would they refuse a gift?</p>
        <p className="mt-3 max-w-xl text-sm text-linen/85">The people here, and what they say to each other, are invented for learning. When Scripture is quoted, its place is shown. It is not yet reviewed by a theologian.</p>
        <div className="mt-6 flex flex-wrap gap-3" role={status === 'ready' ? undefined : 'status'}>{status === 'ready' ? <><button type="button" className="btn px-6 text-lg" onClick={() => enter(true)}>Enter</button><button type="button" className="btn-quiet px-5" onClick={() => enter(false)}>Enter without sound</button><CheckSpeech engine={e} audio={audio} /></> : <p>The camp is waking…</p>}</div>
      </div></div>}

      {entered && view.session !== 'vr' && !ar && <>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-3" style={{ paddingTop: 'max(.75rem, env(safe-area-inset-top))' }}>
          <Button label="Menu" onClick={() => setSheet('menu')}><Menu className="h-5 w-5" aria-hidden /></Button>
          <div className="flex gap-2"><Button label={audio === 'retry' ? 'Mute and use captions' : sound ? 'Turn sound off' : 'Turn sound on'} onClick={toggleSound}>{sound && audio !== 'retry' ? <Volume2 className="h-5 w-5" aria-hidden /> : <VolumeX className="h-5 w-5" aria-hidden />}</Button><Button label={paused ? 'Continue' : 'Pause'} onClick={() => setPaused(!paused)}>{paused ? <Play className="h-5 w-5" aria-hidden /> : <Pause className="h-5 w-5" aria-hidden />}</Button></div>
        </div>
        {!paused && !sheet && <VisitControls engine={e} audio={audio} walking={view.walking}
          talking={Boolean(view.neighbour || view.engaged || view.caption || asking)}
          close={() => setAsking(false)} />}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 p-3 pb-5" style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
          {hint && !view.caption && !view.neighbour && !view.walking && <p className="rounded-xl bg-ink/75 px-4 py-2 text-center text-sm">Drag to look. Tap ground to walk. Tap Stop to stay here.</p>}
          {view.neighbour && <Reply engine={e} exchange={view.neighbour} />}
          <div aria-live="polite" className="w-full max-w-2xl text-center">{captions && view.caption && <p className="inline-block rounded-xl bg-ink/80 px-4 py-2 text-lg leading-snug"><span className="mr-2 text-base text-scroll-300">{NAME[view.caption.who]}</span>{view.caption.text}</p>}</div>
          {!view.neighbour && <div className="visit-actions flex max-w-2xl flex-wrap justify-center gap-2">
            {view.canFeed && <Button wide onClick={() => e?.feed()}>Lay it on the fire</Button>}
            {view.holding && view.canOffer && <Button wide onClick={() => e?.offer()}>Offer it</Button>}
            {view.holding && <Button wide pressed={view.inspecting} onClick={() => e?.inspect(!view.inspecting)}>{view.inspecting ? 'Lower it' : 'Look closely'}</Button>}
            {about && <Button wide pressed={proof === about} onClick={() => { if (proof !== about) e?.noticed(`opens evidence: ${about}`); setProof(proof === about ? null : about); }}>How do we know?</Button>}
            {view.holding && <Button wide onClick={() => e?.putBack()}>Put it down</Button>}
            {!view.holding && view.look && <Button wide onClick={() => e?.use()}>Pick up: {view.look.name}</Button>}
            {view.canOpen && !view.look && <Button wide onClick={() => e?.use()}>Lift the cover</Button>}
            {view.canGo && <Button wide onClick={() => e?.finished()}>See the finished work</Button>}
            {view.place === 'sanctuary' && !view.caption && <Button wide onClick={() => e?.ask('reading')}>Hear Exodus 25:8</Button>}
            {person && !view.holding && !asking && view.ask.slice(0, view.canGo || view.place === 'sanctuary' ? 2 : 3).map(q => <Button wide key={q.id} onClick={() => e?.ask(q.id)}>{q.question}</Button>)}
            {person && !view.holding && !asking && !view.caption && view.ask.length > 0 && <Button wide onClick={() => setAsking(true)}>Ask something else</Button>}
            {person && !view.ask.length && !view.caption && !view.holding && <Button wide onClick={() => e?.addressNearest()}>Speak to {NAME[person].split(',')[0]}</Button>}
          </div>}
          {asking && <form onSubmit={ask} className="hud pointer-events-auto flex w-full max-w-xl gap-2 p-2"><label className="sr-only" htmlFor="question">Your question</label><input id="question" autoFocus className="field flex-1" value={typed} maxLength={160} onChange={x => setTyped(x.target.value)} placeholder="Why did she refuse it?" /><button className="btn" type="submit">Ask</button></form>}
        </div>
        {about && proof === about && entered && !sheet && <EvidenceCard item={forThing(proof)} onClose={() => setProof(null)} />}
        {paused && !sheet && <div className="absolute inset-0 grid place-items-center bg-ink/50"><button type="button" className="btn px-8 text-xl" onClick={() => setPaused(false)}>Continue</button></div>}
        {note && <p role="status" className="hud absolute left-1/2 top-20 -translate-x-1/2 px-4 py-2 text-scroll-300">{note}</p>}
      </>}
      {fade && <div role="status" className="absolute inset-0 z-10 grid animate-[appear_.7s_ease_both] place-items-center bg-ink p-8 text-center font-scroll text-2xl">{fade}</div>}

      {sheet && <div role="dialog" aria-modal="true" aria-label="Menu" className="absolute inset-0 z-20 overflow-y-auto bg-ink/95 p-5 sm:p-10"><div className="mx-auto max-w-2xl">
        <div className="flex justify-between">{sheet !== 'menu' ? <button type="button" className="btn-quiet" onClick={() => setSheet('menu')}><ArrowLeft className="h-5 w-5" aria-hidden /> Menu</button> : <span />}<button ref={closer} type="button" className="btn-quiet px-3" aria-label="Back to the camp" onClick={() => setSheet(null)}><X className="h-5 w-5" aria-hidden /></button></div>
        {sheet === 'menu' && <><h2 className="mt-4 text-3xl">{view.place === 'camp' ? 'The workshop' : 'The finished sanctuary'}</h2><div className="mt-6 grid gap-2 sm:grid-cols-2">
          <button type="button" className="btn" onClick={() => setSheet(null)}>Continue</button>
          <button type="button" className="btn-quiet" onClick={() => { setSheet(null); setPaused(false); setSound(true); e?.setSound(true); e?.pause(false); e?.retrySound(); }}>Replay voice</button>
          <button type="button" className="btn-quiet" onClick={() => setSheet('wonder')}>What you may be wondering</button>
          <button type="button" className="btn-quiet" onClick={() => setSheet('scripture')}>Scripture</button>
          <button type="button" className="btn-quiet" onClick={() => setSheet('evidence')}>Evidence</button>
          <button type="button" className="btn-quiet" onClick={() => setSheet('people')}>The people here</button>
          <button type="button" className="btn-quiet" onClick={() => { e?.noticed('opens reflection'); setSheet('reflect'); }}>Reflect or pray</button>
          <Link className="btn-quiet" to="/learn/enough">Study this in depth</Link>
          <button type="button" className="btn-quiet" aria-pressed={captions} onClick={() => setCaptions(!captions)}><Subtitles className="h-5 w-5" aria-hidden /> Captions {captions ? 'on' : 'off'}</button>
          <button type="button" className="btn-quiet" aria-pressed={view.third} onClick={() => e?.third(!view.third)}>{view.third ? 'See through your own eyes' : 'See yourself walking'}</button>
          {view.place === 'camp' ? <button type="button" className="btn-quiet" onClick={() => { setSheet(null); e?.finished(); }}>Go to the finished sanctuary</button> : <button type="button" className="btn-quiet" onClick={() => { setSheet(null); e?.back(); }}>Return to the workshop</button>}
          <button type="button" className="btn-quiet" onClick={() => { setSheet(null); setHeardRefs([]); e?.replay(); }}>Start the morning again</button>
          {support.vr && <button type="button" className="btn-quiet" onClick={() => xr('vr')}>Enter VR</button>}
          {support.ar && view.place === 'camp' && <><button type="button" className="btn-quiet" onClick={() => xr('table')}>Workshop on your table (AR)</button><button type="button" className="btn-quiet" onClick={() => xr('life')}>Life size in your room (AR)</button></>}
          <button type="button" className="btn-quiet" onClick={() => setSheet('help')}>Help</button><Link className="btn-quiet" to="/episodes/enough/read">Read it instead</Link><Link className="btn-quiet" to="/bible">Leave</Link></div></>}
        {sheet === 'wonder' && <Wondering items={view.wondering} />}
        {sheet === 'people' && <><h2 className="mt-4 text-3xl">The people here</h2><p className="mt-2 text-linen/85">Invented for this story. None of them is in the Bible.</p>{characters.map(c => <section key={c.who} className="mt-6"><h3 className="text-xl">{c.name}</h3><p>{c.work}. {c.temper}.</p><p className="mt-1 text-linen/85">Wants: {c.wants.charAt(0).toLowerCase() + c.wants.slice(1)}.</p><ul className="mt-1 text-linen/85">{c.ties.map(t => <li key={t.to}>With {characters.find(x => x.who === t.to)?.name}: {t.how}</li>)}</ul></section>)}</>}
        {sheet === 'evidence' && <><h2 className="mt-4 text-3xl">Evidence</h2><p className="mt-2 text-linen/85">What Scripture says, what archaeologists have found, and what we made up. No specialist has reviewed it yet.</p><EvidenceList /></>}
        {sheet === 'help' && <><h2 className="mt-4 text-3xl">Help</h2><ul className="mt-4 list-disc space-y-2 pl-5"><li>Drag the round control to walk. Release it to stop. Tap Stop to cancel a route. End talk interrupts a conversation.</li><li>Look: drag, or press the left and right arrow keys.</li><li>Walk: tap the ground, or use W A S D or the up and down arrow keys.</li><li>Speak: tap a person, or stand near and press T.</li><li>Pick up, open or look closely: tap the thing, or press E. Drag to turn what you hold.</li><li>Nothing is timed. You can stand still and watch for as long as you like.</li></ul></>}
        {sheet === 'scripture' && <><h2 className="mt-4 text-3xl">Scripture</h2><p className="mt-2 text-linen/85">What this episode rests on. Everything else in the scene is reconstruction or invented.</p><Scripture reference="Exodus 36:3-7" /><Scripture reference="Exodus 35:25-29" />{view.place === 'sanctuary' && <Scripture reference="Exodus 25:8-9" />}{heardRefs.filter(r => !['Exodus 36:3-7', 'Exodus 25:8-9'].includes(r)).length > 0 && <><h3 className="mt-8 text-xl">What you have heard so far</h3>{heardRefs.filter(r => !['Exodus 36:3-7', 'Exodus 25:8-9'].includes(r)).map(r => <Scripture key={r} reference={r} />)}</>}</>}
        {sheet === 'reflect' && <><h2 className="mt-4 text-3xl">Reflect or pray</h2><p className="mt-2">Take one of these, or none.</p><ul className="mt-4 list-disc space-y-2 pl-5">{REFLECT.map(r => <li key={r}>{r}</li>)}</ul><label className="mt-6 block" htmlFor="reflection">Write privately, if it helps<textarea id="reflection" className="field mt-2 h-32" value={reflection} onChange={x => setReflection(x.target.value)} autoComplete="off" /></label><p className="mt-2 text-sm text-linen/85">This is not saved or sent. It is gone when you leave the episode.</p>{reflection && <button type="button" className="btn-quiet mt-3" onClick={() => setReflection('')}>Clear it</button>}</>}
      </div></div>}

      <div ref={overlay} className={ar ? 'pointer-events-none fixed inset-0 z-50 flex flex-col justify-end p-4 text-center' : 'hidden'}>
        {view.caption && <p className="hud mb-3 p-3">{NAME[view.caption.who]}: {view.caption.text}</p>}<p className="hud mb-3 p-2 text-sm">Move slowly over a clear floor or table. Tap when the ring appears. Watch for real furniture.</p>
        <div className="flex flex-wrap justify-center gap-2" onPointerDown={x => x.stopPropagation()}><Button label="Smaller" onClick={() => setSize(e?.arSize('smaller') || size)}><Minus aria-hidden /></Button><Button label="Larger" onClick={() => setSize(e?.arSize('larger') || size)}><Plus aria-hidden /></Button><Button wide onClick={() => setSize(e?.arSize(size === 1 ? 'table' : 'life') || size)}>{size === 1 ? 'Table size' : 'Life size'}</Button><Button wide onClick={() => e?.ask('spinning')}>What are you making?</Button></div>
      </div>
    </div>
  );
};
export default MorningPage;
