import { useEffect, useState } from 'react';
import { ArrowRightIcon, GiftIcon, GraduationCapIcon, HandCoinsIcon, MicrophoneIcon } from '@phosphor-icons/react';
import { Link, useLocation } from 'react-router';
import notesSmall from '../assets/class-notes-480.webp';
import notesLarge from '../assets/class-notes-960.webp';
import notesWide from '../assets/class-notes-1400.webp';
import talkSmall from '../assets/class-talk-480.webp';
import talkLarge from '../assets/class-talk-960.webp';
import talkWide from '../assets/class-talk-1400.webp';
import AppTour from '../components/AppTour.jsx';
import ClassPhotos from '../components/ClassPhotos.jsx';
import Clip from '../components/Clip.jsx';
import FloatingSkills from '../components/FloatingSkills.jsx';
import ExampleCircle from '../components/ExampleCircle.jsx';
import Reveal from '../components/Reveal.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import Rings from '../components/Rings.jsx';
import SkillWall from '../components/SkillWall.jsx';
import SkillStrip from '../components/SkillStrip.jsx';
import FindByVoice from '../components/FindByVoice.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

// Under a dark layer a phone does not need a sharp picture, so it gets the small one.
const BEHIND_TEXT = '(max-width: 640px) 50vw, 100vw';

const credits = [
  { icon: GiftIcon, amount: '2 credits', text: 'when you join', color: '[--glow:var(--color-night-coral)]' },
  { icon: GraduationCapIcon, amount: '1 credit', text: 'for one hour with any teacher', color: '[--glow:var(--color-night-sun)]' },
  { icon: HandCoinsIcon, amount: '+1 credit', text: 'for every hour you teach', color: '[--glow:var(--color-night-teal)]' },
];

function LastCall({ user }) {
  return (
    <section className="relative isolate bg-night text-white">
      <div className="absolute inset-0 -z-10">
        <Clip name="circle" photo={{ src: notesWide, srcSet: `${notesSmall} 480w, ${notesLarge} 960w, ${notesWide} 1400w` }} sizes={BEHIND_TEXT}>
          <div className="absolute inset-0 bg-night/75" />
        </Clip>
      </div>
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
                <a href="#speak" className="btn btn-outline min-h-12 px-5"><MicrophoneIcon className="size-5" aria-hidden="true" />Find a match by voice</a>
              </div>
            </div>
            <div className="rise relative mx-auto w-full max-w-md min-w-0" style={{ '--delay': '120ms' }}>
              <ExampleCircle />
              <FloatingSkills />
            </div>
          </div>
        </section>

        <SkillStrip />
        <div className="aurora bg-tint-green"><Reveal><AppTour /></Reveal></div>
        <SkillWall user={user} onPick={(want) => setPick({ want })} />
        <Reveal><FindByVoice user={user} pick={pick} /></Reveal>
        <section className="relative isolate overflow-hidden bg-night text-white">
          <Reveal className="mx-auto grid max-w-6xl gap-x-16 gap-y-8 px-4 py-14 sm:py-20 lg:grid-cols-[1fr_1.6fr] lg:items-center">
            <Rings className="night-rings drift absolute -bottom-28 -left-32 -z-10 size-64 max-sm:hidden" />
            <div>
              <h2 className="text-2xl sm:text-3xl">No match yet? Use a credit.</h2>
              <p className="mt-2 max-w-lg text-night-soft">
                Credits let you learn without swapping directly. They cannot be bought or sold: the only way to earn one is to teach.
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-3">
              {credits.map(({ icon: Icon, amount, text, color }) => (
                <li key={amount} className={`night-card ${color}`}>
                  <Icon weight="fill" className="float-icon size-8" aria-hidden="true" />
                  <p className="mt-4 text-xl font-semibold tabular-nums">{amount}</p>
                  <p className="mt-1 text-night-soft">{text}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>
        <ClassPhotos />
        <LastCall user={user} />
      </main>
      <SiteFooter />
    </>
  );
}
