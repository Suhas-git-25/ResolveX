import { env } from '../config/env.js';

export const AUTH_COOKIE = 'resolvex_auth';
const options = Object.freeze({ httpOnly: true, secure: env.cookieSecure, sameSite: env.cookieSameSite, path: '/api/v1' });

export function setAuthCookie(response, token) {
  response.cookie(AUTH_COOKIE, token, { ...options, maxAge: 24 * 60 * 60 * 1000 });
}

export function clearAuthCookie(response) {
  response.clearCookie(AUTH_COOKIE, options);
}
