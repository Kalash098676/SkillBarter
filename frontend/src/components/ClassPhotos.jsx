import guitarLarge from '../assets/class-guitar-960.webp';
import guitarSmall from '../assets/class-guitar-480.webp';
import notesLarge from '../assets/class-notes-960.webp';
import notesSmall from '../assets/class-notes-480.webp';
import talkLarge from '../assets/class-talk-960.webp';
import talkSmall from '../assets/class-talk-480.webp';

const photos = [
  { small: guitarSmall, large: guitarLarge, title: 'Play along', text: 'Your teacher sees your hands and helps on the spot.', alt: 'A person sits on the floor with a guitar, in a video call on a tablet', color: 'bg-coral', shift: '' },
  { small: notesSmall, large: notesLarge, title: 'Ask anything', text: 'One teacher, one student. There is no back row.', alt: 'A person writes in a notebook during a video call at a sunny desk', color: 'bg-sun', shift: 'md:mt-24' },
  { small: talkSmall, large: talkLarge, title: 'Then swap roles', text: 'In another class, you are the one who explains.', alt: 'Hands explain something in front of a laptop with a video call', color: 'bg-teal', shift: 'md:mt-48' },
];

// Real pictures of learning over a video call, stepping down like a staircase.
export default function ClassPhotos() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-16 md:pt-28">
      <h2 className="max-w-4xl text-5xl sm:text-7xl">Two screens, one skill</h2>
      <ul className="mt-10 grid gap-6 md:-mt-2 md:grid-cols-3 md:pt-14">
        {photos.map(({ small, large, title, text, alt, color, shift }) => (
          <li key={title} className={shift}>
            <figure className={`overflow-hidden rounded-[2.5rem] ${color}`}>
              <img
                src={large}
                srcSet={`${small} 480w, ${large} 960w`}
                sizes="(min-width: 1280px) 400px, (min-width: 768px) 32vw, 94vw"
                width="960"
                height="720"
                loading="lazy"
                decoding="async"
                alt={alt}
                className="aspect-4/3 w-full object-cover"
              />
              <figcaption className="p-6 lg:p-8">
                <p className="font-display text-3xl font-semibold">{title}</p>
                <p className="mt-2 text-lg">{text}</p>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-ink-soft">
        Photos and video from <a href="https://www.pexels.com" target="_blank" rel="noreferrer" className="link">Pexels</a>. The people in them are not SkillCircle members.
      </p>
    </section>
  );
}
