import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Scripture } from '../components/Scripture';
import { tabernacle as lesson } from '../learning/tabernacle';
import { Level } from '../learning/types';

const LEVELS: [Level, string][] = [['beginner', 'New to this'], ['intermediate', 'Going deeper'], ['advanced', 'Advanced']];
const Section: React.FC<{ id?: string; title: string; children: React.ReactNode }> = ({ id, title, children }) => (
  <section id={id} className="mt-10 scroll-mt-20"><h2 className="mb-3 text-2xl">{title}</h2>{children}</section>
);
const List: React.FC<{ items: string[] }> = ({ items }) => <ul className="list-disc space-y-2 pl-5">{items.map(i => <li key={i}>{i}</li>)}</ul>;
const Paragraphs: React.FC<{ items: string[] }> = ({ items }) => <div className="space-y-3">{items.map(i => <p key={i}>{i}</p>)}</div>;

export const Quiz: React.FC = () => {
  const [picked, setPicked] = useState<Record<string, number>>({});
  const missed = lesson.questions.filter(q => picked[q.id] !== undefined && picked[q.id] !== q.answer);
  const done = Object.keys(picked).length === lesson.questions.length;
  return (
    <div className="space-y-8">
      {lesson.questions.map((q, n) => {
        const answer = picked[q.id];
        return (
          <fieldset key={q.id}><legend className="mb-3 font-semibold">{n + 1}. {q.prompt}</legend>
            <div className="space-y-2">{q.options.map((o, i) => (
              <button type="button" key={o} disabled={answer !== undefined} onClick={() => setPicked(p => ({ ...p, [q.id]: i }))}
                className={`block min-h-[44px] w-full rounded-xl border px-4 py-2 text-left ${answer !== undefined && i === q.answer ? 'border-scroll-400 bg-scroll-400/15' : 'border-linen/25'} ${answer === undefined ? 'hover:bg-linen/10' : ''}`}>
                {o}{answer !== undefined && i === q.answer && <span className="text-scroll-300"> (correct)</span>}{answer === i && i !== q.answer && <span className="text-linen/75"> (your answer)</span>}
              </button>))}</div>
            <div aria-live="polite">{answer !== undefined && <p className="mt-3 text-linen/90">{answer === q.answer ? 'Yes. ' : 'Not quite. '}{q.why} <span className="text-linen/70">({q.reference})</span></p>}</div>
          </fieldset>);
      })}
      {done && <div className="card" role="status">
        <p>{missed.length === 0 ? 'You recalled every point.' : `Worth another look: ${missed.map(q => q.reference).join('; ')}.`} This checks what you remember of the passage. It is not a measure of faith.</p>
        <button type="button" className="btn-quiet mt-3" onClick={() => setPicked({})}>Try again</button></div>}
    </div>
  );
};

const LessonPage: React.FC = () => {
  const [level, setLevel] = useState<Level>('beginner');
  const { hash } = useLocation();
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView?.(); }, [hash]);
  return (
    <div className="page"><article className="max-w-3xl">
      <h1 className="text-3xl">{lesson.title}</h1>
      <p className="mt-2 text-linen/80">{lesson.period}</p>
      <p className="card mt-4 text-sm" role="note">Draft lesson. {lesson.review.theological}</p>
      <Section title="What you will learn"><List items={lesson.objectives} /></Section>
      <Section title="Read the passage"><Scripture reference="Exodus 25:8-9" /><Scripture reference="Exodus 40:33-34" />
        <Link className="btn mt-2" to="/holy-land/tabernacle">Walk through it in 3D</Link></Section>
      <Section title="What it means">
        <div role="group" aria-label="Study level" className="mb-4 flex flex-wrap gap-2">{LEVELS.map(([id, label]) => <button type="button" key={id} aria-pressed={level === id} onClick={() => setLevel(id)} className={level === id ? 'btn' : 'btn-quiet'}>{label}</button>)}</div>
        <Paragraphs items={lesson.explanation[level]} />
      </Section>
      <Section title="The world behind the text"><Paragraphs items={lesson.context} /></Section>
      <Section title="Where was this?"><Paragraphs items={lesson.geography} /></Section>
      <Section title="Where Christians and scholars differ">{lesson.interpretations.map(i => <div key={i.topic} className="mb-5"><h3 className="mb-2 font-body font-semibold">{i.topic}</h3><List items={i.views} /></div>)}</Section>
      <Section title="Connected passages">{lesson.crossReferences.map(c => <details key={c.reference} className="border-b border-linen/10 py-3"><summary className="cursor-pointer"><span className="font-semibold">{c.reference}</span> {c.note}</summary><Scripture reference={c.reference} /></details>)}</Section>
      <Section id="check" title="Check what you know"><Quiz /></Section>
      <Section title="Reflect"><p className="mb-3 text-linen/80">Take these to prayer, a notebook or a friend. ChurchOS does not record your answers.</p><List items={lesson.reflection} /></Section>
      <Section title="Live it this week"><List items={lesson.application} /></Section>
      <Section title="Remember it"><p>{lesson.memoryVerses.join(', ')}</p><Link className="btn mt-3" to="/learn/memory">Practise these verses</Link></Section>
      <Section title="For teachers and pastors"><List items={lesson.teachingOutline} /></Section>
      <Section title="Study further"><List items={lesson.furtherStudy} /></Section>
    </article></div>
  );
};
export default LessonPage;
