import { timeParam } from '../bible/manna';
import { Conversation } from '../manna/Conversation';
import type { Speaker } from '../manna/questions';
import { VisitControls, CheckSpeech, Reply } from '../components/VisitControls';
import type { AudioStatus } from '../people/speech';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Menu, Mic, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { EvidenceCard } from '../components/EvidenceCard';
import { SceneButton as Button } from '../components/SceneButton';
import { Scripture } from '../components/Scripture';
import { BASIS } from '../consequence/engine';
import { forThing } from '../evidence/evidence';
import type { MannaEngine, View } from '../manna/engine';
import { deedLabel, NAME } from '../manna/talk';

declare global { interface Window { __manna?: MannaEngine } }
const EMPTY: View = { walking: false, engaged: false, neighbour: null, caption: null, near: null, ask: [], deeds: [], day: 5, hour: 'early', scoops: 0, session: 'none', done: false, outcomes: [], chose: [] };
const DAY = ['', 'First day', 'Second day', 'Third day', 'Fourth day', 'Fifth day', 'Sixth day', 'Seventh day, a Sabbath'];
const REFLECT = ['What is hard about having only enough for today?', 'What do you keep because you are afraid there will be no more?', 'Who eats because you share?', 'What would it take for you to stop for a day?', 'Jesus taught his disciples to ask for daily bread (Matthew 6:11). What would you ask for today?'];
type Sheet = null | 'menu' | 'happened' | 'scripture' | 'reflect' | 'help';

