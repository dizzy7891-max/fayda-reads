-- V3.4: run manually once after previous community and editorial installations.
-- No Auth user deletion, no password changes, no new administrator, no publication changes.
begin;
create table public.fayda_suspensions(
 user_id uuid primary key references public.fayda_profiles(id) on delete cascade,
 reason text not null check(char_length(btrim(reason)) between 5 and 500),
 suspended_by uuid not null references auth.users(id),
 suspended_at timestamptz not null default now(),
 check(user_id<>suspended_by)
);
alter table public.fayda_suspensions enable row level security;
revoke all on public.fayda_suspensions from public,anon,authenticated;
grant select,delete on public.fayda_suspensions to authenticated;
grant insert(user_id,reason,suspended_by) on public.fayda_suspensions to authenticated;
-- Only admins see other members' suspensions; a suspended member sees their own.
create policy suspensions_read on public.fayda_suspensions for select to authenticated
 using ((select public.fayda_signed_in()) and (user_id=(select auth.uid()) or (select public.fayda_is_admin())));
-- Existing admin/staff/moderator rows are not generally visible to other users.
-- Narrow privileged check lives in the non-exposed internal schema.
create function fayda_internal.can_suspend(target uuid) returns boolean
 language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and public.fayda_signed_in()
 and exists(select 1 from public.fayda_admins where user_id=auth.uid())
 and coalesce(auth.jwt()->>'aal','')='aal2'
 and target<>auth.uid()
 and not exists(select 1 from public.fayda_admins where user_id=target)
 and not exists(select 1 from public.fayda_staff where user_id=target)
 and not exists(select 1 from public.fayda_moderators where user_id=target)
 $$;
revoke all on function fayda_internal.can_suspend(uuid) from public,anon,authenticated;
grant usage on schema fayda_internal to authenticated;
grant execute on function fayda_internal.can_suspend(uuid) to authenticated;
create policy suspensions_add on public.fayda_suspensions for insert to authenticated
 with check ((select public.fayda_is_admin()) and suspended_by=(select auth.uid()) and (select auth.jwt()->>'aal')='aal2' and fayda_internal.can_suspend(user_id));
create policy suspensions_remove on public.fayda_suspensions for delete to authenticated
 using ((select public.fayda_is_admin()) and (select auth.jwt()->>'aal')='aal2');
create function public.fayda_can_participate() returns boolean
 language sql stable security invoker set search_path='' as $$
 select public.fayda_signed_in() and not exists(select 1 from public.fayda_suspensions where user_id=(select auth.uid()))
 $$;
revoke all on function public.fayda_can_participate() from public,anon,authenticated;
grant execute on function public.fayda_can_participate() to authenticated;
-- Restrictive policies add a condition; existing ownership and moderation checks remain.
do $$
declare t text;
begin
 foreach t in array array['fayda_profiles','fayda_stories','fayda_comments','fayda_likes','fayda_follows','fayda_clubs','fayda_club_members','fayda_releases'] loop
  execute format('create policy member_active_insert on public.%I as restrictive for insert to authenticated with check ((select public.fayda_can_participate()))',t);
  execute format('create policy member_active_update on public.%I as restrictive for update to authenticated using ((select public.fayda_can_participate())) with check ((select public.fayda_can_participate()))',t);
  execute format('create policy member_active_delete on public.%I as restrictive for delete to authenticated using ((select public.fayda_can_participate()))',t);
 end loop;
end $$;
-- Do not assign an editorial or moderator role to a suspended member through the app.
create policy staff_target_active_add on public.fayda_staff as restrictive for insert to authenticated
 with check (not exists(select 1 from public.fayda_suspensions s where s.user_id=fayda_staff.user_id));
create policy staff_target_active_edit on public.fayda_staff as restrictive for update to authenticated
 with check (not exists(select 1 from public.fayda_suspensions s where s.user_id=fayda_staff.user_id));
create policy moderator_target_active_add on public.fayda_moderators as restrictive for insert to authenticated
 with check (not exists(select 1 from public.fayda_suspensions s where s.user_id=fayda_moderators.user_id));
commit;
