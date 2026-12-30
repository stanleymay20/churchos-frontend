import React, { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Notice } from '../components/Guard';
import { Activity } from '../components/Activity';
import { Quiz } from '../components/Quiz';
import { Scripture } from '../components/Scripture';
import { activities } from '../learning/activities';
import { studies } from '../learning/studies';
import { Level } from '../learning/types';

export const LEVELS: [Level, string][] = [['beginner', 'New to this'], ['intermediate', 'Going deeper'], ['advanced', 'Advanced'], ['pastoral', 'For teachers']];
export const LevelPicker: React.FC<{ level: Level; onPick(l: Level): void }> = ({ level, onPick }) => (
  <div role="group" aria-label="Study level" className="mb-4 flex flex-wrap gap-2">{LEVELS.map(([id, label]) => <button type="button" key={id} aria-pressed={level === id} onClick={() => onPick(id)} className={level === id ? 'btn' : 'btn-quiet'}>{label}</button>)}</div>
);
const StudyPage: React.FC = () => {
  const { id = 'enough' } = useParams(), index = studies.findIndex(s => s.id === id), study = studies[index];
  const [level, setLevel] = useState<Level>('beginner');
  if (!study) return <Notice title="Study not found"><Link className="btn" to="/learn/tabernacle">Back to the lesson</Link></Notice>;
  const next = studies[index + 1];
  return (
    <div className="page"><article className="max-w-3xl" key={study.id}>
      <Link to={study.id === 'enough' ? '/episodes/enough' : '/learn/tabernacle'} className="text-scroll-300 underline">{study.id === 'enough' ? 'Walk through the episode' : 'The Tabernacle at Sinai'}</Link>
      <h1 className="mt-2 text-3xl">{study.title}</h1><p className="mt-2 text-lg text-linen/90">{study.aim}</p>
      <p className="card mt-4 text-sm" role="note">Draft study. Not yet reviewed by a qualified theologian.</p>
      <h2 className="mb-3 mt-10 text-2xl">Read</h2>{study.passages.map(p => <Scripture key={p} reference={p} />)}
      <h2 className="mb-3 mt-10 text-2xl">What the text says</h2><ul className="list-disc space-y-2 pl-5">{study.says.map(s => <li key={s.point}>{s.point} <span className="text-linen/80">({s.reference})</span></li>)}</ul>
      <h2 className="mb-3 mt-10 text-2xl">Understand it</h2><LevelPicker level={level} onPick={setLevel} /><p>{study.explanation[level]}</p>
      <h2 className="mb-3 mt-10 text-2xl">Work with it</h2><Activity work={activities[study.id][level]} />
      <h2 className="mb-3 mt-10 text-2xl">How it has been interpreted</h2><p className="mb-3 text-linen/80">These are readings of the text, not the text itself.</p><ul className="list-disc space-y-2 pl-5">{study.interpretation.map(i => <li key={i}>{i}</li>)}</ul>
      <h2 className="mb-3 mt-10 text-2xl">Check what you know</h2><Quiz questions={study.questions} />
      <h2 className="mb-3 mt-10 text-2xl">Meditate</h2><Scripture reference={study.meditate.reference} /><p>{study.meditate.prompt}</p>
      <h2 className="mb-3 mt-10 text-2xl">Practise</h2><p>{study.practise}</p>
      <div className="mt-10">{next ? <Link className="btn" to={`/learn/tabernacle/${next.id}`}>Next: {next.title}</Link> : <Link className="btn" to="/learn/review">Review it all</Link>}</div>
    </article></div>
  );
};
export default StudyPage;
