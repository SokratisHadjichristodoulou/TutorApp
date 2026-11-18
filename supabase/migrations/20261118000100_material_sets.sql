-- Lessons on the materials shelf: several files the tutor uploads together, under one title and a
-- short description ("Lesson 3: fractions", with its worksheet, slides and answers). The app calls
-- them lessons; here they are material_sets, so they are never mistaken for scheduled lessons.
--
--   material_sets      one row per lesson: its title and description, for one student or for one
--                      group, exactly like a material
--   materials.set_id   the lesson a material is filed under, or null for one on its own
--
-- Deleting a lesson's row leaves its files on the shelf, on their own (the app deletes the files
-- first when the tutor deletes the lesson with them). The student page reads a lesson only through
-- the materials filed under it, so a lesson shows only while one of its files is shared.
--
-- Only adds: the app version before this one keeps working with it. Re-runnable.

create table if not exists public.material_sets (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (user_id) on delete cascade,
  student_id uuid,
  group_id uuid,
  title text not null check (char_length(title) between 1 and 160),
  description text check (description is null or char_length(description) <= 1000),
  created_at timestamptz not null default now(),
  -- Lets a material prove that its lesson belongs to the same tutor.
  unique (id, tutor_id),
  check (num_nonnulls(student_id, group_id) = 1),
  foreign key (student_id, tutor_id) references public.students (id, tutor_id) on delete cascade,
  foreign key (group_id, tutor_id) references public.groups (id, tutor_id) on delete cascade
);
create index if not exists material_sets_student_idx on public.material_sets (student_id) where student_id is not null;
create index if not exists material_sets_group_idx on public.material_sets (group_id) where group_id is not null;

alter table public.materials add column if not exists set_id uuid;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'materials_set_fkey') then
    alter table public.materials
      add constraint materials_set_fkey
      foreign key (set_id, tutor_id) references public.material_sets (id, tutor_id)
      on delete set null (set_id);
  end if;
end $$;
create index if not exists materials_set_idx on public.materials (set_id) where set_id is not null;

-- Row level security: a tutor manages only their own. The student page reads a lesson's title and
-- description with the service role, through a shared material filed under it.
alter table public.material_sets enable row level security;
revoke all on public.material_sets from anon;
revoke all on public.material_sets from authenticated;
grant select, insert, update, delete on public.material_sets to authenticated;
grant select, insert, update, delete on public.material_sets to service_role;

drop policy if exists material_sets_own on public.material_sets;
create policy material_sets_own on public.material_sets
  for all to authenticated
  using (tutor_id = (select auth.uid()))
  with check (tutor_id = (select auth.uid()));

notify pgrst, 'reload schema';
