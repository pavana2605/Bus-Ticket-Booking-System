const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const { supabase, testConnection } = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const busRoutes = require('./routes/busRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const passengerRoutes = require('./routes/passengerRoutes');
const bookingRoutes = require('./routes/bookingRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

const configuredOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

// 1. Global Middleware
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (
        normalized === 'http://localhost:5173' ||
        normalized === 'http://localhost:5174' ||
        normalized === 'http://127.0.0.1:5173'
      ) {
        return callback(null, true);
      }
      if (configuredOrigins.includes(normalized)) {
        return callback(null, true);
      }
      if (configuredOrigins.length === 0 && normalized.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
  })
);
app.use(express.json());

// 2. Root & Health Check Routes
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Bus Ticket Booking API is running',
    health: '/api/health',
  });
});

app.get('/api/health', async (req, res, next) => {
  try {
    if (!supabase) {
      return res.status(500).json({
        success: false,
        message: 'Supabase environment variables are not configured on the server',
        database: 'not configured',
        timestamp: new Date().toISOString(),
      });
    }

    const { error } = await supabase
      .from('buses')
      .select('bus_id')
      .limit(1);

    if (error) {
      return res.status(500).json({
        success: false,
        message: 'Bus Ticket Booking Backend is running, but Supabase query failed',
        database: 'error',
        error: error.message,
        code: error.code || null,
        timestamp: new Date().toISOString(),
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Bus Ticket Booking Backend is running',
      database: 'connected (Supabase)',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return next(error);
  }
});

// 3. Feature Routes
app.use('/api/buses', busRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/passengers', passengerRoutes);
app.use('/api/bookings', bookingRoutes);

// 4. Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

// 5. Start Server only when run directly (preserves local `npm start`, safe on Vercel serverless)
async function startServer() {
  await testConnection();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = app;