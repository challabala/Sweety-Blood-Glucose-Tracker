const { describe, it, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const request = require('supertest');

// Ensure deterministic test JWT configuration before loading app modules
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_only_jwt_secret_key_for_sweety';
process.env.NODE_ENV = 'test';

const app = require('../src/app');
const prisma = require('../src/config/prisma');

// In-memory store backing prisma.user methods for fast, isolated auth integration tests
const usersById = new Map();
const originalUserDelegate = prisma.user;

function applySelect(record, select) {
  if (!select) return { ...record };
  const result = {};
  for (const [key, enabled] of Object.entries(select)) {
    if (enabled && key in record) {
      result[key] = record[key];
    }
  }
  return result;
}

prisma.user = {
  async findUnique({ where, select }) {
    for (const user of usersById.values()) {
      if (where.id && user.id === where.id) {
        return applySelect(user, select);
      }
      if (where.email && user.email === where.email) {
        return applySelect(user, select);
      }
    }
    return null;
  },

  async create({ data, select }) {
    for (const existing of usersById.values()) {
      if (existing.email === data.email) {
        const err = new Error('Unique constraint failed on the fields: (`email`)');
        err.code = 'P2002';
        throw err;
      }
    }

    const created = {
      id: crypto.randomUUID(),
      name: data.name,
      email: data.email,
      password: data.password,
      createdAt: new Date(),
    };
    usersById.set(created.id, created);
    return applySelect(created, select);
  },
};

after(async () => {
  prisma.user = originalUserDelegate;
  await prisma.$disconnect();
});

beforeEach(() => {
  usersById.clear();
});

describe('Auth API (/api/auth)', () => {
  describe('POST /api/auth/register', () => {
    it('validates missing or invalid fields', async () => {
      const missingName = await request(app).post('/api/auth/register').send({
        name: '   ',
        email: 'alice@example.com',
        password: 'password123',
      });
      assert.equal(missingName.status, 400);

      const invalidEmail = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'not-an-email',
        password: 'password123',
      });
      assert.equal(invalidEmail.status, 400);

      const shortPassword = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: '123',
      });
      assert.equal(shortPassword.status, 400);
    });

    it('registers a user, normalizes email, hashes password, and sets HTTP-only cookie', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '  Alice Smith  ',
        email: '  Alice.Smith@Example.COM ',
        password: 'SecretPassword123',
      });

      assert.equal(res.status, 201);
      assert.equal(res.body.user.name, 'Alice Smith');
      assert.equal(res.body.user.email, 'alice.smith@example.com');
      assert.equal(res.body.user.password, undefined);

      const setCookieHeader = res.headers['set-cookie'];
      assert.ok(Array.isArray(setCookieHeader) && setCookieHeader.length > 0);
      assert.match(setCookieHeader[0], /sweety_token=/);
      assert.match(setCookieHeader[0], /HttpOnly/i);

      // Stored password must be a bcrypt hash, never plain text
      const storedUser = usersById.get(res.body.user.id);
      assert.ok(storedUser);
      assert.notEqual(storedUser.password, 'SecretPassword123');
      assert.match(storedUser.password, /^\$2[aby]\$/);
    });

    it('rejects duplicate email registration regardless of casing', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      });

      const duplicate = await request(app).post('/api/auth/register').send({
        name: 'Alice Duplicate',
        email: 'ALICE@example.com',
        password: 'password456',
      });

      assert.equal(duplicate.status, 409);
      assert.match(duplicate.body.error, /already exists/i);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'StrongPassword99',
      });
    });

    it('rejects missing credentials with 400', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
      });
      assert.equal(res.status, 400);
    });

    it('rejects unknown email or wrong password with 401', async () => {
      const wrongEmail = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'StrongPassword99',
      });
      assert.equal(wrongEmail.status, 401);

      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword',
      });
      assert.equal(wrongPass.status, 401);
    });

    it('logs in valid user, sets HTTP-only JWT cookie, and hides password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: '  BOB@Example.com ',
        password: 'StrongPassword99',
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.user.email, 'bob@example.com');
      assert.equal(res.body.user.password, undefined);

      const setCookieHeader = res.headers['set-cookie'];
      assert.ok(Array.isArray(setCookieHeader) && setCookieHeader.length > 0);
      assert.match(setCookieHeader[0], /sweety_token=/);
      assert.match(setCookieHeader[0], /HttpOnly/i);
    });
  });

  describe('GET /api/auth/me', () => {
    it('rejects unauthenticated or tampered requests with 401', async () => {
      const unauth = await request(app).get('/api/auth/me');
      assert.equal(unauth.status, 401);

      const tampered = await request(app)
        .get('/api/auth/me')
        .set('Cookie', ['sweety_token=invalid.jwt.token']);
      assert.equal(tampered.status, 401);
    });

    it('returns authenticated user profile from JWT cookie and ignores spoofed userId', async () => {
      const agent = request.agent(app);

      const registerRes = await agent.post('/api/auth/register').send({
        name: 'Carol',
        email: 'carol@example.com',
        password: 'CarolPassword1',
      });
      assert.equal(registerRes.status, 201);

      const meRes = await agent.get('/api/auth/me?userId=00000000-0000-0000-0000-000000000000');
      assert.equal(meRes.status, 200);
      assert.equal(meRes.body.user.id, registerRes.body.user.id);
      assert.equal(meRes.body.user.email, 'carol@example.com');
      assert.equal(meRes.body.user.password, undefined);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('clears the HTTP-only auth cookie and ends session', async () => {
      const agent = request.agent(app);

      await agent.post('/api/auth/register').send({
        name: 'Dave',
        email: 'dave@example.com',
        password: 'DavePassword1',
      });

      const logoutRes = await agent.post('/api/auth/logout');
      assert.equal(logoutRes.status, 200);

      const meAfterLogout = await agent.get('/api/auth/me');
      assert.equal(meAfterLogout.status, 401);
    });
  });
});
