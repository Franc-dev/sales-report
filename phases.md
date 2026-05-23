# Phases — Delivery Roadmap

Each phase is independently shippable. Don't start phase N+1 until phase N's acceptance criteria are green.

---

## Phase 0 — Scaffolding

**Goal:** running `pnpm dev` shows a styled landing page connected to MongoDB.

**Build**
- `pnpm create next-app@latest` — TS, App Router, Tailwind, src dir, no ESLint preset overrides
- Drop in your `globals.css` (already prepared)
- Install: `prisma @prisma/client mongodb bcryptjs iron-session zod resend @react-email/components`
- `prisma init --datasource-provider mongodb`
- `lib/db.ts` Prisma singleton
- Install fonts: DM Sans + Space Mono via `next/font/google`
- Empty `/` landing that links to `/login`

**Acceptance**
- `prisma db push` succeeds against Atlas
- Theme tokens visible in DevTools (light & dark)
- DM Sans renders on the landing

---

## Phase 1 — Auth + roles

**Goal:** super admin and a hardcoded rep can both log in via email/password and land on role-correct dashboards.

**Build**
- `User` and `PasswordResetToken` models in `schema.prisma` (see implementation.md §4)
- `lib/session.ts` — iron-session config (cookie name, password from `SESSION_PASSWORD`, 7-day TTL, `httpOnly`/`secure`/`sameSite: lax`)
- `lib/auth.ts` — `getSession()`, `getCurrentUser()`, `requireRep()`, `requireAdmin()`. `getCurrentUser()` always re-fetches from DB and checks `isActive`
- `lib/password.ts` — thin wrappers around `bcrypt.hash` and `bcrypt.compare`
- `/login` page: server-rendered form with email + password, server action that validates with Zod, looks up user, compares hash, sets session, redirects by role
- Generic "invalid credentials" error message on failure (don't leak whether email exists or password was wrong)
- `/logout` route: destroys session, redirects to `/login`
- In-memory rate limiter for login: 5 attempts per IP per 15 minutes
- Layout guards: `(rep)/layout.tsx` calls `requireRep()`, `(admin)/layout.tsx` calls `requireAdmin()`
- If `user.mustChangePassword === true`, force redirect to `/change-password` from any protected route
- `/change-password` page: current password + new password + confirm; updates hash, clears `mustChangePassword`
- Seed script `prisma/seed.ts`: reads `ADMIN_EMAIL`, prompts for password on stdin, hashes, inserts as `SUPER_ADMIN`
- Empty placeholder pages: `/rep` and `/admin`

**Out of scope for this phase** (deferred to Phase 7 when Resend is wired)
- Password reset emails — the `PasswordResetToken` model exists, but the `/forgot-password` and `/reset-password/[token]` pages get built when we have email working

**Acceptance**
- Wrong password fails with the generic error
- Deactivated user (`isActive: false`) fails login with the generic error
- Logged-in rep visiting `/admin` is redirected to `/login`
- Logged-in admin visiting `/rep` works (admin can use rep views to test)
- Session persists across browser reload; logout clears it
- Rate limiter trips after 5 bad attempts and resets after 15 minutes
- Deactivating a user mid-session: their next protected request lands on `/login`

---

## Phase 2 — Settings & rep management

**Goal:** super admin can add/edit/deactivate reps and set their targets.

**Build**
- `/admin/users` table — name, email, targets, status, actions
- `/admin/users/new` form — creates user with random temp password, queues welcome email (stub — actual sending in Phase 7)
- `/admin/users/[id]` edit form — name, targets, active/inactive
- `/admin/settings` placeholder showing the hardcoded deal stages (read-only for now)
- Server actions with Zod validation for create/update/deactivate

**Acceptance**
- Admin can create a rep; the rep appears in the list
- Admin can change another rep's targets
- Deactivated reps can't log in (check in Credentials authorize callback)
- Email + targets validate (numbers ≥ 0, email format)

---

## Phase 3 — Daily Log

**Goal:** a rep can record one log per working day. Admin can read any rep's logs.

**Build**
- `DailyLog` model (see implementation.md §4) with compound unique on `userId + date`
- `lib/derived.ts::getWeekEnding(date)` — returns next Sunday; covered by unit tests
- `/rep/daily-log` — list of last 30 days; rows marked "submitted" or "missing"
- `/rep/daily-log/[date]` — form (date, calls, meetings, leads, proposals, deals closed, revenue closed, blockers, top 3 priorities)
- Server action saves with derived `weekEnding`
- `/admin/reps/[id]/daily-log` — read-only mirror

**Acceptance**
- Submitting twice for the same date updates instead of duplicating
- `weekEnding` is correctly the upcoming Sunday for every test date
- Negative numbers rejected
- Rep cannot view or edit another rep's log via URL guessing

---

## Phase 4 — Pipeline Tracker

**Goal:** reps manage their own deals. Stage transitions update `closedAt`. Admin sees all.

**Build**
- `Deal` model (see implementation.md §4) + `DealStage` enum
- Default probability per stage: Lead 10, Qualified 25, Proposal Sent 50, Negotiation 75, Closed Won 100, Closed Lost 0 — in `lib/derived.ts`
- `/rep/pipeline` table — sorted by `expectedCloseDate` ascending, then stage
- New deal modal/page + edit form
- Stage change: set `closedAt = now()` when transitioning to `CLOSED_WON` or `CLOSED_LOST`; clear if reopened
- Filter: open / closed / all
- `/admin/reps/[id]/pipeline` — read-only

**Acceptance**
- Weighted value renders correctly in the table (computed, not stored)
- Editing a deal logs a new `updatedAt`
- Closed deals remain visible in a "closed" filter
- Rep can only see their own deals

---

## Phase 5 — Weekly Summary

**Goal:** rep opens this week's summary, sees auto-computed activity totals, fills the narrative fields.

**Build**
- `WeeklySummary` model with unique `userId + weekEnding`
- `lib/derived.ts::weeklyTotals(userId, weekEnding)` — aggregation across DailyLog
- `lib/derived.ts::topOpenDeals(userId, limit=5)` — Deal query, open stages, ordered by close date
- `/rep/weekly-summary` — current week
  - Top section (read-only): all activity totals, conversion rate, avg deal size, top 5 deals
  - Bottom section (editable): wins, losses, forecast next week, support needed
  - "Submit summary" button sets `submittedAt`
- `/rep/weekly-summary/[weekEnding]` — historical, read-only
- `/admin/reps/[id]/weekly-summary` — read-only mirror

**Acceptance**
- Totals match the sum of the rep's daily logs for that week
- `/0` guards work (no proposals → conversion shows "—")
- Summary for a past week loads its frozen narrative + recomputed totals

---

## Phase 6 — Admin Dashboard

**Goal:** mirror the Excel Dashboard tab.

**Build**
- `/admin` page with a week-ending filter (defaults to current week)
- Table: per-rep row showing calls, meetings, leads, proposals, deals closed, revenue closed — all from aggregation
- Team total row
- Target progress: small bar per rep showing month-to-date vs. monthly target (calls, meetings, revenue)
- Pipeline summary table: count + total value + weighted value grouped by stage
- All queries scoped to the filter where relevant

**Acceptance**
- Numbers match what you'd compute by hand from the seeded data
- Changing the week filter changes the activity totals but not the pipeline (pipeline is always "now")
- Empty state (no data) renders without crashing

---

## Phase 7 — Resend emails

**Goal:** the five email triggers from implementation.md §8 fire correctly.

**Build**
- `react-email` templates: `WelcomeEmail`, `PasswordResetEmail`, `DailyReminderEmail`, `WeeklyDigestEmail`, `BlockerAlertEmail`
- `lib/resend.ts::sendEmail()` helper
- Wire welcome email into Phase 2's create-user flow (was a stub) — includes the temp password
- `/forgot-password` page: email input → creates `PasswordResetToken`, sends reset email (always shows generic success message, never leaks whether the email exists)
- `/reset-password/[token]` page: new password + confirm → looks up token by userId hash, verifies, updates password, marks token used
- Wire blocker alert into Phase 3's save flow (fire-and-forget; don't block the save on email failure)
- Vercel cron jobs in `vercel.json`:
  - `0 14 * * 1-5` → `/api/cron/daily-reminder` (17:00 EAT = 14:00 UTC)
  - `0 4 * * 1` → `/api/cron/weekly-digest` (07:00 EAT Monday)
