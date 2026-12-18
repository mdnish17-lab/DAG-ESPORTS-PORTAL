-- 27: Application statuses are now New (pending), Tryout, Accepted and Archived.
-- "Removed" is not stored: choosing it deletes the application permanently.
update public.dag_portal_requests set status = 'pending' where status in ('reviewing', 'reviewed');
update public.dag_portal_requests set status = 'archived' where status = 'declined';
alter table public.dag_portal_requests drop constraint if exists dag_portal_requests_status_check;
alter table public.dag_portal_requests add constraint dag_portal_requests_status_check
  check (status in ('pending', 'tryout', 'accepted', 'archived'));
