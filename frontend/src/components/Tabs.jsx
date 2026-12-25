import { useSlidingMarker } from '../hooks/useSlidingMarker.js';

// A row of views, of which one is open. options: [{ value, label }]
export default function Tabs({ label, options, value, onChange }) {
  const { list, marker } = useSlidingMarker(value);
  return (
    <div ref={list} role="group" aria-label={label} className="relative flex gap-1 border-b border-line">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`min-h-11 rounded-t-lg px-4 font-semibold transition-colors ${option.value === value ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}
        >
          {option.label}
        </button>
      ))}
      <span ref={marker} className="marker -bottom-px" aria-hidden="true" />
    </div>
  );
}
