-- TutorApp core schema.
--
-- One tutor (an auth user) owns students; each student has lessons, materials
-- and transactions. Money is in minor units (cents). Times are timestamptz.
-- Re-runnable: running it again changes nothing.

create schema if not exists private;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'lesson_status' and typnamespace = 'public'::regnamespace) then
    create type public.lesson_status as enum ('scheduled', 'completed', 'cancelled', 'missed');
  end if;
  if not exists (select 1 from pg_type where typname = 'material_kind' and typnamespace = 'public'::regnamespace) then
    create type public.material_kind as enum ('file', 'link', 'note');
  end if;
  if not exists (select 1 from pg_type where typname = 'transaction_kind' and typnamespace = 'public'::regnamespace) then
    create type public.transaction_kind as enum ('payment', 'charge');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- tutors: one row per signed-in tutor
-- ---------------------------------------------------------------------------
create table if not exists public.tutors (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  email text not null,
  timezone text not null default 'UTC',
  currency text not null default 'EUR' check (char_length(currency) = 3),
  -- Default price of one hour.
  rate_cents integer not null default 0 check (rate_cents >= 0),
  lesson_minutes integer not null default 60 check (lesson_minutes between 10 and 480),
  meeting_url text,
  -- How families should pay, shown on the family page.
  payment_note text,
  -- Secret for the tutor's calendar feed.
  calendar_token text not null unique check (calendar_token ~ '^[A-Za-z0-9_-]{20,64}$'),
  onboarded_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- students
-- ---------------------------------------------------------------------------
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (user_id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  subject text,
  -- Index into the app's fixed student colour wheel.
  hue integer not null default 0,
  -- Hourly rate override; null means the tutor's default.
  rate_cents integer check (rate_cents >= 0),
  lesson_minutes integer check (lesson_minutes between 10 and 480),
  meeting_url text,
  parent_name text,
  parent_email text,
  parent_phone text,
  -- Private to the tutor.
  notes text,
  -- Secret for the family page. Replacing it revokes the old link.
  portal_token text not null unique check (portal_token ~ '^[A-Za-z0-9_-]{20,64}$'),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  -- Lets child tables prove that a student belongs to the same tutor.
  unique (id, tutor_id)
);
create index if not exists students_tutor_idx on public.students (tutor_id);

-- ---------------------------------------------------------------------------
-- lessons
-- ---------------------------------------------------------------------------
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (user_id) on delete cascade,
  student_id uuid not null,
  starts_at timestamptz not null,
  minutes integer not null check (minutes between 10 and 480),
  -- starts_at + minutes, kept by a trigger so it can be filtered and indexed.
  ends_at timestamptz not null,
  status public.lesson_status not null default 'scheduled',
  topic text,
  -- Shared with the family once the lesson is logged.
  summary text,
  homework text,
  -- Never shown to the family.
  private_notes text,
  price_cents integer not null default 0 check (price_cents >= 0),
  -- True when this lesson counts towards what the family owes.
  charged boolean not null default false,
  meeting_url text,
  -- Lessons created together as a weekly series share this id.
  series_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (student_id, tutor_id) references public.students (id, tutor_id) on delete cascade
);
create index if not exists lessons_tutor_time_idx on public.lessons (tutor_id, starts_at);
create index if not exists lessons_student_time_idx on public.lessons (student_id, starts_at);
create index if not exists lessons_series_idx on public.lessons (series_id) where series_id is not null;
create index if not exists lessons_to_log_idx on public.lessons (tutor_id, ends_at) where status = 'scheduled';

create or replace function private.lessons_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.ends_at := new.starts_at + make_interval(mins => new.minutes);
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists lessons_before_write on public.lessons;
create trigger lessons_before_write
  before insert or update on public.lessons
  for each row execute function private.lessons_before_write();

-- ---------------------------------------------------------------------------
-- materials: files (in storage), links and notes
-- ---------------------------------------------------------------------------
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (user_id) on delete cascade,
  student_id uuid not null,
  lesson_id uuid references public.lessons (id) on delete set null,
  kind public.material_kind not null,
  title text not null check (char_length(title) between 1 and 200),
  url text,
  body text,
  -- Path of the object in the private "materials" bucket.
  storage_key text unique,
  file_name text,
  mime_type text,
  size_bytes bigint,
  -- Uploaded through the family page.
  from_family boolean not null default false,
  -- Visible on the family page.
  shared boolean not null default true,
  created_at timestamptz not null default now(),
  foreign key (student_id, tutor_id) references public.students (id, tutor_id) on delete cascade
);
create index if not exists materials_student_idx on public.materials (student_id, created_at);

-- ---------------------------------------------------------------------------
-- transactions: payments received, and extra charges that are not lessons
-- ---------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (user_id) on delete cascade,
  student_id uuid not null,
  kind public.transaction_kind not null,
  amount_cents integer not null check (amount_cents > 0),
  occurred_on date not null,
  method text,
  note text,
  created_at timestamptz not null default now(),
  foreign key (student_id, tutor_id) references public.students (id, tutor_id) on delete cascade
);
create index if not exists transactions_student_idx on public.transactions (student_id, occurred_on);
