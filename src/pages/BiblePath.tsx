import { Library } from '../bible/Picker';
import React from 'react';
import { Play } from 'lucide-react';
import { Link } from 'react-router';
import { periods } from '../data/registry';

const STATE = { open: 'Open now', next: 'Next', planned: 'Planned' };
/** One road through Scripture. The path itself is the navigation. */
const BiblePath: React.FC = () => (
  <div className="page"><h1 className="text-3xl">Genesis to Revelation</h1>
    <p className="my-3 max-w-prose text-linen/85">Begin with Creation, then follow the chapters in order. You can also open a passage directly.</p>
    <Link className="btn" to="/bible/genesis/1/1?mode=watch">Start with Genesis 1</Link>
    <Library/>
    <section className="my-6 max-w-3xl rounded-xl border-l-2 border-scroll-400 bg-scroll-400/5 p-4">
      <p className="text-sm text-scroll-300">Exodus 16 · Family experience</p>
      <h2 className="my-2 text-2xl">Will there be enough tomorrow?</h2>
      <p>What would you do with one meal left before payday and a neighbour who needs help?</p>
      <Link to="/learn/manna" className="btn mt-3">Start the experience</Link>
    </section>
    <h2 className="mt-8 text-2xl">Featured places and stories</h2>
    <p className="mt-1 text-linen/80">Creation and three Exodus experiences are open. Exodus 16 also has a short film. Other scenes are planned.</p>
    <ol className="relative mt-8 border-l-2 border-scroll-400/50 pl-6">
      {periods.map(p => <li key={p.id} className="mb-10"><span aria-hidden className={`absolute -left-[9px] mt-2 h-4 w-4 rounded-full border-2 border-scroll-400 ${p.places.some(x => x.state === 'open') ? 'bg-scroll-400' : 'bg-ink'}`} />
        <h2 className="text-2xl">{p.name}</h2><p className="text-sm text-linen/80">{p.books}</p>
        <ul className="mt-3 divide-y divide-linen/10">{p.places.map(x => {
          const body = <><span className="flex items-baseline justify-between gap-4"><span className="font-semibold">{x.title}</span><span className={`shrink-0 text-sm ${x.state === 'planned' ? 'text-linen/80' : 'text-scroll-300'}`}>{STATE[x.state]}</span></span>
            <span className="block text-sm text-linen/80">{x.passage}. Setting: {x.evidence}.{x.settle ? ` ${x.state === 'open' ? 'Status' : 'To settle first'}: ${x.settle}.` : ''}</span></>;
          return <li key={x.id}>{x.route ? <Link to={x.route} className="block py-3 hover:text-scroll-300">{body}</Link> : <div className="py-3">{body}</div>}
            {x.id === 'manna' && <Link className="btn-quiet mb-4 gap-2" to="/episodes/manna/watch"><Play size={16} fill="currentColor" aria-hidden />Watch as a movie <span className="text-scroll-300">2:38</span></Link>}
          </li>;
        })}</ul></li>)}
    </ol></div>
);
export default BiblePath;
