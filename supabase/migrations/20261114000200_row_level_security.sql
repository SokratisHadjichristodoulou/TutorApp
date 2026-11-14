-- Row Level Security and grants.
--
-- Who can do what through the Supabase API:
--   a signed-in tutor  reads and writes only rows where tutor_id is their own
--                      user id (their profile, students, lessons, materials,
--                      transactions)
--   anon               nothing
-- Family pages and calendar feeds have no account. The server reads for them
-- with the service role (which bypasses RLS) after checking the secret in the
-- link, and only ever returns that one student's shared data.
-- Re-runnable: policies are dropped and recreated.

alter table public.tutors enable row level security;
alter table public.students enable row level security;
alter table public.lessons enable row level security;
alter table public.materials enable row level security;
alter table public.transactions enable row level security;

revoke all on public.tutors, public.students, public.lessons, public.materials, public.transactions from anon;
revoke all on public.tutors, public.students, public.lessons, public.materials, public.transactions from authenticated;

grant select, insert, update on public.tutors to authenticated;
grant select, insert, update, delete on public.students, public.lessons, public.materials, public.transactions to authenticated;

-- The server's service role (family pages, calendar feeds, family uploads). Stated here because
-- the project does not expose new tables to the API roles automatically.
grant select, insert, update, delete on public.tutors, public.students, public.lessons, public.materials, public.transactions to service_role;

-- tutors: a user manages exactly one row, their own.
drop policy if exists tutors_select_own on public.tutors;
create policy tutors_select_own on public.tutors
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists tutors_insert_own on public.tutors;
create policy tutors_insert_own on public.tutors
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists tutors_update_own on public.tutors;
create policy tutors_update_own on public.tutors
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Everything else belongs to a tutor through tutor_id.
do $$
declare
  t text;
begin
  foreach t in array array['students', 'lessons', 'materials', 'transactions'] loop
    execute format('drop policy if exists %I on public.%I', t || '_own', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (tutor_id = (select auth.uid())) with check (tutor_id = (select auth.uid()))',
      t || '_own', t
    );
  end loop;
end $$;

-- The trigger function is internal.
revoke all on function private.lessons_before_write() from public, anon, authenticated;
