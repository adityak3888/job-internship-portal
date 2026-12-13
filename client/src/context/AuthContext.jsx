import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { TOKEN_KEY } from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const homeFor = (role) =>
  ({ candidate: '/candidate/dashboard', employer: '/employer/dashboard', admin: '/admin' })[role] || '/';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    window.addEventListener('auth:expired', logout);
    if (localStorage.getItem(TOKEN_KEY)) {
      api
        .get('/auth/me')
        .then(({ data }) => setUser(data.user))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
    return () => window.removeEventListener('auth:expired', logout);
  }, [logout]);

  const startSession = ({ token, user: nextUser }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(nextUser);
    return nextUser;
  };

  const login = async (credentials) => startSession((await api.post('/auth/login', credentials)).data);
  const register = async (details) => startSession((await api.post('/auth/register', details)).data);

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
