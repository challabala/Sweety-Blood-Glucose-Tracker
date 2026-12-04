const express = require('express');
const {
  createReading,
  getReadings,
  getReadingById,
  updateReading,
  deleteReading,
} = require('../controllers/reading.controller');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

// All reading routes require an authenticated user from JWT middleware
router.use(requireAuth);

router.post('/', createReading);
router.get('/', getReadings);
router.get('/:id', getReadingById);
router.put('/:id', updateReading);
router.delete('/:id', deleteReading);

module.exports = router;
