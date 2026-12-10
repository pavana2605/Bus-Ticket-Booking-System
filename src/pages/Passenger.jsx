import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { apiRequest } from "../lib/api";

function Passenger() {
  const location = useLocation();
  const navigate = useNavigate();
  const submitLock = useRef(false);

  const {
    bus,
    selectedSeats = [],
    totalPrice = 0,
    from = "Bengaluru",
    to = "Mysuru",
    date = ""
  } = location.state || {};

  const [form, setForm] = useState({
    name: "",
    age: "",
    gender: "",
    phone: "",
    email: ""
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true;
    setError("");
    setSubmitting(true);

    try {
      let passenger;

      try {
        const response = await apiRequest("/passengers", {
          method: "POST",
          body: {
            full_name: form.name,
            email: form.email,
            phone: form.phone,
            age: form.age,
            gender: form.gender
          }
        });
        passenger = response.data;
      } catch (requestError) {
        if (requestError.status !== 409) throw requestError;

        // The API returns the existing record for a duplicate email. Reuse its
        // database ID so the booking remains linked to the saved passenger.
        passenger = requestError.payload?.existing_passenger;
        if (!passenger?.passenger_id) {
          const query = new URLSearchParams({ email: form.email });
          const response = await apiRequest(`/passengers?${query}`);
          passenger = response.data;
        }
      }

      const passengerId = Number(passenger?.passenger_id);
      if (!Number.isInteger(passengerId) || passengerId <= 0) {
        throw new Error("The API did not return a valid passenger ID.");
      }

      // This ID is only used to retrieve booking history; passenger and booking
      // records themselves are persisted by the backend in MySQL.
      window.localStorage.setItem("busgoPassengerId", String(passengerId));
      navigate("/payment", {
        state: {
          bus,
          selectedSeats,
          totalPrice,
          from,
          to,
          date,
          passenger: {
            name: passenger.full_name || form.name,
            age: passenger.age ?? form.age,
            gender: passenger.gender || form.gender,
            phone: passenger.phone || form.phone,
            email: passenger.email || form.email
          },
          passengerId
        }
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  if (!bus || selectedSeats.length === 0) {
    return (
      <>
        <Navbar />
        <section className="passenger-page">
          <h1>Booking details are missing</h1>
          <p>Choose a schedule and seats before entering passenger details.</p>
          <Link to="/">Start a new search</Link>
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
            {error && <p className="api-message error" role="alert">{error}</p>}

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
              <p>Route: {from} → {to}</p>
              <p>Seats: {selectedSeats.join(", ")}</p>
              <h2>Total: ₹{totalPrice}</h2>
            </div>

            <button type="submit" disabled={submitting}>
              {submitting ? "Saving passenger..." : "Continue to Payment"}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}

export default Passenger;
