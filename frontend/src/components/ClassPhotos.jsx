import { clips } from '../utils/clips.js';
import Clip from './Clip.jsx';
import Reveal from './Reveal.jsx';
import guitarLarge from '../assets/class-guitar-960.webp';
import guitarSmall from '../assets/class-guitar-480.webp';
import guitarWide from '../assets/class-guitar-1400.webp';
import notesLarge from '../assets/class-notes-960.webp';
import notesSmall from '../assets/class-notes-480.webp';
import talkLarge from '../assets/class-talk-960.webp';
import talkSmall from '../assets/class-talk-480.webp';

const photos = [
  { small: guitarSmall, large: guitarLarge, title: 'Play along', text: 'Your teacher sees your hands and helps on the spot.', alt: 'A person sits on the floor with a guitar, in a video call on a tablet' },
  { small: notesSmall, large: notesLarge, title: 'Ask anything', text: 'One teacher, one student. There is no back row.', alt: 'A person writes in a notebook during a video call at a sunny desk' },
  { small: talkSmall, large: talkLarge, title: 'Then swap roles', text: 'In another class, you are the one who explains.', alt: 'Hands explain something in front of a laptop with a video call' },
];

// Without its video, the first photo is the large one and not shown twice.
const row = clips.learn.video ? photos : photos.slice(1);
const feature = clips.learn.video
  ? { title: 'Learn by doing', text: 'One hour, one skill, and somebody who is there just for you.', alt: 'A person at a desk with books and plants explains something in a video call' }
  : photos[0];

export default function ClassPhotos() {
  return (
    <section className="aurora is-sunny bg-tint-sand"><div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
      <h2 className="heading-line text-2xl sm:text-3xl">Every class is one to one, by video call</h2>
      <Reveal className="photo mt-8">
        <div className="relative aspect-video overflow-hidden rounded-xl lg:aspect-21/9">
          <Clip name="learn" photo={{ src: guitarWide, srcSet: `${guitarLarge} 960w, ${guitarWide} 1400w` }} sizes="(min-width: 1152px) 1120px, 94vw" alt={feature.alt} />
        </div>
        <div className="photo-caption">
          <h3 className="mt-4 text-lg">{feature.title}</h3>
          <p className="mt-1 text-ink-soft">{feature.text}</p>
        </div>
      </Reveal>
      <ul className={`mt-8 grid gap-8 md:gap-6 ${row.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        {row.map(({ small, large, title, text, alt }, i) => (
          <Reveal as="li" key={title} delay={i * 90} className="photo">
            <div className="overflow-hidden rounded-xl"><img
              src={large}
              srcSet={`${small} 480w, ${large} 960w`}
              sizes={row.length === 3 ? '(min-width: 1152px) 357px, (min-width: 768px) 31vw, 94vw' : '(min-width: 1152px) 548px, (min-width: 768px) 47vw, 94vw'}
              width="960"
              height="720"
              loading="lazy"
              decoding="async"
              alt={alt}
              className="photo-image aspect-4/3 w-full object-cover"
            /></div>
            <div className="photo-caption">
              <h3 className="mt-4 text-lg">{title}</h3>
              <p className="mt-1 text-ink-soft">{text}</p>
            </div>
          </Reveal>
        ))}
      </ul>
    </div></section>
  );
}
