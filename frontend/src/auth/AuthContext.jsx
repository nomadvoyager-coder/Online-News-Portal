import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, clearToken, getToken, setToken, setUnauthorizedHandler } from '../api.js';
import { useToast } from '../components/Toast.jsx';
import { ERROR_MESSAGES } from '../labels.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [restoring, setRestoring] = useState(true);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleSessionExpired = useCallback(() => {
    clearToken();
    setUser(null);
    showToast(ERROR_MESSAGES.sessionExpired, 'error');
    navigate('/login', { replace: true });
  }, [navigate, showToast]);

  useEffect(() => {
    setUnauthorizedHandler(handleSessionExpired);
    return () => setUnauthorizedHandler(null);
  }, [handleSessionExpired]);

  useEffect(() => {
    let active = true;
    const token = getToken();
    if (!token) {
      setRestoring(false);
      return undefined;
    }

    apiFetch('/api/auth/me', { skipAuthRedirect: true })
      .then((data) => {
        if (!active) return;
        setUser(data?.user || null);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 401) {
          clearToken();
        }
        setUser(null);
      })
      .finally(() => {
        if (active) setRestoring(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loginWithSession = useCallback((token, userObj) => {
    setToken(token);
    setUser(userObj);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  if (restoring) {
    return null;
  }

  return (
    <AuthContext.Provider value={{ user, loginWithSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
