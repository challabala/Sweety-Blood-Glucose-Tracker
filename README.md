# Sweety – Blood Glucose Tracker

Sweety is a full-stack application for recording blood glucose readings and reviewing personal daily and monthly trends. It gives each user a simple place to log measurements, browse their history, and compare daily, month-to-date, and previous-month summaries.

## Features

### Authentication

- Register and sign in with an email and password.
- Passwords are hashed with bcrypt.
- JWT sessions are stored in an HTTP-only cookie.
- Dashboard, reading, history, and report routes require authentication.

### Glucose reading management

- Add, view, edit, and delete readings.
- Record one value in each of four daily slots: `MORNING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, and `AFTER_DINNER`.
- Validate whole-number values from 40 to 600 mg/dl and reject future dates.
- Enforce one reading per slot and a maximum of four readings per user per calendar day.
- Browse history with 10, 20, or 50 rows per page. The API defaults to 20 and accepts up to 100 per page.

### Reports and chart

- Daily, month-to-date, and previous-month reports show highest, lowest, average, and total readings.
- Monthly Recharts line chart shows the four daily slots. Missing slots are represented as gaps; months with no readings show an empty state.
- Choose any past or current month for the chart.

### Interface

- Responsive React dashboard and reading history layouts.
- Loading indicators and friendly empty/error states.
- Sonner toast notifications for authentication actions.
- Password show/hide control on sign-in and registration forms.
- shadcn-style Radix UI components, Tailwind CSS, selected MUI date/progress components, and Lucide icons.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, Vite 8, JavaScript, Tailwind CSS 4, React Router, Axios |
| UI and charts | shadcn-style Radix UI, MUI, Sonner, Lucide React, Recharts |
| Backend | Node.js, Express 5, JavaScript |
| Data | PostgreSQL (Neon), Prisma ORM 6 |
| Authentication | JWT (`jsonwebtoken`), bcrypt, HTTP-only cookies |
| Tests and lint | Node.js built-in test runner, Supertest, Oxlint |

## Project structure

```text
.
├── client/
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── api/                # Axios API modules
│   │   ├── components/         # Shared forms, chart, history controls, UI
│   │   ├── context/            # Authentication context and hook
│   │   ├── lib/                # UI helpers and MUI theme
│   │   ├── pages/              # Login, registration, dashboard, history, reports
│   │   └── utils/              # Reading and date helpers
│   ├── tests/                  # Frontend utility tests
│   ├── .env.example
│   └── package.json
├── server/
│   ├── prisma/
│   │   ├── migrations/         # PostgreSQL migrations
│   │   ├── schema.prisma
│   │   └── seed.js             # Idempotent public demo data
│   ├── src/
│   │   ├── config/             # Environment and Prisma configuration
│   │   ├── controllers/        # Auth, reading, and report handlers
│   │   ├── middleware/         # JWT authentication
│   │   ├── routes/             # Express API routes
│   │   ├── utils/
│   │   └── validators/
│   ├── tests/                  # API and helper tests
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── screenshots/            # Application screenshots
│   └── DEMO-SCRIPT.md
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js **20.19 or newer in the 20.x line, or 22.12 or newer**. These versions satisfy the Vite 8 engine requirement. Node 25.6.1 was used for the project checks.
- npm 10 or newer.
- Git.
- A PostgreSQL database. This project is configured for Neon PostgreSQL.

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

