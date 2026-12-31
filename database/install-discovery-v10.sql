-- V10.0 : installer après V9.9.4. Aucune publication ni modification du corpus.
begin;
create schema if not exists fayda_discovery_private;
revoke all on schema fayda_discovery_private from public,anon,authenticated;
grant usage on schema fayda_discovery_private to anon,authenticated;
create table if not exists fayda_discovery_private.consent(user_id uuid primary key references auth.users(id) on delete cascade);
create table if not exists fayda_discovery_private.reads(user_id uuid references auth.users(id) on delete cascade, text_id uuid references public.fayda_heritage(id) on delete cascade, day date not null, primary key(user_id,text_id,day));
create index if not exists reads_day_v10 on fayda_discovery_private.reads(day,text_id);
alter table fayda_discovery_private.consent enable row level security;
alter table fayda_discovery_private.reads enable row level security;
revoke all on all tables in schema fayda_discovery_private from public,anon,authenticated;
create table if not exists public.fayda_featured_v10(
 kind text not null check(kind in ('book','text')), target_id uuid not null, priority int not null default 10 check(priority between 1 and 1000),
 starts_at timestamptz not null default now(), ends_at timestamptz, primary key(kind,target_id),
 check(ends_at is null or ends_at>starts_at)
);
alter table public.fayda_featured_v10 enable row level security;
revoke all on public.fayda_featured_v10 from public,anon,authenticated;
grant select,insert,update,delete on public.fayda_featured_v10 to authenticated;
drop policy if exists featured_admin_v10 on public.fayda_featured_v10;
create policy featured_admin_v10 on public.fayda_featured_v10 for all to authenticated using (public.fayda_is_admin()) with check (public.fayda_is_admin() and exists(select 1 from public.fayda_heritage h where (kind='text' and h.id=target_id) or (kind='book' and h.edition->>'book_id'=target_id::text)));
-- Projection publique : un résultat par ouvrage, sans charger les vers.
create or replace function public.fayda_home_books_v10()
returns table(id text,kind text,title text,title_ar text,author text,collection text,cover_url text,text_count bigint,published_at timestamptz)
language sql stable security invoker set search_path='' as $$
 with h as (select *,nullif(edition->>'book_id','') bid from public.fayda_heritage where fayda_removal_private.visible('corpus',id::text,edition->>'book_id'))
 select coalesce(bid,h.id::text),case when bid is null then 'text' else 'book' end,
 coalesce(max(nullif(edition->>'book_title','')),max(h.title)),
 coalesce(max(nullif(edition->>'book_title_ar','')),case when bid is null then max(poem->>'title_ar') end),
 max(h.author),max(h.collection),max(nullif(edition->>'cover_url','')),count(*),max(h.published_at)
 from h group by bid,case when bid is null then h.id end,coalesce(bid,h.id::text)
 order by max(h.collection),coalesce(max(nullif(edition->>'book_title','')),max(h.title)),coalesce(bid,h.id::text)
$$;
create or replace function fayda_discovery_private.set_consent(enabled boolean) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not public.fayda_signed_in() then raise exception 'Compte requis'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text,10));
 if enabled then insert into fayda_discovery_private.consent values(auth.uid()) on conflict do nothing;
 else delete from fayda_discovery_private.consent where user_id=auth.uid(); delete from fayda_discovery_private.reads where user_id=auth.uid(); end if;
 return enabled;
end $$;
create or replace function fayda_discovery_private.record_read(target uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare d date := (now() at time zone 'UTC')::date;
begin
 if not public.fayda_signed_in() then return false; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text,10));
 if not exists(select 1 from fayda_discovery_private.consent where user_id=auth.uid()) then return false; end if;
 if not exists(select 1 from public.fayda_heritage h where h.id=target and fayda_removal_private.visible('corpus',h.id::text,h.edition->>'book_id')) then return false; end if;
 delete from fayda_discovery_private.reads where day<d-29;
 if (select count(*) from fayda_discovery_private.reads where user_id=auth.uid() and day=d)>=100 then return false; end if;
 insert into fayda_discovery_private.reads values(auth.uid(),target,d) on conflict do nothing;
 return true;
