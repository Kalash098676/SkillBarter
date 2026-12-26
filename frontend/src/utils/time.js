// The whole app shows India time, whatever the visitor's own time zone is.
const format = (options) => {
  const formatter = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...options });
  return (value) => formatter.format(new Date(value));
};

export const formatDay = format({ weekday: 'short', day: 'numeric', month: 'short' });
export const formatDate = format({ day: 'numeric', month: 'short', year: 'numeric' });
export const formatWeekday = format({ weekday: 'short' });
export const formatMonth = format({ month: 'short' });
export const formatDayNumber = format({ day: 'numeric' });
export const dayKey = format({ year: 'numeric', month: '2-digit', day: '2-digit' }); // the same for two times on one day
export const formatTime = format({ hour: 'numeric', minute: '2-digit' });
export const formatDayTime = (value) => `${formatDay(value)}, ${formatTime(value)}`;

const DAY = 24 * 60 * 60 * 1000;
// "Today" and "Yesterday" by the calendar of India, any other day by its date.
export function dayLabel(value, now = Date.now()) {
  if (dayKey(value) === dayKey(now)) return 'Today';
  if (dayKey(value) === dayKey(now - DAY)) return 'Yesterday';
  return formatDay(value);
}
// For lists with little space: the time today, otherwise the day.
export const formatRecent = (value, now = Date.now()) => (dayKey(value) === dayKey(now) ? formatTime(value) : dayLabel(value, now));

// The call is the main action from 15 minutes before a class until its end.
export const canJoin = ({ startTime, endTime }, now = Date.now()) => now >= new Date(startTime) - 15 * 60_000 && now < new Date(endTime);

// How long until a class starts, in one unit. now: milliseconds.
export function startsIn(value, now = Date.now()) {
  const minutes = Math.max(1, Math.ceil((new Date(value) - now) / 60_000));
  const say = (count, unit) => `In ${count} ${unit}${count === 1 ? '' : 's'}`;
  if (minutes < 60) return say(minutes, 'minute');
  if (minutes < 24 * 60) return say(Math.round(minutes / 60), 'hour');
  if (dayKey(value) === dayKey(now + DAY)) return 'Tomorrow';
  return say(Math.max(2, Math.round(minutes / (24 * 60))), 'day'); // by the calendar never one
}
