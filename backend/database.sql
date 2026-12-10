-- 1. Create and select the database
CREATE DATABASE IF NOT EXISTS bus_booking_db;
USE bus_booking_db;

-- 2. Passengers Table
CREATE TABLE IF NOT EXISTS passengers (
    passenger_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    age TINYINT UNSIGNED NULL,
    gender ENUM('Male', 'Female', 'Other') NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT chk_passenger_age CHECK (age IS NULL OR (age >= 1 AND age <= 120))
) ENGINE=InnoDB;

-- 3. Bookings Table
-- One booking record per transaction (can include multiple seats)
CREATE TABLE IF NOT EXISTS bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_reference VARCHAR(20) NOT NULL UNIQUE,
    passenger_id INT NOT NULL,
    bus_id INT NOT NULL,          -- Provided by teammates' Bus Search module
    schedule_id INT NULL,         -- Optional: if teammates use a separate schedule ID
    travel_date DATE NOT NULL,
    total_seats INT NOT NULL,
    total_fare DECIMAL(10, 2) NOT NULL,
    booking_status ENUM('CONFIRMED', 'CANCELLED') NOT NULL DEFAULT 'CONFIRMED',
    booked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    cancelled_at TIMESTAMP NULL DEFAULT NULL,

    CONSTRAINT fk_bookings_passenger
        FOREIGN KEY (passenger_id) REFERENCES passengers(passenger_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT chk_total_seats CHECK (total_seats >= 1),
    CONSTRAINT chk_total_fare CHECK (total_fare >= 0),

    INDEX idx_bookings_passenger (passenger_id),
    INDEX idx_bookings_bus_date (bus_id, travel_date)
) ENGINE=InnoDB;

-- 4. Booked Seats Table
-- Stores each individual seat linked to a booking
CREATE TABLE IF NOT EXISTS booked_seats (
    booked_seat_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    bus_id INT NOT NULL,
    travel_date DATE NOT NULL,
    seat_number VARCHAR(10) NOT NULL,
    seat_fare DECIMAL(10, 2) NOT NULL,
    seat_status ENUM('BOOKED', 'CANCELLED') NOT NULL DEFAULT 'BOOKED',

    -- Evaluates to 1 while BOOKED and NULL when CANCELLED.
    -- Because MySQL UNIQUE constraints allow multiple NULLs, cancelling a booking
    -- automatically frees the seat for another passenger while keeping booking history.
    active_flag TINYINT GENERATED ALWAYS AS (
        CASE WHEN seat_status = 'BOOKED' THEN 1 ELSE NULL END
    ) STORED,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_booked_seats_booking
        FOREIGN KEY (booking_id) REFERENCES bookings(booking_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    -- Prevents duplicate seat bookings on the same bus and date
    CONSTRAINT uq_active_seat UNIQUE (bus_id, travel_date, seat_number, active_flag),

    INDEX idx_booked_seats_lookup (bus_id, travel_date, seat_status)
) ENGINE=InnoDB;