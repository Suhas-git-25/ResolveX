import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

export function safeUser(user) {
  return { id: user.id ?? String(user._id), name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
}

export async function register({ name, email, password }) {
  if (await User.exists({ email })) throw Object.assign(new Error('An account with this email already exists'), { statusCode: 409 });
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: 'user' });
  return user;
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw Object.assign(new Error('Email or password is incorrect'), { statusCode: 401 });
  }
  return user;
}

export function createToken(user) {
  return jwt.sign({ sub: String(user._id) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}
