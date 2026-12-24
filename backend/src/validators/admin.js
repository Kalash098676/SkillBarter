import { z } from 'zod';
import { disputeSchema } from './swap.js';

const text = (label) => z.string(`Enter a ${label}`).trim().min(2, `Enter a ${label}`).max(50, `This ${label} is too long`);

export const skillSchema = z.object({ name: text('name'), category: text('category') });
export const closeReportSchema = z.object({ action: z.enum(['resolve', 'dismiss', 'pay', 'refund'], 'Choose what to do') });
export const reportSchema = disputeSchema; // same rules: a reason of 10-1000 characters
