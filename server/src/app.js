import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { apiRateLimiter } from './middleware/rateLimiters.js';
import { createHealthRouter } from './routes/healthRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createIssueRouter } from './routes/issueRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import { createAdminRouter } from './routes/adminRoutes.js';

export function createApp({ getDatabaseStatus } = {}) {
  const app = express();
  app.disable('x-powered-by');
  if (env.trustProxy !== false) app.set('trust proxy', env.trustProxy);
  app.use(helmet());
  app.use(cors({ origin: env.clientOrigin, credentials: true }));
  app.use(cookieParser());
  app.use(express.json({ limit: '100kb' }));
  app.use('/api/v1', apiRateLimiter, createHealthRouter({ getDatabaseStatus }));
  app.use('/api/v1/auth', createAuthRouter());
  app.use('/api/v1/issues', createIssueRouter());
  app.use('/api/v1/admin', createAdminRouter());
  app.use('/api/v1/comments', commentRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

const app = createApp();
export default app;
