import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('tablepulse_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('tablepulse_token')));
  const [theme, setTheme] = useState(() => localStorage.getItem('tablepulse_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('tablepulse_theme', theme);
  }, [theme]);

  useEffect(() => {
    const token = localStorage.getItem('tablepulse_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data.user);
        localStorage.setItem('tablepulse_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        localStorage.removeItem('tablepulse_token');
        localStorage.removeItem('tablepulse_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const persistSession = (token, userData) => {
    localStorage.setItem('tablepulse_token', token);
    localStorage.setItem('tablepulse_user', JSON.stringify(userData));
    setUser(userData);
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    persistSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const register = async (name, email, password, role = 'host') => {
    const res = await api.post('/auth/register', { name, email, password, role });
    persistSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const demoLogin = async (role = 'host') => {
    const res = await api.post('/auth/demo', { role });
    persistSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('tablepulse_token');
    localStorage.removeItem('tablepulse_user');
    setUser(null);
  };

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        theme,
        toggleTheme,
        login,
        register,
        demoLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
