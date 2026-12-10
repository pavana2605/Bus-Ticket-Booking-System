
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

const buses = [
  {
    id: 1,
    name: "GreenLine Travels",
    type: "AC Sleeper",
    departure: "10:30 PM",
    arrival: "04:30 AM",
    duration: "6 Hours",
    price: 850,
    seats: 18
  },
  {
    id: 2,
    name: "Royal Express",
    type: "AC Seater",
    departure: "08:00 AM",
    arrival: "02:00 PM",
    duration: "6 Hours",
    price: 550,
    seats: 12
  },
  {
    id: 3,
    name: "City Travels",
    type: "Non-AC Sleeper",
    departure: "09:00 PM",
    arrival: "03:30 AM",
    duration: "6.5 Hours",
    price: 650,
    seats: 20
  }
];

function BusResults() {
  const location = useLocation();
  const navigate = useNavigate();

  const params = new URLSearchParams(location.search);

  const from = params.get("from") || "Bengaluru";
  const to = params.get("to") || "Mysuru";
  const date = params.get("date") || "";

  return (
    <>
      <Navbar />

      <section className="results-page">

        <h1>Available Buses</h1>

        <div className="route-info">
          {from} → {to}
        </div>

        <p className="travel-date">
          Journey Date: {date}
        </p>

        <p className="bus-count">
          {buses.length} Buses Found
        </p>

        {buses.map((bus) => (

          <div className="bus-card" key={bus.id}>

            <div className="bus-details">
              <h2>{bus.name}</h2>
              <p>{bus.type}</p>
            </div>

            <div className="bus-time">
              <h3>{bus.departure}</h3>
              <p>Departure</p>
            </div>

            <div className="bus-duration">
              <p>{bus.duration}</p>
              <span>────────</span>
            </div>

            <div className="bus-time">
              <h3>{bus.arrival}</h3>
              <p>Arrival</p>
            </div>

            <div className="bus-price">
              <h2>₹{bus.price}</h2>

              <p>{bus.seats} Seats Available</p>

              <button
                onClick={() =>
                  navigate(`/seats/${bus.id}`, {
                    state: {
                      bus,
                      from,
                      to,
                      date
                    }
                  })
                }
              >
                Select Seats
              </button>
            </div>

          </div>

        ))}

      </section>
    </>
  );
}

export default BusResults;
