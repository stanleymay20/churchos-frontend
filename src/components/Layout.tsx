import React, { useState } from 'react';
import { NavLink, Link, Outlet } from 'react-router';
import { Menu, ScrollText, X } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { signInConfigured } from '../lib/config';

const PUBLIC = [['/bible', 'The Bible'], ['/holy-land', 'Holy Land'], ['/learn/tabernacle', 'Lesson'], ['/learn/review', 'Review'], ['/learn/memory', 'Memorise']];
const MINISTRY: [string, string, string][] = [
  ['/dashboard', 'Dashboard', 'view_prophecies'], ['/prayer-portal', 'Prayer', 'join_prayer_sessions'],
  ['/bible-characters', 'Characters', 'access_bible_characters'],
  ['/composer', 'Composer', 'create_scroll_compositions'], ['/seal', 'Roles', 'manage_users'],
];

export const Layout: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { me, signOut } = useAuth();
  const items = [...PUBLIC, ...MINISTRY.filter(([, , p]) => me?.permissions.includes(p))];
  const links = items.map(([to, label]) => (
    <NavLink key={to} to={to} onClick={() => setOpen(false)}
      className={({ isActive }) => `flex min-h-[44px] items-center rounded-lg px-3 font-medium ${isActive ? 'bg-linen/10 text-scroll-300' : 'text-linen/85 hover:text-linen'}`}>
      {label}
    </NavLink>
  ));
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-ink focus:p-3">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-linen/10 bg-ink/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex min-h-[44px] items-center gap-2 font-scroll text-lg" onClick={() => setOpen(false)}>
            <ScrollText className="h-6 w-6 text-scroll-400" aria-hidden /> ChurchOS
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">{links}
            {me ? <button type="button" className="btn-quiet ml-2" onClick={signOut}>Sign out</button>
              : signInConfigured && <Link className="btn-quiet ml-2" to="/sign-in">Sign in</Link>}
          </nav>
          <button type="button" className="grid h-11 w-11 place-items-center md:hidden" aria-expanded={open} aria-controls="menu"
            aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
        {open && <nav id="menu" aria-label="Main" className="border-t border-linen/10 px-4 py-2 md:hidden">{links}
          {me ? <button type="button" className="btn-quiet my-2 w-full" onClick={signOut}>Sign out</button>
            : signInConfigured && <Link className="btn-quiet my-2 w-full" to="/sign-in" onClick={() => setOpen(false)}>Sign in</Link>}
        </nav>}
      </header>
      <main id="main"><Outlet /></main>
    </>
  );
};
