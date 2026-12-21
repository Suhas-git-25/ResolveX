import { loginSchema, registerSchema } from '../auth/schemas.js';
import { clearAuthCookie, setAuthCookie } from '../auth/cookies.js';
import { createToken, login, register, safeUser } from '../auth/service.js';

function parse(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw Object.assign(new Error(result.error.issues[0]?.message || 'Request validation failed'), { statusCode: 400 });
  }
  return result.data;
}

export const registerController = async (request, response) => {
  const user = await register(parse(registerSchema, request.body));
  setAuthCookie(response, createToken(user));
  response.status(201).json({ success: true, data: { user: safeUser(user) } });
};

export const loginController = async (request, response) => {
  const user = await login(parse(loginSchema, request.body));
  setAuthCookie(response, createToken(user));
  response.json({ success: true, data: { user: safeUser(user) } });
};

export const meController = (request, response) => response.json({ success: true, data: { user: safeUser(request.user) } });
export const logoutController = (_request, response) => {
  clearAuthCookie(response);
  response.json({ success: true, message: 'Signed out' });
};
