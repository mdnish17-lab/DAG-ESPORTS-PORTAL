-- DAG Portal v3: additive tables; existing team and management tables are untouched.
create table public.dag_portal_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind='recruitment'),
  display_name text not null check (char_length(btrim(display_name)) between 2 and 80),
  email text not null check (char_length(email) between 5 and 254 and email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
  team text,
  player_role text,
  player_rank text,
  details text not null check (char_length(btrim(details)) between 10 and 1200),
  consent boolean not null check (consent),
  status text not null default 'pending' check (status in ('pending','reviewing','accepted','declined','archived')),
  check (kind='recruitment' and team is not null and team in ('DAG Esports','DAG Inferyx','DAG Ascend','DAG Junior','DAG Bornexy','DAG Ladies','DAG Montrix','DAG Valkyrie','Any team') and player_role is not null and player_role in ('Jungler','Midlaner','Roamer','Goldlaner','Explaner','Flex') and player_rank is not null and char_length(btrim(player_rank)) between 2 and 60)
);
create index dag_portal_requests_status_idx on public.dag_portal_requests(status,created_at desc);
alter table public.dag_portal_requests enable row level security;
revoke all on public.dag_portal_requests from public, anon, authenticated;
grant insert(kind,display_name,email,team,player_role,player_rank,details,consent) on public.dag_portal_requests to anon,authenticated;
grant select,delete on public.dag_portal_requests to authenticated;
grant update(status) on public.dag_portal_requests to authenticated;
create policy dag_requests_submit on public.dag_portal_requests for insert to anon,authenticated with check (kind='recruitment' and status='pending' and consent);
create policy dag_requests_owner_read on public.dag_portal_requests for select to authenticated using ((select public.is_approved_admin()) and (select public.my_management_role())='owner');
create policy dag_requests_owner_update on public.dag_portal_requests for update to authenticated using ((select public.is_approved_admin()) and (select public.my_management_role())='owner') with check ((select public.is_approved_admin()) and (select public.my_management_role())='owner');
create policy dag_requests_owner_delete on public.dag_portal_requests for delete to authenticated using ((select public.is_approved_admin()) and (select public.my_management_role())='owner');

create table public.dag_partners (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  category text not null check (category in ('Sponsor','Partner')),
  description text not null default '' check (char_length(description)<=300),
  website text not null default '' check (char_length(website)<=500 and (website='' or website ~* '^https://[^[:space:]]+$')),
  logo_url text not null default '' check (char_length(logo_url)<=500 and (logo_url='' or logo_url ~* '^https://[^[:space:]]+ not null default false
);
alter table public.dag_partners enable row level security;
revoke all on public.dag_partners from public,anon,authenticated;
grant select on public.dag_partners to anon,authenticated;
grant insert(name,category,description,website,logo_url),update(name,category,description,website,logo_url,published),delete on public.dag_partners to authenticated;
create policy dag_partners_public_read on public.dag_partners for select to anon,authenticated using (published);
create policy dag_partners_owner_read on public.dag_partners for select to authenticated using ((select public.is_approved_admin()) and (select public.my_management_role())='owner');
create policy dag_partners_owner_insert on public.dag_partners for insert to authenticated with check ((select public.is_approved_admin()) and (select public.my_management_role())='owner');
create policy dag_partners_owner_update on public.dag_partners for update to authenticated using ((select public.is_approved_admin()) and (select public.my_management_role())='owner') with check ((select public.is_approved_admin()) and (select public.my_management_role())='owner');
create policy dag_partners_owner_delete on public.dag_partners for delete to authenticated using ((select public.is_approved_admin()) and (select public.my_management_role())='owner');
)),
  published boolean not null default false
);
alter table public.dag_partners enable row level security;
revoke all on public.dag_partners from public,anon,authenticated;
grant select on public.dag_partners to anon,authenticated;
grant insert(name,category,description,website),update(name,category,description,website,published),delete on public.dag_partners to authenticated;
create policy dag_partners_public_read on public.dag_partners for select to anon,authenticated using (published);
create policy dag_partners_owner_read on public.dag_partners for select to authenticated using ((select public.is_approved_admin()) and (select public.my_management_role())='owner');
create policy dag_partners_owner_insert on public.dag_partners for insert to authenticated with check ((select public.is_approved_admin()) and (select public.my_management_role())='owner');
create policy dag_partners_owner_update on public.dag_partners for update to authenticated using ((select public.is_approved_admin()) and (select public.my_management_role())='owner') with check ((select public.is_approved_admin()) and (select public.my_management_role())='owner');
create policy dag_partners_owner_delete on public.dag_partners for delete to authenticated using ((select public.is_approved_admin()) and (select public.my_management_role())='owner');
