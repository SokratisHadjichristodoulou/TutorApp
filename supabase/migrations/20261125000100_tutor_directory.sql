-- The tutor directory: a public profile and courses a tutor chooses to publish, a search over
-- them, and requests from visitors.
--
--   tutor_profiles   one row per tutor who has started a profile. Nothing in it is public until
--                    the tutor publishes it (`published`) and the site owner has approved the
--                    tutor once (`approved_at`). Unpublishing hides all of it at once.
--   tutor_courses    the courses on a profile ("GCSE Maths", "French conversation for adults").
--   enquiries        a request a visitor sent from a tutor's page. Private to that tutor.
--
-- Who can do what through the Supabase API:
--   a signed-in tutor  reads and writes their own profile, courses and requests, like every
--                      other table. They cannot approve themselves (no write on `approved_at`),
--                      and cannot create a request.
--   anon               still no table at all. Two functions are open to everyone and return only
--                      listed profiles, with the public columns written out inside them:
--                      find_tutors() and tutor_page().
--   the Worker         records a request with record_enquiry(), after its own checks. That
--                      function holds the limits per sender and per tutor.
--
-- A tutor's students, parents, lessons, materials and money are never read here.
-- Only adds: the app version before this one keeps working with it. Re-runnable.

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Lower case and without accents: how text is compared in the search ("Français" finds "francais").
create or replace function private.fold(value text)
returns text
language sql
stable
set search_path = ''
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, lower(coalesce(value, '')));
$$;

-- ---------------------------------------------------------------------------
-- tutor_profiles
-- ---------------------------------------------------------------------------
create table if not exists public.tutor_profiles (
  tutor_id uuid primary key references public.tutors (user_id) on delete cascade,
  -- The end of the public address: /t/<slug>.
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40),
  -- The name shown in public. It can differ from the account name.
  display_name text not null check (char_length(display_name) between 1 and 80),
  headline text check (headline is null or char_length(headline) <= 120),
  about text check (about is null or char_length(about) <= 2000),
  -- A file in the public "profile-photos" bucket. Written only by the Worker.
  photo_key text unique check (photo_key is null or photo_key ~ '^[0-9a-f-]{36}\.jpg$'),
  languages text[] not null default '{}'
    check (cardinality(languages) <= 8 and char_length(array_to_string(languages, ',')) <= 300),
  online boolean not null default true,
  in_person boolean not null default false,
  -- Where in-person lessons happen. Only shown with in_person.
  city text check (city is null or char_length(city) <= 80),
  show_timezone boolean not null default true,
  -- The tutor's switch. published_at follows it (trigger).
  published boolean not null default false,
  published_at timestamptz,
  -- Set once by the site owner (scripts/supabase-admin.mjs approve <slug>). A profile is listed
  -- only when it is published and approved.
  approved_at timestamptz,
  -- What the search reads, kept by a trigger from this row and its courses.
  search_text text not null default '',
  search tsvector not null default ''::tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tutor_profiles_search_idx on public.tutor_profiles using gin (search);
create index if not exists tutor_profiles_listed_idx on public.tutor_profiles (published_at desc)
  where published and approved_at is not null;

