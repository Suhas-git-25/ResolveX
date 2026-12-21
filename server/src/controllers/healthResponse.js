export function healthResponse(database, { now = Date.now(), uptime = process.uptime() } = {}) {
  const connected = database === 'connected';
  return {
    statusCode: connected ? 200 : 503,
    body: {
      success: connected,
      api: 'ok',
      status: connected ? 'ok' : 'unavailable',
      database,
      timestamp: new Date(now).toISOString(),
      uptime,
    },
  };
}
