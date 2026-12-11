# Implementation Plan – Event Ticket Booking System

## 1. Objective & Scope

Build a production-grade, full-stack MERN **Event Ticket Booking System** adhering strictly to the official Incubyte TDD Kata assessment requirements:
- **Backend**: Node.js, Express.js (ES Modules), MongoDB, Mongoose ODM, JWT, bcrypt, Zod.
- **Frontend**: React.js, Vite, Tailwind CSS, Axios, React Router DOM, Context API.
- **Testing**: Vitest + Supertest (backend unit & integration tests against a persistent replica-set test database), Vitest + React Testing Library (frontend component tests).
- **Methodology**: Strict Red-Green-Refactor Test-Driven Development (TDD) for all backend modules, clean controller-service-model architecture, atomic MongoDB transactions for booking and cancellation, and incremental Git commits with verified AI co-authorship trailers.

---

## 2. System Architecture

### 2.1 High-Level Monorepo Layout

```text
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── config/          # DB connection, env loader, transaction support check
│   │   ├── controllers/     # HTTP request/response handling (no business logic)
│   │   ├── services/        # Core business logic & Mongoose transaction orchestration
│   │   ├── models/          # Mongoose schemas, hooks, and indexes
│   │   ├── routes/          # Express route definitions
│   │   ├── middlewares/     # JWT auth, ADMIN role guard, Zod validation, error handler
│   │   ├── validators/      # Zod schemas for auth, events, and bookings
│   │   ├── utils/           # AppError, asyncHandler, currency & response helpers
│   │   ├── app.js           # Express app configuration
│   │   └── server.js        # Server bootstrap & graceful shutdown
│   ├── tests/
│   │   ├── unit/            # Pure unit tests (currency, validators, error handling)
│   │   ├── integration/     # Supertest + persistent MongoDB replica set tests
│   │   └── helpers/         # Test DB lifecycle, auth & fixture helpers
│   ├── scripts/             # Admin seeding script & local replica set helper
│   ├── .env.example
│   ├── .env.test.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components (common, events, bookings, admin)
│   │   ├── pages/           # Login, Register, Home, EventDetails, MyBookings, AdminDashboard, CreateEvent, EditEvent
│   │   ├── layouts/         # App shell & navigation layout
│   │   ├── context/         # AuthContext & ToastContext
│   │   ├── hooks/           # Custom hooks (useAuth, useToast, useDebounce)
│   │   ├── services/        # Axios API client & endpoint service modules
│   │   ├── utils/           # Currency/date formatters & validation helpers
│   │   ├── routes/          # ProtectedRoute & AdminRoute guards
│   │   ├── tests/           # React Testing Library component tests
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── docs/
├── prompts/
├── screenshots/
├── README.md
├── .gitignore
└── package.json
```

### 2.2 Separation of Concerns

1. **Routes** map HTTP endpoints to middleware chains (`authenticate`, `authorizeAdmin`, `validateRequest`) and controller methods.
2. **Validators** enforce strict input types, bounds, and sanitization via Zod before controllers execute.
3. **Controllers** extract validated inputs and authenticated user context, invoke services, and format uniform JSON responses.
4. **Services** encapsulate all domain rules, MongoDB queries, duplicate checks, and multi-document ACID transactions (`mongoose.startSession()` + `session.withTransaction()`).
5. **Models** define persistent schema constraints, password hashing helpers, and database indexes.

---

## 3. Core Business Rules & Edge Cases

