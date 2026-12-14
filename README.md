# Gym log

A phone-first workout logger for an A/B strength routine: quick set logging with steppers, progress charts, and workout notes. Installable to the home screen as a web app.

**Stack:** one static page (`index.html`), Supabase for storage and sign-in, Vercel for hosting and a few small serverless functions.

## Setup
1. Supabase: create a project, run `schema.sql` in the SQL editor.
2. Vercel: import this repo and set these environment variables:
   - `SUPABASE_URL` – the project URL
   - `SUPABASE_ANON_KEY` – the publishable (anon) key
   - `SUPABASE_SERVICE_KEY` – the secret (service role) key, used only by `/api/summary`
   - `SUMMARY_KEY` – any long random string, required to read `/api/summary`
3. In Supabase Auth, set the Site URL to the Vercel address.

## Functions
- `/api/config` – public connection settings for the page
- `/api/keepalive` – run daily by a Vercel cron job so the free Supabase project stays active
- `/api/summary?key=…` – private text summary of recent workouts
