import { useEffect, useRef } from 'react';
import { useScene } from '../hooks/useScene.js';
import SkillIcon from './SkillIcon.jsx';

const COLORS = ['bg-coral', 'bg-teal'];
const CHIP = 'grid size-12 place-items-center rounded-full border-2 border-white text-ink sm:size-14';

// The same picture without WebGL: a flat coin with the skills around it.
function FlatOrbit({ credits, items }) {
  return (
    <div className="absolute inset-y-6 left-1/2 aspect-square max-w-full -translate-x-1/2">
      <div className="absolute inset-[27%] grid place-items-center rounded-full border-8 border-white/30 bg-sun font-display text-7xl font-semibold text-ink">{credits}</div>
      {items.map(({ skill, orbit }, i) => {
        const angle = (i / items.length) * Math.PI * 2;
        return (
          <span
            key={`${orbit}-${skill._id}`}
            style={{ left: `${50 + 43 * Math.sin(angle)}%`, top: `${50 - 43 * Math.cos(angle)}%` }}
            className={`absolute -translate-1/2 ${CHIP} ${COLORS[orbit]}`}
          >
            <SkillIcon name={skill.name} className="size-7" />
          </span>
        );
      })}
    </div>
  );
}

// The user's skills orbit their credit coin. It is only a picture: the page
// also shows the credits and the skills as text.
export default function CreditOrbit({ credits, teaches, wants }) {
  const items = [...teaches.map((skill) => ({ skill, orbit: 0 })), ...wants.map((skill) => ({ skill, orbit: 1 }))];
  const elements = useRef([]);
  const { container, scene, isReady } = useScene(async () => {
    const { mountCoin } = await import('../three/coinScene.js');
    const chips = items.map(({ orbit }, i) => ({ orbit, element: elements.current[i] }));
    return (element, onLost) => mountCoin(element, { credits, chips, onLost });
  });

  useEffect(() => {
    if (isReady) scene.current?.setCredits(credits);
  }, [isReady, credits, scene]);

  return (
    <div ref={container} aria-hidden="true" className="relative isolate aspect-square w-full overflow-hidden select-none sm:aspect-auto sm:h-96">
      {!isReady && <FlatOrbit credits={credits} items={items} />}
      {items.map(({ skill, orbit }, i) => (
        <div
          key={`${orbit}-${skill._id}`}
          ref={(element) => { elements.current[i] = element; }}
          className={`pointer-events-none absolute top-0 left-0 ${isReady ? '' : 'hidden'}`}
        >
          <span className={`${CHIP} ${COLORS[orbit]}`}>
            <SkillIcon name={skill.name} className="size-7 sm:size-8" />
          </span>
          <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 rounded-full bg-white px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap text-ink" style={{ opacity: 'var(--name, 0)' }}>
            {skill.name}
          </span>
        </div>
      ))}
    </div>
  );
}
