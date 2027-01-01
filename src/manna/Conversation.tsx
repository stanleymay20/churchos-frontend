import { beat, creationAnswer } from '../creation/chapter';
import { Link } from 'react-router';
import { contextAnswer, questions, Selection } from '../bible/encounter';
import { resolve } from '../bible/catalog';
import { Portrait, Performance } from './Portrait';
import { isWitness, moment, otherMoment, witnessNames, Witness } from './witnesses';
import { Mic, Square, Volume2 } from 'lucide-react';
import { useDictation } from './dictation';
import { spokenReference } from './spokenReference';
import React, { useEffect, useRef, useState } from 'react';
import { Scripture } from '../components/Scripture';
import { Answer, answer, inEgypt, prompts, Speaker, speakers } from './questions';
import { getIndex, isReference, lookup, Reading } from './reader';

type Props = { passage?: Selection; initial: Speaker; day: number; sound: boolean; close(): void };
export function Conversation({ passage, initial, day, sound, close }: Props) {
  const box = useRef<HTMLDialogElement>(null), field = useRef<HTMLTextAreaElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const speech = useRef<SpeechSynthesisUtterance>(), turn = useRef(0);
  const [performanceCue, perform] = useState<Performance>();
  const [speaker, select] = useState(initial), [response, show] = useState<Answer>();
  const [query, type] = useState(''), [last, remember] = useState('');
  const [readings, display] = useState<Reading[]>([]), [notice, explain] = useState('');
  const [listening, play] = useState(false), [error, warn] = useState('');
  const mic = useDictation(type);
  const [speakReply, setSpeakReply] = useState(sound);
  const egypt = inEgypt(speaker);
  const witness = isWitness(speaker) ? speaker : undefined;
  const alternate = witness && otherMoment[witness];
  const stop = () => {
    if (speech.current) { speech.current = undefined; window.speechSynthesis?.cancel(); }
    play(false); perform(undefined);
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
  function studyAudio(result: Answer) {
    return 'Bible study guide. ' + result.note + (result.refs.length ? ' Read ' + result.refs.join(' and ') + '.' : '');
  }
  const listen = (words: string, character = false) => {
    stop();
    const fallback = () => { warn('No local English voice could play. The reply is printed here.'); play(false); perform(undefined); };
    const voice = window.speechSynthesis?.getVoices().find(v => v.localService && /^en(-|_|$)/.test(v.lang));
    if (!voice || !window.SpeechSynthesisUtterance || !words) return fallback();
    try {
      const u = new SpeechSynthesisUtterance(words);
      u.voice = voice; u.lang = voice.lang;
      if (character) {
        const pace: Partial<Record<Speaker,number>> = {joseph:.94, saul:1.04, saulLater:.9, peterEarly:1.07, peter:.95, paul:.97, gran:.91};
        u.rate = pace[speaker] || 1;
        u.onstart = () => { if (speech.current === u) perform({text:words,started:performance.now()}); };
      }
      u.onend = () => { if (speech.current === u) { speech.current = undefined; play(false); perform(undefined); } };
      u.onerror = () => { if (speech.current === u) { speech.current = undefined; fallback(); } };
      speech.current = u; play(true); warn(''); window.speechSynthesis.speak(u);
    } catch { fallback(); }
  };
  function reset() {
    stop(); mic.cancel(); warn(''); display([]); explain(''); type(''); show(undefined); remember('');
    if (panel.current) panel.current.scrollTop = 0;
    field.current?.blur();
    return ++turn.current;
  }
  async function search(raw: string, aloud = false) {
    const id = reset(); remember(raw); explain('Opening the World English Bible…');
    try {
      const index = await getIndex();
      if (turn.current !== id) return;
      const found = lookup(index, raw);
      display(found);
      if (aloud && found.length) listen(found.map(r => r.reference + '. ' + r.text).join(' '));
      explain(found.length ? (isReference(raw) ? 'World English Bible' : 'Matching verses · World English Bible · Read in context')
        : 'No complete match in this edition. Try one or two key words, or a full book name and up to 30 verses, such as John 6:31-35.');
    } catch { if (turn.current === id) explain('The reader could not load. Check the connection and try again.'); }
  }
  function ask(raw: string, who = speaker) {
    const q = spokenReference(raw.trim());
    const aloud = mic.stage === 'review' && speakReply && raw === query;
    if (!q) return;
    if (isReference(q)) { void search(q, aloud); return; }
    if (passage) {
      const meaning = /^(?:what does (?:this|it|this verse) mean|explain this(?: verse)?)\??$/i.test(q);
      const guideAnswer=creation && creationAnswer(q,passage.n);
      if(guideAnswer) {
        const rows=guideAnswer.numbers.map(i=>({reference:passage.entries[i-1].ref,text:passage.entries[i-1].text}));
        reset();remember(q);display(rows);explain('Genesis study guide · '+guideAnswer.message);
        if(aloud) listen('Study guide. '+guideAnswer.message);
        return;
      }
      const local = contextAnswer(passage,meaning?'Show context':q);
      if (local) {
        const guide = local.length ? (meaning ? 'Consider the surrounding words. '+questions[passage.book.id] : 'Passage guide · '+passage.book.title+' '+passage.c) : 'No result in this chapter. Try “Show context” or a shorter search.';
        reset(); remember(q); display(local); explain(guide);
        if(aloud) listen([guide,...local.map(r=>r.reference+'. '+r.text)].join(' '));
        return;
      }
    }
    const result = answer(who, q, day, response?.topic);
    reset(); show(result); remember(q);
    if (aloud) listen(result.line || studyAudio(result), !!result.line);
  }
  function switchTo(who: Speaker) {
    select(who);
    if (query.trim()) { reset(); type(query); return; }
    if (response?.topic && !response.study && ((response.topic === 'voice/harm' && isWitness(who))
      || (!response.topic.startsWith('voice/') && !witness && !isWitness(who) && inEgypt(who) === egypt))) {
      ask(response.title, who);
    } else reset();
  }
  const creation=passage?.book.id==='GEN' && passage.c===1?beat(passage.n):undefined;
  const checking = mic.stage === 'confirm' || mic.active;
  const spoken = response ? response.line || studyAudio(response) : readings.map(r => r.reference + '. ' + r.text).join(' ');
  return <dialog ref={box} onCancel={event => { event.preventDefault(); close(); }}
    onKeyDown={event => event.stopPropagation()} aria-label="Ask a character"
    className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto w-full max-w-xl rounded-t-3xl border border-linen/20 bg-ink/95 text-linen backdrop:bg-black/20 sm:bottom-4 sm:rounded-3xl">
    <div className="flex max-h-[85dvh] flex-col p-4" style={{paddingBottom: 'max(1rem,env(safe-area-inset-bottom))'}}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl">Ask a character</h2>
        <button className="btn-quiet" onClick={close}>End talk</button>
      </div>
      <div className="my-2 flex items-center gap-3">
        <Portrait speaker={speaker} speech={performanceCue}/>
        <div className="min-w-0 flex-1">
        <select disabled={checking} className="field w-full" aria-label="Character" value={speaker} onChange={event => switchTo(event.target.value as Speaker)}>
          <optgroup label="At camp · Exodus 16">{(['noa','elon','gran','neighbour'] as Speaker[]).map(k => <option value={k} key={k}>{speakers[k]}</option>)}</optgroup>
          <optgroup label="Earlier in Egypt · Exodus 5"><option value="moses">Moses</option><option value="pharaoh">Pharaoh</option></optgroup>
          <optgroup label="Bible encounters">{(Object.keys(witnessNames) as Witness[]).map(k => <option value={k} key={k}>{speakers[k]}</option>)}</optgroup>
        </select>
        <span className="text-sm text-scroll-300">{witness ? moment[witness] : egypt ? 'Earlier in Egypt · Ex 5' : 'At camp · Ex 16'} · Scripted</span>
        </div>
      </div>
      {checking ? <div className="min-h-0 overflow-y-auto py-2">
        {mic.stage === 'confirm' ? <>
          <h3 className="text-xl">Speak your question</h3>
          <p className="mt-2">Your browser may send audio to its speech service. ChurchOS does not save recordings or questions. Type instead for private matters.</p>
          {mic.localOption && <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={mic.local} onChange={event => mic.requireLocal(event.target.checked)}/> Require on-device recognition</label>}
          <p className="my-2 text-sm text-linen/80">English · Up to 30 seconds. Review the words before asking. A new transcript replaces the draft.</p>
          <div className="flex gap-2">
            <button type="button" className="btn" onClick={mic.start}><Mic size={18}/> Start listening</button>
            <button type="button" className="btn-quiet" onClick={mic.cancel}>Cancel</button>
          </div>
        </> : <>
          <p role="status" className="flex items-center gap-2 text-scroll-300"><Mic size={20}/>{mic.stage === 'starting' ? 'Waiting for microphone permission…' : mic.stage === 'finishing' ? 'Finishing…' : 'Listening…'}</p>
          <p className="my-3 break-words">{mic.preview || 'Speak one question at a time.'}</p>
          <div className="flex gap-2">
            {mic.stage === 'listening' && <button className="btn" onClick={mic.finish}><Square size={16}/> Stop listening</button>}
            <button className="btn-quiet" onClick={mic.cancel}>Cancel</button>
          </div>
        </>}
      </div> : <div ref={panel} className="min-h-0 overflow-y-auto overscroll-contain pb-2">
        {passage && !last && <section className="mb-3">
          <h3 className="text-scroll-300">{passage.entries[passage.n-1].ref} · Passage guide</h3>
          <div className="my-2 flex flex-wrap gap-1">
            {creation && <button className="btn-quiet px-2 text-sm" onClick={()=>ask(creation.prompt)}>{creation.prompt}</button>}
            {['Read this verse','Show context',...(passage.n>1?['What came before?']:[]),...(passage.n<passage.entries.length?['What comes next?']:[])].map(q=>
              <button key={q} className="btn-quiet px-2 text-sm" onClick={()=>ask(q)}>{q}</button>)}
          </div>
          <p>Speak or type “Find” and a word to search this chapter. Characters answer scripted questions from their own stories.</p>
        </section>}
        {!passage && !last && <p className="mb-3 text-linen/85">Speak or type a question. Try forgiveness, worry, unanswered prayer or a passage like John 3:16. The study guide handles questions beyond the scene.</p>}
        {alternate && <button className="btn-quiet mb-2" onClick={() => switchTo(alternate)}>Meet {alternate.startsWith('peter') ? 'Peter' : 'Saul'} {alternate === 'peter' || alternate === 'saulLater' ? 'later' : 'earlier'}</button>}
        <div aria-live="polite">
          {last && <p className="mb-2 break-words text-sm text-linen/75">You · {last}</p>}
          {response && <>
            {!response.study && response.topic && response.title !== last && <p className="mb-2 text-sm text-linen/75">Matched question · {response.title}</p>}
            {response.line && <div className="mb-3 border-l-2 border-scroll-400 pl-3">
              <strong className="text-scroll-300">{speakers[speaker]} · {speaker === 'pharaoh' ? 'Oppressor’s viewpoint' : speaker === 'saul' ? 'Saul’s perspective · Caution' : 'Dramatisation'}</strong>
              <p className="mt-1 text-lg">{response.line}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {response.topic === 'voice/harm' && (['joseph','saul','peter','david','paul'] as Witness[]).filter(k => k !== speaker).slice(0,3).map(k => <button key={k} className="btn-quiet" onClick={() => switchTo(k)}>Ask {speakers[k]}</button>)}
                {egypt && !response.topic?.startsWith('voice/') && <button className="btn-quiet" onClick={() => switchTo(speaker === 'pharaoh' ? 'moses' : 'pharaoh')}>Ask {speaker === 'pharaoh' ? 'Moses' : 'Pharaoh'}</button>}
              </div>
            </div>}
            <strong className="text-scroll-300">{response.study ? 'Bible study · ' + response.title : response.topic ? (response.deeper ? 'Study guide · Going deeper' : 'Scripture check') : response.title}</strong>
            <p className="my-1">{response.note}</p>
            {response.refs.map(r => <details key={r}><summary className="cursor-pointer py-3 text-scroll-300">Read {r}</summary><Scripture reference={r}/></details>)}
          </>}
          {notice && <p className="my-2 text-scroll-300">{notice}</p>}
          {readings.map(r => <p className="mb-3" key={r.reference}><Link className="font-bold text-scroll-300 underline" to={resolve(r.reference) || '/bible'}>{r.reference}</Link> {r.text}</p>)}
        </div>
        {response && !response.refs.length && <button className="btn-quiet my-2" onClick={() => search(last)}>Find matching verses</button>}
        <div className="flex flex-wrap gap-2">
          {!last && !witness && <button className="btn-quiet" onClick={() => {select('joseph'); ask(prompts('joseph')[0], 'joseph');}}>Ask Joseph about forgiveness</button>}
          {((response?.line && !response.deeper) || (response?.study && !response.deeper)) && <button className="btn-quiet" onClick={() => ask('Why?')}>Why?</button>}
          {!response?.study && (response?.follow ? [response.follow] : prompts(speaker).slice(0,witness ? 4 : 3)).map(q => <button key={q} className="btn-quiet text-left" onClick={() => ask(q)}>{q}</button>)}
          {!egypt && !witness && !response && !last && <button className="btn-quiet" onClick={() => {select('pharaoh'); ask(prompts('pharaoh')[0], 'pharaoh');}}>Hear Pharaoh’s objection</button>}
          {!last && <button className="btn-quiet" onClick={() => ask('Why does God not answer my prayers?')}>Why does God not answer my prayers?</button>}
          {egypt && response?.line && <button className="btn-quiet" onClick={() => ask('Why was Pharaoh’s heart hardened?')}>Why was Pharaoh’s heart hardened?</button>}
          {last && <button className="btn-quiet" onClick={reset}>Start over</button>}
        </div>
        <p className="mt-2 text-xs text-linen/75">Casting and dramatised replies are imagined. Study notes await review. ChurchOS does not save questions.</p>
      </div>}
      {!checking && <>
      {spoken && <div className="flex flex-wrap items-center gap-2 py-1">
        <button className="btn-quiet" onClick={listening ? stop : () => listen(spoken, !!response?.line)}><Volume2 size={17}/>{listening ? 'Stop voice' : 'Read aloud'}</button>
        {response?.line && !listening && <button className="btn-quiet" onClick={() => listen(studyAudio(response))}>Hear study guide</button>}
        {error && <span role="status" className="flex-1 text-sm">{error}</span>}
      </div>}
      {mic.message && <p role="status" className="py-1 text-sm text-scroll-300">{mic.message}</p>}
      {mic.stage === 'review' && <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={speakReply} onChange={event => setSpeakReply(event.target.checked)}/> Speak the reply aloud</label>}
      <form className="flex shrink-0 gap-2 border-t border-linen/15 pt-3" onSubmit={event => {event.preventDefault();ask(query);}}>
        <button className="btn-quiet shrink-0 px-3" type="button" aria-label="Use microphone" onClick={() => { stop(); warn(''); mic.prepare(); }}><Mic size={20}/></button>
        <textarea ref={field} rows={mic.stage === 'review' ? 3 : 1} className="field min-w-0 resize-none" maxLength={240} autoComplete="off" placeholder="Your question" aria-label="Your question" value={query} onChange={event => type(event.target.value)}
          onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); ask(query); } }}/>
        <button className="btn" type="submit" disabled={!query.trim()}>Ask</button>
      </form></>}
    </div>
  </dialog>;
}
