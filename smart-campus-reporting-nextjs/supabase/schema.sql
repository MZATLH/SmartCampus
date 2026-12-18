-- ===========================================================================
-- Smart Campus Reporting — Supabase schema
-- Jalankan file ini di Supabase SQL Editor (atau `supabase db push`).
-- Semua akses aplikasi memakai service role dari server Next.js, sehingga RLS
-- diaktifkan tanpa policy publik (service role tetap melewati RLS).
-- ===========================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Master data
-- ---------------------------------------------------------------------------
create table if not exists public.roles (
  id bigserial primary key,
  name varchar(50) not null unique,
  level smallint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.users (
  id bigserial primary key,
  username varchar(60) not null unique,
  name varchar(255) not null,
  email varchar(255) not null unique,
  password varchar(255) not null,
  remember_token varchar(100),
  role_id bigint not null references public.roles(id) on delete restrict,
  is_active boolean not null default true,
  email_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Existing Laravel/Supabase installations already use users.password.
-- Rename the old Next.js-only column when upgrading so both apps share hashes.
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'users' and column_name = 'password_hash'
  ) and not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'users' and column_name = 'password'
  ) then
    alter table public.users rename column password_hash to password;
  end if;
end;
$$;

create table if not exists public.facility_categories (
  id bigserial primary key,
  name varchar(100) not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.locations (
  id bigserial primary key,
  name varchar(120) not null unique,
  building varchar(120) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.facilities (
  id bigserial primary key,
  category_id bigint not null references public.facility_categories(id) on delete restrict,
  location_id bigint not null references public.locations(id) on delete restrict,
  name varchar(150) not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (location_id, name)
);

create table if not exists public.priorities (
  id bigserial primary key,
  name varchar(50) not null unique,
  weight smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Reports & workflow
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id bigserial primary key,
  ticket_no varchar(30) not null unique,
  reporter_id bigint not null references public.users(id) on delete restrict,
  facility_id bigint references public.facilities(id) on delete restrict,
  custom_room varchar(120),
  custom_facility varchar(150),
  priority_id bigint references public.priorities(id) on delete restrict,
  location_detail varchar(255) not null,
  description text not null,
  photo_path varchar(500) not null,
  photo_sha256 varchar(64),
  status varchar(20) not null default 'pending'
    check (status in ('pending', 'diproses', 'selesai', 'closed', 'digabung')),
  idempotency_key varchar(100) not null,
  ai_check_status varchar(20) not null default 'dilewati'
    check (ai_check_status in ('selesai', 'gagal', 'dilewati')),
  ai_retry_count smallint not null default 0,
  needs_review boolean not null default false,
  suspected_parent_id bigint references public.reports(id) on delete set null,
  parent_id bigint references public.reports(id) on delete set null,
  reviewed_by bigint references public.users(id) on delete set null,
  reviewed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (reporter_id, idempotency_key)
);

create index if not exists reports_created_at_idx on public.reports (created_at desc);
create index if not exists reports_status_idx on public.reports (status);
create index if not exists reports_needs_review_idx on public.reports (needs_review);
create index if not exists reports_reporter_id_idx on public.reports (reporter_id, created_at desc);
create index if not exists reports_parent_id_idx on public.reports (parent_id) where parent_id is not null;
create index if not exists reports_active_facility_idx
  on public.reports (facility_id)
  where status in ('pending', 'diproses');

create table if not exists public.report_supporters (
  id bigserial primary key,
  report_id bigint not null references public.reports(id) on delete cascade,
  user_id bigint not null references public.users(id) on delete cascade,
  note varchar(500),
  created_at timestamptz not null default now(),
  unique (report_id, user_id)
);

create index if not exists report_supporters_user_idx
  on public.report_supporters (user_id);

create table if not exists public.duplicate_checks (
  id bigserial primary key,
  user_id bigint not null references public.users(id) on delete cascade,
  facility_id bigint references public.facilities(id) on delete cascade,
  custom_room varchar(120),
  custom_facility varchar(150),
  report_id bigint references public.reports(id) on delete set null,
  matched_report_id bigint references public.reports(id) on delete set null,
  candidate_ids jsonb not null default '[]'::jsonb,
  decision varchar(30) not null
    check (decision in ('UNIK', 'DUPLIKAT_DUGAAN', 'DUPLIKAT_TERKONFIRMASI', 'CEK_AI_GAGAL')),
  confidence numeric(5, 4) not null default 0,
  reason text,
  model varchar(100),
  latency_ms integer not null default 0,
  request_hash varchar(64) not null,
  ai_error text,
  created_at timestamptz not null default now()
);

create index if not exists duplicate_checks_facility_idx
  on public.duplicate_checks (facility_id, created_at desc);
create index if not exists duplicate_checks_decision_idx
  on public.duplicate_checks (decision);

alter table public.reports alter column facility_id drop not null;
alter table public.reports add column if not exists custom_room varchar(120);
alter table public.reports add column if not exists custom_facility varchar(150);

alter table public.duplicate_checks alter column facility_id drop not null;
alter table public.duplicate_checks add column if not exists custom_room varchar(120);
alter table public.duplicate_checks add column if not exists custom_facility varchar(150);

create index if not exists reports_active_custom_idx
  on public.reports (created_at desc)
  where facility_id is null and status in ('pending', 'diproses');

create table if not exists public.feedback (
  id bigserial primary key,
  report_id bigint not null unique references public.reports(id) on delete cascade,
  user_id bigint not null references public.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  review text,
  created_at timestamptz not null default now()
);

create table if not exists public.report_status_logs (
  id bigserial primary key,
  report_id bigint not null references public.reports(id) on delete cascade,
  from_status varchar(20),
  to_status varchar(20) not null,
  changed_by bigint not null references public.users(id) on delete restrict,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists report_status_logs_report_idx
  on public.report_status_logs (report_id, id);

create table if not exists public.notifications (
  id bigserial primary key,
  user_id bigint not null references public.users(id) on delete cascade,
  report_id bigint references public.reports(id) on delete set null,
  type varchar(60) not null,
  title varchar(200) not null,
  body text not null,
  status varchar(20) not null default 'pending',
  attempts smallint not null default 0,
  last_error text,
  next_retry_at timestamptz,
  sent_at timestamptz,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_status_retry_idx
  on public.notifications (status, next_retry_at);
create index if not exists notifications_user_read_idx
  on public.notifications (user_id, read_at);
create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

create table if not exists public.report_subscriptions (
  id bigserial primary key,
  report_id bigint not null references public.reports(id) on delete cascade,
  user_id bigint not null references public.users(id) on delete cascade,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (report_id, user_id)
);

create index if not exists report_subscriptions_user_idx
  on public.report_subscriptions (user_id, notified_at);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'roles', 'users', 'facility_categories', 'locations', 'facilities',
    'priorities', 'reports'
  ]
  loop
    execute format('drop trigger if exists set_%s_updated_at on public.%I', table_name, table_name);
    execute format(
      'create trigger set_%s_updated_at before update on public.%I
       for each row execute function public.set_updated_at()',
      table_name, table_name
    );
  end loop;
end;
$$;

-- Nomor tiket: LPR-YYYY-000001 (berbasis id berikutnya, aman dari bentrok).
create or replace function public.next_ticket_no()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  next_number bigint;
  candidate text;
  year_text text := to_char(now(), 'YYYY');
begin
  select coalesce(max(id), 0) + 1 into next_number from public.reports;

  loop
    candidate := 'LPR-' || year_text || '-' || lpad(next_number::text, 6, '0');
    exit when not exists (select 1 from public.reports where ticket_no = candidate);
    next_number := next_number + 1;
  end loop;

  return candidate;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security: aktif, tanpa policy publik. Service role tetap bekerja.
-- ---------------------------------------------------------------------------
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'roles', 'users', 'facility_categories', 'locations', 'facilities',
    'priorities', 'reports', 'report_supporters', 'duplicate_checks',
    'feedback', 'report_status_logs', 'notifications', 'report_subscriptions'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
  end loop;
end;
$$;

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Storage bucket privat untuk foto bukti
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('report-photos', 'report-photos', false)
on conflict (id) do nothing;
