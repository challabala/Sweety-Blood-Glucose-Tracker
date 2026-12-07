const express = require('express');
const { getReports, getMonthlyTrend } = require('../controllers/report.controller');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

// All report endpoints require an authenticated user from JWT middleware
router.use(requireAuth);

// GET /api/reports?date=YYYY-MM-DD
router.get('/', getReports);
router.get('/monthly-trend', getMonthlyTrend);

module.exports = router;
