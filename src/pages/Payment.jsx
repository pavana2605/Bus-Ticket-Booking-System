
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import Navbar from "../components/Navbar";
import { apiRequest } from "../lib/api";

function Payment() {
  const location = useLocation();
  const navigate = useNavigate();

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
    setError("");
    setSeatConflict(false);
    setSubmitting(true);

    try {
      const response = await apiRequest("/bookings", {
        method: "POST",
        body: {
          passenger_id: passengerId,
          schedule_id: bus.scheduleId,
          seat_numbers: selectedSeats
        }
      });
      const confirmedBooking = response.data;

      navigate("/confirmation", {
        state: {
          bookingId: confirmedBooking.booking_id,
          bookingReference: confirmedBooking.booking_reference,
          bookingStatus: confirmedBooking.booking_status,
          scheduleId: confirmedBooking.schedule_id,
          busId: confirmedBooking.bus_id,
          bus,
          selectedSeats: confirmedBooking.seats,
          totalPrice: confirmedBooking.total_fare,
          from,
          to,
          date: confirmedBooking.travel_date,
          passenger,
          method,
          paymentStatus: "Demo only - no payment was collected"
        }
      });
    } catch (requestError) {
      setError(requestError.message);
      setSeatConflict(requestError.status === 409);
    } finally {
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

          <h2 className="payment-total">
            Total Amount: ₹{totalPrice}
          </h2>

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

          <button
            className="pay-btn"
            onClick={handlePayment}
            disabled={submitting}
          >
            {submitting ? "Confirming booking..." : `Confirm booking (demo) - ₹${totalPrice}`}
          </button>

        </div>
      </section>
    </>
  );
}

export default Payment;
