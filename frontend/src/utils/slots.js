// Free hours are a list of { day, hour }. Every function returns a new list and
// leaves the old one alone.
const has = (slots, { day, hour }) => slots.some((slot) => slot.day === day && slot.hour === hour);
const grid = (days, hours) => days.flatMap((day) => hours.map((hour) => ({ day, hour })));

// The same hours that the voice input understands, see hearTimes.js.
export const QUICK_PICKS = [
  { label: 'Weekday evenings', hint: 'Monday to Friday, 5 to 9 pm', slots: grid([1, 2, 3, 4, 5], [17, 18, 19, 20]) },
  { label: 'Weekend mornings', hint: 'Saturday and Sunday, 7 am to 12 pm', slots: grid([6, 0], [7, 8, 9, 10, 11]) },
];

export const addSlots = (slots, more) => [...slots, ...more.filter((slot) => !has(slots, slot))];
export const clearDay = (slots, day) => slots.filter((slot) => slot.day !== day);

// The other days get exactly the hours of this one.
export function copyDay(slots, from, days) {
  const targets = days.filter((day) => day !== from);
  const hours = slots.filter((slot) => slot.day === from).map((slot) => slot.hour);
  return [...slots.filter((slot) => !targets.includes(slot.day)), ...grid(targets, hours)];
}
