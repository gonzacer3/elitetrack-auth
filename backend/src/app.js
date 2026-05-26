const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const sequelize = require('./config/database');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');

const app = express();

// ── Middlewares globales ──
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());

// Rate limit global (protección DDoS básica)
app.use(rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100,
  message: { error: 'Demasiadas solicitudes. Intentá más tarde.' },
}));

// Rate limit específico para login (más estricto)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Demasiados intentos de login. Esperá 15 minutos.' },
});

// ── Rutas ──
app.use('/api/auth', loginLimiter, authRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', proyecto: 'EliteTrack QP', modulo: 'Auth/RBAC' });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado.' });
});

// Error handler global
app.use((err, req, res, next) => {
  console.error('[ERROR]', err);
  res.status(500).json({ error: 'Error interno del servidor.' });
});

// ── Inicialización ──
const PORT = process.env.PORT || 3001;

const iniciar = async () => {
  try {
    await sequelize.authenticate();
    console.log('✓ Base de datos conectada.');
    await sequelize.sync({ alter: true });
    console.log('✓ Modelos sincronizados.');

    // Seed: crear usuario admin si no existe
    const { User, ROLES } = require('./models/User');
    const existe = await User.findOne({ where: { email: 'admin@elitetrack.com' } });
    if (!existe) {
      await User.create({
        nombre: 'Admin',
        email: 'admin@elitetrack.com',
        password_hash: 'Admin1234!',
        rol: ROLES.DIRECCION,
      });
      console.log('✓ Usuario admin creado: admin@elitetrack.com / Admin1234!');
    }

    app.listen(PORT, () => {
      console.log(`✓ EliteTrack QP API corriendo en http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('✗ Error al iniciar:', err);
    process.exit(1);
  }
};

iniciar();

module.exports = app; // export para tests
