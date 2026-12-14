-- Add private statistics screenshot. Keep historical multi-image applications intact.
alter table public.dag_portal_requests
 add column statistics_photo text not null default '',
 add constraint dag_requests_statistics_image check (statistics_photo='' or (char_length(statistics_photo)<=140000 and statistics_photo ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}$'));
grant insert(statistics_photo) on public.dag_portal_requests to anon,authenticated;
-- Enforce one hero screenshot on new submissions, while preserving historical rows.
alter table public.dag_portal_requests add constraint dag_requests_single_hero_image check (jsonb_array_length(hero_photos)<=1) not valid;
