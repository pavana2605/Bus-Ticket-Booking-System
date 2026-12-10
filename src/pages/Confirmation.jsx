
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

function Confirmation() {
  const location = useLocation();
  const navigate = useNavigate();

  const booking = location.state;
  const passenger = booking?.passenger || {};
  const selectedSeats = booking?.selectedSeats || [];
  const bus = booking?.bus;
  const bookingStatus = booking?.bookingStatus || booking?.booking_status;

  if (!booking) {
    return (
      <>
        <Navbar />
        <section className="confirmation-page">
          <h1>Booking details are unavailable</h1>
          <p>Open a ticket from My Bookings or start a new search.</p>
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
          <div className="success-icon">✓</div>

          <h1>{bookingStatus === "CANCELLED" ? "Booking Cancelled" : "Booking Confirmed!"}</h1>

          <p>
            {bookingStatus === "CANCELLED"
              ? "This ticket has been cancelled."
              : "Your booking was confirmed by the booking service."}
          </p>
        </div>

        <div className="ticket-card">

          <div className="ticket-header">
            <h2>🚌 BusGo</h2>
            <span>BUS TICKET</span>
          </div>

          <div className="ticket-id">
            <p>Booking ID</p>
            <h3>{booking.bookingReference || booking.bookingId}</h3>
          </div>

          <div className="ticket-route">
            {(booking.from || booking.source) && (booking.to || booking.destination) ? (
              <>
                <div>
                  <small>FROM</small>
                  <h2>{booking.from || booking.source}</h2>
                </div>
                <span className="route-arrow">→</span>
                <div>
                  <small>TO</small>
                  <h2>{booking.to || booking.destination}</h2>
                </div>
              </>
            ) : (
              <div>
                <small>SCHEDULE</small>
                <h2>#{booking.scheduleId || booking.schedule_id}</h2>
              </div>
            )}
          </div>

          <hr />

          <div className="ticket-details">

            <div>
              <small>Passenger Name</small>
              <strong>{passenger.name || passenger.full_name || "Not available"}</strong>
            </div>

            <div>
              <small>Phone Number</small>
              <strong>{passenger.phone || "Not available"}</strong>
            </div>

            <div>
              <small>Bus Operator</small>
              <strong>{bus?.name || booking.bus_name || `Bus ${booking.busId || booking.bus_id}`}</strong>
            </div>

            <div>
              <small>Bus Type</small>
              <strong>{bus?.type || booking.bus_type || "Not available"}</strong>
            </div>

            <div>
              <small>Journey Date</small>
              <strong>{booking.date || booking.travel_date || "Not available"}</strong>
            </div>

            <div>
              <small>Selected Seats</small>
              <strong>
                {selectedSeats.length
                  ? selectedSeats.join(", ")
                  : "Not available"}
              </strong>
            </div>

            <div>
              <small>Payment</small>
              <strong className="paid-status">
                {booking.paymentStatus || "Not handled by this API"}
              </strong>
            </div>

          </div>

          <div className="ticket-total">
            <span>Total Amount</span>
            <h2>₹{booking.totalPrice ?? booking.total_fare}</h2>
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
