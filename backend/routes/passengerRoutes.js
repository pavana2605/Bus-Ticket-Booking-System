const express = require('express');
const {
  createPassenger,
  getAllPassengers,
  getPassengerById,
  updatePassenger,
} = require('../controllers/passengerController');

const router = express.Router();

// Base path mounted in server.js: /api/passengers
router.post('/', createPassenger);
router.get('/', getAllPassengers);
router.get('/:passengerId', getPassengerById);
router.patch('/:passengerId', updatePassenger);

module.exports = router;