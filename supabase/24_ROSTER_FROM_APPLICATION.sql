-- 24: Accepted applicants → team roster in one step.
alter table public.dag_portal_requests
  add column if not exists roster_player_id bigint references public.players(id) on delete set null,
  add column if not exists roster_team text;

grant select (roster_player_id, roster_team) on public.dag_portal_requests to authenticated;
grant update (roster_player_id, roster_team) on public.dag_portal_requests to authenticated;

-- Runs as the signed-in user, so the normal rules still apply: only someone who
-- may edit rosters can add the player, and only the owner can update applications.
-- Both writes happen together or not at all.
create or replace function public.add_application_to_roster(
  p_request uuid, p_team text, p_role text, p_ign text, p_full_name text, p_dob date,
  p_stay text, p_mlbb_id text, p_server text, p_main_hero text, p_achievements text
) returns bigint
language plpgsql
security invoker
set search_path = public
as $$
declare
  req record;
  new_id bigint;
begin
  if p_team is null or p_team not in ('DAG Esports','DAG Inferyx','DAG Ascend','DAG Junior','DAG Bornexy','DAG Ladies','DAG Montrix','DAG Valkyrie') then
    raise exception 'Choose a team.' using errcode = '22023';
  end if;
  if p_role is null or p_role not in ('Coach','Manager','Midlaner','Jungler','Roamer','Goldlaner','Explaner') then
    raise exception 'Choose a roster role.' using errcode = '22023';
  end if;
  if coalesce(btrim(p_ign), '') = '' then
    raise exception 'IGN is required.' using errcode = '22023';
  end if;

  select id, status, roster_player_id into req from public.dag_portal_requests where id = p_request for update;
  if not found then raise exception 'Application not found.' using errcode = 'P0002'; end if;
  if req.status <> 'accepted' then raise exception 'Set the application to Accepted first.' using errcode = '22023'; end if;
  if req.roster_player_id is not null then raise exception 'This applicant is already on a roster.' using errcode = '23505'; end if;

  insert into public.players (team, ign, role, full_name, date_of_birth, age, stay, mlbb_id, mlbb_server, main_hero, achievements)
  values (
    p_team, btrim(p_ign), p_role, nullif(btrim(p_full_name), ''), p_dob,
    case when p_dob is null then null else extract(year from age((now() at time zone 'Asia/Kuala_Lumpur')::date, p_dob))::bigint end,
    nullif(btrim(p_stay), ''), nullif(btrim(p_mlbb_id), ''), nullif(btrim(p_server), ''),
    nullif(upper(btrim(p_main_hero)), ''), nullif(btrim(p_achievements), '')
  ) returning id into new_id;

  update public.dag_portal_requests set roster_player_id = new_id, roster_team = p_team where id = p_request;
  if not found then raise exception 'Only the owner can update applications.' using errcode = '42501'; end if;
  return new_id;
end $$;

revoke all on function public.add_application_to_roster(uuid, text, text, text, text, date, text, text, text, text, text) from public, anon;
grant execute on function public.add_application_to_roster(uuid, text, text, text, text, date, text, text, text, text, text) to authenticated;
