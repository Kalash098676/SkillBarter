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

// You teach Dev, Dev teaches Riya, Riya teaches you. Dev and Riya are made up.
export function exampleCircle({ teach, want }) {
  const third = ['Baking', 'Yoga', 'Drawing'].find((name) => name !== teach && name !== want);
  return [
    { name: 'You', teaches: teach },
    { name: 'Dev', teaches: third, isExample: true },
    { name: 'Riya', teaches: want, isExample: true },
  ];
}
