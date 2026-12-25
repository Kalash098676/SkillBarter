import { CheckIcon } from '@phosphor-icons/react';

const SELECTED = {
  brand: 'border-brand bg-brand-soft',
  coral: 'border-coral bg-coral-soft',
  teal: 'border-teal bg-teal-soft',
};

// A set of on/off buttons.
// options: [{ value, label, icon, disabledReason }], selected: array of values.
// fresh: chosen values to mark as new, because the voice input chose them.
export default function ChipPicker({ label, options, selected, onToggle, fresh = [], color = 'brand' }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(({ value, label: text, icon, disabledReason }) => {
        const isOn = selected.includes(value);
        const disabled = !isOn && Boolean(disabledReason);
        return (
          <button
            key={value}
            type="button"
            aria-pressed={isOn}
            disabled={disabled}
            title={disabled ? disabledReason : undefined}
            onClick={() => onToggle(value)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-left font-medium transition-colors ${
              isOn ? SELECTED[color] : 'border-line bg-white enabled:hover:border-field disabled:cursor-not-allowed disabled:bg-mist disabled:text-ink-soft'
            }`}
          >
            {isOn ? <CheckIcon weight="bold" className="size-4 shrink-0" aria-hidden="true" /> : icon}
            {text}
            {isOn && fresh.includes(value) && <span className="badge-in rounded bg-brand px-1.5 text-xs font-semibold text-white">New</span>}
          </button>
        );
      })}
    </div>
  );
}
