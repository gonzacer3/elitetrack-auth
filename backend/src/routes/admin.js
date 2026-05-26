const express = require('express');
const router = express.Router();
const { verificarToken, soloRoles, requierePermiso } = require('../middleware/auth');
const { User, ROLES } = require('../models/User');

// Todos los endpoints de admin requieren token válido
router.use(verificarToken);

// GET /api/admin/usuarios — solo Dirección (CP-SEC03)
router.get('/usuarios', soloRoles(ROLES.DIRECCION), async (req, res) => {
  try {
    const usuarios = await User.findAll({
      attributes: ['id', 'nombre', 'email', 'rol', 'activo', 'createdAt'],
    });
    res.json({ usuarios });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener usuarios.' });
  }
});

// GET /api/admin/projects — solo Dirección (CP-SEC03)
router.get('/projects', soloRoles(ROLES.DIRECCION), async (req, res) => {
  // Placeholder: retorna estructura esperada
  res.json({ proyectos: [], mensaje: 'Endpoint de proyectos — solo Dirección.' });
});

// GET /api/qa/reportes — solo QA y Dirección
router.get('/reportes', soloRoles(ROLES.QA, ROLES.DIRECCION), (req, res) => {
  res.json({ reportes: [], mensaje: 'Endpoint de reportes QA.' });
});

module.exports = router;
