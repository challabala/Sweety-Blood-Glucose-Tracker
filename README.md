# Sweety – Blood Glucose Tracker

Sweety is a full-stack application for recording blood glucose readings and reviewing personal history and trends. It was developed to provide a simple, account-based log with consistent daily slots and summaries. It is intended for individuals who want to organize their own readings; it does not provide medical advice.

## Features

### Authentication

- Register, sign in, check the current session, and sign out.
- Passwords are hashed with bcrypt.
- JWT sessions use an HTTP-only cookie, and protected APIs use the authenticated user's identity.

### Glucose readings

- Add, view, edit, and delete readings.
- Record readings in four daily slots: `MORNING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, and `AFTER_DINNER`.
- Accept whole-number values from 40 to 600 mg/dl and reject invalid or future dates.
- Limit each user to one reading per slot and four readings per calendar day.
- Browse reading history with pagination.

### Reports and dashboard

- Daily, month-to-date, and previous-month reports include the highest, lowest, average, and total number of readings.
- A monthly line chart shows each reading slot and leaves gaps for missing readings.
- The dashboard and history adapt to small screens and show loading, empty, and error states.
- Toast notifications and password visibility controls are included in the interface.

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript, Tailwind CSS, React Router, Axios |
| UI and charts | shadcn/ui-style Radix components, Material UI, Sonner, Lucide React, Recharts |
| Backend | Node.js, Express, JavaScript |
| Database | PostgreSQL with Prisma ORM; Neon is used for the hosted PostgreSQL database |
| Authentication | JWT, bcrypt, HTTP-only cookies |
| Tests and lint | Node.js test runner, Supertest, Oxlint |

## Project structure

```text
.
├── client/
│   ├── public/                  # Browser favicon
│   ├── src/
│   │   ├── api/                 # Axios client and API modules
│   │   ├── components/          # Shared forms, chart, navigation, and UI
│   │   │   └── ui/              # Reusable Radix UI components
│   │   ├── context/             # Authentication context and hook
│   │   ├── lib/                 # UI helpers and theme
│   │   ├── pages/               # Login, registration, dashboard, history, reports
│   │   ├── utils/               # Reading and date helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── tests/                   # Frontend utility tests
│   ├── .env.example
│   ├── components.json
│   ├── index.html
│   ├── jsconfig.json
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
├── docs/
│   └── screenshots/             # Screenshots of the running application
├── server/
│   ├── prisma/
│   │   ├── migrations/          # PostgreSQL migration history
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── config/              # Environment and Prisma client
│   │   ├── controllers/         # Authentication, reading, and report handlers
│   │   ├── middleware/          # JWT authentication
│   │   ├── routes/              # Health, authentication, reading, report routes
│   │   ├── utils/               # Cookies, JWT, and report helpers
│   │   └── validators/          # Reading and date validation
│   ├── tests/                   # API, validation, report, seed, and cookie tests
│   ├── .env.example
│   ├── package.json
│   └── package-lock.json
├── .gitignore
├── AGENTS.md
└── README.md
```

## Prerequisites

- Node.js 20.19 or newer in the 20.x line, or 22.12 or newer.
- npm 10 or newer.
- Git.
- A PostgreSQL database. The project setup below uses Neon PostgreSQL.

## Installation

```bash
git clone https://github.com/challabala/Sweety-Blood-Glucose-Tracker.git
cd Sweety-Blood-Glucose-Tracker

cd server
npm ci

cd ../client
npm ci
```

## Database and environment setup

1. Create a PostgreSQL database in Neon and copy its connection details. Keep connection strings private and use SSL as required by the provider.
2. Copy the environment templates from the repository root:

   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

   In PowerShell, use `Copy-Item server/.env.example server/.env` and `Copy-Item client/.env.example client/.env`.

3. Set the database and local JWT values in `server/.env`. Set `VITE_API_URL` in `client/.env` if the backend uses a different local address or port.
4. Generate Prisma Client, apply the checked-in development migration, and add the sample data:

   ```bash
   cd server
   npm run prisma:generate
   npm run prisma:migrate
   npm run prisma:seed
   ```

`DATABASE_URL` is used by Prisma Client. The Prisma datasource also requires `DIRECT_URL` for migration commands. If the database provider supplies separate pooled and direct connection strings, use the pooled string for `DATABASE_URL` and the direct string for `DIRECT_URL`. For a local PostgreSQL server without connection pooling, both may use the same connection string.

## Environment variables

### `server/.env`

| Variable | Purpose | Local value |
| --- | --- | --- |
| `PORT` | Express port | `5000` |
| `NODE_ENV` | Runtime mode | `development` |
| `DATABASE_URL` | Prisma Client PostgreSQL connection | `YOUR_POSTGRESQL_CONNECTION_STRING` |
| `DIRECT_URL` | Direct connection used by Prisma migrations | `YOUR_DIRECT_POSTGRESQL_CONNECTION_STRING` |
| `JWT_SECRET` | Secret used to sign and verify JWTs | Replace the template with a private random value |
| `CLIENT_URL` | Exact frontend origin allowed by CORS | `http://localhost:5173` |
| `JWT_EXPIRES_IN` | JWT session duration | `7d` |
| `COOKIE_NAME` | HTTP-only session cookie name | `sweety_token` |

