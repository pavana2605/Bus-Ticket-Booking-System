import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { apiRequest } from "../lib/api";

function Payment() {
  const location = useLocation();
  const navigate = useNavigate();
  const submitLock = useRef(false);

  const {
    bus,
    selectedSeats = [],
    totalPrice = 0,
    from = "Bengaluru",
    to = "Mysuru",
    date = "",
    passenger,
    passengerId
  } = location.state || {};

  const [method, setMethod] = useState("UPI");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [seatConflict, setSeatConflict] = useState(false);

  async function handlePayment() {
    if (submitLock.current) return;
    submitLock.current = true;
    setError("");
    setSeatConflict(false);
    setSubmitting(true);

    try {
      // The booking API contract accepts only passenger, schedule and seat IDs.
      // It verifies the schedule and calculates fare from MySQL in its transaction.
      const response = await apiRequest("/bookings", {
        method: "POST",
        body: {
          passenger_id: passengerId,
          schedule_id: bus.scheduleId,
          seat_numbers: selectedSeats
        }
      });
      const confirmedBooking = response?.data;

      if (
        response?.success !== true ||
        !confirmedBooking?.booking_id ||
        !confirmedBooking?.booking_reference ||
        confirmedBooking?.booking_status !== "CONFIRMED"
      ) {
        throw new Error("The booking service did not confirm a saved booking. Please check your bookings before retrying.");
      }

      // Ticket content is loaded from GET /bookings/:bookingId on the next page,
      // so it is only shown after the server confirms the committed booking.
      navigate("/confirmation", {
        state: { bookingId: confirmedBooking.booking_id }
      });
    } catch (requestError) {
      setError(requestError.message);
      setSeatConflict(requestError.status === 409);
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  if (!bus || !passengerId || selectedSeats.length === 0 || !passenger) {
    return (
      <>
        <Navbar />
        <section className="payment-page">
          <h1>Booking details are missing</h1>
          <p>Choose a schedule, seats, and passenger details before booking.</p>
          <Link to="/">Start a new search</Link>
        </section>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <section className="payment-page">
        <h1>Complete Your Payment</h1>
        <p>This is a demo step; no real payment will be collected.</p>

        <div className="payment-card">
          <h2>Booking Summary</h2>
          <p>Bus: {bus.name}</p>
          <p>Route: {from} → {to}</p>
          <p>Journey Date: {date}</p>
          <p>Seats: {selectedSeats.join(", ")}</p>
          <h2 className="payment-total">Total Amount: ₹{totalPrice}</h2>
          <h3>Select Demo Payment Method</h3>

          {error && <p className="api-message error" role="alert">{error}</p>}
          {seatConflict && (
            <Link
              to={`/seats/${bus.scheduleId}?${new URLSearchParams({ from, to, date })}`}
              state={{ bus, from, to, date }}
            >
              Choose different seats
            </Link>
          )}

          <label className="payment-option">
            <input
              type="radio"
              name="payment"
              value="UPI"
              checked={method === "UPI"}
              onChange={(e) => setMethod(e.target.value)}
            />
            UPI Payment
          </label>

          <label className="payment-option">
            <input
              type="radio"
              name="payment"
              value="Card"
              checked={method === "Card"}
              onChange={(e) => setMethod(e.target.value)}
            />
            Credit / Debit Card
          </label>

          <label className="payment-option">
            <input
              type="radio"
              name="payment"
              value="Net Banking"
              checked={method === "Net Banking"}
              onChange={(e) => setMethod(e.target.value)}
            />
            Net Banking
          </label>

          <button className="pay-btn" onClick={handlePayment} disabled={submitting}>
            {submitting ? "Confirming booking..." : `Confirm booking (demo) - ₹${totalPrice}`}
          </button>
        </div>
      </section>
    </>
  );
}

export default Payment;
