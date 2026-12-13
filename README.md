# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)**, **SOLID principles**, **Node.js + TypeScript (Express)**, **PostgreSQL (Prisma ORM / Neon)**, and a **React + Vite + Tailwind CSS** single-page application.

---

## Features

### User Capabilities
- **Authentication**: Secure user registration and login using `bcryptjs` password hashing and JWT bearer tokens.
- **Upcoming Events Dashboard**: Browse all upcoming events with real-time seat availability, event code, category, venue, date/time, and ticket price.
- **Multi-Criteria Search & Filtering**: Filter events by name, venue, category (`concert`, `conference`, `sports`, `theatre`), date range, and price range.
- **Ticket Booking**: Choose ticket count and book tickets; the **Book** button is disabled automatically if the event is sold out or has already started.
- **My Bookings & Cancellation**: View personal booking history with price snapshot at booking time, booking timestamp, and status (`confirmed` / `cancelled`). Cancel eligible upcoming bookings to restore seats atomically.

### Admin Capabilities
- **Event Management**: Create, update, and delete events via protected admin-only endpoints and UI modals.
- **Unique Event Code Enforcement**: Rejects duplicate event codes on creation or update with `409 Conflict`.
- **Seat Inventory Management**: Add additional seats to existing events (`POST /api/events/:id/add-seats`).

---

## Architecture & Tech Stack

- **Backend**: Node.js, TypeScript, Express, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Prisma ORM (`@prisma/client`)
- **Database**: PostgreSQL (configured for Neon Serverless PostgreSQL)
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide Icons
- **Testing**: Vitest, Supertest, React Testing Library, `@vitest/coverage-v8`

### SOLID & Clean Design
- **Dependency Inversion**: Services (`AuthService`, `EventService`, `BookingService`) depend on repository interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`) rather than concrete database clients.
- **Atomic Concurrency Control**: `PrismaBookingRepository` executes bookings and cancellations inside `prisma.$transaction` with conditional atomic updates so concurrent bookings cannot oversell seats and concurrent cancellations cannot double-refund seats.
- **Centralized Error & Validation Handling**: Typed domain errors (`AppError` subclasses) and shared Zod parsing (`parseOrThrow`) produce consistent HTTP status codes (`400`, `401`, `403`, `404`, `409`).

---

## REST API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new `USER` account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT |
| `GET` | `/api/events` | Authenticated | List all upcoming events |
| `GET` | `/api/events/search` | Authenticated | Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin only | Create a new event |
| `PUT` | `/api/events/:id` | Admin only | Update an existing event |
| `DELETE` | `/api/events/:id` | Admin only | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin only | Add seats to an event (`{ "seats": 50 }`) |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets (`{ "tickets": 2 }`) |
| `GET` | `/api/bookings/me` | Authenticated | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Booking owner | Cancel an upcoming confirmed booking |

---

## Local Setup Instructions

### Prerequisites
- **Node.js** v20+ and **npm**
- A **PostgreSQL** database (e.g., [Neon](https://neon.tech) serverless PostgreSQL URL)

### 1. Backend Setup
```powershell
cd backend
npm install
copy .env.example .env
```

Edit `backend/.env` and set your Neon `DATABASE_URL` and a strong `JWT_SECRET`:
```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST.neon.tech/neondb?sslmode=require"
JWT_SECRET="your-strong-secret-key"
```

Generate the Prisma client, push the schema to PostgreSQL, and seed the default Admin account + sample events:
```powershell
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run dev
```

Default seeded Admin credentials (configurable in `backend/.env`):
- **Email**: `admin@eventbook.local`
- **Password**: `AdminPassword123!`

The backend API runs at `http://localhost:4000`.

### 2. Frontend Setup
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

The React SPA runs at `http://localhost:5173`.

---

## Running Tests

See [TEST_REPORT.md](./TEST_REPORT.md) for the full test execution and coverage report.

```powershell
# Backend tests + coverage
cd backend
npm run test:coverage

# Frontend tests + coverage
cd frontend
npm run test:coverage
```

---

## Screenshots

### Authentication (Sign In / Create Account)
![Authentication Page](./assets/img1.png)

### Upcoming Events Dashboard & Search Filters
![Upcoming Events Dashboard](./assets/img2.png)

### My Bookings (Confirmed & Cancelled Reservations)
![My Bookings Page](./assets/img3.png)

### Admin Dashboard (Event CRUD & Seat Management)
![Admin Dashboard](./assets/img4.png)

---

## My AI Usage

### AI Tools Used
- **Google Antigravity CLI (Gemini)**: Used inside the workspace as a pair-programming assistant throughout implementation.

### How AI Was Used
- **Architecture & Planning**: Designed the layered TypeScript architecture (domain errors, repository interfaces, Prisma PostgreSQL repositories, and React component breakdown).
- **TDD Workflow (`Red -> Green -> Refactor`)**: Drafted Supertest integration specs and React Testing Library tests first for each feature slice (`auth`, `events`, `bookings`, and frontend flows), verified failing test runs, and implemented the code to pass them.
- **Database & Concurrency Logic**: Structured the Prisma PostgreSQL schema and transactional seat-decrement/cancellation guards (`updateMany` preconditions inside `$transaction`) to prevent overselling and double cancellations.
- **UI & Debugging**: Scaffolded the React + Tailwind CSS SPA components and resolved Vite `preserveSymlinks` and Express 5 `Request<{ id: string }>` TypeScript issues.

### Reflection on Impact
Using AI within a strict TDD workflow sped up repetitive boilerplate (route wiring, Zod schemas, Tailwind layouts, and test fixtures) while forcing every behavior and edge case to be verified by automated tests before moving forward. All commits, business rules, and test results were reviewed and verified directly in the terminal, and the unedited session transcript is stored in `prompts/`.
