import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Redirige a /login si no hay sesión activa
export function ProtectedRoute({ children, permiso, roles }) {
  const { usuario, tienePermiso } = useAuth();
  const location = useLocation();

  if (!usuario) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (permiso && !tienePermiso(permiso)) {
    return <Navigate to="/acceso-denegado" replace />;
  }

  if (roles && !roles.includes(usuario.rol)) {
    return <Navigate to="/acceso-denegado" replace />;
  }

  return children;
}

