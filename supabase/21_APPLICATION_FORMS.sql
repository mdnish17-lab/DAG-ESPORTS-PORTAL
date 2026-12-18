-- 21: Player form redesign + Manager / Coach applications.
-- Additive only: existing recruitment rows and the current form keep working.

-- 1. Allow the two new application kinds.
alter table public.dag_portal_requests drop constraint if exists dag_portal_requests_kind_check;
alter table public.dag_portal_requests add constraint dag_portal_requests_kind_check
  check (kind in ('recruitment', 'manager', 'coach'));

-- Player-only rules now apply to player applications only.
alter table public.dag_portal_requests drop constraint if exists dag_portal_requests_check;
alter table public.dag_portal_requests add constraint dag_portal_requests_check check (
  kind <> 'recruitment' or (
    team is not null
    and team = any (array['DAG Esports','DAG Inferyx','DAG Ascend','DAG Junior','DAG Bornexy','DAG Ladies','DAG Montrix','DAG Valkyrie','Any team'])
    and player_role is not null
    and player_role = any (array['Jungler','Midlaner','Roamer','Goldlaner','Explaner','Flex'])
    and player_rank is not null
    and char_length(btrim(player_rank)) between 2 and 60
  )
);
-- Coaches choose a preferred team too; it must be a real DAG team.
alter table public.dag_portal_requests drop constraint if exists dag_requests_team_valid;
alter table public.dag_portal_requests add constraint dag_requests_team_valid check (
  team is null or team = any (array['DAG Esports','DAG Inferyx','DAG Ascend','DAG Junior','DAG Bornexy','DAG Ladies','DAG Montrix','DAG Valkyrie','Any team'])
);

-- 2. New fields.
alter table public.dag_portal_requests
  add column if not exists gender text,
  add column if not exists country text,
  add column if not exists state text,
  add column if not exists town text,
  add column if not exists discord text,
  add column if not exists facebook text,
  add column if not exists instagram text,
  add column if not exists tiktok text,
  add column if not exists threads text,
  add column if not exists occupation text,
  add column if not exists occupation_detail text,
  add column if not exists available_days text[] not null default '{}',
  add column if not exists available_times text[] not null default '{}',
  add column if not exists achievements text not null default '',
  add column if not exists staff jsonb not null default '{}'::jsonb,
  add column if not exists staff_photos jsonb not null default '{}'::jsonb,
  add column if not exists resume_path text;

alter table public.dag_portal_requests drop constraint if exists dag_requests_gender;
alter table public.dag_portal_requests add constraint dag_requests_gender check (gender is null or gender in ('Male','Female'));
alter table public.dag_portal_requests drop constraint if exists dag_requests_country;
alter table public.dag_portal_requests add constraint dag_requests_country check (country is null or country in ('Malaysia','Indonesia','Singapore','Philippines'));
alter table public.dag_portal_requests drop constraint if exists dag_requests_occupation;
alter table public.dag_portal_requests add constraint dag_requests_occupation check (occupation is null or occupation in ('Student','Working','Neither'));
alter table public.dag_portal_requests drop constraint if exists dag_requests_new_text_budget;
alter table public.dag_portal_requests add constraint dag_requests_new_text_budget check (
  octet_length(coalesce(state,'') || coalesce(town,'') || coalesce(discord,'') || coalesce(facebook,'') || coalesce(instagram,'')
    || coalesce(tiktok,'') || coalesce(threads,'') || coalesce(occupation_detail,'') || achievements) <= 16384
  and octet_length(staff::text) <= 32768
  and jsonb_typeof(staff) = 'object'
  and cardinality(available_days) <= 7 and cardinality(available_times) <= 4
);
-- Extra staff screenshots (achievements, certificates): compressed JPEGs only.
alter table public.dag_portal_requests drop constraint if exists dag_requests_staff_photos;
alter table public.dag_portal_requests add constraint dag_requests_staff_photos check (
  jsonb_typeof(staff_photos) = 'object'
  and octet_length(staff_photos::text) <= 290000
  and not jsonb_path_exists(staff_photos, '$.*?(!(@ like_regex "^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}$"))')
);
alter table public.dag_portal_requests drop constraint if exists dag_requests_resume_path;
alter table public.dag_portal_requests add constraint dag_requests_resume_path check (
  resume_path is null or resume_path ~ '^resumes/[0-9a-f-]{36}\.pdf$'
);

-- 3. Anyone may submit any of the three kinds (still pending + consent only).
drop policy if exists dag_requests_submit on public.dag_portal_requests;
create policy dag_requests_submit on public.dag_portal_requests for insert to anon, authenticated
  with check (kind in ('recruitment','manager','coach') and status = 'pending' and consent);

-- 4. Private bucket for resumes (PDF, 2 MB). Uploads use one-time signed
--    upload links made on the server; only the owner can read or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('application-files', 'application-files', false, 2097152, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 2097152, allowed_mime_types = array['application/pdf'];

drop policy if exists dag_application_files_read on storage.objects;
create policy dag_application_files_read on storage.objects for select to authenticated
  using (bucket_id = 'application-files' and (select is_approved_admin()) and (select my_management_role()) = 'owner');
drop policy if exists dag_application_files_delete on storage.objects;
create policy dag_application_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'application-files' and (select is_approved_admin()) and (select my_management_role()) = 'owner');
