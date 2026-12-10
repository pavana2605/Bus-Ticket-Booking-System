const { supabase } = require('../config/db');

function toHttpError(dbError, fallbackStatus = 500) {
  const err = new Error(dbError.message || 'Database error');
  err.statusCode = dbError.code === '42501' ? 500 : fallbackStatus;
  return err;
}

// GET /api/buses
async function getAllBuses(req, res, next) {
  try {
    const { data, error } = await supabase
      .from('buses')
      .select('bus_id, bus_name, bus_number, bus_type, total_seats')
      .order('bus_id', { ascending: true });

    if (error) {
      return next(toHttpError(error));
    }

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/buses/:busId
async function getBusById(req, res, next) {
  try {
    const busId = Number(req.params.busId);
    if (!Number.isInteger(busId) || busId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'busId must be a valid positive number.',
      });
    }

    const { data: bus, error: busError } = await supabase
      .from('buses')
      .select('bus_id, bus_name, bus_number, bus_type, total_seats')
      .eq('bus_id', busId)
      .maybeSingle();

    if (busError) {
      return next(toHttpError(busError));
    }

    if (!bus) {
      return res.status(404).json({
        success: false,
        message: `Bus with ID ${busId} not found.`,
      });
    }

    const { data: schedules, error: schedError } = await supabase
      .from('schedules')
      .select('schedule_id, bus_id, source, destination, travel_date, departure_time, arrival_time, fare')
      .eq('bus_id', busId)
      .order('travel_date', { ascending: true })
      .order('departure_time', { ascending: true });

    if (schedError) {
      return next(toHttpError(schedError));
    }

    return res.status(200).json({
      success: true,
      data: {
        ...bus,
        schedules: schedules.map((s) => ({
          ...s,
          fare: Number(s.fare),
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/schedules?source=...&destination=...&travel_date=...&bus_id=...
async function getSchedules(req, res, next) {
  try {
    const { source, destination, travel_date, bus_id } = req.query;

    let query = supabase
      .from('schedules')
      .select(
        `
        schedule_id,
        bus_id,
        source,
        destination,
        travel_date,
        departure_time,
        arrival_time,
        fare,
        buses (
          bus_id,
          bus_name,
          bus_number,
          bus_type,
          total_seats
        )
      `
      )
      .order('travel_date', { ascending: true })
      .order('departure_time', { ascending: true });

    if (source && String(source).trim()) {
      query = query.ilike('source', String(source).trim());
    }
    if (destination && String(destination).trim()) {
      query = query.ilike('destination', String(destination).trim());
    }
    if (travel_date && String(travel_date).trim()) {
      query = query.eq('travel_date', String(travel_date).trim());
    }
    if (bus_id !== undefined && bus_id !== '') {
      const parsedBusId = Number(bus_id);
      if (!Number.isInteger(parsedBusId) || parsedBusId <= 0) {
        return res.status(400).json({
          success: false,
          message: 'bus_id must be a positive integer.',
        });
      }
      query = query.eq('bus_id', parsedBusId);
    }

    const { data: schedules, error } = await query;
    if (error) {
      return next(toHttpError(error));
    }

    // Fetch active booked seats for the matched bus_id + travel_date pairs
    let bookedSeatCounts = {};
    if (schedules.length > 0) {
      const busIds = [...new Set(schedules.map((s) => s.bus_id))];
      const travelDates = [...new Set(schedules.map((s) => s.travel_date))];

      const { data: bookedRows, error: bookedError } = await supabase
        .from('booked_seats')
        .select('bus_id, travel_date, seat_number')
        .in('bus_id', busIds)
        .in('travel_date', travelDates)
        .eq('seat_status', 'BOOKED');

      if (bookedError) {
        return next(toHttpError(bookedError));
      }

      for (const row of bookedRows || []) {
        const key = `${row.bus_id}_${row.travel_date}`;
        bookedSeatCounts[key] = (bookedSeatCounts[key] || 0) + 1;
      }
    }

    const enriched = schedules.map((s) => {
      const key = `${s.bus_id}_${s.travel_date}`;
      const bookedCount = bookedSeatCounts[key] || 0;
      const totalSeats = s.buses ? s.buses.total_seats : null;
      const availableSeats =
        totalSeats !== null ? Math.max(0, totalSeats - bookedCount) : null;

      return {
        schedule_id: s.schedule_id,
        bus_id: s.bus_id,
        source: s.source,
        destination: s.destination,
        travel_date: s.travel_date,
        departure_time: s.departure_time,
        arrival_time: s.arrival_time,
        fare: Number(s.fare),
        bus_name: s.buses ? s.buses.bus_name : null,
        bus_number: s.buses ? s.buses.bus_number : null,
        bus_type: s.buses ? s.buses.bus_type : null,
        total_seats: totalSeats,
        booked_seats_count: bookedCount,
        available_seats: availableSeats,
        bus: s.buses || null,
      };
    });

    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllBuses,
  getBusById,
  getSchedules,
};
