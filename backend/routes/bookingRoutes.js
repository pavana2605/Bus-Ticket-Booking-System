const express = require('express');
const {
  createBooking,
  getAllBookings,
  getBookedSeatsForTrip,
  getBookingByReference,
  getBookingById,
  getBookingsByPassenger,
  cancelBooking,
  cancelBookingByReference,
} = require('../controllers/bookingController');

const router = express.Router();

// Base path mounted in server.js: /api/bookings

// Specific routes MUST come before "/:bookingId"
router.get('/booked-seats', getBookedSeatsForTrip);
router.get('/reference/:bookingReference', getBookingByReference);
router.patch('/reference/:bookingReference/cancel', cancelBookingByReference);
router.get('/passenger/:passengerId', getBookingsByPassenger);

router.get('/', getAllBookings);
router.post('/', createBooking);
router.get('/:bookingId', getBookingById);
router.patch('/:bookingId/cancel', cancelBooking);

module.exports = router;