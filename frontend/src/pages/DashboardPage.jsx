import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const BADGE_COLOR = {
  'Consultor Interno': { bg: '#EDF7F4', color: '#1A6B5A' },
  'Equipo de QA':      { bg: '#EEF2FF', color: '#2D3E8C' },
  'Dirección':         { bg: '#F3F4F6', color: '#1C1C1C' },
  'Cliente Externo':   { bg: '#F0F9FF', color: '#0369A1' },
};

const MENUS_POR_ROL = {
  'Consultor Interno': ['📁 Mis Proyectos', '📤 Cargar Evidencia', '📅 Hitos'],
  'Equipo de QA':      ['📁 Proyectos', '🔍 Revisar Evidencias', '📊 Reportes', '📅 Hitos'],
  'Dirección':         ['📁 Todos los Proyectos', '✅ Aprobar Releases', '📊 Reportes Ejecutivos', '👥 Usuarios', '📅 Hitos'],
  'Cliente Externo':   ['📁 Proyectos', '📅 Estado de Hitos'],
};

export default function DashboardPage() {
  const { usuario, logout, tienePermiso } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  if (!usuario) return null;

  const badge = BADGE_COLOR[usuario.rol] || { bg: '#F3F4F6', color: '#1C1C1C' };
  const menu = MENUS_POR_ROL[usuario.rol] || [];

  return (
    <div style={styles.page}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <div style={styles.logo}>ET</div>
          <span style={styles.logoText}>EliteTrack QP</span>
        </div>

        <nav style={styles.nav}>
          {menu.map((item) => (
            <button key={item} style={styles.navItem}>{item}</button>
          ))}
        </nav>

        <button onClick={handleLogout} style={styles.logoutBtn}>
          🚪 Cerrar sesión
        </button>
      </aside>

      {/* Main */}
      <main style={styles.main}>
        {/* Top bar */}
        <div style={styles.topBar}>
          <div>
            <h2 style={styles.titulo}>Bienvenido, {usuario.nombre}</h2>
            <p style={styles.subtitulo}>Panel de Control — EliteTrack QP</p>
          </div>
          <div style={{ ...styles.badge, background: badge.bg, color: badge.color }}>
            {usuario.rol}
          </div>
        </div>

        {/* Cards de acceso rápido */}
        <div style={styles.grid}>
          {tienePermiso('proyectos:leer') && (
            <div style={styles.card}>
              <div style={styles.cardIcon}>📁</div>
              <h3 style={styles.cardTitulo}>Proyectos</h3>
              <p style={styles.cardDesc}>Visualizá el estado de todos tus proyectos activos.</p>
            </div>
          )}

          {tienePermiso('evidencias:subir') && (
            <div style={styles.card}>
              <div style={styles.cardIcon}>📤</div>
              <h3 style={styles.cardTitulo}>Cargar Evidencia</h3>
              <p style={styles.cardDesc}>Subí documentación de respaldo para un hito. Máximo 20 MB.</p>
            </div>
          )}

          {tienePermiso('evidencias:revisar') && (
            <div style={styles.card}>
              <div style={styles.cardIcon}>🔍</div>
              <h3 style={styles.cardTitulo}>Revisar Evidencias</h3>
              <p style={styles.cardDesc}>Validá y aprobá las evidencias subidas por los consultores.</p>
            </div>
          )}

          {tienePermiso('reportes:leer') && (
            <div style={styles.card}>
              <div style={styles.cardIcon}>📊</div>
              <h3 style={styles.cardTitulo}>Reportes</h3>
              <p style={styles.cardDesc}>Accedé a los reportes de calidad y estado del sistema.</p>
            </div>
          )}

          {tienePermiso('admin:leer') && (
            <div style={{ ...styles.card, borderColor: '#1C1C1C' }}>
              <div style={styles.cardIcon}>👥</div>
              <h3 style={styles.cardTitulo}>Administración</h3>
              <p style={styles.cardDesc}>Gestión de usuarios, roles y configuración del sistema.</p>
            </div>
          )}
        </div>

        {/* Info de sesión */}
        <div style={styles.sessionInfo}>
          <span>⏱ Sesión activa · expira en 15 minutos de inactividad (RNF02)</span>
          <span style={{ color: '#9CA3AF' }}>{usuario.email}</span>
        </div>
      </main>
    </div>
  );
}

const styles = {
  page: { display: 'flex', minHeight: '100vh', fontFamily: "'Segoe UI', sans-serif", background: '#F5F6F7' },
  sidebar: { width: 240, background: '#1C1C1C', display: 'flex', flexDirection: 'column', padding: '24px 0' },
  sidebarHeader: { display: 'flex', alignItems: 'center', gap: 10, padding: '0 20px 24px', borderBottom: '1px solid #333' },
  logo: { width: 36, height: 36, borderRadius: 8, background: '#1A6B5A', color: '#fff', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontWeight: 600, fontSize: 15 },
  nav: { flex: 1, padding: '16px 0', display: 'flex', flexDirection: 'column' },
  navItem: { background: 'none', border: 'none', color: '#C8D0D8', textAlign: 'left', padding: '10px 20px', cursor: 'pointer', fontSize: 14, transition: 'background 0.15s' },
  logoutBtn: { background: 'none', border: '1px solid #333', color: '#9CA3AF', margin: '0 16px', padding: '10px', borderRadius: 8, cursor: 'pointer', fontSize: 13 },
  main: { flex: 1, padding: '32px 40px', overflowY: 'auto' },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 },
  titulo: { margin: 0, fontSize: 24, fontWeight: 700, color: '#1C1C1C' },
  subtitulo: { margin: '4px 0 0', fontSize: 13, color: '#5A6A74' },
  badge: { padding: '6px 14px', borderRadius: 20, fontSize: 13, fontWeight: 600 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16, marginBottom: 32 },
  card: { background: '#fff', borderRadius: 12, padding: '24px 20px', border: '1px solid #E8ECEE', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', cursor: 'pointer' },
  cardIcon: { fontSize: 28, marginBottom: 12 },
  cardTitulo: { margin: '0 0 8px', fontSize: 15, fontWeight: 700, color: '#1C1C1C' },
  cardDesc: { margin: 0, fontSize: 12, color: '#5A6A74', lineHeight: 1.5 },
  sessionInfo: { display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#5A6A74', padding: '12px 16px', background: '#fff', borderRadius: 8, border: '1px solid #E8ECEE' },
};

