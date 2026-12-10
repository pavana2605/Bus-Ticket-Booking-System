
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { apiRequest, mapSchedule } from "../lib/api";

function BusResults() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const from = params.get("from") || "";
  const to = params.get("to") || "";
  const date = params.get("date") || "";
  const hasSearch = Boolean(from && to && date);
  const searchKey = new URLSearchParams({ from, to, date }).toString();
  const [buses, setBuses] = useState([]);
  const [loadedSearchKey, setLoadedSearchKey] = useState("");
  const [error, setError] = useState("");
  const loading = hasSearch && loadedSearchKey !== searchKey;
  const activeError = error?.searchKey === searchKey ? error.message : "";

  useEffect(() => {
    const controller = new AbortController();

    async function loadSchedules() {
      try {
        const query = new URLSearchParams({
          source: from,
          destination: to,
          travel_date: date
        });
        const response = await apiRequest(`/schedules?${query}`, {
          signal: controller.signal
        });

        setBuses(response.data.map(mapSchedule));
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError({ message: requestError.message, searchKey });
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadedSearchKey(searchKey);
        }
      }
    }

    if (hasSearch) {
      loadSchedules();
    }

    return () => controller.abort();
  }, [date, from, hasSearch, searchKey, to]);

  return (
    <>
      <Navbar />

      <section className="results-page">

        <h1>Available Buses</h1>

        <div className="route-info">
          {from && to ? `${from} → ${to}` : "Search for a route"}
        </div>

        <p className="travel-date">
          {date ? `Journey Date: ${date}` : ""}
        </p>

        {loading && <p role="status">Searching available schedules...</p>}
        {activeError && <p className="api-message error" role="alert">{activeError}</p>}
        {!hasSearch && (
          <p className="api-message error" role="alert">
            Search for a route and travel date from the home page.
          </p>
        )}

        {hasSearch && !loading && !activeError && (
          <p className="bus-count">{buses.length} Buses Found</p>
        )}

        {hasSearch && !loading && !activeError && buses.length === 0 && (
          <p>No schedules were found for this route and date.</p>
        )}

        {hasSearch && !loading && !activeError && buses.map((bus) => (
          <div className="bus-card" key={bus.scheduleId}>

            <div className="bus-details">
              <h2>{bus.name}</h2>
              <p>{bus.type}</p>
            </div>

            <div className="bus-time">
              <h3>{bus.departure}</h3>
              <p>Departure</p>
            </div>

            <div className="bus-duration">
              <p>Scheduled trip</p>
              <span>────────</span>
            </div>

            <div className="bus-time">
              <h3>{bus.arrival}</h3>
              <p>Arrival</p>
            </div>

            <div className="bus-price">
              <h2>₹{bus.price}</h2>

              <p>{bus.seats} Total Seats</p>

              <button
                onClick={() =>
                  navigate(
                    `/seats/${bus.scheduleId}?${new URLSearchParams({
                      from,
                      to,
                      date
                    })}`,
                    {
                    state: {
                      bus,
                      from,
                      to,
                      date
                    }
                    }
                  )
                }
              >
                Select Seats
              </button>
            </div>

          </div>

        ))}

        {hasSearch && !loading && !activeError && buses.length === 0 && (
          <Link to="/">Change your search</Link>
        )}

      </section>
    </>
  );
}

export default BusResults;
