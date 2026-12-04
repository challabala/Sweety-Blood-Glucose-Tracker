const express = require('express');
const { register, login, getMe } = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

// POST /api/auth/register - Register a new user account
router.post('/register', register);

// POST /api/auth/login - Authenticate user and set HTTP-only JWT cookie
router.post('/login', login);

// GET /api/auth/me - Return the authenticated user's profile
router.get('/me', requireAuth, getMe);

module.exports = router;
