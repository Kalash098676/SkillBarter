import { z } from 'zod';

export const messageSchema = z.object({
  text: z.string('Write a message').trim().min(1, 'Write a message').max(1000, 'Please keep it under 1000 characters'),
});
