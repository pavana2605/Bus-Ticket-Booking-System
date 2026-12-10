# Bus Ticket Booking Backend API

## Local setup

1. Use `backend/database.sql` as the single schema for this project. The older
   `database/schema.sql` included in the frontend/main ZIPs has incompatible
   passenger and booking tables; do not run it alongside this schema.
2. Create the tables in a fresh `bus_booking_db`, or migrate existing data to
   this schema before starting the API. The SQL uses `CREATE TABLE IF NOT
   EXISTS`; it does not migrate old table definitions.
3. Copy `.env.example` to `.env` and set the MySQL credentials.
4. Run `npm install`, then `npm run dev` from `backend/`.
5. The frontend should set `VITE_API_BASE_URL=http://localhost:5000/api`.
   During local development, the API enables CORS for the frontend.
6. To run the concurrency check, set `TEST_PASSENGER_ID` and
   `TEST_SCHEDULE_ID` to existing database IDs, then run
   `node testConcurrency.js` from `backend/` with an unbooked `S1` seat.

**Base URL:** `http://localhost:5000/api`

**JSON header:** `Content-Type: application/json`

## Endpoints

### Health

`GET /health`

Returns `success`, a message, the database connection state, and a timestamp.

### Search schedules

`GET /schedules?source=Bengaluru&destination=Mysuru&travel_date=2026-12-20`

All three query parameters are required. The date must be a real `YYYY-MM-DD`
date that is today or later.

```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "schedule_id": 5,
      "bus_id": 2,
      "bus_name": "Royal Express",
      "bus_type": "AC Seater",
      "total_seats": 40,
      "source": "Bengaluru",
      "destination": "Mysuru",
      "travel_date": "2026-12-20",
      "departure_time": "08:00:00",
      "arrival_time": "14:00:00",
      "fare": 550
    }
  ]
}
```

An empty result is a successful response with `count: 0` and `data: []`.

### Create or look up a passenger

`POST /passengers`

```json
{
  "full_name": "Aarav Sharma",
  "email": "aarav.sharma@example.com",
  "phone": "9876543210",
  "age": 21,
  "gender": "Male"
}
```

Required: `full_name`, `email`, `phone`. `age` (1-120) and `gender`
(`Male`, `Female`, or `Other`) are optional.

- `201`: use `response.data.passenger_id`.
- `409` duplicate email: reuse `response.existing_passenger.passenger_id`.

`GET /passengers?email=aarav.sharma@example.com` looks up a passenger by email.
`GET /passengers/:passengerId` looks up by ID.

### Get unavailable seats

`GET /bookings/booked-seats?schedule_id=5`

```json
{
  "success": true,
  "schedule_id": 5,
  "bus_id": 2,
  "travel_date": "2026-12-20",
  "booked_count": 2,
  "booked_seats": ["S1", "S2"]
}
```

### Create a booking

`POST /bookings`

```json
{
  "passenger_id": 1,
  "schedule_id": 5,
  "seat_numbers": ["S3", "S4"]
}
```

The backend reads bus, date, and per-seat fare from the selected schedule.
Do not send or trust a client-calculated fare. Up to 10 distinct seat labels
can be booked at once. Seat IDs are `S1` through `S<total_seats>` for the
selected bus. If a seat is already taken, the entire request is
rejected with `409` and `conflicting_seats`; simultaneous requests for the
same seat are protected by a database unique constraint.

`201` returns `data.booking_id`, `data.booking_reference`,
`data.booking_status`, `data.schedule_id`, `data.bus_id`,
`data.travel_date`, `data.fare_per_seat`, `data.total_fare`, `data.seats`,
and the passenger object.

### Booking history and cancellation

- `GET /bookings/:bookingId` returns one booking, passenger, and seat details.
- `GET /bookings/passenger/:passengerId` returns that passenger's bookings.
- `PATCH /bookings/:bookingId/cancel` cancels a booking and releases its seats.

Errors use JSON with `success: false` and a descriptive `message`. Invalid
input returns `400`; missing records return `404`; duplicate email or seats
return `409`.

## Frontend integration checklist

1. Replace the hard-coded buses in `BusResults` with `GET /schedules`. Map
   `from`, `to`, and `date` to `source`, `destination`, and `travel_date`.
   Carry the returned `schedule_id` in router state; use `fare`, `bus_name`,
   `bus_type`, and `total_seats` from that response. Build the `S1` through
   `S<total_seats>` seat choices from that count.
2. In `SeatSelection`, load unavailable seats from
   `GET /bookings/booked-seats?schedule_id=...`. Use the same seat labels when
   submitting a booking. Do not rely on the current hard-coded booked seat
   list.
3. On passenger submit, map the form's `name` to API field `full_name`, call
   `POST /passengers`, and retain the returned (or duplicate) `passenger_id`
   for payment/booking.
4. After the demo payment step, call `POST /bookings` with only
   `passenger_id`, `schedule_id`, and `seat_numbers`. Show the returned
   `booking_reference` as the ticket number.
5. Replace localStorage-only booking history with
   `GET /bookings/passenger/:passengerId`; use the cancel endpoint for ticket
   cancellation.

The API currently does not implement user login/registration, a payment
gateway, bus/schedule administration, or seat-map definitions. Keep those
features separate or agree on their API/schema before adding them. The
database member should load bus and future schedule rows into the schema in
`backend/database.sql`; frontend bus IDs and prices must come from those rows,
not mock data.
