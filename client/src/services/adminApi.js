import { apiClient } from './apiClient.js';

async function unwrap(promise, fallback) {
  const response = await promise;
  if (response.status < 200 || response.status >= 300) {
    const error = new Error(response.data?.message || fallback);
    error.response = response;
    throw error;
  }
  return response.data;
}

export function buildAdminIssueParams(filters = {}) {
  const allowed = ['page', 'limit', 'search', 'category', 'status', 'priority', 'department', 'sort'];
  return Object.fromEntries(
    allowed.filter(key => filters[key] !== undefined && filters[key] !== '').map(key => [key, filters[key]]),
  );
}

export async function getAdminDashboard({ signal } = {}) {
  const result = await unwrap(apiClient.get('/admin/dashboard', { signal }), 'Could not load dashboard statistics');
  return result.data;
}

export async function listAdminIssues(filters = {}, { signal } = {}) {
  const result = await unwrap(
    apiClient.get('/admin/issues', { params: buildAdminIssueParams(filters), signal }),
    'Could not load admin issues',
  );
  return result.data;
}

export async function getAdminIssue(id, { signal } = {}) {
  const result = await unwrap(apiClient.get(`/admin/issues/${id}`, { signal }), 'Could not load issue details');
  return result.data.issue;
}

export async function updateAdminIssueStatus(id, status) {
  const result = await unwrap(apiClient.patch(`/admin/issues/${id}/status`, { status }), 'Could not update issue status');
  return result.data.issue;
}

export async function updateAdminIssuePriority(id, priority) {
  const result = await unwrap(apiClient.patch(`/admin/issues/${id}/priority`, { priority }), 'Could not update issue priority');
  return result.data.issue;
}

export async function assignAdminIssue(id, payload) {
  const result = await unwrap(apiClient.patch(`/admin/issues/${id}/assign`, payload), 'Could not update issue assignment');
  return result.data.issue;
}

export async function updateAdminIssueDepartment(id, department) {
  const result = await unwrap(
    apiClient.patch(`/admin/issues/${id}/department`, { department }),
    'Could not update issue department',
  );
  return result.data.issue;
}

export async function listAdminUsers({ search = '', limit = 50, signal } = {}) {
  const params = { limit, ...(search ? { search } : {}) };
  const result = await unwrap(apiClient.get('/admin/users', { params, signal }), 'Could not load users');
  return result.data.users;
}
