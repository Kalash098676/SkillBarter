import { PauseIcon, PlayIcon } from '@phosphor-icons/react';

// Stops and starts something that moves by itself. what: "video", "skills"
export default function PauseButton({ isPaused, onToggle, what, className = '' }) {
  const Icon = isPaused ? PlayIcon : PauseIcon;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`${isPaused ? 'Play' : 'Pause'} ${what}`}
      className={`grid size-11 shrink-0 place-items-center rounded-full transition-colors ${className}`}
    >
      <Icon weight="fill" className="size-5" aria-hidden="true" />
    </button>
  );
}
