const crypto = require('crypto');
const { supabase } = require('../config/db');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function toHttpError(dbError, fallbackStatus = 500) {
  const err = new Error(dbError.message || 'Database error');
  err.statusCode = dbError.code === '42501' ? 500 : fallbackStatus;
  return err;
}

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

async function formatBookingResponse(bookingRow) {
  const { data: seatRows, error: seatError } = await supabase
    .from('booked_seats')
    .select('seat_number, seat_fare, seat_status')
    .eq('booking_id', bookingRow.booking_id)
    .order('seat_number', { ascending: true });

  if (seatError) {
    throw toHttpError(seatError);
  }

  return {
    booking_id: bookingRow.booking_id,
    booking_reference: bookingRow.booking_reference,
    bus_id: bookingRow.bus_id,
    schedule_id: bookingRow.schedule_id,
    travel_date: bookingRow.travel_date,
    total_seats: bookingRow.total_seats,
    total_fare: Number(bookingRow.total_fare),
    booking_status: bookingRow.booking_status,
    booked_at: bookingRow.booked_at,
    cancelled_at: bookingRow.cancelled_at,
    passenger: bookingRow.passengers
      ? {
          passenger_id: bookingRow.passengers.passenger_id,
          full_name: bookingRow.passengers.full_name,
          email: bookingRow.passengers.email,
          phone: bookingRow.passengers.phone,
          age: bookingRow.passengers.age,
          gender: bookingRow.passengers.gender,
        }
      : null,
    bus: bookingRow.buses || null,
    schedule: bookingRow.schedules
      ? {
          ...bookingRow.schedules,
          fare: Number(bookingRow.schedules.fare),
        }
      : null,
    seats: (seatRows || []).map((seat) => ({
      seat_number: seat.seat_number,
      seat_fare: Number(seat.seat_fare),
      seat_status: seat.seat_status,
    })),
  };
}

