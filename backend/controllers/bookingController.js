const crypto = require('crypto');
const { pool } = require('../config/db');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// Helper: validates YYYY-MM-DD format and ensures the calendar date actually exists
function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  return (
    dateObj.getUTCFullYear() === year &&
    dateObj.getUTCMonth() === month - 1 &&
    dateObj.getUTCDate() === day
  );
}

// Helper: returns today's local date as YYYY-MM-DD
function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Helper: generates a readable unique booking reference (e.g., BUS-20261220-A3F91C)
function generateBookingReference(travelDate) {
  const compactDate = travelDate.replace(/-/g, '');
  const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `BUS-${compactDate}-${randomCode}`;
}

// POST /api/bookings
// Creates a booking and reserves seats atomically inside a MySQL transaction
async function createBooking(req, res, next) {
  const {
    passenger_id,
    bus_id,
    schedule_id = null,
    travel_date,
    seat_numbers,
    fare_per_seat,
  } = req.body;

  // 1. Validate request payload before opening a database transaction
  const parsedPassengerId = Number(passenger_id);
  const parsedBusId = Number(bus_id);
  const parsedScheduleId =
    schedule_id !== null && schedule_id !== undefined && schedule_id !== ''
      ? Number(schedule_id)
      : null;
  const parsedFarePerSeat = Number(fare_per_seat);

  if (!Number.isInteger(parsedPassengerId) || parsedPassengerId <= 0) {
    return res.status(400).json({
      success: false,
      message: 'A valid positive passenger_id is required.',
    });
  }

  if (!Number.isInteger(parsedBusId) || parsedBusId <= 0) {
    return res.status(400).json({
      success: false,
      message: 'A valid positive bus_id is required.',
    });
  }

  if (
    parsedScheduleId !== null &&
    (!Number.isInteger(parsedScheduleId) || parsedScheduleId <= 0)
  ) {
    return res.status(400).json({
      success: false,
      message: 'schedule_id must be a positive integer when provided.',
    });
  }

  if (!isValidDateString(travel_date)) {
    return res.status(400).json({
      success: false,
      message: 'travel_date must be a valid date in YYYY-MM-DD format.',
    });
  }

  if (travel_date < getTodayDateString()) {
    return res.status(400).json({
      success: false,
      message: 'travel_date cannot be in the past.',
    });
  }

  if (!Array.isArray(seat_numbers) || seat_numbers.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'seat_numbers must be a non-empty array (e.g., ["A1", "A2"]).',
    });
  }

  if (seat_numbers.length > 10) {
    return res.status(400).json({
      success: false,
      message: 'You can book a maximum of 10 seats per booking.',
    });
  }

  // Normalize seat labels (trim + uppercase) and reject duplicates in the same request
  const normalizedSeats = seat_numbers.map((seat) =>
    typeof seat === 'string' ? seat.trim().toUpperCase() : ''
  );

  if (normalizedSeats.some((seat) => !seat || seat.length > 10)) {
    return res.status(400).json({
      success: false,
      message: 'Every seat number must be a non-empty string up to 10 characters.',
    });
  }

  const uniqueSeats = [...new Set(normalizedSeats)];
  if (uniqueSeats.length !== normalizedSeats.length) {
    return res.status(400).json({
      success: false,
      message: 'Duplicate seat numbers found in your request.',
    });
  }

  if (!Number.isFinite(parsedFarePerSeat) || parsedFarePerSeat <= 0) {
    return res.status(400).json({
      success: false,
      message: 'fare_per_seat must be a positive number.',
    });
  }

  const totalSeats = uniqueSeats.length;
  const totalFare = Number((parsedFarePerSeat * totalSeats).toFixed(2));

  // 2. Acquire a dedicated connection for the transaction
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 3. Verify the passenger exists
    const [passengers] = await connection.execute(
      `SELECT passenger_id, full_name, email, phone
       FROM passengers
       WHERE passenger_id = ?`,
      [parsedPassengerId]
    );

    if (passengers.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: `Passenger with ID ${parsedPassengerId} does not exist.`,
      });
    }

    // 4. Check & lock any already-booked seats for this bus + date
    const placeholders = uniqueSeats.map(() => '?').join(', ');
    const [existingSeats] = await connection.execute(
      `SELECT seat_number
       FROM booked_seats
       WHERE bus_id = ?
         AND travel_date = ?
         AND seat_status = 'BOOKED'
         AND seat_number IN (${placeholders})
       FOR UPDATE`,
      [parsedBusId, travel_date, ...uniqueSeats]
    );

    if (existingSeats.length > 0) {
      await connection.rollback();
      const takenSeats = existingSeats.map((row) => row.seat_number);
      return res.status(409).json({
        success: false,
        message: `Seat(s) already booked: ${takenSeats.join(', ')}.`,
        conflicting_seats: takenSeats,
      });
    }

    // 5. Insert main booking record
    const bookingReference = generateBookingReference(travel_date);
    const [bookingResult] = await connection.execute(
      `INSERT INTO bookings (
         booking_reference, passenger_id, bus_id, schedule_id,
         travel_date, total_seats, total_fare, booking_status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, 'CONFIRMED')`,
      [
        bookingReference,
        parsedPassengerId,
        parsedBusId,
        parsedScheduleId,
        travel_date,
        totalSeats,
        totalFare,
      ]
    );

    const bookingId = bookingResult.insertId;

    // 6. Insert each seat into booked_seats
    // If two simultaneous requests reach here for the same seat, MySQL's
    // uq_active_seat UNIQUE constraint rejects the second one with ER_DUP_ENTRY.
    for (const seatNumber of uniqueSeats) {
      await connection.execute(
        `INSERT INTO booked_seats (
           booking_id, bus_id, travel_date, seat_number, seat_fare, seat_status
         )
         VALUES (?, ?, ?, ?, ?, 'BOOKED')`,
        [bookingId, parsedBusId, travel_date, seatNumber, parsedFarePerSeat]
      );
    }

    // 7. Commit all changes together
    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Booking confirmed successfully.',
      data: {
        booking_id: bookingId,
        booking_reference: bookingReference,
        booking_status: 'CONFIRMED',
        bus_id: parsedBusId,
        schedule_id: parsedScheduleId,
        travel_date,
        total_seats: totalSeats,
        fare_per_seat: parsedFarePerSeat,
        total_fare: totalFare,
        seats: uniqueSeats,
        passenger: passengers[0],
      },
    });
  } catch (error) {
    await connection.rollback();

    // Catch simultaneous race-condition conflicts from MySQL UNIQUE constraint
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message:
          'One or more selected seats were just booked by another passenger. Please choose different seats.',
      });
    }

    return next(error);
  } finally {
    connection.release();
  }
}

