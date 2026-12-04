const env = require('../config/env');

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getCookieOptions() {
  const isProduction = env.nodeEnv === 'production';

  return {
    httpOnly: true,
    sameSite: isProduction ? 'none' : 'lax',
    secure: isProduction,
    maxAge: SEVEN_DAYS_MS,
    path: '/',
  };
}

function setAuthCookie(res, token) {
  res.cookie(env.cookieName, token, getCookieOptions());
}

function clearAuthCookie(res) {
  const { maxAge: _maxAge, ...options } = getCookieOptions();
  res.clearCookie(env.cookieName, options);
}

module.exports = {
  setAuthCookie,
  clearAuthCookie,
};
