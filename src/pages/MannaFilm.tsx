import { filmEntry, timeParam } from '../bible/manna';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX, X } from 'lucide-react';
import { Scripture } from '../components/Scripture';
import { film, frame, stamp } from '../film/timeline';
import { makeFilm } from '../film/scene';
import './MannaFilm.css';

type Stage = NonNullable<Awaited<ReturnType<typeof makeFilm>>>;
const track = (process.env.PUBLIC_URL || '') + '/audio/manna-film.mp3';
const clamp = (t: number) => Math.min(film.duration, Math.max(0, t));

export default function MannaFilm() {
  const host = useRef<HTMLDivElement>(null), stage = useRef<Stage>(), audio = useRef<HTMLAudioElement>(null);
  const params = new URLSearchParams(window.location.search);
  const entry = timeParam(params.get('t')) ?? filmEntry(Number(params.get('from')));
  const position = useRef(entry), session = useRef(0), book = useRef<HTMLDialogElement>(null);
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  const [time, setTime] = useState(entry), [started, setStarted] = useState(false), [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false), [silent, setSilent] = useState(false), [muted, setMuted] = useState(false);
  const [error, setError] = useState(false), [cc, setCC] = useState(true), [controls, setControls] = useState(true);
  const hide = useRef<number>();
  const showControls = () => {
    window.clearTimeout(hide.current); setControls(true);
    hide.current = window.setTimeout(() => setControls(false), 3500);
  };
  const paint = useCallback((t: number) => {
    position.current = clamp(t);
    setTime(position.current);
    stage.current?.draw(position.current);
  }, []);
  const pause = useCallback(() => {
    session.current++; audio.current?.pause(); setWaiting(false); setPlaying(false); setControls(true);
  }, []);
  const finish = useCallback(() => { pause(); paint(film.duration); }, [pause, paint]);
  const seek = (t: number) => {
    showControls();
    if (t >= film.duration) { finish(); return; }
    if (!silent && audio.current) audio.current.currentTime = clamp(t);
    paint(t);
  };
  const start = (withoutTrack = silent) => {
    const a = audio.current;
    if (!a || !ready) return;
    if (position.current >= film.duration) paint(0);
    setStarted(true); setError(false); setSilent(withoutTrack); showControls();
    if (withoutTrack) { a.pause(); setCC(true); setMuted(true); setPlaying(true); return; }
    const token = ++session.current;
    setWaiting(true);
    if (a.error) a.load();
    a.currentTime = position.current;
    a.play().then(() => {
      if (token === session.current) { setPlaying(true); setWaiting(false); }
    }).catch(() => { if (token === session.current) { pause(); setError(true); } });
  };
  useEffect(() => {
    let live = true;
    const player = audio.current, generation = session;
    makeFilm(host.current!).then(result => {
      if (!live) { result?.dispose(); return; }
      if (result) { stage.current = result; result.draw(position.current); setReady(true); }
    }).catch(() => { if (live) setFailed(true); });
    const away = () => { if (document.hidden) pause(); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !book.current?.open) pause(); };
    window.addEventListener('keydown', escape);
    document.addEventListener('visibilitychange', away);
    return () => {
      window.removeEventListener('keydown', escape);
      live = false; generation.current++; player?.pause(); window.clearTimeout(hide.current);
      document.removeEventListener('visibilitychange', away); stage.current?.dispose(); stage.current = undefined;
    };
  }, [pause]);
  useEffect(() => {
    if (!waiting) return;
    const timeout = window.setTimeout(() => { pause(); setError(true); }, 10000);
    return () => window.clearTimeout(timeout);
  }, [waiting, pause]);
  useEffect(() => {
    if (!playing) return;
    let handle = 0, last = performance.now();
    const tick = (now: number) => {
      const t = silent ? position.current + (now - last) / 1000 : audio.current!.currentTime;
      if (t >= film.duration) { finish(); return; }
      if (now - last >= 1000 / 30) {
        if (t !== position.current) paint(t);
        last = now;
      }
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [playing, silent, finish, paint]);
  const ended = time >= film.duration, visible = controls || !playing || waiting;
  const { section, title, caption, speaker } = frame(time);
  const read = () => { pause(); book.current?.showModal(); };
  const toggle = () => playing || waiting ? pause() : start();
  return <main className="cinema" aria-label="Exodus 16 film" onKeyDown={e => {
    if (book.current?.open) return;
    if (e.key === 'Tab') showControls();
    if (e.target instanceof HTMLInputElement) return;
    if (started && !ended && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault(); seek(time + (e.key === 'ArrowLeft' ? -10 : 10));
    }
  }}>
    <div ref={host} className="absolute inset-0" />
    <audio ref={audio} src={track} muted={muted} preload="metadata"
      onWaiting={() => { if (playing && !silent) setWaiting(true); }}
      onPlaying={() => setWaiting(false)}
      onEnded={finish} onPause={() => { if (playing && !silent) setPlaying(false); }}
      onError={() => { if (started && !silent && !ended) { pause(); setError(true); } }} />
    {started && !ended && !error && <>
      <button type="button" className="absolute inset-0 w-full" aria-label={visible ? 'Hide controls' : 'Show controls'}
        onClick={() => visible && playing ? setControls(false) : showControls()} />
      <div className={'movie-words ' + (visible ? 'words-up' : '')}>
        {title ? <p className="film-title">{title.text}{title.reference && <small>{title.reference} · Summary</small>}</p>
          : cc && caption ? <p><span>{speaker}</span> {caption}</p> : null}
      </div>
      {visible && <section className="movie-bar" aria-label="Playback controls" onPointerDown={showControls} onFocus={showControls}>
        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span>{stamp(time)}</span>
          <input type="range" min="0" max={film.duration} step="0.1" value={time} aria-label="Film position"
            aria-valuetext={stamp(time) + ' of ' + stamp(film.duration)} onChange={e => seek(Number(e.target.value))} />
          <span>{stamp(film.duration)}</span>
        </div>
        <div className="flex items-center justify-between gap-1">
          <button type="button" aria-label="Back 10 seconds" onClick={() => seek(time - 10)}><RotateCcw size={19}/>10</button>
          <button type="button" className="film-play" aria-label={waiting ? 'Cancel loading' : playing ? 'Pause film' : 'Resume film'} onClick={toggle}>
            {playing || waiting ? <Pause fill="currentColor" size={18}/> : <Play fill="currentColor" size={18}/>}
          </button>
          <button type="button" aria-label="Forward 10 seconds" onClick={() => seek(time + 10)}>10<RotateCw size={19}/></button>
          <button type="button" aria-label={silent ? 'Retry sound' : muted ? 'Unmute' : 'Mute'} onClick={() => {
            if (silent) { pause(); setMuted(false); start(false); } else setMuted(!muted);
          }}>{muted ? <VolumeX/> : <Volume2/>}</button>
          <button type="button" aria-label="Captions" aria-pressed={cc} onClick={() => setCC(!cc)}><strong className="rounded border border-current px-1">CC</strong></button>
        </div>
      </section>}
      {waiting && <div role="status" className="film-buffer">Loading sound…</div>}
    </>}
    {(!started || ended || error) && <div className="movie-cover">
      <div className="max-w-2xl">
        <p className="film-overline">Exodus 16 &nbsp;·&nbsp; {stamp(film.duration)} &nbsp;·&nbsp; 3D film</p>
        <h1>{failed ? 'The 3D film could not load' : error ? 'Sound could not play' : film.title}</h1>
        <p className="mt-3 max-w-lg text-linen/90">{failed ? 'Try reloading, or read the whole chapter below.' : error ?
          'Retry the recording or continue with captions.' : ended ?
          'Why did the bread spoil one morning and keep the next?' :
          'If you had only enough for today, would you keep a handful for tomorrow? Watch one imagined family face that choice.'}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {!failed && <button className="btn gap-2" disabled={!ready} onClick={() => start(error ? false : silent)}>
            <Play size={18} fill="currentColor" aria-hidden />{!ready ? 'Preparing the film…' : error ? 'Retry sound' : ended ? 'Watch again' : entry ? 'Play from '+stamp(entry) : 'Play film'}
          </button>}
          {error && <button className="btn-quiet" onClick={() => start(true)}>Continue with captions</button>}
          <button className="btn-quiet" onClick={read}>Read Exodus 16</button>
          {ended && <Link className="btn-quiet" to="/learn/manna">Study and apply</Link>}
          {ended && <Link className="btn-quiet" to="/episodes/manna">Explore in 3D</Link>}
        </div>
      </div>
    </div>}
    {(visible || ended || !started || error) && <header className="movie-top">
      <Link to="/episodes/manna" className="hud grid h-11 w-11 shrink-0 place-items-center" aria-label="Back to the episode"><ArrowLeft size={20}/></Link>
      {started && !playing && !ended && !error && <Link className="btn-quiet bg-ink px-3 text-sm" to={'/episodes/manna?resume='+time.toFixed(2)}>Visit camp</Link>}
      {started && !ended && !error && <div className="text-right text-sm"><strong>{section.title}</strong><p className="text-scroll-300">{section.reference}</p></div>}
    </header>}
    <dialog ref={book} className="film-book" aria-label="Read Exodus 16">
      <div className="sticky top-0 flex items-center justify-between bg-ink py-3"><h2 className="text-2xl">Exodus 16</h2>
        <button className="btn-quiet" aria-label="Close chapter" onClick={() => book.current?.close()}><X size={20}/></button></div>
      <Scripture reference={film.reference}/>
    </dialog>
  </main>;
}
