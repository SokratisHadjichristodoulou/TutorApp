-- The student pages a student's account has gathered: "Add to my account" on /s/<link>.
--
--   student_links  one row per (account, tutor's student record). `token` is the secret link it
--                  was added with: holding it is the proof the tutor sent it. When the tutor
--                  replaces that link (or archives the student), the old one stops opening the
--                  page, and the row stops counting too: the Worker only lists a row whose token is
--                  still the student's current one.
--
-- The same shape and rules as parent_links. Rows are added only by this site's Worker, after it
-- checks the account is a student's and the link is real. A student reads and removes their own
-- rows, and nothing else here. Tutors never see this table. Deleting the student record (or the
-- account) deletes its rows.
--
-- Only adds: the app version before this one keeps working with it. Re-runnable.

create table if not exists public.student_links (
  account_id uuid not null references auth.users (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  token text not null,
  created_at timestamptz not null default now(),
  primary key (account_id, student_id)
);
create index if not exists student_links_student_idx on public.student_links (student_id);

alter table public.student_links enable row level security;
revoke all on public.student_links from anon, authenticated;
grant select, delete on public.student_links to authenticated;
grant select, insert, update, delete on public.student_links to service_role;

drop policy if exists student_links_select_own on public.student_links;
create policy student_links_select_own on public.student_links
  for select to authenticated
  using (account_id = (select auth.uid()));

drop policy if exists student_links_delete_own on public.student_links;
create policy student_links_delete_own on public.student_links
  for delete to authenticated
  using (account_id = (select auth.uid()));

notify pgrst, 'reload schema';
