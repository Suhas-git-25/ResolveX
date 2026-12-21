export const initialAuthState = { status: 'loading', user: null };

export function authReducer(state, action) {
  switch (action.type) {
    case 'authenticated': return { status: 'authenticated', user: action.user };
    case 'unauthenticated': return { status: 'unauthenticated', user: null };
    default: return state;
  }
}

export function routeForUser(user, requestedPath = '/') {
  if (user?.role === 'admin') return requestedPath;
  return requestedPath.startsWith('/admin') ? '/' : requestedPath;
}

export function canVisitRoute(user, path) {
  if (path.startsWith('/admin')) return user?.role === 'admin';
  if (path === '/report') return Boolean(user);
  return true;
}
