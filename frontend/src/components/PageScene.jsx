const RIPPLES = [90, 160, 230, 300, 370];

const Ripples = () => (
  <svg viewBox="0 0 800 800" fill="none" className="scene-ripples">
    {RIPPLES.map((r, i) => <circle key={r} cx="400" cy="400" r={r} style={{ '--delay': `${i * 110}ms`, opacity: 0.3 - i * 0.045 }} />)}
  </svg>
);

// The dark decorative background of the login pages and of the end of the front
// page. It fills its parent, for white text on it. Other pages stay plain.
export default function PageScene() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="scene-dots" />
      <Ripples />
    </div>
  );
}
