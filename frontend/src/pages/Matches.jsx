import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { CirclesThreeIcon } from '@phosphor-icons/react';
import PageHeader from '../components/PageHeader.jsx';
import CreditClass from '../components/CreditClass.jsx';
import MatchCard from '../components/MatchCard.jsx';
import OneSkillAway from '../components/OneSkillAway.jsx';
import SavedProfile from '../components/SavedProfile.jsx';
import SkillSearch from '../components/SkillSearch.jsx';
import SwapCircle from '../components/SwapCircle.jsx';
import { EmptyPage, EmptyState, ErrorState, Loading } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { drawnCircle } from '../utils/myCircle.js';

function NoMatches() {
  const { user } = useAuth();
  const needsSkills = user.teaches.length === 0 || user.wants.length === 0;
  if (needsSkills) {
    return (
      <EmptyPage title="Add your skills first" action={<Link to="/profile" className="btn btn-primary">Add skills</Link>}>
        Matching needs at least one skill you can teach and one you want to learn.
      </EmptyPage>
    );
  }
  return (
    <section className="card tone-glow accent-line is-circle grid items-center gap-6 p-5 sm:p-6 md:grid-cols-2">
      <SwapCircle people={drawnCircle({ teach: user.teaches[0].name, want: user.wants[0].name })} drawing hasTraveller className="mx-auto w-full max-w-80" />
      <div>
        <h2 className="text-xl">We are looking for your circle</h2>
        <p className="mt-2 text-ink-soft">Nobody completes it right now. New members can close it any day, and more skills give you more chances. You can also use a credit below.</p>
        <Link to="/profile" state={{ edit: true }} className="btn btn-primary mt-5">Add more skills</Link>
      </div>
    </section>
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
  const isSaved = useLocation().state?.saved;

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
      {isSaved && <SavedProfile user={user} />}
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
