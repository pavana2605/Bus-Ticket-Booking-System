const { pool } = require('../config/db');
const { getTodayDateString, isValidDateString } = require('../utils/date');

async function searchSchedules(req, res, next) {
  try {
    const source = typeof req.query.source === 'string' ? req.query.source.trim() : '';
    const destination =
      typeof req.query.destination === 'string' ? req.query.destination.trim() : '';
    const { travel_date } = req.query;

    if (!source || !destination) {
      return res.status(400).json({
        success: false,
        message: 'Query parameters source and destination are required.',
      });
    }

    if (!isValidDateString(travel_date)) {
      return res.status(400).json({
        success: false,
        message: 'Query parameter travel_date must be a valid YYYY-MM-DD date.',
      });
    }

    if (travel_date < getTodayDateString()) {
      return res.status(400).json({
        success: false,
        message: 'travel_date cannot be in the past.',
      });
    }

    const [rows] = await pool.execute(
      `SELECT
         s.schedule_id,
         s.bus_id,
         b.bus_name,
         b.bus_type,
         b.total_seats,
         s.source,
         s.destination,
         s.travel_date,
         s.departure_time,
         s.arrival_time,
         s.fare
       FROM schedules s
       INNER JOIN buses b ON b.bus_id = s.bus_id
       WHERE s.source = ?
         AND s.destination = ?
         AND s.travel_date = ?
       ORDER BY s.departure_time ASC`,
      [source, destination, travel_date]
    );

    const schedules = rows.map((row) => ({
      ...row,
      fare: Number(row.fare),
    }));

    return res.status(200).json({
      success: true,
      count: schedules.length,
      data: schedules,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { searchSchedules };
