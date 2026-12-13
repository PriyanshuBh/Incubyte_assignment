# Test Report — StagePass Event Ticket Booking System

## Summary

| Suite | Runner | Test Files | Passed | Failed |
| :--- | :--- | :---: | :---: | :---: |
| Backend API (`backend/`) | Vitest + Supertest | 5 | 32 | 0 |
| Frontend SPA (`frontend/`) | Vitest + React Testing Library | 1 | 4 | 0 |
| **Total** | | **6** | **36** | **0** |

---

## Backend Test Suite (`cd backend && npm run test:coverage`)

All **32 tests** across **5 test files** passed:

- `tests/middlewareAndConfig.test.ts` (2 tests): Centralized error handler (`AppError`, `ZodError`, Prisma `P2002`, 500 fallback) and `loadEnv()` validation.
- `tests/auth.test.ts` (9 tests): User registration, forced `USER` role on public registration, duplicate email rejection (`409`), payload validation (`400`), login (`200` / `401`), and missing/invalid Bearer JWT rejection (`401`).
- `tests/events.test.ts` (9 tests): Admin-only event creation/update/delete (`201` / `200` / `403`), unique `eventCode` enforcement (`409`), upcoming-events filtering, multi-filter search (`name`, `venue`, `category`, date range, price range), and `add-seats` validation.
- `tests/bookings.test.ts` (9 tests): Ticket booking, `totalPrice` snapshot preservation after later price updates, integer/range ticket validation without seat mutation, past-event booking guard, user-scoped `/api/bookings/me`, owner-only cancellation, seat restoration, double-cancellation guard, and started-event cancellation guard.
- `tests/edgeCases.test.ts` (3 tests): `/api/health`, invalid search filter query rejection (`400`), and `404` responses on missing resources.

### Backend Coverage Highlights (v8)
- `src/app.ts`: **100%** statements / **100%** branches / **100%** functions
- `src/config/env.ts`: **100%** statements / **100%** branches / **100%** functions
- `src/domain/errors.ts`: **100%** statements / **100%** branches / **100%** functions
- `src/utils/validate.ts`: **100%** statements / **100%** functions
- `src/routes/`: **96.72%** statements / **93.33%** branches / **100%** functions
- `src/services/`: **95.10%** statements / **91.04%** branches / **89.47%** functions
- `src/middleware/`: **90.90%** statements / **86.36%** branches / **100%** functions

*(Note: `src/repositories/prisma/*` holds the PostgreSQL/Prisma runtime adapters tested against a live Neon `DATABASE_URL` when running the server/seed.)*

---

## Frontend Test Suite (`cd frontend && npm run test:coverage`)

All **4 end-to-end component test flows** in `src/test/App.test.tsx` passed:

1. Login & registration form toggle and validation fields.
2. Authenticated events dashboard rendering, disabled **Book** button on sold-out and already-started events, ticket booking, and search endpoint invocation.
3. **My Bookings** rendering and **Cancel Booking** visibility/disabled state after cancellation.
4. **ADMIN** UI controls (`Create Event` modal, `Add Seats` modal, `Edit`, `Delete`).

### Frontend Coverage Summary (v8)
- **All files**: **87.40%** statements / **73.06%** branches / **69.41%** functions / **87.40%** lines
- `src/App.tsx`: **100%**
- `src/components/EventCard.tsx`: **98.46%**
- `src/components/EventFormModal.tsx`: **95.62%**
- `src/components/AddSeatsModal.tsx`: **95.06%**
- `src/pages/AuthPage.tsx`: **94.76%**
- `src/components/Navbar.tsx`: **94.44%**
- `src/context/ThemeContext.tsx`: **93.75%**
- `src/pages/EventsDashboardPage.tsx`: **87.76%**
- `src/pages/MyBookingsPage.tsx`: **85.45%**

### Production Build Check
- `backend`: `npm run build` (`tsc`) passed with 0 errors.
- `frontend`: `npm run build` (`tsc -b && vite build`) passed cleanly, outputting `dist/` bundle.
