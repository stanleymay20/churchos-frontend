import React, { useRef } from 'react';
import { Move, Square } from 'lucide-react';
import type { Exchange } from '../people/neighbours';
import type { AudioStatus } from '../people/speech';
import { SceneButton as Button } from './SceneButton';

interface Controls {
  testSound(): void; retrySound(): void; stop(): void; endTalk(): void;
  steer(forward: number, right: number): void; followUp(): void;
}

export const CheckSpeech = ({ engine, audio }: { engine: Controls | null; audio: AudioStatus }) => <>
  <button type="button" className="btn-quiet px-5" onClick={() => engine?.testSound()}>
    {audio === 'testing' ? 'Play again' : audio === 'retry' ? 'Retry sound' : 'Test sound'}
  </button>
  <span role="status" className="w-full text-sm text-linen">
    {audio === 'testing' ? 'Listen for a voice…' : audio === 'tested' ? 'The clip finished. Did you hear the voice?' :
      audio === 'retry' ? 'The voice could not start. Retry or use captions.' : 'Try a short voice clip before you enter.'}
  </span>
</>;

export function VisitControls({ engine, walking, talking, close, audio }: {
  engine: Controls | null; walking: boolean; talking: boolean; close(): void; audio: AudioStatus;
}) {
  const pointer = useRef<number | null>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const move = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (pointer.current !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2, y = e.clientY - rect.top - rect.height / 2;
    const scale = Math.max(26, Math.hypot(x, y));
    if (knob.current) knob.current.style.transform = 'translate(' + 22*x/scale + 'px,' + 22*y/scale + 'px)';
    engine?.steer(-y / scale, x / scale);
  };
  const release = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    if (knob.current) knob.current.style.transform = '';
    engine?.steer(0, 0);
  };
  return <>
    <div className="pointer-events-none absolute inset-x-0 z-10 flex flex-wrap justify-center gap-2 px-2"
      style={{ top: 'calc(max(.75rem, env(safe-area-inset-top)) + 3.25rem)' }}>
      {walking && <Button wide onClick={() => engine?.stop()}><span className="flex items-center gap-2"><Square size={15} fill="currentColor" />Stop</span></Button>}
      {talking && <Button wide onClick={() => { engine?.endTalk(); close(); }}>End talk</Button>}
      {audio === 'retry' && <Button wide onClick={() => engine?.retrySound()}>Voice unavailable · Retry</Button>}
    </div>
    <button className="visit-stick hud absolute left-3 h-20 w-20 touch-none select-none place-items-center rounded-full"
      aria-label="Drag to walk, release to stop" type="button" onPointerDown={e => {
        if (pointer.current !== null) return;
        e.currentTarget.setPointerCapture(e.pointerId); pointer.current = e.pointerId; move(e);
      }} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
      onClick={() => engine?.stop()}>
      <span ref={knob} className="grid h-10 w-10 place-items-center rounded-full bg-linen/20"><Move size={20} /></span>
    </button>
  </>;
}

export const Reply = ({ exchange, engine }: { exchange: Exchange; engine: Controls | null }) =>
  <div className="hud pointer-events-auto max-w-lg p-3 text-center" aria-live="polite">
    <p><strong className="text-scroll-300">{exchange.speaker}</strong> {exchange.text}</p>
    {exchange.question && <button className="btn-quiet mt-2" onClick={() => engine?.followUp()}>{exchange.question}</button>}
  </div>;
