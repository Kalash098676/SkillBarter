import { useId, useState } from 'react';
import { CaretDownIcon, PlusIcon } from '@phosphor-icons/react';
import { QUICK_PICKS, addSlots, clearDay, copyDay } from '../utils/slots.js';
import { DAYS } from '../utils/week.js';
import ChipPicker from './ChipPicker.jsx';

const EARLY = { name: 'Early', hours: [0, 1, 2, 3, 4, 5] };
const PARTS = [
  { name: 'Morning', hours: [6, 7, 8, 9, 10, 11] },
  { name: 'Afternoon', hours: [12, 13, 14, 15, 16] },
  { name: 'Evening', hours: [17, 18, 19, 20, 21, 22, 23] },
];

const hourLabel = (hour) => `${hour % 12 || 12} ${hour < 12 ? 'am' : 'pm'}`;
const list = new Intl.ListFormat('en');
const nameOf = (day) => DAYS.find((one) => one.day === day).name;

export default function AvailabilityPicker({ slots, onChange, fresh = [] }) {
  const id = useId();
  const [openDay, setOpenDay] = useState(() => DAYS.find(({ day }) => slots.some((s) => s.day === day))?.day ?? 1);
  const [hasEarly, setHasEarly] = useState(false);
  const [copyTo, setCopyTo] = useState(null); // the days to copy to, or null while that is closed
  const [note, setNote] = useState('');
  const hoursOn = (day) => slots.filter((slot) => slot.day === day).map((slot) => slot.hour);
  const selected = hoursOn(openDay);
  const isFresh = (day) => fresh.some((slot) => slot.day === day && hoursOn(day).includes(slot.hour));
  const dayName = nameOf(openDay);
  const earlyCount = selected.filter((hour) => EARLY.hours.includes(hour)).length;

  function change(next, text = '') {
    setNote(text);
    onChange(next);
  }
  function toggle(hour) {
    change(
      selected.includes(hour)
        ? slots.filter((slot) => slot.day !== openDay || slot.hour !== hour)
        : [...slots, { day: openDay, hour }],
    );
  }
  function pick({ label, slots: more }) {
    const next = addSlots(slots, more);
    change(next, next.length === slots.length ? `${label} are already chosen.` : `${label} added.`);
  }
  function copy() {
    change(copyDay(slots, openDay, copyTo), `${dayName} copied to ${list.format(copyTo.map(nameOf))}.`);
    setCopyTo(null);
  }

  const hours = (part) => (
    <ChipPicker
      label={`${dayName} ${part.name.toLowerCase()}`}
      options={part.hours.map((hour) => ({ value: hour, label: hourLabel(hour) }))}
      selected={selected}
      onToggle={toggle}
      fresh={fresh.filter((slot) => slot.day === openDay).map((slot) => slot.hour)}
    />
  );

  return (
    <>
      <div role="group" aria-label="Quick picks" className="mb-5 flex flex-wrap gap-2">
        {QUICK_PICKS.map((option) => (
          <button key={option.label} type="button" className="btn btn-quiet" title={option.hint} onClick={() => pick(option)}>
            <PlusIcon weight="bold" className="size-4" aria-hidden="true" />{option.label}<span className="sr-only">, {option.hint}</span>
          </button>
        ))}
      </div>

      <div role="group" aria-label="Day" className="-mx-1 grid max-w-xl grid-cols-7 gap-0.5 sm:mx-0 sm:gap-2">
        {DAYS.map(({ day, short, name }) => {
          const count = hoursOn(day).length;
          const isOpen = day === openDay;
          return (
            <button
              key={day}
              type="button"
              aria-pressed={isOpen}
              aria-label={`${name}, ${count} ${count === 1 ? 'hour' : 'hours'} free${isFresh(day) ? ', new' : ''}`}
              onClick={() => { setOpenDay(day); setCopyTo(null); setNote(''); }}
              className={`grid min-w-0 justify-items-center rounded-lg border py-2 transition-colors ${isOpen ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:border-field'}`}
            >
              <span className="text-sm font-semibold">{short}</span>
              <span key={count} className={`text-sm tabular-nums ${count ? 'bump font-semibold text-brand' : 'text-ink-soft'}`}>{count} h</span>
              {isFresh(day) && <span className="badge-in mt-0.5 rounded bg-brand px-1 text-xs font-semibold text-white">New</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1">
        <h3 className="mr-auto text-base">{dayName}</h3>
        <button type="button" className="btn btn-plain" aria-expanded={copyTo !== null} aria-controls={`${id}-copy`} disabled={selected.length === 0} onClick={() => setCopyTo(copyTo ? null : [])}>Copy this day to…</button>
        <button type="button" className="btn btn-plain" disabled={selected.length === 0} onClick={() => { setCopyTo(null); change(clearDay(slots, openDay), `${dayName} cleared.`); }}>Clear day</button>
      </div>
      <div id={`${id}-copy`}>
        {copyTo && (
          <div className="rise mt-2 grid gap-3 rounded-xl bg-(--tone-soft) p-4">
            <p>Choose the days that get the same hours as {dayName}. Their own hours are replaced.</p>
            <ChipPicker
              label={`Copy ${dayName} to`}
              options={DAYS.filter(({ day }) => day !== openDay).map(({ day, name }) => ({ value: day, label: name }))}
              selected={copyTo}
              onToggle={(day) => setCopyTo(copyTo.includes(day) ? copyTo.filter((one) => one !== day) : [...copyTo, day])}
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" disabled={copyTo.length === 0} onClick={copy}>Copy hours</button>
              <button type="button" className="btn btn-quiet" onClick={() => setCopyTo(null)}>Close</button>
            </div>
          </div>
        )}
      </div>
      <p role="status" className="mt-2 font-semibold empty:hidden">{note}</p>

      <div className="mt-3 grid gap-4">
        {PARTS.map((part) => (
          <div key={part.name} className="grid gap-2 sm:grid-cols-[6rem_1fr] sm:items-center">
            <span className="text-sm text-ink-soft">{part.name}</span>
            {hours(part)}
          </div>
        ))}
        <div>
          <button type="button" className="btn btn-plain -ml-2" aria-expanded={hasEarly} aria-controls={`${id}-early`} onClick={() => setHasEarly(!hasEarly)}>
            Early hours, 12 to 5 am{earlyCount > 0 && ` (${earlyCount} chosen)`}
            <CaretDownIcon className={`size-4 ${hasEarly ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          <div id={`${id}-early`} className={hasEarly ? 'mt-2 sm:pl-[6.5rem]' : ''}>{hasEarly && hours(EARLY)}</div>
        </div>
      </div>
    </>
  );
}
