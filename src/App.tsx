import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Guard, Notice } from './components/Guard';
import { Layout } from './components/Layout';
import { AuthProvider } from './lib/auth';
import Home from './pages/Home';

const TabernaclePage = lazy(() => import('./pages/TabernaclePage'));
const LessonPage = lazy(() => import('./pages/LessonPage'));
const MorningPage = lazy(() => import('./pages/MorningPage'));
const MorningRead = lazy(() => import('./pages/MorningRead'));
const MannaFilm = lazy(() => import('./pages/MannaFilm'));
const MannaPage = lazy(() => import('./pages/MannaPage'));
const MannaRead = lazy(() => import('./pages/MannaRead'));
const StudyPage = lazy(() => import('./pages/StudyPage'));
const ReviewPage = lazy(() => import('./pages/ReviewPage'));
const MannaStudy = lazy(() => import('./pages/MannaStudy'));
const Reader = lazy(() => import('./bible/Reader'));
const BiblePath = lazy(() => import('./pages/BiblePath'));
const MemoryPage = lazy(() => import('./pages/MemoryPage'));
const HolyLandScene = lazy(() => import('./components/HolyLandScene'));
const SignIn = lazy(() => import('./pages/SignIn'));
const ScrollDashboard = lazy(() => import('./components/ScrollDashboard'));
const ScrollPrayerPortal = lazy(() => import('./components/ScrollPrayerPortal'));
const BibleCharacterRoom = lazy(() => import('./components/BibleCharacterRoom'));
const ScrollComposer = lazy(() => import('./components/ScrollComposer'));
const ScrollSeal = lazy(() => import('./components/ScrollSeal'));

const client = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30000 } } });
const Loading = () => <p className="page" role="status">Loading…</p>;

const App: React.FC = () => (
  <QueryClientProvider client={client}><AuthProvider><BrowserRouter>
    <Suspense fallback={<Loading />}><Routes><Route element={<Layout />}>
      <Route index element={<Home />} />
      <Route path="holy-land" element={<HolyLandScene />} />
      <Route path="holy-land/tabernacle" element={<TabernaclePage />} />
      <Route path="learn/tabernacle" element={<LessonPage />} />
      <Route path="learn/manna" element={<MannaStudy />} />
      <Route path="learn/enough" element={<StudyPage />} />
      <Route path="learn/tabernacle/:id" element={<StudyPage />} />
      <Route path="learn/review" element={<ReviewPage />} />
      <Route path="episodes/enough" element={<MorningPage />} />
      <Route path="episodes/enough/read" element={<MorningRead />} />
      <Route path="episodes/manna" element={<MannaPage />} />
      <Route path="episodes/manna/read" element={<MannaRead />} />
      <Route path="bible" element={<BiblePath />} />
      <Route path="bible/:book/:chapter/:verse?" element={<Reader />} />
      <Route path="learn/memory" element={<MemoryPage />} />
      <Route path="sign-in" element={<SignIn />} />
      <Route path="dashboard" element={<Guard permission="view_prophecies"><ScrollDashboard /></Guard>} />
      <Route path="prayer-portal" element={<Guard permission="join_prayer_sessions"><ScrollPrayerPortal /></Guard>} />
      <Route path="bible-characters" element={<Guard permission="access_bible_characters"><BibleCharacterRoom /></Guard>} />
      <Route path="composer" element={<Guard permission="create_scroll_compositions"><ScrollComposer /></Guard>} />
      <Route path="seal" element={<Guard permission="manage_users"><ScrollSeal /></Guard>} />
      <Route path="*" element={<Notice title="Page not found"><Link className="btn" to="/">Go to the start</Link></Notice>} />
    </Route>
      <Route path="episodes/manna/watch" element={<MannaFilm />} />
    </Routes></Suspense>
  </BrowserRouter></AuthProvider></QueryClientProvider>
);
export default App;
