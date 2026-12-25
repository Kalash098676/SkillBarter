// Pure matching logic: plain objects in, matches out. No database here, so it
// is easy to test.
//
// Users are a directed graph. There is an edge X -> Y when X teaches something
// Y wants. A swap is a cycle through the current user:
//   direct: me -> B -> me
//   circle: me -> B -> C -> me

export const POINTS = { availability: 40, language: 30, rating: 20, direct: 10 };
const NEW_USER_RATING_POINTS = 10;
// Sharing this many hours a week earns the full availability score.
const FULL_SHARED_HOURS = 3;

const average = (numbers) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

// Turn lists into sets once, so each comparison later is fast.
function toNode(user) {
  return {
    user,
    id: String(user._id),
    teaches: new Set(user.teaches.map(String)),
    wants: new Set(user.wants.map(String)),
    languages: new Set(user.languages),
    slots: new Set((user.availability ?? []).map((slot) => slot.day * 24 + slot.hour)),
  };
}

const shared = (a, b) => [...a].filter((item) => b.has(item));

// members[i] teaches members[i + 1]; the last one teaches the first.
function buildMatch(members) {
  const links = [];
  for (let i = 0; i < members.length; i++) {
    const teacher = members[i];
    const student = members[(i + 1) % members.length];
    const skills = shared(teacher.teaches, student.wants);
    links.push({
      teacher: teacher.id,
      student: student.id,
      skills,
      sharedHours: shared(teacher.slots, student.slots).length,
      hasCommonLanguage: shared(teacher.languages, student.languages).length > 0,
    });
  }

  const type = members.length === 2 ? 'direct' : 'circle';
  const breakdown = scoreMatch(type, members, links);
  return {
    // Always starts with the current user, so one cycle has exactly one id.
    id: members.map((member) => member.id).join('-'),
    type,
    score: Object.values(breakdown).reduce((sum, n) => sum + n, 0),
    breakdown,
    members: members.map((member) => member.user),
    links,
  };
}

// Each class is between one teacher and one student, so time and language are
// scored per link and then averaged.
function scoreMatch(type, [, ...others], links) {
  const timeFit = average(links.map((link) => Math.min(link.sharedHours, FULL_SHARED_HOURS) / FULL_SHARED_HOURS));
  const languageFit = average(links.map((link) => (link.hasCommonLanguage ? 1 : 0)));
  // avgRating 0 means no reviews yet. The user's own rating is not counted.
  const rating = average(
    others.map(({ user }) => (user.avgRating > 0 ? (user.avgRating / 5) * POINTS.rating : NEW_USER_RATING_POINTS)),
  );
  return {
    availability: Math.round(timeFit * POINTS.availability),
    language: Math.round(languageFit * POINTS.language),
    rating: Math.round(rating),
    direct: type === 'direct' ? POINTS.direct : 0,
  };
}

// Every cycle of 2 or 3 people that starts with `me`, as lists of nodes.
function findCycles(me, people) {
  const iTeach = people.filter((person) => shared(me.teaches, person.wants).length > 0);
  const teachMe = people.filter((person) => shared(person.teaches, me.wants).length > 0);

  // skill -> people who teach me and also want that skill. This jumps straight
  // to possible third members without trying every pair.
  const lastByWant = new Map();
  for (const person of teachMe) {
    for (const skill of person.wants) {
      if (!lastByWant.has(skill)) lastByWant.set(skill, []);
      lastByWant.get(skill).push(person);
    }
  }

  const cycles = [];
  const canTeachMe = new Set(teachMe);
  for (const second of iTeach) {
    if (canTeachMe.has(second)) cycles.push([me, second]);

    // A Set, because two people can be joined by more than one skill.
    const thirds = new Set([...second.teaches].flatMap((skill) => lastByWant.get(skill) ?? []));
    thirds.delete(second);
    for (const third of thirds) cycles.push([me, second, third]);
  }
  return cycles;
}

// Everyone except blocked users and the current user. A Map removes repeats.
function toPeople(me, users) {
  const people = new Map();
  for (const user of users) {
    if (!user.isBlocked && String(user._id) !== me.id) people.set(String(user._id), toNode(user));
  }
  return [...people.values()];
}

// With a skill id: only matches in which somebody else teaches that skill.
export function findMatches(currentUser, allUsers, limit = 10, skill = null) {
  const me = toNode(currentUser);
  return findCycles(me, toPeople(me, allUsers))
    .map(buildMatch)
    .filter((match) => !skill || match.links.some((link) => link.teacher !== me.id && link.skills.includes(skill)))
    .sort((a, b) => b.score - a.score || a.members.length - b.members.length || a.id.localeCompare(b.id))
    .slice(0, limit);
}

// How many two-way swaps and three-person circles are possible.
export function countCycles(currentUser, allUsers) {
  const me = toNode(currentUser);
  const cycles = findCycles(me, toPeople(me, allUsers));
  const swaps = cycles.filter((cycle) => cycle.length === 2).length;
  return { swaps, circles: cycles.length - swaps };
}

// "One skill away": for each skill I cannot teach yet, pretend I learned it and
// count the cycles that did not exist before.
export function suggestSkills(currentUser, allUsers, limit = 5) {
  const me = toNode(currentUser);
  const people = toPeople(me, allUsers);
  const cycleId = (cycle) => cycle.map((node) => node.id).join('-');
  const existing = new Set(findCycles(me, people).map(cycleId));

  const wantedByOthers = new Set(people.flatMap((person) => [...person.wants]));
  return [...wantedByOthers]
    .filter((skill) => !me.teaches.has(skill))
    .map((skill) => {
      // Once learned, I can teach it and no longer need to learn it.
      const wants = new Set(me.wants);
      wants.delete(skill);
      const cycles = findCycles({ ...me, teaches: new Set([skill]), wants }, people);
      return {
        skill,
        newMatches: cycles.filter((cycle) => !existing.has(cycleId(cycle))).length,
        teachers: people.filter((person) => person.teaches.has(skill)).length,
      };
    })
    .filter((suggestion) => suggestion.newMatches > 0)
    .sort((a, b) => b.newMatches - a.newMatches || b.teachers - a.teachers || a.skill.localeCompare(b.skill))
    .slice(0, limit);
}
