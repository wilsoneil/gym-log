-- Run once in Supabase: SQL Editor > New query > paste > Run.
create table if not exists public.sessions (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  start bigint,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.sessions enable row level security;
drop policy if exists "Own sessions" on public.sessions;
create policy "Own sessions" on public.sessions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
create index if not exists sessions_user_start on public.sessions (user_id, start);
grant select, insert, update, delete on public.sessions to authenticated;
grant select on public.sessions to service_role;
