-- DAG Esports — SQL 18: photo uploads and storage meter.
-- Run AFTER 17. Safe to re-run. Deletes nothing.

-- ───────────────────────── 1. Public media bucket ─────────────────────────
-- Player photos, achievement photos, opponent logos and match screenshots.
-- Images are compressed in the browser before upload; the 2 MB cap and the
-- type list stop an uncompressed or non-image file from slipping in.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dag-media', 'dag-media', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Anyone can VIEW files through their public URL (public bucket).
-- Only approved management accounts can upload, replace or remove them.
drop policy if exists dag_media_insert on storage.objects;
create policy dag_media_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'dag-media' and (select public.is_approved_admin()));

drop policy if exists dag_media_update on storage.objects;
create policy dag_media_update on storage.objects
  for update to authenticated
  using (bucket_id = 'dag-media' and (select public.is_approved_admin()))
  with check (bucket_id = 'dag-media' and (select public.is_approved_admin()));

drop policy if exists dag_media_delete on storage.objects;
create policy dag_media_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'dag-media' and (select public.is_approved_admin()));

-- ───────────────────────── 2. Storage meter ─────────────────────────
-- Total size per bucket, for the "Storage used" meter in Management.
create or replace function public.storage_usage()
returns table (bucket_id text, total_bytes bigint, file_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select public.is_approved_admin()) then
    raise exception 'Not authorized';
  end if;
  return query
    select o.bucket_id::text, coalesce(sum((o.metadata ->> 'size')::bigint), 0)::bigint, count(*)::bigint
    from storage.objects o
    group by o.bucket_id;
end;
$$;

revoke all on function public.storage_usage() from public, anon;
grant execute on function public.storage_usage() to authenticated;
