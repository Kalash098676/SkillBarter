import { useEffect, useState } from 'react';
import { ArrowRightIcon, CirclesThreeIcon, GiftIcon, GraduationCapIcon, HandCoinsIcon, ListChecksIcon, MicrophoneIcon, VideoCameraIcon } from '@phosphor-icons/react';
import { Link, useLocation } from 'react-router';
import notesSmall from '../assets/class-notes-480.webp';
import notesLarge from '../assets/class-notes-960.webp';
import notesWide from '../assets/class-notes-1400.webp';
import talkSmall from '../assets/class-talk-480.webp';
import talkLarge from '../assets/class-talk-960.webp';
import talkWide from '../assets/class-talk-1400.webp';
import ClassPhotos from '../components/ClassPhotos.jsx';
import Clip from '../components/Clip.jsx';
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
import { useSeen } from '../hooks/useSeen.js';

// Under a dark layer a phone does not need a sharp picture, so it gets the small one.
const BEHIND_TEXT = '(max-width: 640px) 50vw, 100vw';

const steps = [
  { icon: ListChecksIcon, color: 'bg-coral', line: '[--accent:var(--color-coral)]', title: 'List your skills', text: 'Choose what you can teach, what you want to learn and when you are free.' },
  { icon: CirclesThreeIcon, color: 'bg-sun', line: '[--accent:var(--color-sun)]', title: 'Find your circle', text: 'We look for two-way swaps and three-person circles, then rank the best fits.' },
  { icon: VideoCameraIcon, color: 'bg-teal', line: '[--accent:var(--color-teal)]', title: 'Meet and learn', text: 'Once everyone accepts, your one-hour video classes are booked at times that fit.' },
];
const credits = [
  { icon: GiftIcon, amount: '2 credits', text: 'when you join', color: '[--glow:var(--color-night-coral)]' },
  { icon: GraduationCapIcon, amount: '1 credit', text: 'for one hour with any teacher', color: '[--glow:var(--color-night-sun)]' },
  { icon: HandCoinsIcon, amount: '+1 credit', text: 'for every hour you teach', color: '[--glow:var(--color-night-teal)]' },
];

function HowItWorks() {
  const [list, isSeen] = useSeen();
  return (
    <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-14 sm:py-20">
      <h2 className="heading-line text-2xl sm:text-3xl">How it works</h2>
      <ol ref={list} data-seen={isSeen || undefined} className="steps mt-8 grid md:grid-cols-3">
        {steps.map(({ icon: Icon, color, line, title, text }, i) => (
          <li key={title} style={{ '--step': i }} className="step grid grid-cols-[auto_1fr] gap-x-4 md:block">
            <div className="flex flex-col items-center md:flex-row">
              <span className={`step-icon grid size-12 shrink-0 place-items-center rounded-xl text-white ${color}`}><Icon className="size-6" aria-hidden="true" /></span>
              {i < steps.length - 1 && (
                <>
                  <span className="step-line is-down w-px flex-1 origin-top bg-brand md:hidden" aria-hidden="true" />
                  <span className="step-line hidden h-px flex-1 origin-left bg-brand md:block" aria-hidden="true" />
                </>
              )}
            </div>
            <div className={`card card-lift accent-line mb-6 p-5 md:mt-5 md:mb-0 md:min-h-40 ${i < steps.length - 1 ? 'md:mr-5' : ''} ${line}`}>
              <h3 className="text-lg">{i + 1}. {title}</h3>
              <p className="mt-1 text-ink-soft">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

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
              <p className="mt-4 max-w-lg text-lg">
                SkillCircle finds the people who make a fair swap possible, even when it takes three. No money changes hands.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to={user ? '/dashboard' : '/register'} className="btn btn-light min-h-12 px-5">{user ? 'Go to your dashboard' : 'Create account'}<ArrowRightIcon className="size-5" aria-hidden="true" /></Link>
                <a href="#speak" className="btn btn-outline min-h-12 px-5"><MicrophoneIcon className="size-5" aria-hidden="true" />Find a match by voice</a>
              </div>
            </div>
            <div className="mx-auto w-full max-w-md min-w-0">
              <ExampleCircle />
            </div>
          </div>
        </section>

        <SkillStrip />
        <div className="bg-tint-green"><Reveal><HowItWorks /></Reveal></div>
        <SkillWall user={user} onPick={(want) => setPick({ want })} />
        <Reveal><FindByVoice user={user} pick={pick} /></Reveal>
        <section className="relative isolate overflow-hidden bg-night text-white">
          <Reveal className="mx-auto grid max-w-6xl gap-x-16 gap-y-8 px-4 py-14 sm:py-20 lg:grid-cols-[1fr_1.6fr] lg:items-center">
            <Rings className="night-rings absolute -bottom-28 -left-32 -z-10 size-64 max-sm:hidden" />
            <div>
              <h2 className="text-2xl sm:text-3xl">No match yet? Use a credit.</h2>
              <p className="mt-2 max-w-lg text-night-soft">
                Credits let you learn without swapping directly. They cannot be bought or sold: the only way to earn one is to teach.
              </p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-3">
              {credits.map(({ icon: Icon, amount, text, color }) => (
                <li key={amount} className={`night-card ${color}`}>
                  <Icon weight="fill" className="size-8" aria-hidden="true" />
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
