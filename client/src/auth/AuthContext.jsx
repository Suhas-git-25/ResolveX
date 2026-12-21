import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { authReducer, initialAuthState } from './authState.js';
import { authApi } from '../services/authApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialAuthState);

  useEffect(() => {
    let active = true;
    authApi.me().then(user => { if (active) dispatch({ type: 'authenticated', user }); })
      .catch(() => { if (active) dispatch({ type: 'unauthenticated' }); });
    return () => { active = false; };
  }, []);

  const login = useCallback(async credentials => {
    const user = await authApi.login(credentials);
    dispatch({ type: 'authenticated', user });
    return user;
  }, []);

  const register = useCallback(async details => {
    const user = await authApi.register(details);
    dispatch({ type: 'authenticated', user });
    return user;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    dispatch({ type: 'unauthenticated' });
  }, []);

  const value = useMemo(() => ({ ...state, login, register, logout }), [state, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider');
  return value;
}
