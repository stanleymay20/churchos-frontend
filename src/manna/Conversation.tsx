import React, { useEffect, useRef, useState } from 'react';
import { Scripture } from '../components/Scripture';
import { Answer, answer, inEgypt, prompts, Speaker, speakers } from './questions';
import { getIndex, isReference, lookup, Reading } from './reader';

type Props = { initial: Speaker; day: number; close(): void };
export function Conversation({ initial, day, close }: Props) {
  const box = useRef<HTMLDialogElement>(null), field = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const speech = useRef<SpeechSynthesisUtterance>(), turn = useRef(0);
  const [speaker, select] = useState(initial), [response, show] = useState<Answer>();
  const [query, type] = useState(''), [last, remember] = useState('');
  const [readings, display] = useState<Reading[]>([]), [notice, explain] = useState('');
  const [listening, play] = useState(false), [error, warn] = useState('');
  const egypt = inEgypt(speaker);
  const stop = () => {
    if (speech.current) { speech.current = undefined; window.speechSynthesis?.cancel(); }
    play(false);
  };
  useEffect(() => {
    const node = box.current!, token = turn;
    node.showModal();
    const hidden = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', hidden);
    return () => {
      token.current++;
      document.removeEventListener('visibilitychange', hidden);
      if (speech.current) { speech.current = undefined; window.speechSynthesis?.cancel(); }
      node.close();
    };
  }, []);
  const listen = () => {
    stop();
    const fallback = () => { warn('No local English voice could play. The reply is printed here.'); play(false); };
    const voice = window.speechSynthesis?.getVoices().find(v => v.localService && /^en(-|_|$)/.test(v.lang));
    if (!voice || !window.SpeechSynthesisUtterance || !response?.line) return fallback();
    try {
      const u = new SpeechSynthesisUtterance(speakers[speaker] + '. Dramatisation. ' + response.line);
      u.voice = voice; u.lang = voice.lang;
      u.onend = () => { if (speech.current === u) { speech.current = undefined; play(false); } };
      u.onerror = () => { if (speech.current === u) { speech.current = undefined; fallback(); } };
      speech.current = u; play(true); warn(''); window.speechSynthesis.speak(u);
    } catch { fallback(); }
  };
  function reset() {
    stop(); warn(''); display([]); explain(''); type(''); show(undefined); remember('');
    if (panel.current) panel.current.scrollTop = 0;
    field.current?.blur();
    return ++turn.current;
  }
  async function search(raw: string) {
    const id = reset(); remember(raw); explain('Opening the World English Bible…');
    try {
      const index = await getIndex();
      if (turn.current !== id) return;
      const found = lookup(index, raw);
      display(found);
      explain(found.length ? (isReference(raw) ? 'World English Bible' : 'Matching verses · World English Bible · Read in context')
        : 'No complete match in this edition. Try one or two key words, or a full book name and up to 30 verses, such as John 6:31-35.');
    } catch { if (turn.current === id) explain('The reader could not load. Check the connection and try again.'); }
  }
  function ask(raw: string, who = speaker) {
    const q = raw.trim();
    if (!q) return;
    if (isReference(q)) { void search(q); return; }
    const result = answer(who, q, day, response?.topic);
    reset(); show(result); remember(q);
  }
  function switchTo(who: Speaker) {
    select(who);
    if (response?.topic && inEgypt(who) === egypt) ask(response.title, who);
    else reset();
  }
  return <dialog ref={box} onCancel={event => { event.preventDefault(); close(); }}
    onKeyDown={event => event.stopPropagation()} aria-label="Ask a character"
    className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto w-full max-w-xl rounded-t-3xl border border-linen/20 bg-ink/95 text-linen backdrop:bg-black/20 sm:bottom-4 sm:rounded-3xl">
    <div className="flex max-h-[85dvh] flex-col p-4" style={{paddingBottom: 'max(1rem,env(safe-area-inset-bottom))'}}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl">Ask a character</h2>
        <button className="btn-quiet" onClick={close}>End talk</button>
      </div>
      <div className="my-3 flex items-center gap-3">
        <select className="field max-w-[48%]" aria-label="Character" value={speaker} onChange={event => switchTo(event.target.value as Speaker)}>
          <optgroup label="At camp · Exodus 16">{(['noa','elon','gran','neighbour'] as Speaker[]).map(k => <option value={k} key={k}>{speakers[k]}</option>)}</optgroup>
          <optgroup label="Earlier in Egypt · Exodus 5"><option value="moses">Moses</option><option value="pharaoh">Pharaoh</option></optgroup>
        </select>
        <span className="text-sm text-scroll-300">{egypt ? 'Earlier in Egypt · Ex 5' : 'At camp · Ex 16'}<br/>Scripted preview</span>
      </div>
      <div ref={panel} className="min-h-0 overflow-y-auto overscroll-contain pb-2">
        {!last && <p className="mb-3 text-linen/85">Ask about manna or the earlier clash in Egypt. Switch speakers to compare. For any book, enter a reference like John 3:16.</p>}
        <div aria-live="polite">
          {last && <p className="mb-2 break-words text-sm text-linen/75">You · {last}</p>}
          {response && <>
            {response.topic && response.title !== last && <p className="mb-2 text-sm text-linen/75">Matched question · {response.title}</p>}
            {response.line && <div className="mb-3 border-l-2 border-scroll-400 pl-3">
              <strong className="text-scroll-300">{speakers[speaker]} · {speaker === 'pharaoh' ? 'Oppressor’s viewpoint' : 'Dramatisation'}</strong>
              <p className="mt-1 text-lg">{response.line}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button className="btn-quiet" onClick={listening ? stop : listen}>{listening ? 'Stop voice' : 'Read aloud'}</button>
                {egypt && <button className="btn-quiet" onClick={() => switchTo(speaker === 'pharaoh' ? 'moses' : 'pharaoh')}>Ask {speaker === 'pharaoh' ? 'Moses' : 'Pharaoh'}</button>}
              </div>
              {error && <p role="status" className="mt-2 text-sm">{error}</p>}
            </div>}
            <strong className="text-scroll-300">{response.topic ? (response.deeper ? 'Study guide · Going deeper' : 'Scripture check') : response.title}</strong>
            <p className="my-1">{response.note}</p>
            {response.refs.map(r => <details key={r}><summary className="cursor-pointer py-3 text-scroll-300">Read {r}</summary><Scripture reference={r}/></details>)}
          </>}
          {notice && <p className="my-2 text-scroll-300">{notice}</p>}
          {readings.map(r => <p className="mb-3" key={r.reference}><strong>{r.reference}</strong> {r.text}</p>)}
        </div>
        {response && !response.refs.length && <button className="btn-quiet my-2" onClick={() => search(last)}>Find matching verses</button>}
        <div className="flex flex-wrap gap-2">
          {response?.line && <button className="btn-quiet" onClick={() => ask('Why?')}>Why?</button>}
          {(response?.follow ? [response.follow] : prompts(speaker).slice(0,3)).map(q => <button key={q} className="btn-quiet text-left" onClick={() => ask(q)}>{q}</button>)}
          {!egypt && !response && !last && <button className="btn-quiet" onClick={() => {select('pharaoh'); ask(prompts('pharaoh')[0], 'pharaoh');}}>Hear Pharaoh’s objection</button>}
          {egypt && response?.line && <button className="btn-quiet" onClick={() => ask('Why was Pharaoh’s heart hardened?')}>Why was Pharaoh’s heart hardened?</button>}
          {last && <button className="btn-quiet" onClick={reset}>Start over</button>}
        </div>
        <p className="mt-2 text-xs text-linen/75">Dramatised replies are invented. The study notes await review. Your questions stay on this device.</p>
      </div>
      <form className="flex gap-2 border-t border-linen/15 pt-3" onSubmit={event => {event.preventDefault();ask(query);}}>
        <input ref={field} className="field min-w-0" maxLength={240} autoComplete="off" placeholder="Ask why or enter a verse" aria-label="Your question" value={query} onChange={event => type(event.target.value)}/>
        <button className="btn" type="submit" disabled={!query.trim()}>Ask</button>
      </form>
    </div>
  </dialog>;
}
