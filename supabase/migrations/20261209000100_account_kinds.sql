-- What kind of account each signed-in user has: a tutor, a parent or a student.
--
--   accounts   one row per user: its kind. Written only here (by the trigger below, from the
--              choice made at sign-up), never by the user: a parent can't turn into a tutor by
--              editing their own details.
--
-- Everyone who signed up before this is a tutor, as everyone was. Only a tutor account may create
-- the tutors row, and every tutor table hangs off that row (tutor_id references tutors), so a
-- parent or student account can neither read nor write any tutor's records. Parents and students
-- reach their own records through the private links and the Worker, as before.
--
-- Only adds, and keeps tutors exactly as they were: the app version before this one keeps working
-- with it. Re-runnable.

create table if not exists public.accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  kind text not null check (kind in ('tutor', 'parent', 'student')),
  created_at timestamptz not null default now()
);

-- Everyone already here is a tutor.
insert into public.accounts (user_id, kind)
select id, 'tutor' from auth.users
on conflict (user_id) do nothing;

-- A new user gets the kind chosen at sign-up (sent as user metadata), or tutor if none was sent:
-- sign-up forms before this one sent none, and every account was a tutor's.
create or replace function private.add_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.accounts (user_id, kind)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'kind' in ('parent', 'student') then new.raw_user_meta_data ->> 'kind' else 'tutor' end
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function private.add_account() from public, anon, authenticated;

drop trigger if exists accounts_on_sign_up on auth.users;
create trigger accounts_on_sign_up
  after insert on auth.users
  for each row execute function private.add_account();

-- A user reads their own kind, and nothing else here. Nobody writes it through the API.
alter table public.accounts enable row level security;
revoke all on public.accounts from anon, authenticated;
grant select on public.accounts to authenticated;
grant select, insert, update, delete on public.accounts to service_role;

drop policy if exists accounts_select_own on public.accounts;
create policy accounts_select_own on public.accounts
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Only a tutor account becomes a tutor. A user with no accounts row (there should be none) is
-- treated as a tutor, as before.
drop policy if exists tutors_insert_own on public.tutors;
create policy tutors_insert_own on public.tutors
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and not exists (
      select 1 from public.accounts a where a.user_id = (select auth.uid()) and a.kind <> 'tutor'
    )
  );

notify pgrst, 'reload schema';
