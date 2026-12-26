import { useRef, useState } from 'react';
import { CalendarCheckIcon, CirclesThreeIcon, ListChecksIcon, PaperPlaneTiltIcon, VideoCameraIcon } from '@phosphor-icons/react';
import step1 from '../assets/process/step-1.webp';
import step2 from '../assets/process/step-2.webp';
import step3 from '../assets/process/step-3.webp';
import step4 from '../assets/process/step-4.webp';
import step5 from '../assets/process/step-5.webp';
import Clip from './Clip.jsx';
import MotionButton from './MotionButton.jsx';

// "How it works", shown with a recording of the app itself. start: the second
// at which a step begins in process.mp4. Change these with a new recording.
const LENGTH = 23;
const steps = [
  { start: 0, icon: ListChecksIcon, tone: 'tone-coral', picture: step1, title: 'List your skills', text: 'Choose what you can teach, what you want to learn and when you are free.' },
  { start: 5.8, icon: CirclesThreeIcon, tone: 'tone-sun', picture: step2, title: 'Find your circle', text: 'We look for two-way swaps and three-person circles, and rank the best fits.' },
  { start: 9.9, icon: PaperPlaneTiltIcon, tone: 'tone-teal', picture: step3, title: 'Send a request', text: 'One tap asks everyone. The swap starts when all of them accept.' },
  { start: 14.6, icon: CalendarCheckIcon, tone: 'tone-fitness', picture: step4, title: 'Classes are booked', text: 'Each class gets a time that fits both people. You can change yours later.' },
  { start: 18.9, icon: VideoCameraIcon, tone: 'tone-career', picture: step5, title: 'Meet by video call', text: 'Join from your classes page. You teach an hour, and you learn an hour.' },
];

export default function AppTour() {
  const player = useRef(null);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0); // of the active step, 0 to 1

  function handleTime(time) {
    const i = steps.findLastIndex((step) => time >= step.start);
    setActive(i);
    setProgress(Math.min(1, (time - steps[i].start) / ((steps[i + 1]?.start ?? LENGTH) - steps[i].start)));
  }
  function choose(i) {
    setActive(i);
    setProgress(0);
    if (player.current) player.current.currentTime = steps[i].start + 0.02;
  }

  return (
    <section id="how-it-works" className="mx-auto grid max-w-6xl scroll-mt-16 items-center gap-x-16 gap-y-6 px-4 py-14 sm:py-20 lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0">
        <h2 className="heading-line text-2xl sm:text-3xl">How it works</h2>
        <p className="mt-4 max-w-lg text-ink-soft">This is the real app, from the first skill to the first class. The members in it are examples.</p>
        <ol className="mt-6 grid grid-cols-5 gap-2 lg:grid-cols-1">
          {steps.map(({ icon: Icon, tone, title, text }, i) => (
            <li key={title}>
              <button type="button" onClick={() => choose(i)} aria-current={active === i ? 'step' : undefined} className={`tour-step ${tone}`}>
                <span className="tour-icon"><Icon className="size-6" aria-hidden="true" /></span>
                <span className="min-w-0 max-lg:sr-only">
                  <span className="block text-lg font-semibold">{i + 1}. {title}</span>
                  <span className="mt-0.5 block text-ink-soft">{text}</span>
                </span>
                <span className="tour-line" aria-hidden="true"><span style={{ transform: `scaleX(${active === i ? progress : 0})` }} /></span>
              </button>
            </li>
          ))}
        </ol>
        {/* Below the icons on small screens. The buttons already say it to screen readers. */}
        <div className="mt-4 min-h-24 lg:hidden" aria-hidden="true">
          <p className="text-lg font-semibold">{active + 1}. {steps[active].title}</p>
          <p className="mt-0.5 text-ink-soft">{steps[active].text}</p>
        </div>
      </div>
      <div className="grid justify-items-center gap-4">
      <div className="mx-auto w-full max-w-80 rounded-[2.25rem] bg-night p-2.5 shadow-float">
        <div className="relative aspect-[540/1052] overflow-hidden rounded-[1.75rem]">
          <Clip
            name="process"
            photo={{ src: steps[active].picture, isFixed: true }}
            alt={`The app on a phone: ${steps[active].title}`}
            player={player}
            onTime={handleTime}
          />
        </div>
      </div>
      <MotionButton hasText />
      </div>
    </section>
  );
}
