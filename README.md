# Sweety – Blood Glucose Tracker

A full-stack web application for logging daily blood glucose measurements and tracking **Daily**, **Month-to-Date**, and **Previous-Month** statistics. Built with React, Vite, Tailwind CSS, Node.js, Express, Prisma ORM, and Neon PostgreSQL.

---

## Project Overview

Sweety helps individuals track up to four daily blood glucose readings across structured meal-time slots (`Morning`, `After Breakfast`, `After Lunch`, `After Dinner`). Every reading is persisted in PostgreSQL via Prisma ORM, protected by HTTP-only JWT cookie authentication, and aggregated cleanly in the database to deliver real-time daily, month-to-date, and previous-month analytics.

---

## Features

- **User Authentication:** Register, login, logout, and persistent session verification (`GET /api/auth/me`) using `bcrypt` password hashing and HTTP-only JWT cookies.
- **Glucose Reading CRUD:** Create, view, filter by date, update, and delete glucose readings with confirmation prompts.
- **Paginated Reading History:** Browse readings 10, 20, or 50 at a time; the API defaults to 20 and supports up to 100 per page.
- **Strict Business Validations:**
  - Glucose value required and constrained to integer values between `40` and `600` mg/dl.
  - Strictly validates calendar dates (`YYYY-MM-DD`) and prevents future dates.
  - Enforces one reading per slot per date per user via PostgreSQL unique constraint (`@@unique([userId, readingDate, slot])`).
  - Enforces a maximum of four readings per day per user safely under concurrent requests using serializable transactions.
- **Reports & Analytics:** Database-aggregated **Daily**, **Month-to-Date**, and **Previous-Month** reports (highest, lowest, 1-decimal rounded average, count, and friendly empty-state messages), including clean December-to-January year transitions.
- **Monthly Glucose Trends:** Responsive Recharts line chart for morning, after-breakfast, after-lunch, and after-dinner readings, with calendar-day gaps and a month selector.
- **Responsive Healthcare UI:** Clean desktop and mobile interface built with React, Tailwind CSS, React Router, and Axios.

---

## Technology Stack

- **Frontend:** React.js (Vite), JavaScript, Tailwind CSS v4, React Router, Axios, Recharts
- **Backend:** Node.js, Express.js v5, JavaScript, Prisma ORM v6
- **Database:** PostgreSQL (Neon cloud database)
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcrypt`, `cookie-parser`, HTTP-only cookies, CORS credentials
- **Testing & Linting:** Node.js built-in test runner (`node:test`), `supertest`, `oxlint`

---

## Project Folder Structure

```text
sweety-glucose-tracker/
├── client/
│   ├── src/
│   │   ├── api/                    # Centralized Axios client and API modules
│   │   ├── components/             # Navbar, ProtectedRoute, ReadingForm, Modals, StatCard
│   │   ├── context/                # AuthContext and useAuth hook
│   │   ├── pages/                  # Register, Login, Dashboard, Form, History, Reports
│   │   ├── utils/                  # Calendar date, slot labels, glucose status helpers
│   │   ├── App.jsx                 # React Router routes and auth provider
│   │   ├── index.css               # Tailwind CSS entry
│   │   └── main.jsx                # React root entry
│   ├── tests/                      # Frontend utility unit tests
│   ├── .env.example                # Frontend environment variable template
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── prisma/
│   │   ├── migrations/             # Prisma PostgreSQL SQL migrations
│   │   ├── schema.prisma           # User, Reading, ReadingSlot schema
│   │   └── seed.js                 # Idempotent demo user & sample readings seed
│   ├── src/
│   │   ├── config/                 # Environment loader and PrismaClient singleton
│   │   ├── controllers/            # Auth, Reading, and Report request handlers
│   │   ├── middleware/             # JWT cookie requireAuth middleware
│   │   ├── routes/                 # /api/health, /api/auth, /api/readings, /api/reports
│   │   ├── utils/                  # JWT signing, cookie helpers, report date math
│   │   ├── validators/             # Reusable reading and calendar date validators
│   │   ├── app.js                  # Express app, CORS, JSON parser, error handler
│   │   └── server.js               # Server startup listener
│   ├── tests/                      # Auth, reading CRUD/validation, and report tests
│   ├── .env.example                # Backend environment variable template
│   └── package.json
├── .gitignore
├── AGENTS.md
└── README.md
```

---

## Prerequisites

- **Node.js** v20+ (tested on Node v25.6.1)
- **npm** v10+
- A **Neon PostgreSQL** account and database ([neon.tech](https://neon.tech))

---

## Installation Instructions

Clone the repository and install dependencies for both backend and frontend:

```bash
git clone https://github.com/challabala/Sweety-Blood-Glucose-Tracker.git
cd Sweety-Blood-Glucose-Tracker

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

