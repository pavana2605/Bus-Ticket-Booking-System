
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

function MyBookings() {
  const navigate = useNavigate();

  const bookings = JSON.parse(
    localStorage.getItem("myBookings") || "[]"
  );

  return (
    <>
      <Navbar />

      <section className="my-bookings-page">

        <h1>My Bookings</h1>
        <p>View and manage your bus tickets.</p>

        {bookings.length === 0 ? (

          <div className="empty-bookings">
            <h2>No Bookings Yet!</h2>
            <p>Your booked tickets will appear here.</p>

            <button onClick={() => navigate("/")}>
              Book a Bus
            </button>
          </div>

        ) : (

          <div className="booking-list">

            {bookings.map((booking, index) => (

              <div className="booking-card" key={booking.bookingId || index}>

                <div className="booking-card-header">
                  <h2>{booking.bus?.name || "GreenLine Travels"}</h2>
                  <span>Confirmed</span>
                </div>

                <p className="booking-id">
                  Booking ID: {booking.bookingId}
                </p>

                <div className="booking-route">
                  <div>
                    <small>FROM</small>
                    <h3>{booking.from || "Bengaluru"}</h3>
                  </div>

                  <span>→</span>

                  <div>
                    <small>TO</small>
                    <h3>{booking.to || "Mysuru"}</h3>
                  </div>
                </div>

                <div className="booking-info">

                  <div>
                    <small>Journey Date</small>
                    <strong>{booking.date || "Not specified"}</strong>
                  </div>

                  <div>
                    <small>Seats</small>
                    <strong>
                      {booking.selectedSeats?.join(", ") || "Not specified"}
                    </strong>
                  </div>

                  <div>
                    <small>Passenger</small>
                    <strong>{booking.passenger?.name || "Passenger"}</strong>
                  </div>

                  <div>
                    <small>Total Fare</small>
                    <strong className="booking-price">
                      ₹{booking.totalPrice}
                    </strong>
                  </div>

                </div>

                <button
                  className="view-ticket-btn"
                  onClick={() => navigate("/confirmation", {
                    state: booking
                  })}
                >
                  View Ticket
                </button>

              </div>

            ))}

          </div>

        )}

      </section>
    </>
  );
}

export default MyBookings;
