import { useEffect, useRef, useState } from 'react';
import { CirclesThreeIcon } from '@phosphor-icons/react';

const BACKS = ['bg-coral', 'bg-sun', 'bg-teal'];

// Deals its content as a face-down card, which flips once it is on screen.
// Without isNew it is simply shown.
export default function Reveal({ isNew, index, onShown, children }) {
  const [stage, setStage] = useState(isNew ? 'waiting' : 'open'); // waiting | flipping | open
  const box = useRef(null);

  useEffect(() => {
    if (stage !== 'waiting') return;
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setStage('flipping');
    }, { threshold: 0.12 });
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, [stage]);

  function handleEnd(event) {
    if (event.animationName !== 'deal') return; // from something inside the card
    setStage('open');
    onShown();
  }

  return (
    <div ref={box} className={`reveal-${stage}`} style={{ '--delay': `${Math.min(index, 2) * 160}ms` }}>
      <div className="reveal-card" onAnimationEnd={handleEnd}>
        <div className="reveal-front">{children}</div>
        {stage !== 'open' && (
          <div className={`reveal-back grid place-items-center overflow-hidden rounded-[2rem] text-ink ${BACKS[index % 3]}`} aria-hidden="true">
            <CirclesThreeIcon weight="duotone" className="size-40 sm:size-56" />
          </div>
        )}
      </div>
    </div>
  );
}
