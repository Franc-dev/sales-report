# Implementation Plan — Sales Reporting App

## 1. What this app does

A web version of the `Sales_Reporting_Template.xlsx`. Each sales rep gets a personalized login where they fill a **daily log**, manage their **pipeline**, and produce a **weekly summary**. The super admin manages reps and targets, and views a **team dashboard** that aggregates everyone's numbers. Resend handles transactional and reminder emails.

Goal: replace the spreadsheet without adding ceremony. Every screen maps to a tab in the workbook.

---

## 2. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 15 (App Router, RSC) | Server actions + RSC give a thin codebase |
| Language | TypeScript (strict) | Compile-time guarantees on data shapes |
| ORM | Prisma 6 | Type-safe queries; MongoDB connector mature in v6 |
| Database | MongoDB (Atlas) | Document model fits the per-rep daily-log / pipeline pattern well |
| Styling | Tailwind v4 | Matches the design tokens you've already defined |
| Email | Resend + `react-email` | Simple typed templates, free dev tier |
| Auth | `iron-session` + `bcryptjs` (hand-rolled email/password) | Simpler than Auth.js, no MongoDB-adapter quirks, full control over the flow |
| Validation | Zod | Single source of truth for form + server action input |
| Hosting | Vercel | First-class Next.js 15 + cron triggers (we need 2–3 cron jobs) |

---

## 3. Roles & access

Two roles, enforced at the layout level and re-checked in every server action.

**SUPER_ADMIN**
- Full CRUD on users (reps), targets, deal stages
- Read access to everyone's daily logs, pipeline, weekly summaries
- Sees the team dashboard
- Receives blocker alerts and weekly digest emails

**SALES_REP**
- Read/write only on their **own** daily logs, pipeline, weekly summaries
- Read-only on their own targets
- Cannot see other reps' data anywhere in the UI
- Receives daily reminders and weekly summary nudges

The `userId` scoping check is non-negotiable in every read query for rep-owned entities. Centralize it in a `requireRep()` / `requireAdmin()` helper that returns the session user and throws on mismatch.

---

## 4. Data model (conceptual — map to Prisma schema)

Mapping each workbook tab to a collection:

### `User` (Settings sheet, rows for each rep)
- `id` (ObjectId)
- `email` (unique)
- `name`
- `passwordHash`
- `role` — enum `SUPER_ADMIN | SALES_REP`
- `mustChangePassword` (Bool, default `false`) — set `true` when admin creates a rep with a temp password
- `monthlyRevenueTarget` (Int, KES)
- `monthlyCallsTarget` (Int)
- `monthlyMeetingsTarget` (Int)
- `isActive` (Bool)
- `createdAt`, `updatedAt`

### `PasswordResetToken`
- `id`
- `userId` (relation → User, indexed)
- `tokenHash` (String — bcrypt of the plaintext token sent in the email)
- `expiresAt` (Date — 1 hour from creation)
- `usedAt` (Date?)
- `createdAt`

### `DailyLog` (Daily Log sheet)
- `id`
- `userId` (relation → User, indexed)
- `date` (Date, unique with userId — one log per rep per day)
- `callsMade` (Int)
- `meetingsHeld` (Int)
- `newLeads` (Int)
- `proposalsSent` (Int)
- `dealsClosedCount` (Int)
- `revenueClosed` (Int, KES)
- `weekEnding` (Date — **derived on write**, the upcoming Sunday)
- `blockers` (String?)
- `prioritiesTomorrow` (String?)
- `createdAt`, `updatedAt`

### `Deal` (Pipeline Tracker sheet)
- `id`
- `ownerId` (relation → User, indexed)
- `account` (String)
- `contactPerson` (String?)
- `dealValue` (Int, KES)
- `stage` — enum `LEAD | QUALIFIED | PROPOSAL_SENT | NEGOTIATION | CLOSED_WON | CLOSED_LOST`
- `probability` (Int, 0–100) — **derived from stage by default**, but editable
- `weightedValue` — **not stored**, computed `dealValue * probability / 100` in the query layer
- `expectedCloseDate` (Date?)
- `nextStep` (String?)
- `notes` (String?)
- `closedAt` (Date?)
- `createdAt`, `updatedAt`

