// Simulates 5 users trying to book the exact same seat at the exact same millisecond.
// Requires Node.js v18+ (uses built-in fetch).

const API_URL =
  process.env.BOOKING_API_URL || 'http://localhost:5000/api/bookings';

const bookingPayload = {
  passenger_id: Number(process.env.TEST_PASSENGER_ID || 1),
  schedule_id: Number(process.env.TEST_SCHEDULE_ID || 1),
  seat_numbers: ['S1'],
};

async function sendBookingAttempt(userNumber) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bookingPayload),
  });

  const body = await response.json();
  return {
    user: `User ${userNumber}`,
    status: response.status,
    result: body.success ? `BOOKED (${body.data.booking_reference})` : body.message,
  };
}

async function runConcurrencyTest() {
  console.log(
    `Firing 5 simultaneous booking requests for schedule ${bookingPayload.schedule_id}, seat S1...\n`
  );

  try {
    // Promise.all sends all 5 HTTP requests in parallel
    const results = await Promise.all([
      sendBookingAttempt(1),
      sendBookingAttempt(2),
      sendBookingAttempt(3),
      sendBookingAttempt(4),
      sendBookingAttempt(5),
    ]);

    console.table(results);

    const confirmedCount = results.filter((r) => r.status === 201).length;
    const rejectedCount = results.filter((r) => r.status === 409).length;

    console.log(`\nConfirmed (201): ${confirmedCount} | Blocked Duplicates (409): ${rejectedCount}`);

    if (confirmedCount === 1 && rejectedCount === 4) {
      console.log('PASS: Exactly 1 user got Seat B1 and 4 duplicate attempts were blocked!');
    } else {
      console.log('CHECK: If Seat S1 was already booked from an earlier run, change seat_numbers to ["S2"] and run again.');
    }
  } catch (error) {
    console.error('Could not connect to server. Make sure "npm run dev" is running:', error.message);
  }
}

runConcurrencyTest();