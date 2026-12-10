# Bus Ticket Booking System

React and Vite frontend for the BusGo ticket booking project.

## Run the frontend

1. Install dependencies with `npm install`.
2. Initialize MySQL using [backend/database.sql](./backend/database.sql), then
   copy `backend/.env.example` to `backend/.env` and set your MySQL credentials.
3. From `backend/`, run `npm install` and `npm run dev`.
4. From the project root, run `npm run dev` to start the frontend.
5. Optionally create `.env.local` with:

   ```text
   VITE_API_BASE_URL=http://localhost:5000/api
   ```

   The frontend uses this URL by default.
6. Open the local Vite URL.

The backend API contract is in [backend/API_CONTRACT.md](./backend/API_CONTRACT.md).
Search, seat availability, passenger creation, booking confirmation,
cancellation, and booking history use its `/api` endpoints. The payment screen
is only a demo step; it does not collect money.

## Team follow-up needed

- **Backend (Gagan):** add authentication and ownership checks before exposing passenger records, booking history, or cancellation publicly. Add account endpoints if login/registration is required.
- **Database (Pavana):** initialize from `backend/database.sql` only. Do not also run this frontend archive's old `database/schema.sql`; it defines incompatible passenger and booking tables. Add future bus schedules to the backend schema's database, otherwise searches correctly return no results.
- **Project team:** configure a real payment provider before treating a booking as paid. The current backend confirms a booking but has no payment integration.

Login and registration screens are intentionally marked unavailable until the backend supports them; passwords are not stored in browser local storage.
