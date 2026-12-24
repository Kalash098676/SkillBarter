import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import CreditClass from '../components/CreditClass.jsx';
import MatchCard from '../components/MatchCard.jsx';
import OneSkillAway from '../components/OneSkillAway.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';

function NoMatches() {
  const { user } = useAuth();
  const needsSkills = user.teaches.length === 0 || user.wants.length === 0;
  return (
    <section className="grid justify-items-center gap-4 rounded-3xl border border-line bg-white px-6 py-14 text-center">
      <svg viewBox="0 0 100 100" className="size-28" aria-hidden="true">
        <circle cx="50" cy="50" r="34" fill="none" className="stroke-line" strokeWidth="4" strokeDasharray="8 8" />
        <circle cx="50" cy="16" r="13" className="fill-coral" />
        <circle cx="79" cy="67" r="13" className="fill-white stroke-line" strokeWidth="3" />
        <circle cx="21" cy="67" r="13" className="fill-white stroke-line" strokeWidth="3" />
      </svg>
      <h2 className="text-2xl">{needsSkills ? 'Add your skills first' : 'No circle fits yet'}</h2>
      <p className="max-w-md text-ink-soft">
        {needsSkills
          ? 'Matching needs at least one skill you can teach and one you want to learn.'
          : 'Nobody completes a loop with your skills right now. Add another skill for more chances, or use a credit below.'}
      </p>
      <Link to="/profile" className="btn btn-primary">{needsSkills ? 'Add skills' : 'Edit skills'}</Link>
    </section>
  );
}

export default function Matches() {
  const { data, error, reload } = useApi('/matches');
  const [creditSkill, setCreditSkill] = useState('');
  const notice = useLocation().state?.notice;

  function findTeacher(skillId) {
    setCreditSkill(skillId);
    document.getElementById('credit-class').scrollIntoView();
  }

  if (error) return <ErrorState title="Your matches did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Finding your matches" />;

  return (
    <>
      {notice && <p role="status" className="mb-6 rounded-2xl bg-teal-soft px-4 py-3">{notice}</p>}
      <h1 className="text-3xl sm:text-4xl">Your matches</h1>
      {data.matches.length > 0 && <p className="mt-2 text-ink-soft">Best fit first. Arrows point from teacher to student.</p>}
      <div className="mt-6 grid gap-5">
        {data.matches.length === 0 ? (
          <NoMatches />
        ) : (
          data.matches.map((match) => <MatchCard key={match.id} match={match} maxPoints={data.maxPoints} />)
        )}
        <OneSkillAway onFindTeacher={findTeacher} />
        <CreditClass skill={creditSkill} onSkillChange={setCreditSkill} />
      </div>
    </>
  );
}
