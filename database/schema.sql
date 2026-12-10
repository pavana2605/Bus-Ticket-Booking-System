-- Create Database
CREATE DATABASE IF NOT EXISTS bus_booking;

USE bus_booking;

-- Bus Details
CREATE TABLE IF NOT EXISTS buses (
    bus_id INT AUTO_INCREMENT PRIMARY KEY,
    bus_name VARCHAR(100) NOT NULL,
    bus_number VARCHAR(20) UNIQUE NOT NULL,
    bus_type VARCHAR(50) NOT NULL,
    total_seats INT NOT NULL
);

-- Bus Schedules
CREATE TABLE IF NOT EXISTS schedules (
    schedule_id INT AUTO_INCREMENT PRIMARY KEY,
    bus_id INT NOT NULL,
    source VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    travel_date DATE NOT NULL,
    departure_time TIME NOT NULL,
    arrival_time TIME NOT NULL,
    fare DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (bus_id) REFERENCES buses(bus_id)
);

-- Passenger Details
CREATE TABLE IF NOT EXISTS passengers (
    passenger_id INT AUTO_INCREMENT PRIMARY KEY,
    passenger_name VARCHAR(100) NOT NULL,
    age INT NOT NULL,
    phone VARCHAR(15) NOT NULL,
    email VARCHAR(100)
);

-- Ticket Bookings
CREATE TABLE IF NOT EXISTS bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    passenger_id INT NOT NULL,
    schedule_id INT NOT NULL,
    seat_number INT NOT NULL,
    booking_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    booking_status VARCHAR(20) DEFAULT 'CONFIRMED',
    FOREIGN KEY (passenger_id) REFERENCES passengers(passenger_id),
    FOREIGN KEY (schedule_id) REFERENCES schedules(schedule_id),
    UNIQUE (schedule_id, seat_number)
);
-- Insert Sample Buses
INSERT INTO buses
(bus_name, bus_number, bus_type, total_seats)
VALUES
('KSRTC Express', 'KA01AB1234', 'AC Sleeper', 40),
('VRL Travels', 'KA02CD5678', 'Non AC Sleeper', 36),
('Orange Travels', 'KA03EF9012', 'AC Seater', 45);

-- Insert Sample Bus Schedules
INSERT INTO schedules
(bus_id, source, destination, travel_date,
 departure_time, arrival_time, fare)
VALUES
(1, 'Bengaluru', 'Chennai', '2026-12-15',
 '21:00:00', '05:00:00', 850.00),
(2, 'Bengaluru', 'Hyderabad', '2026-12-15',
 '20:00:00', '06:00:00', 1000.00),
(3, 'Bengaluru', 'Mysuru', '2026-12-15',
 '09:00:00', '12:00:00', 400.00);