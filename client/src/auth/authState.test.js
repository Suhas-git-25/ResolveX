import test from 'node:test';
import assert from 'node:assert/strict';
import { authReducer, canVisitRoute, initialAuthState, routeForUser } from './authState.js';

test('auth state transitions between loading, authenticated, and unauthenticated', () => {
  const user = { id: 'u1', role: 'user' };
  assert.deepEqual(initialAuthState, { status: 'loading', user: null });
  assert.deepEqual(authReducer(initialAuthState, { type: 'authenticated', user }), { status: 'authenticated', user });
  assert.deepEqual(authReducer({ status: 'authenticated', user }, { type: 'unauthenticated' }), { status: 'unauthenticated', user: null });
});

test('route access requires a session for reporting and an admin role for admin routes', () => {
  assert.equal(canVisitRoute(null, '/report'), false);
  assert.equal(canVisitRoute({ role: 'user' }, '/report'), true);
  assert.equal(canVisitRoute({ role: 'user' }, '/admin'), false);
  assert.equal(canVisitRoute({ role: 'admin' }, '/admin'), true);
  assert.equal(routeForUser({ role: 'user' }, '/admin'), '/');
  assert.equal(routeForUser({ role: 'user' }, '/report'), '/report');
});
