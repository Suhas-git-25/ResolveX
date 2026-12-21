import { ActivityLog } from '../models/ActivityLog.js';
import { ISSUE_CATEGORIES, ISSUE_PRIORITIES, ISSUE_STATUSES, Issue } from '../models/Issue.js';
import { User } from '../models/User.js';
import { appendActivity, withOptionalTransaction } from '../interactions/activityService.js';
import { assertValidStatusTransition } from './statusTransitions.js';

const safeReporterFields = 'name';
const safeAssigneeFields = 'name role';
const safeUserDirectoryFields = 'name email role';
const regexEscape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pretty = value => value.replaceAll('_', ' ');

function buildCountMap(keys, rows) {
  const counts = Object.fromEntries(keys.map(key => [key, 0]));
  for (const row of rows) {
    if (row?._id && Object.hasOwn(counts, row._id)) counts[row._id] = row.count;
  }
  return counts;
}

function buildAdminIssueFilter(filters) {
  const query = { isDeleted: false };
  if (filters.search) {
    const expression = new RegExp(regexEscape(filters.search), 'i');
    query.$or = [{ title: expression }, { description: expression }];
  }
  if (filters.category) query.category = filters.category;
  if (filters.status) query.status = filters.status;
  if (filters.priority) query.priority = filters.priority;
  if (filters.department) query.department = new RegExp(regexEscape(filters.department), 'i');
  return query;
}

async function hydrateIssue(id, session) {
  const query = Issue.findById(id)
    .populate('reporter', safeReporterFields)
    .populate('assignedTo', safeAssigneeFields)
    .lean();
  if (session) query.session(session);
  return query;
}

export async function getDashboardStats() {
  const [facetResult] = await Issue.aggregate([
    { $match: { isDeleted: false } },
    {
      $facet: {
        total: [{ $count: 'count' }],
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        byCategory: [{ $group: { _id: '$category', count: { $sum: 1 } } }],
      },
    },
  ]);

  const byStatus = buildCountMap(ISSUE_STATUSES, facetResult?.byStatus ?? []);
  const byPriority = buildCountMap(ISSUE_PRIORITIES, facetResult?.byPriority ?? []);
  const byCategory = buildCountMap(ISSUE_CATEGORIES, facetResult?.byCategory ?? []);
  const total = facetResult?.total?.[0]?.count ?? 0;

  const [recentlyReported, recentlyResolved] = await Promise.all([
    Issue.find({ isDeleted: false })
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .populate('reporter', safeReporterFields)
      .populate('assignedTo', safeAssigneeFields)
      .lean(),
    Issue.find({ isDeleted: false, status: 'resolved' })
      .sort({ resolvedAt: -1, updatedAt: -1, _id: -1 })
      .limit(5)
      .populate('reporter', safeReporterFields)
      .populate('assignedTo', safeAssigneeFields)
      .lean(),
  ]);

  return {
    summary: {
      total,
      open: byStatus.open,
      underReview: byStatus.under_review,
      inProgress: byStatus.in_progress,
      resolved: byStatus.resolved,
      rejected: byStatus.rejected,
      highAndUrgent: byPriority.high + byPriority.urgent,
    },
    breakdowns: {
      byStatus,
      byPriority,
      byCategory,
    },
    recentlyReported,
    recentlyResolved,
  };
}

