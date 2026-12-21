import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AUTH_COOKIE } from '../auth/cookies.js';
import { User } from '../models/User.js';

export async function requireAuth(request, _response, next) {
  let payload;
  try {
    const token = request.cookies?.[AUTH_COOKIE];
    if (!token) return next(Object.assign(new Error('Authentication required'), { statusCode: 401 }));
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    return next(Object.assign(new Error('Authentication required'), { statusCode: 401 }));
  }
  const user = await User.findById(payload.sub);
  if (!user) return next(Object.assign(new Error('Authentication required'), { statusCode: 401 }));
  request.user = user;
  return next();
}

export function requireRole(role) {
  return (request, _response, next) => request.user?.role === role
    ? next()
    : next(Object.assign(new Error('Insufficient permissions'), { statusCode: 403 }));
}

export function requireSameOrigin(request, _response, next) {
  if (request.method === 'GET' || request.method === 'HEAD' || request.method === 'OPTIONS') return next();
  if (request.get('origin') !== env.clientOrigin) {
    return next(Object.assign(new Error('Origin is not allowed'), { statusCode: 403 }));
  }
  return next();
}
