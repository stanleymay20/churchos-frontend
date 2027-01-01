import React, { useState } from 'react';
import { Link } from 'react-router';
import { Scripture } from '../components/Scripture';
import { line, NAME } from '../manna/talk';

const Said: React.FC<{ ids: string[] }> = ({ ids }) => <dl className="mt-3 space-y-3">{ids.map(id => { const l = line(id); return <div key={id}><dt className="text-sm text-scroll-300">{l.question ? `You: ${l.question} ` : ''}{NAME[l.who]}</dt><dd>{l.text}{l.references && <span className="text-linen/80"> ({l.references.join('; ')})</span>}</dd></div>; })}</dl>;
/** The same story and the same choice, in words. */
const MannaRead: React.FC = () => { const [kept, setKept] = useState<boolean | null>(null); return (
  <div className="page"><article className="max-w-3xl"><p className="text-scroll-300">To read. This is not the 3D episode.</p><h1 className="mt-1 text-3xl">The Bread of the Morning</h1><p className="mt-2 text-linen/90">The family is invented. The bread, the instructions and what followed are in Exodus 16.</p>
    <section className="mt-10"><h2 className="text-2xl">The fifth day</h2><p className="mt-2 italic text-linen/90">You wake in a goat-hair tent. Outside, before the sun is up, the ground is white.</p><Said ids={['wake', 'there', 'rule', 'q_what', 'q_hungry', 'q_where', 'q_why']} /><p className="mt-4 italic text-linen/90">You fill a basket and carry it back. However much you gathered, it measures an omer for each of you.</p><Said ids={['much', 'little', 'leave', 'taste']} />
      <h3 className="mt-6 text-xl">Do you share it all out, or keep some for the morning?</h3><div className="mt-3 flex flex-wrap gap-3"><button type="button" className="btn-quiet" aria-pressed={kept === false} onClick={() => setKept(false)}>Share it all out</button><button type="button" className="btn-quiet" aria-pressed={kept === true} onClick={() => setKept(true)}>Keep some</button></div></section>
    {kept !== null && <div aria-live="polite"><section className="mt-10"><h2 className="text-2xl">The sixth day</h2>{kept ? <><Said ids={['putby', 'smell']} /><p className="mt-4 italic text-linen/90">You lift the lid. There are worms in it, and it stinks.</p><Said ids={['worms', 'angry', 'first']} /></> : <><Said ids={['empty', 'again']} /></>}<p className="mt-4 italic text-linen/90">Today it measures two omers for each of you.</p><Said ids={['twice', 'layup', kept ? 'after' : 'new']} /></section>
      <section className="mt-10"><h2 className="text-2xl">The seventh day, a Sabbath</h2><p className="mt-2 italic text-linen/90">You lift the lid again.</p><Said ids={['sound', 'none', 'looked', 'rest']} /></section>
      <section className="mt-10"><h2 className="text-2xl">Also</h2><p className="mt-2 italic text-linen/90">If you wait until the sun is hot, it melts, and the others share what they gathered. If a tent had nothing for the Sabbath, we have a neighbour share. Exodus tells of nobody in that position.</p><Said ids={['melted', 'shared', 'q_real', 'q_unknown']} /></section><Scripture reference="Exodus 16:1-36" /></div>}
    <div className="mt-10 flex flex-wrap gap-3"><Link className="btn" to="/episodes/manna">Open the 3D episode</Link><Link className="btn-quiet" to="/episodes/manna/watch">Watch as a movie</Link><Link className="btn-quiet" to="/bible">Genesis to Revelation</Link></div></article></div>
); };
export default MannaRead;
