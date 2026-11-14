-- A number parents can message the tutor on, shown in the "Questions" block of the parent page.
alter table public.tutors add column if not exists phone text;
