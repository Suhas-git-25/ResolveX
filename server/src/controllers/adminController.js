import {
  adminAssignSchema,
  adminDepartmentSchema,
  adminIssueIdSchema,
  adminListIssuesSchema,
  adminListUsersSchema,
  adminPrioritySchema,
  adminStatusSchema,
} from '../admin/schemas.js';
import {
  assignIssue,
  getAdminIssue,
  getDashboardStats,
  listAdminIssues,
  listAssignableUsers,
  updateIssueDepartment,
  updateIssuePriority,
  updateIssueStatus,
} from '../admin/service.js';

function parse(schema, value) {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw Object.assign(new Error(parsed.error.issues[0]?.message || 'Request validation failed'), { statusCode: 400 });
  }
  return parsed.data;
}

function notFound(message = 'Issue not found') {
  return Object.assign(new Error(message), { statusCode: 404 });
}

export async function getDashboardController(_request, response) {
  const data = await getDashboardStats();
  response.json({ success: true, data });
}

export async function listAdminIssuesController(request, response) {
  const filters = parse(adminListIssuesSchema, request.query);
  const data = await listAdminIssues(filters);
  response.json({ success: true, data });
}

export async function getAdminIssueController(request, response) {
  const id = parse(adminIssueIdSchema, request.params.id);
  const issue = await getAdminIssue(id);
  if (!issue) throw notFound();
  response.json({ success: true, data: { issue } });
}

export async function updateStatusController(request, response) {
  const id = parse(adminIssueIdSchema, request.params.id);
  const { status } = parse(adminStatusSchema, request.body);
  const result = await updateIssueStatus(id, status, request.user);
  if (result.kind === 'missing') throw notFound();
  response.json({
    success: true,
    message: result.kind === 'unchanged' ? 'Issue status unchanged' : 'Issue status updated',
    data: { issue: result.issue },
  });
}

export async function updatePriorityController(request, response) {
  const id = parse(adminIssueIdSchema, request.params.id);
  const { priority } = parse(adminPrioritySchema, request.body);
  const result = await updateIssuePriority(id, priority, request.user);
  if (result.kind === 'missing') throw notFound();
  response.json({
    success: true,
    message: result.kind === 'unchanged' ? 'Issue priority unchanged' : 'Issue priority updated',
    data: { issue: result.issue },
  });
}

export async function assignIssueController(request, response) {
  const id = parse(adminIssueIdSchema, request.params.id);
  const input = parse(adminAssignSchema, request.body);
  const result = await assignIssue(id, input, request.user);
  if (result.kind === 'missing') throw notFound();
  if (result.kind === 'invalid-assignee') {
    throw Object.assign(new Error('Assigned user does not exist'), { statusCode: 400 });
  }
  response.json({
    success: true,
    message: result.kind === 'unchanged' ? 'Issue assignment unchanged' : 'Issue assignment updated',
    data: { issue: result.issue },
  });
}

export async function updateDepartmentController(request, response) {
  const id = parse(adminIssueIdSchema, request.params.id);
  const { department } = parse(adminDepartmentSchema, request.body);
  const result = await updateIssueDepartment(id, department, request.user);
  if (result.kind === 'missing') throw notFound();
  response.json({
    success: true,
    message: result.kind === 'unchanged' ? 'Issue department unchanged' : 'Issue department updated',
    data: { issue: result.issue },
  });
}

export async function listUsersController(request, response) {
  const filters = parse(adminListUsersSchema, request.query);
  const users = await listAssignableUsers(filters);
  response.json({ success: true, data: { users } });
}
