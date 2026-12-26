import { GiftIcon, HandCoinsIcon, UsersIcon } from '@phosphor-icons/react';
import Reveal from './Reveal.jsx';
import notesLarge from '../assets/class-notes-960.webp';
import notesSmall from '../assets/class-notes-480.webp';

const facts = [
  { icon: UsersIcon, title: 'One hour, two people', text: 'You and your teacher, or you and your student, at a time you both have free.', color: 'tone-coral' },
  { icon: GiftIcon, title: 'No match yet? Use a credit', text: 'You get 2 when you join. One credit pays for one hour with any teacher.', color: 'tone-sun' },
  { icon: HandCoinsIcon, title: 'Teach to earn more', text: 'Every hour you teach earns you one. Credits cannot be bought or sold.', color: 'tone-teal' },
];

// What a class is, and what it costs.
export default function ClassAndCredits() {
  return (
    <section className="aurora is-sunny bg-tint-sand">
      <div className="mx-auto grid max-w-6xl items-center gap-x-16 gap-y-8 px-4 py-14 sm:py-20 lg:grid-cols-2">
        <Reveal className="photo photo-drift relative h-60 overflow-hidden rounded-xl bg-night sm:h-80 lg:h-[26rem]">
          <img
            src={notesLarge}
            srcSet={`${notesSmall} 480w, ${notesLarge} 960w`}
            sizes="(min-width: 1024px) 34rem, 94vw"
            loading="lazy"
            decoding="async"
            alt="A person writes in a notebook during a video call at a sunny desk"
            className="photo-image absolute inset-0 size-full object-cover object-[45%_50%]"
          />
        </Reveal>
        <Reveal delay={90}>
          <h2 className="heading-line text-2xl sm:text-3xl">Every class is one to one, by video call</h2>
          <ul className="mt-6 grid gap-5">
            {facts.map(({ icon: Icon, title, text, color }, i) => (
              <li key={title} className={`fact flex gap-4 ${color}`} style={{ '--delay': `${200 + i * 140}ms` }}>
                <Icon weight="fill" className="size-7 shrink-0 text-(--tone)" aria-hidden="true" />
                <div>
                  <h3 className="text-lg">{title}</h3>
                  <p className="mt-0.5 text-ink-soft">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
