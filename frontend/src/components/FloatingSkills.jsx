import SkillIcon, { categoryClass } from './SkillIcon.jsx';

// Small skill tiles that float at the corners of a card. Only decoration.
const TILES = [
  { name: 'Guitar', place: '-top-5 -left-4 sm:-left-7', time: '7s', delay: '0s' },
  { name: 'Python', place: 'top-1/4 -right-3 sm:-right-7', time: '8.5s', delay: '-2s' },
  { name: 'Baking', place: 'bottom-1/3 -left-3 sm:-left-8 max-sm:hidden', time: '9s', delay: '-4s' },
  { name: 'Yoga', place: '-right-3 -bottom-5 sm:-right-5', time: '7.5s', delay: '-3s' },
];

export default function FloatingSkills() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {TILES.map(({ name, place, time, delay }, i) => (
        <span key={name} className={`absolute ${place}`}>
          <span className="badge-in block" style={{ animationDelay: `${600 + i * 150}ms`, animationFillMode: 'backwards' }}>
            <span className={`float-tile ${categoryClass(name)}`} style={{ '--time': time, '--delay': delay }}><SkillIcon name={name} className="size-6" /></span>
          </span>
        </span>
      ))}
    </div>
  );
}
