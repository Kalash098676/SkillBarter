const RIPPLES = [90, 160, 230, 300, 370];

const Ripples = ({ className }) => (
  <svg viewBox="0 0 800 800" fill="none" className={`scene-ripples ${className}`}>
    {RIPPLES.map((r, i) => <circle key={r} cx="400" cy="400" r={r} style={{ '--delay': `${i * 110}ms`, opacity: 0.42 - i * 0.07 }} />)}
  </svg>
);

// The background of a page in the colour of that page (a .tone- class around
// it). It stays in place while the page scrolls. isDark: fills its parent instead,
// for white text on it. Only decoration.
export default function PageScene({ isDark = false }) {
  return (
    <div className={`scene ${isDark ? 'is-dark' : ''}`} aria-hidden="true">
      <div className="scene-dots" />
      <Ripples className="is-main" />
      {!isDark && <Ripples className="is-second" />}
    </div>
  );
}
