import { useEffect, useRef } from 'react';
import { useScene } from '../hooks/useScene.js';
import RippleTree from './RippleTree.jsx';

// The Ripple Tree in 3D. people is everybody in it, newIds are those who grow
// now, arrivals those to mark as new, and chosen is the person whose leaf stands out.
export default function LivingTree({ tree, skill, people, newIds, arrivals, chosen, onPick }) {
  const labels = useRef(new Map());
  // The scene is mounted once, so it reads the newest function from here.
  const pick = useRef(onPick);
  useEffect(() => { pick.current = onPick; });

  const { container, scene, isReady, hasFailed } = useScene(async () => {
    const { mountRipple } = await import('../three/rippleScene.js');
    return (element, onLost) =>
      mountRipple(element, { data: tree, newIds, labels: labels.current, onPick: (id) => pick.current(id), onLost });
  });
  useEffect(() => {
    if (isReady) scene.current?.choose(chosen);
  }, [isReady, chosen, scene]);

  const label = (id) => (element) => {
    if (element) labels.current.set(id, element);
  };
  const looks = `pointer-events-none absolute top-0 left-0 z-2 rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap transition-opacity ${isReady ? '' : 'hidden'}`;

  if (hasFailed) {
    return (
      <div className="rounded-3xl bg-white p-4 text-ink">
        <RippleTree data={tree} skill={skill} />
      </div>
    );
  }
  return (
    <div ref={container} aria-hidden="true" className="relative isolate h-[26rem] w-full overflow-hidden select-none sm:h-[34rem]">
      <span ref={label('root')} className={`${looks} bg-white text-ink`}>You</span>
      {people.map(({ id, name }) => (
        <span key={id} ref={label(id)} className={`${looks} ${arrivals.has(id) ? 'bg-sun text-ink' : 'bg-white text-ink'}`} style={{ opacity: 0 }}>
          {name.split(' ')[0]}
        </span>
      ))}
    </div>
  );
}
