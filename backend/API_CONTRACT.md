# Bus Ticket Booking Backend — API Contract (Member 3)

**Base URL (Local):** `http://localhost:5000/api`  
**Base URL (Team Wi-Fi):** `http://<MEMBER3_LOCAL_IP>:5000/api`  
**Headers for POST/PATCH:** `Content-Type: application/json`

---

## Integration Flow for Teammates

1. **Seat Selection Page (Member 2):** Call `GET /api/bookings/booked-seats?bus_id=101&travel_date=2026-12-20` to grey out already-booked seats.
2. **Passenger Details Form (Member 1 / 4):** Call `POST /api/passengers`.
   - If status is `201`, use `response.data.passenger_id`.
   - If status is `409` (email already exists), reuse `response.existing_passenger.passenger_id`.
3. **Confirm Booking Button:** Call `POST /api/bookings` passing `passenger_id`, `bus_id`, `schedule_id` (optional), `travel_date`, `seat_numbers`, and `fare_per_seat`.
4. **Ticket Confirmation / History Page (Member 4):** Call `GET /api/bookings/:bookingId` or `GET /api/bookings/passenger/:passengerId`.
5. **Cancel Ticket Button:** Call `PATCH /api/bookings/:bookingId/cancel`.

---

## Endpoints Reference

### 1. Health Check
- **GET** `/api/health`
- **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Bus Ticket Booking Backend is running",
  "database": "connected"
}
```

### 2. Create Passenger
- **POST** `/api/passengers`
- **Request Body:**
```json
{
  "full_name": "Aarav Sharma",
  "email": "aarav.sharma@example.com",
  "phone": "+91-9876543210",
  "age": 21,
  "gender": "Male"
}
```
*(Required: `full_name`, `email`, `phone`. Optional: `age` 1-120, `gender`: `"Male" | "Female" | "Other"`.)*
- **Success (`201 Created`):** Returns `{ "success": true, "data": { "passenger_id": 1, ... } }`.
- **Duplicate Email (`409 Conflict`):** Returns `{ "success": false, "existing_passenger": { "passenger_id": 1, ... } }`.

### 3. Get Passenger by Email or ID
- **GET** `/api/passengers?email=aarav.sharma@example.com`
- **GET** `/api/passengers/:passengerId`
- **Success (`200 OK`):** Returns passenger object in `data`.

### 4. Get Already-Booked Seats (For Seat Map UI)
- **GET** `/api/bookings/booked-seats?bus_id=101&travel_date=2026-12-20`
- **Success (`200 OK`):**
```json
{
  "success": true,
  "bus_id": 101,
  "travel_date": "2026-12-20",
  "booked_count": 2,
  "booked_seats": ["A1", "A2"]
}
```

### 5. Create Booking
- **POST** `/api/bookings`
- **Request Body:**
```json
{
  "passenger_id": 1,
  "bus_id": 101,
  "schedule_id": 5,
  "travel_date": "2026-12-20",
  "seat_numbers": ["A1", "A2"],
  "fare_per_seat": 450
}
```
*(Note: `schedule_id` is optional; `travel_date` must be `YYYY-MM-DD` and not in the past; max 10 seats per booking.)*
- **Success (`201 Created`):**
```json
{
  "success": true,
  "message": "Booking confirmed successfully.",
  "data": {
    "booking_id": 1,
    "booking_reference": "BUS-20261220-A3F91C",
    "booking_status": "CONFIRMED",
    "bus_id": 101,
    "schedule_id": 5,
    "travel_date": "2026-12-20",
    "total_seats": 2,
    "fare_per_seat": 450,
    "total_fare": 900,
    "seats": ["A1", "A2"],
    "passenger": { "passenger_id": 1, "full_name": "Aarav Sharma", "email": "aarav.sharma@example.com", "phone": "+91-9876543210" }
  }
}
```
- **Seat Already Taken (`409 Conflict`):** Returns `conflicting_seats` array and rolls back the entire booking.

### 6. Get Single Booking Details
- **GET** `/api/bookings/:bookingId`
- **Success (`200 OK`):** Returns booking metadata, nested `passenger` object, and `seats` array.

### 7. Get All Bookings for a Passenger
- **GET** `/api/bookings/passenger/:passengerId`
- **Success (`200 OK`):** Returns `passenger`, `count`, and `data` array of bookings (newest first).

### 8. Cancel Booking
- **PATCH** `/api/bookings/:bookingId/cancel`
- **Success (`200 OK`):** Marks booking `CANCELLED` and immediately releases seats for rebooking.