import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { calculateDuration, fetchSchedules, formatTime12h } from "../api";

function BusResults() {
  const location = useLocation();
  const navigate = useNavigate();

  const params = new URLSearchParams(location.search);
  const from = params.get("from") || "";
  const to = params.get("to") || "";
  const date = params.get("date") || "";

  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSchedules() {
      setLoading(true);
      setError("");
      try {
        const res = await fetchSchedules({
          source: from || undefined,
          destination: to || undefined,
          travel_date: date || undefined,
        });
        if (active) {
          setBuses(res.data || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Failed to load available buses.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSchedules();
    return () => {
      active = false;
    };
  }, [from, to, date]);

  async function handleShowAllSchedules() {
    navigate("/buses");
  }

  return (
    <>
      <Navbar />

      <section className="results-page">
        <h1>Available Buses</h1>

        <div className="route-info">
          {from && to ? `${from} → ${to}` : "All Available Routes"}
        </div>

        <p className="travel-date">
          Journey Date: {date || "All Scheduled Dates"}
        </p>

        {loading && <p className="bus-count">Loading buses from database...</p>}

        {!loading && error && (
          <div className="empty-bookings">
            <h2>Unable to Load Buses</h2>
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>Retry</button>
          </div>
        )}

        {!loading && !error && (
          <>
            <p className="bus-count">
              {buses.length} {buses.length === 1 ? "Bus" : "Buses"} Found
            </p>

            {buses.length === 0 ? (
              <div className="empty-bookings">
                <h2>No Buses Found</h2>
                <p>
                  No schedules matched your search. Try viewing all available
                  schedules or picking another date.
                </p>
                <button onClick={handleShowAllSchedules}>
                  View All Available Buses
                </button>
              </div>
            ) : (
              buses.map((schedule) => {
                const normalizedBus = {
                  id: schedule.bus_id,
                  bus_id: schedule.bus_id,
                  schedule_id: schedule.schedule_id,
                  name: schedule.bus_name,
                  bus_name: schedule.bus_name,
                  bus_number: schedule.bus_number,
                  type: schedule.bus_type,
                  bus_type: schedule.bus_type,
                  departure: formatTime12h(schedule.departure_time),
                  arrival: formatTime12h(schedule.arrival_time),
                  duration: calculateDuration(
                    schedule.departure_time,
                    schedule.arrival_time
                  ),
                  price: Number(schedule.fare),
                  fare: Number(schedule.fare),
                  total_seats: schedule.total_seats,
                  seats: schedule.available_seats,
                  available_seats: schedule.available_seats,
                  source: schedule.source,
                  destination: schedule.destination,
                  travel_date: schedule.travel_date,
                };

                return (
                  <div className="bus-card" key={schedule.schedule_id}>
                    <div className="bus-details">
                      <h2>{normalizedBus.name}</h2>
                      <p>
                        {normalizedBus.type} • {normalizedBus.bus_number}
                      </p>
                      <p>
                        {schedule.source} → {schedule.destination} ({schedule.travel_date})
                      </p>
                    </div>

                    <div className="bus-time">
                      <h3>{normalizedBus.departure}</h3>
                      <p>Departure</p>
                    </div>

                    <div className="bus-duration">
                      <p>{normalizedBus.duration}</p>
                      <span>────────</span>
                    </div>

                    <div className="bus-time">
                      <h3>{normalizedBus.arrival}</h3>
                      <p>Arrival</p>
                    </div>

                    <div className="bus-price">
                      <h2>₹{normalizedBus.price}</h2>

                      <p>{normalizedBus.seats} Seats Available</p>

                      <button
                        disabled={normalizedBus.seats === 0}
                        onClick={() =>
                          navigate(
                            `/seats/${normalizedBus.bus_id}?schedule_id=${schedule.schedule_id}&date=${schedule.travel_date}`,
                            {
                              state: {
                                bus: normalizedBus,
                                schedule,
                                from: schedule.source,
                                to: schedule.destination,
                                date: schedule.travel_date,
                              },
                            }
                          )
                        }
                      >
                        {normalizedBus.seats === 0 ? "Sold Out" : "Select Seats"}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}
      </section>
    </>
  );
}

export default BusResults;
