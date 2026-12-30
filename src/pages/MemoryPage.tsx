import React, { useState } from 'react';
import { StudyPrivacy } from '../components/StudyPrivacy';
import { plainText, TRANSLATION } from '../data/scripture';
import { firstLetters, load, Recall, save, schedule } from '../learning/memory';
import { tabernacle } from '../learning/tabernacle';

const when = (due: number, now: number) => {
  const days = Math.ceil((due - now) / 86400000);
  return days <= 0 ? 'Ready now' : days === 1 ? 'Tomorrow' : `In ${days} days`;
};
const MemoryPage: React.FC = () => {
  const [cards, setCards] = useState(() => load(tabernacle.memoryVerses));
  const [stage, setStage] = useState(0); // 0 read, 1 first letters, 2 from memory, 3 check
  const [stored, setStored] = useState(true);
  const now = Date.now();
  const card = [...cards].sort((a, b) => a.due - b.due)[0];
  const ready = card.due <= now;
  const text = plainText(card.reference);
  const grade = (recall: Recall) => {
    const next = cards.map(c => (c.reference === card.reference ? schedule(c, recall, Date.now()) : c));
    setCards(next); setStored(save(next)); setStage(0);
  };
  return (
    <div className="page"><div className="max-w-2xl">
      <h1 className="text-3xl">Remember the Word</h1>
      {ready ? <section className="card mt-6" aria-live="polite">
        <h2 className="text-xl">{card.reference}</h2>
        <p className="my-5 min-h-[7rem] break-words text-xl leading-relaxed">{stage === 0 || stage === 3 ? text : stage === 1 ? firstLetters(text) : 'Say it aloud from memory, then check.'}</p>
        {stage < 3 ? <button type="button" className="btn" onClick={() => setStage(stage + 1)}>{['Hide some of it', 'Hide all of it', 'Check'][stage]}</button>
          : <div><p className="mb-3">How well did you remember it?</p><div className="flex flex-wrap gap-2">
            <button type="button" className="btn-quiet" onClick={() => grade('again')}>Not yet</button>
            <button type="button" className="btn-quiet" onClick={() => grade('hard')}>With some help</button>
            <button type="button" className="btn" onClick={() => grade('good')}>Word for word</button></div></div>}
      </section> : <p className="card mt-6" role="status">Nothing to review right now. {card.reference} comes back next.</p>}
      {!stored && <p role="alert" className="mt-3 text-scroll-300">This browser is blocking storage, so your schedule will not be kept.</p>}
      <h2 className="mb-2 mt-8 text-xl">Your verses</h2>
      <ul className="divide-y divide-linen/10">{cards.map(c => <li key={c.reference} className="flex justify-between py-3"><span>{c.reference}</span><span className="text-linen/70">{when(c.due, now)}</span></li>)}</ul>
      <p className="mt-6 text-sm text-linen/70">{TRANSLATION}. Your schedule stays in this browser and is not a score.</p>
      <StudyPrivacy onChange={() => { setCards(load(tabernacle.memoryVerses)); setStage(0); }} />
    </div></div>
  );
};
export default MemoryPage;
