import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { CirclesThreeIcon } from '@phosphor-icons/react';
import PageHeader from '../components/PageHeader.jsx';
import CreditClass from '../components/CreditClass.jsx';
import MatchCard from '../components/MatchCard.jsx';
import OneSkillAway from '../components/OneSkillAway.jsx';
import SkillSearch from '../components/SkillSearch.jsx';
import { EmptyPage, EmptyState, ErrorState, Loading } from '../components/States.jsx';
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

function MatchList({ skill }) {
  const { data, error, reload } = useApi(skill ? `/matches?skill=${skill._id}` : '/matches');
  if (error) return <ErrorState title="Your matches did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Finding your matches" />;
  if (data.matches.length === 0) {
    return skill
      ? <EmptyState>No swap or circle of yours includes someone who teaches {skill.name}. Any teacher below takes a credit instead.</EmptyState>
      : <NoMatches />;
  }
  return data.matches.map((match, i) => (
    <div key={match.id} className="rise" style={{ '--delay': `${Math.min(i, 5) * 70}ms` }}>
      <MatchCard match={match} maxPoints={data.maxPoints} />
    </div>
  ));
}

export default function Matches() {
  const [skill, setSkill] = useState(null); // the searched one
  const [creditSkill, setCreditSkill] = useState('');
  const { user } = useAuth();
  const notice = useLocation().state?.notice;

  function search(next) {
    setSkill(next);
    // What I teach myself is not in the list of teachers.
    setCreditSkill(next && !user.teaches.some((mine) => mine._id === next._id) ? next._id : '');
  }

  function findTeacher(skillId) {
    setCreditSkill(skillId);
    document.getElementById('credit-class').scrollIntoView();
  }

  return (
    <>
      <PageHeader title="Your matches" icon={CirclesThreeIcon} tone="coral">Best fit first. Arrows point from teacher to student.</PageHeader>
      {notice && <p role="status" className="mb-4 rounded-lg bg-brand-soft px-4 py-3">{notice}</p>}
      <SkillSearch skill={skill} onChange={search} />
      <div className="grid gap-4">
        <MatchList key={skill?._id ?? 'all'} skill={skill} />
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
          <OneSkillAway onFindTeacher={findTeacher} />
          <CreditClass skill={creditSkill} onSkillChange={setCreditSkill} />
        </div>
      </div>
    </>
  );
}
