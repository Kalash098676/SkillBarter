import { Link } from 'react-router';
import { dayKey, formatDay, formatDayNumber, formatWeekday } from '../utils/time.js';

// The next seven days, coloured where a class is booked. sessions: GET /sessions.
export default function WeekStrip({ sessions }) {
  const now = new Date();
  const open = sessions.filter((session) => session.status === 'booked' && new Date(session.endTime) > now);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now.getTime() + i * 86_400_000);
    return { date, count: open.filter((session) => dayKey(session.startTime) === dayKey(date)).length };
  });
  return (
    <ol className="-mx-1 grid grid-cols-7 gap-0.5 sm:mx-0 sm:gap-2" aria-label="Your next seven days">
      {days.map(({ date, count }, i) => {
        const content = (
          <>
            <span className="text-xs" aria-hidden="true">{formatWeekday(date)}</span>
            <span className="text-lg leading-tight font-semibold tabular-nums" aria-hidden="true">{formatDayNumber(date)}</span>
            <span className="sr-only">
              {i === 0 && 'Today, '}{formatDay(date)}, {count === 0 ? 'no class' : `${count} ${count === 1 ? 'class' : 'classes'}`}
            </span>
          </>
        );
        return (
          <li key={dayKey(date)} className="rise" style={{ '--delay': `${250 + i * 45}ms` }}>
            {count > 0
              ? <Link to="/classes" className="day is-booked">{content}</Link>
              : <span className={`day ${i === 0 ? 'is-today' : ''}`}>{content}</span>}
          </li>
        );
      })}
    </ol>
  );
}
