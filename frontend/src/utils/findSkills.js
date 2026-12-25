import { hearSkills } from './hearSkills.js';

// The skills somebody means with "pyth", "piano" or "someone who teaches Python".
export function findSkills(text, skills) {
  const typed = text.trim().toLowerCase();
  if (typed.length < 2) return [];
  const exact = skills.filter((skill) => skill.name.toLowerCase() === typed);
  if (exact.length > 0) return exact;
  const { heard } = hearSkills(text);
  const spoken = skills.filter((skill) => heard.includes(skill.name) || typed.includes(skill.name.toLowerCase()));
  if (spoken.length > 0) return spoken;
  return skills.filter((skill) => skill.name.toLowerCase().includes(typed) || skill.category.toLowerCase().startsWith(typed));
}
