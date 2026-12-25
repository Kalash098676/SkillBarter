import { useScene } from '../hooks/useScene.js';
import SkillIcon from './SkillIcon.jsx';

// A skill as a turning 3D object, or as its icon without WebGL.
export default function SkillObject({ kind, name }) {
  const { container, isReady } = useScene(async () => {
    const { mountObject } = await import('../three/objectScene.js');
    return (element, onLost) => mountObject(element, { kind, onLost });
  });

  return (
    <div ref={container} aria-hidden="true" className="relative grid h-60 w-full place-items-center sm:h-72">
      {!isReady && <SkillIcon name={name} className="size-28" />}
    </div>
  );
}
