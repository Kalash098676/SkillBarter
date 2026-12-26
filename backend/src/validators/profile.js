import { z } from 'zod';
import { LANGUAGES } from '../config/languages.js';
import { CATEGORIES } from '../config/skills.js';
import { city, name } from './auth.js';

export const MAX_SKILLS = 10;

// Every member sees the name, so it is only a short name: no links, no sentences.
export const newSkillSchema = z.object({
  name: z
    .string('Enter the name of the skill')
    .transform((value) => value.normalize('NFC').replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(2, 'Enter the name of the skill').max(30, 'Use up to 30 characters')
      .regex(/^[\p{L}\p{M}\p{N} +#&/.'()-]+$/u, 'Use only letters, numbers and simple signs such as + or #')
      .regex(/\p{L}/u, 'Enter the name of the skill')
      .refine((value) => !/www\.|https?:|\/\/|\.(?:com|in|net|org|io|co)\b/i.test(value), 'Enter a skill, not a link')),
  category: z.enum(CATEGORIES, 'Choose a category'),
});

const unique = (items) => [...new Set(items)];

const skillIds = z
  .array(z.string().regex(/^[0-9a-f]{24}$/, 'Choose skills from the list'), 'Choose skills from the list')
  .max(MAX_SKILLS, `Choose up to ${MAX_SKILLS} skills`)
  .transform(unique);

const slot = z.object({
  day: z.number('Choose a valid day').int('Choose a valid day').min(0, 'Choose a valid day').max(6, 'Choose a valid day'),
  hour: z.number('Choose a valid hour').int('Choose a valid hour').min(0, 'Choose a valid hour').max(23, 'Choose a valid hour'),
});

const availability = z
  .array(slot, 'Choose your free hours')
  .max(7 * 24, 'Too many time slots')
  // Drop repeats and keep the week in order.
  .transform((slots) => {
    const byHourOfWeek = new Map(slots.map((s) => [s.day * 24 + s.hour, s]));
    return [...byHourOfWeek].sort(([a], [b]) => a - b).map(([, s]) => s);
  });

export const profileSchema = z
  .object({
    name,
    city,
    teaches: skillIds,
    wants: skillIds,
    languages: z
      .array(z.enum(LANGUAGES, 'Choose languages from the list'), 'Choose languages from the list')
      .max(LANGUAGES.length, 'Too many languages')
      .transform(unique),
    availability,
  })
  // Otherwise a person could match with themselves in the graph.
  .refine((profile) => !profile.teaches.some((id) => profile.wants.includes(id)), {
    path: ['wants'],
    message: 'A skill can be in “teach” or “learn”, not both',
  });
