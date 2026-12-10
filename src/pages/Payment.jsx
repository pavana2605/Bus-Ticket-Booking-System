
import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import Navbar from "../components/Navbar";

function Payment() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    bus,
    selectedSeats = [],
    totalPrice = 0,
    from = "Bengaluru",
    to = "Mysuru",
    date = "",
    passenger
  } = location.state || {};

  const [method, setMethod] = useState("UPI");

  
function handlePayment() {
  const booking = {
    bookingId: "BUSGO-" + Date.now(),
    bus,
    selectedSeats,
    totalPrice,
    from,
    to,
    date,
    passenger,
    method
  };

  const existingBookings = JSON.parse(
    localStorage.getItem("myBookings") || "[]"
  );

  localStorage.setItem(
    "myBookings",
    JSON.stringify([...existingBookings, booking])
  );

  navigate("/confirmation", {
    state: booking
  });
}

  return (
    <>
      <Navbar />

      <section className="payment-page">

        <h1>Complete Your Payment</h1>
        <p>Choose your preferred payment method.</p>

        <div className="payment-card">

          <h2>Booking Summary</h2>

          <p>Bus: {bus?.name || "GreenLine Travels"}</p>
          <p>Route: {from} → {to}</p>
          <p>Journey Date: {date || "Not specified"}</p>
          <p>Seats: {selectedSeats.join(", ") || "S1, S3"}</p>

          <h2 className="payment-total">
            Total Amount: ₹{totalPrice || 1700}
          </h2>

          <h3>Select Payment Method</h3>

          <label className="payment-option">
            <input
              type="radio"
              name="payment"
              value="UPI"
              checked={method === "UPI"}
              onChange={(e) => setMethod(e.target.value)}
            />
            UPI Payment
          </label>

          <label className="payment-option">
            <input
              type="radio"
              name="payment"
              value="Card"
              checked={method === "Card"}
              onChange={(e) => setMethod(e.target.value)}
            />
            Credit / Debit Card
          </label>

          <label className="payment-option">
            <input
              type="radio"
              name="payment"
              value="Net Banking"
              checked={method === "Net Banking"}
              onChange={(e) => setMethod(e.target.value)}
            />
            Net Banking
          </label>

          <button
            className="pay-btn"
            onClick={handlePayment}
          >
            Pay Now ₹{totalPrice || 1700}
          </button>

        </div>
      </section>
    </>
  );
}

export default Payment;
