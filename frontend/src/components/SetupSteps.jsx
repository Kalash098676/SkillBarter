import { CheckIcon } from '@phosphor-icons/react';

// Where somebody is in a form of several steps. steps: [{ title, isDone }].
// Every step can be opened at any time.
export default function SetupSteps({ steps, current, onOpen }) {
  return (
    <nav aria-label="Steps to finish your profile" className="card p-3 sm:p-4">
      <p className="px-1 text-sm font-semibold text-ink-soft">Step {current + 1} of {steps.length}</p>
      <ol className="mt-2 grid grid-cols-4 gap-1 sm:gap-3">
        {steps.map(({ title, isDone }, i) => (
          <li key={title}>
            <button type="button" className="setup-step" aria-current={i === current ? 'step' : undefined} onClick={() => onOpen(i)}>
              <span className="setup-bar" data-done={isDone || undefined} aria-hidden="true" />
              <span className="flex items-start gap-1.5">
                {isDone && <CheckIcon weight="bold" className="mt-0.5 size-4 shrink-0 text-brand max-sm:hidden" aria-hidden="true" />}
                <span className="min-w-0">{title}{isDone && <span className="sr-only">, done</span>}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
