import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const stored = localStorage.getItem('pladdes_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('pladdes_token'));

  const login = useCallback(async (email, password, rolEsperado) => {
    const { data } = await api.post('/auth/login', { email, password, rolEsperado });
    localStorage.setItem('pladdes_token', data.token);
    localStorage.setItem('pladdes_user', JSON.stringify(data.usuario));
    setToken(data.token);
    setUsuario(data.usuario);
    return data.usuario;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('pladdes_token');
    localStorage.removeItem('pladdes_user');
    setToken(null);
    setUsuario(null);
  }, []);

  useEffect(() => {
    window.addEventListener('pladdes:sesion-expirada', logout);
    return () => window.removeEventListener('pladdes:sesion-expirada', logout);
  }, [logout]);

  const value = { usuario, token, login, logout, isAuthenticated: !!token };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
