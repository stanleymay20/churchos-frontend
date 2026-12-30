import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Moon, X } from 'lucide-react';
import { passage, TRANSLATION } from '../data/scripture';
import { tabernacle as lesson } from '../learning/tabernacle';

const SIZES = [1, 1.3, 1.65];
/** Slides for a room, moved by touch, keyboard, clicker or screen reader. Works with or without the 3D scene. */
export const Presenter: React.FC<{ index: number; onIndex(i: number): void; onStop(): void; scene: boolean }> = ({ index, onIndex, onStop, scene }) => {
  const [slide, setSlide] = useState(-1), [blank, setBlank] = useState(false), [size, setSize] = useState(0), box = useRef<HTMLDivElement>(null), station = lesson.stations[index], last = station.passages.length - 1;
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  const forward = useCallback(() => { setBlank(false); if (slide < last) setSlide(slide + 1); else if (index < lesson.stations.length - 1) { setSlide(-1); onIndex(index + 1); } }, [slide, last, index, onIndex]);
  const back = useCallback(() => { setBlank(false); if (slide > -1) setSlide(slide - 1); else if (index > 0) { setSlide(-1); onIndex(index - 1); } }, [slide, index, onIndex]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const button = (e.target as HTMLElement).tagName === 'BUTTON' && [' ', 'Enter'].includes(e.key); if (button) return; // the button itself answers
      if (e.key === 'Escape') onStop(); else if (e.key.toLowerCase() === 'b' || e.key === '.') setBlank(b => !b);
      else if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) forward(); else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) back(); else if (e.key === '+' || e.key === '=') setSize(s => Math.min(2, s + 1)); else if (e.key === '-') setSize(s => Math.max(0, s - 1)); else return;
      e.preventDefault(); e.stopPropagation();
    };
    window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true);
  }, [forward, back, onStop]);
  const verses = slide >= 0 ? passage(station.passages[slide]) : [], long = verses.reduce((n, v) => n + v.text.length, 0), at = (px: number, vw: number, max: number) => ({ fontSize: `calc(${SIZES[size]} * clamp(${px}rem, ${vw}vw, ${max}rem))` });
  const first = index === 0 && slide === -1, end = index === lesson.stations.length - 1 && slide === last;
  return (
    <div ref={box} tabIndex={-1} role="region" aria-label="Presentation" className={`absolute inset-0 outline-none ${blank ? 'bg-black' : slide >= 0 || !scene ? 'bg-ink/90' : ''}`}>
      {!blank && <div className="h-full overflow-y-auto pb-20" aria-live="polite">{slide >= 0
        ? <div className="grid min-h-full place-items-center p-[5vw]"><figure className="max-w-6xl"><blockquote className="leading-snug" style={long > 700 ? at(1, 1.9, 2.1) : long > 320 ? at(1.1, 2.5, 3) : at(1.3, 3.4, 4.2)}>{verses.map(v => <span key={v.verse}>{v.text} </span>)}</blockquote><figcaption className="mt-4 text-linen/90" style={at(1, 1.5, 1.8)}>{station.passages[slide]}, {TRANSLATION}</figcaption></figure></div>
        : <div className="flex min-h-full flex-col justify-end bg-gradient-to-t from-ink to-transparent p-[4vw] pb-24"><h1 style={at(1.6, 4.4, 5)}>{station.name}</h1><p className="mt-2 max-w-5xl" style={at(1, 1.9, 2.2)}>{station.summary}</p></div>}</div>}
      {blank && <p className="sr-only" role="status">The screen is blank.</p>}
      <div className={`absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 p-3 transition-opacity ${blank ? 'opacity-20 focus-within:opacity-100 hover:opacity-100' : 'opacity-80 focus-within:opacity-100 hover:opacity-100'}`}>
        <button type="button" className="hud grid h-12 w-12 place-items-center disabled:opacity-40" aria-label="Back" disabled={first} onClick={back}><ChevronLeft aria-hidden /></button>
        <span className="hud px-3 py-2 text-sm">Stop {index + 1} of {lesson.stations.length}{slide >= 0 ? `, passage ${slide + 1} of ${last + 1}` : ''}</span>
        <button type="button" className="hud grid h-12 w-12 place-items-center disabled:opacity-40" aria-label="Forward" disabled={end} onClick={forward}><ChevronRight aria-hidden /></button>
        <button type="button" className="hud h-12 px-4 font-semibold" aria-label={`Text size ${size + 1} of 3`} onClick={() => setSize((size + 1) % 3)}>A{'+'.repeat(size)}</button>
        <button type="button" className="hud grid h-12 w-12 place-items-center" aria-label="Blank the screen" aria-pressed={blank} onClick={() => setBlank(!blank)}><Moon aria-hidden /></button>
        <button type="button" className="hud grid h-12 w-12 place-items-center" aria-label="Stop presenting" onClick={onStop}><X aria-hidden /></button>
      </div>
    </div>
  );
};