// GET /api/bookings/booked-seats?bus_id=101&travel_date=2026-12-20
// Helper endpoint for teammates' Seat Selection UI to mark unavailable seats
async function getBookedSeatsForTrip(req, res, next) {
  try {
    const parsedBusId = Number(req.query.bus_id);
    const { travel_date } = req.query;

    if (!Number.isInteger(parsedBusId) || parsedBusId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Query parameter bus_id must be a positive integer.',
      });
    }

    if (!isValidDateString(travel_date)) {
      return res.status(400).json({
        success: false,
        message: 'Query parameter travel_date must be in YYYY-MM-DD format.',
      });
    }

    const [rows] = await pool.execute(
      `SELECT seat_number
       FROM booked_seats
       WHERE bus_id = ?
         AND travel_date = ?
         AND seat_status = 'BOOKED'
       ORDER BY seat_number ASC`,
      [parsedBusId, travel_date]
    );

    const bookedSeats = rows.map((row) => row.seat_number);

    return res.status(200).json({
      success: true,
      bus_id: parsedBusId,
      travel_date,
      booked_count: bookedSeats.length,
      booked_seats: bookedSeats,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/bookings/:bookingId
// Returns full booking details including passenger profile and booked seats
async function getBookingById(req, res, next) {
  try {
    const bookingId = Number(req.params.bookingId);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'bookingId must be a valid positive number.',
      });
    }

    const [bookingRows] = await pool.execute(
      `SELECT
         b.booking_id,
         b.booking_reference,
         b.bus_id,
         b.schedule_id,
         b.travel_date,
         b.total_seats,
         b.total_fare,
         b.booking_status,
         b.booked_at,
         b.cancelled_at,
         p.passenger_id,
         p.full_name,
         p.email,
         p.phone
       FROM bookings b
       INNER JOIN passengers p ON b.passenger_id = p.passenger_id
       WHERE b.booking_id = ?`,
      [bookingId]
    );

    if (bookingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Booking with ID ${bookingId} not found.`,
      });
    }

    const [seatRows] = await pool.execute(
      `SELECT seat_number, seat_fare, seat_status
       FROM booked_seats
       WHERE booking_id = ?
       ORDER BY seat_number ASC`,
      [bookingId]
    );

    const row = bookingRows[0];

    return res.status(200).json({
      success: true,
      data: {
        booking_id: row.booking_id,
        booking_reference: row.booking_reference,
        bus_id: row.bus_id,
        schedule_id: row.schedule_id,
        travel_date: row.travel_date,
        total_seats: row.total_seats,
        total_fare: Number(row.total_fare),
        booking_status: row.booking_status,
        booked_at: row.booked_at,
        cancelled_at: row.cancelled_at,
        passenger: {
          passenger_id: row.passenger_id,
          full_name: row.full_name,
          email: row.email,
          phone: row.phone,
        },
        seats: seatRows.map((seat) => ({
          seat_number: seat.seat_number,
          seat_fare: Number(seat.seat_fare),
          seat_status: seat.seat_status,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/bookings/passenger/:passengerId
// Returns all bookings (with their seats) made by a specific passenger
async function getBookingsByPassenger(req, res, next) {
  try {
    const passengerId = Number(req.params.passengerId);

    if (!Number.isInteger(passengerId) || passengerId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'passengerId must be a valid positive number.',
      });
    }

    const [passengers] = await pool.execute(
      `SELECT passenger_id, full_name, email, phone
       FROM passengers
       WHERE passenger_id = ?`,
      [passengerId]
    );

    if (passengers.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Passenger with ID ${passengerId} not found.`,
      });
    }

    const [bookings] = await pool.execute(
      `SELECT
         booking_id,
         booking_reference,
         bus_id,
         schedule_id,
         travel_date,
         total_seats,
         total_fare,
         booking_status,
         booked_at,
         cancelled_at
       FROM bookings
       WHERE passenger_id = ?
       ORDER BY booked_at DESC`,
      [passengerId]
    );

    if (bookings.length === 0) {
      return res.status(200).json({
        success: true,
        passenger: passengers[0],
        count: 0,
        data: [],
      });
    }

    // Fetch all seats for these bookings in one query
    const bookingIds = bookings.map((b) => b.booking_id);
    const placeholders = bookingIds.map(() => '?').join(', ');
    const [allSeats] = await pool.execute(
      `SELECT booking_id, seat_number, seat_fare, seat_status
       FROM booked_seats
       WHERE booking_id IN (${placeholders})
       ORDER BY seat_number ASC`,
      bookingIds
    );

    // Group seats by booking_id
    const seatsByBooking = {};
    for (const seat of allSeats) {
      if (!seatsByBooking[seat.booking_id]) {
        seatsByBooking[seat.booking_id] = [];
      }
      seatsByBooking[seat.booking_id].push({
        seat_number: seat.seat_number,
        seat_fare: Number(seat.seat_fare),
        seat_status: seat.seat_status,
      });
    }

    const formattedBookings = bookings.map((b) => ({
      ...b,
      total_fare: Number(b.total_fare),
      seats: seatsByBooking[b.booking_id] || [],
    }));

    return res.status(200).json({
      success: true,
      passenger: passengers[0],
      count: formattedBookings.length,
      data: formattedBookings,
    });
  } catch (error) {
    return next(error);
  }
}

