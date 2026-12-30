import React, { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { StudyPrivacy } from '../components/StudyPrivacy';
import { Quiz } from '../components/Quiz';
import { choose, loadProgress } from '../learning/review';
import { activityQuestions } from '../learning/activities';
import { studies } from '../learning/studies';
import { tabernacle } from '../learning/tabernacle';

export const ALL_QUESTIONS = [...tabernacle.questions, ...studies.flatMap(s => s.questions), ...activityQuestions()];
const ReviewPage: React.FC = () => {
  const [round, setRound] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const set = useMemo(() => choose(ALL_QUESTIONS, loadProgress(), Date.now(), 5), [round]);
  return (
    <div className="page"><div className="max-w-2xl"><h1 className="text-3xl">Review</h1>
      <p className="mt-2 text-linen/90">Five questions at a time. What you miss comes back sooner, and what you know comes back later.</p>
      <div className="mt-8" key={round}>{set.length ? <Quiz questions={set} onDone={() => { setRound(round + 1); window.scrollTo({ top: 0 }); }} /> : <div className="card" role="status"><p>Nothing to review right now.</p><Link className="btn mt-3" to="/learn/memory">Practise a memory verse</Link></div>}</div>
      <p className="mt-8 text-sm text-linen/80">This is about the passage, not about your standing with God.</p>
      <StudyPrivacy onChange={() => setRound(round + 1)} />
    </div></div>
  );
};
export default ReviewPage;
