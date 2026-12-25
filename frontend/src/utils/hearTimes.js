// Finds simple free times in a spoken sentence: "weekends in the evening",
// "Monday 6 to 8 pm", "shanivaar subah", "सोमवार शाम 6 से 8 बजे".
// Hours are class starts, so "6 to 8 pm" is 18 and 19. 0 = Sunday.

const DAYS = [
  [[0], 'sundays?|ravi ?w?v?aa?r|itw?v?aa?r|रविवार|इतवार'],
  [[1], 'mondays?|som(?:w|v)aa?r|सोमवार'],
  [[2], 'tuesdays?|mangal(?: ?(?:w|v)aa?r)?|मंगल(?:वार)?'],
  [[3], 'wednesdays?|budh(?: ?(?:w|v)aa?r)?|बुध(?:वार)?'],
  [[4], 'thursdays?|guru(?:w|v)aa?r|veer(?:w|v)aa?r|brihaspati(?:w|v)aa?r|गुरुवार|गुरूवार|वीरवार|बृहस्पतिवार'],
  [[5], 'fridays?|shukr(?:a)?(?:w|v)aa?r|शुक्रवार'],
  [[6], 'saturdays?|shani(?:w|v)aa?r|शनिवार'],
  [[6, 0], 'week ?ends?|वीक ?एंड|वीकेंड'],
  [[1, 2, 3, 4, 5], 'week ?days?|वीक ?डेज?'],
  [[0, 1, 2, 3, 4, 5, 6], 'every ?day|daily|all days|har din|har roz|roz|rozana|हर दिन|हर रोज|रोज|रोजाना'],
];
// The hours of a part of the day. Its half is used for "shaam 6 se 8".
const PARTS = [
  [7, 11, 'am', 'mornings?|subah|savere|सुबह|सवेरे'],
  [12, 16, 'pm', 'after ?noons?|dopa?h?a?r|दोपहर'],
  [17, 20, 'pm', 'evenings?|shaa?m|शाम'],
  [20, 22, 'pm', 'nights?|raat|रात'],
];
const NUMBERS = [
  'one|ek|एक', 'two|do|दो', 'three|teen|तीन', 'four|chaa?r|चार', 'five|paa?nch|पांच|पाँच', 'six|chhah?|chhe|che|छह|छः|छे|छ',
  'seven|saa?t|सात', 'eight|aa?th|आठ', 'nine|nau|नौ', 'ten|das|दस', 'eleven|gyaa?rah|ग्यारह', 'twelve|baa?rah|बारह',
];

const whole = (words) => `(?<![\\p{L}\\p{M}\\p{N}])(?:${words})(?![\\p{L}\\p{M}\\p{N}])`;
const find = (text, words, make) => [...text.matchAll(new RegExp(whole(words), 'gu'))].map((match) => ({ start: match.index, end: match.index + match[0].length, ...make(match) }));

// "6:30 p.m." becomes "6 pm": free times are whole hours.
function normalize(sentence) {
  let text = sentence.toLowerCase().normalize('NFD').replaceAll('\u093c', '').normalize('NFC')
    .replace(/[०-९]/g, (digit) => digit.charCodeAt(0) - 0x966)
    .replace(/\b([ap])\.? ?m\b\.?/g, '$1m')
    .replace(/(\d)([ap]m)/g, '$1 $2')
    .replace(/(\d{1,2})[:.]\d{2}/g, '$1')
    .replace(/[–—-]/g, ' to ')
    .replace(/[,.;!?।]+/g, ' , ')
    .replace(/\s+/g, ' ');
  // Number words count only next to a word about time, because "do" and "to"
  // are also ordinary words.
  const word = NUMBERS.map((words) => `(?:${words})`).join('|');
  const value = (said) => NUMBERS.findIndex((words) => new RegExp(`^(?:${words})$`, 'u').test(said)) + 1 || said;
  const near = '(?: ?(?:am|pm|baje|bajey|बजे|o ?clock))';
  text = text
    .replace(new RegExp(`${whole(`${word}|\\d{1,2}`)} (to|till|until|se|से) ${whole(`${word}|\\d{1,2}`)}(?=${near}| |$)`, 'gu'), (match) => {
      const [from, to, ...rest] = match.split(' ');
      return `${value(from)} ${to} ${value(rest[0])}`;
    })
    .replace(new RegExp(`${whole(word)}(?=${near})`, 'gu'), (match) => value(match));
  return text;
}

const range = (from, to) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
const to24 = (hour, half) => (hour % 12) + (half === 'pm' ? 12 : 0);
// Without am, pm or a part of the day: classes at 3 are in the afternoon.
const guessHalf = (hour) => (hour >= 8 && hour < 12 ? 'am' : 'pm');

