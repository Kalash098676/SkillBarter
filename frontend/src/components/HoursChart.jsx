import CountUp from './CountUp.jsx';

// Hours taught and learnt, from the completed classes. Every class is one hour.
export default function HoursChart({ sessions }) {
  const done = sessions.filter((session) => session.status === 'completed');
  const taught = done.filter((session) => session.role === 'teacher').length;
  const rows = [
    { label: 'Taught', hours: taught, color: 'bg-coral', soft: 'bg-coral-soft', text: 'text-coral' },
    { label: 'Learnt', hours: done.length - taught, color: 'bg-teal', soft: 'bg-teal-soft', text: 'text-teal' },
  ];
  const most = Math.max(taught, done.length - taught, 1);
  return (
    <>
      <dl className="grid gap-4">
        {rows.map(({ label, hours, color, soft, text }, i) => (
          <div key={label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1.5">
            <dt className="font-semibold">{label}</dt>
            <dd className={`font-semibold tabular-nums ${text}`}><CountUp value={hours} /> {hours === 1 ? 'hour' : 'hours'}</dd>
            <dd className={`col-span-2 h-3 overflow-hidden rounded-full ${soft}`} aria-hidden="true">
              <span className={`hours-bar block h-full rounded-full ${color}`} style={{ width: `${(hours / most) * 100}%`, '--delay': `${350 + i * 150}ms` }} />
            </dd>
          </div>
        ))}
      </dl>
      {done.length === 0 && <p className="mt-4 text-ink-soft">Your first finished class shows up here.</p>}
    </>
  );
}
