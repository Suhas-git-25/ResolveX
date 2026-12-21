import { createApiClient, resolveApiBaseUrl } from './apiClient.js';

export function createHealthApi(baseURL = resolveApiBaseUrl(), adapter) {
  return createApiClient(adapter, baseURL);
}

const healthApi = createHealthApi();
export const connectionLabels = Object.freeze({
  checking: 'Checking connection',
  connected: 'API connected',
  disconnected: 'API disconnected',
});

export async function getHealth(client = healthApi) {
  const response = await client.get('/health');
  return response.data;
}

export async function loadConnectionState(fetchHealth = getHealth) {
  try {
    const health = await fetchHealth();
    return {
      state: health?.api === 'ok' ? 'connected' : 'disconnected',
      database: health?.database ?? 'unknown',
    };
  } catch {
    return { state: 'disconnected', database: 'unknown' };
  }
}