### `WeeklySummary` (Weekly Summary sheet)
- `id`
- `userId` (relation → User, indexed)
- `weekEnding` (Date — Sunday, unique with userId)
- `wins` (String?)
- `losses` (String?)
- `forecastNextWeek` (Int, KES)
- `supportNeeded` (String?)
- `submittedAt` (Date?) — null until the rep marks it complete
- Activity totals (calls, meetings, leads, etc.) are **NOT stored** — always aggregated live from `DailyLog`
- Top 5 open deals are pulled live from `Deal` (by `ownerId`, status open, ordered by `expectedCloseDate`)

### `Settings` (deal stages, single document)
For now, keep stages hardcoded as the Prisma enum above. If you ever need custom stages per org, promote to a collection later. Don't over-engineer it on day 1.

---

## 5. Derived values (mirror the Excel formulas)

These are computed at read time, not stored. Keep them in `lib/derived.ts` so the logic is testable in isolation.

| Field | Formula |
|---|---|
| Daily log `weekEnding` | Date of the next Sunday (≥ today) |
| Weekly activity totals | `SUM` of each DailyLog field where `userId = X AND weekEnding = Y` |
| Conversion (proposals → closed) | `dealsClosedCount / proposalsSent` (guard /0) |
| Average deal size | `revenueClosed / dealsClosedCount` (guard /0) |
| Deal `weightedValue` | `dealValue * probability / 100` |
| Dashboard pipeline summary | `GROUP BY stage` over all open deals |
| Target progress | `monthly_actual / monthly_target` per metric |

---

## 6. Routes (App Router)

```
app/
├── (auth)/
│   ├── login/page.tsx
│   └── logout/route.ts
├── (rep)/                       ← guarded: role === SALES_REP or SUPER_ADMIN-impersonating
│   ├── layout.tsx               ← sidebar nav for reps
│   ├── page.tsx                 ← "today" view: log status, pending tasks, top deals
│   ├── daily-log/
│   │   ├── page.tsx             ← list (last 30 days)
│   │   └── [date]/page.tsx      ← edit/create for that date
│   ├── pipeline/page.tsx        ← table of own deals + new deal modal
│   └── weekly-summary/
│       ├── page.tsx             ← current week's summary
│       └── [weekEnding]/page.tsx ← past weeks (read-only)
├── (admin)/                     ← guarded: role === SUPER_ADMIN
│   ├── layout.tsx
│   ├── page.tsx                 ← team dashboard (mirrors Dashboard sheet)
│   ├── users/
│   │   ├── page.tsx             ← list reps
│   │   └── [id]/page.tsx        ← edit rep (targets, active/inactive)
│   ├── reps/[id]/...            ← view any rep's daily-log/pipeline/summary
│   └── settings/page.tsx
├── api/
│   └── cron/
│       ├── daily-reminder/route.ts   ← 17:00 local, weekdays
│       ├── weekly-digest/route.ts    ← Monday 07:00
│       └── blocker-alert/route.ts    ← Triggered on daily log save (server action, not cron)
└── layout.tsx                   ← global providers, theme, fonts
```

---

## 7. Authentication (hand-rolled, email + password)

No auth framework. The full implementation is ~150 lines across 3 files.

**Storage**
- Passwords stored in `User.passwordHash` (bcryptjs, cost 10)
- Sessions stored in an **encrypted cookie** via `iron-session` — no session table needed
- Cookie name: `sales_app_session`, `httpOnly`, `secure` in prod, `sameSite: 'lax'`, 7-day TTL

**Session payload (kept tiny — refetch fresh data from DB each request)**
```
{ userId: string, role: 'SUPER_ADMIN' | 'SALES_REP' }
```

**Helpers in `lib/auth.ts`**
- `getSession()` — reads the cookie, returns the session payload or `null`
- `getCurrentUser()` — reads session, looks up the User in MongoDB, returns the full record (or `null` if missing/inactive)
- `requireRep()` — calls `getCurrentUser()`; throws `redirect('/login')` if no user; returns user
- `requireAdmin()` — same as above; throws `redirect('/login')` if role isn't `SUPER_ADMIN`

