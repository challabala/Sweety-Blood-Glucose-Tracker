const assert = require('node:assert/strict');
const { describe, it } = require('node:test');
const request = require('supertest');

process.env.NODE_ENV = 'development';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.DATABASE_URL = 'postgresql://USER:PASSWORD@localhost:5432/sweety_test';
process.env.DIRECT_URL = process.env.DATABASE_URL;
process.env.JWT_SECRET = 'test_only_cors_secret_for_sweety';

const app = require('../src/app');

describe('Local API CORS', () => {
  it('serves health checks without an Origin header', async () => {
    const response = await request(app).get('/api/health');

    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'ok');
  });

  it('allows local credentialed preflight requests before authentication', async () => {
    const response = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,authorization');

    assert.equal(response.status, 204);
    assert.equal(response.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(response.headers['access-control-allow-credentials'], 'true');
    assert.match(response.headers['access-control-allow-headers'], /content-type/i);
    assert.match(response.headers['access-control-allow-headers'], /authorization/i);
    for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
      assert.match(response.headers['access-control-allow-methods'], new RegExp(method));
    }
  });

  it('does not grant CORS access to an unconfigured origin', async () => {
    const response = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'https://untrusted.example')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');

    assert.equal(response.status, 204);
    assert.equal(response.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.notEqual(
      response.headers['access-control-allow-origin'],
      'https://untrusted.example'
    );
  });
});
