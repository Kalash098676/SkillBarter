// The whole app shows India time, whatever the visitor's own time zone is.
const format = (options) => {
  const formatter = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...options });
  return (value) => formatter.format(new Date(value));
};

export const formatDay = format({ weekday: 'short', day: 'numeric', month: 'short' });
export const formatDate = format({ day: 'numeric', month: 'short', year: 'numeric' });
export const formatWeekday = format({ weekday: 'short' });
export const formatDayNumber = format({ day: 'numeric' });
export const dayKey = format({ year: 'numeric', month: '2-digit', day: '2-digit' }); // the same for two times on one day
export const formatTime = format({ hour: 'numeric', minute: '2-digit' });
export const formatDayTime = (value) => `${formatDay(value)}, ${formatTime(value)}`;
