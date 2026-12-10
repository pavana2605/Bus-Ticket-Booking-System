import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { fetchBookedSeats, fetchBusById, fetchSchedules } from "../api";

function buildSeatRows(totalSeats) {
  const count = Number(totalSeats) > 0 ? Number(totalSeats) : 20;
  const rows = [];
  for (let i = 1; i <= count; i += 4) {
    const row = [];
    for (let j = i; j < i + 4 && j <= count; j++) {
      row.push(`S${j}`);
    }
    rows.push(row);
  }
  return rows;
}

function SeatSelection() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();

  const searchParams = new URLSearchParams(location.search);
  const scheduleIdParam = searchParams.get("schedule_id");
  const dateParam = searchParams.get("date");

  const [bus, setBus] = useState(location.state?.bus || null);
  const [schedule, setSchedule] = useState(location.state?.schedule || null);
  const [from, setFrom] = useState(
    location.state?.from || location.state?.schedule?.source || ""
  );
  const [to, setTo] = useState(
    location.state?.to || location.state?.schedule?.destination || ""
  );
  const [date, setDate] = useState(
    location.state?.date || dateParam || location.state?.schedule?.travel_date || ""
  );

  const [bookedSeats, setBookedSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSeatData() {
      setLoading(true);
      setError("");
      try {
        let currentBus = location.state?.bus || null;
        let currentSchedule = location.state?.schedule || null;
        let travelDate = location.state?.date || dateParam || "";

        if (!currentBus) {
          const busRes = await fetchBusById(id);
          const busData = busRes.data;
          const matchedSchedule =
            (scheduleIdParam &&
              busData.schedules?.find(
                (s) => String(s.schedule_id) === String(scheduleIdParam)
              )) ||
            (travelDate &&
              busData.schedules?.find((s) => s.travel_date === travelDate)) ||
            busData.schedules?.[0] ||
            null;

          if (!matchedSchedule) {
            const schedRes = await fetchSchedules({ bus_id: id });
            currentSchedule = schedRes.data?.[0] || null;
          } else {
            currentSchedule = matchedSchedule;
          }

          currentBus = {
            ...busData,
            id: busData.bus_id,
            name: busData.bus_name,
            type: busData.bus_type,
            price: currentSchedule ? Number(currentSchedule.fare) : 0,
            fare: currentSchedule ? Number(currentSchedule.fare) : 0,
            schedule_id: currentSchedule?.schedule_id || null,
          };

          if (currentSchedule) {
            travelDate = travelDate || currentSchedule.travel_date;
          }
        }

        if (active) {
          setBus(currentBus);
          setSchedule(currentSchedule);
          setFrom(
            location.state?.from ||
              currentSchedule?.source ||
              currentBus?.source ||
              ""
          );
          setTo(
            location.state?.to ||
              currentSchedule?.destination ||
              currentBus?.destination ||
              ""
          );
          setDate(travelDate);
        }

        if (travelDate) {
          const seatRes = await fetchBookedSeats(id, travelDate);
          if (active) {
            setBookedSeats(seatRes.booked_seats || []);
          }
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Failed to load seat availability.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSeatData();
    return () => {
      active = false;
    };
  }, [id, scheduleIdParam, dateParam, location.state]);

  const seatRows = useMemo(
    () => buildSeatRows(bus?.total_seats || 20),
    [bus?.total_seats]
  );

  function handleSeatClick(seat) {
    if (bookedSeats.includes(seat)) return;

    setSelectedSeats((previous) => {
      if (previous.includes(seat)) {
        return previous.filter((item) => item !== seat);
      }
      if (previous.length >= 10) {
        alert("You can select a maximum of 10 seats per booking.");
        return previous;
      }
      return [...previous, seat];
    });
  }

  const farePerSeat = Number(bus?.price || bus?.fare || schedule?.fare || 0);
  const totalPrice = Number((selectedSeats.length * farePerSeat).toFixed(2));

  return (
    <>
      <Navbar />

      <section className="seat-page">
        <h1>Select Your Seats</h1>

        {loading ? (
          <div className="seat-bus-info">
            <p>Loading live seat map from database...</p>
          </div>
        ) : error ? (
          <div className="seat-bus-info">
            <h2>Unable to Load Seats</h2>
            <p>{error}</p>
          </div>
        ) : (
          <>
            <div className="seat-bus-info">
              <h2>{bus?.name || bus?.bus_name}</h2>
              <p>
                {bus?.type || bus?.bus_type}
                {bus?.bus_number ? ` • ${bus.bus_number}` : ""}
              </p>
              {from && to && (
                <p>
                  Route: {from} → {to} | Date: {date}
                </p>
              )}
              <p>Price per seat: ₹{farePerSeat}</p>
            </div>

            <div className="seat-container">
              <div className="seat-layout">
                <div className="driver">
                  <span>🚌</span>
                  <strong>Driver</strong>
                </div>

                <div className="seat-grid">
                  {seatRows.map((row, index) => (
                    <div className="seat-row" key={index}>
                      {row.map((seat, seatIndex) => {
                        const isBooked = bookedSeats.includes(seat);
                        const isSelected = selectedSeats.includes(seat);

                        return (
                          <button
                            key={seat}
                            type="button"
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
                <span>
                  <i className="available-dot"></i> Available
                </span>
                <span>
                  <i className="selected-dot"></i> Selected
                </span>
                <span>
                  <i className="booked-dot"></i> Booked
                </span>
              </div>
            </div>

            <div className="booking-summary">
              <h2>Booking Summary</h2>

              <p>
                Selected Seats:{" "}
                {selectedSeats.length > 0
                  ? selectedSeats.join(", ")
                  : "No seats selected"}
              </p>

              <h3>Total Amount: ₹{totalPrice}</h3>

              <button
                className="continue-btn"
                disabled={selectedSeats.length === 0 || !date}
                onClick={() =>
                  navigate("/passenger", {
                    state: {
                      bus,
                      schedule,
                      selectedSeats,
                      totalPrice,
                      from,
                      to,
                      date,
                    },
                  })
                }
              >
                Continue
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}

export default SeatSelection;
