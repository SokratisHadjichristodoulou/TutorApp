-- Groups: several students who take the same course, taught together.
--
--   groups          one row per group, with its own meeting link and the price each student pays
--                   for one lesson
--   group_members   which students are in which group
--   lessons         a group lesson is one row per student, so each student's page, each parent's
--                   balance and each calendar feed work exactly as they do for a one-to-one lesson.
--                   The rows of one group lesson share group_session_id; group_id says which group.
--
-- Only adds tables and nullable columns: the app version before this one keeps working with it.
-- Re-runnable: running it again changes nothing.

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (user_id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  subject text check (subject is null or char_length(subject) <= 80),
  -- Index into the app's fixed colour wheel, like a student's.
  hue integer not null default 0,
  -- What each student pays for one lesson of the group.
  price_cents integer not null default 0 check (price_cents >= 0),
  lesson_minutes integer check (lesson_minutes between 10 and 480),
  meeting_url text,
  created_at timestamptz not null default now(),
  -- Lets members and lessons prove that a group belongs to the same tutor.
  unique (id, tutor_id)
);
create index if not exists groups_tutor_idx on public.groups (tutor_id);

create table if not exists public.group_members (
  group_id uuid not null,
  student_id uuid not null,
  tutor_id uuid not null references public.tutors (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, student_id),
  foreign key (group_id, tutor_id) references public.groups (id, tutor_id) on delete cascade,
  foreign key (student_id, tutor_id) references public.students (id, tutor_id) on delete cascade
);
create index if not exists group_members_student_idx on public.group_members (student_id);

alter table public.lessons add column if not exists group_id uuid;
alter table public.lessons add column if not exists group_session_id uuid;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'lessons_group_fkey') then
    -- A deleted group's past lessons stay on each student's record, without the group.
    alter table public.lessons
      add constraint lessons_group_fkey
      foreign key (group_id, tutor_id) references public.groups (id, tutor_id)
      on delete set null (group_id);
  end if;
end $$;
create index if not exists lessons_group_idx on public.lessons (group_id, starts_at) where group_id is not null;
create index if not exists lessons_group_session_idx on public.lessons (group_session_id) where group_session_id is not null;

-- Row level security: a tutor manages only their own groups. The student and parent pages read a
-- group's name with the service role, through the lesson that points to it.
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
revoke all on public.groups, public.group_members from anon;
revoke all on public.groups, public.group_members from authenticated;
grant select, insert, update, delete on public.groups, public.group_members to authenticated;
grant select, insert, update, delete on public.groups, public.group_members to service_role;

drop policy if exists groups_own on public.groups;
create policy groups_own on public.groups
  for all to authenticated
  using (tutor_id = (select auth.uid()))
  with check (tutor_id = (select auth.uid()));

drop policy if exists group_members_own on public.group_members;
create policy group_members_own on public.group_members
  for all to authenticated
  using (tutor_id = (select auth.uid()))
  with check (tutor_id = (select auth.uid()));

-- The API learns about the new tables and the lessons -> groups link straight away.
notify pgrst, 'reload schema';
