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

- **Last updated:** 2026-12-06 (guide created, no code yet)
- **Current phase:** Phase 0 (not started)
- **Next action:** Create the Neon database, create the GitHub repo, start Phase 0.
- **Known blockers:** none
- **Last AI used:** Claude

### Progress tracker
- [ ] Phase 0: Setup (repo, Neon DB, folders, env)
- [ ] Phase 1: Database schema (Prisma)
- [ ] Phase 2: Auth API (register, login, JWT middleware)
- [ ] Phase 3: Readings API + validation
- [ ] Phase 4: Reports API
- [ ] Phase 5: Backend tests
- [ ] Phase 6: Seed script
- [ ] Phase 7: React frontend (auth, readings, reports)
- [ ] Phase 8: README, .env.example, screenshots/recording
- [ ] Bonus 1: Pagination
- [ ] Bonus 2: Charts
- [ ] Bonus 3: Docker
- [ ] Bonus 4: Frontend tests
- [ ] Bonus 5: Redis cache
- [ ] Bonus 6: BullMQ job
- [ ] Bonus 7: Doctor role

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

## 6. Environment variables

`server/.env.example`
```
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
JWT_SECRET=change-me-to-a-long-random-string
CLIENT_URL=http://localhost:5173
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
- **BullMQ**: daily repeatable job; logs users with < 4 readings today.
- **Doctor role**: `role` on User (`PATIENT|DOCTOR`), `DoctorPatient` join table, doctor endpoints to read assigned patients' reports only.

---

## 9. Bug log (append, newest first)

| Date | Symptom | Cause | Fix |
|---|---|---|---|
| | | | |

## 10. Decisions and assumptions (these also go into README Notes)

- 2026-12-06: JavaScript + Prisma + Neon-hosted PostgreSQL (single URL, chosen because user is used to MongoDB Atlas).
- Assumption: "today" is the server's date; documented in README.
- Assumption: Monthly report = whole previous month relative to the selected date.
- Assumption: values must be integers (no decimals).
- Idea for "improve with more time": refresh tokens, rate limiting, input sanitization, better timezone handling per user, CI pipeline.

## 11. Session log (append one line per session)

- 2026-12-06 (Claude): created this guide. Nothing coded yet.