Critical: `getCurrentUser()` **always re-fetches from MongoDB and re-checks `isActive`**. The cookie is the identity claim, not the source of truth. This is how deactivation takes effect immediately on the next request.

**Login flow**
1. `POST /api/auth/login` (or server action) — accepts `{ email, password }` (Zod-validated)
2. Look up user by email; if missing → generic "invalid credentials" error (don't leak which one was wrong)
3. `bcrypt.compare(password, user.passwordHash)` — same generic error on mismatch
4. If `!user.isActive` → same generic error
5. Set session cookie; redirect to `/admin` or `/rep` based on role
6. Rate-limit by IP: 5 attempts per 15 minutes (in-memory map is fine at this scale; upgrade to Upstash if you outgrow it)

**Logout**
- `POST /logout` — destroys the session, redirects to `/login`

**Password reset flow**
- New collection `PasswordResetToken { id, userId, tokenHash, expiresAt, usedAt? }`
- Reset request: generate a random 32-byte token, store `bcrypt(token)` with 1-hour expiry, email the **plaintext token** in the reset link
- Reset confirm: look up by `userId`, compare token, check `expiresAt > now`, set new password, mark `usedAt`
- Always show "if that email exists, we've sent a reset link" — don't leak account existence

**Seeding the first admin**
- `prisma/seed.ts` reads `ADMIN_EMAIL` env var and prompts for a password on stdin
- Hashes with bcrypt, inserts as `SUPER_ADMIN`, `isActive: true`
- Run once: `pnpm tsx prisma/seed.ts`

**Subsequent rep accounts**
- Admin creates via `/admin/users/new`
- Server generates a random 16-char temp password, hashes it, saves the user
- Welcome email (Phase 7) contains the plaintext temp password and a link to `/login`
- On first login, redirect to `/change-password` if a `mustChangePassword` flag is set on the user (add this to the User model)

---

## 8. Email triggers (Resend)

All emails live in `emails/` as `react-email` components. One transactional helper: `sendEmail({ to, template, props })`.

| Trigger | Recipient | When |
|---|---|---|
| Welcome + temp password | New rep | When super admin creates the user |
| Password reset | Rep | On request from /login |
| Daily log reminder | Rep | 17:00 their timezone, weekdays, only if today's log not submitted |
| Weekly summary digest | Super admin | Monday 07:00 — totals per rep + flagged blockers |
| Blocker alert | Super admin | Immediately when a rep saves a daily log with non-empty `blockers` |

Resend API key in `RESEND_API_KEY`. Use a single verified sending domain.

---

## 9. Environment variables

```
DATABASE_URL=mongodb+srv://...
SESSION_PASSWORD=...             # 32+ chars, openssl rand -base64 32
APP_URL=https://app.example.com  # used in email links (reset, welcome)
RESEND_API_KEY=re_...
RESEND_FROM=Sales App <noreply@yourdomain.com>
ADMIN_EMAIL=you@yourdomain.com   # used by the seed script
CRON_SECRET=...                  # to authenticate Vercel cron calls
```

---

## 10. Folder structure (recommended)

```
src/
├── app/                  # routes (see §6)
├── components/
│   ├── ui/               # button, input, table, badge, card primitives
│   └── features/         # daily-log-form, deal-table, target-progress, etc.
├── lib/
│   ├── auth.ts           # auth.js config + requireRep/requireAdmin
│   ├── db.ts             # Prisma client singleton
│   ├── derived.ts        # weekEnding, weighted value, totals
│   ├── resend.ts         # sendEmail helper
│   └── zod/              # form schemas
├── emails/               # react-email templates
└── prisma/
    └── schema.prisma
```

---

## 11. Transparency — what's out of scope

Calling these out so you don't get scope-creep questions later.

- **No CSV/Excel export** (Phase 8 stretch if you want it)
- **No real-time updates** — page reloads on save are fine
- **No multi-org / multi-tenant** — one company, one admin
- **No notifications inside the app** — email only
- **No deal stage customization in UI** — enum in code
- **No audit log** — last-write-wins, `updatedAt` is your trail
- **No file attachments on deals** — text fields only

If any of these become real needs, they're additive; the schema above doesn't block them.
