import { useEffect } from 'react';
import { CalendarCheckIcon, CirclesThreeIcon, HandWavingIcon, HandshakeIcon, MicrophoneIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import ClassPhotos from '../components/ClassPhotos.jsx';
import HandsVideo from '../components/HandsVideo.jsx';
import Logo from '../components/Logo.jsx';
import SkillRing from '../components/SkillRing.jsx';
import SpeakCircle from '../components/SpeakCircle.jsx';
import Tilt from '../components/Tilt.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePopup } from '../context/PopupContext.jsx';
import { readStored, store } from '../utils/storage.js';

const steps = [
  { title: 'List your skills', text: 'Choose what you can teach, what you want to learn and when you are free.', color: 'bg-coral', icon: HandshakeIcon, MicrophoneIcon },
  { title: 'Find your circle', text: 'We look for two-way swaps and three-way circles, then rank the best fits.', color: 'bg-teal', icon: CirclesThreeIcon },
  { title: 'Meet and learn', text: 'Once everyone accepts, book one-hour classes on Google Meet.', color: 'bg-ink text-white', icon: CalendarCheckIcon },
];

const WELCOMED = 'skillcircle:welcomed';

// Greets a new visitor once per browser.
function useWelcome(isGuest) {
  const { show } = usePopup();
  useEffect(() => {
    if (!isGuest || readStored(WELCOMED)) return;
    const timer = setTimeout(() => {
      store(WELCOMED, true);
      show({
        tone: 'teal',
        icon: HandWavingIcon,
        title: 'Swap skills, not money',
        text: 'You teach one person. Someone else teaches you. If two people do not fit, a third one closes the circle.',
        actions: [
          { label: 'Look around', kind: 'primary', focus: true },
          { label: 'Create an account', value: '/register' },
        ],
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, [isGuest, show]);
}

export default function Landing() {
  const { user, status } = useAuth();
  useWelcome(status === 'ready' && !user);

  return (
    <div className="overflow-x-clip">
      <div className="bg-sun">
        <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
          <Logo />
          {user ? (
            <Link to="/dashboard" className="btn btn-quiet">Dashboard</Link>
          ) : (
            <Link to="/login" className="btn btn-quiet">Log in</Link>
          )}
        </header>

        <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 pt-6 pb-14 lg:grid-cols-[1fr_1.1fr] lg:pt-4 lg:pb-20">
          <div>
            <h1 className="text-[clamp(3.25rem,8.6vw,6.25rem)] leading-none">
              Teach what you know. Learn what you don’t.
            </h1>
            <p className="mt-6 max-w-lg text-xl">
              No money changes hands. If two people don’t match, SkillCircle finds the third person who completes the loop.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#speak" className="btn btn-primary min-h-14 px-8 text-xl">
                <MicrophoneIcon weight="duotone" className="size-7" aria-hidden="true" />
                Speak your circle
              </a>
              <Link to={user ? '/dashboard' : '/register'} className="btn btn-quiet min-h-14 px-8 text-xl">
                {user ? 'Go to your dashboard' : 'Create an account'}
              </Link>
            </div>
          </div>
          <div className="mx-auto w-full max-w-2xl min-w-0">
            <SkillRing startPath={user ? '/matches' : '/register'} />
          </div>
        </section>
      </div>

      <main>
        <SpeakCircle user={user} />

        <HandsVideo>
          <h2 className="text-6xl sm:text-8xl">One hour is enough to start</h2>
          <p className="mt-5 max-w-xl text-xl">Every class is one hour on Google Meet, with one person teaching and one person learning.</p>
        </HandsVideo>

        <section>
          <h2 className="mx-auto max-w-7xl px-4 py-14 text-5xl sm:py-20 sm:text-7xl">How it works</h2>
          <ol className="mx-auto grid max-w-7xl gap-5 px-4 md:grid-cols-3">
            {steps.map(({ title, text, color, icon: Icon }, i) => (
              <li key={title}>
                <Tilt max={9} className={`flex flex-col rounded-[2.5rem] px-6 pt-8 pb-10 md:min-h-[30rem] lg:px-9 ${color}`}>
                  <div className="flex items-start justify-between transform-3d">
                    <span className="lift [--lift:50px] font-display text-8xl leading-none font-semibold lg:text-9xl">{i + 1}</span>
                    <Icon weight="duotone" className="lift size-20 [--lift:90px]" aria-hidden="true" />
                  </div>
                  <h3 className="lift mt-10 text-4xl md:mt-auto">{title}</h3>
                  <p className="mt-3 max-w-sm text-lg">{text}</p>
                </Tilt>
              </li>
            ))}
          </ol>
        </section>

        <ClassPhotos />

        <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-16 md:grid-cols-[auto_1fr] md:gap-14 md:py-28">
          <div className="grid size-44 place-items-center rounded-full border-[10px] border-sun bg-ink font-display text-8xl font-semibold text-white sm:size-56" aria-hidden="true">2</div>
          <div>
            <h2 className="text-5xl sm:text-6xl">No match yet? Use a credit.</h2>
            <p className="mt-5 max-w-2xl text-xl text-ink-soft">
              Everyone starts with 2 credits. One credit is one hour with any teacher, and you earn one back for every hour you teach.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
