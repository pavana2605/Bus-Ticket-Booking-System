
import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";

const bookedSeats = ["S2", "S5", "S9", "S14", "S18"];

function SeatSelection() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();

  const bus = location.state?.bus || {
    id,
    name: "GreenLine Travels",
    type: "AC Sleeper",
    price: 850
  };

  const [selectedSeats, setSelectedSeats] = useState([]);

  const seatRows = [
    ["S1", "S2", "S3", "S4"],
    ["S5", "S6", "S7", "S8"],
    ["S9", "S10", "S11", "S12"],
    ["S13", "S14", "S15", "S16"],
    ["S17", "S18", "S19", "S20"]
  ];

  function handleSeatClick(seat) {
    if (bookedSeats.includes(seat)) return;

    setSelectedSeats((previous) =>
      previous.includes(seat)
        ? previous.filter((item) => item !== seat)
        : [...previous, seat]
    );
  }

  const totalPrice = selectedSeats.length * bus.price;

  return (
    <>
      <Navbar />

      <section className="seat-page">

        <h1>Select Your Seats</h1>

        <div className="seat-bus-info">
          <h2>{bus.name}</h2>
          <p>{bus.type}</p>
          <p>Price per seat: ₹{bus.price}</p>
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
            disabled={selectedSeats.length === 0}
            onClick={() =>
              navigate("/passenger", {
                state: {
                  bus,
                  selectedSeats,
                  totalPrice,
                  from: location.state?.from,
                  to: location.state?.to,
                  date: location.state?.date
                }
              })
            }
          >
            Continue
          </button>

        </div>

      </section>
    </>
  );
}

export default SeatSelection;
