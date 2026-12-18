-- 25: Application Inbox for the owner, managers and coaches.
-- View + change status + open private files: owner, manager, coach.
-- Delete permanently: owner only. Add to roster: whoever may edit rosters (owner, manager).
create or replace function public.can_review_applications() returns boolean
language sql stable security definer set search_path = ''
as $$ select (select public.my_management_role()) in ('owner', 'manager', 'coach') $$;
revoke all on function public.can_review_applications() from public, anon;
grant execute on function public.can_review_applications() to authenticated;

drop policy if exists dag_requests_owner_read on public.dag_portal_requests;
create policy dag_requests_staff_read on public.dag_portal_requests for select to authenticated
  using ((select public.can_review_applications()));
drop policy if exists dag_requests_owner_update on public.dag_portal_requests;
create policy dag_requests_staff_update on public.dag_portal_requests for update to authenticated
  using ((select public.can_review_applications())) with check ((select public.can_review_applications()));
-- dag_requests_owner_delete is unchanged (owner only).

drop policy if exists dag_application_files_read on storage.objects;
create policy dag_application_files_read on storage.objects for select to authenticated
  using (bucket_id = 'application-files' and (select public.can_review_applications()));
-- dag_application_files_delete is unchanged (owner only).
