# SWEETY — Blood Glucose Tracker: Master Guide + Progress Log

> **This is the single source of truth.** Any AI (or human) picking this up must read this whole file first, do the work, then UPDATE sections 2, 9, 10 and 11 before stopping.

---

## 0. How to use this file with any AI

Paste this at the start of a new chat:

> "Read SWEETY_GUIDE.md fully. Continue from the 'Current status' section. Explain each step briefly as we go (I am learning). Before ending, give me the updated Progress / Bug log / Decisions sections to paste back."

Rules for every AI:
1. Do not change the stack in section 1 without asking the user and logging it in section 10.
2. Work on ONE phase at a time. Finish, test, commit, then tick the checkbox.
3. Explain the *why* in 2-3 lines per step (the user is learning).
4. When a bug appears: log it in section 9 (symptom, cause, fix) once solved.
5. Never put real secrets in the repo. Only `.env.example`.

---

## 1. Assignment summary

Build **Sweety**: a diabetes patient records up to **4 glucose readings per day** and views daily / month-to-date / monthly reports.

- Time allowed: 3 days from 2026-12-06 (target ~10-15 hours). Deadline: **2026-12-09**.
- Priority: working features > clean readable code > correct validation > a few meaningful tests. Simple UI is fine.
- If stuck: write the assumption in README Notes and move on.

### Required features
1. **Auth**: register (name, email, password), login. Passwords hashed with bcrypt. User only sees own readings.
2. **Readings CRUD**: fields = date, time slot, value (mg/dl). Slots: `MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`.
3. **Validation** (clear error in the UI):

| Rule | Message |
|---|---|
| Value required | `Please enter a glucose value.` |
| Whole number 40-600 | `Value must be between 40 and 600 mg/dl.` |
| One reading per slot per day | `You already have an After lunch reading for this date.` |
| Max 4 per day | `You can add only 4 readings per day.` |
| Date not in future | `Date cannot be in the future.` |

4. **Reports**: highest, lowest, average (1 decimal), count. Friendly empty state when no readings.

| Report | Range (selected date 15 Oct 2026) |
|---|---|
| Daily | 15 Oct 2026 (also lists each reading with its slot) |
| Month-to-date | 1 Oct - 15 Oct 2026 |
| Monthly | whole previous month: 1 Sep - 30 Sep 2026 |

### Bonus (do in this order, only after required parts work)
1. Pagination on `GET /readings` (`?page=1&limit=20`)
2. Charts (Recharts line chart over the month)
3. Docker (`docker-compose.yml` for PostgreSQL and the app)
4. Frontend tests (React Testing Library, reading form)
5. Redis report caching (clear on reading change)
6. BullMQ background job (daily reminder log for users with < 4 readings)
7. Doctor role (doctor views reports of assigned patients)

### Submission checklist
- [ ] Public GitHub repo with **regular commits** (not one big commit)
- [ ] `README.md`: install, DB setup, run server, run client, run tests
- [ ] `.env.example` listing every variable (no secrets)
- [ ] Seed script: demo user + sample readings
- [ ] Screenshots or 2-3 min screen recording
- [ ] README "Notes": assumptions + what you'd improve

---

## 2. Current status (UPDATE THIS EVERY SESSION)

- **Last updated:** 2026-12-07 (client UI polish)
- **Current phase:** Client visual design complete, including animation and reduced-motion styling
- **Next action:** Continue Phase 8 submission tasks: screenshots/recording and final README review.
- **Known blockers:** none
- **Last AI used:** Antigravity (Gemini)

### Progress tracker
- [x] Phase 0: Setup (repo, Neon DB, folders, env)
- [x] Phase 1: Database schema (Prisma)
- [x] Phase 2: Auth API (register, login, JWT middleware)
- [x] Phase 3: Readings API + validation
- [x] Phase 4: Reports API
- [x] Phase 5: Backend tests
- [x] Phase 6: Seed script
- [x] Phase 7: React frontend (auth, readings, reports)
- [ ] Phase 8: README, .env.example, screenshots/recording
- [x] Bonus 1: Pagination
- [x] Bonus 2: Charts
- [ ] Bonus 3: Docker
- [x] Bonus 4: Frontend tests
- [x] Bonus 5: Redis cache
- [x] Bonus 6: BullMQ daily reminder job
- [ ] Bonus 7: Doctor role
- [x] Bonus 8: AI Helper

