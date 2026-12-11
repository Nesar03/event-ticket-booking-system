# Test Report – Event Ticket Booking System

## 1. Test Frameworks & Environment

- **Backend Unit & Integration**: Vitest `3.2.7` + Supertest `7.0.0` + `@vitest/coverage-v8`
- **Backend Test Database**: Persistent local MongoDB `8.3.4` single-node replica set (`rs0`) on `127.0.0.1:27019` (`backend/.mongo-test-data`), exercising genuine multi-document ACID transactions (`session.withTransaction`).
- **Frontend Component Testing**: Vitest `3.2.7` + React Testing Library `@testing-library/react` `16.2.0` + `@testing-library/jest-dom` + `jsdom`.
- **End-to-End Browser Verification**: Headless Google Chrome controlled via Chrome DevTools Protocol against a live Express backend, persistent MongoDB replica set, and built React SPA bundle.

---

## 2. Backend Test Execution Results

Command: `npm --prefix backend run test:coverage`

- **Test Files**: 6 passed (6)
- **Test Cases Executed**: 41
- **Passed**: 41
- **Failed**: 0
- **Duration**: 37.33s

### Suites Breakdown

| Suite | Tests | Passed | Failed | Focus |
| :--- | :---: | :---: | :---: | :--- |
| `tests/unit/currency.test.js` | 3 | 3 | 0 | INR-to-paise integer precision & validation |
| `tests/unit/validators.test.js` | 4 | 4 | 0 | Zod schemas, `AppError`, regex escaping |
| `tests/integration/health.test.js` | 3 | 3 | 0 | Replica-set transaction readiness, `/api/health`, 404 envelope |
| `tests/integration/auth.test.js` | 10 | 10 | 0 | Registration, role-elevation prevention, bcrypt, JWT, admin guard, `seedAdmin` |
| `tests/integration/events.test.js` | 11 | 11 | 0 | Event CRUD, duplicate `eventCode`, upcoming filter, multi-criteria search, `add-seats` |
| `tests/integration/bookings.test.js` | 10 | 10 | 0 | Transactional booking, invalid qty, insufficient seats, past event, concurrent oversell race (`Promise.all`), ownership, double cancel race, seat restoration, confirmed-booking delete guard |

### V8 Coverage Summary (Backend `src/**/*.js`, excluding `src/server.js`)

| Scope | % Statements | % Branch | % Functions | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| **All files** | **92.64%** | **71.56%** | **97.50%** | **92.64%** |
| `src/routes/*` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/validators/*` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/models/*` | 95.97% | 87.50% | 87.50% | 95.97% |
| `src/services/*` | 91.90% | 70.83% | 100.00% | 91.90% |
| `src/controllers/*` | 91.80% | 95.00% | 100.00% | 91.80% |
| `src/utils/*` | 95.83% | 78.94% | 100.00% | 95.83% |
| `src/config/*` | 85.96% | 20.00% | 100.00% | 85.96% |
| `src/middlewares/*` | 78.00% | 69.23% | 100.00% | 78.00% |

---

## 3. Frontend Test Execution Results

Command: `npm --prefix frontend test`

- **Test Files**: 5 passed (5)
- **Test Cases Executed**: 8
- **Passed**: 8
- **Failed**: 0
- **Duration**: 22.16s

### Suites Breakdown

| Suite | Tests | Passed | Failed | Focus |
| :--- | :---: | :---: | :---: | :--- |
| `src/tests/App.test.jsx` | 1 | 1 | 0 | Unauthenticated redirect to `/login` |
| `src/tests/AuthPages.test.jsx` | 2 | 2 | 0 | Login validation/submission, Register password confirmation |
| `src/tests/Home.test.jsx` | 1 | 1 | 0 | Upcoming event loading & debounced server-side search |
| `src/tests/EventDetails.test.jsx` | 2 | 2 | 0 | Ticket quantity & live total calculation, booking confirmation, sold-out/past disabled states |
| `src/tests/BookingsAndAdmin.test.jsx` | 2 | 2 | 0 | My Bookings rendering & cancel dialog, Admin Dashboard stats & Add Seats modal |

---

## 4. Production Build & E2E Verification

- `npm --prefix frontend run build`: Passed (`vite build` produced `dist/` in `5.91s`).
- Live full-stack E2E browser run (Headless Chrome + Express + MongoDB replica set `rs0`):
  - Verified `/login`, `/register` (live user creation), `/` (upcoming events + server-side search filter), `/events/:id` (quantity selection + live INR calculation + transactional booking confirmation), `/my-bookings` (confirmed booking display), `/admin` (admin login, KPI stats, event inventory table), and `390x844` mobile responsive viewport.
  - All 8 screenshots saved in `screenshots/`.

---

## 5. Remaining Limitations

1. **Local Replica Set Requirement**: Multi-document transactions require a replica-set-capable MongoDB deployment (`rs0` or MongoDB Atlas). A standalone `mongod` instance is intentionally rejected at startup (`verifyTransactionSupport`).
2. **Frontend Unit/Component Tests Mock Axios Services**: Frontend Vitest suites mock `eventService`/`bookingService` in `jsdom`; live HTTP integration was verified separately via the headless Chrome E2E run.
3. **Node 25 `jsdom` LocalStorage Warning**: Running Vitest with `jsdom` on Node `v25.2.1` emits a `--localstorage-file` warning; `frontend/src/tests/setup.js` provides a clean WebStorage polyfill so tests behave deterministically.
