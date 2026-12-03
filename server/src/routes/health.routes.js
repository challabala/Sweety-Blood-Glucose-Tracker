const express = require('express');

const router = express.Router();

// GET /api/health - Verifies the backend server is up and responding
router.get('/', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'sweety-glucose-tracker-api',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
