const COLORS = ['bg-coral', 'bg-sun', 'bg-teal'];
const PIECES = Array.from({ length: 20 }, (_, i) => {
  const angle = (i / 20) * 2 * Math.PI;
  const far = 78 + ((i * 37) % 45); // looks random, and is the same every time
  return {
    color: COLORS[i % 3],
    shape: i % 4 === 0 ? 'size-2 rounded-full' : 'h-3 w-1.5 rounded-xs',
    style: { '--x': `${Math.round(Math.cos(angle) * far)}px`, '--y': `${Math.round(Math.sin(angle) * far)}px`, '--turn': `${120 + ((i * 97) % 300)}deg` },
  };
});

// Bursts once from the middle of the box around it. delay in seconds.
export default function Confetti({ delay = 0 }) {
  return (
    <span className="pointer-events-none absolute top-1/2 left-1/2 z-10" style={{ '--delay': `${delay}s` }} aria-hidden="true">
      {PIECES.map(({ color, shape, style }, i) => <span key={i} className={`confetti ${color} ${shape}`} style={style} />)}
    </span>
  );
}
