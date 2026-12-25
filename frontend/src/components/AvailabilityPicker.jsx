import { useState } from 'react';
import ChipPicker from './ChipPicker.jsx';

// day numbers follow the server: 0 = Sunday. The week is shown from Monday.
const DAYS = [
  { day: 1, short: 'Mon', name: 'Monday' },
  { day: 2, short: 'Tue', name: 'Tuesday' },
  { day: 3, short: 'Wed', name: 'Wednesday' },
  { day: 4, short: 'Thu', name: 'Thursday' },
  { day: 5, short: 'Fri', name: 'Friday' },
  { day: 6, short: 'Sat', name: 'Saturday' },
  { day: 0, short: 'Sun', name: 'Sunday' },
];

const PARTS = [
  { name: 'Early', hours: [0, 1, 2, 3, 4, 5] },
  { name: 'Morning', hours: [6, 7, 8, 9, 10, 11] },
  { name: 'Afternoon', hours: [12, 13, 14, 15, 16] },
  { name: 'Evening', hours: [17, 18, 19, 20, 21, 22, 23] },
];

const hourLabel = (hour) => `${hour % 12 || 12} ${hour < 12 ? 'am' : 'pm'}`;

export default function AvailabilityPicker({ slots, onChange, fresh = [] }) {
  const [openDay, setOpenDay] = useState(() => DAYS.find(({ day }) => slots.some((s) => s.day === day))?.day ?? 1);
  const hoursOn = (day) => slots.filter((slot) => slot.day === day).map((slot) => slot.hour);
  const selected = hoursOn(openDay);
  const isFresh = (day) => fresh.some((slot) => slot.day === day && hoursOn(day).includes(slot.hour));
  const dayName = DAYS.find(({ day }) => day === openDay).name;

  function toggle(hour) {
    onChange(
      selected.includes(hour)
        ? slots.filter((slot) => slot.day !== openDay || slot.hour !== hour)
        : [...slots, { day: openDay, hour }],
    );
  }

  return (
    <>
      <div role="group" aria-label="Day" className="grid max-w-xl grid-cols-7 gap-1 sm:gap-2">
        {DAYS.map(({ day, short, name }) => {
          const count = hoursOn(day).length;
          const isOpen = day === openDay;
          return (
            <button
              key={day}
              type="button"
              aria-pressed={isOpen}
              aria-label={`${name}, ${count} ${count === 1 ? 'hour' : 'hours'} free${isFresh(day) ? ', new' : ''}`}
              onClick={() => setOpenDay(day)}
              className={`grid min-w-0 justify-items-center rounded-lg border py-2 transition-colors ${isOpen ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:border-field'}`}
            >
              <span className="text-sm font-semibold">{short}</span>
              <span className={`text-sm tabular-nums ${count ? 'font-semibold text-brand' : 'text-ink-soft'}`}>{count} h</span>
              {isFresh(day) && <span className="badge-in mt-0.5 rounded bg-brand px-1 text-xs font-semibold text-white">New</span>}
            </button>
          );
        })}
      </div>

      <h3 className="mt-6 text-base">{dayName}</h3>
      <div className="mt-3 grid gap-4">
        {PARTS.map((part) => (
          <div key={part.name} className="grid gap-2 sm:grid-cols-[6rem_1fr] sm:items-center">
            <span className="text-sm text-ink-soft">{part.name}</span>
            <ChipPicker
              label={`${dayName} ${part.name.toLowerCase()}`}
              options={part.hours.map((hour) => ({ value: hour, label: hourLabel(hour) }))}
              selected={selected}
              onToggle={toggle}
              fresh={fresh.filter((slot) => slot.day === openDay).map((slot) => slot.hour)}
            />
          </div>
        ))}
      </div>
    </>
  );
}
