import React from 'react';
import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const COLORES_ROL = {
  'Consultor Interno': '#1A6B5A',
  'Equipo de QA':      '#2D3E8C',
  'Dirección':         '#1C1C1C',
  'Cliente Externo':   '#5A6A74',
};

export default function LoginPage() {
  const { login, cargando, error } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = location.state?.from?.pathname || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [statusCode, setStatusCode] = useState(null);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const resultado = await login(form.email, form.password);
    if (resultado.ok) {
      navigate(destino, { replace: true });
    } else {
      setStatusCode(resultado.status);
    }
  };

  const estaBloqueado = statusCode === 423;

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.logo}>ET</div>
          <h1 style={styles.titulo}>EliteTrack QP</h1>
          <p style={styles.subtitulo}>Sistema de Gestión de Calidad</p>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.campo}>
            <label style={styles.label} htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
              disabled={cargando}
              placeholder="tu@email.com"
              style={styles.input}
              autoComplete="email"
            />
          </div>

          <div style={styles.campo}>
            <label style={styles.label} htmlFor="password">Contraseña</label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
              disabled={cargando}
              placeholder="••••••••"
              style={styles.input}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div style={{ ...styles.alerta, background: estaBloqueado ? '#FEF3C7' : '#FEE2E2', borderColor: estaBloqueado ? '#B8860B' : '#C0392B', color: estaBloqueado ? '#92400E' : '#7F1D1D' }}>
              <strong>{estaBloqueado ? '🔒 Cuenta bloqueada' : '⚠ Error de acceso'}</strong>
              <br />
              {error}
            </div>
          )}

          <button type="submit" disabled={cargando} style={{ ...styles.boton, opacity: cargando ? 0.7 : 1 }}>
            {cargando ? 'Verificando...' : 'Ingresar'}
          </button>
        </form>

        {/* Pie */}
        <p style={styles.pie}>IFTS N° 4 · Aseguramiento de Calidad · 2026</p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#F5F6F7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'Segoe UI', sans-serif",
  },
  card: {
    background: '#FFFFFF',
    borderRadius: 12,
    padding: '40px 36px',
    width: '100%',
    maxWidth: 400,
    boxShadow: '0 4px 24px rgba(0,0,0,0.10)',
  },
  header: {
    textAlign: 'center',
    marginBottom: 32,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 12,
    background: '#1A6B5A',
    color: '#fff',
    fontSize: 20,
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px',
  },
  titulo: {
    margin: 0,
    fontSize: 22,
    fontWeight: 700,
    color: '#1C1C1C',
  },
  subtitulo: {
    margin: '4px 0 0',
    fontSize: 13,
    color: '#5A6A74',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  campo: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: '#36454F',
  },
  input: {
    padding: '10px 14px',
    border: '1.5px solid #D8DDE0',
    borderRadius: 8,
    fontSize: 14,
    color: '#1C1C1C',
    outline: 'none',
    transition: 'border-color 0.2s',
  },
  alerta: {
    padding: '12px 14px',
    borderRadius: 8,
    border: '1px solid',
    fontSize: 13,
    lineHeight: 1.5,
  },
  boton: {
    padding: '12px',
    background: '#1A6B5A',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: 4,
    transition: 'background 0.2s',
  },
  pie: {
    textAlign: 'center',
    marginTop: 24,
    fontSize: 11,
    color: '#9CA3AF',
  },
};