---

## 3. Tech stack (decided)

| Part | Choice | Why |
|---|---|---|
| Language | JavaScript (Node 20+) | Matches the user's MERN experience |
| Backend | Express | Required |
| Database | PostgreSQL, hosted on **Neon** (free) | Gives ONE connection URL like MongoDB Atlas, no local install |
| DB access | **Prisma ORM** | Schema file + migrations, feels like Mongoose, one `DATABASE_URL` |
| Auth | `bcryptjs` + `jsonwebtoken` | bcryptjs is pure JS, no native build problems on Windows |
| Validation | `zod` | Short, readable rules |
| Backend tests | `jest` + `supertest` | Standard |
| Frontend | React + Vite, `react-router-dom`, `axios` | Fast to start |
| Styling | Plain CSS (or Tailwind if you prefer) | Simple UI is fine |

Note: later, Docker (bonus 3) will let you run Postgres locally too using the same `DATABASE_URL` idea.

### Folder structure
```
sweety/
  README.md
  SWEETY_GUIDE.md
  .gitignore
  docker-compose.yml        (bonus)
  server/
    package.json
    .env.example
    prisma/schema.prisma
    prisma/seed.js
    src/
      app.js                (express app, no listen, used by tests)
      server.js             (listen)
      config/env.js
      middleware/auth.js
      middleware/errorHandler.js
      routes/auth.routes.js
      routes/readings.routes.js
      routes/reports.routes.js
      controllers/...
      services/readings.service.js
      services/reports.service.js
      validators/reading.validator.js
      utils/dates.js
      utils/AppError.js
    tests/
  client/
    package.json
    .env.example
    src/
      main.jsx, App.jsx
      api/client.js
      context/AuthContext.jsx
      pages/Login.jsx, Register.jsx, Dashboard.jsx, Reports.jsx
      components/ReadingForm.jsx, ReadingList.jsx, ReportCard.jsx
```

---

## 4. Phase-by-phase instructions

### Phase 0: Setup
1. Install Node 20+ and Git. Check: `node -v`, `git -v`.
2. Create a GitHub repo `sweety` (public). Clone it.
3. Create a Neon account (neon.tech) -> new project -> copy the **connection string** (looks like `postgresql://user:pass@host/dbname?sslmode=require`). This is your `DATABASE_URL`.
4. In repo root create `server/` and `client/`.
5. `.gitignore`: `node_modules`, `.env`, `dist`.
6. Server init:
   ```
   cd server
   npm init -y
   npm i express cors dotenv zod bcryptjs jsonwebtoken @prisma/client
   npm i -D prisma jest supertest nodemon
   npx prisma init
   ```
7. Put `DATABASE_URL` and `JWT_SECRET` in `server/.env`. Create `server/.env.example` with placeholders.
8. Commit: `chore: initial project setup`.

Learning: `.env` holds secrets and is git-ignored; `.env.example` shows the variable names only.

### Phase 1: Database schema (`server/prisma/schema.prisma`)
```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "postgresql"; url = env("DATABASE_URL") }

enum Slot { MORNING_FASTING AFTER_BREAKFAST AFTER_LUNCH AFTER_DINNER }

model User {
  id           Int       @id @default(autoincrement())
  name         String
  email        String    @unique
  passwordHash String
  createdAt    DateTime  @default(now())
  readings     Reading[]
}

model Reading {
  id        Int      @id @default(autoincrement())
  userId    Int
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  date      DateTime @db.Date
  slot      Slot
  value     Int
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([userId, date, slot])
  @@index([userId, date])
}
```
(Prisma needs each field on its own line; format with `npx prisma format`.)

