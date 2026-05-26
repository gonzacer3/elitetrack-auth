const jwt = require('jsonwebtoken');
const { PERMISOS } = require('../models/User');
require('dotenv').config();

// Middleware: verifica que el token JWT sea válido (CP-SEC02, CP-SEC05)
const verificarToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token no provisto.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    // CP-SEC05: si el token expiró, jwt.verify lanza TokenExpiredError
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, rol, email, iat, exp }
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Sesión expirada. Por favor, iniciá sesión nuevamente.' });
    }
    return res.status(401).json({ error: 'Token inválido.' });
  }
};

// Middleware: verifica que el rol tenga el permiso requerido (CP-SEC03)
const requierePermiso = (permiso) => (req, res, next) => {
  const permisosDelRol = PERMISOS[req.user?.rol] || [];

  if (!permisosDelRol.includes(permiso)) {
    return res.status(403).json({
      error: 'Acceso denegado.',
      detalle: `El rol "${req.user?.rol}" no tiene permiso para "${permiso}".`,
    });
  }

  next();
};

// Middleware: permite solo roles específicos
const soloRoles = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.rol)) {
    return res.status(403).json({
      error: 'Acceso denegado.',
      detalle: `Esta acción requiere uno de los siguientes roles: ${roles.join(', ')}.`,
    });
  }
  next();
};

module.exports = { verificarToken, requierePermiso, soloRoles };