-- ---------------------------------------------------------------------------
-- tutor_courses
-- ---------------------------------------------------------------------------
create table if not exists public.tutor_courses (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutor_profiles (tutor_id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  subject text not null check (char_length(subject) between 1 and 60),
  level text check (level is null or char_length(level) <= 60),
  format text not null default 'one_to_one' check (format in ('one_to_one', 'group', 'either')),
  minutes integer check (minutes between 10 and 480),
  -- The price of one lesson, in the tutor's currency. Null: not stated.
  price_cents integer check (price_cents >= 0),
  description text check (description is null or char_length(description) <= 600),
  position integer not null default 0,
  -- Kept by the tutor but left off the public page.
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tutor_courses_tutor_idx on public.tutor_courses (tutor_id, position);

-- ---------------------------------------------------------------------------
-- enquiries: requests from visitors
-- ---------------------------------------------------------------------------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutors (user_id) on delete cascade,
  course_id uuid references public.tutor_courses (id) on delete set null,
  -- The course's title when the request was sent, kept if the course is later removed.
  course_title text,
  from_name text not null check (char_length(from_name) between 1 and 80),
  email text check (email is null or char_length(email) between 3 and 160),
  phone text check (phone is null or char_length(phone) between 6 and 32),
  -- Who the lessons are for: the person writing, or their child.
  for_whom text not null default 'me' check (for_whom in ('me', 'child')),
  student_name text check (student_name is null or char_length(student_name) between 1 and 80),
  message text not null check (char_length(message) between 1 and 1500),
  status text not null default 'new' check (status in ('new', 'accepted', 'declined', 'spam')),
  -- A keyed hash of the sender's network address, made by the Worker. Never the address itself.
  -- Used for the limits and for "Spam"; the tutor cannot read it.
  sender_key text not null check (char_length(sender_key) between 16 and 64),
  -- The student this request became.
  student_id uuid,
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  check (email is not null or phone is not null)
);
create index if not exists enquiries_tutor_idx on public.enquiries (tutor_id, created_at desc);
create index if not exists enquiries_sender_idx on public.enquiries (sender_key, created_at desc);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'enquiries_student_fkey') then
    -- A deleted student leaves the request, without the link.
    alter table public.enquiries
      add constraint enquiries_student_fkey
      foreign key (student_id, tutor_id) references public.students (id, tutor_id)
      on delete set null (student_id);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Keeps published_at, updated_at and the two search columns. Course titles and subjects weigh
-- most, then levels, the name, languages and city, then the headline, then the longer texts.
create or replace function private.tutor_profiles_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  titles text;
  levels text;
  details text;
  facts text;
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  if not new.published then
    new.published_at := null;
  elsif tg_op = 'INSERT' or not old.published or new.published_at is null then
    new.published_at := now();
  else
    new.published_at := old.published_at;
  end if;

  select
    coalesce(string_agg(c.title || ' ' || c.subject, ' '), ''),
    coalesce(string_agg(coalesce(c.level, ''), ' '), ''),
    coalesce(string_agg(coalesce(c.description, ''), ' '), '')
  into titles, levels, details
  from public.tutor_courses c
  where c.tutor_id = new.tutor_id and not c.hidden;

  facts := concat_ws(
    ' ', levels, new.display_name, array_to_string(new.languages, ' '),
    case when new.in_person then new.city end
  );
  new.search_text := private.fold(concat_ws(' ', titles, facts, new.headline));
  new.search :=
    setweight(to_tsvector('simple', private.fold(titles)), 'A')
    || setweight(to_tsvector('simple', private.fold(facts)), 'B')
    || setweight(to_tsvector('simple', private.fold(new.headline)), 'C')
    || setweight(to_tsvector('simple', private.fold(concat_ws(' ', new.about, details))), 'D');
  return new;
end;
$$;

drop trigger if exists tutor_profiles_before_write on public.tutor_profiles;
create trigger tutor_profiles_before_write
  before insert or update on public.tutor_profiles
  for each row execute function private.tutor_profiles_before_write();

create or replace function private.tutor_courses_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  elsif (select count(*) from public.tutor_courses c where c.tutor_id = new.tutor_id) >= 30 then
    raise exception 'A profile can list up to 30 courses.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists tutor_courses_before_write on public.tutor_courses;
create trigger tutor_courses_before_write
  before insert or update on public.tutor_courses
  for each row execute function private.tutor_courses_before_write();

-- A change to a course touches its profile, which rebuilds the profile's search columns.
create or replace function private.tutor_courses_after_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' then
    update public.tutor_profiles set updated_at = now() where tutor_id = old.tutor_id;
  end if;
  if tg_op <> 'DELETE' and (tg_op = 'INSERT' or new.tutor_id <> old.tutor_id) then
    update public.tutor_profiles set updated_at = now() where tutor_id = new.tutor_id;
  end if;
  return null;
end;
$$;

drop trigger if exists tutor_courses_after_write on public.tutor_courses;
create trigger tutor_courses_after_write
  after insert or update or delete on public.tutor_courses
  for each row execute function private.tutor_courses_after_write();

