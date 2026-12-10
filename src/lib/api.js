const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

export async function apiRequest(path, { method = "GET", body, signal } = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Could not reach the booking API. Check that the backend is running and VITE_API_BASE_URL is correct.",
        { cause: error }
      );
    }

    throw error;
  }

  const responseText = await response.text();
  let payload;

  try {
    payload = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error(`The booking API returned an invalid response (${response.status}).`);
  }

  if (!response.ok) {
    const error = new Error(
      payload.message || `The booking API request failed (${response.status}).`
    );
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  const displayHours = hours % 12 || 12;
  const period = hours < 12 ? "AM" : "PM";

  return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function mapSchedule(schedule) {
  return {
    id: schedule.schedule_id,
    scheduleId: Number(schedule.schedule_id),
    busId: Number(schedule.bus_id),
    name: schedule.bus_name,
    type: schedule.bus_type,
    departure: formatTime(schedule.departure_time),
    arrival: formatTime(schedule.arrival_time),
    price: Number(schedule.fare),
    seats: Number(schedule.total_seats)
  };
}
