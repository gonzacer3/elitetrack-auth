const request = require('supertest');
const app = require('../src/app');
const sequelize = require('../src/config/database');
const { User, ROLES } = require('../src/models/User');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// ── Setup / Teardown ──
beforeAll(async () => {
  await sequelize.sync({ force: true });
  // Crear usuarios de prueba
  await User.create({ nombre: 'Consultor Test', email: 'consultor@test.com', password_hash: 'Pass1234!', rol: ROLES.CONSULTOR });
  await User.create({ nombre: 'Direccion Test', email: 'dir@test.com',       password_hash: 'Pass1234!', rol: ROLES.DIRECCION });
  await User.create({ nombre: 'Cliente Test',   email: 'cliente@test.com',   password_hash: 'Pass1234!', rol: ROLES.CLIENTE });
});

afterAll(async () => {
  await sequelize.close();
});

// ════════════════════════════════
// CP-SEC01: Cifrado de contraseña
// ════════════════════════════════
describe('CP-SEC01 — Cifrado de contraseña con bcrypt', () => {
  test('La password almacenada es un hash bcrypt válido ($2b$)', async () => {
    const user = await User.findOne({ where: { email: 'consultor@test.com' } });
    expect(user.password_hash).toMatch(/^\$2b\$/);
  });

  test('La password almacenada NO es texto plano', async () => {
    const user = await User.findOne({ where: { email: 'consultor@test.com' } });
    expect(user.password_hash).not.toBe('Pass1234!');
  });

  test('verificarPassword retorna true con la password correcta', async () => {
    const user = await User.findOne({ where: { email: 'consultor@test.com' } });
    const resultado = await user.verificarPassword('Pass1234!');
    expect(resultado).toBe(true);
  });

  test('verificarPassword retorna false con password incorrecta', async () => {
    const user = await User.findOne({ where: { email: 'consultor@test.com' } });
    const resultado = await user.verificarPassword('Incorrecta');
    expect(resultado).toBe(false);
  });
});

// ════════════════════════════════
// CP-SEC02: Token JWT con rol y expiración
// ════════════════════════════════
describe('CP-SEC02 — Token JWT con rol y expiración ≤ 15 min', () => {
  let token;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'consultor@test.com', password: 'Pass1234!' });
    token = res.body.token;
  });

  test('El login retorna HTTP 200 y un token', async () => {
    expect(token).toBeDefined();
  });

  test('El JWT contiene el campo "rol"', () => {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'elitetrack_secret_change_in_production');
    expect(decoded.rol).toBe(ROLES.CONSULTOR);
  });

  test('El JWT tiene expiración configurada (exp)', () => {
    const decoded = jwt.decode(token);
    expect(decoded.exp).toBeDefined();
  });

  test('La expiración es ≤ 15 minutos desde ahora', () => {
    const decoded = jwt.decode(token);
    const ahora = Math.floor(Date.now() / 1000);
    const diffMinutos = (decoded.exp - ahora) / 60;
    expect(diffMinutos).toBeLessThanOrEqual(15);
    expect(diffMinutos).toBeGreaterThan(0);
  });
});

// ════════════════════════════════
// CP-SEC03: Acceso denegado por rol insuficiente
// ════════════════════════════════
describe('CP-SEC03 — Acceso denegado por rol insuficiente', () => {
  let tokenCliente;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'cliente@test.com', password: 'Pass1234!' });
    tokenCliente = res.body.token;
  });

  test('Cliente Externo recibe HTTP 403 al acceder a /api/admin/projects', async () => {
    const res = await request(app)
      .get('/api/admin/projects')
      .set('Authorization', `Bearer ${tokenCliente}`);
    expect(res.status).toBe(403);
  });

  test('Cliente Externo recibe HTTP 403 al acceder a /api/admin/usuarios', async () => {
    const res = await request(app)
      .get('/api/admin/usuarios')
      .set('Authorization', `Bearer ${tokenCliente}`);
    expect(res.status).toBe(403);
  });

  test('Dirección puede acceder a /api/admin/projects (HTTP 200)', async () => {
    const resLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'dir@test.com', password: 'Pass1234!' });
    const tokenDir = resLogin.body.token;

    const res = await request(app)
      .get('/api/admin/projects')
      .set('Authorization', `Bearer ${tokenDir}`);
    expect(res.status).toBe(200);
  });

  test('Sin token recibe HTTP 401', async () => {
    const res = await request(app).get('/api/admin/projects');
    expect(res.status).toBe(401);
  });
});

