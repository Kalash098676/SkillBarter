import { useRef } from 'react';
import { GuitarIcon, TableIcon, TranslateIcon } from '@phosphor-icons/react';
import { useSkillRound } from '../hooks/useSkillRound.js';
import SwapCircle from './SwapCircle.jsx';

const LEG = 0.4; // seconds for one line
const START = 0.6; // the people are there by then
const DRAWN = (START + 3 * LEG + 0.15) * 1000;
const TILT = 4; // degrees

const people = [
  { name: 'Asha', teaches: 'Guitar' },
  { name: 'Vikram', teaches: 'Excel' },
  { name: 'Leela', teaches: 'Hindi' },
];
// Line i of the circle belongs to class i.
const classes = [
  { skill: 'Guitar', text: 'Asha teaches Vikram', time: 'Tue, 6:00 pm', icon: GuitarIcon, tone: 'tone-coral' },
  { skill: 'Excel', text: 'Vikram teaches Leela', time: 'Thu, 7:30 pm', icon: TableIcon, tone: 'tone-sun' },
  { skill: 'Hindi', text: 'Leela teaches Asha', time: 'Sat, 11:00 am', icon: TranslateIcon, tone: 'tone-teal' },
];

// The picture of the landing page. The people appear, the lines join them, and
// then the skills travel from teacher to student. Everything can be read from
// the start; the movement only points at it.
export default function ExampleCircle() {
  const box = useSkillRound(DRAWN);
  const card = useRef(null);

  // The card turns a little towards the mouse. index.css does this on large
  // screens with a mouse only.
  function tilt(event) {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - left) / width) * 2 - 1;
    const y = ((event.clientY - top) / height) * 2 - 1;
    const degrees = TILT / Math.max(1, Math.hypot(x, y)); // never more, also in the corners
    card.current.style.setProperty('--turn-x', `${-y * degrees}deg`);
    card.current.style.setProperty('--turn-y', `${x * degrees}deg`);
  }

  return (
    <div ref={box} onPointerMove={tilt} className="tilt-area">
      <section ref={card} aria-labelledby="example-circle" className="tilt card p-5 sm:p-6">
        <h2 id="example-circle" className="text-base">Example circle</h2>
        <div className="relative mx-auto mt-2 max-w-80">
          <SwapCircle people={people} drawing isLiving leg={LEG} delay={START} className="w-full overflow-visible" />
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {classes.map(({ skill, icon: Icon, tone }) => (
              <div key={skill} data-icon className={`traveller-icon ${tone}`}>
                <span><Icon weight="fill" className="size-4" /></span>
              </div>
            ))}
          </div>
        </div>
        <ul className="mt-3">
          {classes.map(({ skill, text, time, tone }) => (
            <li key={skill} className={`relative isolate flex items-center gap-3 border-t border-line py-2.5 ${tone}`}>
              <span data-row className="absolute -inset-x-2 inset-y-1 -z-10 rounded-lg bg-(--tone-soft) opacity-0" aria-hidden="true" />
              <span className="size-2.5 shrink-0 rounded-full bg-(--tone)" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{skill}</p>
                <p className="text-sm text-ink-soft">{text}</p>
              </div>
              <p className="shrink-0 text-sm font-semibold tabular-nums">{time}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
