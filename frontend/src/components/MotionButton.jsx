import { PauseIcon, PlayIcon } from '@phosphor-icons/react';
import { toggleMotion, useMotionPaused } from '../utils/motion.js';

// Stops and starts every video and moving strip at once. Somebody who asked
// their device for less motion never sees them move, so there is no button.
export default function MotionButton({ className = 'btn-quiet', hasText = false }) {
  const isPaused = useMotionPaused();
  const Icon = isPaused ? PlayIcon : PauseIcon;
  const label = isPaused ? 'Play motion' : 'Pause motion';
  return (
    <button type="button" aria-label={hasText ? undefined : label} title={hasText ? undefined : label} onClick={toggleMotion} className={`btn motion-reduce:hidden ${hasText ? '' : 'w-11 px-0'} ${className}`}>
      <Icon key={label} weight="fill" className="badge-in size-5" aria-hidden="true" />
      {hasText && label}
    </button>
  );
}
