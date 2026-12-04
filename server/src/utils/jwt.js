const jwt = require('jsonwebtoken');
const env = require('../config/env');

const JWT_ALGORITHM = 'HS256';

function getJwtSecret() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured in environment variables.');
  }
  return env.jwtSecret;
}

function signToken(payload) {
  return jwt.sign(payload, getJwtSecret(), {
    algorithm: JWT_ALGORITHM,
    expiresIn: env.jwtExpiresIn,
  });
}

function verifyToken(token) {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: [JWT_ALGORITHM],
  });
}

module.exports = {
  signToken,
  verifyToken,
};
