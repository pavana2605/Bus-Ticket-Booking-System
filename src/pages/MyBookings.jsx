
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { apiRequest } from "../lib/api";

function MyBookings() {
  const navigate = useNavigate();
  const [passengerId] = useState(() =>
    window.localStorage.getItem("busgoPassengerId")
  );
  const validPassengerId = /^[1-9]\d*$/.test(passengerId || "");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(validPassengerId);
  const [error, setError] = useState(
    passengerId && !validPassengerId ? "The saved passenger ID is invalid." : ""
  );
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    if (!validPassengerId) return undefined;

    const controller = new AbortController();

    async function loadBookings() {
      try {
        const response = await apiRequest(
          `/bookings/passenger/${encodeURIComponent(passengerId)}`,
          { signal: controller.signal }
        );

        setBookings(
          response.data.map((booking) => ({
            ...booking,
            passenger: response.passenger
          }))
        );
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadBookings();
    return () => controller.abort();
  }, [passengerId, validPassengerId]);

  async function handleCancel(bookingId) {
    if (!window.confirm("Cancel this booking? Its seats will be released.")) return;

    setError("");
    setCancellingId(bookingId);

    try {
      await apiRequest(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {
        method: "PATCH"
      });
      setBookings((previous) =>
        previous.map((booking) =>
          booking.booking_id === bookingId
            ? { ...booking, booking_status: "CANCELLED" }
            : booking
        )
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <>
      <Navbar />

      <section className="my-bookings-page">

        <h1>My Bookings</h1>
        <p>View and manage your bus tickets.</p>

        {error && <p className="api-message error" role="alert">{error}</p>}
        {loading && <p role="status">Loading your bookings...</p>}

        {!loading && !validPassengerId ? (
          <div className="empty-bookings">
            <h2>No passenger profile found</h2>
            <p>Enter your passenger details during a booking to view tickets here.</p>
            <button onClick={() => navigate("/")}>Book a Bus</button>
          </div>
        ) : null}

        {!loading && validPassengerId && bookings.length === 0 && !error ? (

          <div className="empty-bookings">
            <h2>No Bookings Yet!</h2>
            <p>Your booked tickets will appear here.</p>

            <button onClick={() => navigate("/")}>
              Book a Bus
            </button>
          </div>

        ) : null}

        {!loading && bookings.length > 0 && (

          <div className="booking-list">

            {bookings.map((booking) => (

              <div className="booking-card" key={booking.booking_id}>

                <div className="booking-card-header">
                  <h2>{booking.bus_name || `Bus ${booking.bus_id}`}</h2>
                  <span>{booking.booking_status}</span>
                </div>

                <p className="booking-id">
                  Booking ID: {booking.booking_reference}
                </p>

                <div className="booking-route">
                  <div>
                    <small>FROM</small>
                    <h3>{booking.source || `Bus ${booking.bus_id}`}</h3>
                  </div>

                  <span>→</span>

                  <div>
                    <small>TO</small>
                    <h3>{booking.destination || `Schedule ${booking.schedule_id}`}</h3>
                  </div>
                </div>

                <div className="booking-info">

                  <div>
                    <small>Journey Date</small>
                    <strong>{booking.travel_date}</strong>
                  </div>

                  <div>
                    <small>Seats</small>
                    <strong>
                      {booking.seats.map((seat) => seat.seat_number).join(", ")}
                    </strong>
                  </div>

                  <div>
                    <small>Passenger</small>
                    <strong>{booking.passenger?.full_name || "Passenger"}</strong>
                  </div>

                  <div>
                    <small>Total Fare</small>
                    <strong className="booking-price">
                      ₹{booking.total_fare}
                    </strong>
                  </div>

                </div>

                <button
                  className="view-ticket-btn"
                  onClick={() => navigate("/confirmation", {
                    state: {
                      bookingId: booking.booking_id,
                      bookingReference: booking.booking_reference,
                      bookingStatus: booking.booking_status,
                      busId: booking.bus_id,
                      scheduleId: booking.schedule_id,
                      bus: {
                        name: booking.bus_name,
                        type: booking.bus_type
                      },
                      from: booking.source,
                      to: booking.destination,
                      date: booking.travel_date,
                      selectedSeats: booking.seats.map((seat) => seat.seat_number),
                      totalPrice: booking.total_fare,
                      passenger: booking.passenger
                    }
                  })}
                >
                  View Ticket
                </button>

                {booking.booking_status === "CONFIRMED" && (
                  <button
                    className="view-ticket-btn"
                    disabled={cancellingId === booking.booking_id}
                    onClick={() => handleCancel(booking.booking_id)}
                  >
                    {cancellingId === booking.booking_id ? "Cancelling..." : "Cancel Booking"}
                  </button>
                )}

              </div>

            ))}

          </div>

        )}

      </section>
    </>
  );
}

export default MyBookings;