1. Create a PostgreSQL project in [Neon](https://neon.tech) and copy its PostgreSQL connection string. Keep the connection string private and retain `sslmode=require`.
2. From the repository root, create local environment files from the templates:

   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

   In PowerShell, `Copy-Item server/.env.example server/.env` and `Copy-Item client/.env.example client/.env` do the same.

3. Set `DATABASE_URL` in `server/.env` to Neon’s pooled connection string for runtime queries, and `DIRECT_URL` to Neon’s direct, unpooled connection string for migrations. Set a private random `JWT_SECRET` of at least 32 characters. Do not commit either `.env` file.
4. Keep `CLIENT_URL` aligned with the frontend origin and `VITE_API_URL` aligned with the backend API URL. The defaults below are for local development.
5. Apply the checked-in migration, generate Prisma Client, and seed the public demonstration account:

   ```bash
   cd server
   npm run prisma:migrate
   npm run prisma:generate
   npm run prisma:seed
   ```

The seed command is safe to run again: it reuses its dedicated demo account and upserts sample readings by user, date, and slot. If the email already belongs to a different account, seeding stops without changing that account.

## Environment variables

### `server/.env`

| Variable | Required | Purpose | Local default/example |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | Pooled PostgreSQL connection used by the application | `postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require` |
| `DIRECT_URL` | Yes for Prisma commands | Unpooled PostgreSQL connection used by Prisma migrations | `postgresql://USER:PASSWORD@DIRECT_HOST/DATABASE?sslmode=require` |
| `JWT_SECRET` | Yes for authentication | Signs and verifies session JWTs; use a private random value | `replace_with_a_secure_random_secret_at_least_32_chars` |
| `PORT` | No | Express listening port | `5000` |
| `CLIENT_URL` | No | Allowed credentialed CORS origin | `http://localhost:5173` |
| `NODE_ENV` | No | Runtime mode; production cookies require HTTPS | `development` |
| `JWT_EXPIRES_IN` | No | JWT duration | `7d` |
| `COOKIE_NAME` | No | Name of the HTTP-only authentication cookie | `sweety_token` |

### `client/.env`

| Variable | Required | Purpose | Local default/example |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | Express API base URL | `http://localhost:5000/api` |

There are no root-level environment variables. Actual `.env` files are excluded by `.gitignore`; only the placeholder templates belong in Git.

## Run locally

In terminal one:

```bash
cd server
npm install
npm run dev
```

The API listens at `http://localhost:5000`. Check `http://localhost:5000/api/health`.

In terminal two:

```bash
cd client
npm install
npm run dev
```

Vite serves the app at `http://localhost:5173`.

## Production deployment

The deployment uses Vercel for the React frontend, Render for the Express API, and Neon PostgreSQL for data. Replace every placeholder below with the actual URL shown by the relevant provider; no production domain is assumed here.

### Vercel frontend

1. Import the GitHub repository and select the `main` branch.
2. Set **Root Directory** to `client`, **Framework Preset** to Vite, and **Node.js Version** to `24.x`.
3. Use **Build Command** `npm run build` and **Output Directory** `dist`.
4. Add the frontend-safe environment variable `VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api` for Production (and Preview only if Preview should use the same API). Do not add database URLs or JWT secrets to Vercel.
5. Deploy. `client/vercel.json` routes React Router paths to `index.html`, so direct navigation and page refreshes are served by the SPA. Vercel serves files found in the deployment filesystem before applying rewrites, so built assets keep their original paths.

### Render backend

Create a **Node Web Service** connected to this repository's `main` branch. Configure:

| Setting | Value |
| --- | --- |
| Root Directory | `server` |
| Node Version | `24.22.1` (`NODE_VERSION`) |
| Build Command | `npm ci --include=dev && npm run prisma:generate` |
| Pre-Deploy Command | `npx prisma migrate deploy` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

The pre-deploy command applies only checked-in migrations and does not reset data. Render offers pre-deploy commands on paid web services; if the selected plan does not offer one, run `npx prisma migrate deploy` as a one-off command before deploying the new backend version. Do not replace migrations with `prisma db push`.

Node.js 24 is supported by Vite 8. Render supplies `PORT`; the API binds to `0.0.0.0` and uses that value.

### Production environment variables

Set these in the Render service dashboard. Keep secret values private and do not add them to Git:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Neon pooled PostgreSQL connection string (`sslmode=require`) |
| `DIRECT_URL` | Neon direct, unpooled PostgreSQL connection string (`sslmode=require`) |
| `JWT_SECRET` | A newly generated, private random secret of at least 32 characters |
| `CLIENT_URL` | Exact Vercel production origin, e.g. `https://YOUR-PROJECT.vercel.app` |
| `JWT_EXPIRES_IN` | `7d` (or your chosen session duration) |
| `COOKIE_NAME` | `sweety_token` (or your chosen cookie name) |

Set `VITE_API_URL` only in Vercel, to the Render base URL ending in `/api`. Keep the `/api` suffix exactly once. `DATABASE_URL`, `DIRECT_URL`, and `JWT_SECRET` are backend-only values. The database must already contain the checked-in migration history before `migrate deploy` runs; take a backup before any production schema change.

### CORS and authentication

The backend allows the exact production Vercel origin and the exact `CLIENT_URL` configured in Render, with credentialed requests and CORS preflight handling. Set `CLIENT_URL` to the Vercel origin without a trailing slash. `http://localhost:5173` is allowed only outside production. Do not use a wildcard origin with credentials. Axios normalizes `VITE_API_URL` so the `/api` prefix is present exactly once.

Production auth cookies are HttpOnly, Secure, `SameSite=None`, and use `Path=/`; Axios sends credentials. Vercel and Render default domains are cross-site, and some browser privacy settings block third-party cookies. Test signup, login, authenticated routes, and logout in the deployed browser. If cookie policy blocks sessions, use app and API custom domains under the same registrable domain (for example, `app.example.com` and `api.example.com`) and retain the exact-origin CORS rule. Do not switch JWTs to local storage or weaken cookie security.

### Deployment checks and troubleshooting

- Open `https://YOUR-RENDER-SERVICE.onrender.com/api/health`; it should return HTTP 200 JSON. Use the actual Render URL from its dashboard.
- Open the Vercel URL and refresh `/login`, `/register`, `/dashboard`, `/history`, and `/reports` to check the SPA fallback and protected-route behavior.
- If API calls fail, confirm `VITE_API_URL` ends in `/api`, redeploy Vercel after changing it, and confirm `CLIENT_URL` exactly matches the browser's Vercel origin.
- If Render fails during build or pre-deploy, check that `DATABASE_URL` and `DIRECT_URL` are both configured, that the direct Neon URL is unpooled, and that the migration completed. Never paste connection strings into logs or support tickets.
- If login appears successful but the next request is unauthenticated, inspect browser cookie settings and use same-site custom domains if third-party cookies are blocked.
- Check Render deploy logs for startup errors and the Vercel build log for client errors. Do not put secret values in logs.

Once Vercel and Render are connected to GitHub, future pushes to the linked `main` branch trigger deployments. This repository is prepared for those dashboard settings; no production deployment is claimed until the services are configured and verified.

## API documentation

All protected endpoints use the HTTP-only JWT cookie set by registration/login. Error responses have the form `{ "error": "..." }`.

### Health and authentication

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API status and timestamp |
| `POST` | `/api/auth/register` | Public | Register and start a session |
| `POST` | `/api/auth/login` | Public | Authenticate and start a session |
| `POST` | `/api/auth/logout` | Public | Clear the session cookie |
| `GET` | `/api/auth/me` | Required | Return the current user |

Register request:

```json
{ "name": "Alex Doe", "email": "alex@example.com", "password": "ExamplePass123" }
```

Successful registration (`201`) returns a safe user profile and sets the cookie:

```json
{
  "message": "User registered successfully",
  "user": { "id": "<user-uuid>", "name": "Alex Doe", "email": "alex@example.com", "createdAt": "<timestamp>" }
}
```

Login accepts `{ "email": "alex@example.com", "password": "ExamplePass123" }` and returns `{ "message": "Login successful", "user": { "id": "<user-uuid>", "name": "Alex Doe", "email": "alex@example.com", "createdAt": "<timestamp>" } }`. `GET /api/auth/me` returns `{ "user": { ... } }`; logout returns `{ "message": "Logged out successfully" }`.

### Readings

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/readings` | Required | Create a reading |
| `GET` | `/api/readings` | Required | List the signed-in user's readings; optional `date`, `page`, and `limit` filters |
| `GET` | `/api/readings/:id` | Required | Get an owned reading |
| `PUT` | `/api/readings/:id` | Required | Update an owned reading |
| `DELETE` | `/api/readings/:id` | Required | Delete an owned reading |

Create/update request:

```json
{ "readingDate": "2026-12-07", "slot": "MORNING", "value": 95 }
```

List request: `GET /api/readings?page=1&limit=20` (optionally add `&date=YYYY-MM-DD`). Page and limit must be positive integers; defaults are 1 and 20, and the maximum limit is 100. The response includes both `data` and the compatibility `readings` array:

```json
{
  "success": true,
  "data": [{ "id": "<reading-uuid>", "readingDate": "2026-12-07", "slot": "MORNING", "value": 95 }],
  "readings": [{ "id": "<reading-uuid>", "readingDate": "2026-12-07", "slot": "MORNING", "value": 95 }],
  "pagination": {
    "currentPage": 1, "limit": 20, "totalItems": 1, "totalPages": 1,
    "hasNextPage": false, "hasPreviousPage": false
  }
}
```

`POST` returns `201` with `{ "message": "Reading created successfully", "reading": { ... } }`. `PUT` returns `200` with the updated reading; `DELETE` returns `{ "message": "Reading deleted successfully" }`.

### Reports

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/reports?date=YYYY-MM-DD` | Required | Daily, month-to-date, and previous-month aggregates plus daily slot readings |
| `GET` | `/api/reports/monthly-trend?month=YYYY-MM` | Required | One trend point per calendar day, with four slot values and `readingCount` |

The reports response has `selectedDate`, `daily`, `monthToDate`, and `previousMonth` fields. Each aggregate contains `startDate`, `endDate`, `count`, `min`, `max`, `average`, and `message`; the daily report also includes its `readings` array. Empty periods have a zero count and null statistics. The monthly trend response includes `month` and `data`; missing slots are `null`, and future months are rejected. For example, the first point can look like:

```json
{
  "month": "2026-12",
  "data": [
    {
      "date": "2026-12-01", "morning": 95, "afterBreakfast": 140,
      "afterLunch": null, "afterDinner": 115, "readingCount": 3
    }
  ]
}
```

The actual trend response has one item for every day in the selected month, including dates with no readings.

## Tests and quality checks

Backend:

```bash
cd server
npm test
npm run prisma:generate
```

Frontend:

```bash
cd client
npm test
npm run lint
npm run build
npm run preview
```

The backend tests cover auth, reading CRUD/validation/ownership, reports, pagination, monthly trend ranges, and demo seed data. The frontend `node --test` suite currently covers reading/date utility functions; `lint` and `build` validate the UI source and production bundle.

## Public demonstration account

These credentials are intentionally public and are only for the seeded demonstration account:

- **Email:** `demo@sweety.com`
- **Password:** `SweetyDemo@123`

Do not reuse this password for any personal account. Create the account and sample data with `cd server && npm run prisma:seed`.

## Screenshots

These screenshots were captured from the running application with the public demo account and seeded PostgreSQL data.

| Screen | Screenshot |
| --- | --- |
| Login | [01-login.png](docs/screenshots/01-login.png) |
| Signup | [02-signup.png](docs/screenshots/02-signup.png) |
| Main dashboard | [03-dashboard.png](docs/screenshots/03-dashboard.png) |
| Daily glucose readings | [04-daily-readings.png](docs/screenshots/04-daily-readings.png) |
| Add glucose reading form | [05-add-reading.png](docs/screenshots/05-add-reading.png) |
| Reading history and pagination | [06-reading-history-pagination.png](docs/screenshots/06-reading-history-pagination.png) |
| Monthly glucose line chart | [07-monthly-glucose-chart.png](docs/screenshots/07-monthly-glucose-chart.png) |
| Daily report | [08-daily-report.png](docs/screenshots/08-daily-report.png) |
| Month-to-date report | [09-month-to-date-report.png](docs/screenshots/09-month-to-date-report.png) |
| Previous-month report | [10-previous-month-report.png](docs/screenshots/10-previous-month-report.png) |
| Mobile dashboard (375 px) | [11-mobile-dashboard.png](docs/screenshots/11-mobile-dashboard.png) |

## Notes

### Assumptions

- The application is designed for individual users; there are no doctor/patient roles.
- Each authenticated user can access only their own readings.
- A user can log at most four readings per calendar day and only one reading in each slot per day.
- Glucose values are whole numbers from 40 to 600 mg/dl.
- Calendar dates use `YYYY-MM-DD` and are stored as PostgreSQL `DATE` values through Prisma.

### Improvements with more time

- Add doctor and patient roles with explicit sharing and consent controls.
- Add opt-in email reminders and automated background notifications.
- Add Redis caching where report traffic justifies it.
- Add Docker deployment support.
- Broaden automated frontend interaction tests.
