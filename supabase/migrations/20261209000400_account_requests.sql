-- Requests sent from a parent's or student's account, and what happens when the tutor accepts one.
--
--   enquiries.account_id    the account a request was sent from, set only by the Worker after it
--                           checks the session. Tutors never read it.
--   enquiries.account_kind  'parent' or 'student': all a tutor learns about that account.
--
-- When the tutor adds such a request as a student (status 'accepted' with a student), the account
-- gets that student's page straight away, as if it had added the link itself: a student's account
-- the student page (student_links), a parent's account the student's parent page (parent_links).
-- Putting the request back as new takes that page off the account again.
--
-- record_enquiry() takes the account too. A request from an account is held to the same limits as
-- before, counted by account as well as by network address, and a tutor's "Spam" blocks the
-- account as well as the address. Its two new arguments have defaults, so the Worker before this
-- one keeps calling it unchanged.
--
-- Only adds: the app version before this one keeps working with it. Re-runnable.

alter table public.enquiries
  add column if not exists account_id uuid references auth.users (id) on delete set null;
alter table public.enquiries
  add column if not exists account_kind text check (account_kind in ('parent', 'student'));
create index if not exists enquiries_account_idx on public.enquiries (account_id, created_at desc)
  where account_id is not null;

-- A tutor sees which kind of account wrote, never which account.
grant select (account_kind) on public.enquiries to authenticated;

-- ---------------------------------------------------------------------------
-- Accepting a request from an account links the new student to that account.
-- ---------------------------------------------------------------------------
create or replace function private.link_accepted_enquiry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student record;
begin
  if new.account_id is null or new.account_kind is null then
    return null;
  end if;

  -- Put back as new, or moved to another student: the page it gave leaves the account.
  if old.status = 'accepted' and old.student_id is not null
     and (new.status is distinct from 'accepted' or new.student_id is distinct from old.student_id) then
    if old.account_kind = 'student' then
      delete from public.student_links l
      where l.account_id = old.account_id and l.student_id = old.student_id;
    else
      delete from public.parent_links l
      where l.account_id = old.account_id
        and l.parent_id = (select s.parent_id from public.students s where s.id = old.student_id);
    end if;
  end if;

  -- Accepted with a student: the account gets that student's page, with its current link, so the
  -- tutor replacing the link later ends this too. At most 10 pages per account, as when adding one.
  if new.status = 'accepted' and new.student_id is not null
     and (old.status is distinct from 'accepted' or old.student_id is distinct from new.student_id) then
    select s.id, s.student_token, s.parent_id, s.archived_at into v_student
    from public.students s
    where s.id = new.student_id and s.tutor_id = new.tutor_id;
    if not found or v_student.archived_at is not null then
      return null;
    end if;

    if new.account_kind = 'student' then
      insert into public.student_links (account_id, student_id, token)
      select new.account_id, v_student.id, v_student.student_token
      where (select count(*) from public.student_links l where l.account_id = new.account_id) < 10
         or exists (select 1 from public.student_links l
                    where l.account_id = new.account_id and l.student_id = v_student.id)
      on conflict (account_id, student_id) do update set token = excluded.token;
    elsif v_student.parent_id is not null then
      insert into public.parent_links (account_id, parent_id, token)
      select new.account_id, p.id, p.portal_token
      from public.parents p
      where p.id = v_student.parent_id and p.tutor_id = new.tutor_id
        and ((select count(*) from public.parent_links l where l.account_id = new.account_id) < 10
          or exists (select 1 from public.parent_links l
                     where l.account_id = new.account_id and l.parent_id = p.id))
      on conflict (account_id, parent_id) do update set token = excluded.token;
    end if;
  end if;
  return null;
end;
$$;

revoke all on function private.link_accepted_enquiry() from public, anon, authenticated;

drop trigger if exists enquiries_link_account on public.enquiries;
create trigger enquiries_link_account
  after update of status, student_id on public.enquiries
  for each row execute function private.link_accepted_enquiry();

-- ---------------------------------------------------------------------------
-- record_enquiry, now with the account a request came from.
-- ---------------------------------------------------------------------------
drop function if exists public.record_enquiry(text, uuid, text, text, text, text, text, text, text);

create or replace function public.record_enquiry(
  p_slug text,
  p_course uuid,
  p_name text,
  p_email text,
  p_phone text,
  p_for text,
  p_student text,
  p_message text,
  p_sender text,
  p_account uuid default null,
  p_account_kind text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tutor uuid;
  v_title text;
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
  v_student text := nullif(btrim(coalesce(p_student, '')), '');
  v_account uuid;
  v_kind text;
begin
  select p.tutor_id into v_tutor
  from public.tutor_profiles p
  where p.slug = p_slug and p.published and p.approved_at is not null;
  if v_tutor is null then
    return 'gone';
  end if;

  -- The account, only when it really is a parent's or student's of that kind.
  select a.user_id, a.kind into v_account, v_kind
  from public.accounts a
  where a.user_id = p_account and a.kind = p_account_kind and a.kind in ('parent', 'student');

  -- One request at a time per sender: two sent at the same moment cannot both slip under a limit.
  perform pg_advisory_xact_lock(hashtext(p_sender));

  -- Someone this tutor marked as spam hears "sent" like everyone else, and nothing is kept.
  if exists (
    select 1 from public.enquiries e
    where e.tutor_id = v_tutor and e.status = 'spam'
      and (e.sender_key = p_sender
        or (v_email is not null and e.email = v_email)
        or (v_account is not null and e.account_id = v_account))
  ) then
    return 'sent';
  end if;

  -- The same message twice (a double tap) is one request.
  if exists (
    select 1 from public.enquiries e
    where e.tutor_id = v_tutor and e.message = p_message
      and (e.sender_key = p_sender or (v_account is not null and e.account_id = v_account))
      and e.created_at > now() - interval '1 day'
  ) then
    return 'sent';
  end if;

  if (select count(*) from public.enquiries e
      where (e.sender_key = p_sender or (v_account is not null and e.account_id = v_account))
        and e.created_at > now() - interval '1 hour') >= 3
    or (select count(*) from public.enquiries e
        where (e.sender_key = p_sender or (v_account is not null and e.account_id = v_account))
          and e.created_at > now() - interval '1 day') >= 10
    or (select count(*) from public.enquiries e
        where e.tutor_id = v_tutor and e.status = 'new'
          and (e.sender_key = p_sender or (v_account is not null and e.account_id = v_account))) >= 2
  then
    return 'limited';
  end if;

  if (select count(*) from public.enquiries e
      where e.tutor_id = v_tutor and e.created_at > now() - interval '1 day') >= 30 then
    return 'busy';
  end if;

  if p_course is not null then
    select c.title into v_title
    from public.tutor_courses c
    where c.id = p_course and c.tutor_id = v_tutor and not c.hidden;
  end if;

  insert into public.enquiries
    (tutor_id, course_id, course_title, from_name, email, phone, for_whom, student_name, message,
     sender_key, account_id, account_kind)
  values (
    v_tutor,
    case when v_title is not null then p_course end,
    v_title,
    btrim(p_name),
    v_email,
    v_phone,
    case when p_for = 'child' then 'child' else 'me' end,
    case when p_for = 'child' then v_student end,
    btrim(p_message),
    p_sender,
    v_account,
    v_kind
  );
  return 'sent';
end;
$$;

revoke all on function public.record_enquiry(text, uuid, text, text, text, text, text, text, text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.record_enquiry(text, uuid, text, text, text, text, text, text, text, uuid, text)
  to service_role;

notify pgrst, 'reload schema';
