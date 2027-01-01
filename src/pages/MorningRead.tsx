import React from 'react';
import { Link } from 'react-router';
import { Scripture } from '../components/Scripture';
import { line, NAME } from '../story/story';

const SCENES: { title: string; setting: string; ids: string[]; read?: string[] }[] = [
  { title: 'Arrival', setting: 'You stand at the edge of a camp below a mountain. A woman spins scarlet thread under a goat-hair awning. You hear footsteps behind you. An older woman passes with a bundle in her arms. The spindle stops. The spinner raises her hand. A man with a coil of cord has seen it all, and has seen you watching.', ids: ['another', 'e_new', 'e_keep', 'intro', 'come'] },
  { title: 'The workshop', setting: 'He sets the cord on a bench among tools, linen and a dish of gold rings.', ids: ['where', 'once', 'twice', 'w_hello', 'spinning', 'show', 'dye', 'colours'] },
  { title: 'The gift she will not take', setting: 'You pick up a bundle of scarlet thread and hold it out to her. She raises her hand gently and shakes her head, smiling.', ids: ['side', 'decline', 'decline2'] },
  { title: 'Behind the loom', setting: 'She draws back a heavy cloth. Fourteen baskets stand beneath it, heaped so high that the thread has spilled onto the sand.', ids: ['reveal', 'explain', 'still', 'told', 'written'], read: ['Exodus 36:3-7'] },
  { title: 'Small things', setting: 'The people here are not waiting for you. They tease each other. A goat comes for the blue thread, and Adah chases it out. Shemer needs wood for his fire.', ids: ['ate', 'ate2', 'ate3', 'sang', 'sang2', 'sang3', 'goaty', 'goatme', 's_doing', 's_show', 's_taught', 's_help', 's_thanks', 'e_look', 'e_welcome'] },
  { title: 'What they were building', setting: 'You ask what it was all for.', ids: ['building', 'q_leads', 'next'] },
  { title: 'When the work was completed', setting: 'Time has passed. The gate stands in front of you, and in it are the colours you held.', ids: ['months', 'look', 'meaning', 'reading', 'goin', 'q_jesus', 'q_life'], read: ['Exodus 25:8-9', 'John 1:14'] },
];
const MorningRead: React.FC = () => (
  <div className="page"><article className="max-w-3xl"><p className="text-scroll-300">To read. This is not the 3D episode.</p><h1 className="mt-1 text-3xl">The Morning They Said Enough</h1><p className="mt-2 text-linen/90">The people and their conversation are invented. The gifts, and the order to stop, are in Exodus 36:3-7.</p>
    {SCENES.map(s => <section key={s.title} className="mt-10"><h2 className="text-2xl">{s.title}</h2><p className="mt-2 italic text-linen/90">{s.setting}</p><dl className="mt-4 space-y-3">{s.ids.map(id => { const l = line(id); return <div key={id}><dt className="text-sm text-scroll-300">{l.question ? `You: ${l.question} ` : ''}{NAME[l.who]}</dt><dd>{l.text}{l.references && <span className="text-linen/80"> ({l.references.join('; ')})</span>}</dd></div>; })}</dl>{s.read?.map(r => <Scripture key={r} reference={r} />)}</section>)}
    <div className="mt-10 flex flex-wrap gap-3"><Link className="btn" to="/learn/enough">Study this in depth</Link><Link className="btn-quiet" to="/episodes/enough">Open the 3D episode</Link></div></article></div>
);
export default MorningRead;
