import { adminUpdateIssueSchema, createIssueSchema, issueIdSchema, listIssuesSchema, userUpdateIssueSchema } from '../issues/schemas.js';
import { createIssue, getIssue, listIssues, softDeleteIssue, updateIssue } from '../issues/service.js';

function parse(schema, value) {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw Object.assign(new Error(parsed.error.issues[0]?.message || 'Request validation failed'), { statusCode: 400 });
  return parsed.data;
}

export async function createIssueController(request, response) {
  const input = parse(createIssueSchema, request.body);
  const issue = await createIssue(input, request.user._id);
  response.status(201).json({ success: true, message: 'Issue created', data: { issue } });
}

export async function listIssuesController(request, response) {
  const result = await listIssues(parse(listIssuesSchema, request.query));
  response.json({ success: true, data: result });
}

export async function listMyIssuesController(request, response) {
  const filters = parse(listIssuesSchema, request.query);
  const result = await listIssues({ ...filters, reporter: request.user._id });
  response.json({ success: true, data: result });
}

export async function getIssueController(request, response) {
  const id = parse(issueIdSchema, request.params.id);
  const issue = await getIssue(id);
  if (!issue) throw Object.assign(new Error('Issue not found'), { statusCode: 404 });
  response.json({ success: true, data: { issue } });
}

export async function updateIssueController(request, response) {
  const id = parse(issueIdSchema, request.params.id);
  const schema = request.user.role === 'admin' ? adminUpdateIssueSchema : userUpdateIssueSchema;
  const result = await updateIssue(id, parse(schema, request.body), request.user);
  if (result.kind === 'missing') throw Object.assign(new Error('Issue not found'), { statusCode: 404 });
  if (result.kind === 'forbidden') throw Object.assign(new Error('You are not allowed to edit this issue'), { statusCode: 403 });
  if (result.kind === 'invalid-assignee') throw Object.assign(new Error('Assigned user does not exist'), { statusCode: 400 });
  response.json({ success: true, message: 'Issue updated', data: { issue: result.issue } });
}

export async function deleteIssueController(request, response) {
  const id = parse(issueIdSchema, request.params.id);
  const result = await softDeleteIssue(id, request.user);
  if (result === 'missing') throw Object.assign(new Error('Issue not found'), { statusCode: 404 });
  if (result === 'forbidden') throw Object.assign(new Error('You are not allowed to delete this issue'), { statusCode: 403 });
  response.json({ success: true, message: 'Issue deleted' });
}
