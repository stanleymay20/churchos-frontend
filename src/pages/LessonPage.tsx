import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Activity } from '../components/Activity';
import { Quiz } from '../components/Quiz';
import { Scripture } from '../components/Scripture';
import { tabernacle as lesson } from '../learning/tabernacle';
import { activities } from '../learning/activities';
import { studies } from '../learning/studies';
import { Level } from '../learning/types';
import { LevelPicker } from './StudyPage';

const Section: React.FC<{ id?: string; title: string; children: React.ReactNode }> = ({ id, title, children }) => (
  <section id={id} className="mt-10 scroll-mt-20"><h2 className="mb-3 text-2xl">{title}</h2>{children}</section>
);
const List: React.FC<{ items: string[] }> = ({ items }) => <ul className="list-disc space-y-2 pl-5">{items.map(i => <li key={i}>{i}</li>)}</ul>;
const Paragraphs: React.FC<{ items: string[] }> = ({ items }) => <div className="space-y-3">{items.map(i => <p key={i}>{i}</p>)}</div>;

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
        <LevelPicker level={level} onPick={setLevel} />
        <Paragraphs items={lesson.explanation[level]} />
      </Section>
      <Section title="Work with it"><Activity work={activities.tabernacle[level]} /></Section>
      <Section title="Five studies"><ul className="divide-y divide-linen/10">{studies.map(x => <li key={x.id}><Link to={`/learn/tabernacle/${x.id}`} className="block min-h-[44px] py-3 hover:text-scroll-300"><span className="font-semibold">{x.title}</span><span className="block text-sm text-linen/80">{x.aim}</span></Link></li>)}</ul></Section>
      <Section title="The world behind the text"><Paragraphs items={lesson.context} /></Section>
      <Section title="Where was this?"><Paragraphs items={lesson.geography} /></Section>
      <Section title="Where Christians and scholars differ">{lesson.interpretations.map(i => <div key={i.topic} className="mb-5"><h3 className="mb-2 font-body font-semibold">{i.topic}</h3><List items={i.views} /></div>)}</Section>
      <Section title="Connected passages">{lesson.crossReferences.map(c => <details key={c.reference} className="border-b border-linen/10 py-3"><summary className="cursor-pointer"><span className="font-semibold">{c.reference}</span> {c.note}</summary><Scripture reference={c.reference} /></details>)}</Section>
      <Section id="check" title="Check what you know"><Quiz questions={lesson.questions} /></Section>
      <Section title="Reflect"><p className="mb-3 text-linen/80">Take these to prayer, a notebook or a friend. ChurchOS does not record your answers.</p><List items={lesson.reflection} /></Section>
      <Section title="Live it this week"><List items={lesson.application} /></Section>
      <Section title="Remember it"><p>{lesson.memoryVerses.join(', ')}</p><Link className="btn mt-3" to="/learn/memory">Practise these verses</Link> <Link className="btn-quiet mt-3" to="/learn/review">Review questions</Link></Section>
      <Section title="For teachers and pastors"><List items={lesson.teachingOutline} /></Section>
      <Section title="Study further"><List items={lesson.furtherStudy} /></Section>
    </article></div>
  );
};
export default LessonPage;
