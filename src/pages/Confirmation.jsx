
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

function Confirmation() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    bus,
    selectedSeats = [],
    totalPrice = 0,
    from = "Bengaluru",
    to = "Mysuru",
    date = "",
    passenger = {},
    method = "UPI"
  } = location.state || {};

  const bookingId =
  location.state?.bookingId || "BUSGO-DEMO-001";

  return (
    <>
      <Navbar />

      <section className="confirmation-page">

        <div className="success-message">
          <div className="success-icon">✓</div>

          <h1>Booking Confirmed!</h1>

          <p>
            Your demo booking has been completed successfully.
          </p>
        </div>

        <div className="ticket-card">

          <div className="ticket-header">
            <h2>🚌 BusGo</h2>
            <span>BUS TICKET</span>
          </div>

          <div className="ticket-id">
            <p>Booking ID</p>
            <h3>{bookingId}</h3>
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
              <strong>{passenger.name || "Demo Passenger"}</strong>
            </div>

            <div>
              <small>Phone Number</small>
              <strong>{passenger.phone || "Not provided"}</strong>
            </div>

            <div>
              <small>Bus Operator</small>
              <strong>{bus?.name || "GreenLine Travels"}</strong>
            </div>

            <div>
              <small>Bus Type</small>
              <strong>{bus?.type || "AC Sleeper"}</strong>
            </div>

            <div>
              <small>Journey Date</small>
              <strong>{date || "Not specified"}</strong>
            </div>

            <div>
              <small>Selected Seats</small>
              <strong>
                {selectedSeats.length
                  ? selectedSeats.join(", ")
                  : "Not specified"}
              </strong>
            </div>

            <div>
              <small>Payment Method</small>
              <strong>{method}</strong>
            </div>

            <div>
              <small>Payment Status</small>
              <strong className="paid-status">
                Demo Payment Successful
              </strong>
            </div>

          </div>

          <div className="ticket-total">
            <span>Total Amount</span>
            <h2>₹{totalPrice}</h2>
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
