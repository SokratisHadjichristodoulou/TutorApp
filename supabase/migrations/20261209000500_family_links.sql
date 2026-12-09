-- A student's parents: the student invites a parent by email, the parent accepts.
--
--   family_links   one row per (student account, parent's email). The student makes it by inviting
--                  that address; `token` is the secret in the invite they send from their own email
--                  or WhatsApp. Only a parent's account with that same email can accept it, and
--                  then `parent_account` is set. Until then the parent sees nothing through it.
--
-- An accepted link lets the parent see the child's lessons from every tutor the child's account
-- holds a page of: when, with whom, what they cost and whether they are paid. Never the child's
-- materials, and never anything the child has not added to their own account. Either of them can
-- remove the link; deleting either account removes it too.
--
-- Rows are read and written only by this site's Worker, which checks the session (the student's
-- to invite or remove, the parent's to accept, with a matching email). Nobody reads this table
-- through the API. Only adds: the app version before this one keeps working with it. Re-runnable.

create table if not exists public.family_links (
  id uuid primary key default gen_random_uuid(),
  student_account uuid not null references auth.users (id) on delete cascade,
  -- The student's name when they invited, for the parent's accept screen.
  student_name text not null default '' check (char_length(student_name) <= 80),
  -- Kept in lower case, so one address is one row.
  parent_email text not null check (parent_email = lower(parent_email) and char_length(parent_email) between 3 and 254),
  token text not null unique check (char_length(token) between 20 and 64),
  parent_account uuid references auth.users (id) on delete cascade,
  parent_name text check (parent_name is null or char_length(parent_name) <= 80),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  unique (student_account, parent_email),
  check ((parent_account is null) = (accepted_at is null))
);
create index if not exists family_links_parent_idx on public.family_links (parent_account)
  where parent_account is not null;
create index if not exists family_links_email_idx on public.family_links (parent_email)
  where parent_account is null;

alter table public.family_links enable row level security;
revoke all on public.family_links from anon, authenticated;
grant select, insert, update, delete on public.family_links to service_role;

notify pgrst, 'reload schema';
