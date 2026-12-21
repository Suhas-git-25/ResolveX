import mongoose from 'mongoose';
import { z } from 'zod';

export const interactionIdSchema = z.string().refine(mongoose.isValidObjectId, 'ID must be a valid MongoDB ObjectId');
export const commentSchema = z.object({ body: z.string().trim().min(1).max(800) }).strict();
const positiveInteger = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger);
export const interactionPageSchema = z.object({
  page: positiveInteger.optional().default(1),
  limit: positiveInteger.optional().default(20).refine(value => value <= 50, 'Limit cannot exceed 50'),
}).strict();
