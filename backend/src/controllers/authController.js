const jwt = require('jsonwebtoken');
const { User } = require('../models/User');
require('dotenv').config();

const MAX_INTENTOS = parseInt(process.env.LOGIN_MAX_ATTEMPTS) || 5;
const BLOQUEO_MINUTOS = parseInt(process.env.LOGIN_BLOCK_MINUTES) || 15;

// POST /api/auth/login — Caso de Uso A
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email y contraseña son requeridos.' });
  }

  try {
    const user = await User.findOne({ where: { email, activo: true } });

    // Usuario no existe → misma respuesta genérica (no revelar si existe)
    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    // CP-SEC04: cuenta bloqueada
    if (user.estaBloqueado()) {
      const minutosRestantes = Math.ceil(
        (new Date(user.bloqueado_hasta) - new Date()) / 60000
      );
      return res.status(423).json({
        error: 'Cuenta bloqueada.',
        detalle: `Intentá nuevamente en ${minutosRestantes} minuto(s).`,
      });
    }

    // CP-SEC01: verificar password contra hash bcrypt
    const passwordValida = await user.verificarPassword(password);

    if (!passwordValida) {
      // Incrementar contador de intentos fallidos
      const nuevosIntentos = user.intentos_fallidos + 1;

      if (nuevosIntentos >= MAX_INTENTOS) {
        // Bloquear cuenta por 15 minutos (CP-SEC04 / CP-SEC06)
        const bloqueadoHasta = new Date(Date.now() + BLOQUEO_MINUTOS * 60 * 1000);
        await user.update({ intentos_fallidos: nuevosIntentos, bloqueado_hasta: bloqueadoHasta });
        return res.status(423).json({
          error: 'Cuenta bloqueada.',
          detalle: `Superaste ${MAX_INTENTOS} intentos fallidos. Intentá en ${BLOQUEO_MINUTOS} minutos.`,
        });
      }

      await user.update({ intentos_fallidos: nuevosIntentos });
      const intentosRestantes = MAX_INTENTOS - nuevosIntentos;
      return res.status(401).json({
        error: 'Credenciales inválidas.',
        detalle: `Te quedan ${intentosRestantes} intento(s) antes del bloqueo.`,
      });
    }

    // Login exitoso: resetear intentos fallidos y desbloquear (CP-SEC06)
    await user.update({ intentos_fallidos: 0, bloqueado_hasta: null });

    // CP-SEC02: emitir JWT con rol y expiración de 15 minutos (RNF02)
    const token = jwt.sign(
      { id: user.id, rol: user.rol, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
    );

    return res.status(200).json({
      mensaje: 'Login exitoso.',
      token,
      usuario: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
      },
    });
  } catch (err) {
    console.error('[AUTH] Error en login:', err);
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

// GET /api/auth/me — Perfil del usuario autenticado
const me = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'nombre', 'email', 'rol', 'createdAt'],
    });

    if (!user) return res.status(404).json({ error: 'Usuario no encontrado.' });

    return res.json({ usuario: user });
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

// POST /api/auth/logout — invalida el token en cliente (stateless JWT)
const logout = (req, res) => {
  // Con JWT stateless el cliente descarta el token.
  // En producción: agregar token a una blacklist Redis.
  return res.json({ mensaje: 'Sesión cerrada correctamente.' });
};

module.exports = { login, me, logout };
