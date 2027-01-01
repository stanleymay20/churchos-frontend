import React from 'react';
import { Link } from 'react-router';

const MODULES: [string, string, 'Open' | 'Needs server' | 'Planned'][] = [
  ['In the beginning', 'Explore the six days of Genesis 1 in 3D', 'Open'],
  ['The Morning They Said Enough', 'A story in the workshop, from Exodus 35 and 36', 'Open'],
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
    <section className="relative isolate overflow-hidden rounded-3xl border border-linen/15 bg-tent">
      <img className="absolute inset-0 -z-20 h-full w-full object-cover object-center" src="/creation.svg" alt="" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/60 to-transparent" />
      <div className="px-5 pb-6 pt-48 sm:px-10 sm:pb-10 sm:pt-56">
        <p className="inline-block rounded bg-ink/80 px-2 py-1 text-xs font-semibold uppercase tracking-[.13em] text-scroll-300">Genesis 1 · Chapter 1 of 1,189</p>
        <h1 className="mt-2 text-4xl leading-tight sm:text-6xl">In the beginning</h1>
        <p className="mt-2 max-w-lg text-linen">From the darkness over the waters to the sixth day. Follow all 31 verses in a narrated 3D landscape.</p>
        <div className="mt-5 flex flex-wrap gap-2"><Link className="btn" to="/bible/genesis/1/1?mode=watch">Watch Creation <span className="text-sm">4:16</span></Link>
          <Link className="btn-quiet bg-ink/70" to="/bible/genesis/1/1?mode=explore">Explore in 3D</Link>
          <Link className="btn-quiet bg-ink/70" to="/bible/genesis/1">Read Genesis 1</Link></div>
      </div>
    </section>
    <div className="mt-5 flex flex-wrap items-center gap-3"><Link to="/bible" className="btn-quiet">Read all 66 books</Link>
      <Link to="/episodes/manna" className="btn-quiet">Gather manna</Link><Link to="/episodes/enough" className="btn-quiet">Enter the camp</Link>
      <Link to="/holy-land/tabernacle" className="btn-quiet">Walk the finished Tabernacle</Link></div>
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
