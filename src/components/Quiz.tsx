import React, { useState } from 'react';
import { answered, loadProgress, saveProgress } from '../learning/review';
import { Question } from '../learning/types';

export const Quiz: React.FC<{ questions: Question[]; onDone?: () => void }> = ({ questions, onDone }) => {
  const [picked, setPicked] = useState<Record<string, number>>({});
  const missed = questions.filter(q => picked[q.id] !== undefined && picked[q.id] !== q.answer);
  const done = questions.length > 0 && Object.keys(picked).length === questions.length;
  const pick = (q: Question, i: number) => { saveProgress(answered(loadProgress(), q.id, i === q.answer, Date.now())); setPicked(p => ({ ...p, [q.id]: i })); };
  return (
    <div className="space-y-8">
      {questions.map((q, n) => {
        const answer = picked[q.id];
        return (
          <fieldset key={q.id}><legend className="mb-3 font-semibold">{n + 1}. {q.prompt}</legend>
            <div className="space-y-2">{q.options.map((o, i) => (
              <button type="button" key={o} disabled={answer !== undefined} onClick={() => pick(q, i)}
                className={`block min-h-[44px] w-full rounded-xl border px-4 py-2 text-left ${answer !== undefined && i === q.answer ? 'border-scroll-400 bg-scroll-400/15' : 'border-linen/25'} ${answer === undefined ? 'hover:bg-linen/10' : ''}`}>
                {o}{answer !== undefined && i === q.answer && <span className="text-scroll-300"> (correct)</span>}{answer === i && i !== q.answer && <span className="text-linen/80"> (your answer)</span>}
              </button>))}</div>
            <div aria-live="polite">{answer !== undefined && <p className="mt-3 text-linen/90">{answer === q.answer ? 'Yes. ' : 'Not quite. '}{q.why} <span className="text-linen/80">({q.reference})</span></p>}</div>
          </fieldset>);
      })}
      {done && <div className="card" role="status">
        <p>{missed.length === 0 ? 'You recalled every point.' : `Worth another look: ${missed.map(q => q.reference).join('; ')}. These will come back sooner in your review.`} This checks what you remember of the passage. It is not a measure of faith.</p>
        <button type="button" className="btn-quiet mt-3" onClick={() => { setPicked({}); onDone?.(); }}>{onDone ? 'Finish' : 'Try again'}</button></div>}
    </div>
  );
};
