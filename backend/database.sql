CREATE DATABASE IF NOT EXISTS bus_booking_db;
USE bus_booking_db;

CREATE TABLE IF NOT EXISTS buses (
    bus_id INT AUTO_INCREMENT PRIMARY KEY,
    bus_name VARCHAR(100) NOT NULL,
    bus_number VARCHAR(20) NOT NULL UNIQUE,
    bus_type VARCHAR(50) NOT NULL,
    total_seats INT NOT NULL,
    CONSTRAINT chk_bus_total_seats CHECK (total_seats > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS schedules (
    schedule_id INT AUTO_INCREMENT PRIMARY KEY,
    bus_id INT NOT NULL,
    source VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    travel_date DATE NOT NULL,
    departure_time TIME NOT NULL,
    arrival_time TIME NOT NULL,
    fare DECIMAL(10, 2) NOT NULL,
    CONSTRAINT fk_schedules_bus
        FOREIGN KEY (bus_id) REFERENCES buses(bus_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_schedule_fare CHECK (fare > 0),
    CONSTRAINT uq_bus_schedule UNIQUE (bus_id, travel_date, departure_time),
    CONSTRAINT uq_schedule_trip UNIQUE (schedule_id, bus_id, travel_date),
    INDEX idx_schedules_search (source, destination, travel_date)
) ENGINE=InnoDB;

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

CREATE TABLE IF NOT EXISTS bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_reference VARCHAR(20) NOT NULL UNIQUE,
    passenger_id INT NOT NULL,
    bus_id INT NOT NULL,
    schedule_id INT NOT NULL,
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
    CONSTRAINT fk_bookings_schedule
        FOREIGN KEY (schedule_id, bus_id, travel_date)
        REFERENCES schedules(schedule_id, bus_id, travel_date)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_total_seats CHECK (total_seats >= 1),
    CONSTRAINT chk_total_fare CHECK (total_fare > 0),
    INDEX idx_bookings_passenger (passenger_id),
    INDEX idx_bookings_bus_date (bus_id, travel_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booked_seats (
    booked_seat_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    schedule_id INT NOT NULL,
    bus_id INT NOT NULL,
    travel_date DATE NOT NULL,
    seat_number VARCHAR(10) NOT NULL,
    seat_fare DECIMAL(10, 2) NOT NULL,
    seat_status ENUM('BOOKED', 'CANCELLED') NOT NULL DEFAULT 'BOOKED',
    -- NULL for cancelled seats, allowing the same trip seat to be booked again.
    active_flag TINYINT GENERATED ALWAYS AS (
        CASE WHEN seat_status = 'BOOKED' THEN 1 ELSE NULL END
    ) STORED,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_booked_seats_booking
        FOREIGN KEY (booking_id) REFERENCES bookings(booking_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_booked_seats_schedule
        FOREIGN KEY (schedule_id, bus_id, travel_date)
        REFERENCES schedules(schedule_id, bus_id, travel_date)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT uq_active_schedule_seat
        UNIQUE (schedule_id, seat_number, active_flag),
    INDEX idx_booked_seats_lookup (schedule_id, seat_status)
) ENGINE=InnoDB;
