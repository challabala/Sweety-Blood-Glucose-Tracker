const assert = require('node:assert/strict');
const { it } = require('node:test');

process.env.NODE_ENV = 'production';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.JWT_SECRET = 'test_only_auth_cookie_secret_for_sweety';

const { setAuthCookie } = require('../src/utils/authCookie');

it('sets secure HTTP-only cookie attributes in production mode', () => {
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
