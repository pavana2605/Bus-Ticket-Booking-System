
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import BusResults from "./pages/BusResults";
import SeatSelection from "./pages/SeatSelection";
import Passenger from "./pages/Passenger";
import Payment from "./pages/Payment";
import Confirmation from "./pages/Confirmation";
import MyBookings from "./pages/MyBookings";
import Login from "./pages/Login";
import Register from "./pages/Register";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/buses" element={<BusResults />} />

        <Route path="/seats/:id" element={<SeatSelection />} />

        <Route path="/passenger" element={<Passenger />} />

        <Route path="/payment" element={<Payment />} />

        <Route path="/confirmation" element={<Confirmation />} />

        <Route path="/my-bookings" element={<MyBookings />} />

        <Route path="/login" element={<Login />} />
        
        <Route path="/register" element={<Register />} />

        <Route path="*" element={<h1>Page Not Found</h1>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