export async function listAdminIssues(filters) {
  const query = buildAdminIssueFilter(filters);
  const skip = (filters.page - 1) * filters.limit;

  if (filters.sort === 'priority') {
    const [issues, total] = await Promise.all([
      Issue.aggregate([
        { $match: query },
        {
          $addFields: {
            priorityRank: {
              $switch: {
                branches: [
                  { case: { $eq: ['$priority', 'urgent'] }, then: 4 },
                  { case: { $eq: ['$priority', 'high'] }, then: 3 },
                  { case: { $eq: ['$priority', 'medium'] }, then: 2 },
                  { case: { $eq: ['$priority', 'low'] }, then: 1 },
                ],
                default: 0,
              },
            },
          },
        },
        { $sort: { priorityRank: -1, createdAt: -1, _id: -1 } },
        { $skip: skip },
        { $limit: filters.limit },
        {
          $lookup: {
            from: 'users',
            localField: 'reporter',
            foreignField: '_id',
            pipeline: [{ $project: { name: 1 } }],
            as: 'reporter',
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'assignedTo',
            foreignField: '_id',
            pipeline: [{ $project: { name: 1, role: 1 } }],
            as: 'assignedTo',
          },
        },
        {
          $addFields: {
            reporter: { $ifNull: [{ $first: '$reporter' }, null] },
            assignedTo: { $ifNull: [{ $first: '$assignedTo' }, null] },
          },
        },
        { $project: { priorityRank: 0 } },
      ]),
      Issue.countDocuments(query),
    ]);
    return { issues, pagination: { page: filters.page, limit: filters.limit, total, pages: Math.ceil(total / filters.limit) } };
  }

  const sortOrder = filters.sort === 'oldest' ? { createdAt: 1, _id: 1 } : { createdAt: -1, _id: -1 };
  const [issues, total] = await Promise.all([
    Issue.find(query)
      .sort(sortOrder)
      .skip(skip)
      .limit(filters.limit)
      .populate('reporter', safeReporterFields)
      .populate('assignedTo', safeAssigneeFields)
      .lean(),
    Issue.countDocuments(query),
  ]);
  return { issues, pagination: { page: filters.page, limit: filters.limit, total, pages: Math.ceil(total / filters.limit) } };
}

export async function getAdminIssue(id) {
  return Issue.findOne({ _id: id, isDeleted: false })
    .populate('reporter', safeReporterFields)
    .populate('assignedTo', safeAssigneeFields)
    .lean();
}

export async function updateIssueStatus(id, nextStatus, actor) {
  return withOptionalTransaction(async session => {
    const query = Issue.findOne({ _id: id, isDeleted: false });
    if (session) query.session(session);
    const issue = await query;
    if (!issue) return { kind: 'missing' };

    const previousStatus = issue.status;
    assertValidStatusTransition(previousStatus, nextStatus);

    if (previousStatus === nextStatus) {
      return { kind: 'unchanged', issue: await hydrateIssue(id, session) };
    }

    const previousResolvedAt = issue.resolvedAt;
    issue.status = nextStatus;
    if (nextStatus === 'resolved') issue.resolvedAt = new Date();
    else if (previousStatus === 'resolved') issue.resolvedAt = null;
    await issue.save(session ? { session } : undefined);

    try {
      await appendActivity({
        issue: issue._id,
        actor: actor._id,
        action: 'status_changed',
        message: `Status changed from ${pretty(previousStatus)} to ${pretty(nextStatus)}`,
        changes: { status: { from: previousStatus, to: nextStatus } },
      }, session);
    } catch (error) {
      if (!session) {
        await Issue.updateOne(
          { _id: id, updatedAt: issue.updatedAt },
          { $set: { status: previousStatus, resolvedAt: previousResolvedAt } },
        );
      }
      throw error;
    }

    return { kind: 'updated', issue: await hydrateIssue(id, session) };
  });
}

export async function updateIssuePriority(id, nextPriority, actor) {
  return withOptionalTransaction(async session => {
    const query = Issue.findOne({ _id: id, isDeleted: false });
    if (session) query.session(session);
    const issue = await query;
    if (!issue) return { kind: 'missing' };

    const previousPriority = issue.priority;
    if (previousPriority === nextPriority) {
      return { kind: 'unchanged', issue: await hydrateIssue(id, session) };
    }

    issue.priority = nextPriority;
    await issue.save(session ? { session } : undefined);

    try {
      await appendActivity({
        issue: issue._id,
        actor: actor._id,
        action: 'priority_changed',
        message: `Priority changed from ${pretty(previousPriority)} to ${pretty(nextPriority)}`,
        changes: { priority: { from: previousPriority, to: nextPriority } },
      }, session);
    } catch (error) {
      if (!session) {
        await Issue.updateOne({ _id: id, updatedAt: issue.updatedAt }, { $set: { priority: previousPriority } });
      }
      throw error;
    }

    return { kind: 'updated', issue: await hydrateIssue(id, session) };
  });
}

