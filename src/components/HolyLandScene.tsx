import React from 'react';
import { Link } from 'react-router-dom';

/** The three scenes named in the original ChurchOS. Mount Sinai is the first one built. */
const PLANNED = [
  { name: 'Road to Emmaus', passage: 'Luke 24:13-35' },
  { name: 'Garden of Gethsemane', passage: 'Matthew 26:36-46' },
];
const HolyLandScene: React.FC = () => (
  <div className="page">
    <h1 className="text-3xl">Holy Land</h1>
    <Link to="/holy-land/tabernacle" className="card mt-6 block overflow-hidden p-0 transition-colors hover:border-scroll-400">
      <img src="/tabernacle.jpg" width="960" height="600" alt="" className="h-64 w-full object-cover" />
      <span className="block p-5"><span className="block font-scroll text-xl">Mount Sinai: the Tabernacle</span>
        <span className="mt-1 block text-linen/80">Exodus 25-40. Seven stops, in your browser, a headset or on your table.</span></span>
    </Link>
    <h2 className="mb-2 mt-8 text-xl">Planned scenes</h2>
    <ul className="divide-y divide-linen/10">{PLANNED.map(s => <li key={s.name} className="flex justify-between gap-4 py-3"><span>{s.name}</span><span className="text-linen/70">{s.passage}</span></li>)}</ul>
  </div>
);
export default HolyLandScene;
