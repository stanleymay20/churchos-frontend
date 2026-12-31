import React from 'react';
import { X } from 'lucide-react';
import { Evidence, evidence, KIND, sources } from '../evidence/evidence';
import { Scripture } from './Scripture';

export const Points: React.FC<{ item: Evidence; full?: boolean }> = ({ item, full }) => (
  <dl className="mt-3 space-y-3">{item.points.map(p => { const s = p.source ? sources[p.source] : null; return (
    <div key={p.text}><dt className="text-sm text-scroll-300">{KIND[p.kind]}</dt><dd>{p.text}{p.references && !full && <span className="text-linen/80"> ({p.references.join('; ')})</span>}
      {s && <a className="mt-1 block text-sm underline" href={s.link} target="_blank" rel="noreferrer">{s.by}, {s.year}{s.museum ? `, ${s.museum}` : ''}. {s.period}.</a>}{full && p.references?.map(r => <Scripture key={r} reference={r} />)}</dd></div>); })}</dl>
);
/** A small card beside the object. The scene stays in view and keeps going. */
export const EvidenceCard: React.FC<{ item: Evidence | null; onClose(): void }> = ({ item, onClose }) => item && (
  <section aria-label={`Evidence: ${item.name}`} className="hud pointer-events-auto absolute right-3 top-20 max-h-[46vh] w-[min(20rem,calc(100vw-1.5rem))] overflow-y-auto p-4" tabIndex={0}>
    <div className="flex items-start justify-between gap-3"><h2 className="text-xl">{item.name}</h2><button type="button" className="grid h-11 w-11 shrink-0 place-items-center" aria-label="Close the evidence" onClick={onClose}><X aria-hidden /></button></div>
    <p className="text-linen/90">{item.made}</p><Points item={item} />
  </section>
);
export const EvidenceList: React.FC = () => <>{evidence.map(e => <section key={e.id} className="mt-8 border-t border-linen/15 pt-5"><h3 className="text-xl">{e.name}</h3><p>{e.made} <span className="text-linen/80">Support for our version: {e.strength}.</span></p><Points item={e} /></section>)}</>;