export async function assignIssue(id, { assignedTo, department }, actor) {
  return withOptionalTransaction(async session => {
    const issueQuery = Issue.findOne({ _id: id, isDeleted: false });
    if (session) issueQuery.session(session);
    const issue = await issueQuery;
    if (!issue) return { kind: 'missing' };

    let nextUser = null;
    if (assignedTo !== null) {
      const userQuery = User.findById(assignedTo).select('name role').lean();
      if (session) userQuery.session(session);
      nextUser = await userQuery;
      if (!nextUser) return { kind: 'invalid-assignee' };
    }

    const previousAssigneeId = issue.assignedTo ? String(issue.assignedTo) : null;
    const nextAssigneeId = assignedTo === null ? null : String(assignedTo);
    const assigneeChanged = previousAssigneeId !== nextAssigneeId;

    const previousDepartment = issue.department ?? null;
    const departmentProvided = department !== undefined;
    const nextDepartment = departmentProvided ? department : previousDepartment;
    const departmentChanged = departmentProvided && previousDepartment !== nextDepartment;

    if (!assigneeChanged && !departmentChanged) {
      return { kind: 'unchanged', issue: await hydrateIssue(id, session) };
    }

    let previousUser = null;
    if (assigneeChanged && previousAssigneeId) {
      const prevUserQuery = User.findById(previousAssigneeId).select('name').lean();
      if (session) prevUserQuery.session(session);
      previousUser = await prevUserQuery;
    }

    const previous = { assignedTo: issue.assignedTo, department: previousDepartment };
    issue.assignedTo = assignedTo;
    if (departmentProvided) issue.department = nextDepartment;
    await issue.save(session ? { session } : undefined);

    const changes = {};
    const parts = [];
    if (assigneeChanged) {
      const fromName = previousUser?.name ?? (previousAssigneeId ? previousAssigneeId : 'Unassigned');
      const toName = nextUser?.name ?? 'Unassigned';
      changes.assignee = { from: fromName, to: toName };
      parts.push(nextUser ? `Assigned to ${toName}` : 'Assignment removed');
    }
    if (departmentChanged) {
      changes.department = { from: previousDepartment || 'Unassigned', to: nextDepartment || 'Unassigned' };
      parts.push(nextDepartment ? `Department set to ${nextDepartment}` : 'Department cleared');
    }

    let logRecord;
    try {
      logRecord = await appendActivity({
        issue: issue._id,
        actor: actor._id,
        action: 'assigned',
        message: parts.join('. '),
        changes,
      }, session);
    } catch (error) {
      if (!session) {
        if (logRecord?._id) await ActivityLog.deleteOne({ _id: logRecord._id });
        await Issue.updateOne({ _id: id, updatedAt: issue.updatedAt }, { $set: previous });
      }
      throw error;
    }

    return { kind: 'updated', issue: await hydrateIssue(id, session) };
  });
}

export async function updateIssueDepartment(id, department, actor) {
  return withOptionalTransaction(async session => {
    const issueQuery = Issue.findOne({ _id: id, isDeleted: false });
    if (session) issueQuery.session(session);
    const issue = await issueQuery;
    if (!issue) return { kind: 'missing' };

    const previousDepartment = issue.department ?? null;
    if (previousDepartment === department) {
      return { kind: 'unchanged', issue: await hydrateIssue(id, session) };
    }

    issue.department = department;
    await issue.save(session ? { session } : undefined);

    try {
      await appendActivity({
        issue: issue._id,
        actor: actor._id,
        action: 'assigned',
        message: department ? `Department set to ${department}` : 'Department cleared',
        changes: { department: { from: previousDepartment || 'Unassigned', to: department || 'Unassigned' } },
      }, session);
    } catch (error) {
      if (!session) {
        await Issue.updateOne({ _id: id, updatedAt: issue.updatedAt }, { $set: { department: previousDepartment } });
      }
      throw error;
    }

    return { kind: 'updated', issue: await hydrateIssue(id, session) };
  });
}

export async function listAssignableUsers({ search, limit }) {
  const query = {};
  if (search) {
    const expression = new RegExp(regexEscape(search), 'i');
    query.$or = [{ name: expression }, { email: expression }];
  }
  const users = await User.find(query)
    .select(safeUserDirectoryFields)
    .sort({ role: 1, name: 1, _id: 1 })
    .limit(limit)
    .lean();
  return users.map(user => ({ _id: user._id, name: user.name, email: user.email, role: user.role }));
}
