const express = require('express');
const { getSchedules } = require('../controllers/busController');

const router = express.Router();

// Base path mounted in server.js: /api/schedules
router.get('/', getSchedules);

module.exports = router;