// PATCH /api/bookings/:bookingId/cancel
// Cancels a booking and frees its seats atomically inside a transaction
async function cancelBooking(req, res, next) {
  const bookingId = Number(req.params.bookingId);

  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return res.status(400).json({
      success: false,
      message: 'bookingId must be a valid positive number.',
    });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Lock the booking row so two cancel calls cannot race
    const [bookings] = await connection.execute(
      `SELECT booking_id, booking_reference, booking_status, bus_id, travel_date
       FROM bookings
       WHERE booking_id = ?
       FOR UPDATE`,
      [bookingId]
    );

    if (bookings.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: `Booking with ID ${bookingId} not found.`,
      });
    }

    if (bookings[0].booking_status === 'CANCELLED') {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'This booking is already cancelled.',
      });
    }

    // 1. Mark booking as CANCELLED
    await connection.execute(
      `UPDATE bookings
       SET booking_status = 'CANCELLED', cancelled_at = NOW()
       WHERE booking_id = ?`,
      [bookingId]
    );

    // 2. Mark seats as CANCELLED (automatically sets active_flag = NULL, freeing them)
    await connection.execute(
      `UPDATE booked_seats
       SET seat_status = 'CANCELLED'
       WHERE booking_id = ? AND seat_status = 'BOOKED'`,
      [bookingId]
    );

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: 'Booking cancelled and seats released successfully.',
      data: {
        booking_id: bookingId,
        booking_reference: bookings[0].booking_reference,
        bus_id: bookings[0].bus_id,
        travel_date: bookings[0].travel_date,
        booking_status: 'CANCELLED',
      },
    });
  } catch (error) {
    await connection.rollback();
    return next(error);
  } finally {
    connection.release();
  }
}

module.exports = {
  createBooking,
  getBookedSeatsForTrip,
  getBookingById,
  getBookingsByPassenger,
  cancelBooking,
};