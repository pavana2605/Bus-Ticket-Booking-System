const express = require('express');
const { getAllBuses, getBusById } = require('../controllers/busController');

const router = express.Router();

// Base path mounted in server.js: /api/buses
router.get('/', getAllBuses);
router.get('/:busId', getBusById);

module.exports = router;
