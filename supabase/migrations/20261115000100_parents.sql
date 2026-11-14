-- Parents, and a page of their own.
--
-- Until now each student had one "family link" that showed everything. This splits it in two:
--   parents            one row per parent or guardian, with their own secret link. A parent can
--                      have several students (siblings). Their page is about payments.
--   students.student_token   the secret for the student's own page, which is about materials.
-- Existing family links keep working: each student's old link becomes their parent's link.
-- Re-runnable, and safe to run again after 20261115000200 has dropped the old columns.

create table if not exists public.parents (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (user_id) on delete cascade,
  name text check (name is null or char_length(name) between 1 and 80),
  email text,
  phone text,
  -- Secret for the parent page. Replacing it revokes the old link.
  portal_token text not null unique check (portal_token ~ '^[A-Za-z0-9_-]{20,64}$'),
  created_at timestamptz not null default now(),
  -- Lets students prove that a parent belongs to the same tutor.
  unique (id, tutor_id)
);
create index if not exists parents_tutor_idx on public.parents (tutor_id);

alter table public.students add column if not exists parent_id uuid;
alter table public.students add column if not exists student_token text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'students_parent_fkey') then
    alter table public.students
      add constraint students_parent_fkey
      foreign key (parent_id, tutor_id) references public.parents (id, tutor_id)
      on delete set null (parent_id);
  end if;
end $$;
create index if not exists students_parent_idx on public.students (parent_id);

-- Give every existing student a parent, carrying over the contact details and the old link.
do $$
declare
  s record;
  new_parent uuid;
  has_legacy boolean;
begin
  select exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'students' and column_name = 'portal_token'
  ) into has_legacy;

  if has_legacy then
    for s in execute
      'select id, tutor_id, parent_name, parent_email, parent_phone, portal_token
         from public.students where parent_id is null'
    loop
      insert into public.parents (tutor_id, name, email, phone, portal_token)
      values (
        s.tutor_id,
        nullif(btrim(coalesce(s.parent_name, '')), ''),
        s.parent_email,
        s.parent_phone,
        coalesce(s.portal_token, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
      )
      returning id into new_parent;
      update public.students set parent_id = new_parent where id = s.id;
    end loop;
    -- New code no longer writes the old link column.
    execute 'alter table public.students alter column portal_token drop not null';
  else
    for s in select id, tutor_id from public.students where parent_id is null loop
      insert into public.parents (tutor_id, portal_token)
      values (s.tutor_id, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
      returning id into new_parent;
      update public.students set parent_id = new_parent where id = s.id;
    end loop;
  end if;
end $$;

update public.students
set student_token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
where student_token is null;

alter table public.students alter column student_token set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'students_student_token_key') then
    alter table public.students add constraint students_student_token_key unique (student_token);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'students_student_token_check') then
    alter table public.students
      add constraint students_student_token_check check (student_token ~ '^[A-Za-z0-9_-]{20,64}$');
  end if;
end $$;

-- Row level security: a tutor manages only their own parents. Family pages still read with the
-- service role, after checking the secret in the link.
alter table public.parents enable row level security;
revoke all on public.parents from anon;
revoke all on public.parents from authenticated;
grant select, insert, update, delete on public.parents to authenticated;
grant select, insert, update, delete on public.parents to service_role;

drop policy if exists parents_own on public.parents;
create policy parents_own on public.parents
  for all to authenticated
  using (tutor_id = (select auth.uid()))
  with check (tutor_id = (select auth.uid()));
