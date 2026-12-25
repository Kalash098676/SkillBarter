// Weekly availability is stored in India time. IST is always UTC+5:30, with no
// daylight saving, so plain arithmetic is safe.
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const IST_OFFSET = 5.5 * HOUR;

const india = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit',
});
export const formatInIndia = (date) => india.format(date);

export const CLASS_LENGTH = HOUR;
export const BOOKING_DAYS = 14;

// Every future class start in the next two weeks that fits a weekly availability.
export function upcomingStarts(availability, now = new Date()) {
  const todayInIst = Math.floor((now.getTime() + IST_OFFSET) / DAY) * DAY;
  const starts = [];
  for (let i = 0; i <= BOOKING_DAYS; i++) {
    const dayStart = todayInIst + i * DAY;
    const weekday = new Date(dayStart).getUTCDay();
    for (const slot of availability) {
      if (slot.day !== weekday) continue;
      const start = dayStart + slot.hour * HOUR - IST_OFFSET;
      if (start > now.getTime()) starts.push(start);
    }
  }
  return starts.sort((a, b) => a - b).map((ms) => new Date(ms));
}
