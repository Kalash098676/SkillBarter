// The three arcs of the logo, drawn once, one after another. Only decoration.
export default function Rings({ className = '' }) {
  const arcs = [
    ['stroke-coral', 'M57 12A40 40 0 0 1 87 65'],
    ['stroke-sun', 'M80 77A40 40 0 0 1 20 77'],
    ['stroke-teal', 'M13 65A40 40 0 0 1 43 12'],
  ];
  return (
    <svg viewBox="0 0 100 100" fill="none" strokeWidth="9" strokeLinecap="round" className={className} aria-hidden="true">
      {arcs.map(([color, path], i) => (
        <path key={color} d={path} pathLength="1" className={`draw-line ${color}`} style={{ '--leg': '0.4s', '--delay': `${0.15 + i * 0.3}s` }} />
      ))}
    </svg>
  );
}
