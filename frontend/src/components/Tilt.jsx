import { useRef } from 'react';

// A card that leans towards the mouse. Children with the class "lift" rise
// out of it, --lift sets how far. Touch and reduced motion get a flat card.
export default function Tilt({ children, max = 7, className = '' }) {
  const card = useRef(null);

  function lean(event) {
    if (event.pointerType !== 'mouse') return;
    // Measured on the outer box, which never moves.
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - left) / width - 0.5;
    const y = (event.clientY - top) / height - 0.5;
    const { style } = card.current;
    style.setProperty('--lean-x', `${(-y * 2 * max).toFixed(2)}deg`);
    style.setProperty('--lean-y', `${(x * 2 * max).toFixed(2)}deg`);
    style.setProperty('--raised', 1);
  }
  function rest() {
    for (const name of ['--lean-x', '--lean-y', '--raised']) card.current.style.removeProperty(name);
  }

  return (
    <div className="tilt h-full" onPointerMove={lean} onPointerLeave={rest}>
      <div ref={card} className={`tilt-card h-full ${className}`}>{children}</div>
    </div>
  );
}
