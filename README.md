# EventPass — Event Ticket Booking System

> Official **Incubyte TDD Assessment** — Full-Stack MERN Application built with Test-Driven Development, MongoDB ACID Transactions, Role-Based Access Control, and a Responsive React + Tailwind CSS Frontend.

---

## 1. Project Overview

**EventPass** is a full-stack Event Ticket Booking System designed to handle real-world ticketing workflows safely and reliably. Every booking and cancellation runs inside a **MongoDB multi-document ACID transaction** to guarantee zero overselling, accurate seat restoration, and atomic state transitions under concurrent load.

---

## 2. Main Features

### User Capabilities
- **Authentication**: Register as a standard user (`USER`) and log in with JWT-based session persistence (`bcrypt` password hashing; self-elevation to `ADMIN` is blocked).
- **Upcoming Events Dashboard**: Browse upcoming events sorted chronologically with live seat availability indicators (`Available`, `Only X seats left`, `Sold Out`).
- **Server-Side Search & Multi-Criteria Filtering**: Filter upcoming events in MongoDB by event name, venue, category, date range (`startDate`–`endDate`), and price range (`minPrice`–`maxPrice`).
- **Transactional Ticket Booking**: Select whole-number ticket quantities, preview live total price in INR, and book tickets atomically with price-at-booking snapshots (`unitPriceAtBooking`, `totalPrice`).
- **My Bookings & Cancellation**: View `CONFIRMED` and `CANCELLED` booking history, filter by status, and cancel confirmed future bookings with exact seat restoration.

### Admin Capabilities
- **Admin Dashboard**: View real-time inventory metrics (total events, upcoming events, available seats, sold-out upcoming events).
- **Event Lifecycle Management**: Create events with unique `eventCode`, edit existing events, add seats (`POST /api/events/:id/add-seats`), and delete events (guarded against deleting events with active confirmed bookings).
- **Strict Role Enforcement**: All admin endpoints and routes are protected on both backend (`authorizeAdmin` middleware) and frontend (`AdminRoute`).

---

## 3. Technology Stack

- **Backend**: Node.js (ES Modules), Express.js, Mongoose ODM, Zod, `jsonwebtoken`, `bcrypt`, `cors`, `helmet`, `dotenv`
- **Database**: MongoDB (Replica Set required for ACID transactions)
- **Frontend**: React.js 18, Vite, Tailwind CSS v4, Axios, React Router DOM v7, React Context API, Lucide Icons
- **Testing**: Vitest, Supertest, `@vitest/coverage-v8`, React Testing Library, `jsdom`

---

## 4. Project Architecture

```text
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── config/          # Env loader, Mongoose connection & replica-set verification
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── services/        # Business logic & MongoDB ACID transactions
│   │   ├── models/          # Mongoose schemas (User, Event, Booking) & indexes
│   │   ├── routes/          # Express route definitions
│   │   ├── middlewares/     # JWT auth, ADMIN guard, Zod validation, error handler
│   │   ├── validators/      # Zod schemas
│   │   ├── utils/           # AppError, asyncHandler, currency (paise/INR), response helpers
│   │   ├── app.js           # Express app setup
│   │   └── server.js        # Server entrypoint & graceful shutdown
│   ├── tests/               # Vitest unit & Supertest integration suites + replica-set helper
│   ├── scripts/             # seedAdmin.js & startMongoReplicaSet.js
│   ├── .env.example
│   └── .env.test.example
├── frontend/
│   ├── src/
│   │   ├── components/      # common/, events/, bookings/, admin/
│   │   ├── pages/           # Login, Register, Home, EventDetails, MyBookings, AdminDashboard, CreateEvent, EditEvent
│   │   ├── layouts/         # Responsive MainLayout with navigation drawer
│   │   ├── context/         # AuthContext & ToastContext
│   │   ├── hooks/           # useAuth, useToast, useDebounce
│   │   ├── services/        # Axios client & auth/event/booking API wrappers
│   │   ├── routes/          # ProtectedRoute & AdminRoute
│   │   ├── utils/           # INR & date formatters
│   │   └── tests/           # React Testing Library suites
│   └── .env.example
├── docs/
│   ├── IMPLEMENTATION_PLAN.md
│   ├── DATABASE_DESIGN.md
│   ├── API_DOCUMENTATION.md
│   ├── TEST_PLAN.md
│   └── TEST_REPORT.md
├── prompts/                 # Complete AI session transcripts
├── screenshots/             # Actual captured screenshots of the running application
└── package.json
```