- Cron endpoints check `Authorization: Bearer ${CRON_SECRET}` header
- Preview each template at `/api/email-preview/[name]` in dev only

**Acceptance**
- Manually hitting each cron endpoint sends the expected email(s)
- Blocker alert sends within ~2s of a daily log save
- Emails render in Gmail and Apple Mail without layout breakage
- Failed sends are logged but don't crash the user-facing action

---

## Phase 8 — Polish & ship

**Goal:** ready for real reps to use.

**Build**
- Mobile: tables become stacked cards below `md` breakpoint
- Empty states everywhere (no logs yet, no deals yet, no summary yet)
- Loading states on server actions (use `useFormStatus` or `useTransition`)
- 404 and error.tsx pages
- Favicon + app name + `metadata`
- README with seed steps, env vars, deploy notes
- Smoke test: full flow with one admin + two reps + a week of data

**Acceptance**
- Lighthouse mobile usability ≥ 95
- Every form shows a loading indicator while submitting
- No console errors in production build

---

## Stretch (optional, post-launch)

- CSV export of any table
- "Impersonate as rep" mode for admin (currently admin sees views by URL only)
- Per-rep monthly snapshot PDF (use `@react-pdf/renderer`)
- Slack notification in place of (or alongside) Resend for blockers
- Custom deal stages per org (move enum → collection)
