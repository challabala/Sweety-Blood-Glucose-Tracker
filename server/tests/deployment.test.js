const assert = require('node:assert/strict');
const { describe, it } = require('node:test');
const request = require('supertest');

process.env.NODE_ENV = 'production';
process.env.CLIENT_URL = 'https://sweety-blood-glucose-tracker-three.vercel.app';
process.env.DATABASE_URL = 'postgresql://USER:PASSWORD@localhost:5432/sweety_test';
process.env.DIRECT_URL = process.env.DATABASE_URL;
process.env.JWT_SECRET = 'test_only_deployment_secret_for_sweety';

const app = require('../src/app');
const { setAuthCookie } = require('../src/utils/authCookie');

describe('Production deployment configuration', () => {
  it('serves health checks without an Origin header', async () => {
    const response = await request(app).get('/api/health');

    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'ok');
  });

  it('allows credentialed preflight requests from the configured frontend', async () => {
    const response = await request(app)
      .options('/api/auth/login')
      .set('Origin', process.env.CLIENT_URL)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,authorization');

    assert.equal(response.status, 204);
    assert.equal(response.headers['access-control-allow-origin'], process.env.CLIENT_URL);
    assert.equal(response.headers['access-control-allow-credentials'], 'true');
    assert.match(response.headers['access-control-allow-headers'], /content-type/i);
    assert.match(response.headers['access-control-allow-headers'], /authorization/i);
    for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
      assert.match(response.headers['access-control-allow-methods'], new RegExp(method));
    }
  });

  it('rejects requests from an unconfigured origin', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted.example');

    assert.equal(response.status, 403);
    assert.equal(response.headers['access-control-allow-origin'], undefined);
  });

  it('does not allow localhost as a production origin', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');

    assert.equal(response.status, 403);
  });

  it('sets secure cross-site production cookie attributes', () => {
    let cookieOptions;
    setAuthCookie(
      { cookie: (_name, _token, options) => { cookieOptions = options; } },
      'test-token'
    );

    assert.equal(cookieOptions.httpOnly, true);
    assert.equal(cookieOptions.secure, true);
    assert.equal(cookieOptions.sameSite, 'none');
    assert.equal(cookieOptions.path, '/');
  });
});
