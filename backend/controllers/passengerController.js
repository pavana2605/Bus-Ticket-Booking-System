const { supabase } = require('../config/db');

const VALID_GENDERS = ['Male', 'Female', 'Other'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

function toHttpError(dbError, fallbackStatus = 500) {
  const err = new Error(dbError.message || 'Database error');
  err.statusCode = dbError.code === '42501' ? 500 : fallbackStatus;
  return err;
}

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

    // 3. Insert into Supabase passengers table
    const { data, error } = await supabase
      .from('passengers')
      .insert([
        {
          full_name: cleanedName,
          email: cleanedEmail,
          phone: cleanedPhone,
          age: parsedAge,
          gender: cleanedGender,
        },
      ])
      .select('passenger_id, full_name, email, phone, age, gender, created_at')
      .single();

    if (error) {
      // Handle duplicate email error from PostgreSQL UNIQUE constraint (23505)
      if (error.code === '23505') {
        const { data: existing, error: fetchError } = await supabase
          .from('passengers')
          .select('passenger_id, full_name, email, phone, age, gender')
          .eq('email', cleanedEmail)
          .maybeSingle();

        if (fetchError) {
          return next(toHttpError(fetchError));
        }

        return res.status(409).json({
          success: false,
          message: 'A passenger with this email already exists.',
          existing_passenger: existing || null,
        });
      }

      return next(toHttpError(error));
    }

    return res.status(201).json({
      success: true,
      message: 'Passenger created successfully.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/passengers  (also supports /api/passengers?email=someone@example.com)
async function getAllPassengers(req, res, next) {
  try {
    const { email } = req.query;

    if (email) {
      const cleanedEmail = String(email).trim().toLowerCase();
      const { data, error } = await supabase
        .from('passengers')
        .select('passenger_id, full_name, email, phone, age, gender, created_at')
        .eq('email', cleanedEmail)
        .maybeSingle();

      if (error) {
        return next(toHttpError(error));
      }

      if (!data) {
        return res.status(404).json({
          success: false,
          message: 'No passenger found with that email.',
        });
      }

      return res.status(200).json({
        success: true,
        data,
      });
    }

    const { data, error } = await supabase
      .from('passengers')
      .select('passenger_id, full_name, email, phone, age, gender, created_at')
      .order('created_at', { ascending: false });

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

    const { data, error } = await supabase
      .from('passengers')
      .select('passenger_id, full_name, email, phone, age, gender, created_at')
      .eq('passenger_id', passengerId)
      .maybeSingle();

    if (error) {
      return next(toHttpError(error));
    }

    if (!data) {
      return res.status(404).json({
        success: false,
        message: `Passenger with ID ${passengerId} not found.`,
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

// PATCH /api/passengers/:passengerId
async function updatePassenger(req, res, next) {
  try {
    const passengerId = Number(req.params.passengerId);
    if (!Number.isInteger(passengerId) || passengerId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'passengerId must be a valid positive number.',
      });
    }

    const { full_name, phone, age = null, gender = null } = req.body;
    const updates = {};

    if (full_name !== undefined) {
      if (typeof full_name !== 'string' || !full_name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'full_name cannot be empty.',
        });
      }
      updates.full_name = full_name.trim();
    }

    if (phone !== undefined) {
      if (typeof phone !== 'string' || !PHONE_REGEX.test(phone.trim())) {
        return res.status(400).json({
          success: false,
          message: 'A valid phone number (7 to 20 digits/characters) is required.',
        });
      }
      updates.phone = phone.trim();
    }

    if (age !== null && age !== undefined && age !== '') {
      const parsedAge = Number(age);
      if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120) {
        return res.status(400).json({
          success: false,
          message: 'age must be a whole number between 1 and 120.',
        });
      }
      updates.age = parsedAge;
    }

    if (gender !== null && gender !== undefined && gender !== '') {
      if (!VALID_GENDERS.includes(gender)) {
        return res.status(400).json({
          success: false,
          message: `gender must be one of: ${VALID_GENDERS.join(', ')}.`,
        });
      }
      updates.gender = gender;
    }

    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('passengers')
      .update(updates)
      .eq('passenger_id', passengerId)
      .select('passenger_id, full_name, email, phone, age, gender, created_at')
      .maybeSingle();

    if (error) {
      return next(toHttpError(error));
    }

    if (!data) {
      return res.status(404).json({
        success: false,
        message: `Passenger with ID ${passengerId} not found.`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Passenger updated successfully.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createPassenger,
  getAllPassengers,
  getPassengerById,
  updatePassenger,
};