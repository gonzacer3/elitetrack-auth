const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const sequelize = require('../config/database');

// Roles definidos en RF01
const ROLES = {
  CONSULTOR: 'Consultor Interno',
  QA: 'Equipo de QA',
  DIRECCION: 'Dirección',
  CLIENTE: 'Cliente Externo',
};

// Permisos por rol (RBAC)
const PERMISOS = {
  [ROLES.CONSULTOR]: ['evidencias:leer', 'evidencias:subir', 'hitos:leer', 'proyectos:leer'],
  [ROLES.QA]:        ['evidencias:leer', 'evidencias:revisar', 'hitos:leer', 'proyectos:leer', 'reportes:leer'],
  [ROLES.DIRECCION]: ['evidencias:leer', 'hitos:leer', 'hitos:aprobar', 'proyectos:leer', 'proyectos:aprobar', 'reportes:leer', 'admin:leer'],
  [ROLES.CLIENTE]:   ['proyectos:leer', 'hitos:leer'],
};

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  nombre: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: { isEmail: true },
  },
  // CP-SEC01: se almacena hash bcrypt, nunca texto plano
  password_hash: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  rol: {
    type: DataTypes.ENUM(...Object.values(ROLES)),
    allowNull: false,
    defaultValue: ROLES.CONSULTOR,
  },
  // CP-SEC04: control de intentos fallidos
  intentos_fallidos: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  bloqueado_hasta: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  activo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'usuarios',
  timestamps: true,
});

// Hashear password antes de crear/actualizar (CP-SEC01)
User.beforeCreate(async (user) => {
  user.password_hash = await bcrypt.hash(user.password_hash, 10);
});

User.beforeUpdate(async (user) => {
  if (user.changed('password_hash')) {
    user.password_hash = await bcrypt.hash(user.password_hash, 10);
  }
});

// Métodos de instancia
User.prototype.verificarPassword = function (password) {
  return bcrypt.compare(password, this.password_hash);
};

User.prototype.estaBloqueado = function () {
  if (!this.bloqueado_hasta) return false;
  return new Date() < new Date(this.bloqueado_hasta);
};

User.prototype.tienePermiso = function (permiso) {
  return PERMISOS[this.rol]?.includes(permiso) ?? false;
};

module.exports = { User, ROLES, PERMISOS };
