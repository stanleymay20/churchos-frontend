import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { Activity as Work, KIND, Kind } from '../learning/activities';
import { answered, loadProgress, saveProgress } from '../learning/review';
import { Quiz } from './Quiz';
import { Scripture } from './Scripture';

const mix = <T,>(a: T[]): T[] => { const b = a.map((x, i) => ({ x, k: (i * 7 + 3) % a.length + i * 0.01 })).sort((p, q) => p.k - q.k).map(p => p.x); return b.every((x, i) => x === a[i]) ? [...b.slice(1), b[0]] : b; };
const Ref: React.FC<{ r?: string }> = ({ r }) => (r ? <span className="text-linen/80"> ({r})</span> : null);

const Order: React.FC<{ work: Extract<Work, { kind: 'order' }> }> = ({ work }) => {
  const [list, setList] = useState(() => mix(work.items)), [checked, setChecked] = useState(false), right = list.every((x, i) => x === work.items[i]);
  const move = (i: number, by: number) => { const n = [...list]; [n[i], n[i + by]] = [n[i + by], n[i]]; setList(n); setChecked(false); };
  return <div><p className="mb-3 font-semibold">{work.prompt}</p><ol className="space-y-2">{list.map((x, i) => <li key={x.text} className={`flex items-center gap-2 rounded-xl border p-2 pl-4 ${checked && x === work.items[i] ? 'border-scroll-400 bg-scroll-400/15' : 'border-linen/25'}`}><span className="flex-1">{x.text}{checked && <Ref r={x.reference} />}</span>
    <button type="button" className="btn-quiet px-2" disabled={i === 0} aria-label={`Move up: ${x.text}`} onClick={() => move(i, -1)}><ArrowUp className="h-5 w-5" aria-hidden /></button><button type="button" className="btn-quiet px-2" disabled={i === list.length - 1} aria-label={`Move down: ${x.text}`} onClick={() => move(i, 1)}><ArrowDown className="h-5 w-5" aria-hidden /></button></li>)}</ol>
    <button type="button" className="btn mt-4" onClick={() => setChecked(true)}>Check the order</button><p aria-live="polite" className="mt-3">{checked && (right ? `Yes. ${work.why}` : 'Not yet. The marked ones are in place. Read the passages and try again.')}</p></div>;
};
const Sort: React.FC<{ work: Extract<Work, { kind: 'sort' }> }> = ({ work }) => {
  const [picked, setPicked] = useState<Record<string, Kind>>({});
  const pick = (id: string, k: Kind, answer: Kind) => { setPicked({ ...picked, [id]: k }); saveProgress(answered(loadProgress(), id, k === answer, Date.now())); };
  return <div><p className="mb-3 font-semibold">{work.prompt}</p><div className="space-y-6">{work.items.map(x => <fieldset key={x.id}><legend className="mb-2">{x.text}</legend><div className="flex flex-wrap gap-2">{work.choices.map(k => <button type="button" key={k} disabled={Boolean(picked[x.id])} aria-pressed={picked[x.id] === k} className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm ${picked[x.id] && k === x.answer ? 'border-scroll-400 bg-scroll-400/15' : 'border-linen/25'}`} onClick={() => pick(x.id, k, x.answer)}>{KIND[k]}{picked[x.id] && k === x.answer ? ' (best fit)' : ''}</button>)}</div>
    <p aria-live="polite" className="mt-2">{picked[x.id] && <>{x.why}<Ref r={x.reference} /></>}</p></fieldset>)}</div></div>;
};
const Respond: React.FC<{ work: Extract<Work, { kind: 'respond' }> }> = ({ work }) => {
  const [text, setText] = useState(''), [show, setShow] = useState(false);
  return <div><p>{work.situation}</p><ul className="mt-3 list-disc space-y-1 pl-5">{work.prompts.map(p => <li key={p}>{p}</li>)}</ul><label className="mt-4 block">Your notes<textarea className="field mt-1 h-32" value={text} onChange={e => setText(e.target.value)} autoComplete="off" /></label><p className="mt-1 text-sm text-linen/80">Not saved, sent or marked. There is more than one good answer.</p>
    <button type="button" className="btn mt-3" aria-expanded={show} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} things to weigh</button>{show && <div className="mt-4"><ul className="list-disc space-y-1 pl-5">{work.consider.map(c => <li key={c.text}>{c.text}<Ref r={c.reference} /></li>)}</ul><h3 className="mt-5 text-lg">A teaching outline to adapt</h3><ol className="mt-2 list-decimal space-y-1 pl-5">{work.outline.map(o => <li key={o}>{o}</li>)}</ol></div>}</div>;
};
/** The work for one level. Each level asks for something different. */
export const Activity: React.FC<{ work: Work }> = ({ work }) => {
  const key = useMemo(() => JSON.stringify(work).slice(0, 80), [work]);
  if (work.kind === 'order') return <Order key={key} work={work} />; if (work.kind === 'sort') return <Sort key={key} work={work} />; if (work.kind === 'respond') return <Respond key={key} work={work} />;
  return <div key={key}><p className="mb-3 font-semibold">{work.prompt}</p><div className="md:grid md:grid-cols-2 md:gap-4">{work.passages.map(p => <Scripture key={p} reference={p} />)}</div><Quiz questions={work.questions} /></div>;
};