### `client/.env`

| Variable | Purpose | Local value |
| --- | --- | --- |
| `VITE_API_URL` | Express API base URL | `http://localhost:5000/api` |

The `.env` files are ignored by Git. Commit only the placeholder `.env.example` files; do not put database credentials or private JWT secrets in them.

## Run locally

Start the backend in one terminal:

```bash
cd server
npm run dev
```

The API listens at `http://localhost:5000`. Its health endpoint is `http://localhost:5000/api/health`.

Start the frontend in another terminal:

```bash
cd client
npm run dev
```

Vite serves the application at `http://localhost:5173`.

## API

Protected endpoints use the HTTP-only session cookie. Errors return a JSON object with an `error` message.

### Health and authentication

| Method | Endpoint | Authentication | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Check that the API is responding |
| `POST` | `/api/auth/register` | Public | Create an account and start a session |
| `POST` | `/api/auth/login` | Public | Sign in and start a session |
| `POST` | `/api/auth/logout` | Public | Clear the session cookie |
| `GET` | `/api/auth/me` | Required | Return the current user's profile |

Registration request:

```json
{ "name": "Alex Doe", "email": "alex@example.com", "password": "ExamplePass123" }
```

Login request:

```json
{ "email": "alex@example.com", "password": "ExamplePass123" }
```

### Readings

| Method | Endpoint | Authentication | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/readings` | Required | Add a reading |
| `GET` | `/api/readings` | Required | List readings; accepts `date`, `page`, and `limit` query parameters |
| `GET` | `/api/readings/:id` | Required | Get one of the current user's readings |
| `PUT` | `/api/readings/:id` | Required | Update one of the current user's readings |
| `DELETE` | `/api/readings/:id` | Required | Delete one of the current user's readings |

Create or update request:

```json
{ "readingDate": "2026-12-07", "slot": "MORNING", "value": 95 }
```

History example: `GET /api/readings?page=1&limit=20`. The interface offers page sizes of 10, 20, and 50; the API defaults to 20 and accepts up to 100 rows per page. A list response includes reading data and pagination metadata:

```json
{
  "success": true,
  "data": [{ "id": "<reading-uuid>", "readingDate": "2026-12-07", "slot": "MORNING", "value": 95 }],
  "pagination": { "currentPage": 1, "limit": 20, "totalItems": 1, "totalPages": 1 }
}
```

Successful creation returns `201` with `{ "message": "Reading created successfully", "reading": { ... } }`; an update returns the updated reading, and deletion returns a confirmation message.

### Reports

| Method | Endpoint | Authentication | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/reports?date=YYYY-MM-DD` | Required | Daily, month-to-date, and previous-month summaries for the selected date |
| `GET` | `/api/reports/monthly-trend?month=YYYY-MM` | Required | One chart point per calendar day in the selected month |

Each summary includes its date range, reading count, minimum, maximum, average, and an empty-state message. The daily summary also includes that day's readings. Monthly trend points include each slot's value or `null` when the slot has no reading.

## Tests and build

Run backend tests:

```bash
cd server
npm test
```

Run frontend tests, lint, and a production build:

```bash
cd client
npm test
npm run lint
npm run build
```

Backend tests cover authentication, reading CRUD and validation, ownership, pagination, reports, seed data, CORS, and cookie options. Frontend tests cover reading and date helper functions.

## Sample data

Run `cd server && npm run prisma:seed` to create the demo user and sample readings. The seed is safe to repeat; it upserts the dedicated demo data and stops without changing an unrelated account that already uses the demo email.

- Email: `demo@sweety.com`
- Password: `SweetyDemo@123`

These credentials are public and are intended only for the demo account.

## Screenshots

The following screenshots are in [`docs/screenshots/`](docs/screenshots/README.md):

- [Login](docs/screenshots/01-login.png) and [registration](docs/screenshots/02-signup.png)
- [Dashboard](docs/screenshots/03-dashboard.png), [daily readings](docs/screenshots/04-daily-readings.png), and [add-reading form](docs/screenshots/05-add-reading.png)
- [Paginated history](docs/screenshots/06-reading-history-pagination.png) and [monthly trend chart](docs/screenshots/07-monthly-glucose-chart.png)
- [Daily report](docs/screenshots/08-daily-report.png), [month-to-date report](docs/screenshots/09-month-to-date-report.png), and [previous-month report](docs/screenshots/10-previous-month-report.png)
- [Mobile dashboard](docs/screenshots/11-mobile-dashboard.png)

## Assumptions and future ideas

- Each user can access only their own readings.
- Each user can record at most four readings per day, one per slot.
- Glucose values must be whole numbers from 40 to 600 mg/dl.
- Future reading dates are not allowed.

Possible future improvements include doctor and patient roles, email notifications, background reminders, Redis caching, Docker support, and more frontend automated tests. These are ideas only; they are not current features.
