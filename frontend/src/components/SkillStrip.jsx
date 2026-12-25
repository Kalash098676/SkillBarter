import { useState } from 'react';
import { spokenSkills } from '../utils/hearSkills.js';
import PauseButton from './PauseButton.jsx';
import SkillTag from './SkillTag.jsx';

// The skills pass by slowly. The list is there twice, so it can start over
// without a jump. Without motion it is one plain list.
export default function SkillStrip() {
  const [isPaused, setPaused] = useState(false);
  const list = (isCopy) => (
    <ul className="strip-list" aria-hidden={isCopy || undefined}>
      {spokenSkills.map(({ name }) => <li key={name} className="shrink-0"><SkillTag name={name} /></li>)}
    </ul>
  );
  return (
    <section aria-label="Skills on SkillCircle" className="border-y border-line bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <div className={`strip ${isPaused ? 'is-paused' : ''}`}>
          <div className="strip-track">
            {list(false)}
            {list(true)}
          </div>
        </div>
        <PauseButton what="moving skills" isPaused={isPaused} onToggle={() => setPaused(!isPaused)} className="text-ink-soft hover:bg-mist hover:text-ink motion-reduce:hidden" />
      </div>
    </section>
  );
}
