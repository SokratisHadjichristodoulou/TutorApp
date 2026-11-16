-- Materials for a whole group: a worksheet, link or note the tutor shares once, which every
-- student in the group finds on their own page.
--
-- A material now belongs to one student (student_id) or to one group (group_id), never both and
-- never neither. A group's files are stored under t/<tutor>/g/<group>/ in the materials bucket.
-- The student page reads a group's materials only for a student who is in that group, and the
-- parent page never reads materials at all.
--
-- Only relaxes and adds: the app version before this one keeps working with it (it only ever
-- writes and reads materials that have a student). Re-runnable.

alter table public.materials add column if not exists group_id uuid;
alter table public.materials alter column student_id drop not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'materials_group_fkey') then
    alter table public.materials
      add constraint materials_group_fkey
      foreign key (group_id, tutor_id) references public.groups (id, tutor_id)
      on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'materials_one_owner') then
    alter table public.materials
      add constraint materials_one_owner check (num_nonnulls(student_id, group_id) = 1);
  end if;
end $$;

create index if not exists materials_group_idx on public.materials (group_id, created_at) where group_id is not null;

notify pgrst, 'reload schema';