function findClocks(text) {
  const half = '(?: ?(am|pm))?';
  const oclock = '(?: ?(?:baje|bajey|बजे|o ?clock))?';
  const number = '(1[0-2]|[1-9])';
  const clocks = [];
  const add = (pattern, make) => {
    for (const match of text.matchAll(new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${pattern}(?![\\p{L}\\p{M}\\p{N}])`, 'gu'))) {
      const item = { start: match.index, end: match.index + match[0].length, ...make(match) };
      if (clocks.every((other) => item.end <= other.start || item.start >= other.end)) clocks.push(item);
    }
  };
  add(`${number}${half}${oclock} (?:to|till|until|se|से) ${number}${half}${oclock}`, ([, from, a, to, b]) => ({ from: Number(from), to: Number(to), a, b }));
  add(`(?:after|from) ${number}${half}${oclock}`, ([, from, a]) => ({ from: Number(from), after: true, a }));
  add(`${number}${half}${oclock} (?:ke baad|के बाद|onwards)`, ([, from, a]) => ({ from: Number(from), after: true, a }));
  add(`${number} (am|pm)`, ([, from, a]) => ({ from: Number(from), a }));
  add(`${number} ?(?:baje|bajey|बजे|o ?clock)`, ([, from]) => ({ from: Number(from) }));
  return clocks;
}

function hoursOf(clock, part) {
  if (clock.to === undefined) {
    const from = to24(clock.from, clock.a ?? part?.half ?? guessHalf(clock.from));
    return clock.after ? range(from, Math.max(21, from + 1)) : [from];
  }
  const endHalf = clock.b ?? (clock.a ? undefined : part?.half);
  let from;
  let to;
  if (endHalf) {
    to = to24(clock.to, endHalf);
    from = to24(clock.from, clock.a ?? endHalf);
    if (from >= to && !clock.a) from = (from + 12) % 24; // "11 to 1 pm"
  } else {
    from = to24(clock.from, clock.a ?? guessHalf(clock.from));
    to = to24(clock.to, 'am');
    if (to <= from) to += 12;
  }
  if (to <= from) to = 24; // "10 pm to 12 am"
  return range(from, to);
}

// Returns { slots: [{ day, hour }], needs }. needs is "time" for a day without
// a time, "day" for a time without a day, or null. Nothing is guessed then,
// because classes are booked at free hours.
export function hearTimes(sentence) {
  const text = normalize(sentence);
  const days = DAYS.flatMap(([list, words]) => find(text, words, () => ({ days: list })));
  days.sort((a, b) => a.start - b.start);
  // "Monday to Friday"
  for (let i = 0; i < days.length - 1; i++) {
    const [a, b] = [days[i], days[i + 1]];
    if (a.days.length === 1 && b.days.length === 1 && /^ (?:to|till|until|through|se|से) $/.test(text.slice(a.end, b.start))) {
      const list = [];
      for (let day = a.days[0]; ; day = (day + 1) % 7) {
        list.push(day);
        if (day === b.days[0]) break;
      }
      days.splice(i, 2, { start: a.start, end: b.end, days: list });
    }
  }

  const parts = PARTS.flatMap(([from, to, half, words]) => find(text, words, () => ({ hours: range(from, to + 1), half })));
  const clocks = findClocks(text);
  // "evening 6 to 8" is one time: the part only says am or pm.
  const used = new Set();
  const times = clocks.map((clock) => {
    const isNext = (part) => {
      const gap = part.end <= clock.start ? text.slice(part.end, clock.start) : text.slice(clock.end, part.start);
      return gap.length <= 14 && !/,|and|aur|और/.test(gap);
    };
    const part = parts.find((item) => !used.has(item) && isNext(item));
    if (part) used.add(part);
    return { start: clock.start, end: clock.end, hours: hoursOf(clock, part) };
  });
  times.push(...parts.filter((part) => !used.has(part)));

  if (days.length === 0 || times.length === 0) {
    return { slots: [], needs: days.length > 0 ? 'time' : times.length > 0 ? 'day' : null };
  }

  // Each run of days goes with the times next to it, in the order of the
  // sentence: "Monday morning, Friday evening" or "evenings on weekends".
  const items = [...days, ...times].sort((a, b) => a.start - b.start);
  const daysFirst = Boolean(items[0].days);
  const groups = [];
  items.forEach((item, i) => {
    const startsGroup = Boolean(item.days) === daysFirst && (i === 0 || Boolean(items[i - 1].days) !== daysFirst);
    if (startsGroup) groups.push({ days: [], hours: [] });
    groups.at(-1)[item.days ? 'days' : 'hours'].push(...(item.days ?? item.hours));
  });
  const found = new Set(groups.flatMap((group) => group.days.flatMap((day) => group.hours.map((hour) => day * 24 + hour))));
  const isComplete = groups.every((group) => group.days.length > 0 && group.hours.length > 0);
  return {
    slots: [...found].sort((a, b) => a - b).map((id) => ({ day: Math.floor(id / 24), hour: id % 24 })),
    needs: isComplete ? null : daysFirst ? 'time' : 'day',
  };
}
