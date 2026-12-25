import { useCallback, useState } from 'react';
import { CardsIcon, CirclesThreeIcon } from '@phosphor-icons/react';
import { Link, useLocation } from 'react-router';
import PageHeader from '../components/PageHeader.jsx';
import CreditClass from '../components/CreditClass.jsx';
import MatchCard from '../components/MatchCard.jsx';
import OneSkillAway from '../components/OneSkillAway.jsx';
import Reveal from '../components/Reveal.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { readStored, store } from '../utils/storage.js';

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

// Which matches this user has already seen on this device. Only new ones flip.
function useSeenMatches() {
  const { user } = useAuth();
  const key = `skillcircle:seen-matches:${user.id}`;
  const [seen, setSeen] = useState(() => readStored(key) ?? []);
  const [round, setRound] = useState(0);
  const markSeen = useCallback((id) => {
    store(key, [...new Set([...(readStored(key) ?? []), id])].slice(-300));
  }, [key]);
  return {
    round,
    isNew: (id) => !seen.includes(id),
    markSeen,
    dealAgain: () => {
      setSeen([]);
      setRound((old) => old + 1);
    },
  };
}

export default function Matches() {
  const { data, error, reload } = useApi('/matches');
  const { round, isNew, markSeen, dealAgain } = useSeenMatches();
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
      <PageHeader title="Your matches" tone="coral" icon={CirclesThreeIcon}>
        {data.matches.length > 0 && (
          <>
            <p>Best fit first. Arrows point from teacher to student.</p>
            <button type="button" className="btn btn-quiet mt-5" onClick={dealAgain}>
              <CardsIcon weight="duotone" className="size-6" aria-hidden="true" />
              Deal the cards again
            </button>
          </>
        )}
      </PageHeader>
      {notice && <p role="status" className="mb-6 rounded-2xl bg-teal-soft px-4 py-3">{notice}</p>}
      <div className="mt-6 grid gap-5">
        {data.matches.length === 0 ? (
          <NoMatches />
        ) : (
          data.matches.map((match, i) => (
            <Reveal key={`${round}-${match.id}`} index={i} isNew={isNew(match.id)} onShown={() => markSeen(match.id)}>
              <MatchCard match={match} maxPoints={data.maxPoints} />
            </Reveal>
          ))
        )}
        <OneSkillAway onFindTeacher={findTeacher} />
        <CreditClass skill={creditSkill} onSkillChange={setCreditSkill} />
      </div>
    </>
  );
}
