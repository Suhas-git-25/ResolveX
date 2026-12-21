import { apiClient } from './apiClient.js';

async function request(promise) {
  const response = await promise;
  if (response.status < 200 || response.status >= 300) {
    const error = new Error(response.data?.message || 'Request failed');
    error.response = response;
    throw error;
  }
  return response;
}

export const authApi = {
  async register(input) { return (await request(apiClient.post('/auth/register', input))).data.data.user; },
  async login(input) { return (await request(apiClient.post('/auth/login', input))).data.data.user; },
  async me() { return (await request(apiClient.get('/auth/me'))).data.data.user; },
  async logout() { return (await request(apiClient.post('/auth/logout'))).data; },
};

export function getApiError(error) {
  return error?.response?.data?.message || error?.message || 'Something went wrong. Please try again.';
}
