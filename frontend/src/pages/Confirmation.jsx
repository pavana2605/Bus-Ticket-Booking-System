import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { fetchBookingByReference } from "../api";

function Confirmation() {
  const location = useLocation();
  const navigate = useNavigate();

  const searchParams = new URLSearchParams(location.search);
  const refParam = searchParams.get("ref") || "";

  const initialBooking = location.state?.booking || null;
  const initialMethod = location.state?.method || initialBooking?.method || "UPI";

  const [booking, setBooking] = useState(initialBooking);
  const [loading, setLoading] = useState(!initialBooking && Boolean(refParam));
  const [error, setError] = useState("");

  useEffect(() => {
    if (booking || !refParam) return;

    let active = true;
    async function loadBooking() {
      setLoading(true);
      setError("");
      try {
        const res = await fetchBookingByReference(refParam);
        if (active) {
          setBooking(res.data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Could not load booking details.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadBooking();
    return () => {
      active = false;
    };
  }, [booking, refParam]);

  if (loading) {
    return (
      <>
        <Navbar />
        <section className="confirmation-page">
          <div className="ticket-card">
            <p>Loading ticket details...</p>
          </div>
        </section>
      </>
    );
  }

  if (error || !booking) {
    return (
      <>
        <Navbar />
        <section className="confirmation-page">
          <div className="empty-bookings">
            <h2>Ticket Not Found</h2>
            <p>{error || "No booking reference was provided."}</p>
            <button onClick={() => navigate("/my-bookings")}>
              Go to My Bookings
            </button>
          </div>
        </section>
      </>
    );
  }

  const bookingReference = booking.booking_reference || booking.bookingId;
  const from = booking.from || booking.schedule?.source || "Bengaluru";
  const to = booking.to || booking.schedule?.destination || "Mysuru";
  const travelDate = booking.travel_date || booking.date || "Not specified";
  const passengerName =
    booking.passenger?.full_name || booking.passenger?.name || "Passenger";
  const passengerPhone = booking.passenger?.phone || "Not provided";
  const busName = booking.bus?.bus_name || booking.bus?.name || "BusGo Express";
  const busType = booking.bus?.bus_type || booking.bus?.type || "AC Sleeper";
  const totalFare = booking.total_fare ?? booking.totalPrice ?? 0;
  const status = booking.booking_status || "CONFIRMED";

  const seatList = Array.isArray(booking.seats)
    ? booking.seats.map((s) => (typeof s === "string" ? s : s.seat_number))
    : booking.selectedSeats || [];

  return (
    <>
      <Navbar />

      <section className="confirmation-page">
        <div className="success-message">
          <div className="success-icon">
            {status === "CANCELLED" ? "✕" : "✓"}
          </div>

          <h1>
            {status === "CANCELLED"
              ? "Booking Cancelled"
              : "Booking Confirmed!"}
          </h1>

          <p>
            {status === "CANCELLED"
              ? "This booking has been cancelled and its seats have been released."
              : "Your bus ticket has been saved and confirmed."}
          </p>
        </div>

        <div className="ticket-card">
          <div className="ticket-header">
            <h2>🚌 BusGo</h2>
            <span>BUS TICKET</span>
          </div>

          <div className="ticket-id">
            <p>Booking Reference</p>
            <h3>{bookingReference}</h3>
          </div>

          <div className="ticket-route">
            <div>
              <small>FROM</small>
              <h2>{from}</h2>
            </div>

            <span className="route-arrow">→</span>

            <div>
              <small>TO</small>
              <h2>{to}</h2>
            </div>
          </div>

          <hr />

          <div className="ticket-details">
            <div>
              <small>Passenger Name</small>
              <strong>{passengerName}</strong>
            </div>

            <div>
              <small>Phone Number</small>
              <strong>{passengerPhone}</strong>
            </div>

            <div>
              <small>Bus Operator</small>
              <strong>{busName}</strong>
            </div>

            <div>
              <small>Bus Type</small>
              <strong>{busType}</strong>
            </div>

            <div>
              <small>Journey Date</small>
              <strong>{travelDate}</strong>
            </div>

            <div>
              <small>Selected Seats</small>
              <strong>
                {seatList.length ? seatList.join(", ") : "Not specified"}
              </strong>
            </div>

            <div>
              <small>Payment Method</small>
              <strong>{initialMethod}</strong>
            </div>

            <div>
              <small>Booking Status</small>
              <strong
                className={status === "CANCELLED" ? "" : "paid-status"}
                style={
                  status === "CANCELLED" ? { color: "#B91C1C" } : undefined
                }
              >
                {status}
              </strong>
            </div>
          </div>

          <div className="ticket-total">
            <span>Total Amount</span>
            <h2>₹{totalFare}</h2>
          </div>

          <div className="ticket-footer">
            <p>Thank you for choosing BusGo!</p>
            <small>Have a safe and happy journey.</small>
          </div>
        </div>

        <div className="ticket-actions">
          <button
            className="download-ticket"
            onClick={() => window.print()}
          >
            Print / Save Ticket
          </button>

          <button
            className="home-ticket"
            onClick={() => navigate("/")}
          >
            Back to Home
          </button>
        </div>
      </section>
    </>
  );
}

export default Confirmation;
