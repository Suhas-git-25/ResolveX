import axios from 'axios';

export function resolveApiBaseUrl(env = (typeof import.meta !== 'undefined' && typeof import.meta.env === 'object' ? import.meta.env : undefined)) {
  const raw = env?.VITE_API_BASE_URL || env?.VITE_API_URL || '/api/v1';
  const normalized = String(raw).trim().replace(/\/+$/, '');
  return normalized || '/api/v1';
}

export function createApiClient(adapter, baseURL = resolveApiBaseUrl()) {
  return axios.create({
    baseURL,
    timeout: 15000,
    withCredentials: true,
    validateStatus: status => status >= 200 && status < 600,
    ...(adapter ? { adapter } : {}),
  });
}

export const apiClient = createApiClient();
