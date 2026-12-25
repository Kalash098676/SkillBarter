import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import PageHeader from '../components/PageHeader.jsx';
import CreditClass from '../components/CreditClass.jsx';
import MatchCard from '../components/MatchCard.jsx';
import OneSkillAway from '../components/OneSkillAway.jsx';
import { EmptyPage, ErrorState, Loading } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';

function NoMatches() {
  const { user } = useAuth();
  const needsSkills = user.teaches.length === 0 || user.wants.length === 0;
  return (
    <EmptyPage
      title={needsSkills ? 'Add your skills first' : 'No circle fits yet'}
      action={<Link to="/profile" className="btn btn-primary">{needsSkills ? 'Add skills' : 'Edit skills'}</Link>}
    >
      {needsSkills
        ? 'Matching needs at least one skill you can teach and one you want to learn.'
        : 'Nobody completes a loop with your skills right now. Add another skill for more chances, or use a credit below.'}
    </EmptyPage>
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

  const header = <PageHeader title="Your matches">Best fit first. Arrows point from teacher to student.</PageHeader>;
  if (error) return <>{header}<ErrorState title="Your matches did not load" message={error} onRetry={reload} /></>;
  if (!data) return <>{header}<Loading label="Finding your matches" /></>;

  return (
    <>
      {header}
      {notice && <p role="status" className="mb-4 rounded-lg bg-brand-soft px-4 py-3">{notice}</p>}
      <div className="grid gap-4">
        {data.matches.length === 0 ? (
          <NoMatches />
        ) : (
          data.matches.map((match, i) => (
            <div key={match.id} className="rise" style={{ '--delay': `${Math.min(i, 5) * 70}ms` }}>
              <MatchCard match={match} maxPoints={data.maxPoints} />
            </div>
          ))
        )}
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
          <OneSkillAway onFindTeacher={findTeacher} />
          <CreditClass skill={creditSkill} onSkillChange={setCreditSkill} />
        </div>
      </div>
    </>
  );
}
