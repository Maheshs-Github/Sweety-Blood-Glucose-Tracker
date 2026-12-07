# Sweety — Blood Glucose Tracker

Sweety is a full-stack glucose tracking app for recording up to four readings per day and reviewing daily and monthly trends. It includes account registration and login, reading management, reports with charts, an optional AI education helper, optional Redis-backed caching and rate limiting, and an optional daily reminder worker.

## Live app

- **Web app:** [https://sweety-tracker.netlify.app/](https://sweety-tracker.netlify.app/)
- **API:** [https://sweety-blood-glucose-tracker-b6cb.onrender.com](https://sweety-blood-glucose-tracker-b6cb.onrender.com)
- **API health check:** [https://sweety-blood-glucose-tracker-b6cb.onrender.com/api/health](https://sweety-blood-glucose-tracker-b6cb.onrender.com/api/health)

The app is deployed and available at the links above. The API runs on a free Render plan, so the first request after idle time can take up to a minute while it wakes up (open the health check link first).

**Demo login:** `demo@sweety.com` / `Demo@1234` (synthetic sample readings only).

## Screenshots and demo video

<!-- TODO: add screenshots to docs/screenshots/ and a demo video link, then replace this comment. -->
Screenshots and a short screen recording are in `docs/screenshots/` (add files and links here before submitting).

> **Sample data:** `npm run seed` creates the demo user above with synthetic readings. These are not real medical measurements. The seed script replaces those specific seeded accounts when rerun; use a development database, not a database containing real patient records.

## Features

- Register, log in, and access only your own readings.
- Create, edit, delete, and paginate glucose readings.
- Record one reading in each of four daily slots: morning fasting, after breakfast, after lunch, and after dinner.
- Validate values (40–600 mg/dL, whole numbers) and dates (today or earlier).
- View daily, month-to-date, and previous-month reports with count, high, low, average, and charts.
- Ask the optional AI Helper general glucose and lifestyle questions and request report summaries.
- Optionally cache reports and rate-limit authentication requests with Upstash Redis.
- Optionally send daily reminder emails using BullMQ, Redis, and Resend.

## Tech stack

- Client: React 19, Vite, React Router, Axios, Recharts, plain CSS
- API: Node.js, Express 5, Zod, JWT, bcryptjs
- Database: PostgreSQL with Prisma 7 and the PostgreSQL driver adapter
- Optional services: Upstash Redis, BullMQ/ioredis, Resend, Gemini or Groq

## Requirements

- Node.js 20 or newer and npm
- PostgreSQL database (a hosted PostgreSQL URL such as Neon works)
- Optional service credentials only for the related features (Redis, Resend, or AI)

## Setup

Open two terminals from the repository root.

### 1. Configure the server

```powershell
cd server
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
npm install
```

Edit `server/.env` and set at least:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
JWT_SECRET=replace-with-a-long-random-secret
```

The sample values in `.env.example` are placeholders. Do not commit `.env` or put secrets in the client environment. `CLIENT_URL` defaults to `http://localhost:5173` and `PORT` defaults to `5000`.

Apply the database migration and optionally load sample data:

```powershell
npx prisma migrate deploy
npm run seed
```

`npm run seed` creates synthetic data for development and prints the login credentials. It deletes and recreates only the seed accounts described in `server/prisma/seed.js`, preserving unrelated users. Run it only against a development database.

### 2. Configure and run the client

In another terminal, from the repository root:

```powershell
cd client
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev
```

The client uses `VITE_API_URL=http://localhost:5000/api` by default. Open the local URL printed by Vite (normally `http://localhost:5173`).

### 3. Start the API

In the server terminal:

```powershell
npm run dev
```

The API listens on `http://localhost:5000`. Check `http://localhost:5000/api/health` for `{"status":"ok"}`.

For a production-style client build:

```powershell
cd client
npm run build
npm run preview
```

## Tests

Run the client tests:

```powershell
cd client
npm test
```

Run the server tests:

```powershell
cd server
npm test
```

The server tests delete all users and readings, so they run only against a separate database. Set `TEST_DATABASE_URL` in `server/.env` to an empty database (for example a second Neon branch, with migrations applied via `DATABASE_URL=<that url> npx prisma migrate deploy`). The tests refuse to run if it is missing or equal to `DATABASE_URL`. Some external integrations (live AI providers, Redis scheduling, and email delivery) are not exercised by the automated tests.

## API overview

All routes use the `/api` prefix. Reading, report, and AI routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | API health check |
| `GET` | `/api/health/redis` | Optional Redis connectivity check |
| `POST` | `/api/auth/register` | Register `{ name, email, password }` |
| `POST` | `/api/auth/login` | Log in `{ email, password }` |
| `GET` | `/api/auth/me` | Get the current user |
| `POST` | `/api/readings` | Create a reading `{ date, slot, value }` |
| `GET` | `/api/readings` | List readings; supports `date`, `page`, and `limit` query parameters |
| `GET` | `/api/readings/:id` | Get one reading |
| `PUT` | `/api/readings/:id` | Update a reading |
| `DELETE` | `/api/readings/:id` | Delete a reading |
| `GET` | `/api/reports/daily?date=YYYY-MM-DD` | Daily report |
| `GET` | `/api/reports/month-to-date?date=YYYY-MM-DD` | Month-to-date report |
| `GET` | `/api/reports/monthly?date=YYYY-MM-DD` | Full previous month report |
| `POST` | `/api/ai/ask` | Ask a general question `{ question }` (up to 300 characters) |
| `POST` | `/api/ai/insights` | Get report insights `{ type, date }` |

Reading `slot` values are `MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, and `AFTER_DINNER`. List pagination defaults to page 1 and 20 items per page, with a maximum page size of 100. Monthly reports cover the entire month before the selected date's month. Report endpoints default to the server's current date when `date` is omitted.

## Environment variables

### Server (`server/.env`)

| Variable | Required | Purpose |
|---|---:|---|
| `PORT` | No | API port; defaults to `5000` |
| `DATABASE_URL` | Yes | PostgreSQL connection URL |
| `JWT_SECRET` | Yes | Secret used to sign authentication tokens |
| `CLIENT_URL` | No | Allowed frontend origin(s), comma-separated; defaults to `http://localhost:5173` |
| `UPSTASH_REDIS_REST_URL` | No | Upstash REST URL for report cache and auth rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | No | Matching Upstash REST token; configure together with the URL |
| `REDIS_URL` | No | Redis TCP/TLS URL for the BullMQ reminder worker |
| `RESEND_API_KEY` | No | Resend key for reminder emails |
| `RESEND_FROM_EMAIL` | No | Verified sender address for reminder emails |
| `AI_PROVIDER` | No | `gemini` (default) or `groq` |
| `AI_API_KEY` | No | Provider key; without it, AI answers are unavailable and report insights use a fallback |
| `AI_MODEL` | No | Model name; defaults depend on provider |

### Client (`client/.env`)

| Variable | Required | Purpose |
|---|---:|---|
| `VITE_API_URL` | No | API base URL; defaults to `http://localhost:5000/api` |

## Optional integrations

### AI Helper

Set `AI_PROVIDER=gemini` and `AI_API_KEY` in `server/.env` to enable Gemini. To use Groq, set `AI_PROVIDER=groq` and use a Groq API key. The default model names are `gemini-3.5-flash-lite` and `qwen/qwen3.8-27b`, respectively. Keep provider keys on the server only.

The helper provides general education, not diagnosis or personalized treatment advice. It does not recommend medication, insulin, dosage, or treatment changes. Its general glucose reference ranges are assumptions, not personalized targets. For symptoms or urgent concerns, follow medical guidance and contact a clinician.

### Redis report cache and auth rate limiting

Set both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to enable the optional Upstash REST integration. If neither is set, the app continues without it. The API has a Redis health check at `/api/health/redis`.

### Daily email reminders

Set `REDIS_URL`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` to run the daily BullMQ reminder worker and send email. The sender address must be permitted by your Resend account. The worker starts when the API starts and a Redis TCP/TLS URL is configured. To run the reminder check once manually:

```powershell
cd server
npm run reminders:check
```

This command may send real emails to users in the configured database who have fewer than four readings today. Use a development database when trying it.

## Notes and limitations

- “Today” is based on the server's date; date/time-zone behavior is not configured per user.
- Monthly means the full calendar month before the selected date's month.
- Readings must be whole numbers from 40 through 600 mg/dL, with at most one reading per slot and four readings per day.
- Reference glucose ranges used by the optional AI are general assumptions and are not personalized medical targets.
- AI, Redis, and email features depend on external services and credentials; the core tracker works without them.
- Docker and doctor/patient sharing are not included.

## What I would improve with more time

- Per-user time zones instead of the server's date, and a date picker that respects them.
- Refresh tokens and httpOnly cookies instead of a long-lived token in local storage.
- Docker Compose for PostgreSQL and the app, plus a CI pipeline running lint and tests.
- A doctor role so a clinician can view assigned patients' reports.
- Personalised target ranges per user instead of general reference ranges.
- More end-to-end tests (browser level) and error monitoring.

## License

No license has been specified yet. Add a `LICENSE` file before granting reuse rights.
