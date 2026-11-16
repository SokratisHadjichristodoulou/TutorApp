-- Monthly billing. A student is billed either per lesson (as before) or a fixed fee per month.
-- A monthly student's lessons are not charged one by one, but the tutor can still tick
-- "Charge for this lesson" on any of them (an extra lesson, say).
--
-- The monthly fee is an ordinary charge in public.transactions with `period` set to the first
-- day of the month it covers. private.bill_monthly_fees() adds it once per month, in the tutor's
-- time zone; pg_cron runs it every hour, and the app calls it straight away when a tutor puts a
-- student on a monthly plan. `billed_through` remembers the last month billed, so a fee the
-- tutor deletes is not added again.
-- Re-runnable.

alter table public.students
  add column if not exists billing text not null default 'lesson',
  add column if not exists monthly_cents integer,
  add column if not exists billed_through date;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'students_billing_check') then
    alter table public.students
      add constraint students_billing_check check (billing in ('lesson', 'month'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'students_monthly_cents_check') then
    alter table public.students
      add constraint students_monthly_cents_check check (monthly_cents is null or monthly_cents >= 0);
  end if;
end $$;

alter table public.transactions add column if not exists period date;

-- One monthly fee per student per month. Ordinary charges and payments have no period.
create unique index if not exists transactions_student_period_key
  on public.transactions (student_id, period);

-- ---------------------------------------------------------------------------
-- Adds this month's fee for every monthly student who has not been billed for it yet.
-- p_tutor limits it to one tutor. Returns how many fees were added.
-- ---------------------------------------------------------------------------
create or replace function private.bill_monthly_fees(p_tutor uuid default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  added integer := 0;
  r record;
begin
  for r in
    select s.id, s.tutor_id, s.monthly_cents, m.this_month
    from public.students s
    join public.tutors t on t.user_id = s.tutor_id
    cross join lateral (
      select date_trunc('month', now() at time zone t.timezone)::date as this_month
    ) m
    where s.billing = 'month'
      and coalesce(s.monthly_cents, 0) > 0
      and s.archived_at is null
      and (p_tutor is null or s.tutor_id = p_tutor)
      and (s.billed_through is null or s.billed_through < m.this_month)
    for update of s
  loop
    insert into public.transactions (tutor_id, student_id, kind, amount_cents, occurred_on, note, period)
    values (r.tutor_id, r.id, 'charge', r.monthly_cents, r.this_month, 'Monthly fee', r.this_month)
    on conflict (student_id, period) do nothing;
    if found then
      added := added + 1;
    end if;
    update public.students set billed_through = r.this_month where id = r.id;
  end loop;
  return added;
end;
$$;

revoke all on function private.bill_monthly_fees(uuid) from public, anon, authenticated;

-- The signed-in tutor's own monthly fees, called by the app right after a plan is set.
create or replace function public.bill_my_monthly_fees()
returns integer
language sql
security definer
set search_path = ''
as $$
  select case when auth.uid() is null then 0 else private.bill_monthly_fees(auth.uid()) end;
$$;

revoke all on function public.bill_my_monthly_fees() from public, anon;
grant execute on function public.bill_my_monthly_fees() to authenticated;

-- Every hour, so the new month starts on time in every time zone.
create extension if not exists pg_cron;
select cron.schedule('bill-monthly-fees', '7 * * * *', $$select private.bill_monthly_fees()$$);
