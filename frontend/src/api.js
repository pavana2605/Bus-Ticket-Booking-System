function resolveApiBase() {
  const raw = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
  if (raw) {
    return raw.endsWith("/api") ? raw : `${raw}/api`;
  }
  if (import.meta.env.DEV) {
    return "http://localhost:5000/api";
  }
  return "/api";
}

const API_BASE = resolveApiBase();

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(payload.message || "Request failed");
    err.status = response.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

export function formatTime12h(timeStr) {
  if (!timeStr) return "";
  const [hourStr, minStr] = String(timeStr).split(":");
  const hour = Number(hourStr);
  const minute = Number(minStr || 0);
  if (!Number.isFinite(hour)) return timeStr;
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(displayHour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${suffix}`;
}

export function calculateDuration(departureTime, arrivalTime) {
  if (!departureTime || !arrivalTime) return "";
  const [depH, depM] = departureTime.split(":").map(Number);
  const [arrH, arrM] = arrivalTime.split(":").map(Number);
  let depMins = depH * 60 + (depM || 0);
  let arrMins = arrH * 60 + (arrM || 0);
  if (arrMins < depMins) arrMins += 24 * 60;
  const diff = arrMins - depMins;
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours} Hours`;
}

export async function fetchSchedules({ source, destination, travel_date } = {}) {
  const params = new URLSearchParams();
  if (source) params.set("source", source);
  if (destination) params.set("destination", destination);
  if (travel_date) params.set("travel_date", travel_date);
  const query = params.toString();
  return apiRequest(`/schedules${query ? `?${query}` : ""}`);
}

export async function fetchBusById(busId) {
  return apiRequest(`/buses/${busId}`);
}

export async function fetchBookedSeats(busId, travelDate) {
  const params = new URLSearchParams({
    bus_id: String(busId),
    travel_date: travelDate,
  });
  return apiRequest(`/bookings/booked-seats?${params.toString()}`);
}

export async function savePassenger(passengerInput) {
  const body = {
    full_name: passengerInput.name?.trim(),
    email: passengerInput.email?.trim().toLowerCase(),
    phone: passengerInput.phone?.trim(),
    age: passengerInput.age ? Number(passengerInput.age) : null,
    gender: passengerInput.gender || null,
  };

  try {
    const created = await apiRequest("/passengers", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return created.data;
  } catch (err) {
    if (err.status === 409 && err.payload?.existing_passenger?.passenger_id) {
      const existingId = err.payload.existing_passenger.passenger_id;
      const updated = await apiRequest(`/passengers/${existingId}`, {
        method: "PATCH",
        body: JSON.stringify({
          full_name: body.full_name,
          phone: body.phone,
          age: body.age,
          gender: body.gender,
        }),
      });
      return updated.data;
    }
    throw err;
  }
}

export async function createBooking(bookingPayload) {
  return apiRequest("/bookings", {
    method: "POST",
    body: JSON.stringify(bookingPayload),
  });
}

export async function fetchAllBookings(filters = {}) {
  const params = new URLSearchParams();
  if (filters.reference) params.set("reference", filters.reference);
  if (filters.email) params.set("email", filters.email);
  const query = params.toString();
  return apiRequest(`/bookings${query ? `?${query}` : ""}`);
}

export async function fetchBookingByReference(reference) {
  return apiRequest(`/bookings/reference/${encodeURIComponent(reference)}`);
}

export async function cancelBookingById(bookingId) {
  return apiRequest(`/bookings/${bookingId}/cancel`, {
    method: "PATCH",
  });
}
