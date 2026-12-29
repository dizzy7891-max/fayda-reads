-- Recovery by the project owner in SQL Editor, only if optional enforcement was activated.
begin;
create or replace function public.fayda_is_admin() returns boolean language sql stable security invoker set search_path='' as $$
select public.fayda_signed_in() and exists(select 1 from public.fayda_admins where user_id=(select auth.uid()))
$$;
create or replace function public.fayda_editorial_role() returns text language sql stable security invoker set search_path='' as $$
select case when public.fayda_is_admin() then 'admin' when public.fayda_signed_in() then (select role from public.fayda_staff where user_id=(select auth.uid())) else null end
$$;
commit;
