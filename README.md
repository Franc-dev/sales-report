# Mitsumi Sales Dashboard

A Next.js 15 sales reporting web app replacing the Excel Sales_Reporting_Template.xlsx.

## Setup

1. **Install dependencies**
   ```
   pnpm install
   npx prisma generate
   ```

2. **Environment variables** — copy `.env.example` to `.env.local` and fill in:
   - `DATABASE_URL` — MongoDB Atlas connection string
   - `SESSION_PASSWORD` — 32+ char secret: `openssl rand -base64 32`
   - `APP_URL` — `http://localhost:3000` for dev, your domain in prod
   - `RESEND_API_KEY` — from resend.com dashboard
   - `RESEND_FROM` — verified sender address
   - `ADMIN_EMAIL` — email for the super admin account
   - `CRON_SECRET` — random secret for cron endpoint auth

3. **Seed the admin account**
   ```
   pnpm seed
   ```

4. **Push schema to MongoDB** (first deploy)
   ```
   npx prisma db push
   ```

5. **Run dev server**
   ```
   pnpm dev
   ```

## Tech stack

- Next.js 15 (App Router, RSC) + TypeScript
- Prisma 6 + MongoDB Atlas
- Tailwind v4, DM Sans + Space Mono
- iron-session (cookie auth)
- Resend + react-email

## Cron jobs (Vercel)

Configured in `vercel.json`:
- Daily reminder: 17:00 EAT (14:00 UTC) on weekdays
- Weekly digest: 07:00 EAT (04:00 UTC) on Mondays

Test locally: `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/daily-reminder`
