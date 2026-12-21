import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';

export async function seedAdmin({ email = env.adminEmail, password = env.adminPassword } = {}) {
  if (!email || !password) throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required');
  const existing = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (existing) {
    if (existing.role !== 'admin') throw new Error('ADMIN_EMAIL belongs to a non-admin account; no changes made');
    return 'unchanged';
  } else {
    await User.create({ name: 'ResolveX Admin', email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12), role: 'admin' });
    return 'created';
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await connectDatabase();
  try { console.log(await seedAdmin()); } finally { await disconnectDatabase(); }
}
