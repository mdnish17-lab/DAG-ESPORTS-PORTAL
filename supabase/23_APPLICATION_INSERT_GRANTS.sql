-- 23: Visitors may fill in the new application fields. Without this, every
-- application from the redesigned form was rejected (column-level grants only
-- covered the original fields). The row-level policy still limits inserts to
-- kind in recruitment/manager/coach, status = 'pending' and consent = true.
grant insert (status, gender, country, state, town, discord, facebook, instagram, tiktok, threads,
  occupation, occupation_detail, available_days, available_times, achievements, staff, staff_photos, resume_path)
  on public.dag_portal_requests to anon, authenticated;