// ════════════════════════════════
// CP-SEC04: Bloqueo tras 5 intentos fallidos
// ════════════════════════════════
describe('CP-SEC04 — Bloqueo de cuenta tras 5 intentos fallidos', () => {
  const emailBloqueo = 'bloqueo@test.com';

  beforeAll(async () => {
    await User.create({ nombre: 'Usuario Bloqueo', email: emailBloqueo, password_hash: 'Pass1234!', rol: ROLES.CONSULTOR });
  });

  test('Después de 5 intentos fallidos el 6to devuelve HTTP 423', async () => {
    // 5 intentos fallidos
    for (let i = 0; i < 5; i++) {
      await request(app)
        .post('/api/auth/login')
        .send({ email: emailBloqueo, password: 'Incorrecta' });
    }
    // 6to intento → cuenta bloqueada
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: emailBloqueo, password: 'Incorrecta' });

    expect(res.status).toBe(423);
    expect(res.body.error).toMatch(/bloqueada/i);
  });

  test('Incluso con password correcta, cuenta bloqueada retorna HTTP 423', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: emailBloqueo, password: 'Pass1234!' });
    expect(res.status).toBe(423);
  });
});

// ════════════════════════════════
// CP-SEC05: Token JWT expirado
// ════════════════════════════════
describe('CP-SEC05 — Token JWT expirado retorna HTTP 401', () => {
  test('Token expirado recibe HTTP 401', async () => {
    // Generar token que ya expiró (exp en el pasado)
    const tokenExpirado = jwt.sign(
      { id: 999, rol: ROLES.CONSULTOR, email: 'exp@test.com' },
      process.env.JWT_SECRET || 'elitetrack_secret_change_in_production',
      { expiresIn: '0s' }
    );

    // Esperar un tick para que expire
    await new Promise((r) => setTimeout(r, 100));

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenExpirado}`);

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/expirad/i);
  });
});

// ════════════════════════════════
// CP-SEC06: Desbloqueo automático de cuenta
// ════════════════════════════════
describe('CP-SEC06 — Desbloqueo automático tras expiración', () => {
  test('Cuenta con bloqueado_hasta en el pasado puede iniciar sesión', async () => {
    // Crear usuario con bloqueo ya expirado
    const emailDesbloqueado = 'desbloqueado@test.com';
    await User.create({
      nombre: 'Usuario Desbloqueado',
      email: emailDesbloqueado,
      password_hash: 'Pass1234!',
      rol: ROLES.CONSULTOR,
      intentos_fallidos: 5,
      bloqueado_hasta: new Date(Date.now() - 1000), // 1 segundo en el pasado
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: emailDesbloqueado, password: 'Pass1234!' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });
});

// ════════════════════════════════
// Tests adicionales de flujo
// ════════════════════════════════
describe('Flujos generales de Auth', () => {
  test('Login con email inexistente retorna 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'noexiste@test.com', password: '1234' });
    expect(res.status).toBe(401);
  });

  test('Login sin body retorna 400', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });

  test('GET /api/auth/me con token válido retorna datos del usuario', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'consultor@test.com', password: 'Pass1234!' });
    const token = loginRes.body.token;

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.usuario.email).toBe('consultor@test.com');
    expect(res.body.usuario.rol).toBe(ROLES.CONSULTOR);
  });

  test('Health check retorna 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
