# Test Plan – Event Ticket Booking System

## 1. TDD Methodology

All backend modules follow a strict **Red -> Green -> Refactor** cycle:
1. **Red**: Write focused unit/integration tests before production implementation; execute Vitest and confirm failure for the expected missing/unimplemented behavior.
2. **Green**: Implement the minimal clean production code to pass the test cases.
3. **Refactor**: Improve modularity, readability, and error handling without altering passing behavior; re-run tests to verify zero regressions.

---

## 2. Test Environments & Tooling

- **Backend Test Runner**: Vitest
- **HTTP Integration Testing**: Supertest against Express `app`
- **Test Database**: Dedicated persistent MongoDB test database running on a **local MongoDB replica set** (`rs0`) so ACID transactions (`session.withTransaction`) are exercised identically to production. In-memory mock databases are NOT used.
- **Frontend Test Runner**: Vitest + React Testing Library (`@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`).

---

## 3. Backend Test Matrix

### 3.1 Unit Tests
- Currency conversion (`inrToPaise`, `paiseToInr`, rounding & invalid input rejection)
- Input validators (Zod schemas for registration, login, event creation/update, search query, add-seats, booking tickets)
- Utility helpers (`AppError`, `regexEscape`)

### 3.2 Authentication Integration Tests (`tests/integration/auth.test.js`)
- Successful registration (`201`), returns user without `password` and defaults role to `USER`
- Attempt to register with `role: "ADMIN"` is rejected or forced to `USER` (cannot self-elevate)
- Duplicate email registration returns `409` (including case-insensitive email)
- Invalid registration data (missing name, bad email, weak password) returns `400`
- Password is stored as a bcrypt hash in MongoDB (never plaintext)
- Successful login returns valid JWT and user info (`200`)
- Incorrect password or unknown email returns `401`
- Protected route with missing JWT returns `401`
- Protected route with invalid/expired/tampered JWT returns `401`
- Admin-only route accessed by `USER` role returns `403`

### 3.3 Event Management Integration Tests (`tests/integration/events.test.js`)
- Admin creates event (`201`); persisted with integer paise price
- Missing required fields or invalid price/seats returns `400`
- Duplicate `eventCode` (including lowercase/uppercase match) returns `409`
- Non-admin attempting create/update/delete/add-seats returns `403`
- Admin updates event (`200`); duplicate `eventCode` on update returns `409`
- Invalid event ObjectId returns `400`; non-existent ID returns `404`
- Admin deletes event (`200`); event with active confirmed bookings blocked (`409`)
- `GET /api/events` returns only upcoming events sorted by `dateTime`, excluding past events
- `GET /api/events/search` filters accurately by:
  - `name` (partial, case-insensitive)
  - `venue` (partial, case-insensitive)
  - `category`
  - `startDate` and `endDate`
  - `minPrice` and `maxPrice`
  - Combined multi-filter queries
- `POST /api/events/:id/add-seats` increments `seatsAvailable` for valid positive integer; rejects `0`, negative, non-integer (`400`)

### 3.4 Booking & Cancellation Integration Tests (`tests/integration/bookings.test.js`)
- Successful ticket booking (`201`):
  - Decrements `seatsAvailable`
  - Snapshots `unitPriceAtBooking` and computes `totalPrice = unitPriceAtBooking * tickets`
  - Sets `status: 'CONFIRMED'` and `bookedAt`
- Invalid ticket quantities rejected (`400`) without modifying `seatsAvailable`:
  - `0` tickets
  - Negative tickets (`-2`)
  - Non-integer tickets (`1.5`)
  - Missing/non-numeric tickets
- Insufficient available seats returns `409` and leaves `seatsAvailable` unchanged
- Booking a past/started event returns `400` and leaves `seatsAvailable` unchanged
- **Concurrency test**: When 5 seats remain and two users simultaneously request 4 seats via `Promise.all`, strictly 1 booking succeeds (`201`) and 1 fails (`409`), leaving exactly 1 seat available and 1 booking record in MongoDB
- `GET /api/bookings/me` returns only the logged-in user's bookings (including `CONFIRMED` and `CANCELLED`), never another user's bookings
- Booking cancellation (`POST /api/bookings/:id/cancel`):
  - Owner cancels `CONFIRMED` booking before event start (`200`), status becomes `CANCELLED`, and exact seats are restored to `event.seatsAvailable`
  - Non-owner cannot cancel another user's booking (`403`); seats unchanged
  - Cannot cancel after event start time (`400`); status and seats unchanged
  - Double cancellation (sequential and concurrent `Promise.all`) rejects second attempt (`400`/`409`) and never restores seats twice
  - Failed cancellation leaves inventory and booking state unchanged

---

## 4. Frontend Component Test Matrix

- **Login & Register forms**: Client validation messages, password mismatch error, submission calls auth service, error alert display.
- **EventCard & Home Dashboard**: Renders event details, INR price formatting, sold-out/upcoming status, search & filter controls trigger API queries.
- **EventDetails**: Ticket quantity selector updates calculated total price; disables booking when sold out or past event; displays booking confirmation and error states.
- **MyBookings**: Renders confirmed and cancelled bookings, displays snapshot unit price & total price, disables cancel for cancelled/past bookings, triggers cancel confirmation.
- **AdminDashboard / CreateEvent / EditEvent**: Form validation, admin-only route protection, add-seats and delete confirmation flows.
