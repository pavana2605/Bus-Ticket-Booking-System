const express = require('express');
const {
  createBooking,
  getBookedSeatsForTrip,
  getBookingById,
  getBookingsByPassenger,
  cancelBooking,
} = require('../controllers/bookingController');

const router = express.Router();

// Base path mounted in server.js: /api/bookings

// IMPORTANT: Specific routes MUST come before "/:bookingId"
// Otherwise Express treats "booked-seats" as a bookingId!
router.get('/booked-seats', getBookedSeatsForTrip);
router.get('/passenger/:passengerId', getBookingsByPassenger);

router.post('/', createBooking);
router.get('/:bookingId', getBookingById);
router.patch('/:bookingId/cancel', cancelBooking);

module.exports = router;