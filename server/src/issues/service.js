import mongoose from 'mongoose';
import { Issue } from '../models/Issue.js';
import { User } from '../models/User.js';
import { appendActivity, withOptionalTransaction } from '../interactions/activityService.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { assertValidStatusTransition } from '../admin/statusTransitions.js';

const safeReporterFields = 'name';
const safeAssigneeFields = 'name';
const regexEscape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function createIssue(input, reporterId) {
  return withOptionalTransaction(async session => {
    const issue = new Issue({ ...input, reporter: reporterId });
    await issue.save(session ? { session } : undefined);
    try {
      await appendActivity({ issue: issue._id, actor: reporterId, action: 'created', message: 'Issue reported' }, session);
    } catch (error) {
      if (!session) await Issue.updateOne({ _id: issue._id }, { $set: { isDeleted: true, deletedAt: new Date() } });
      throw error;
    }
    const query = Issue.findById(issue.id).populate('reporter', safeReporterFields);
    if (session) query.session(session);
    return query;
  });
}

export async function listIssues(filters) {
  const query = { isDeleted: false };
  if (filters.reporter) query.reporter = filters.reporter;
  if (filters.search) {
    const expression = new RegExp(regexEscape(filters.search), 'i');
    query.$or = [{ title: expression }, { description: expression }];
  }
  if (filters.category) query.category = filters.category;
  if (filters.status) query.status = filters.status;
  if (filters.priority) query.priority = filters.priority;
  if (filters.location) query.location = new RegExp(regexEscape(filters.location), 'i');

  const skip = (filters.page - 1) * filters.limit;
  const [issues, total] = await Promise.all([
    Issue.find(query).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(filters.limit).populate('reporter', safeReporterFields).populate('assignedTo', safeAssigneeFields).lean(),
    Issue.countDocuments(query),
  ]);
  return { issues, pagination: { page: filters.page, limit: filters.limit, total, pages: Math.ceil(total / filters.limit) } };
}

export async function getIssue(id) {
  return Issue.findOne({ _id: id, isDeleted: false }).populate('reporter', safeReporterFields).populate('assignedTo', safeAssigneeFields).lean();
}

function canEdit(issue, user) {
  return user.role === 'admin' || (issue.reporter.equals(user.id) && issue.status === 'open');
}

export async function updateIssue(id, input, user) {
  return withOptionalTransaction(async session => {
  const issueQuery = Issue.findOne({ _id: id, isDeleted: false });
  if (session) issueQuery.session(session);
  const issue = await issueQuery;
  if (!issue) return { kind: 'missing' };
  if (!canEdit(issue, user)) return { kind: 'forbidden' };
  if (user.role !== 'admin' && ['status', 'priority', 'assignedTo', 'department', 'reporter'].some(key => Object.hasOwn(input, key))) {
    return { kind: 'forbidden' };
  }
  if (Object.hasOwn(input, 'status')) {
    assertValidStatusTransition(issue.status, input.status);
  }
  let nextAssigneeName = 'Unassigned';
  let prevAssigneeName = 'Unassigned';
  if (Object.hasOwn(input, 'assignedTo') && input.assignedTo) {
    const assigneeQuery = User.findById(input.assignedTo).select('name').lean();
    if (session) assigneeQuery.session(session);
    const assignee = await assigneeQuery;
    if (!assignee) return { kind: 'invalid-assignee' };
    nextAssigneeName = assignee.name;
  }
  const changes = {};
  const previous = {};
  for (const [key, value] of Object.entries(input)) {
    const before = issue[key];
    const beforeValue = before == null ? before : String(before);
    const afterValue = value == null ? value : String(value);
    if (beforeValue !== afterValue) {
      previous[key] = issue[key];
      if (key === 'status' || key === 'priority') {
        changes[key] = { from: before, to: value };
        if (key === 'status') {
          previous.resolvedAt = issue.resolvedAt;
          if (value === 'resolved') issue.resolvedAt = new Date();
          else if (before === 'resolved') issue.resolvedAt = null;
        }
      } else {
        (changes.fields ??= []).push(key);
      }
      issue[key] = value;
    }
  }
  if (Object.keys(changes).length) {
    if ((changes.fields ?? []).includes('assignedTo') && previous.assignedTo) {
      const prevQuery = User.findById(previous.assignedTo).select('name').lean();
      if (session) prevQuery.session(session);
      const prevUser = await prevQuery;
      prevAssigneeName = prevUser?.name ?? String(previous.assignedTo);
    }
    await issue.save(session ? { session } : undefined);
    const eventIds = [];
    const log = async event => eventIds.push((await appendActivity({ issue: issue._id, actor: user._id, ...event }, session))._id);
    try {
      if (changes.status) await log({ action: 'status_changed', message: `Status changed from ${changes.status.from.replaceAll('_', ' ')} to ${changes.status.to.replaceAll('_', ' ')}`, changes: { status: changes.status } });
      if (changes.priority) await log({ action: 'priority_changed', message: `Priority changed from ${changes.priority.from} to ${changes.priority.to}`, changes: { priority: changes.priority } });
      const fields = changes.fields ?? [];
      if (fields.includes('assignedTo') || fields.includes('department')) {
        const assignmentChanges = {};
        if (fields.includes('assignedTo')) assignmentChanges.assignee = { from: prevAssigneeName, to: nextAssigneeName };
        if (fields.includes('department')) assignmentChanges.department = { from: previous.department || 'Unassigned', to: issue.department || 'Unassigned' };
        await log({ action: 'assigned', message: 'Issue assignment changed', changes: assignmentChanges });
      }
      const otherFields = fields.filter(key => key !== 'assignedTo' && key !== 'department');
      if (otherFields.length) await log({ action: 'updated', message: 'Issue details updated', changes: { fields: otherFields } });
    } catch (error) {
      if (!session) {
        if (eventIds.length) await ActivityLog.deleteMany({ _id: { $in: eventIds } });
        await Issue.updateOne({ _id: id, updatedAt: issue.updatedAt }, { $set: previous });
      }
      throw error;
    }
  }
  const query = Issue.findById(id).populate('reporter', safeReporterFields).populate('assignedTo', safeAssigneeFields).lean();
  if (session) query.session(session);
  return { kind: 'updated', issue: await query };
  });
}

export async function softDeleteIssue(id, user) {
  return withOptionalTransaction(async session => {
  const issueQuery = Issue.findOne({ _id: id, isDeleted: false });
  if (session) issueQuery.session(session);
  const issue = await issueQuery;
  if (!issue) return 'missing';
  if (user.role !== 'admin' && (!issue.reporter.equals(user.id) || issue.status !== 'open')) return 'forbidden';
  issue.isDeleted = true;
  issue.deletedAt = new Date();
  await issue.save(session ? { session } : undefined);
  try {
    await appendActivity({ issue: issue._id, actor: user._id, action: 'deleted', message: 'Issue report deleted' }, session);
  } catch (error) {
    if (!session) await Issue.updateOne({ _id: id, updatedAt: issue.updatedAt }, { $set: { isDeleted: false, deletedAt: null } });
    throw error;
  }
  return 'deleted';
  });
}

export function isObjectId(value) {
  return mongoose.isValidObjectId(value);
}