Run: `npx prisma migrate dev --name init`. Check tables in Neon dashboard.

Learning: the `@@unique([userId, date, slot])` is a database-level safety net for the "one reading per slot per day" rule. We still check in code to give the friendly message.

Commit: `feat(db): add user and reading schema`.

### Phase 2: Auth API
Endpoints:
- `POST /api/auth/register` body `{name,email,password}` -> 201 `{user, token}`
- `POST /api/auth/login` body `{email,password}` -> 200 `{user, token}`
- `GET /api/auth/me` (protected) -> current user

Steps:
1. Validate with zod: name non-empty, valid email, password >= 8 chars.
2. Lowercase email. If exists -> 409 `Email already registered.`
3. `bcrypt.hash(password, 10)` -> store as `passwordHash`.
4. Login: find user, `bcrypt.compare`. On fail -> 401 `Invalid email or password.` (same message for both cases, so attackers can't tell which was wrong).
5. JWT: `jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' })`.
6. `middleware/auth.js`: read `Authorization: Bearer <token>`, verify, set `req.userId`, else 401.
7. Never return `passwordHash` in responses.

Commit: `feat(auth): register, login and JWT middleware`.

### Phase 3: Readings API + validation
All routes protected, and every query includes `where: { userId: req.userId }`.

- `POST /api/readings` body `{date:"YYYY-MM-DD", slot, value}`
- `GET /api/readings?date=YYYY-MM-DD` (optional filter; later `page`, `limit`)
- `PUT /api/readings/:id`
- `DELETE /api/readings/:id`

Use a consistent error shape: `{ "error": { "message": "...", "field": "value" } }` with status 400 (validation) / 409 (conflict) / 404 / 401.

**Validation order for create** (stop at first failure):
1. value missing/empty -> `Please enter a glucose value.`
2. value not an integer, or < 40 or > 600 -> `Value must be between 40 and 600 mg/dl.`
   (Reject decimals like 100.5 and strings like "abc".)
3. date missing/invalid format -> `Please select a valid date.`
4. date > today -> `Date cannot be in the future.`
5. slot invalid -> `Please select a valid time slot.`
6. same user+date+slot exists -> `You already have an After lunch reading for this date.` (use the readable slot label)
7. user already has 4 readings on that date -> `You can add only 4 readings per day.`

**Edit rules**: same validation, but ignore the reading being edited when checking duplicates. Max-4 check is not needed on edit unless date changes (then count readings on the new date excluding itself).

**Dates (important, common bug source)**: treat the date as a plain string `YYYY-MM-DD`, not a time. Convert with `new Date(dateString + 'T00:00:00.000Z')` for Prisma `@db.Date`. Compare "future" using string comparison against today's `YYYY-MM-DD`. Put these helpers in `utils/dates.js`. Assumption to log: "today" = server date (set `TZ=Asia/Kolkata` or note UTC in README).

Slot labels map:
```js
const SLOT_LABELS = {
  MORNING_FASTING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
};
```

Keep the rules in `validators/reading.validator.js` + `services/readings.service.js` (controllers stay thin).

Commit(s): `feat(readings): create and list`, `feat(readings): update and delete`, `feat(readings): validation rules`.

### Phase 4: Reports API
- `GET /api/reports/daily?date=YYYY-MM-DD`
- `GET /api/reports/month-to-date?date=YYYY-MM-DD`
- `GET /api/reports/monthly?date=YYYY-MM-DD` (previous month relative to selected date)

Date ranges (inclusive):
- daily: `[date, date]`
- month-to-date: `[first day of date's month, date]`
- monthly: `[first day of previous month, last day of previous month]` (handle January -> December of previous year)

Response:
```json
{
  "range": { "from": "2026-10-01", "to": "2026-10-15" },
  "count": 12, "highest": 210, "lowest": 82, "average": 131.4,
  "readings": [ ... ]   // daily only, include slot label
}
```
Empty: `count: 0`, `highest/lowest/average: null` -> UI shows "No readings for this period yet."

Compute with Prisma `aggregate` (`_max`, `_min`, `_avg`, `_count`) filtered by user + date range, then `Math.round(avg * 10) / 10`.

Commit: `feat(reports): daily, month-to-date and monthly`.

### Phase 5: Backend tests (few but meaningful)
Export `app` from `app.js`, `listen` only in `server.js`. Use a separate test DB or clean tables in `beforeEach`.
Minimum tests:
1. Auth: register OK, duplicate email 409, login wrong password 401, password stored hashed.
2. Readings validation: missing value, 39 and 601, 100.5, future date, duplicate slot, 5th reading.
3. User isolation: user B cannot see/edit/delete user A's reading (expect 404).
4. Reports: known readings -> correct max/min/avg(1 decimal)/count; empty range; monthly uses previous month (include a January case).
`package.json`: `"test": "jest --runInBand"`.
Commit: `test: auth, validation and reports`.

### Phase 6: Seed script (`prisma/seed.js`)
- Create demo user `demo@sweety.com` / `Demo@1234` (hashed).
- Add sample readings across the previous month and the current month up to today (vary slots; never exceed 4/day, no future dates).
- Make it re-runnable (delete the demo user's readings first or use upsert).
- `package.json`: `"prisma": { "seed": "node prisma/seed.js" }` and README line `npx prisma db seed`.
Commit: `feat: seed script with demo data`.

### Phase 7: Frontend
Setup: `npm create vite@latest client -- --template react`, then `npm i axios react-router-dom`. Env: `VITE_API_URL=http://localhost:5000/api`.
1. `api/client.js`: axios instance, attach token from localStorage, on 401 log out.
2. `AuthContext`: user, token, login, register, logout.
3. Pages: Register, Login, Dashboard (form + list), Reports.
4. `ReadingForm`: date (max = today), slot select, value input. Show server error message in a red box next to the form. Also check "required" on the client for quick feedback, but the server is the authority.
5. `ReadingList`: show readings for selected date with edit and delete.
6. `Reports`: date picker, three tabs/cards (Daily, Month-to-date, Monthly) showing highest/lowest/average/count, friendly empty state; daily shows list with slot.
7. Protected routes (redirect to /login when no token).
Commits per feature, e.g. `feat(client): auth pages`, `feat(client): reading form`, `feat(client): reports page`.

### Phase 8: Docs and submission
1. README sections: Overview, Tech stack, Prerequisites, Install, DB setup (Neon + migrate + seed), Run server, Run client, Run tests, API list, Env variables, Demo credentials, Screenshots, **Notes** (assumptions, improvements).
2. `.env.example` files for server and client (see section 6).
3. Record a 2-3 min screen recording: register -> add readings -> each validation error -> edit/delete -> reports -> empty state.
4. Check git log shows many small commits. Push everything. Test a fresh clone following only the README.

---

## 5. API quick reference

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | /api/auth/register | no | 201 |
| POST | /api/auth/login | no | 200 |
| GET | /api/auth/me | yes | |
| POST | /api/readings | yes | validation rules |
| GET | /api/readings | yes | `?date=`, later `page`, `limit` |
| PUT | /api/readings/:id | yes | |
| DELETE | /api/readings/:id | yes | |
| GET | /api/reports/daily | yes | `?date=` |
| GET | /api/reports/month-to-date | yes | `?date=` |
| GET | /api/reports/monthly | yes | `?date=` |
| POST | /api/ai/ask | yes | `{ question }`, 300 characters max |
| POST | /api/ai/insights | yes | `{ type, date }`, aggregated report facts only |

## 6. Environment variables

`server/.env.example`
```
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
JWT_SECRET=change-me-to-a-long-random-string
CLIENT_URL=http://localhost:5173
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
REDIS_URL=
RESEND_API_KEY=
RESEND_FROM_EMAIL=
```
`client/.env.example`
```
VITE_API_URL=http://localhost:5000/api
```
(Add `REDIS_URL` etc. only when those bonuses are done.)

## 7. Useful commands

```
# server
npm run dev                      # nodemon src/server.js
npm run reminders:check          # run reminder check once (may send real emails)
npx prisma migrate dev --name x  # create/apply migration
npx prisma studio                # browse DB in browser
npx prisma db seed               # run seed
npm test

# client
npm run dev
```

## 8. Bonus notes (when you reach them)
- **Pagination**: `page`, `limit` (default 1/20, max 100), `skip=(page-1)*limit`, return `{data, page, limit, total, totalPages}`.
- **Charts**: Recharts `LineChart`, x = date, y = value, one line (or color by slot), data from readings of the month.
- **Docker**: compose with `postgres:16` + volume, optional services for server/client; document `docker compose up`.
- **RTL tests**: form shows required error, rejects 39/601, calls API with correct payload (mock axios).
- **Redis cache**: key `report:{userId}:{type}:{date}`; delete a user's report keys on create/update/delete reading.
- **BullMQ reminders (Bonus 6, implemented)**: `server/src/jobs/reminder.queue.js` starts from `server/src/server.js` when `REDIS_URL` is configured and the app is not in test mode. It connects with `ioredis`, registers the `daily-reminders` scheduler (`0 20 * * *`, 8 PM in the scheduler timezone), and starts a worker that calls `runReminderJob()`.
- **Reminder job behavior**: `server/src/jobs/reminderCheck.js` counts each user's readings for today, with a target of 4. Users below the target receive a Resend email; users at 4 are skipped. It attempts deliveries concurrently, logs failures, and throws if any delivery fails so BullMQ records the job as failed. Configure `RESEND_API_KEY` and `RESEND_FROM_EMAIL` to send mail. If `REDIS_URL` is missing, the queue is not started. The separate Upstash REST URL/token are for cache and rate limiting, not BullMQ.
- **Manual reminder run**: `npm run reminders:check` calls the same job once without waiting for the daily schedule. It can send real emails when not in test mode and reminder users exist. `server/tests/reminders.test.js` covers selecting users under the target and the job's log output; it does not exercise a live BullMQ/Redis connection or live email delivery.
- **Shutdown**: server SIGINT/SIGTERM handling closes the worker, queue, and Redis connection through `stopReminderQueue()`.
- **Doctor role**: `role` on User (`PATIENT|DOCTOR`), `DoctorPatient` join table, doctor endpoints to read assigned patients' reports only.
- **AI Helper (Bonus 8)**: `POST /api/ai/ask` and `POST /api/ai/insights` are JWT-protected. Gemini 3.5 Flash-Lite is the default (`AI_PROVIDER=gemini`); Groq uses `qwen/qwen3.8-27b` when selected. Provider calls use `fetch` with a 15-second timeout, 10 requests/user/minute, and no SDK. Preset answers are cached in process memory. Insights reuse `reports.service.js`, send only aggregates, and use deterministic fallback facts when generation fails. Empty reports do not call the model. AI is optional when `AI_API_KEY` is absent.
- **AI safety**: answers are restricted to general glucose/diabetes/food/lifestyle education, refuse diagnosis and medication/insulin/dosage/treatment changes, and display the health disclaimer. Very low (<70) or very high (>300) report values trigger the emergency-instructions reminder. Reference assumptions (fasting 80–130 mg/dl, after meals below 180 mg/dl) live in `server/src/config/glucoseTargets.js`; these are general, not personalized.
- **AI tests**: `server/tests/ai.test.js` mocks the provider and report service. Its four endpoint tests passed. The full server Jest run could not reach the configured Neon test database in this session; all four client tests and the client production build passed.

---

## 9. Bug log (append, newest first)

| Date | Symptom | Cause | Fix |
|---|---|---|---|
| 2026-12-06 | `new PrismaClient()` throws `A driver adapter is required to connect to your database` | Prisma `7.10.1` removed the built-in Rust query engine and moved `datasource.url` out of `schema.prisma` into `prisma.config.ts` | Adapted `schema.prisma` (omitted `url`), kept `prisma.config.ts` for CLI/migrations, and noted `@prisma/adapter-pg` + `pg` for Phase 2 |
| 2026-12-07 | Initial sandboxed test runs could not complete | Local test sockets were restricted, and the configured Neon test database was unreachable | With required worker/socket access, focused AI tests (4/4) and client tests (4/4) passed; rerun the full backend suite when Neon is reachable |

## 10. Decisions and assumptions (these also go into README Notes)

- 2026-12-06: JavaScript + Prisma + Neon-hosted PostgreSQL (single URL, chosen because user is used to MongoDB Atlas).
- 2026-12-06: Installed Prisma is `7.10.1`, which uses `server/prisma.config.ts` for `datasource.url` instead of `url = env("DATABASE_URL")` inside `server/prisma/schema.prisma`. Kept `provider = "prisma-client-js"` in `schema.prisma` so `require('@prisma/client')` works in CommonJS; installed `@prisma/adapter-pg` + `pg` and passed `new PrismaPg({ connectionString })` to `new PrismaClient({ adapter })` in `server/src/config/prisma.js`.
- 2026-12-06: `GET /api/auth/me` returns `{ user }` (matching `{ user, token }` on register/login) and excludes `passwordHash`. Error responses follow `{ error: { message, field? } }`.
- 2026-12-06: On `POST /api/readings`, the max-4-per-day check (`400`) runs before the duplicate-slot check (`409`) because there are only 4 enum slots — otherwise a 5th reading on a full day would always be shadowed by duplicate-slot. Reading responses return `date` as `YYYY-MM-DD` and include `slotLabel`. Added `GET /api/readings/:id` alongside list/create/update/delete.
- 2026-12-06: Report endpoints default `?date=` to today's server date (`YYYY-MM-DD`) when omitted, validate `?date=` format if provided, and return `readings: []` for empty daily reports alongside `count: 0, highest: null, lowest: null, average: null`.
- 2026-12-06: Workflow preference — create local commits per phase, and never run `git push` unless explicitly requested by the user.
- 2026-12-06: Backend Jest tests (`jest --runInBand`, 20s timeout in `server/jest.config.js`) reset `Reading` and `User` tables in `beforeEach` against `DATABASE_URL` so every test starts clean; re-run `npx prisma db seed` after `npm test` if you want demo data back.
- 2026-12-06: Prisma 7 configures `npx prisma db seed` via `migrations.seed` in `server/prisma.config.ts` instead of `"prisma": { "seed": ... }` in `package.json`. Seed script generates 35 readings relative to today across the previous month and current month up to today (with 3 readings on today so 1 slot remains free to test creating a reading).
- 2026-12-06: React client (`client/`) uses plain CSS (`index.css`), checks only empty required fields on the client (`noValidate` on `ReadingForm`) so range/integer/future/duplicate errors come directly from the server, and ignores `401` auto-logout on `/auth/login` and `/auth/register` so login errors render properly.
- 2026-12-06: `GET /api/readings` now returns `{ data, page, limit, total, totalPages }` (default `page=1`, `limit=20`, max `100` clamped). Added `/readings` (`AllReadings` page) in the React client so users can browse, edit, delete, and paginate across all dates.
- 2026-12-06: `GET /api/reports/month-to-date` and `GET /api/reports/monthly` accept optional `?includeReadings=true` to return chronologically ordered readings for the Recharts line chart (`GlucoseChart.jsx`), keeping default report payloads unchanged.
- 2026-12-06: Frontend tests use Vitest + React Testing Library (`jsdom`) in `client/src/tests/ReadingForm.test.jsx` (`npm test` in `client/`) so Vite's ESM config and React 19 work out of the box.
- 2026-12-06: Redis uses `@upstash/redis` (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`, disabled when `NODE_ENV === 'test'`). Added fail-open report caching (`report:{userId}:{type}:{date}:{full|summary}`, TTL 300s, invalidated via `SCAN`+`DEL` on reading create/update/delete), fail-open fixed-window rate limiting on `/api/auth/register` and `/api/auth/login` (`10` req/window, `trust proxy` enabled in `app.js`), and comma-separated `CLIENT_URL` CORS support for hosting.
- 2026-12-07: BullMQ reminder scheduling uses a separate Redis TCP/TLS `REDIS_URL` via ioredis, not the Upstash REST client. It schedules a daily 8 PM job; the worker checks users against the four-readings target and sends reminders through Resend. The one-off `npm run reminders:check` uses the same job logic. Automated tests cover selection/logging; live Redis scheduling and email delivery require external credentials.
- 2026-12-07: Bonus 8 uses Google Gemini 3.5 Flash-Lite by default and Groq `qwen/qwen3.8-27b` as the alternate provider, selected through `AI_PROVIDER`, `AI_API_KEY`, and `AI_MODEL`. `server/src/services/reports.service.js` owns all report range and glucose fact calculations; `ai.service.js` sends only count, highest, lowest, average, above/below target counts, and highest-average slot. Per-user request limiting is in memory (10/minute), provider requests time out after 15 seconds, and exact preset question answers are cached in memory. The optional AI has a no-key message and insight fallback.
- 2026-12-07: Glucose reference assumptions are centralized in `server/src/config/glucoseTargets.js`: fasting 80–130 mg/dl, after-meal upper reference below 180 mg/dl, very low below 70, very high above 300. These values are general assumptions and not personalized clinical targets.
- 2026-12-07: UI polish uses plain CSS tokens and component styles, with teal health-app colours, responsive layouts, visible keyboard focus, readable glucose status badges, and reduced-motion-aware transitions/animations. No runtime dependency or application behavior was changed for this work.
- Assumption: "today" is the server's date; documented in README.
- Assumption: Monthly report = whole previous month relative to the selected date.
- Assumption: values must be integers (no decimals).
- Idea for "improve with more time": refresh tokens, input sanitization, better timezone handling per user, CI pipeline.

## 11. Session log (append one line per session)

- 2026-12-07 (Codex): completed the client UI polish sequence: design tokens/base layout, auth pages, dashboard/reading form, reports page, and animations/reduced-motion. Verified the client tests, production build, and Vite startup; no validation or flow logic was changed. The final animation/docs changes remain uncommitted because the workspace policy denied writing `.git/index.lock`.

- 2026-12-07 (Codex): reviewed and documented existing Bonus 6 BullMQ flow in `SWEETY_GUIDE.md`: startup conditions, Redis TCP connection, daily scheduler, reminder selection and Resend delivery, one-off command, test scope, environment variables, and graceful shutdown. Implementation is in `server/src/jobs/{reminder.queue.js,reminderCheck.js}` with tests in `server/tests/reminders.test.js`.
- 2026-12-07 (Codex): implemented Bonus 8 AI Helper: protected ask/insights endpoints, Gemini/Groq REST provider calls, 15-second timeout, 10/user/minute memory limit, preset cache, report aggregate facts/fallback, low/high emergency reminders, glucose education panel, report insight buttons, README setup/safety notes, and mocked AI tests. Focused AI tests (4/4), client tests (4/4), and client production build passed. The full server suite could not connect to Neon; no live provider key was used.

- 2026-12-06 (Claude): created this guide. Nothing coded yet.
- 2026-12-06 (Antigravity / Gemini): finished Phase 0 (`server/.env`, `server/.env.example`, verified `.env` git-ignored, committed & pushed `chore: initial project setup`), adapted `server/prisma/schema.prisma` for Prisma 7.10.1, ran initial migration `20261206091608_init` on Neon, and committed `feat(db): add user and reading schema`.
- 2026-12-06 (Antigravity / Gemini): finished Phase 2 — installed `@prisma/adapter-pg` & `pg`, set up Express `app.js`/`server.js`, `env.js`, `prisma.js`, `AppError`, `errorHandler`, `requireAuth` middleware, and `/api/auth/{register,login,me}`; verified all auth flows against Neon with supertest and committed `feat(auth): register, login and JWT middleware`.
- 2026-12-06 (Antigravity / Gemini): finished Phase 3 — added `constants/slots.js`, `utils/dates.js`, `validators/reading.validator.js`, `services/readings.service.js`, `controllers/readings.controller.js`, and `routes/readings.routes.js`; verified all validation rules, 4/day & duplicate-slot checks, edit/delete, and user isolation against Neon; committed `feat(readings): validation rules` and `feat(readings): create, list, update and delete`.
- 2026-12-06 (Antigravity / Gemini): finished Phase 4 — added date range helpers in `utils/dates.js`, `services/reports.service.js`, `controllers/reports.controller.js`, and `routes/reports.routes.js`; verified daily, month-to-date, monthly (including Jan -> Dec prev year), empty ranges, and user isolation against Neon; committed `feat(reports): daily, month-to-date and monthly` locally (not pushed).
- 2026-12-06 (Antigravity / Gemini): finished Phase 5 — added `server/jest.config.js` and `server/tests/{helpers,auth,readings,reports}.test.js`; `npm test` passed (3 suites, 13 tests); committed `test: auth, validation and reports` locally (not pushed).
- 2026-12-06 (Antigravity / Gemini): finished Phase 6 — added re-runnable `server/prisma/seed.js` (`demo@sweety.com` / `Demo@1234`, 35 readings), configured `migrations.seed` in `server/prisma.config.ts` and `npm run seed` in `server/package.json`, ran `npx prisma db seed` twice to verify idempotency, and committed `feat: seed script with demo data` locally (not pushed).
- 2026-12-06 (Antigravity / Gemini): finished Phase 7 — scaffolded Vite + React client (`axios`, `react-router-dom`), added `api/client.js`, `AuthContext`, `ProtectedRoute`, `Navbar`, `Login`/`Register`, `Dashboard` (`ReadingForm` + `ReadingList`), and `Reports` (`ReportCard`); verified production build (`npm run build`) and committed `feat(client): auth pages`, `feat(client): reading form`, and `feat(client): reports page` locally (not pushed).
- 2026-12-06 (Antigravity / Gemini): finished Bonus 1 (Pagination) — updated `GET /api/readings` to return `{ data, page, limit, total, totalPages }` (default `1/20`, max `100`), added `AllReadings.jsx` (`/readings`) with Previous/Next and per-page selector, updated `Dashboard.jsx` & Jest tests (14/14 passing), re-seeded demo data, and verified `npm run build`.
- 2026-12-06 (Antigravity / Gemini): finished Bonus 2 (Charts) — installed `recharts`, added optional `?includeReadings=true` on `/api/reports/{month-to-date,monthly}`, built `GlucoseChart.jsx` (4 color-coded slot lines + target reference lines + Month-to-date / Previous month toggle) on `Reports.jsx`, verified 14/14 Jest tests, re-seeded demo data, and verified `npm run build`.
- 2026-12-06 (Antigravity / Gemini): finished Bonus 4 (Frontend tests) — installed Vitest + React Testing Library (`jsdom`), added `client/src/tests/{setup.js,ReadingForm.test.jsx}`, verified 4/4 RTL tests (`npm test`) and `npm run build`.
- 2026-12-06 (Antigravity / Gemini): finished Bonus 5 (Redis cache + auth rate limiter) — verified Upstash `/api/health/redis` (`200`), committed & pushed prior changes (`d7a2887`, `8375eed`), then implemented `reportCache.service.js`, `rateLimit.js` (`login`/`register`), wired cache/invalidation into `reports.service.js` & `readings.service.js`, added `tests/redis.test.js`, verified 17/17 Jest tests + live Upstash check + re-seed.
