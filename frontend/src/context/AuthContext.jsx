import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  // Goes up whenever the user changes or a newer refresh starts. A slow refresh
  // compares it before saving, so an old answer never overwrites newer data.
  const version = useRef(0);
  const changeUser = useCallback((next) => {
    version.current += 1;
    setUser(next);
  }, []);

  // JavaScript cannot read the httpOnly cookie, so ask the server who we are.
  const loadUser = useCallback(async () => {
    setStatus('loading');
    version.current += 1;
    const started = version.current;
    let next = null;
    let result = 'ready';
    try {
      next = (await api.get('/auth/me?optional')).user; // null for a guest
    } catch (err) {
      // 401 = login expired, 403 = blocked. Both are normal answers.
      if (err.status !== 401 && err.status !== 403) result = 'error';
    }
    // The login form is already usable, so somebody may have logged in meanwhile.
    if (started !== version.current) return;
    setUser(next);
    setStatus(result);
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  // Updates credits after a booking, without the full-page loading state. If it
  // fails, the old numbers simply stay until the next refresh.
  const refreshUser = useCallback(async () => {
    version.current += 1;
    const started = version.current;
    let next;
    try {
      next = (await api.get('/auth/me')).user;
    } catch (err) {
      if (err.status !== 401 && err.status !== 403) return;
      next = null;
    }
    if (started !== version.current) return;
    setUser(next);
    setStatus('ready');
  }, []);

  const value = useMemo(() => {
    const signIn = (path) => async (form) => {
      const data = await api.post(path, form);
      changeUser(data.user);
      setStatus('ready');
    };
    return {
      user,
      status,
      retry: loadUser,
      refreshUser,
      saveProfile: async (profile) => {
        const data = await api.put('/profile', profile);
        changeUser(data.user);
        return data.user;
      },
      login: signIn('/auth/login'),
      register: signIn('/auth/register'),
      deleteAccount: async (password) => {
        await api.post('/auth/delete-account', { password });
        changeUser(null);
      },
      logout: async () => {
        await api.post('/auth/logout');
        changeUser(null);
      },
    };
  }, [user, status, loadUser, refreshUser, changeUser]);

  return <AuthContext value={value}>{children}</AuthContext>;
}

export const useAuth = () => useContext(AuthContext);