| Area | Edge Case / Rule | Handling Strategy |
| :--- | :--- | :--- |
| **Auth** | User attempts to register with `role: "ADMIN"` | Registration DTO strips/rejects `role` and explicitly assigns `USER`. |
| **Auth** | Duplicate email with different casing (`User@Test.com`) | Email normalized to lowercase + trimmed; unique index + pre-check returns `409 Conflict`. |
| **Auth** | Password exposure in API responses | `password` has `select: false`; `toJSON` transform and user serializer strip `password`. |
| **Events** | Duplicate `eventCode` on create or update | Normalized uppercase `eventCode`; checked in service and backed by MongoDB unique index (`409 Conflict`). |
| **Events** | Invalid `ticketPrice` (`<= 0`, non-numeric, >2 decimals) | Validated via Zod; stored as integer **paise** (`Math.round(inr * 100)`) to avoid floating-point errors. |
| **Events** | Search with combined filters & regex metacharacters | Regex special characters escaped before `$regex`; server-side MongoDB query combining `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`. |
| **Events** | Deleting an event with existing bookings | Decide explicitly: block deletion if confirmed bookings exist (`409`) or allow only when safe; check and document cleanly. |
| **Booking** | Non-integer (`1.5`), zero (`0`), or negative (`-3`) tickets | Rejected at validator (`400 Bad Request`) and double-checked in service; inventory untouched. |
| **Booking** | Event already started or in the past | Checked against server UTC time (`event.dateTime <= new Date()`) inside transaction (`400 Bad Request`). |
| **Booking** | Concurrent requests exceeding remaining seats | Atomic `findOneAndUpdate` with `{ _id, seatsAvailable: { $gte: tickets }, dateTime: { $gt: now } }` inside a MongoDB replica-set transaction. Only one succeeds; losers abort cleanly (`409 Conflict`). |
| **Booking** | Price changes after booking | `unitPriceAtBooking` and `totalPrice` snapshot the event price at booking time. |
| **Cancel** | Another user tries to cancel someone else's booking | Ownership check (`booking.userId === req.user.id`) inside transaction returns `403 Forbidden`. |
| **Cancel** | Double cancellation (sequential or concurrent) | Conditional `findOneAndUpdate({ _id, userId, status: 'CONFIRMED' }, { $set: { status: 'CANCELLED' } })` inside transaction prevents duplicate seat restoration. |
| **Cancel** | Cancellation after event start time | Rejected (`400 Bad Request`) inside transaction; seats not restored. |
| **DB** | Standalone MongoDB without replica set | Startup / transaction verification checks `hello.setName` and refuses non-transactional fallback. |

---

## 4. Phased Implementation Roadmap

1. **Phase 1 – Requirement Analysis & Planning**: Architecture, DB schema, API contract, and test plan documentation.
2. **Phase 2 – Project Initialization**: Monorepo scaffolding, Express app, Mongoose connection + replica set verification, Vite + React + Tailwind CSS setup, Vitest + Supertest + RTL config, initial Git commits.
3. **Phase 3 – Authentication (TDD)**: Red-Green-Refactor for User model, registration, login, bcrypt hashing, JWT middleware, admin guard, and secure admin seeding script.
4. **Phase 4 – Event Management (TDD)**: Red-Green-Refactor for Event model, CRUD, upcoming listing, multi-criteria server-side search/filter, and `add-seats`.
5. **Phase 5 – Ticket Booking & Cancellation (TDD)**: Red-Green-Refactor for Booking model, transactional booking, concurrency/overselling protection, user booking history, and transactional cancellation with exact seat restoration.
6. **Phase 6 – Frontend Auth & Events Dashboard**: AuthContext, Axios interceptors, Login, Register, Protected/Admin routes, Navbar, Home dashboard with server-side search/filters, skeletons, and toasts.
7. **Phase 7 – Booking & Admin Frontend**: EventDetails with live total & validation, Booking confirmation dialog/feedback, MyBookings with cancel confirmation, AdminDashboard, CreateEvent, EditEvent, and Add Seats modal.
8. **Phase 8 – Complete Integration**: End-to-end connection with live backend & MongoDB replica set; zero mock data.
9. **Phase 9 – Quality Assurance**: Full backend unit/integration suite, frontend RTL tests, concurrent booking verification, security checks, and responsive UI inspection.
10. **Phase 10 – Submission Preparation**: Actual screenshots in `screenshots/`, comprehensive `README.md`, `My AI Usage`, `prompts/` archive, test report, and clean Git commit history check.
