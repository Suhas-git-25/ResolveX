import mongoose from 'mongoose';
import { z } from 'zod';
import { ISSUE_CATEGORIES, ISSUE_PRIORITIES, ISSUE_STATUSES } from '../models/Issue.js';

const positiveInteger = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger);
const objectId = z.string().refine(mongoose.isValidObjectId, 'Must be a valid MongoDB ObjectId');

export const adminIssueIdSchema = z.string().refine(mongoose.isValidObjectId, 'Issue ID must be a valid MongoDB ObjectId');

export const adminListIssuesSchema = z.object({
  page: positiveInteger.optional().default(1),
  limit: positiveInteger.optional().default(10).refine(value => value <= 50, 'Limit cannot exceed 50'),
  search: z.string().trim().max(120).optional(),
  category: z.enum(ISSUE_CATEGORIES).optional(),
  status: z.enum(ISSUE_STATUSES).optional(),
  priority: z.enum(ISSUE_PRIORITIES).optional(),
  department: z.string().trim().max(100).optional(),
  sort: z.enum(['newest', 'oldest', 'priority']).optional().default('newest'),
}).strict();

export const adminStatusSchema = z.object({
  status: z.enum(ISSUE_STATUSES),
}).strict();

export const adminPrioritySchema = z.object({
  priority: z.enum(ISSUE_PRIORITIES),
}).strict();

const nullableDepartment = z.union([
  z.string().trim().max(100).transform(value => value || null),
  z.null(),
]);

export const adminAssignSchema = z.object({
  assignedTo: z.union([objectId, z.null()]),
  department: nullableDepartment.optional(),
}).strict();

export const adminDepartmentSchema = z.object({
  department: nullableDepartment,
}).strict();

export const adminListUsersSchema = z.object({
  search: z.string().trim().max(100).optional(),
  limit: positiveInteger.optional().default(50).refine(value => value <= 100, 'Limit cannot exceed 100'),
}).strict();
