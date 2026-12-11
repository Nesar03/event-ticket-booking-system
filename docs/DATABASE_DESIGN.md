# Database Design – MongoDB & Mongoose

## 1. Overview

The system uses **MongoDB** as its persistent data store via **Mongoose ODM**. Multi-document operations (ticket booking and booking cancellation) require **ACID transactions**, which depend on a MongoDB replica-set-capable deployment (MongoDB Atlas or a local MongoDB replica set).

### Currency Precision Strategy

To eliminate floating-point arithmetic inaccuracies (e.g., `499.99 * 3 = 1499.9700000000003`), all monetary amounts (`ticketPrice`, `unitPriceAtBooking`, `totalPrice`) are stored internally in MongoDB as **positive integers representing paise** (`1 INR = 100 paise`).
- **Write / Query conversion**: Input INR values are validated (up to 2 decimal places) and converted via `Math.round(inr * 100)`.
- **Read conversion**: Stored paise values are converted back to INR (`paise / 100`) in service response mappers before returning JSON to clients.

---

## 2. Entity-Relationship Summary

```text
+-------------------+       1 : N       +-------------------+       N : 1       +-------------------+
|       User        | ----------------> |      Booking      | <---------------- |       Event       |
+-------------------+                   +-------------------+                   +-------------------+
| _id (ObjectId) PK |                   | _id (ObjectId) PK |                   | _id (ObjectId) PK |
| name (String)     |                   | userId (ObjectId) |                   | eventCode (String)|
| email (String) UQ |                   | eventId (ObjectId)|                   | name (String)     |
| password (String) |                   | tickets (Number)  |                   | venue (String)    |
| role (USER|ADMIN) |                   | unitPriceAtBooking|                   | category (String) |
| createdAt (Date)  |                   | totalPrice (Int)  |                   | dateTime (Date)   |
| updatedAt (Date)  |                   | bookedAt (Date)   |                   | ticketPrice (Int) |
+-------------------+                   | status (Enum)     |                   | seatsAvailable    |
                                        | createdAt (Date)  |                   | createdAt (Date)  |
                                        | updatedAt (Date)  |                   | updatedAt (Date)  |
                                        +-------------------+                   +-------------------+
```

---

## 3. Collection Schemas

### A. `users` Collection (`User` Model)

| Field | Type | Constraints / Defaults | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated PK | |
| `name` | `String` | Required, trimmed, 2–100 chars | |
| `email` | `String` | Required, unique, lowercase, trimmed | Validated email format |
| `password` | `String` | Required, `select: false` | Hashed with bcrypt before saving |
| `role` | `String` | Enum `['USER', 'ADMIN']`, default `'USER'` | Cannot be set to `ADMIN` via registration |
| `createdAt` | `Date` | Mongoose `timestamps: true` | |
| `updatedAt` | `Date` | Mongoose `timestamps: true` | |

**Indexes:**
- `{ email: 1 }` (`unique: true`) — fast login lookup and duplicate email enforcement.

**Security Rules:**
- `password` is excluded from default queries (`select: false`) and stripped in `toJSON` / serializer outputs.

---

### B. `events` Collection (`Event` Model)

| Field | Type | Constraints / Defaults | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated PK | |
| `eventCode` | `String` | Required, unique, trimmed, uppercase | E.g. `TECH-2026-01` |
| `name` | `String` | Required, trimmed, 2–150 chars | |
| `venue` | `String` | Required, trimmed, 2–150 chars | |
| `category` | `String` | Required, trimmed, 2–60 chars | E.g. `Music`, `Technology`, `Workshop` |
| `dateTime` | `Date` | Required | Stored in UTC |
| `ticketPrice` | `Number` | Required, integer `>= 1` | Stored in **paise** internally; INR in API |
| `seatsAvailable` | `Number` | Required, integer `>= 0` | Non-negative whole number |
| `createdAt` | `Date` | Mongoose `timestamps: true` | |
| `updatedAt` | `Date` | Mongoose `timestamps: true` | |

**Indexes:**
- `{ eventCode: 1 }` (`unique: true`) — enforces Rule 1 (unique event code).
- `{ dateTime: 1 }` — accelerates upcoming events listing (`dateTime > now`) and chronological sorting.
- `{ category: 1, dateTime: 1 }` — accelerates category filtering over upcoming events.
- `{ ticketPrice: 1, dateTime: 1 }` — accelerates price-range filtering.
- `{ name: 1 }` and `{ venue: 1 }` — supports search filtering.

---

### C. `bookings` Collection (`Booking` Model)

| Field | Type | Constraints / Defaults | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Auto-generated PK | |
| `userId` | `ObjectId` | Required, `ref: 'User'` | Booking owner |
| `eventId` | `ObjectId` | Required, `ref: 'Event'` | Target event |
| `tickets` | `Number` | Required, integer `>= 1` | Positive whole number |
| `unitPriceAtBooking` | `Number` | Required, integer `>= 1` | Snapshot of `event.ticketPrice` (paise) |
| `totalPrice` | `Number` | Required, integer `>= 1` | `tickets * unitPriceAtBooking` (paise) |
| `bookedAt` | `Date` | Required, default `Date.now` | Timestamp of booking |
| `status` | `String` | Enum `['CONFIRMED', 'CANCELLED']`, default `'CONFIRMED'` | Preserves cancelled booking history |
| `createdAt` | `Date` | Mongoose `timestamps: true` | |
| `updatedAt` | `Date` | Mongoose `timestamps: true` | |

**Indexes:**
- `{ userId: 1, bookedAt: -1 }` — optimizes `GET /api/bookings/me` sorted by newest booking.
- `{ eventId: 1, status: 1 }` — optimizes event booking lookups and integrity checks.

---

## 4. Transactional Guarantees

### Booking Transaction (`POST /api/events/:id/book`)
1. Open Mongoose `ClientSession` and run `session.withTransaction(...)`.
2. Read `Event` within `session`; validate existence (`404`) and `event.dateTime > now` (`400`).
3. Execute conditional atomic update within `session`:
   ```js
   Event.findOneAndUpdate(
     { _id: eventId, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } },
     { $inc: { seatsAvailable: -tickets } },
     { new: true, session }
   )
   ```
   If `null`, abort transaction and throw `409 Conflict` (insufficient seats).
4. Compute `totalPrice = event.ticketPrice * tickets` (integer paise) and create `Booking` document inside `session`.
5. Commit transaction; on any failure, roll back automatically so `seatsAvailable` is never mutated on failed bookings.

### Cancellation Transaction (`POST /api/bookings/:id/cancel`)
1. Open Mongoose `ClientSession` and run `session.withTransaction(...)`.
2. Read `Booking` within `session`; verify existence (`404`), ownership `booking.userId.equals(userId)` (`403`), and `booking.status === 'CONFIRMED'` (`400`).
3. Read `Event` within `session`; verify `event.dateTime > now` (`400`).
4. Conditionally update `Booking` within `session`:
   ```js
   Booking.findOneAndUpdate(
     { _id: bookingId, userId, status: 'CONFIRMED' },
     { $set: { status: 'CANCELLED' } },
     { new: true, session }
   )
   ```
   If `null`, abort transaction and throw `409 Conflict` (prevents concurrent double-cancellation).
5. Restore seats atomically within `session`:
   ```js
   Event.findByIdAndUpdate(
     booking.eventId,
     { $inc: { seatsAvailable: booking.tickets } },
     { new: true, session }
   )
   ```
6. Commit transaction; on any error, roll back both status change and seat restoration.
