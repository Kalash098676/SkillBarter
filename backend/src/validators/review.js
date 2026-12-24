import { z } from 'zod';

export const reviewSchema = z.object({
  rating: z.number('Choose a rating').int('Choose a rating from 1 to 5').min(1, 'Choose a rating from 1 to 5').max(5, 'Choose a rating from 1 to 5'),
  comment: z.string('Write a comment').trim().max(500, 'Please keep it under 500 characters').default(''),
});
