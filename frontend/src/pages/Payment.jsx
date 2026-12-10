import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { createBooking, savePassenger } from "../api";

function Payment() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    bus,
    schedule,
    selectedSeats = [],
    totalPrice = 0,
    from = "",
    to = "",
    date = "",
    passenger,
  } = location.state || {};

  const [method, setMethod] = useState("UPI");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [hasSeatConflict, setHasSeatConflict] = useState(false);

  if (!bus || !passenger || selectedSeats.length === 0 || !date) {
    return (
      <>
        <Navbar />
        <section className="payment-page">
          <h1>Complete Your Payment</h1>
          <p>Booking information is missing. Please select a bus and seats first.</p>
          <div className="empty-bookings">
            <h2>No Active Booking</h2>
            <p>Start by selecting a bus, seats, and passenger details.</p>
            <button onClick={() => navigate("/buses")}>Browse Buses</button>
          </div>
        </section>
      </>
    );
  }

  async function handlePayment() {
    if (submitting) return;

    setSubmitting(true);
    setError("");
    setHasSeatConflict(false);

    try {
      // 1. Save passenger record in Supabase (or reuse/update existing by email)
      const savedPassenger = await savePassenger(passenger);

      // 2. Create booking & booked_seats records in Supabase
      const busId = Number(bus.bus_id || bus.id);
      const scheduleId = schedule?.schedule_id || bus.schedule_id || null;
      const farePerSeat = Number(bus.fare || bus.price || schedule?.fare);

      const bookingResponse = await createBooking({
        passenger_id: savedPassenger.passenger_id,
        bus_id: busId,
        schedule_id: scheduleId,
        travel_date: date,
        seat_numbers: selectedSeats,
        fare_per_seat: farePerSeat,
      });

      const confirmedBooking = {
        ...bookingResponse.data,
        from: from || bookingResponse.data.schedule?.source || "",
        to: to || bookingResponse.data.schedule?.destination || "",
        method,
      };

      navigate(
        `/confirmation?ref=${encodeURIComponent(confirmedBooking.booking_reference)}`,
        {
          state: {
            booking: confirmedBooking,
            method,
          },
        }
      );
    } catch (err) {
      if (err.status === 409) {
        setHasSeatConflict(true);
      }
      setError(
        err.message || "Could not complete booking. Please verify your details and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Navbar />

      <section className="payment-page">
        <h1>Complete Your Payment</h1>
        <p>Choose your preferred payment method.</p>

        <div className="payment-card">
          <h2>Booking Summary</h2>

          <p>Bus: {bus.name || bus.bus_name}</p>
          <p>
            Route: {from} → {to}
          </p>
          <p>Journey Date: {date}</p>
          <p>Seats: {selectedSeats.join(", ")}</p>
          <p>Passenger: {passenger.name}</p>

          <h2 className="payment-total">Total Amount: ₹{totalPrice}</h2>

          <h3>Select Payment Method</h3>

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

          {error && (
            <div
              style={{
                marginTop: "16px",
                padding: "12px 14px",
                borderRadius: "8px",
                background: "#FEE2E2",
                color: "#991B1B",
                fontSize: "14px",
              }}
            >
              {error}
              {hasSeatConflict && (
                <div style={{ marginTop: "10px" }}>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/seats/${bus.bus_id || bus.id}?schedule_id=${schedule?.schedule_id || bus.schedule_id || ""}&date=${date}`,
                        { state: { bus, schedule, from, to, date } }
                      )
                    }
                    style={{
                      padding: "8px 14px",
                      background: "#12372A",
                      color: "#fff",
                      border: "none",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontWeight: "bold",
                    }}
                  >
                    Re-select Seats
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            className="pay-btn"
            onClick={handlePayment}
            disabled={submitting}
          >
            {submitting ? "Confirming Booking..." : `Pay Now ₹${totalPrice}`}
          </button>
        </div>
      </section>
    </>
  );
}

export default Payment;
