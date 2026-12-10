const { pool } = require('../config/db');

const VALID_GENDERS = ['Male', 'Female', 'Other'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

// POST /api/passengers
// Registers a new passenger after validating input fields
async function createPassenger(req, res, next) {
  try {
    const { full_name, email, phone, age = null, gender = null } = req.body;

    // 1. Validate required fields
    if (!full_name || typeof full_name !== 'string' || !full_name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'full_name is required.',
      });
    }

    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'A valid email address is required.',
      });
    }

    if (!phone || typeof phone !== 'string' || !PHONE_REGEX.test(phone.trim())) {
      return res.status(400).json({
        success: false,
        message: 'A valid phone number (7 to 20 digits/characters) is required.',
      });
    }

    // 2. Validate optional fields (if provided)
    let parsedAge = null;
    if (age !== null && age !== undefined && age !== '') {
      parsedAge = Number(age);
      if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120) {
        return res.status(400).json({
          success: false,
          message: 'age must be a whole number between 1 and 120.',
        });
      }
    }

    let cleanedGender = null;
    if (gender !== null && gender !== undefined && gender !== '') {
      if (!VALID_GENDERS.includes(gender)) {
        return res.status(400).json({
          success: false,
          message: `gender must be one of: ${VALID_GENDERS.join(', ')}.`,
        });
      }
      cleanedGender = gender;
    }

    const cleanedName = full_name.trim();
    const cleanedEmail = email.trim().toLowerCase();
    const cleanedPhone = phone.trim();

    // 3. Insert into MySQL using parameterized placeholders (?) to prevent SQL injection
    const [result] = await pool.execute(
      `INSERT INTO passengers (full_name, email, phone, age, gender)
       VALUES (?, ?, ?, ?, ?)`,
      [cleanedName, cleanedEmail, cleanedPhone, parsedAge, cleanedGender]
    );

    // 4. Fetch the created passenger record to return complete data
    const [rows] = await pool.execute(
      `SELECT passenger_id, full_name, email, phone, age, gender, created_at
       FROM passengers
       WHERE passenger_id = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Passenger created successfully.',
      data: rows[0],
    });
  } catch (error) {
    // Handle duplicate email error from MySQL UNIQUE constraint
    if (error.code === 'ER_DUP_ENTRY') {
      const cleanedEmail = String(req.body.email || '').trim().toLowerCase();
      const [existing] = await pool.execute(
        `SELECT passenger_id, full_name, email, phone, age, gender
         FROM passengers
         WHERE email = ?`,
        [cleanedEmail]
      );

      return res.status(409).json({
        success: false,
        message: 'A passenger with this email already exists.',
        existing_passenger: existing[0] || null,
      });
    }

    next(error);
  }
}

// GET /api/passengers  (also supports /api/passengers?email=someone@example.com)
async function getAllPassengers(req, res, next) {
  try {
    const { email } = req.query;

    if (email) {
      const [rows] = await pool.execute(
        `SELECT passenger_id, full_name, email, phone, age, gender, created_at
         FROM passengers
         WHERE email = ?`,
        [String(email).trim().toLowerCase()]
      );

      if (rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No passenger found with that email.',
        });
      }

      return res.status(200).json({
        success: true,
        data: rows[0],
      });
    }

    const [rows] = await pool.execute(
      `SELECT passenger_id, full_name, email, phone, age, gender, created_at
       FROM passengers
       ORDER BY created_at DESC`
    );

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/passengers/:passengerId
async function getPassengerById(req, res, next) {
  try {
    const passengerId = Number(req.params.passengerId);

    if (!Number.isInteger(passengerId) || passengerId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'passengerId must be a valid positive number.',
      });
    }

    const [rows] = await pool.execute(
      `SELECT passenger_id, full_name, email, phone, age, gender, created_at
       FROM passengers
       WHERE passenger_id = ?`,
      [passengerId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Passenger with ID ${passengerId} not found.`,
      });
    }

    return res.status(200).json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createPassenger,
  getAllPassengers,
  getPassengerById,
};