import mongoose from 'mongoose';
import { ActivityLog } from '../models/ActivityLog.js';

function transactionsUnavailable(error) {
  const seen = new Set();
  const candidates = [];
  let current = error;
  while (current && !seen.has(current)) {
    seen.add(current);
    candidates.push(current);
    current = current.originalError ?? current.cause ?? current.errorResponse;
  }
  return candidates.some(candidate => candidate.code === 20 || candidate.code === 303 || candidate.codeName === 'IllegalOperation'
    || /transaction numbers are only allowed|does not support retryable writes/i.test(candidate.message || candidate.errmsg || ''));
}

export async function withOptionalTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => { result = await work(session); });
    return result;
  } catch (error) {
    if (!transactionsUnavailable(error)) throw error;
    return work(null);
  } finally {
    await session.endSession();
  }
}

export async function appendActivity({ issue, actor, action, message, changes = null }, session) {
  const record = { issue, actor, action, message, changes };
  if (session) return (await ActivityLog.create([record], { session }))[0];
  return ActivityLog.create(record);
}