-- answered_at follows the status, so the clean-up below can trust it.
create or replace function private.enquiries_before_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.answered_at := case when new.status = 'new' then null else now() end;
  else
    new.answered_at := old.answered_at;
  end if;
  return new;
end;
$$;

drop trigger if exists enquiries_before_update on public.enquiries;
create trigger enquiries_before_update
  before update on public.enquiries
  for each row execute function private.enquiries_before_update();

-- ---------------------------------------------------------------------------
-- Row level security and grants
-- ---------------------------------------------------------------------------
alter table public.tutor_profiles enable row level security;
alter table public.tutor_courses enable row level security;
alter table public.enquiries enable row level security;

revoke all on public.tutor_profiles, public.tutor_courses, public.enquiries from anon;
revoke all on public.tutor_profiles, public.tutor_courses, public.enquiries from authenticated;
grant select, insert, update, delete on public.tutor_profiles, public.tutor_courses, public.enquiries to service_role;

-- A tutor writes only the columns that are theirs to decide: never the approval, the photo (the
-- Worker checks the file first) or the search columns.
grant select, delete on public.tutor_profiles to authenticated;
grant insert (tutor_id, slug, display_name, headline, about, languages, online, in_person, city, show_timezone, published)
  on public.tutor_profiles to authenticated;
grant update (slug, display_name, headline, about, languages, online, in_person, city, show_timezone, published)
  on public.tutor_profiles to authenticated;

grant select, delete on public.tutor_courses to authenticated;
grant insert (tutor_id, title, subject, level, format, minutes, price_cents, description, position, hidden)
  on public.tutor_courses to authenticated;
grant update (title, subject, level, format, minutes, price_cents, description, position, hidden)
  on public.tutor_courses to authenticated;

-- Requests: read (without the sender's key), answer, link to a student, delete. Never create.
grant select (id, tutor_id, course_id, course_title, from_name, email, phone, for_whom, student_name, message, status, student_id, created_at, answered_at)
  on public.enquiries to authenticated;
grant update (status, student_id) on public.enquiries to authenticated;
grant delete on public.enquiries to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['tutor_profiles', 'tutor_courses', 'enquiries'] loop
    execute format('drop policy if exists %I on public.%I', t || '_own', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (tutor_id = (select auth.uid())) with check (tutor_id = (select auth.uid()))',
      t || '_own', t
    );
  end loop;
end $$;

revoke all on function private.fold(text) from public, anon, authenticated;
revoke all on function private.tutor_profiles_before_write() from public, anon, authenticated;
revoke all on function private.tutor_courses_before_write() from public, anon, authenticated;
revoke all on function private.tutor_courses_after_write() from public, anon, authenticated;
revoke all on function private.enquiries_before_update() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- What everyone may read. The public columns are written out here, and nowhere else.
-- ---------------------------------------------------------------------------

-- One listed profile as the public sees it. p_all: with every visible course and the long texts
-- (the tutor's page); without: for a row of search results. p_match marks the courses the search
-- words found.
create or replace function private.public_profile(p public.tutor_profiles, p_all boolean, p_match tsquery)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'slug', p.slug,
    'name', p.display_name,
    'headline', p.headline,
    'about', case when p_all then p.about end,
    'photo', p.photo_key,
    'languages', to_jsonb(p.languages),
    'online', p.online,
    'in_person', p.in_person,
    'city', case when p.in_person then p.city end,
    'currency', t.currency,
    'timezone', case when p.show_timezone and p.online then t.timezone end,
    'courses', (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'id', c.id,
          'title', c.title,
          'subject', c.subject,
          'level', c.level,
          'format', c.format,
          'minutes', c.minutes,
          'price_cents', c.price_cents,
          'description', case when p_all then c.description end,
          'match', p_match is not null
            and to_tsvector('simple', private.fold(concat_ws(' ', c.title, c.subject, c.level))) @@ p_match
        )
        order by c.position, c.created_at
      ), '[]'::jsonb)
      from public.tutor_courses c
      where c.tutor_id = p.tutor_id and not c.hidden
    )
  )
  from public.tutors t
  where t.user_id = p.tutor_id;
