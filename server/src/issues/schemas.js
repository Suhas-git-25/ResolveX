import mongoose from 'mongoose';
import { z } from 'zod';
import { ISSUE_CATEGORIES, ISSUE_PRIORITIES, ISSUE_STATUSES } from '../models/Issue.js';

const title = z.string().trim().min(8).max(120);
const description = z.string().trim().min(20).max(2000);
const category = z.enum(ISSUE_CATEGORIES);
const location = z.string().trim().min(2).max(120);

export const createIssueSchema = z.object({ title, description, category, location }).strict();
export const userUpdateIssueSchema = z.object({ title, description, category, location }).partial().strict().refine(value => Object.keys(value).length > 0, 'At least one editable field is required');
export const adminUpdateIssueSchema = z.object({
  title, description, category, location,
  status: z.enum(ISSUE_STATUSES),
  priority: z.enum(ISSUE_PRIORITIES),
  assignedTo: z.union([z.string().refine(value => mongoose.isValidObjectId(value)), z.null()]),
  department: z.union([z.string().trim().max(100), z.null()]),
}).partial().strict().refine(value => Object.keys(value).length > 0, 'At least one editable field is required');

export const issueIdSchema = z.string().refine(mongoose.isValidObjectId, 'Issue ID must be a valid MongoDB ObjectId');

const positiveInteger = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger);
export const listIssuesSchema = z.object({
  page: positiveInteger.optional().default(1),
  limit: positiveInteger.optional().default(10).refine(value => value <= 50, 'Limit cannot exceed 50'),
  search: z.string().trim().max(120).optional(),
  category: category.optional(),
  status: z.enum(ISSUE_STATUSES).optional(),
  priority: z.enum(ISSUE_PRIORITIES).optional(),
  location: z.string().trim().max(120).optional(),
}).strict();
