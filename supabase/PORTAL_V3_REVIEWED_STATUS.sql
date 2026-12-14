-- Add a distinct Reviewed status, preserving existing statuses and rows.
alter table public.dag_portal_requests
 drop constraint dag_portal_requests_status_check,
 add constraint dag_portal_requests_status_check check (status in ('pending','reviewing','reviewed','accepted','declined','archived'));
-- Existing owner-only update and delete policies remain unchanged.
