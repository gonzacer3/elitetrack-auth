const express = require('express');
const router = express.Router();
const { login, me, logout } = require('../controllers/authController');
const { verificarToken } = require('../middleware/auth');

// POST /api/auth/login
router.post('/login', login);

// GET /api/auth/me — requiere token válido
router.get('/me', verificarToken, me);

// POST /api/auth/logout
router.post('/logout', verificarToken, logout);

module.exports = router;
