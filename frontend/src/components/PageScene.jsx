import SkillIcon, { categoryClass } from './SkillIcon.jsx';

// In the empty space beside the page, so only on wide screens.
const TILES = [
  { name: 'Guitar', place: 'top-[24%] left-[3vw]', time: '9s', delay: '0s' },
  { name: 'Java', place: 'top-[52%] left-[5.5vw]', time: '11s', delay: '-4s' },
  { name: 'Photography', place: 'top-[80%] left-[2.5vw]', time: '10s', delay: '-7s' },
  { name: 'Yoga', place: 'top-[34%] right-[4.5vw]', time: '10s', delay: '-2s' },
  { name: 'Cooking', place: 'top-[62%] right-[2.5vw]', time: '9.5s', delay: '-5s' },
  { name: 'Hindi', place: 'top-[86%] right-[5vw]', time: '12s', delay: '-8s' },
];
const RIPPLES = [90, 160, 230, 300, 370];

// The background of a page in the colour of that page (a .tone- class around
// it). It stays in place while the page scrolls. isDark: fills its parent instead,
// for white text on it. Only decoration.
export default function PageScene({ isDark = false }) {
  return (
    <div className={`scene ${isDark ? 'is-dark' : ''}`} aria-hidden="true">
      <div className="scene-dots" />
      <svg viewBox="0 0 800 800" fill="none" className="scene-ripples">
        {RIPPLES.map((r, i) => <circle key={r} cx="400" cy="400" r={r} style={{ '--delay': `${i * 110}ms`, opacity: 0.42 - i * 0.07 }} />)}
      </svg>
      {TILES.map(({ name, place, time, delay }, i) => (
        <span key={name} className={`scene-tile badge-in ${place}`} style={{ animationDelay: `${300 + i * 90}ms`, animationFillMode: 'backwards' }}>
          <span className={`float-tile ${categoryClass(name)}`} style={{ '--time': time, '--delay': delay }}><SkillIcon name={name} className="size-6" /></span>
        </span>
      ))}
    </div>
  );
}
