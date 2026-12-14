-- Add new fields without discarding legacy email or existing requests.
alter table public.dag_portal_requests
 add column real_name text,
 add column phone text,
 add column birth_date date,
 add column highest_stars text not null default '',
 add column favourite_heroes text not null default '',
 add column profile_photo text not null default '',
 add column hero_photos jsonb not null default '[]'::jsonb,
 add column guardian_consent boolean not null default false,
 alter column email drop not null,
 drop constraint dag_portal_requests_details_check,
 drop constraint dag_portal_requests_display_name_check,
 add constraint dag_requests_name_present check (btrim(display_name)<>''),
 add constraint dag_requests_contact check (email is not null or (real_name is not null and btrim(real_name)<>'' and phone is not null and phone ~ '^[+0-9[:space:]().-]+$' and phone ~ '[0-9]' and birth_date is not null and birth_date<=current_date)),
 add constraint dag_requests_guardian_permission check (birth_date is null or birth_date <= (current_date - interval '18 years')::date or guardian_consent),
 add constraint dag_requests_highest_stars check (highest_stars='' or highest_stars ~ '^[0-9]+$'),
 add constraint dag_requests_profile_image check (profile_photo='' or (char_length(profile_photo)<=140000 and profile_photo ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}$')),
 add constraint dag_requests_hero_images check (jsonb_typeof(hero_photos)='array' and jsonb_array_length(hero_photos)<=3 and octet_length(hero_photos::text)<=420020 and not jsonb_path_exists(hero_photos,'$[*] ? (@.type() != "string")') and not jsonb_path_exists(hero_photos,'$[*] ? (!(@ like_regex "^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]*={0,2}$"))')),
 add constraint dag_requests_payload_budget check (octet_length(display_name)+octet_length(coalesce(real_name,''))+octet_length(coalesce(phone,''))+octet_length(highest_stars)+octet_length(favourite_heroes)+octet_length(details)<=262144);
grant insert(real_name,phone,birth_date,highest_stars,favourite_heroes,profile_photo,hero_photos,guardian_consent) on public.dag_portal_requests to anon,authenticated;
-- Existing owner-only SELECT policy remains unchanged. Photos are stored in this private row, not public storage.
