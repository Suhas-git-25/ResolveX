import { rateLimit } from 'express-rate-limit';

const commonOptions = {
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_request, response) => response.status(429).json({
    success: false,
    message: 'Too many requests. Please try again later.',
  }),
};

export const apiRateLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1000,
  limit: 120,
});

// Mount this on authentication routes when those routes are introduced.
export const authRateLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1000,
  limit: 10,
});
