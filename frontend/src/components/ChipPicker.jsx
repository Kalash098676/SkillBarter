const SELECTED = {
  coral: 'border-coral bg-coral',
  teal: 'border-teal bg-teal',
  sun: 'border-sun bg-sun',
};

// A set of on/off buttons.
// options: [{ value, label, icon, disabledReason }], selected: array of values.
export default function ChipPicker({ label, options, selected, onToggle, color }) {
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
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-4 font-medium transition-colors ${
              isOn ? SELECTED[color] : 'border-line bg-white enabled:hover:bg-mist disabled:border-dashed disabled:text-ink-soft disabled:opacity-60'
            }`}
          >
            {isOn && (
              <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
                <path d="M1.5 6.5 4.5 9.5 10.5 2.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            {icon}
            {text}
          </button>
        );
      })}
    </div>
  );
}
