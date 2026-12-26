import { useEffect, useState } from 'react';
import { ArrowRightIcon } from '@phosphor-icons/react';
import { Link, useLocation } from 'react-router';
import AppTour from './AppTour.jsx';
import ClassAndCredits from './ClassAndCredits.jsx';
import FindByVoice from './FindByVoice.jsx';
import PageScene from './PageScene.jsx';
import Questions from './Questions.jsx';
import Reveal from './Reveal.jsx';
import SkillStrip from './SkillStrip.jsx';
import SkillWall from './SkillWall.jsx';

function LastCall({ user }) {
  return (
    <section className="relative isolate bg-night text-white">
      <PageScene />
      <Reveal className="pointer-events-none mx-auto grid max-w-6xl justify-items-center gap-6 px-4 py-24 text-center *:pointer-events-auto sm:py-32">
        <h2 className="max-w-2xl text-2xl sm:text-3xl">Somebody wants to learn what you already know.</h2>
        <Link to={user ? '/matches' : '/register'} className="btn btn-light min-h-12 px-5">
          {user ? 'Find your next match' : 'Create account'}
          <ArrowRightIcon className="size-5" aria-hidden="true" />
        </Link>
      </Reveal>
    </section>
  );
}

// The front page below the first screen, see Landing.jsx.
export default function LandingMore({ user }) {
  const { hash, key } = useLocation();
  const [pick, setPick] = useState(null); // { want }, a new object for every click

  // Links such as /#how-it-works, also from another page, and also when they
  // were followed before this part had arrived.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);

  return (
    <>
      <SkillStrip />
      <div className="aurora bg-tint-green"><Reveal><AppTour /></Reveal></div>
      <SkillWall user={user} onPick={(want) => setPick({ want })} />
      <Reveal><FindByVoice user={user} pick={pick} /></Reveal>
      <ClassAndCredits />
      <Questions />
      <LastCall user={user} />
    </>
  );
}
