// The circle a visitor makes on the landing page, and its two skills, which
// are kept for the profile of a new member.
import { readStored, store } from './storage.js';
import { spokenSkills } from './hearSkills.js';

const KEY = 'skillcircle:my-circle';
const isSkill = (name) => spokenSkills.some((skill) => skill.name === name);

export function readMyCircle() {
  const saved = readStored(KEY);
  return isSkill(saved?.teach) && isSkill(saved?.want) ? { teach: saved.teach, want: saved.want } : null;
}
export const saveMyCircle = ({ teach, want }) => store(KEY, { teach, want });
export const forgetMyCircle = () => store(KEY, null);

// Where the two skills go in a circle of three. The other two are places and
// not people, so they have no names.
export const drawnCircle = (skills) => [
  { name: 'You', teaches: skills?.teach },
  { name: 'Third member', teaches: skills && 'another skill' },
  { name: 'Your teacher', teaches: skills?.want },
];
