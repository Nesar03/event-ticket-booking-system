# API Documentation – Event Ticket Booking System

Base URL: `/api`

All protected routes require an `Authorization: Bearer <token>` header.

## Response Envelope

**Success:**
```json
{
  "success": true,
  "message": "Descriptive message",
  "data": {}
}
```

**Error:**
```json
{
  "success": false,
  "message": "Error summary",
  "errors": [
    { "field": "email", "message": "Invalid email address" }
  ]
}
```

---

## 1. Health Endpoint

### `GET /api/health`
Public health check verifying API and MongoDB replica-set transaction readiness.

---

## 2. Authentication APIs

### `POST /api/auth/register`
Registers a new standard user (`role: "USER"`). Client-supplied `role` values are rejected/ignored.

- **Auth**: Public
- **Request Body**:
  ```json
  {
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "password": "Password123!"
  }
  ```
- **Responses**:
  - `201 Created`: Returns `{ user: { id, name, email, role, createdAt }, token }`
  - `400 Bad Request`: Validation error (missing/invalid fields, short password)
  - `409 Conflict`: Email already registered

### `POST /api/auth/login`
Authenticates an existing user and issues a JWT.

- **Auth**: Public
- **Request Body**:
  ```json
  {
    "email": "aarav@example.com",
    "password": "Password123!"
  }
  ```
- **Responses**:
  - `200 OK`: Returns `{ user: { id, name, email, role }, token }`
  - `400 Bad Request`: Validation error
  - `401 Unauthorized`: Invalid email or password

---

## 3. Event APIs

### `POST /api/events`
Creates a new event.

- **Auth**: Protected (`ADMIN` only)
- **Request Body**:
  ```json
  {
    "eventCode": "TECH-2026-01",
    "name": "Incubyte Engineering Summit",
    "venue": "Bengaluru Convention Centre",
    "category": "Technology",
    "dateTime": "2027-03-15T10:00:00.000Z",
    "ticketPrice": 1499,
    "seatsAvailable": 120
  }
  ```
- **Responses**:
  - `201 Created`: Created event (with `ticketPrice` in INR)
  - `400 Bad Request`: Validation error
  - `401 Unauthorized`: Missing/invalid token
  - `403 Forbidden`: Non-admin user
  - `409 Conflict`: Duplicate `eventCode`

### `GET /api/events`
Lists all upcoming events (`dateTime > now`) sorted chronologically. Admins may pass `?includePast=true` to view full inventory including past events.

- **Auth**: Protected (`USER` or `ADMIN`)
- **Responses**:
  - `200 OK`: `{ events: [...] }`
  - `401 Unauthorized`: Missing/invalid token

### `GET /api/events/search`
Server-side search and multi-criteria filtering across upcoming events.

- **Auth**: Protected (`USER` or `ADMIN`)
- **Query Parameters** (all optional, combinable):
  - `name` — case-insensitive partial match on event name
  - `venue` — case-insensitive partial match on venue
  - `category` — case-insensitive exact/trimmed match on category
  - `startDate` — ISO date/datetime lower bound (`dateTime >= startDate`)
  - `endDate` — ISO date/datetime upper bound (`dateTime <= endDate`)
  - `minPrice` — minimum ticket price in INR (`>= 0`)
  - `maxPrice` — maximum ticket price in INR (`>= minPrice`)
- **Responses**:
  - `200 OK`: `{ events: [...] }`
  - `400 Bad Request`: Invalid date or price range parameters
  - `401 Unauthorized`: Missing/invalid token

### `GET /api/events/:id`
Returns full details for a single event by MongoDB ObjectId.

- **Auth**: Protected (`USER` or `ADMIN`)
- **Responses**:
  - `200 OK`: `{ event: { ... } }`
  - `400 Bad Request`: Invalid ObjectId
  - `404 Not Found`: Event not found

### `PUT /api/events/:id`
Updates an existing event.

- **Auth**: Protected (`ADMIN` only)
- **Request Body**: Updatable event fields (`eventCode`, `name`, `venue`, `category`, `dateTime`, `ticketPrice`, `seatsAvailable`).
- **Responses**:
  - `200 OK`: Updated event
  - `400 Bad Request`: Invalid ID or payload
  - `403 Forbidden`: Non-admin user
  - `404 Not Found`: Event not found
  - `409 Conflict`: Duplicate `eventCode`

### `DELETE /api/events/:id`
Deletes an event.

- **Auth**: Protected (`ADMIN` only)
- **Responses**:
  - `200 OK`: Deletion confirmation
  - `400 Bad Request`: Invalid ID
  - `403 Forbidden`: Non-admin user
  - `404 Not Found`: Event not found
  - `409 Conflict`: Event has confirmed bookings

### `POST /api/events/:id/add-seats`
Increments `seatsAvailable` by a positive integer `seats`.

- **Auth**: Protected (`ADMIN` only)
- **Request Body**:
  ```json
  {
    "seats": 25
  }
  ```
- **Responses**:
  - `200 OK`: Updated event with new `seatsAvailable`
  - `400 Bad Request`: Non-positive or non-integer `seats`, or invalid ID
  - `403 Forbidden`: Non-admin user
  - `404 Not Found`: Event not found

### `POST /api/events/:id/book`
Atomically books tickets for the specified upcoming event inside a MongoDB transaction.

- **Auth**: Protected (`USER` or `ADMIN`)
- **Request Body**:
  ```json
  {
    "tickets": 3
  }
  ```
- **Responses**:
  - `201 Created`: `{ booking: { id, userId, eventId, tickets, unitPriceAtBooking, totalPrice, bookedAt, status }, event: { id, seatsAvailable } }`
  - `400 Bad Request`: Non-integer / `< 1` tickets, or event has already started
  - `401 Unauthorized`: Missing/invalid token
  - `404 Not Found`: Event not found
  - `409 Conflict`: Insufficient seats available

---

## 4. Booking APIs

### `GET /api/bookings/me`
Returns all bookings (both `CONFIRMED` and `CANCELLED`) belonging to the authenticated user, populated with event details and sorted newest first.

- **Auth**: Protected (`USER` or `ADMIN`)
- **Responses**:
  - `200 OK`: `{ bookings: [...] }`
  - `401 Unauthorized`: Missing/invalid token

### `POST /api/bookings/:id/cancel`
Atomically cancels a `CONFIRMED` booking owned by the authenticated user before the event starts and restores the ticket quantity to `event.seatsAvailable`.

- **Auth**: Protected (`USER` or `ADMIN`)
- **Responses**:
  - `200 OK`: `{ booking: { ...status: "CANCELLED" }, event: { id, seatsAvailable } }`
  - `400 Bad Request`: Invalid ID, already cancelled, or event has already started
  - `401 Unauthorized`: Missing/invalid token
  - `403 Forbidden`: Booking belongs to another user
  - `404 Not Found`: Booking not found