end $$;
create or replace function fayda_discovery_private.popular(admin_only boolean=false)
returns table(id uuid,title text,author text,collection text,edition jsonb,incipit text,incipit_ar text,reads bigint)
language sql stable security definer set search_path='' as $$
 select h.id,h.title,h.author,h.collection,h.edition,h.poem->'verses'->0->>'transliteration',h.poem->'verses'->0->>'arabic',count(*)
 from fayda_discovery_private.reads r join public.fayda_heritage h on h.id=r.text_id
 where r.day between (now() at time zone 'UTC')::date-29 and (now() at time zone 'UTC')::date
 and fayda_removal_private.visible('corpus',h.id::text,h.edition->>'book_id')
 and (not admin_only or (auth.uid() is not null and public.fayda_is_admin()))
 group by h.id having count(distinct r.user_id)>=3 or (admin_only and public.fayda_is_admin())
 order by count(*) desc,h.id limit 100
$$;
create or replace function fayda_discovery_private.curated()
returns table(id text,kind text,title text,title_ar text,author text,collection text,cover_url text,text_count bigint)
language sql stable security definer set search_path='' as $$
 select x.id,x.kind,x.title,x.title_ar,x.author,x.collection,x.cover_url,x.text_count from (select b.*,f.priority from public.fayda_home_books_v10() b
 join public.fayda_featured_v10 f on f.kind=b.kind and f.target_id::text=b.id
 where f.starts_at<=now() and (f.ends_at is null or f.ends_at>now())
 union all
 select h.id::text,'text',h.title,h.poem->>'title_ar',h.author,h.collection,null,1::bigint,null::timestamptz,f.priority from public.fayda_featured_v10 f
 join public.fayda_heritage h on f.kind='text' and f.target_id=h.id
 where nullif(h.edition->>'book_id','') is not null and f.starts_at<=now() and (f.ends_at is null or f.ends_at>now())
 and fayda_removal_private.visible('corpus',h.id::text,h.edition->>'book_id')) x order by x.priority,x.title,x.id limit 30
$$;
-- Les wrappers exposés sont SECURITY INVOKER ; seules les fonctions privées ont des privilèges.
create or replace function public.fayda_consent_v10(enabled boolean) returns boolean language sql security invoker set search_path='' as $$select fayda_discovery_private.set_consent(enabled)$$;
create or replace function public.fayda_record_read_v10(target uuid) returns boolean language sql security invoker set search_path='' as $$select fayda_discovery_private.record_read(target)$$;
create or replace function public.fayda_popular_v10(admin_only boolean default false)
returns table(id uuid,title text,author text,collection text,edition jsonb,incipit text,incipit_ar text,reads bigint)
language sql stable security invoker set search_path='' as $$select * from fayda_discovery_private.popular(admin_only)$$;
create or replace function public.fayda_curated_v10()
returns table(id text,kind text,title text,title_ar text,author text,collection text,cover_url text,text_count bigint)
language sql stable security invoker set search_path='' as $$select c.* from fayda_discovery_private.curated() c$$;
revoke all on all functions in schema fayda_discovery_private from public,anon,authenticated;
grant execute on function fayda_discovery_private.set_consent(boolean),fayda_discovery_private.record_read(uuid) to authenticated;
grant execute on function fayda_discovery_private.popular(boolean),fayda_discovery_private.curated() to anon,authenticated;
revoke all on function public.fayda_home_books_v10(),public.fayda_consent_v10(boolean),public.fayda_record_read_v10(uuid),public.fayda_popular_v10(boolean),public.fayda_curated_v10() from public,anon,authenticated;
grant execute on function public.fayda_home_books_v10(),public.fayda_popular_v10(boolean),public.fayda_curated_v10() to anon,authenticated;
grant execute on function public.fayda_consent_v10(boolean),public.fayda_record_read_v10(uuid) to authenticated;
commit;
