
import { Link } from "react-router-dom";

function Login() {
  return (
    <section className="auth-page">
      <div className="auth-card">
        <h1>Login is not available yet</h1>
        <p>The current backend does not provide account authentication. You can book using your passenger details.</p>
        <Link to="/" className="back-home">Back to Home</Link>
      </div>
    </section>
  );
}

export default Login;
