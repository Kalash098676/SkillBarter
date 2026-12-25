import { z } from 'zod';

export const objectId = z.string('Choose from the list').regex(/^[0-9a-f]{24}$/, 'Choose from the list');

// members: the other people, in teaching order. I teach members[0], members[0]
// teaches the next person, and the last one teaches me.
// skills: skills[0] is what I teach, skills[1] is what members[0] teaches, ...
export const swapSchema = z
  .object({
    members: z.array(objectId).min(1).max(2),
    skills: z.array(objectId).min(2).max(3),
  })
  .refine(({ members, skills }) => skills.length === members.length + 1, {
    path: ['skills'],
    message: 'Choose one skill for each person',
  });

export const creditSwapSchema = z.object({ teacher: objectId, skill: objectId });

const startTime = z.iso.datetime('Choose a time').transform((value) => new Date(value));

export const moveSchema = z.object({ startTime });

export const bookingSchema = z.object({
  swap: objectId,
  startTime,
  // Optional: without it, the class gets its own link.
  meetLink: z
    .string('Paste a Google Meet link')
    .trim()
    .max(200, 'Enter a valid Google Meet link')
    // Accept what people really paste: no https://, or ?authuser=0 at the end.
    .transform((link) => `https://${link.replace(/^https?:\/\//i, '').split(/[?#]/)[0].replace(/\/$/, '')}`.toLowerCase())
    .pipe(z.string().regex(/^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/, 'Enter a link like meet.google.com/abc-defg-hij'))
    .optional(),
});

export const disputeSchema = z.object({
  reason: z.string('Tell us what happened').trim().min(10, 'Please write at least 10 characters').max(1000, 'Please keep it under 1000 characters'),
});