// POST /api/bookings
async function createBooking(req, res, next) {
  try {
    const {
      passenger_id,
      bus_id,
      schedule_id = null,
      travel_date,
      seat_numbers,
      fare_per_seat,
    } = req.body;

    // 1. Validate request payload
    const parsedPassengerId = Number(passenger_id);
    const parsedBusId = Number(bus_id);
    const parsedScheduleId =
      schedule_id !== null && schedule_id !== undefined && schedule_id !== ''
        ? Number(schedule_id)
        : null;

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

    const normalizedSeats = seat_numbers.map((seat) =>
      typeof seat === 'string' || typeof seat === 'number'
        ? String(seat).trim().toUpperCase()
        : ''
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

    // 2. Verify passenger exists
    const { data: passenger, error: passengerError } = await supabase
      .from('passengers')
      .select('passenger_id, full_name, email, phone, age, gender')
      .eq('passenger_id', parsedPassengerId)
      .maybeSingle();

    if (passengerError) {
      return next(toHttpError(passengerError));
    }

    if (!passenger) {
      return res.status(404).json({
        success: false,
        message: `Passenger with ID ${parsedPassengerId} does not exist.`,
      });
    }

    // 3. Verify bus exists
    const { data: bus, error: busError } = await supabase
      .from('buses')
      .select('bus_id, bus_name, bus_number, bus_type, total_seats')
      .eq('bus_id', parsedBusId)
      .maybeSingle();

    if (busError) {
      return next(toHttpError(busError));
    }

    if (!bus) {
      return res.status(404).json({
        success: false,
        message: `Bus with ID ${parsedBusId} does not exist.`,
      });
    }

    // 4. Verify schedule if provided & resolve fare_per_seat
    let schedule = null;
    if (parsedScheduleId !== null) {
      const { data: schedData, error: schedError } = await supabase
        .from('schedules')
        .select('schedule_id, bus_id, source, destination, travel_date, departure_time, arrival_time, fare')
        .eq('schedule_id', parsedScheduleId)
        .maybeSingle();

      if (schedError) {
        return next(toHttpError(schedError));
      }

      if (!schedData) {
        return res.status(404).json({
          success: false,
          message: `Schedule with ID ${parsedScheduleId} does not exist.`,
        });
      }

      schedule = schedData;
    }

    const parsedFarePerSeat =
      fare_per_seat !== undefined && fare_per_seat !== null && fare_per_seat !== ''
        ? Number(fare_per_seat)
        : schedule
          ? Number(schedule.fare)
          : NaN;

    if (!Number.isFinite(parsedFarePerSeat) || parsedFarePerSeat <= 0) {
      return res.status(400).json({
        success: false,
        message: 'fare_per_seat must be a positive number.',
      });
    }

    const totalSeats = uniqueSeats.length;
    const totalFare = Number((parsedFarePerSeat * totalSeats).toFixed(2));

    // 5. Check for any already-booked seats for this bus + travel_date
    const { data: existingSeats, error: seatCheckError } = await supabase
      .from('booked_seats')
      .select('seat_number')
      .eq('bus_id', parsedBusId)
      .eq('travel_date', travel_date)
      .eq('seat_status', 'BOOKED')
      .in('seat_number', uniqueSeats);

    if (seatCheckError) {
      return next(toHttpError(seatCheckError));
    }

    if (existingSeats && existingSeats.length > 0) {
      const takenSeats = existingSeats.map((row) => row.seat_number);
      return res.status(409).json({
        success: false,
        message: `Seat(s) already booked: ${takenSeats.join(', ')}.`,
        conflicting_seats: takenSeats,
      });
    }

    // 6. Insert booking record
    const bookingReference = generateBookingReference(travel_date);
    const { data: insertedBooking, error: bookingInsertError } = await supabase
      .from('bookings')
      .insert([
        {
          booking_reference: bookingReference,
          passenger_id: parsedPassengerId,
          bus_id: parsedBusId,
          schedule_id: parsedScheduleId,
          travel_date,
          total_seats: totalSeats,
          total_fare: totalFare,
          booking_status: 'CONFIRMED',
        },
      ])
      .select('booking_id, booking_reference, booking_status, booked_at')
      .single();

    if (bookingInsertError) {
      return next(toHttpError(bookingInsertError));
    }

    // 7. Insert each seat into booked_seats (rollback booking if seat insert fails)
    const seatRowsToInsert = uniqueSeats.map((seatNumber) => ({
      booking_id: insertedBooking.booking_id,
      bus_id: parsedBusId,
      travel_date,
      seat_number: seatNumber,
      seat_fare: parsedFarePerSeat,
      seat_status: 'BOOKED',
    }));

    const { error: seatInsertError } = await supabase
      .from('booked_seats')
      .insert(seatRowsToInsert);

    if (seatInsertError) {
      // Compensating rollback so no orphan booking exists
      await supabase
        .from('bookings')
        .delete()
        .eq('booking_id', insertedBooking.booking_id);

      if (seatInsertError.code === '23505') {
        return res.status(409).json({
          success: false,
          message:
            'One or more selected seats were just booked by another passenger. Please choose different seats.',
        });
      }

      return next(toHttpError(seatInsertError));
    }

    return res.status(201).json({
      success: true,
      message: 'Booking confirmed successfully.',
      data: {
        booking_id: insertedBooking.booking_id,
        booking_reference: insertedBooking.booking_reference,
        booking_status: insertedBooking.booking_status,
        booked_at: insertedBooking.booked_at,
        bus_id: parsedBusId,
        schedule_id: parsedScheduleId,
        travel_date,
        total_seats: totalSeats,
        fare_per_seat: parsedFarePerSeat,
        total_fare: totalFare,
        seats: uniqueSeats,
        passenger,
        bus,
        schedule: schedule ? { ...schedule, fare: Number(schedule.fare) } : null,
      },
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/bookings/booked-seats?bus_id=101&travel_date=2026-12-20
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

    const { data: rows, error } = await supabase
      .from('booked_seats')
      .select('seat_number')
      .eq('bus_id', parsedBusId)
      .eq('travel_date', travel_date)
      .eq('seat_status', 'BOOKED')
      .order('seat_number', { ascending: true });

    if (error) {
      return next(toHttpError(error));
    }

    const bookedSeats = (rows || []).map((row) => row.seat_number);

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

// GET /api/bookings/reference/:bookingReference
async function getBookingByReference(req, res, next) {
  try {
    const rawRef = req.params.bookingReference;
    const reference = rawRef ? String(rawRef).trim().toUpperCase() : '';

    if (!reference) {
      return res.status(400).json({
        success: false,
        message: 'bookingReference is required.',
      });
    }

    const { data: bookingRow, error } = await supabase
      .from('bookings')
      .select(
        `
        booking_id,
        booking_reference,
        bus_id,
        schedule_id,
        travel_date,
        total_seats,
        total_fare,
        booking_status,
        booked_at,
        cancelled_at,
        passengers (passenger_id, full_name, email, phone, age, gender),
        buses (bus_id, bus_name, bus_number, bus_type, total_seats),
        schedules (schedule_id, source, destination, travel_date, departure_time, arrival_time, fare)
      `
      )
      .eq('booking_reference', reference)
      .maybeSingle();

    if (error) {
      return next(toHttpError(error));
    }

    if (!bookingRow) {
      return res.status(404).json({
        success: false,
        message: `Booking with reference ${reference} not found.`,
      });
    }

    const formatted = await formatBookingResponse(bookingRow);

    return res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/bookings/:bookingId
async function getBookingById(req, res, next) {
  try {
    const bookingId = Number(req.params.bookingId);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'bookingId must be a valid positive number.',
      });
    }

    const { data: bookingRow, error } = await supabase
      .from('bookings')
      .select(
        `
        booking_id,
        booking_reference,
        bus_id,
        schedule_id,
        travel_date,
        total_seats,
        total_fare,
        booking_status,
        booked_at,
        cancelled_at,
        passengers (passenger_id, full_name, email, phone, age, gender),
        buses (bus_id, bus_name, bus_number, bus_type, total_seats),
        schedules (schedule_id, source, destination, travel_date, departure_time, arrival_time, fare)
      `
      )
      .eq('booking_id', bookingId)
      .maybeSingle();

    if (error) {
      return next(toHttpError(error));
    }

    if (!bookingRow) {
      return res.status(404).json({
        success: false,
        message: `Booking with ID ${bookingId} not found.`,
      });
    }

    const formatted = await formatBookingResponse(bookingRow);

    return res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/bookings/passenger/:passengerId
async function getBookingsByPassenger(req, res, next) {
  try {
    const passengerId = Number(req.params.passengerId);

    if (!Number.isInteger(passengerId) || passengerId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'passengerId must be a valid positive number.',
      });
    }

    const { data: passenger, error: passengerError } = await supabase
      .from('passengers')
      .select('passenger_id, full_name, email, phone')
      .eq('passenger_id', passengerId)
      .maybeSingle();

    if (passengerError) {
      return next(toHttpError(passengerError));
    }

    if (!passenger) {
      return res.status(404).json({
        success: false,
        message: `Passenger with ID ${passengerId} not found.`,
      });
    }

    const { data: bookings, error: bookingsError } = await supabase
      .from('bookings')
      .select(
        `
        booking_id,
        booking_reference,
        bus_id,
        schedule_id,
        travel_date,
        total_seats,
        total_fare,
        booking_status,
        booked_at,
        cancelled_at,
        buses (bus_id, bus_name, bus_number, bus_type),
        schedules (schedule_id, source, destination, departure_time, arrival_time, fare)
      `
      )
      .eq('passenger_id', passengerId)
      .order('booked_at', { ascending: false });

    if (bookingsError) {
      return next(toHttpError(bookingsError));
    }

    if (!bookings || bookings.length === 0) {
      return res.status(200).json({
        success: true,
        passenger,
        count: 0,
        data: [],
      });
    }

    const bookingIds = bookings.map((b) => b.booking_id);
    const { data: allSeats, error: seatsError } = await supabase
      .from('booked_seats')
      .select('booking_id, seat_number, seat_fare, seat_status')
      .in('booking_id', bookingIds)
      .order('seat_number', { ascending: true });

    if (seatsError) {
      return next(toHttpError(seatsError));
    }

    const seatsByBooking = {};
    for (const seat of allSeats || []) {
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
      booking_id: b.booking_id,
      booking_reference: b.booking_reference,
      bus_id: b.bus_id,
      schedule_id: b.schedule_id,
      travel_date: b.travel_date,
      total_seats: b.total_seats,
      total_fare: Number(b.total_fare),
      booking_status: b.booking_status,
      booked_at: b.booked_at,
      cancelled_at: b.cancelled_at,
      bus: b.buses || null,
      schedule: b.schedules
        ? { ...b.schedules, fare: Number(b.schedules.fare) }
        : null,
      seats: seatsByBooking[b.booking_id] || [],
    }));

    return res.status(200).json({
      success: true,
      passenger,
      count: formattedBookings.length,
      data: formattedBookings,
    });
  } catch (error) {
    return next(error);
  }
}

async function performCancellation(bookingRow) {
  const cancelledAt = new Date().toISOString();

  const { error: updateBookingError } = await supabase
    .from('bookings')
    .update({
      booking_status: 'CANCELLED',
      cancelled_at: cancelledAt,
    })
    .eq('booking_id', bookingRow.booking_id);

  if (updateBookingError) {
    throw toHttpError(updateBookingError);
  }

  const { error: updateSeatsError } = await supabase
    .from('booked_seats')
    .update({ seat_status: 'CANCELLED' })
    .eq('booking_id', bookingRow.booking_id)
    .eq('seat_status', 'BOOKED');

  if (updateSeatsError) {
    throw toHttpError(updateSeatsError);
  }

  return {
    booking_id: bookingRow.booking_id,
    booking_reference: bookingRow.booking_reference,
    bus_id: bookingRow.bus_id,
    travel_date: bookingRow.travel_date,
    booking_status: 'CANCELLED',
    cancelled_at: cancelledAt,
  };
}

// PATCH /api/bookings/:bookingId/cancel
async function cancelBooking(req, res, next) {
  try {
    const bookingId = Number(req.params.bookingId);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'bookingId must be a valid positive number.',
      });
    }

    const { data: booking, error: fetchError } = await supabase
      .from('bookings')
      .select('booking_id, booking_reference, booking_status, bus_id, travel_date')
      .eq('booking_id', bookingId)
      .maybeSingle();

    if (fetchError) {
      return next(toHttpError(fetchError));
    }

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: `Booking with ID ${bookingId} not found.`,
      });
    }

    if (booking.booking_status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: 'This booking is already cancelled.',
      });
    }

    const data = await performCancellation(booking);

    return res.status(200).json({
      success: true,
      message: 'Booking cancelled and seats released successfully.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// PATCH /api/bookings/reference/:bookingReference/cancel
async function cancelBookingByReference(req, res, next) {
  try {
    const rawRef = req.params.bookingReference;
    const reference = rawRef ? String(rawRef).trim().toUpperCase() : '';

    if (!reference) {
      return res.status(400).json({
        success: false,
        message: 'bookingReference is required.',
      });
    }

    const { data: booking, error: fetchError } = await supabase
      .from('bookings')
      .select('booking_id, booking_reference, booking_status, bus_id, travel_date')
      .eq('booking_reference', reference)
      .maybeSingle();

    if (fetchError) {
      return next(toHttpError(fetchError));
    }

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: `Booking with reference ${reference} not found.`,
      });
    }

    if (booking.booking_status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: 'This booking is already cancelled.',
      });
    }

    const data = await performCancellation(booking);

    return res.status(200).json({
      success: true,
      message: 'Booking cancelled and seats released successfully.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/bookings?reference=...&email=...
async function getAllBookings(req, res, next) {
  try {
    const { reference, email } = req.query;

    let passengerIdFilter = null;
    if (email && String(email).trim()) {
      const cleanedEmail = String(email).trim().toLowerCase();
      const { data: passenger, error: pErr } = await supabase
        .from('passengers')
        .select('passenger_id')
        .eq('email', cleanedEmail)
        .maybeSingle();

      if (pErr) {
        return next(toHttpError(pErr));
      }

      if (!passenger) {
        return res.status(200).json({
          success: true,
          count: 0,
          data: [],
        });
      }
      passengerIdFilter = passenger.passenger_id;
    }

    let query = supabase
      .from('bookings')
      .select(
        `
        booking_id,
        booking_reference,
        bus_id,
        schedule_id,
        travel_date,
        total_seats,
        total_fare,
        booking_status,
        booked_at,
        cancelled_at,
        passengers (passenger_id, full_name, email, phone, age, gender),
        buses (bus_id, bus_name, bus_number, bus_type, total_seats),
        schedules (schedule_id, source, destination, travel_date, departure_time, arrival_time, fare)
      `
      )
      .order('booked_at', { ascending: false });

    if (reference && String(reference).trim()) {
      query = query.eq(
        'booking_reference',
        String(reference).trim().toUpperCase()
      );
    }

    if (passengerIdFilter !== null) {
      query = query.eq('passenger_id', passengerIdFilter);
    }

    const { data: bookings, error: bookingsError } = await query;

    if (bookingsError) {
      return next(toHttpError(bookingsError));
    }

    if (!bookings || bookings.length === 0) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
      });
    }

    const bookingIds = bookings.map((b) => b.booking_id);
    const { data: allSeats, error: seatsError } = await supabase
      .from('booked_seats')
      .select('booking_id, seat_number, seat_fare, seat_status')
      .in('booking_id', bookingIds)
      .order('seat_number', { ascending: true });

    if (seatsError) {
      return next(toHttpError(seatsError));
    }

    const seatsByBooking = {};
    for (const seat of allSeats || []) {
      if (!seatsByBooking[seat.booking_id]) {
        seatsByBooking[seat.booking_id] = [];
      }
      seatsByBooking[seat.booking_id].push({
        seat_number: seat.seat_number,
        seat_fare: Number(seat.seat_fare),
        seat_status: seat.seat_status,
      });
    }

    const formatted = bookings.map((b) => ({
      booking_id: b.booking_id,
      booking_reference: b.booking_reference,
      bus_id: b.bus_id,
      schedule_id: b.schedule_id,
      travel_date: b.travel_date,
      total_seats: b.total_seats,
      total_fare: Number(b.total_fare),
      booking_status: b.booking_status,
      booked_at: b.booked_at,
      cancelled_at: b.cancelled_at,
      passenger: b.passengers || null,
      bus: b.buses || null,
      schedule: b.schedules
        ? { ...b.schedules, fare: Number(b.schedules.fare) }
        : null,
      seats: seatsByBooking[b.booking_id] || [],
    }));

    return res.status(200).json({
      success: true,
      count: formatted.length,
      data: formatted,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createBooking,
  getAllBookings,
  getBookedSeatsForTrip,
  getBookingByReference,
  getBookingById,
  getBookingsByPassenger,
  cancelBooking,
  cancelBookingByReference,
};