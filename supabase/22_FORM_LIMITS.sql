-- 22: Free-text answers have no practical length limit on the forms, so give
-- the database budgets plenty of room (still capped to stop abuse).
alter table public.dag_portal_requests drop constraint if exists dag_requests_new_text_budget;
alter table public.dag_portal_requests add constraint dag_requests_new_text_budget check (
  octet_length(coalesce(state,'') || coalesce(town,'') || coalesce(discord,'') || coalesce(facebook,'') || coalesce(instagram,'')
    || coalesce(tiktok,'') || coalesce(threads,'') || coalesce(occupation_detail,'') || achievements) <= 400000
  and octet_length(staff::text) <= 400000
  and jsonb_typeof(staff) = 'object'
  and cardinality(available_days) <= 7 and cardinality(available_times) <= 4
);
