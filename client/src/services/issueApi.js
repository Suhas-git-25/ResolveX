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

export function buildIssueParams(filters = {}) {
  const allowed = ['page', 'limit', 'search', 'category', 'status', 'priority', 'location'];
  return Object.fromEntries(allowed.filter(key => filters[key] !== undefined && filters[key] !== '').map(key => [key, filters[key]]));
}

export async function listIssues(params, { signal, mine = false } = {}) {
  const result = await unwrap(apiClient.get(mine ? '/issues/mine' : '/issues', { params: buildIssueParams(params), signal }), 'Could not load issues');
  return result.data;
}

export async function createIssue(input) {
  const response = await unwrap(apiClient.post('/issues', input), 'Could not create issue');
  return response.data.issue;
}

export async function getIssue(id, { signal } = {}) {
  const response = await unwrap(apiClient.get(`/issues/${id}`, { signal }), 'Could not load issue');
  return response.data.issue;
}

export async function updateIssue(id, input) {
  const response = await unwrap(apiClient.patch(`/issues/${id}`, input), 'Could not update issue');
  return response.data.issue;
}

export async function deleteIssue(id) {
  return unwrap(apiClient.delete(`/issues/${id}`), 'Could not delete issue');
}

export async function getIssueVotes(id) {
  const response = await unwrap(apiClient.get(`/issues/${id}/votes`), 'Could not load votes');
  return response.data;
}

export async function toggleIssueVote(id) {
  const response = await unwrap(apiClient.post(`/issues/${id}/vote`), 'Could not update vote');
  return response.data;
}

export async function listIssueComments(id, params = {}) {
  const response = await unwrap(apiClient.get(`/issues/${id}/comments`, { params }), 'Could not load comments');
  return response.data;
}

export async function createIssueComment(id, body) {
  const response = await unwrap(apiClient.post(`/issues/${id}/comments`, { body }), 'Could not add comment');
  return response.data.comment;
}

export async function deleteIssueComment(id) {
  return unwrap(apiClient.delete(`/comments/${id}`), 'Could not delete comment');
}

export async function listIssueActivity(id, params = {}) {
  const response = await unwrap(apiClient.get(`/issues/${id}/activity`, { params }), 'Could not load activity');
  return response.data;
}
