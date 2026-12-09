-- The parent pages a parent's account has gathered: "Add to my account" on /p/<link>.
--
--   parent_links   one row per (account, tutor's parent record). `token` is the secret link it
--                  was added with: holding it is the proof the tutor sent it. When the tutor
--                  replaces that link, the old one stops opening the page, and the row stops
--                  counting too (the Worker only reads a row whose token is still the parent's
--                  current one), so a leaked link that someone added gives them nothing after the
--                  tutor replaces it.
--
-- Rows are added only by this site's Worker, after it checks the account is a parent's and the
-- link is real. A parent reads and removes their own rows, and nothing else here. Tutors never see
-- this table. Deleting the parent record (or the account) deletes its rows.
--
-- Only adds: the app version before this one keeps working with it. Re-runnable.

create table if not exists public.parent_links (
  account_id uuid not null references auth.users (id) on delete cascade,
  parent_id uuid not null references public.parents (id) on delete cascade,
  token text not null,
  created_at timestamptz not null default now(),
  primary key (account_id, parent_id)
);
create index if not exists parent_links_parent_idx on public.parent_links (parent_id);

alter table public.parent_links enable row level security;
revoke all on public.parent_links from anon, authenticated;
grant select, delete on public.parent_links to authenticated;
grant select, insert, update, delete on public.parent_links to service_role;

drop policy if exists parent_links_select_own on public.parent_links;
create policy parent_links_select_own on public.parent_links
  for select to authenticated
  using (account_id = (select auth.uid()));

drop policy if exists parent_links_delete_own on public.parent_links;
create policy parent_links_delete_own on public.parent_links
  for delete to authenticated
  using (account_id = (select auth.uid()));

notify pgrst, 'reload schema';
