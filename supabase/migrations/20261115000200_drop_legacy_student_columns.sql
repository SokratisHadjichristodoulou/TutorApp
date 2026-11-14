-- Removes the columns that 20261115000100 moved to public.parents.
-- Run it only after the app version that uses public.parents is live. Re-runnable.

alter table public.students drop column if exists parent_name;
alter table public.students drop column if exists parent_email;
alter table public.students drop column if exists parent_phone;
alter table public.students drop column if exists portal_token;
