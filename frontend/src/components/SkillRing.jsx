import { useRef } from 'react';
import { usePopup } from '../context/PopupContext.jsx';
import { useScene } from '../hooks/useScene.js';
import { heroSkills } from '../utils/heroSkills.js';
import SkillIcon from './SkillIcon.jsx';
import SkillObject from './SkillObject.jsx';

const ARCS = ['stroke-coral', 'stroke-teal', 'stroke-ink'];

// The same ring without WebGL, also shown while 3D is loading.
function FlatRing({ onPick }) {
  return (
    <div className="absolute inset-y-[9%] left-1/2 aspect-square -translate-x-1/2">
      <svg viewBox="0 0 100 100" className="size-full">
        {ARCS.map((color, i) => (
          <g key={color} transform={`rotate(${i * 120} 50 50)`} fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={color}>
            <path d="M 50 8 A 42 42 0 0 1 84.5 74" />
            <path d="M 90.2 71.5 L 84.5 74 L 83.6 67.8" />
          </g>
        ))}
      </svg>
      {heroSkills.map(({ kind, name }, i) => {
        const angle = ((i + 0.5) / heroSkills.length) * Math.PI * 2;
        return (
          <div
            key={kind}
            onClick={() => onPick(i)}
            style={{ left: `${50 + 42 * Math.sin(angle)}%`, top: `${50 - 42 * Math.cos(angle)}%` }}
            className="absolute grid size-[21%] -translate-1/2 cursor-pointer place-items-center rounded-full bg-white"
          >
            <SkillIcon name={name} className="size-3/5" />
          </div>
        );
      })}
    </div>
  );
}

// The big ring of the landing page. The picture is for mouse and touch, the
// buttons below it do the same for keyboards and screen readers.
export default function SkillRing({ startPath }) {
  const { show } = usePopup();

  function openSkill(index) {
    const { kind, name, tone, text } = heroSkills[index];
    show({
      tone,
      visual: <SkillObject kind={kind} name={name} />,
      title: name,
      text,
      actions: [
        { label: 'Find a teacher', value: startPath, kind: 'primary', focus: true },
        { label: 'Close' },
      ],
    });
  }

  // The scene is mounted once, so it reads the newest function from here.
  const pick = useRef(openSkill);
  pick.current = openSkill;

  const { container, scene, isReady } = useScene(async () => {
    const { mountRing } = await import('../three/ringScene.js');
    return (element, onLost) =>
      mountRing(element, { kinds: heroSkills.map(({ kind }) => kind), onPick: (index) => pick.current(index), onLost });
  });

  return (
    <div>
      <div ref={container} aria-hidden="true" className="relative aspect-square w-full lg:aspect-6/5 select-none">
        {!isReady && <FlatRing onPick={openSkill} />}
      </div>
      <ul aria-label="Example skills" className="flex flex-wrap justify-center gap-2">
        {heroSkills.map(({ kind, name }, i) => (
          <li key={kind}>
            <button
              type="button"
              aria-haspopup="dialog"
              className="flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-semibold hover:bg-ink hover:text-white"
              onClick={() => openSkill(i)}
              onFocus={() => scene.current?.focus(i)}
              onBlur={() => scene.current?.focus(-1)}
              onPointerEnter={(event) => { if (event.pointerType === 'mouse') scene.current?.focus(i); }}
              onPointerLeave={() => scene.current?.focus(-1)}
            >
              <SkillIcon name={name} className="size-5" />
              {name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