$$;

revoke all on function private.public_profile(public.tutor_profiles, boolean, tsquery) from public, anon, authenticated;

-- The search.
--   p_terms      the words looked for. Each entry is one word with its other spellings, joined
--                by "|" ("maths|math|mathematics"). Every word is matched from its start.
--   p_online, p_in_person, p_city, p_language   filters; false or empty means "any".
--   p_offset     for the next page; a page is 20 tutors.
-- Tutors with every word come first, then those with some, then near misses (typing mistakes).
-- With no words it lists the most recently published, and the most common subjects.
create or replace function public.find_tutors(
  p_terms text[] default '{}',
  p_online boolean default false,
  p_in_person boolean default false,
  p_city text default '',
  p_language text default '',
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_page constant integer := 20;
  v_every tsquery;
  v_any tsquery;
  v_words text[];
  v_searching boolean;
  v_city text := private.fold(btrim(left(coalesce(p_city, ''), 80)));
  v_language text := lower(btrim(left(coalesce(p_language, ''), 40)));
  v_skip integer := least(greatest(coalesce(p_offset, 0), 0), 2000);
  v_tutors jsonb;
  v_subjects jsonb := '[]'::jsonb;
  v_more boolean;
begin
  -- Each spelling goes in as a quoted word, so nothing typed can change the shape of the query.
  select
    to_tsquery('simple', string_agg('(' || g.spellings || ')', ' & ')),
    to_tsquery('simple', string_agg('(' || g.spellings || ')', ' | ')),
    array_agg(g.first_spelling)
  into v_every, v_any, v_words
  from (
    select
      (
        select string_agg('''' || w.word || ''':*', ' | ')
        from (
          select btrim(replace(replace(private.fold(left(a.spelling, 40)), '''', ' '), '\', ' ')) as word
          from unnest(string_to_array(t.term, '|')) with ordinality as a(spelling, n)
          where a.n <= 6
        ) w
        where w.word <> ''
      ) as spellings,
      private.fold(btrim(left(split_part(t.term, '|', 1), 40))) as first_spelling
    from unnest(coalesce(p_terms, '{}')) with ordinality as t(term, i)
    where t.i <= 6
  ) g
  where g.spellings is not null;

  v_searching := v_any is not null and numnode(v_any) > 0;

  select coalesce(jsonb_agg(r.tutor order by r.place), '[]'::jsonb)
  into v_tutors
  from (
    select
      private.public_profile(p, false, case when v_searching then v_any end) as tutor,
      row_number() over (
        order by
          case
            when not v_searching then 0
            when p.search @@ v_every then 2
            when p.search @@ v_any then 1
            else 0
          end desc,
          case when v_searching then ts_rank(p.search, v_any) else 0 end desc,
          p.published_at desc,
          p.tutor_id
      ) as place
    from public.tutor_profiles p
    where p.published
      and p.approved_at is not null
      and (not coalesce(p_online, false) or p.online)
      and (not coalesce(p_in_person, false) or p.in_person)
      and (v_city = '' or (p.in_person and position(v_city in private.fold(p.city)) > 0))
      and (v_language = '' or exists (select 1 from unnest(p.languages) l where lower(l) = v_language))
      and (
        not v_searching
        or p.search @@ v_any
        -- A near miss on any one word: "phisics" still finds physics. These rank last.
        or exists (
          select 1 from unnest(v_words) w
          where char_length(w) >= 4 and extensions.word_similarity(w, p.search_text) >= 0.45
        )
      )
    order by place
    limit v_page + 1 offset v_skip
  ) r;

  v_more := jsonb_array_length(v_tutors) > v_page;
  if v_more then
    v_tutors := v_tutors - v_page;
  end if;

  if not v_searching and v_skip = 0 then
    select coalesce(jsonb_agg(s.subject order by s.tutors desc, s.subject), '[]'::jsonb)
    into v_subjects
    from (
      select min(c.subject) as subject, count(distinct c.tutor_id) as tutors
      from public.tutor_courses c
      join public.tutor_profiles p on p.tutor_id = c.tutor_id
      where p.published and p.approved_at is not null and not c.hidden
      group by private.fold(c.subject)
      order by count(distinct c.tutor_id) desc, min(c.subject)
      limit 12
    ) s;
  end if;

  return jsonb_build_object('tutors', v_tutors, 'more', v_more, 'subjects', v_subjects);
end;
$$;

-- One tutor's public page, or null when there is no listed profile at that address.
create or replace function public.tutor_page(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select private.public_profile(p, true, null)
  from public.tutor_profiles p
  where p.slug = p_slug and p.published and p.approved_at is not null;
$$;

revoke all on function public.find_tutors(text[], boolean, boolean, text, text, integer) from public;
revoke all on function public.tutor_page(text) from public;
grant execute on function public.find_tutors(text[], boolean, boolean, text, text, integer) to anon, authenticated, service_role;
grant execute on function public.tutor_page(text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Recording a request. Called only by the Worker (service role), which has already checked the
-- form. The limits live here so that they hold however many copies of the Worker are running.
-- Returns: 'sent', 'limited' (this sender has sent enough for now), 'busy' (this tutor has had
-- enough for today) or 'gone' (no listed profile at that address).
-- ---------------------------------------------------------------------------
create or replace function public.record_enquiry(
  p_slug text,
  p_course uuid,
  p_name text,
  p_email text,
  p_phone text,
  p_for text,
  p_student text,
  p_message text,
  p_sender text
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
begin
  select p.tutor_id into v_tutor
  from public.tutor_profiles p
  where p.slug = p_slug and p.published and p.approved_at is not null;
  if v_tutor is null then
    return 'gone';
  end if;

  -- One request at a time per sender: two sent at the same moment cannot both slip under a limit.
  perform pg_advisory_xact_lock(hashtext(p_sender));

  -- Someone this tutor marked as spam hears "sent" like everyone else, and nothing is kept.
  if exists (
    select 1 from public.enquiries e
    where e.tutor_id = v_tutor and e.status = 'spam'
      and (e.sender_key = p_sender or (v_email is not null and e.email = v_email))
  ) then
    return 'sent';
  end if;

  -- The same message twice (a double tap) is one request.
  if exists (
    select 1 from public.enquiries e
    where e.tutor_id = v_tutor and e.sender_key = p_sender and e.message = p_message
      and e.created_at > now() - interval '1 day'
  ) then
    return 'sent';
  end if;

  if (select count(*) from public.enquiries e
      where e.sender_key = p_sender and e.created_at > now() - interval '1 hour') >= 3
    or (select count(*) from public.enquiries e
        where e.sender_key = p_sender and e.created_at > now() - interval '1 day') >= 10
    or (select count(*) from public.enquiries e
        where e.tutor_id = v_tutor and e.sender_key = p_sender and e.status = 'new') >= 2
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
    (tutor_id, course_id, course_title, from_name, email, phone, for_whom, student_name, message, sender_key)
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
    p_sender
  );
  return 'sent';
end;
$$;

revoke all on function public.record_enquiry(text, uuid, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_enquiry(text, uuid, text, text, text, text, text, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- Profile photos: a public bucket. The browser shrinks the picture and the Worker signs the
-- upload after checking the tutor's session, so no storage policies are needed (a public bucket
-- serves a file to anyone who has its address; nobody can list it). File names are random.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', true, 2097152, array['image/jpeg']) -- 2 MB
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Requests are not kept for ever: declined ones go after 90 days, spam after 180 (it is what
-- keeps that sender blocked until then).
-- ---------------------------------------------------------------------------
create extension if not exists pg_cron;
select cron.schedule(
  'clear-old-enquiries',
  '23 3 * * *',
  $$delete from public.enquiries
    where (status = 'declined' and answered_at < now() - interval '90 days')
       or (status = 'spam' and answered_at < now() - interval '180 days')$$
);

-- The API learns about the new tables and functions straight away.
notify pgrst, 'reload schema';
