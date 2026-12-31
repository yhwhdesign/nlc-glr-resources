-- =====================================================================
-- NLC GLR Resources — database schema + security rules (Neon Postgres)
-- Run this ONCE on each Neon branch (main = live site, dev = dev site):
--   Neon Console → your project → pick the branch → SQL Editor → paste → Run
-- Safe to run again: it only creates what's missing.
--
-- How security works (no server needed):
--   The website talks to the database through Neon's Data API. Every request
--   carries the signed-in person's token. These Row-Level Security (RLS)
--   policies decide what each person may read or change:
--     • everyone signed in: published courses + lessons, the site settings
--     • each person: only their OWN profile, progress, notes, certificates, access
--     • admins: everything except other people's private notes
-- =====================================================================

-- ---------- Helper: is the signed-in person an admin? ----------
-- (defined after the profiles table below)

-- ---------- Tables ----------
create table if not exists public.profiles (
  user_id    text primary key default (auth.user_id()),
  email      text not null,
  name       text not null default '',
  role       text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id         int primary key default 1 check (id = 1),   -- exactly one row
  demo       boolean not null default true,              -- the admin "Demo data" switch
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id, demo) values (1, true) on conflict (id) do nothing;

create table if not exists public.courses (
  slug         text primary key,
  title        text not null,
  cover_title  text not null default '',
  summary      text not null default '',
  access_type  text not null default 'free' check (access_type in ('free', 'members')),
  is_published boolean not null default false,
  cover_bg     text not null default '#0D2E49',
  cover_fg     text not null default '#F7F7F7',
  cover_image  text not null default '',  -- uploaded cover picture address (added 2026-12-31)
  sort_order   int  not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.lessons (
  id           text primary key,
  course_slug  text not null references public.courses (slug) on delete cascade on update cascade,
  title        text not null,
  summary      text not null default '',
  duration_sec int  not null default 600,
  video_url    text not null default '',
  sort_order   int  not null default 0
);
create index if not exists lessons_course_idx on public.lessons (course_slug, sort_order);

create table if not exists public.course_access (
  user_id     text not null,
  course_slug text not null references public.courses (slug) on delete cascade on update cascade,
  granted_by  text default (auth.user_id()),
  granted_at  timestamptz not null default now(),
  primary key (user_id, course_slug)
);

create table if not exists public.lesson_progress (
  user_id      text not null default (auth.user_id()),
  lesson_id    text not null references public.lessons (id) on delete cascade,
  course_slug  text not null,
  position_sec real not null default 0,
  watched_pct  int  not null default 0,
  completed_at timestamptz,
  updated_at   timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.notes (
  id            text primary key,
  user_id       text not null default (auth.user_id()),
  lesson_id     text not null references public.lessons (id) on delete cascade,
  course_slug   text not null,
  timestamp_sec int  not null default 0,
  body          text not null,
  created_at    timestamptz not null default now()
);
create index if not exists notes_user_idx on public.notes (user_id);

create table if not exists public.certificates (
  user_id     text not null default (auth.user_id()),
  course_slug text not null references public.courses (slug) on delete cascade on update cascade,
  code        text not null unique,
  issued_at   timestamptz not null default now(),
  email_count int  not null default 1,
  primary key (user_id, course_slug)
);

-- ---------- Admin check (runs with owner rights so it can read profiles) ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where user_id = auth.user_id() and role = 'admin');
$$;

-- ---------- Who may use the tables at all (then RLS narrows it down) ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------- Row-Level Security ----------
alter table public.profiles        enable row level security;
alter table public.site_settings   enable row level security;
alter table public.courses         enable row level security;
alter table public.lessons         enable row level security;
alter table public.course_access   enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.notes           enable row level security;
alter table public.certificates    enable row level security;

-- Drop + recreate so this file can be run again after changes
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- profiles: see/create your own (always as a student); admins see and change everyone
create policy profiles_read   on public.profiles for select to authenticated
  using (user_id = (select auth.user_id()) or (select public.is_admin()));
create policy profiles_insert on public.profiles for insert to authenticated
  with check (user_id = (select auth.user_id()) and role = 'student');
create policy profiles_admin  on public.profiles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- site settings: everyone signed in can read; only admins change
create policy settings_read  on public.site_settings for select to authenticated using (true);
create policy settings_admin on public.site_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- courses + lessons: published ones for everyone; drafts and all changes for admins
create policy courses_read  on public.courses for select to authenticated
  using (is_published or (select public.is_admin()));
create policy courses_admin on public.courses for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy lessons_read  on public.lessons for select to authenticated
  using ((select public.is_admin()) or exists (
    select 1 from public.courses c where c.slug = course_slug and c.is_published));
create policy lessons_admin on public.lessons for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- course access (the lock icons): see your own; admins see and change everyone's
create policy access_read  on public.course_access for select to authenticated
  using (user_id = (select auth.user_id()) or (select public.is_admin()));
create policy access_admin on public.course_access for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- progress: yours to read and write; admins can read everyone's
create policy progress_own        on public.lesson_progress for all to authenticated
  using (user_id = (select auth.user_id())) with check (user_id = (select auth.user_id()));
create policy progress_admin_read on public.lesson_progress for select to authenticated
  using ((select public.is_admin()));

-- notes: private to their owner (admins can't read them)
create policy notes_own on public.notes for all to authenticated
  using (user_id = (select auth.user_id())) with check (user_id = (select auth.user_id()));

-- certificates: yours to read and create; admins read all and update (resend count)
create policy certs_read   on public.certificates for select to authenticated
  using (user_id = (select auth.user_id()) or (select public.is_admin()));
create policy certs_insert on public.certificates for insert to authenticated
  with check (user_id = (select auth.user_id()));
create policy certs_admin  on public.certificates for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- 2026-12-31: for databases created before cover images existed
alter table public.courses add column if not exists cover_image text not null default '';
