const express = require('express');
const { register, login, getMe, logout } = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

// POST /api/auth/register - Register a new user account
router.post('/register', register);

// POST /api/auth/login - Authenticate user and set HTTP-only JWT cookie
router.post('/login', login);

// POST /api/auth/logout - Clear the HTTP-only JWT cookie
router.post('/logout', logout);

// GET /api/auth/me - Return the authenticated user's profile
router.get('/me', requireAuth, getMe);

module.exports = router;
