-- Additive SQL Editor installation after V2.6, on staging.
begin;
create table public.fayda_challenges(
 id uuid primary key default gen_random_uuid(),
 title text not null check(char_length(btrim(title)) between 3 and 120),
 prompt text not null check(char_length(btrim(prompt)) between 10 and 2000),
 starts_at timestamptz not null,
 ends_at timestamptz not null check(ends_at>starts_at),
 closed boolean not null default false,
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
alter table public.fayda_challenges enable row level security;
revoke all on public.fayda_challenges from public,anon,authenticated;
-- Public challenge metadata only; creator's account identifier is not needed by visitors.
grant select(id,title,prompt,starts_at,ends_at,closed,created_at) on public.fayda_challenges to anon,authenticated;
grant insert(title,prompt,starts_at,ends_at,created_by),update(closed) on public.fayda_challenges to authenticated;
create policy challenges_read on public.fayda_challenges for select to anon,authenticated using (true);
create policy challenges_create on public.fayda_challenges for insert to authenticated with check ((select public.fayda_is_admin()) and created_by=(select auth.uid()) and not closed and ends_at>now());
create policy challenges_close on public.fayda_challenges for update to authenticated using ((select public.fayda_is_admin()) and not closed) with check ((select public.fayda_is_admin()) and closed);
alter table public.fayda_stories add column challenge_id uuid references public.fayda_challenges(id);
grant insert(challenge_id),update(challenge_id) on public.fayda_stories to authenticated;
create unique index fayda_challenge_author_once on public.fayda_stories(challenge_id,author_id) where challenge_id is not null;
create index fayda_challenge_published_idx on public.fayda_stories(challenge_id,published_at desc) where status='published' and challenge_id is not null;
create function public.fayda_challenge_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' then
  if new.challenge_id is distinct from old.challenge_id and (old.status not in ('draft','rejected') or new.author_id is distinct from (select auth.uid())) then raise exception 'Immutable challenge entry';end if;
 end if;
 if new.challenge_id is not null then
  if tg_op='INSERT' or (tg_op='UPDATE' and (new.challenge_id is distinct from old.challenge_id or (old.status in ('draft','rejected') and new.status='pending'))) then
   if not exists(select 1 from public.fayda_challenges c where c.id=new.challenge_id and not c.closed and now()>=c.starts_at and now()<c.ends_at) then raise exception 'Challenge not open';end if;
  end if;
 end if;
 return new;
end $$;
revoke all on function public.fayda_challenge_guard() from public,anon,authenticated;
create trigger fayda_challenge_guard before insert or update on public.fayda_stories for each row execute function public.fayda_challenge_guard();
-- Readers only receive profiles with at least one published story.
create function public.fayda_author_directory(search_name text default '') returns table(id uuid,display_name text,bio text,work_count bigint,last_publication timestamptz)
language sql stable security invoker set search_path='' as $$
 select p.id,p.display_name,p.bio,count(s.id),max(s.published_at)
 from public.fayda_profiles p join public.fayda_stories s on p.id=s.author_id and s.status='published'
 where strpos(lower(p.display_name),lower(left(coalesce(search_name,''),70)))>0 or coalesce(search_name,'')=''
 group by p.id,p.display_name,p.bio order by max(s.published_at) desc,p.id limit 100
$$;
-- Private following graph is never exposed to other users.
create function public.fayda_following_feed() returns table(id uuid,author_id uuid,title text,synopsis text,category text,language text,status text,published_at timestamptz,updated_at timestamptz,author jsonb)
language sql stable security invoker set search_path='' as $$
 select s.id,s.author_id,s.title,s.synopsis,s.category,s.language,s.status,s.published_at,s.updated_at,
 jsonb_build_object('display_name',p.display_name,'bio',p.bio)
 from public.fayda_follows f join public.fayda_stories s on s.author_id=f.author_id join public.fayda_profiles p on p.id=s.author_id
 where (select public.fayda_signed_in()) and f.follower_id=(select auth.uid()) and s.status='published'
 order by s.published_at desc,s.id limit 100
$$;
revoke all on function public.fayda_author_directory(text),public.fayda_following_feed() from public,anon,authenticated;
grant execute on function public.fayda_author_directory(text) to anon,authenticated;
grant execute on function public.fayda_following_feed() to authenticated;
commit;