const MannaPage: React.FC = () => {
  const host = useRef<HTMLDivElement>(null), engine = useRef<MannaEngine | null>(null), closer = useRef<HTMLButtonElement>(null);
  const params = new URLSearchParams(window.location.search);
  const talk = params.get('talk'), resume = timeParam(params.get('resume'));
  const [speaker, setSpeaker] = useState<Speaker | null>(null);
  const [audio, setAudio] = useState<AudioStatus>('off');
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading'), [why, setWhy] = useState(''), [view, setView] = useState<View>(EMPTY), [fade, setFade] = useState<string | null>(null), [entered, setEntered] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null), [paused, setPaused] = useState(false), [sound, setSound] = useState(false), [captions, setCaptions] = useState(true), [asking, setAsking] = useState(false), [proof, setProof] = useState<string | null>(null), [vr, setVr] = useState(false), [note, setNote] = useState(''), [hint, setHint] = useState(true);
  useEffect(() => {
    let live = true; const query = new URLSearchParams(window.location.search);
    import('../manna/engine').then(async ({ createManna }) => { if (!live || !host.current) return; const made = await createManna(host.current, { onAudio: setAudio, onView: setView, onFade: setFade, reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches, fullQuality: query.get('quality') === 'full' }); if (!live) { made.dispose(); return; } engine.current = made; window.__manna = made; setStatus('ready'); })
      .catch(e => { if (!live) return; setWhy(e instanceof Error && e.message === 'no-graphics' ? 'This browser has 3D graphics turned off or does not support them.' : 'Part of the scene did not download. Check your connection and reload the page.'); setStatus('failed'); });
    navigator.xr?.isSessionSupported('immersive-vr').then(ok => live && setVr(ok)).catch(() => undefined);
    return () => { live = false; engine.current?.dispose(); engine.current = null; delete window.__manna; };
  }, []);
  useEffect(() => { engine.current?.pause(paused || speaker !== null || !entered || asking || (sheet !== null && view.session === 'none')); }, [paused, entered, asking, sheet, view.session, status, speaker]);
  useEffect(() => { const away = () => { if (document.hidden) setPaused(true); }; document.addEventListener('visibilitychange', away); return () => document.removeEventListener('visibilitychange', away); }, []);
  useEffect(() => { if (sheet) closer.current?.focus(); else if (entered) host.current?.focus({ preventScroll: true }); }, [sheet, entered]);
  useEffect(() => { if (!entered) return undefined; const t = setTimeout(() => setHint(false), 14000); return () => clearTimeout(t); }, [entered]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (speaker || e.key !== 'Escape' || !entered) return; if (asking) setAsking(false); else setSheet(sheet ? null : 'menu'); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [entered, asking, sheet, speaker]);
  const e = engine.current, enter = (on: boolean) => { setSound(on); e?.setSound(on); setEntered(true); if (talk==='noa' || talk==='gran') setSpeaker(talk); }, about = view.deeds.some(d => d === 'measure' || d === 'eat' || d === 'keep' || d === 'prepare') ? 'omer' : view.scoops > 0 || view.deeds.includes('gather') ? 'manna' : undefined;
  const ours = view.outcomes.filter(o => o.basis !== 'direct'), recorded = view.outcomes.filter(o => o.basis === 'direct'), unique = (l: typeof ours) => l.filter((o, i) => l.findIndex(q => q.tells === o.tells) === i);

  if (status === 'failed') return <div className="page"><h1 className="text-2xl">The 3D world could not open</h1><p className="mt-2 max-w-prose">{why} You can still read the whole story.</p><Link className="btn mt-4" to="/episodes/manna/read">Read it instead</Link></div>;
  return (
    <div data-status={status} data-session={view.session} className="fixed inset-0 z-50 overflow-hidden bg-ink" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div ref={host} tabIndex={entered ? 0 : -1} role="application" aria-label="A camp in the wilderness. Move with W A S D or the arrow keys. Press E to use what is in front of you and T to speak to someone." className="absolute inset-0 outline-none" />
      {!entered && <div className="absolute inset-0 overflow-y-auto bg-gradient-to-t from-ink via-ink/70 to-ink/30"><div className="flex min-h-full flex-col justify-end p-6 sm:p-10">
        <Link to="/bible" className="mb-auto inline-flex min-h-[44px] w-fit items-center gap-2 text-linen"><ArrowLeft className="h-5 w-5" aria-hidden /> Genesis to Revelation</Link>
        <p className="text-scroll-300">The wilderness of Sin. From Exodus 16</p><h1 className="mt-1 max-w-2xl text-4xl sm:text-5xl">The Bread of the Morning</h1>{(talk==='noa' || talk==='gran') && <p className="mt-2 text-scroll-300">Enter to speak with {talk==='gran'?'Grandmother':'Noa'}.</p>}<p className="mt-3 max-w-xl text-lg">There is enough for today. Would you keep some for tomorrow?</p>
        <p className="mt-3 max-w-xl text-sm text-linen/85">What you choose matters here. What follows is what Exodus records, unless we say otherwise. The family is invented. It is not yet reviewed by a theologian.</p>
        <div className="mt-4 flex flex-wrap gap-2"><Link className="btn-quiet" to="/learn/manna">Study and apply</Link><Link className="btn-quiet" to="/bible/exodus/16">Read Exodus 16</Link></div>
        <Link className="btn-quiet mt-3 w-fit gap-2" to="/episodes/manna/watch"><Play size={17} fill="currentColor" aria-hidden /> Watch as a movie <span className="text-sm text-scroll-300">2:38</span></Link>
        <div className="mt-3 flex flex-wrap gap-3" role={status === 'ready' ? undefined : 'status'}>{status === 'ready' ? <><button type="button" className="btn px-6 text-lg" onClick={() => enter(true)}>Enter</button><button type="button" className="btn-quiet px-5" onClick={() => enter(false)}>Enter without sound</button><CheckSpeech engine={e} audio={audio} /></> : <p>The camp is still asleep…</p>}</div></div></div>}

      {entered && view.session === 'none' && <>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3" style={{ paddingTop: 'max(.75rem, env(safe-area-inset-top))' }}><Button label="Menu" onClick={() => setSheet('menu')}><Menu className="h-5 w-5" aria-hidden /></Button><p className="hud px-3 py-2 text-sm">{DAY[view.day]}</p>
          <div className="flex gap-2"><Button label={audio === 'retry' ? 'Mute and use captions' : sound ? 'Turn sound off' : 'Turn sound on'} onClick={() => { e?.setSound(!sound); setSound(!sound); }}>{sound && audio !== 'retry' ? <Volume2 className="h-5 w-5" aria-hidden /> : <VolumeX className="h-5 w-5" aria-hidden />}</Button><Button label={paused ? 'Continue' : 'Pause'} onClick={() => setPaused(!paused)}>{paused ? <Play className="h-5 w-5" aria-hidden /> : <Pause className="h-5 w-5" aria-hidden />}</Button></div></div>
        {resume!==undefined && !sheet && !asking && <Link className="hud absolute left-3 top-16 z-10 inline-flex min-h-[44px] items-center gap-1 px-3 text-sm text-scroll-300" to={'/episodes/manna/watch?t='+resume}><Play size={15} aria-hidden/>Return to film</Link>}
        {!paused && !sheet && !asking && <VisitControls engine={e} audio={audio} walking={view.walking}
          talking={Boolean(view.neighbour || view.engaged || view.caption || asking)}
          close={() => setAsking(false)} />}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 p-3" style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
          {hint && !view.caption && !view.neighbour && !view.walking && <p className="rounded-xl bg-ink/75 px-4 py-2 text-center text-sm">Drag to look. Tap ground to walk. Tap Stop to stay here.</p>}
          {!sheet && !paused && !asking && <Button wide onClick={() => {
            const who = view.neighbour ? 'neighbour' : view.near || view.caption?.who || 'noa';
            e?.stop(); e?.endTalk(); setProof(null); setSpeaker(who);
          }}><span className="flex items-center gap-2"><Mic aria-hidden="true" size={17}/>Ask a character</span></Button>}
          {view.neighbour && <Reply engine={e} exchange={view.neighbour} />}
          <div aria-live="polite" className="w-full max-w-2xl text-center">{captions && view.caption && <p className="inline-block rounded-xl bg-ink/80 px-4 py-2 text-lg leading-snug"><span className="mr-2 text-base text-scroll-300">{NAME[view.caption.who]}</span>{view.caption.text}</p>}</div>
          {!view.neighbour && !asking && <div className="visit-actions flex max-w-2xl flex-wrap justify-center gap-2">
            {view.deeds.map(d => <Button key={d} wide onClick={() => (d === 'keep' ? setAsking(true) : e?.deed(d))}>{deedLabel(d, view.day, view.hour)}</Button>)}
            {about && <Button wide pressed={proof === about} onClick={() => setProof(proof === about ? null : about)}>How do we know?</Button>}
            {view.ask.map(q => <Button key={q.id} wide onClick={() => e?.ask(q.id)}>{q.question}</Button>)}
            {view.done && !view.caption && <Button wide onClick={() => setSheet('happened')}>Look back over the three days</Button>}</div>}
        </div>
        {asking && <div role="dialog" aria-modal="true" aria-label="Keep some for the morning?" className="absolute inset-0 grid place-items-center bg-ink/50 p-4"><div className="hud max-w-md p-6 text-center"><h2 className="text-2xl">Keep some back?</h2><p className="mt-2">Moses said to leave none of it until the morning.</p><div className="mt-5 flex flex-wrap justify-center gap-3"><button type="button" className="btn-quiet" onClick={() => { setAsking(false); e?.pause(false); e?.deed('keep', true); }}>Keep some</button><button type="button" className="btn-quiet" onClick={() => { setAsking(false); e?.pause(false); e?.deed('eat'); }}>Share it all out</button></div></div></div>}
        {proof && proof === about && <EvidenceCard item={forThing(proof)} onClose={() => setProof(null)} />}
        {paused && !sheet && <div className="absolute inset-0 grid place-items-center bg-ink/50"><button type="button" className="btn px-8 text-xl" onClick={() => setPaused(false)}>Continue</button></div>}
        {note && <p role="status" className="hud absolute left-1/2 top-20 -translate-x-1/2 px-4 py-2 text-scroll-300">{note}</p>}
      </>}
      {speaker && <Conversation sound={sound} initial={speaker} day={view.day} close={() => { setSpeaker(null); host.current?.focus({preventScroll: true}); }} />}
      {fade && <div role="status" className="absolute inset-0 z-10 grid animate-[appear_.7s_ease_both] place-items-center bg-ink p-8 text-center font-scroll text-2xl">{fade}</div>}
      {sheet && <div role="dialog" aria-modal="true" aria-label="Menu" className="absolute inset-0 z-20 overflow-y-auto bg-ink/95 p-5 sm:p-10"><div className="mx-auto max-w-2xl">
        <div className="flex justify-between">{sheet !== 'menu' ? <button type="button" className="btn-quiet" onClick={() => setSheet('menu')}><ArrowLeft className="h-5 w-5" aria-hidden /> Menu</button> : <span />}<button ref={closer} type="button" className="btn-quiet px-3" aria-label="Back to the camp" onClick={() => setSheet(null)}><X className="h-5 w-5" aria-hidden /></button></div>
        {sheet === 'menu' && <><h2 className="mt-4 text-3xl">The Bread of the Morning</h2><div className="mt-6 grid gap-2 sm:grid-cols-2"><button type="button" className="btn" onClick={() => setSheet(null)}>Continue</button><button type="button" className="btn-quiet" onClick={() => { setSheet(null); setPaused(false); setSound(true); e?.setSound(true); e?.pause(false); e?.retrySound(); }}>Replay voice</button><button type="button" className="btn-quiet" onClick={() => setSheet('happened')}>What has happened</button><button type="button" className="btn-quiet" onClick={() => setSheet('scripture')}>Scripture</button><button type="button" className="btn-quiet" onClick={() => setSheet('reflect')}>Reflect or pray</button>
          <button type="button" className="btn-quiet" aria-pressed={captions} onClick={() => setCaptions(!captions)}>Captions {captions ? 'on' : 'off'}</button><button type="button" className="btn-quiet" onClick={() => { setSheet(null); setProof(null); e?.replay(); }}>Begin again, and choose differently</button>{vr && <button type="button" className="btn-quiet" onClick={() => { setSheet(null); setPaused(false); e?.enterVR().catch(() => setNote('The headset session could not start. Check that the headset is connected and allowed.')); }}>Enter VR</button>}
          <button type="button" className="btn-quiet" onClick={() => setSheet('help')}>Help</button><Link className="btn-quiet" to="/episodes/manna/read">Read it instead</Link><Link className="btn-quiet" to="/learn/manna">Study and apply</Link><Link className="btn-quiet" to="/bible">Leave</Link></div></>}
        {sheet === 'happened' && <><h2 className="mt-4 text-3xl">What has happened</h2>{!view.chose.length ? <p className="mt-2">Nothing yet. Go outside and look.</p> : <><h3 className="mt-6 text-xl">What you did</h3><p>{view.chose.join('. ')}.</p>
          <h3 className="mt-6 text-xl">What Exodus records</h3><ul className="mt-1 list-disc space-y-2 pl-5">{unique(recorded).map(o => <li key={o.tells}>{o.tells} <span className="text-linen/80">({o.references.join('; ')})</span></li>)}</ul>
          {ours.length > 0 && <><h3 className="mt-6 text-xl">What is ours</h3><ul className="mt-1 list-disc space-y-2 pl-5">{unique(ours).map(o => <li key={o.tells}>{o.tells} <span className="text-linen/80">({BASIS[o.basis]})</span></li>)}</ul></>}
          <h3 className="mt-6 text-xl">Worth noticing</h3><p>Some people kept the bread, and it spoiled. Exodus does not say that the bread stopped for them. This was an instruction to Israel at that time. It does not explain why food spoils or money runs out today.</p></>}</>}
        {sheet === 'scripture' && <><h2 className="mt-4 text-3xl">Scripture</h2><Scripture reference="Exodus 16:13-31" /></>}
        {sheet === 'reflect' && <><h2 className="mt-4 text-3xl">Reflect or pray</h2><p className="mt-2">Take one of these, or none. Nothing here is recorded.</p><ul className="mt-4 list-disc space-y-2 pl-5">{REFLECT.map(r => <li key={r}>{r}</li>)}</ul></>}
        {sheet === 'help' && <><h2 className="mt-4 text-3xl">Help</h2><ul className="mt-4 list-disc space-y-2 pl-5"><li>Drag the round control to walk. Release it to stop. Tap Stop to cancel a route. End talk interrupts a conversation.</li><li>Look: drag, or press the left and right arrow keys.</li><li>Walk: tap the ground, or use W A S D.</li><li>Go out past the tent to gather. Bring it back to the red mat to measure it.</li><li>When everyone has eaten, your bed is inside the tent.</li><li>Nothing is timed. The sun waits until you choose to wait for it.</li></ul></>}
      </div></div>}
    </div>
  );
};
export default MannaPage;