---

## 5. MongoDB Database Design

Detailed schema diagrams and index rationale are documented in [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md).

- **`users`**: `_id`, `name`, `email` (unique, lowercase), `password` (bcrypt hash, `select: false`), `role` (`USER` | `ADMIN`, default `USER`), `createdAt`, `updatedAt`.
- **`events`**: `_id`, `eventCode` (unique, uppercase), `name`, `venue`, `category`, `dateTime`, `ticketPrice` (stored internally as integer **paise** and converted to **INR** in API responses), `seatsAvailable` (non-negative integer), `createdAt`, `updatedAt`.
- **`bookings`**: `_id`, `userId` (ref `User`), `eventId` (ref `Event`), `tickets` (positive integer), `unitPriceAtBooking` (paise), `totalPrice` (paise), `bookedAt`, `status` (`CONFIRMED` | `CANCELLED`), `createdAt`, `updatedAt`.

---

## 6. API Documentation

Full request/response schemas and status codes are documented in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check & replica-set transaction status |
| `POST` | `/api/auth/register` | Public | Register a `USER` account |
| `POST` | `/api/auth/login` | Public | Authenticate & receive JWT |
| `GET` | `/api/auth/me` | Protected | Get authenticated user profile |
| `GET` | `/api/events` | Protected | List upcoming events (admins can pass `?includePast=true`) |
| `GET` | `/api/events/search` | Protected | Server-side search (`name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`) |
| `GET` | `/api/events/:id` | Protected | Get single event details |
| `POST` | `/api/events` | `ADMIN` | Create a new event |
| `PUT` | `/api/events/:id` | `ADMIN` | Update an event |
| `DELETE` | `/api/events/:id` | `ADMIN` | Delete an event (blocked if confirmed bookings exist) |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` | Add seats to an event |
| `POST` | `/api/events/:id/book` | Protected | Transactional ticket booking |
| `GET` | `/api/bookings/me` | Protected | View current user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Protected | Transactional cancellation & seat restoration |

---

## 7. Prerequisites

- **Node.js** `>= 20.x` (tested on `v25.2.1`) and **npm** `>= 10.x`
- **MongoDB** `>= 6.0` (tested on `8.3.4`) configured as a **Replica Set**, or a **MongoDB Atlas** cluster

---

## 8. MongoDB Setup & Connection Instructions

MongoDB multi-document transactions require a **replica-set-capable deployment**. The backend checks `hello.setName` on startup and intentionally refuses to run on a standalone instance without transaction support.

### Option A: Local Persistent Replica Set (Built-in Helper)
If MongoDB Server is installed locally, start a persistent single-node replica set (`rs0`) on port `27018`:

```bash
npm --prefix backend run mongo:rs
```

Connection string:
```env
MONGODB_URI=mongodb://127.0.0.1:27018/event_ticket_booking?replicaSet=rs0
```

### Option B: MongoDB Atlas
Create a cluster on MongoDB Atlas (replica sets are enabled by default) and set `MONGODB_URI` to your Atlas SRV connection string.

---

## 9. Installation & Environment Configuration

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Backend Environment Variables
Copy `backend/.env.example` to `backend/.env` and configure your values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27018/event_ticket_booking?replicaSet=rs0
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173

ADMIN_NAME=System Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeThisAdminPassword123!
```

For external test database overrides, copy `backend/.env.test.example` to `backend/.env.test`. By default, `npm --prefix backend test` automatically manages a persistent local replica set (`rs0` on port `27019` using `backend/.mongo-test-data`).

### 3. Frontend Environment Variables
Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 10. Admin Seeding Instructions

Ensure MongoDB is running and `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` are set in `backend/.env`, then run:

```bash
npm run seed:admin
```

The script is idempotent and hashes the admin password with `bcrypt`.

---

## 11. Running the Application

1. **Start MongoDB Replica Set** (if using Option A):
   ```bash
   npm --prefix backend run mongo:rs
   ```
2. **Start Backend API**:
   ```bash
   npm run dev:backend
   ```
