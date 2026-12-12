# PGA (PGuidesA) — Supabase Setup & Backend Integration Guide

## 1. Create a Supabase Project
1. Sign in to [Supabase](https://supabase.com) and create a new project (recommended region: **Mumbai `ap-south-1`** for Indian users).
2. Wait for the PostgreSQL database to finish provisioning.

## 2. Apply the Initial Database Migration
1. Open **SQL Editor** in your Supabase Dashboard.
2. Copy the contents of [`backend/database/migrations/001_initial_schema.sql`](../backend/database/migrations/001_initial_schema.sql) and run it.
   - Creates all 11 tables with UUID primary keys and foreign keys to `auth.users`.
   - Adds performance indexes and `updated_at` triggers.
   - Adds `public.handle_new_user()` trigger on `auth.users` to auto-provision `profiles` and `user_preferences` rows on signup.
   - Enables Row Level Security (RLS) and `auth.uid()` policies on every table.
3. Verify in **Table Editor** and **Authentication -> Policies** that RLS is active on all 11 tables.
4. For Phases 12–14, run the incremental migrations in order inside **SQL Editor**:
   - [`backend/database/migrations/002_phase12_daily_planner.sql`](../backend/database/migrations/002_phase12_daily_planner.sql)
   - [`backend/database/migrations/003_phase13_weekly_insights.sql`](../backend/database/migrations/003_phase13_weekly_insights.sql)
   - [`backend/database/migrations/004_phase14_guided_journeys.sql`](../backend/database/migrations/004_phase14_guided_journeys.sql)

## 2B. Auth Redirect URLs (Localhost + Production Vercel)
- In Supabase **Authentication -> URL Configuration**, keep **Site URL** pointing at your production Vercel URL (`https://your-app.vercel.app`) for production links.
- Under **Redirect URLs**, explicitly allow **both** local development and production origins so local OAuth / verification / reset flows do not fall back to the production Site URL:
  - `http://localhost:5173`
  - `http://localhost:5173/**`
  - `https://your-app.vercel.app`
  - `https://your-app.vercel.app/**`
- The frontend uses `window.location.origin` by default (overrideable via optional `VITE_AUTH_REDIRECT_URL`), so localhost stays on `http://localhost:5173` while Vercel stays on Vercel.

## 3. Environment Variables

### Backend (`backend/.env`)
Copy [`backend/.env.example`](../backend/.env.example) to `backend/.env` and populate values from **Supabase Dashboard -> Project Settings -> API**:

| Variable | Required | Exposure | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | Optional (`development`) | Backend only | Runtime mode (`development` / `production`) |
| `PORT` | Optional (`5000`) | Backend only | Express server port |
| `CORS_ORIGIN` | Recommended (`http://localhost:5173`) | Backend only | Allowed frontend origin |
| `SUPABASE_URL` | Required | Safe to share | Supabase project URL (`https://<ref>.supabase.co`) |
| `SUPABASE_ANON_KEY` | Required | Public client key | Used by `createUserSupabaseClient(token)` so RLS applies |
| `SUPABASE_SERVICE_ROLE_KEY` | Required for admin tasks | **SECRET — Backend only** | Admin operations only; bypasses RLS. **Never** put in `frontend/` |

### Frontend (`frontend/.env`) — Future Integration
Copy [`frontend/.env.example`](../frontend/.env.example) to `frontend/.env` when wiring frontend auth/data:

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Public | Express API base URL (e.g. `http://localhost:5000/api`) |
| `VITE_SUPABASE_URL` | Public | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Public | Supabase anon key (safe with RLS enabled) |

> **Security Rule:** Never prefix `SUPABASE_SERVICE_ROLE_KEY` with `VITE_` or import backend config into `frontend/`.

## 4. Backend Verification & Local Run
1. Install backend dependencies (if not already installed):
   ```bash
   cd backend
   npm install
   ```
2. Run syntax/import checks:
   ```bash
   npm run check
   ```
3. Start the Express server:
   ```bash
   npm run dev
   ```
4. Probe `GET http://localhost:5000/api/health`:
   - Before credentials are added, `supabase.ready` returns `false` cleanly without crashing.
   - Once `backend/.env` is populated with valid Supabase credentials, `supabase.ready` returns `true` and `requireAuth` middleware (`backend/src/middleware/authMiddleware.js`) can verify user JWTs and attach RLS-scoped `req.supabase` clients.
