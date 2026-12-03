# Sweety – Blood Glucose Tracker

A fresher-level full-stack web application for tracking blood glucose readings.  
Currently initialized at **Phase 1** (foundational frontend, backend, Prisma PostgreSQL setup, environment configuration, and health-check endpoint).

---

## Tech Stack

- **Frontend:** React.js (Vite), JavaScript, Tailwind CSS, React Router, Axios
- **Backend:** Node.js, Express.js, JavaScript, Prisma ORM
- **Database:** PostgreSQL (Neon cloud database)
- **Auth Dependencies (ready for Phase 2):** `jsonwebtoken`, `bcrypt`

---

## Project Structure

```text
sweety-glucose-tracker/
├── client/                         # React + Vite frontend
│   ├── src/
│   │   ├── api/axios.js            # Shared Axios instance
│   │   ├── components/Navbar.jsx   # Starter navigation bar
│   │   ├── pages/Home.jsx          # Starter page checking GET /api/health
│   │   ├── App.jsx                 # React Router configuration
│   │   ├── index.css               # Tailwind CSS entry
│   │   └── main.jsx                # React mount point
│   ├── .env.example                # Frontend environment variable template
│   ├── package.json
│   └── vite.config.js
├── server/                         # Node.js + Express backend
│   ├── prisma/schema.prisma        # Prisma PostgreSQL datasource config
│   ├── src/
│   │   ├── config/env.js           # Environment variable loader
│   │   ├── config/prisma.js        # Shared PrismaClient instance
│   │   ├── routes/health.routes.js # GET /api/health endpoint
│   │   ├── app.js                  # Express app, CORS, JSON middleware
│   │   └── server.js               # Server entry point
│   ├── .env.example                # Backend environment variable template
│   └── package.json
├── .gitignore
└── README.md
```

---

## Installation Commands Explained

If setting up from scratch, here is what each key command does:

### Frontend (`client/`)
- `npm create vite@latest client -- --template react` — Scaffolds a React app using Vite in plain JavaScript.
- `npm install react-router-dom axios` — Installs client-side routing (`react-router-dom`) and HTTP client (`axios`).
- `npm install -D tailwindcss @tailwindcss/vite` — Installs Tailwind CSS and its Vite plugin for utility-first styling.

### Backend (`server/`)
- `npm init -y` — Initializes `server/package.json`.
- `npm install express cors dotenv @prisma/client jsonwebtoken bcrypt` — Installs the Express web server, CORS middleware, `.env` loader, Prisma query client, and JWT/password-hashing libraries for authentication.
- `npm install -D nodemon prisma` — Installs `nodemon` (auto-restart server on save) and the `prisma` CLI for schema and migration management.
- `npx prisma init --datasource-provider postgresql` — Initializes Prisma configured for PostgreSQL.
- `npx prisma generate` — Generates the `@prisma/client` query client from `prisma/schema.prisma`.

---

## Local Setup Instructions

### 1. Clone & Install Dependencies

```bash
# Install frontend dependencies
cd client
npm install

# Install backend dependencies
cd ../server
npm install
```

### 2. Configure Environment Variables

Copy the `.env.example` templates to `.env` in both `client/` and `server/`:

**`client/.env`**
```env
VITE_API_URL=http://localhost:5000/api
```

**`server/.env`**
```env
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
JWT_SECRET="replace_with_a_strong_random_secret"
```

> **Neon Database Tip:** Create a free PostgreSQL project on [Neon](https://neon.tech), copy the connection string (with `?sslmode=require`), and paste it into `DATABASE_URL` in `server/.env`. Never commit `.env` files to Git.

### 3. Generate Prisma Client

```bash
cd server
npm run prisma:generate
```

---

## Running the App

Open two terminals:

**Terminal 1 — Backend (`http://localhost:5000`)**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`)**
```bash
cd client
npm run dev
```

Visit `http://localhost:5173` in your browser. The starter page automatically calls `GET /api/health` and displays the backend status.

---

## Available NPM Scripts

### Backend (`server/package.json`)
- `npm run dev` — Start Express server with `nodemon` (development)
- `npm start` — Start Express server with `node` (production)
- `npm run prisma:generate` — Generate Prisma Client
- `npm run prisma:migrate` — Run database migrations (`prisma migrate dev`)
- `npm run prisma:studio` — Open Prisma Studio database viewer

### Frontend (`client/package.json`)
- `npm run dev` — Start Vite development server
- `npm run build` — Build production bundle
- `npm run preview` — Preview production build locally
- `npm run lint` — Run linter checks

---

## API Endpoints (Phase 1)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns server status (`{ status: "ok", service, timestamp }`) |
