-- V3.10/3.11 : mise en avant des œuvres communautaires publiées.
-- À exécuter manuellement après V3.4. N'altère aucune œuvre ni politique préexistante.
begin;
create table if not exists public.fayda_featured (
 story_id uuid primary key references public.fayda_stories(id) on delete cascade,
 priority integer not null default 10 check(priority between 1 and 100),
 starts_at timestamptz not null default now(),
 ends_at timestamptz check(ends_at is null or ends_at > starts_at)
);
alter table public.fayda_featured enable row level security;
revoke all on public.fayda_featured from public,anon,authenticated;
grant select on public.fayda_featured to anon,authenticated;
grant insert,update,delete on public.fayda_featured to authenticated;
drop policy if exists featured_public on public.fayda_featured;
create policy featured_public on public.fayda_featured for select to anon,authenticated
 using (starts_at <= now() and (ends_at is null or ends_at > now()) and exists(select 1 from public.fayda_stories s where s.id=story_id and s.status='published'));
drop policy if exists featured_admin_read on public.fayda_featured;
create policy featured_admin_read on public.fayda_featured for select to authenticated using ((select public.fayda_is_admin()));
drop policy if exists featured_admin_insert on public.fayda_featured;
create policy featured_admin_insert on public.fayda_featured for insert to authenticated
 with check ((select public.fayda_is_admin()) and exists(select 1 from public.fayda_stories s where s.id=story_id and s.status='published'));
drop policy if exists featured_admin_update on public.fayda_featured;
create policy featured_admin_update on public.fayda_featured for update to authenticated
 using ((select public.fayda_is_admin())) with check ((select public.fayda_is_admin()) and exists(select 1 from public.fayda_stories s where s.id=story_id and s.status='published'));
drop policy if exists featured_admin_delete on public.fayda_featured;
create policy featured_admin_delete on public.fayda_featured for delete to authenticated using ((select public.fayda_is_admin()));
commit;