3. **Start Frontend App**:
   ```bash
   npm run dev:frontend
   ```
4. Open `http://localhost:5173` in your browser.

---

## 12. Running Tests & Actual Test Results

### Commands
```bash
# Backend unit + integration tests (against persistent MongoDB replica set)
npm run test:backend

# Backend tests with V8 coverage
npm --prefix backend run test:coverage

# Frontend React Testing Library tests
npm run test:frontend

# Run both test suites
npm test
```

### Actual Observed Results
- **Backend (`npm --prefix backend run test:coverage`)**:
  - **6 test files passed**, **41 / 41 tests passed**, **0 failed**
  - Coverage: **92.64% Statements**, **71.56% Branches**, **97.50% Functions**, **92.64% Lines** (`100%` across all routes, validators, `Booking.js`, `Event.js`, `booking.controller.js`)
  - Includes real concurrent overselling race-condition test (`5` seats remaining, two simultaneous requests for `4` tickets -> strictly `201` and `409`, `1` seat remaining) and concurrent double-cancellation race test.
- **Frontend (`npm --prefix frontend test`)**:
  - **5 test files passed**, **8 / 8 tests passed**, **0 failed**
- **Production Build (`npm --prefix frontend run build`)**:
  - Succeeded cleanly via Vite (`dist/` generated).

Full breakdown available in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

---

## 13. Screenshots

### Login & Registration
![Login Page](screenshots/01-login-page.png)
![Registration Page](screenshots/02-register-page.png)

### Events Dashboard & Filtering
![Events Dashboard](screenshots/03-events-dashboard.png)

### Event Details & Booking Confirmation
![Event Details](screenshots/04-event-details.png)
![Booking Confirmation](screenshots/05-booking-confirmation.png)

### My Bookings & Admin Dashboard
![My Bookings](screenshots/06-my-bookings.png)
![Admin Dashboard](screenshots/07-admin-dashboard.png)

### Mobile Responsiveness
![Mobile Events View](screenshots/08-mobile-events.png)

---

## My AI Usage

- **AI Tools Used**: **Antigravity** (AI coding assistant powered by Google DeepMind's Gemini).
- **How AI Contributed**:
  - **Architecture & Planning**: Drafted the phased implementation roadmap, MongoDB schema & index design (including internal integer-paise storage for monetary accuracy), REST API contract, and TDD test plan in `docs/`.
  - **Test-Driven Development**: Assisted in writing Red-Green-Refactor Vitest + Supertest integration tests and React Testing Library component tests across authentication, event search, and transactional booking/cancellation.
  - **Implementation & UI**: Generated modular Express controllers/services/validators and responsive React + Tailwind CSS v4 pages and reusable components.
  - **Debugging & Verification**: Assisted in writing an automated headless Chrome CDP end-to-end verification script against a live Express server and MongoDB replica set to verify all user/admin flows and capture screenshots.
- **Reviews, Corrections, and Improvements Made**:
  - Diagnosed and fixed a Windows `mongod` child-process deadlock in `tests/helpers/mongoReplicaSet.js` caused by unread `stdout` pipes filling the OS buffer; switched to `--logpath` with `stdio: 'ignore'` and clean `shutdown` command handling.
  - Added a `DELETE /api/events/:id` guard in `event.service.js` to block deleting events that still have `CONFIRMED` bookings (`409 Conflict`), backed by a new integration test.
  - Fixed a Node 25 `jsdom` WebStorage stub issue (`localStorage.clear is not a function`) in `frontend/src/tests/setup.js`, refined `AdminDashboard` seat assertions, and added `pointer-events-none` to the toast container wrapper after inspecting the captured screenshots.
  - Adjusted `backend/vitest.config.js` (`coverage.all: false`) after observing duplicate `0%` Windows drive-letter casing entries in the initial V8 coverage output.
  - Note on Git co-authorship: Because Antigravity does not publish an official email address, `Co-authored-by: Antigravity <noreply@users.noreply.github.com>` was used in commit trailers with two preceding blank lines.
- **Impact on Workflow**: Using AI alongside strict Red-Green-Refactor execution accelerated boilerplate, schema validation, and UI scaffolding while keeping business-critical invariants (ACID transactions, race-condition guards, role isolation, and integer currency math) explicitly verified through automated tests and live browser runs.
