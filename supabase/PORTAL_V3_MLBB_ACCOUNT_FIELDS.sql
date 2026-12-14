-- Preserve older applications and image data. New form requires both account IDs.
alter table public.dag_portal_requests
 add column mlbb_id text,
 add column server_id text,
 add constraint dag_requests_mlbb_ids check (
 (mlbb_id is null and server_id is null) or
 (mlbb_id is not null and server_id is not null and mlbb_id ~ '^[0-9]+$' and server_id ~ '^[0-9]+$' and octet_length(mlbb_id)+octet_length(server_id)<=8192)
 );
grant insert(mlbb_id,server_id) on public.dag_portal_requests to anon,authenticated;
-- Existing owner-only SELECT policies remain unchanged.
