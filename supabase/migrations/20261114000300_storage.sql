-- Private bucket for materials (worksheets, homework photos).
--
-- No storage policies are created on purpose: browsers never talk to storage
-- with a user's own rights. The server checks who is asking, then hands out a
-- short-lived signed URL (upload or download) made with the service role.
-- Re-runnable.

insert into storage.buckets (id, name, public, file_size_limit)
values ('materials', 'materials', false, 26214400) -- 25 MB per file
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit;
