import React from 'react';
import { Link } from 'react-router-dom';

const MODULES: [string, string, 'Open' | 'Needs server' | 'Planned'][] = [
  ['Holy Land Scene', 'Walk through the Tabernacle at Sinai', 'Open'],
  ['Bible lessons', 'Learn, reflect, apply and check what you know', 'Open'],
  ['Scripture memory', 'Short reviews, spaced over time', 'Open'],
  ['Scroll Dashboard', 'Assignments and prayer cycles', 'Needs server'],
  ['Prayer Portal', 'Prayer requests and sessions', 'Needs server'],
  ['Scroll Composer', 'Sermon and worship slides', 'Needs server'],
  ['Scroll Seal', 'Roles and access', 'Needs server'],
  ['Bible Character Room', 'Study conversations, awaiting theological review', 'Needs server'],
  ['Go Live', 'Church livestreaming', 'Planned'],
  ['Mobile Control', 'Run a service from a phone', 'Planned'],
];
const Home: React.FC = () => (
  <div className="page">
    <section className="grid items-center gap-6 py-6 md:grid-cols-2">
      <div>
        <h1 className="text-3xl leading-tight sm:text-4xl">Walk where Exodus takes you</h1>
        <p className="mt-4 max-w-prose text-lg text-linen/85">Step into the Tabernacle at Sinai, read the passage at each stop, and take it with you into the week.</p>
        <div className="mt-6 flex flex-wrap gap-3"><Link to="/holy-land/tabernacle" className="btn">Enter the scene</Link><Link to="/learn/tabernacle" className="btn-quiet">Read the lesson</Link></div>
      </div>
      <img src="/tabernacle.jpg" width="960" height="600" alt="The tabernacle court at Sinai, with linen hangings, a bronze altar and a tent below a mountain" className="rounded-2xl" />
    </section>
    <h2 className="mb-3 mt-8 text-2xl">What is in ChurchOS</h2>
    <ul className="divide-y divide-linen/10">
      {MODULES.map(([name, text, state]) => (
        <li key={name} className="flex items-center justify-between gap-4 py-3">
          <div><p className="font-semibold">{name}</p><p className="text-sm text-linen/75">{text}</p></div>
          <span className={`shrink-0 text-sm ${state === 'Open' ? 'text-scroll-300' : 'text-linen/70'}`}>{state}</span>
        </li>
      ))}
    </ul>
    <p className="mt-8 max-w-prose text-sm text-linen/75">ChurchOS is a study and ministry tool. It does not replace Scripture, the Holy Spirit, prayer or the church, and nothing it generates is divine revelation.</p>
  </div>
);
export default Home;
