import { useEffect, useState } from 'react';
import { ArrowRightIcon, CirclesThreeIcon } from '@phosphor-icons/react';
import { Link, useLocation } from 'react-router';
import talkSmall from '../assets/class-talk-480.webp';
import talkLarge from '../assets/class-talk-960.webp';
import talkWide from '../assets/class-talk-1400.webp';
import AppTour from '../components/AppTour.jsx';
import ClassAndCredits from '../components/ClassAndCredits.jsx';
import Clip from '../components/Clip.jsx';
import PageScene from '../components/PageScene.jsx';
import MotionButton from '../components/MotionButton.jsx';
import Questions from '../components/Questions.jsx';
import ExampleCircle from '../components/ExampleCircle.jsx';
import Reveal from '../components/Reveal.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import SkillWall from '../components/SkillWall.jsx';
import SkillStrip from '../components/SkillStrip.jsx';
import FindByVoice from '../components/FindByVoice.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

// Under a dark layer a phone does not need a sharp picture, so it gets the small one.
const BEHIND_TEXT = '(max-width: 640px) 50vw, 100vw';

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

export default function Landing() {
  const { user } = useAuth();
  const { hash, key } = useLocation();
  usePageTitle();
  const [pick, setPick] = useState(null); // { want }, a new object for every click

  // Links such as /#how-it-works, also from another page.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);

  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative isolate bg-night">
          <div className="absolute inset-0 -z-10">
            <Clip name="hero" photo={{ src: talkWide, srcSet: `${talkSmall} 480w, ${talkLarge} 960w, ${talkWide} 1400w` }} sizes={BEHIND_TEXT} isFirst>
              <div className="absolute inset-0 bg-night/75 lg:bg-transparent lg:bg-linear-to-r lg:from-night/75 lg:from-50% lg:to-night/20" />
            </Clip>
          </div>
          <div className="pointer-events-none mx-auto grid max-w-6xl items-center gap-x-16 gap-y-10 px-4 pt-10 pb-18 *:pointer-events-auto sm:pt-14 lg:grid-cols-[1fr_27rem] lg:pt-16">
            <div className="text-white">
              <h1 className="text-hero max-w-xl">
                <span className="rise block">Teach what you know. </span>
                <span className="rise block" style={{ '--delay': '180ms' }}>Learn what you don’t.</span>
              </h1>
              <p className="rise mt-4 max-w-lg text-lg" style={{ '--delay': '320ms' }}>
                SkillCircle finds the people who make a fair swap possible, even when it takes three. No money changes hands.
              </p>
              <div className="rise mt-6 flex flex-wrap gap-3" style={{ '--delay': '440ms' }}>
                <Link to={user ? '/dashboard' : '/register'} className="btn btn-light min-h-12 px-5">{user ? 'Go to your dashboard' : 'Create account'}<ArrowRightIcon className="size-5" aria-hidden="true" /></Link>
                <a href="#speak" className="btn btn-outline min-h-12 px-5"><CirclesThreeIcon className="size-5" aria-hidden="true" />See who matches you</a>
              </div>
            </div>
            <div className="rise relative mx-auto w-full max-w-md min-w-0" style={{ '--delay': '120ms' }}>
              <ExampleCircle />
            </div>
          </div>
          <MotionButton className="btn-outline absolute right-4 bottom-3" />
        </section>

        <SkillStrip />
        <div className="aurora bg-tint-green"><Reveal><AppTour /></Reveal></div>
        <SkillWall user={user} onPick={(want) => setPick({ want })} />
        <Reveal><FindByVoice user={user} pick={pick} /></Reveal>
        <ClassAndCredits />
        <Questions />
        <LastCall user={user} />
      </main>
      <SiteFooter />
    </>
  );
}
