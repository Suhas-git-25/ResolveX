import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';

const server = app.listen(env.port, () => console.log(`ResolveX API listening on port ${env.port}`));
connectDatabase()
  .then(connection => {
    console.log(`MongoDB connected (database: ${connection.name}).`);
  })
  .catch(error => {
    const detail = String(error?.message ?? error).replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[redacted-uri]');
    console.error(`MongoDB is unavailable (${error?.name ?? 'Error'}: ${detail}); the health endpoint will report disconnected.`);
  });

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received; shutting down ResolveX API.`);

  const forceTimer = setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10_000);
  forceTimer.unref();

  server.close(async error => {
    if (error) {
      console.error('HTTP server shutdown failed.');
      process.exitCode = 1;
    }
    try {
      await disconnectDatabase();
    } catch {
      console.error('MongoDB disconnect failed during shutdown.');
      process.exitCode = 1;
    } finally {
      clearTimeout(forceTimer);
    }
  });
}

process.on('unhandledRejection', reason => {
  const detail = String(reason?.message ?? reason).replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[redacted-uri]');
  console.error(`Unhandled promise rejection: ${detail}`);
});
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