---

## Neon PostgreSQL Database Setup

1. Sign in to [Neon](https://neon.tech) and create a new PostgreSQL project.
2. Copy the **Connection String** (make sure `?sslmode=require` is included).
3. Paste it into `DATABASE_URL` in `server/.env`.

---

## Environment Variable Setup

Create `.env` files from the provided `.env.example` templates (never commit `.env` files).

### Backend (`server/.env`)
```bash
cp server/.env.example server/.env
```
Update `server/.env`:
```env
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
JWT_SECRET="replace_with_a_long_random_secret_at_least_32_chars"
JWT_EXPIRES_IN="7d"
COOKIE_NAME="sweety_token"
```

### Frontend (`client/.env`)
```bash
cp client/.env.example client/.env
```
Verify `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Database Migration Instructions

Generate the Prisma Client and apply migrations to your Neon PostgreSQL database:

```bash
cd server
npm run prisma:generate
npm run prisma:migrate
```

---

## Seed Command

Populate the database with one demo account and sample readings spanning today, earlier in the current month, and the previous month (safe to run repeatedly):

```bash
cd server
npm run prisma:seed
```

---

## How to Start Backend

```bash
cd server
npm run dev
```
The API server starts on `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

---

## How to Start Frontend

Open a second terminal:

```bash
cd client
npm run dev
```
The React app starts on `http://localhost:5173`.

---

## API Endpoint Documentation

All protected endpoints authenticate via the HTTP-only `sweety_token` cookie (`withCredentials: true` in Axios).

### Health
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns `{ status, service, timestamp }` |

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register with `{ name, email, password }`; sets HTTP-only JWT cookie |
| `POST` | `/api/auth/login` | Public | Login with `{ email, password }`; sets HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clears the HTTP-only JWT cookie |
| `GET` | `/api/auth/me` | Protected | Returns authenticated user profile (`id`, `name`, `email`, `createdAt`) |

### Glucose Readings (`/api/readings`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/readings` | Protected | Create reading `{ readingDate, slot, value }` |
| `GET` | `/api/readings` | Protected | List authenticated user's readings (optional `?date=YYYY-MM-DD`, `?page=1`, `?limit=20`; limit maximum is 100). Returns `data` and `pagination` metadata; `readings` is retained for compatibility. |
| `GET` | `/api/readings/:id` | Protected | Get a single reading owned by the authenticated user |
| `PUT` | `/api/readings/:id` | Protected | Update reading `{ readingDate, slot, value }` |
| `DELETE` | `/api/readings/:id` | Protected | Delete reading owned by the authenticated user |

### Reports (`/api/reports`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/reports?date=YYYY-MM-DD` | Protected | Returns `daily`, `monthToDate`, and `previousMonth` stats + daily readings |
| `GET` | `/api/reports/monthly-trend?month=YYYY-MM` | Protected | Returns one point per day with four slot values (`null` when missing) and that day's `readingCount`; future months are rejected. |

---

## Testing Instructions

### Backend Tests
```bash
cd server
npm test
```
Runs unit and integration tests for authentication, reading CRUD/validation/concurrency, and report boundaries (`node --test`).

### Frontend Tests, Lint & Build
```bash
cd client
npm test
npm run lint
npm run build
```

---

## Demo Login Credentials

After running `npm run prisma:seed` in `server/`, sign in at `http://localhost:5173/login`:

- **Email:** `demo@sweety.app`
- **Password:** `DemoPassword123`

*(Today has 3 of 4 slots seeded so you can immediately demonstrate adding a 4th reading in a live walkthrough, along with existing Month-to-Date and Previous-Month reports.)*

---

## Assumptions

- Glucose measurements are recorded in **mg/dl** as whole integers between `40` and `600`.
- Calendar dates follow `YYYY-MM-DD` without time-of-day components; PostgreSQL `DATE` columns are stored and queried at UTC midnight to avoid timezone off-by-one shifts.
- Each user can log up to 4 readings per calendar date, corresponding to `MORNING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, and `AFTER_DINNER`.
- Frontend and backend are developed on `localhost:5173` and `localhost:5000`; in production over HTTPS, `NODE_ENV=production` switches auth cookies to `Secure` + `SameSite=None`.

---

## Improvements for Future Versions

- Password reset / email verification flow and profile settings (e.g., unit preference `mg/dl` vs `mmol/L`).
- 7-day and 30-day trend views and CSV/PDF export for doctor visits.
- Optional notes/tags per reading (medication, meal details, exercise).
- Rate limiting on `/api/auth/login` and `/api/auth/register` plus automated Playwright browser CI tests.
