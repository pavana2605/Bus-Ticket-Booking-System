const mysql = require('mysql2/promise');
require('dotenv').config();

// A connection pool reuses open database connections instead of
// opening a brand-new connection for every API request.
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'bus_booking_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Keeps DATE columns like '2026-12-20' as plain strings instead of shifting timezones
  dateStrings: true,
});

// Quick startup check to confirm MySQL credentials work
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log(`MySQL connected successfully to database: ${process.env.DB_NAME}`);
    connection.release();
  } catch (error) {
    console.error('MySQL connection failed:', error.message);
    process.exit(1);
  }
}

module.exports = { pool, testConnection };