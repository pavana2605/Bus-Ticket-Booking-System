import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

function Passenger() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    bus,
    schedule,
    selectedSeats = [],
    totalPrice = 0,
    from = "",
    to = "",
    date = "",
  } = location.state || {};

  const [form, setForm] = useState({
    name: "",
    age: "",
    gender: "",
    phone: "",
    email: "",
  });

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!bus || selectedSeats.length === 0 || !date) {
      alert("Please select a bus and seats first.");
      navigate("/buses");
      return;
    }

    navigate("/payment", {
      state: {
        bus,
        schedule,
        selectedSeats,
        totalPrice,
        from,
        to,
        date,
        passenger: form,
      },
    });
  };

  if (!bus || selectedSeats.length === 0) {
    return (
      <>
        <Navbar />
        <section className="passenger-page">
          <h1>Passenger Details</h1>
          <p>Please select your bus and seats before entering passenger details.</p>
          <div className="empty-bookings">
            <h2>No Seats Selected</h2>
            <p>Choose a bus schedule and select seats to proceed.</p>
            <button onClick={() => navigate("/buses")}>Browse Buses</button>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <section className="passenger-page">
        <h1>Passenger Details</h1>
        <p>Enter your details to continue booking.</p>

        <div className="passenger-card">
          <h2>Personal Information</h2>

          <form onSubmit={handleSubmit}>
            <label>Full Name</label>
            <input
              type="text"
              name="name"
              placeholder="Enter your full name"
              value={form.name}
              onChange={handleChange}
              required
            />

            <label>Age</label>
            <input
              type="number"
              name="age"
              placeholder="Enter your age"
              min="1"
              max="120"
              value={form.age}
              onChange={handleChange}
              required
            />

            <label>Gender</label>
            <select
              name="gender"
              value={form.gender}
              onChange={handleChange}
              required
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>

            <label>Phone Number</label>
            <input
              type="tel"
              name="phone"
              placeholder="Enter 10-digit mobile number"
              pattern="[0-9]{10}"
              value={form.phone}
              onChange={handleChange}
              required
            />

            <label>Email Address</label>
            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={handleChange}
              required
            />

            <div className="passenger-summary">
              <h3>Booking Summary</h3>
              <p>Bus: {bus.name || bus.bus_name}</p>
              <p>
                Route: {from} → {to} ({date})
              </p>
              <p>Seats: {selectedSeats.join(", ")}</p>
              <h2>Total: ₹{totalPrice}</h2>
            </div>

            <button type="submit">Continue to Payment</button>
          </form>
        </div>
      </section>
    </>
  );
}

export default Passenger;
