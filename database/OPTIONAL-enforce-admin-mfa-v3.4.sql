-- OPTIONAL. Only after every administrator has enrolled and tested a fresh TOTP login.
-- Keep dashboard-owner access to SQL Editor available. Rollback is the adjacent script.
begin;
do $$
begin
 if not exists(select 1 from public.fayda_admins) then raise exception 'No administrator registered'; end if;
 if exists(select 1 from public.fayda_admins a where not exists(
 select 1 from auth.mfa_factors f where f.user_id=a.user_id and f.status='verified' and f.factor_type='totp'
 )) then raise exception 'Every administrator must have a verified TOTP factor first'; end if;
end $$;
create or replace function public.fayda_is_admin() returns boolean
 language sql stable security invoker set search_path='' as $$
 select public.fayda_signed_in() and coalesce(auth.jwt()->>'aal','')='aal2'
 and exists(select 1 from public.fayda_admins where user_id=(select auth.uid()))
 $$;
create or replace function public.fayda_editorial_role() returns text
 language sql stable security invoker set search_path='' as $$
 select case when exists(select 1 from public.fayda_admins where user_id=(select auth.uid()))
 then case when public.fayda_is_admin() then 'admin' else null end
 when public.fayda_signed_in() then (select role from public.fayda_staff where user_id=(select auth.uid()))
 else null end
 $$;
commit;
