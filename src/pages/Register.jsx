
import { Link } from "react-router-dom";

function Register() {
  return (
    <section className="auth-page">
      <div className="auth-card">
        <h1>Registration is not available yet</h1>
        <p>The current backend does not provide account registration. Passenger details are collected when you make a booking.</p>
        <Link to="/" className="back-home">Back to Home</Link>
      </div>
    </section>
  );
}

export default Register;
