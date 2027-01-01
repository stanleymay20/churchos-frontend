import React from 'react';
import { sinai } from '../data/events.sinai';
import { State, STATES } from '../story/events';

/** The questions the scene has raised so far, each with a fair way to its answer. No score, and nothing is counted. */
export const Wondering: React.FC<{ items: { id: string; state: State }[] }> = ({ items }) => {
  const open = items.filter(i => STATES.indexOf(i.state) >= 2 && sinai.find(e => e.id === i.id)?.question);
  return <><h2 className="mt-4 text-3xl">What you may be wondering</h2>{!open.length && <p className="mt-2">Nothing yet. Stand still for a moment and watch.</p>}
    {open.map(i => { const e = sinai.find(x => x.id === i.id)!, answered = STATES.indexOf(i.state) >= STATES.indexOf('RESOLUTION'); return <section key={e.id} className="mt-6"><h3 className="text-xl">{e.question}</h3>
      {answered ? <><p className="mt-1">{e.resolution}{e.references.length > 0 && <span className="text-linen/80"> ({e.references.join('; ')})</span>}</p>{e.apply && <p className="mt-1 text-linen/85">For you: {e.apply}</p>}<p className="mt-1 text-sm text-linen/80">{e.fiction}</p></> : <ul className="mt-1 list-disc pl-5 text-linen/85">{e.actions.map(a => <li key={a}>{a}</li>)}</ul>}</section>; })}</>;
};
