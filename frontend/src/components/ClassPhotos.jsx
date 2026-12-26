import { CalendarCheckIcon, ClockIcon, UsersIcon } from '@phosphor-icons/react';
import Reveal from './Reveal.jsx';
import notesLarge from '../assets/class-notes-960.webp';
import notesSmall from '../assets/class-notes-480.webp';
import notesWide from '../assets/class-notes-1400.webp';
import talkLarge from '../assets/class-talk-960.webp';
import talkSmall from '../assets/class-talk-480.webp';
import talkWide from '../assets/class-talk-1400.webp';

const photos = [
  { small: talkSmall, large: talkLarge, wide: talkWide, title: 'Teach by talking', text: 'Explain it your way. Your student can stop you and ask at any time.', alt: 'Hands explain something in front of a laptop with a video call', size: 'lg:col-span-3', focus: 'object-[70%_50%]', sizes: '(min-width: 1152px) 662px, (min-width: 1024px) 58vw, 94vw' },
  { small: notesSmall, large: notesLarge, wide: notesWide, title: 'Learn at your own desk', text: 'One teacher, one student. There is no back row.', alt: 'A person writes in a notebook during a video call at a sunny desk', size: 'lg:col-span-2', focus: 'object-[45%_50%]', sizes: '(min-width: 1152px) 640px, (min-width: 1024px) 56vw, 94vw' },
];
const facts = [
  { icon: ClockIcon, title: 'One hour', text: 'Every class has the same length, so every swap is fair.', color: 'tone-coral' },
  { icon: UsersIcon, title: 'Two people', text: 'You and your teacher, or you and your student.', color: 'tone-sun' },
  { icon: CalendarCheckIcon, title: 'A time that fits', text: 'Classes are booked in hours you both have free.', color: 'tone-teal' },
];

export default function ClassPhotos() {
  return (
    <section className="aurora is-sunny bg-tint-sand">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <Reveal><h2 className="heading-line text-2xl sm:text-3xl">Every class is one to one, by video call</h2></Reveal>
        <ul className="mt-8 grid gap-4 lg:grid-cols-5">
          {photos.map(({ small, large, wide, title, text, alt, size, focus, sizes }, i) => (
            <Reveal as="li" key={title} delay={i * 90} className={`photo ${size}`}>
              <div className="relative isolate h-72 overflow-hidden rounded-xl bg-night sm:h-96 lg:h-[27rem]">
                <img
                  src={large}
                  srcSet={`${small} 480w, ${large} 960w, ${wide} 1400w`}
                  sizes={sizes}
                  loading="lazy"
                  decoding="async"
                  alt={alt}
                  className={`photo-image absolute inset-0 -z-10 size-full object-cover ${focus}`}
                />
                <div className="photo-shade absolute inset-x-0 bottom-0 px-5 pt-24 pb-5 text-white sm:px-6 sm:pb-6">
                  <div className="photo-caption">
                    <h3 className="text-xl">{title}</h3>
                    <p className="mt-1 max-w-md">{text}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </ul>
        <ul className="mt-8 grid gap-x-8 gap-y-6 md:grid-cols-3">
          {facts.map(({ icon: Icon, title, text, color }, i) => (
            <Reveal as="li" key={title} delay={i * 80} className={`flex gap-4 ${color}`}>
              <Icon weight="fill" className="size-7 shrink-0 text-(--tone)" aria-hidden="true" />
              <div>
                <h3 className="text-lg">{title}</h3>
                <p className="mt-1 text-ink-soft">{text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
