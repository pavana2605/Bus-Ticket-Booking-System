
import { Link } from "react-router-dom";
import { BusFront } from "lucide-react";

function Navbar() {
  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        <BusFront size={30} />
        <span>BusGo</span>
      </Link>

      <div className="nav-links">
        <Link to="/">Home</Link>
        <Link to="/buses">Book Tickets</Link>
        <Link to="/my-bookings">My Bookings</Link>
      </div>

      <div className="nav-buttons">
        <Link to="/login" className="login-btn">
          Login
        </Link>

        <Link to="/register" className="register-btn">
          Register
        </Link>
      </div>
    </nav>
  );
}

export default Navbar;

