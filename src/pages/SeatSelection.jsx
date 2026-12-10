
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { apiRequest, mapSchedule } from "../lib/api";

function SeatSelection() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const routeBus = location.state?.bus || null;
  const params = new URLSearchParams(location.search);
  const from = location.state?.from || params.get("from") || "";
  const to = location.state?.to || params.get("to") || "";
  const date = location.state?.date || params.get("date") || "";
  const [bus, setBus] = useState(routeBus);
  const [bookedSeats, setBookedSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const seatRows = useMemo(() => {
    if (!bus) return [];

    return Array.from({ length: Math.ceil(bus.seats / 4) }, (_, rowIndex) => {
      const firstSeat = rowIndex * 4 + 1;
      const rowSeatCount = Math.min(4, bus.seats - rowIndex * 4);

      return Array.from({ length: rowSeatCount }, (_, seatIndex) => `S${firstSeat + seatIndex}`);
    });
  }, [bus]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSeats() {
      try {
        let selectedBus = routeBus;

        if (!selectedBus) {
          if (!from || !to || !date) {
            throw new Error("Return to the search page and choose a schedule first.");
          }

          const query = new URLSearchParams({
            source: from,
            destination: to,
            travel_date: date
          });
          const schedules = await apiRequest(`/schedules?${query}`, {
            signal: controller.signal
          });
          const schedule = schedules.data.find(
            (item) => String(item.schedule_id) === id
          );

          if (!schedule) {
            throw new Error("This schedule is no longer available.");
          }

          selectedBus = mapSchedule(schedule);
          setBus(selectedBus);
        }

        const response = await apiRequest(
          `/bookings/booked-seats?schedule_id=${encodeURIComponent(selectedBus.scheduleId)}`,
          { signal: controller.signal }
        );
        setBookedSeats(response.booked_seats);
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

    loadSeats();
    return () => controller.abort();
  }, [date, from, id, routeBus, to]);

  function handleSeatClick(seat) {
    if (bookedSeats.includes(seat)) return;
    if (!selectedSeats.includes(seat) && selectedSeats.length >= 10) return;

    setSelectedSeats((previous) =>
      previous.includes(seat)
        ? previous.filter((item) => item !== seat)
        : [...previous, seat]
    );
  }

  const totalPrice = selectedSeats.length * (bus?.price || 0);

  return (
    <>
      <Navbar />

      <section className="seat-page">

        <h1>Select Your Seats</h1>

        {loading && <p role="status">Loading seat availability...</p>}
        {error && <p className="api-message error" role="alert">{error}</p>}

        {!loading && !error && bus && <div className="seat-bus-info">
          <h2>{bus.name}</h2>
          <p>{bus.type}</p>
          <p>Price per seat: ₹{bus.price}</p>
        </div>}

        {!loading && !error && bus && <div className="seat-container">

          <div className="seat-layout">

            <div className="driver">
              <span>🚌</span>
              <strong>Driver</strong>
            </div>

            <div className="seat-grid">

              {seatRows.map((row) => (
                <div className="seat-row" key={row[0]}>

                  {row.map((seat, seatIndex) => {

                    const isBooked = bookedSeats.includes(seat);
                    const isSelected = selectedSeats.includes(seat);

                    return (
                      <button
                        key={seat}
                        className={`seat ${
                          isBooked
                            ? "booked"
                            : isSelected
                            ? "selected"
                            : "available"
                        } ${seatIndex === 2 ? "aisle-gap" : ""}`}
                        disabled={isBooked}
                        onClick={() => handleSeatClick(seat)}
                      >
                        {seat}
                      </button>
                    );
                  })}

                </div>
              ))}

            </div>

          </div>

          <div className="seat-legend">
            <span><i className="available-dot"></i> Available</span>
            <span><i className="selected-dot"></i> Selected</span>
            <span><i className="booked-dot"></i> Booked</span>
          </div>

        </div>}

        {!loading && !error && bus && <div className="booking-summary">

          <h2>Booking Summary</h2>

          <p>
            Selected Seats:{" "}
            {selectedSeats.length > 0
              ? selectedSeats.join(", ")
              : "No seats selected"}
          </p>
          {selectedSeats.length >= 10 && (
            <p>You can book up to 10 seats in one booking.</p>
          )}

          <h3>Total Amount: ₹{totalPrice}</h3>

          <button
            className="continue-btn"
            disabled={selectedSeats.length === 0}
            onClick={() =>
              navigate("/passenger", {
                state: {
                  bus,
                  selectedSeats,
                  totalPrice,
                  from,
                  to,
                  date
                }
              })
            }
          >
            Continue
          </button>

        </div>}

      </section>
    </>
  );
}

export default SeatSelection;
