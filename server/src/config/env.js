import 'dotenv/config';
import { validateClientOrigin, validateMongoUri, validatePort } from './validation.js';

const nodeEnv = process.env.NODE_ENV ?? 'development';
const port = validatePort(process.env.PORT ?? 5000);
const mongoUri = validateMongoUri(process.env.MONGODB_URI);
const clientOrigin = validateClientOrigin(process.env.CLIENT_ORIGIN, nodeEnv);

function parseTrustProxy(value, currentEnv) {
  if (value === undefined || value === '') return currentEnv === 'production' ? 1 : false;
  if (value === 'true') return 1;
  if (value === 'false') return false;
  const numeric = Number(value);
  if (Number.isInteger(numeric) && numeric >= 0) return numeric;
  throw new Error('TRUST_PROXY must be true, false, or a non-negative integer');
}

export const env = Object.freeze({
  nodeEnv,
  port,
  mongoUri,
  clientOrigin,
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY, nodeEnv),
  jwtSecret: process.env.JWT_SECRET ?? (nodeEnv === 'production' ? '' : 'local-development-secret-change-before-deploy'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  cookieSameSite: (process.env.COOKIE_SAME_SITE ?? 'lax').toLowerCase(),
  cookieSecure: process.env.COOKIE_SECURE === 'true' || nodeEnv === 'production',
  adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD,
});

if (env.jwtSecret.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters');
if (!['lax', 'strict', 'none'].includes(env.cookieSameSite)) throw new Error('COOKIE_SAME_SITE must be lax, strict, or none');
if (env.cookieSameSite === 'none' && !env.cookieSecure) throw new Error('COOKIE_SECURE=true is required with COOKIE_SAME_SITE=none');
