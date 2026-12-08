import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    authService
      .getSessionUser()
      .then((sessionUser) => {
        if (active) setUser(sessionUser);
      })
      .finally(() => {
        if (active) setReady(true);
      });

    const handleUnauthorized = () => {
      if (active) setUser(null);
    };
    window.addEventListener('interviewai:unauthorized', handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener('interviewai:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const result = await authService.login(credentials);
    if (result.user) setUser(result.user);
    return result;
  }, []);

  const register = useCallback(async (payload) => {
    const result = await authService.register(payload);
    if (result.user) setUser(result.user);
    return result;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const updateUser = useCallback(
    async (patch) => {
      if (!user) return { error: 'Not signed in.' };
      const result = await authService.updateProfile(user.id, patch);
      if (result.user) setUser(result.user);
      return result;
    },
    [user],
  );

  const value = useMemo(
    () => ({ user, ready, isAuthenticated: Boolean(user), login, register, logout, updateUser }),
    [user, ready, login, register, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
