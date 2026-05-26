import React from 'react';
import { createContext, useContext, useState, useCallback } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try {
      const stored = localStorage.getItem('elitetrack_user');
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  });
  const [token, setToken] = useState(() => localStorage.getItem('elitetrack_token'));
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  const login = useCallback(async (email, password) => {
    setCargando(true);
    setError(null);
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.detalle || data.error || 'Error al iniciar sesión.');
        return { ok: false, status: res.status, error: data };
      }

      // Guardar token y usuario en localStorage
      localStorage.setItem('elitetrack_token', data.token);
      localStorage.setItem('elitetrack_user', JSON.stringify(data.usuario));
      setToken(data.token);
      setUsuario(data.usuario);
      return { ok: true };
    } catch (err) {
      const msg = 'No se pudo conectar con el servidor.';
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setCargando(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch(`${API}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch { /* ignora error de red al cerrar sesión */ }
    localStorage.removeItem('elitetrack_token');
    localStorage.removeItem('elitetrack_user');
    setToken(null);
    setUsuario(null);
    setError(null);
  }, [token]);

  const tienePermiso = useCallback((permiso) => {
    if (!usuario) return false;
    const permisos = {
      'Consultor Interno': ['evidencias:leer', 'evidencias:subir', 'hitos:leer', 'proyectos:leer'],
      'Equipo de QA':      ['evidencias:leer', 'evidencias:revisar', 'hitos:leer', 'proyectos:leer', 'reportes:leer'],
      'Dirección':         ['evidencias:leer', 'hitos:leer', 'hitos:aprobar', 'proyectos:leer', 'proyectos:aprobar', 'reportes:leer', 'admin:leer'],
      'Cliente Externo':   ['proyectos:leer', 'hitos:leer'],
    };
    return permisos[usuario.rol]?.includes(permiso) ?? false;
  }, [usuario]);

  return (
    <AuthContext.Provider value={{ usuario, token, cargando, error, login, logout, tienePermiso }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
};

