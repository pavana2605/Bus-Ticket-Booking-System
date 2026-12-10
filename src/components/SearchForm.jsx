
import { useState } from "react";
import { useNavigate } from "react-router-dom";

function SearchForm() {
  const navigate = useNavigate();

  const [from, setFrom] = useState("Bengaluru");
  const [to, setTo] = useState("Mysuru");
  const [date, setDate] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();

    if (!from || !to || !date) {
      alert("Please fill all the fields");
      return;
    }

    if (from === to) {
      alert("Source and destination cannot be same");
      return;
    }

    navigate(
      `/buses?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${date}`
    );
  };

  return (
    <form className="search-form" onSubmit={handleSearch}>
      <div className="form-group">
        <label>FROM</label>
        <input
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          placeholder="Enter source city"
          required
        />
      </div>

      <div className="form-group">
        <label>TO</label>
        <input
          value={to}
          onChange={(e) => setTo(e.target.value)}
          placeholder="Enter destination city"
          required
        />
      </div>

      <div className="form-group">
        <label>JOURNEY DATE</label>
        <input
          type="date"
          min={new Date().toISOString().split("T")[0]}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
      </div>

      <button type="submit" className="search-btn">
        Search Buses
      </button>
    </form>
  );
}

export default SearchForm;
