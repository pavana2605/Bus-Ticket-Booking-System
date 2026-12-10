import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import {
  cancelBookingById,
  fetchAllBookings,
  fetchBookingByReference,
} from "../api";

function MyBookings() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [referenceQuery, setReferenceQuery] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  async function loadAllBookings() {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAllBookings();
      setBookings(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchAllBookings()
      .then((res) => {
        if (active) setBookings(res.data || []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load bookings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSearchByReference(e) {
    e.preventDefault();
    const trimmed = referenceQuery.trim().toUpperCase();
    if (!trimmed) {
      loadAllBookings();
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetchBookingByReference(trimmed);
      setBookings(res.data ? [res.data] : []);
    } catch (err) {
      if (err.status === 404) {
        setBookings([]);
      } else {
        setError(err.message || "Failed to look up booking reference.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelBooking(booking) {
    const confirmed = window.confirm(
      `Are you sure you want to cancel booking ${booking.booking_reference}?`
    );
    if (!confirmed) return;

    setCancellingId(booking.booking_id);
    try {
      await cancelBookingById(booking.booking_id);
      setBookings((prev) =>
        prev.map((item) =>
          item.booking_id === booking.booking_id
            ? {
                ...item,
                booking_status: "CANCELLED",
                seats: item.seats.map((s) => ({
                  ...s,
                  seat_status: "CANCELLED",
                })),
              }
            : item
        )
      );
    } catch (err) {
      alert(err.message || "Failed to cancel booking.");
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <>
      <Navbar />

      <section className="my-bookings-page">
        <h1>My Bookings</h1>
        <p>View, retrieve by booking reference, and manage your bus tickets.</p>

        <form
          onSubmit={handleSearchByReference}
          style={{
            display: "flex",
            gap: "10px",
            marginBottom: "25px",
            flexWrap: "wrap",
          }}
        >
          <input
            type="text"
            placeholder="Enter Booking Reference (e.g. BUS-20261215-A1B2C3)"
            value={referenceQuery}
            onChange={(e) => setReferenceQuery(e.target.value)}
            style={{
              flex: "1",
              minWidth: "240px",
              padding: "13px 15px",
              border: "1px solid #ddd",
              borderRadius: "9px",
              background: "white",
              fontSize: "14px",
              color: "#18392D",
              outline: "none",
            }}
          />
          <button
            type="submit"
            className="view-ticket-btn"
          >
            Find Booking
          </button>
          {referenceQuery && (
            <button
              type="button"
              onClick={() => {
                setReferenceQuery("");
                loadAllBookings();
              }}
              style={{
                background: "#12372A",
                color: "white",
                border: "none",
                padding: "13px 20px",
                borderRadius: "8px",
                fontWeight: "bold",
                cursor: "pointer",
              }}
            >
              Show All
            </button>
          )}
        </form>

        {loading ? (
          <div className="empty-bookings">
            <h2>Loading Bookings...</h2>
            <p>Fetching your saved tickets from Supabase.</p>
          </div>
        ) : error ? (
          <div className="empty-bookings">
            <h2>Error Loading Bookings</h2>
            <p>{error}</p>
            <button onClick={loadAllBookings}>Retry</button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="empty-bookings">
            <h2>No Bookings Found!</h2>
            <p>
              {referenceQuery
                ? `No booking found matching "${referenceQuery.trim()}".`
                : "Your booked tickets will appear here."}
            </p>

            <button onClick={() => navigate("/")}>Book a Bus</button>
          </div>
        ) : (
          <div className="booking-list">
            {bookings.map((booking) => {
              const isCancelled = booking.booking_status === "CANCELLED";
              const seatLabels = (booking.seats || []).map((s) =>
                typeof s === "string" ? s : s.seat_number
              );

              return (
                <div className="booking-card" key={booking.booking_id}>
                  <div className="booking-card-header">
                    <h2>{booking.bus?.bus_name || "BusGo Express"}</h2>
                    <span
                      style={
                        isCancelled
                          ? { background: "#FEE2E2", color: "#991B1B" }
                          : undefined
                      }
                    >
                      {booking.booking_status || "CONFIRMED"}
                    </span>
                  </div>

                  <p className="booking-id">
                    Booking Reference: {booking.booking_reference}
                  </p>

                  <div className="booking-route">
                    <div>
                      <small>FROM</small>
                      <h3>{booking.schedule?.source || "Bengaluru"}</h3>
                    </div>

                    <span>→</span>

                    <div>
                      <small>TO</small>
                      <h3>{booking.schedule?.destination || "Mysuru"}</h3>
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
                        {seatLabels.length
                          ? seatLabels.join(", ")
                          : "Not specified"}
                      </strong>
                    </div>

                    <div>
                      <small>Passenger</small>
                      <strong>
                        {booking.passenger?.full_name || "Passenger"}
                      </strong>
                    </div>

                    <div>
                      <small>Total Fare</small>
                      <strong className="booking-price">
                        ₹{booking.total_fare}
                      </strong>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                    <button
                      className="view-ticket-btn"
                      onClick={() =>
                        navigate(
                          `/confirmation?ref=${encodeURIComponent(booking.booking_reference)}`,
                          {
                            state: { booking },
                          }
                        )
                      }
                    >
                      View Ticket
                    </button>

                    {!isCancelled && (
                      <button
                        type="button"
                        disabled={cancellingId === booking.booking_id}
                        onClick={() => handleCancelBooking(booking)}
                        style={{
                          background: "#12372A",
                          color: "white",
                          border: "none",
                          padding: "13px 25px",
                          borderRadius: "8px",
                          fontWeight: "bold",
                          cursor: "pointer",
                        }}
                      >
                        {cancellingId === booking.booking_id
                          ? "Cancelling..."
                          : "Cancel Booking"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

export default MyBookings;
