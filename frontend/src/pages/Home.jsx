
import Navbar from "../components/Navbar";
import SearchForm from "../components/SearchForm";

function Home() {
  return (
    <>
      <Navbar />

      <section className="hero">
        <div className="hero-content">
          <h1>
            Travel Anywhere,
            <span> Anytime.</span>
          </h1>

          <p>
            Book your bus tickets easily.
            Choose your seats and enjoy your journey.
          </p>

          <SearchForm />
        </div>
      </section>

      <section className="features">
        <div className="feature-card">
          <h2>🚌</h2>
          <h3>Easy Booking</h3>
          <p>Book tickets in just a few clicks.</p>
        </div>

        <div className="feature-card">
          <h2>💺</h2>
          <h3>Choose Your Seat</h3>
          <p>Select your preferred seat easily.</p>
        </div>

        <div className="feature-card">
          <h2>🎫</h2>
          <h3>Instant Ticket</h3>
          <p>Get your booking confirmation instantly.</p>
        </div>
      </section>
    </>
  );
}

export default Home;
