const prisma = require('../config/prisma');
const env = require('../config/env');
const { verifyToken } = require('../utils/jwt');

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
};

function extractTokenFromRequest(req) {
  const cookieToken = req.cookies?.[env.cookieName];
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
}

async function requireAuth(req, res, next) {
  try {
    const token = extractTokenFromRequest(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const payload = verifyToken(token);
    if (!payload || !payload.userId) {
      return res.status(401).json({ error: 'Invalid authentication token' });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: SAFE_USER_SELECT,
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid authentication token' });
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired authentication token' });
    }
    return next(err);
  }
}

module.exports = {
  requireAuth,
  SAFE_USER_SELECT,
};
