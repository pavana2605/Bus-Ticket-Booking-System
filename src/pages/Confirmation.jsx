import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { apiRequest } from "../lib/api";

function Confirmation() {
  const location = useLocation();
  const navigate = useNavigate();
  const bookingId = location.state?.bookingId ?? location.state?.booking_id;
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(Boolean(bookingId));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!bookingId) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();

    async function loadSavedBooking() {
      try {
        const response = await apiRequest(
          `/bookings/${encodeURIComponent(bookingId)}`,
          { signal: controller.signal }
        );
        if (response?.success !== true || !response.data?.booking_reference) {
          throw new Error("The booking service did not return saved booking details.");
        }
        setBooking(response.data);
      } catch (requestError) {
        if (!controller.signal.aborted) setError(requestError.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadSavedBooking();
    return () => controller.abort();
  }, [bookingId]);

  const passenger = booking?.passenger || {};
  const seats = booking?.seats || [];
  const bookingStatus = booking?.booking_status;

  if (loading) {
    return (
      <>
        <Navbar />
        <section className="confirmation-page">
          <p role="status">Verifying your saved booking and loading ticket details...</p>
        </section>
      </>
    );
  }

  if (!booking) {
    return (
      <>
        <Navbar />
        <section className="confirmation-page">
          <h1>Ticket details are unavailable</h1>
          <p role="alert" className="api-message error">
            {error || "Open a saved ticket from My Bookings or start a new search."}
          </p>
          <Link to="/my-bookings">My Bookings</Link>
        </section>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <section className="confirmation-page">
        <div className="success-message">
          <div className="success-icon">{bookingStatus === "CANCELLED" ? "!" : "✓"}</div>
          <h1>{bookingStatus === "CANCELLED" ? "Booking Cancelled" : "Booking Confirmed!"}</h1>
          <p>
            {bookingStatus === "CANCELLED"
              ? "This booking and its seats are marked cancelled by the booking service."
              : "Your booking and reserved seats were confirmed by the booking service."}
          </p>
        </div>

        <div className="ticket-card">
          <div className="ticket-header">
            <h2>🚌 BusGo</h2>
            <span>BUS TICKET</span>
          </div>

          <div className="ticket-id">
            <p>Booking Reference</p>
            <h3>{booking.booking_reference}</h3>
          </div>

          <div className="ticket-route">
            <div>
              <small>FROM</small>
              <h2>{booking.source}</h2>
            </div>
            <span className="route-arrow">→</span>
            <div>
              <small>TO</small>
              <h2>{booking.destination}</h2>
            </div>
          </div>

          <hr />

          <div className="ticket-details">
            <div>
              <small>Passenger Name</small>
              <strong>{passenger.full_name}</strong>
            </div>
            <div>
              <small>Email Address</small>
              <strong>{passenger.email}</strong>
            </div>
            <div>
              <small>Phone Number</small>
              <strong>{passenger.phone}</strong>
            </div>
            <div>
              <small>Bus Operator</small>
              <strong>{booking.bus_name}</strong>
            </div>
            <div>
              <small>Bus Type</small>
              <strong>{booking.bus_type}</strong>
            </div>
            <div>
              <small>Journey Date</small>
              <strong>{booking.travel_date}</strong>
            </div>
            <div>
              <small>Departure</small>
              <strong>{booking.departure_time}</strong>
            </div>
            <div>
              <small>Arrival</small>
              <strong>{booking.arrival_time}</strong>
            </div>
            <div>
              <small>Selected Seats</small>
              <strong>{seats.map((seat) => seat.seat_number).join(", ")}</strong>
            </div>
            <div>
              <small>Booking Status</small>
              <strong>{bookingStatus}</strong>
            </div>
            <div>
              <small>Payment</small>
              <strong className="paid-status">Demo only — no payment was collected</strong>
            </div>
          </div>

          <div className="ticket-total">
            <span>Total Amount</span>
            <h2>₹{booking.total_fare}</h2>
          </div>

          <div className="ticket-footer">
            <p>Thank you for choosing BusGo!</p>
            <small>Have a safe and happy journey.</small>
          </div>
        </div>

        <div className="ticket-actions">
          <button className="download-ticket" onClick={() => window.print()}>
            Print / Save Ticket
          </button>
          <button className="home-ticket" onClick={() => navigate("/")}>
            Back to Home
          </button>
        </div>
      </section>
    </>
  );
}

export default Confirmation;
