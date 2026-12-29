-- Manual, transactional upgrade after V2.9. No calls to a live database.
begin;
alter table public.fayda_stories add column cover_style text not null default 'auto'
 check(cover_style in ('auto','forest','sand','ink','olive'));
alter table public.fayda_stories add column last_chapter_at timestamptz;
grant insert(cover_style),update(cover_style) on public.fayda_stories to authenticated;

-- A release is private until its exact approved contents are appended to a published work.
create table public.fayda_releases(
 id uuid primary key default gen_random_uuid(),
 story_id uuid not null references public.fayda_stories(id) on delete cascade,
 author_id uuid not null references public.fayda_profiles(id) on delete cascade,
 chapter jsonb not null check(public.fayda_valid_chapters(jsonb_build_array(chapter))),
 release_at timestamptz,
 base_edition timestamptz not null,
 base_count integer not null check(base_count between 1 and 29),
 status text not null default 'draft' check(status in ('draft','pending','approved','published','rejected')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(status not in ('pending','approved','published') or public.fayda_nonempty_chapters(jsonb_build_array(chapter)))
);
create unique index fayda_one_active_release on public.fayda_releases(story_id) where status in ('draft','pending','approved');
create index fayda_release_author_idx on public.fayda_releases(author_id,updated_at desc);
create index fayda_release_queue on public.fayda_releases(status,release_at);
alter table public.fayda_releases enable row level security;
revoke all on public.fayda_releases from public,anon,authenticated;
grant select,delete on public.fayda_releases to authenticated;
grant insert(story_id,author_id,chapter,release_at,status),update(chapter,release_at,status) on public.fayda_releases to authenticated;
create policy release_read on public.fayda_releases for select to authenticated using(
 (select public.fayda_signed_in()) and (author_id=(select auth.uid()) or
 ((select public.fayda_is_moderator()) and status in ('pending','approved','published','rejected')))
);
create policy release_create on public.fayda_releases for insert to authenticated with check(
 (select public.fayda_signed_in()) and author_id=(select auth.uid()) and status in ('draft','pending')
 and exists(select 1 from public.fayda_stories s where s.id=story_id and s.author_id=fayda_releases.author_id and s.status='published' and s.challenge_id is null)
);
create policy release_author_edit on public.fayda_releases for update to authenticated using(
 (select public.fayda_signed_in()) and author_id=(select auth.uid()) and status in ('draft','rejected')
) with check((select public.fayda_signed_in()) and author_id=(select auth.uid()) and status in ('draft','pending'));
create policy release_moderate on public.fayda_releases for update to authenticated using(
 (select public.fayda_is_moderator()) and author_id<>(select auth.uid()) and status in ('pending','approved')
) with check((select public.fayda_is_moderator()) and author_id<>(select auth.uid()) and status in ('approved','published','rejected'));
create policy release_delete on public.fayda_releases for delete to authenticated using(
 (select public.fayda_signed_in()) and author_id=(select auth.uid()) and status in ('draft','rejected')
);

create function public.fayda_release_guard() returns trigger language plpgsql security invoker set search_path='' as $$
declare s public.fayda_stories%rowtype;
begin
 if tg_op='INSERT' then
  if new.author_id is distinct from (select auth.uid()) or not public.fayda_signed_in() or new.status not in ('draft','pending') then raise exception 'Invalid release creator';end if;
  select * into s from public.fayda_stories where id=new.story_id and author_id=new.author_id and status='published' and challenge_id is null;
  if not found or jsonb_array_length(s.chapters)>=30 then raise exception 'Story not eligible';end if;
  new.base_edition:=s.published_at;new.base_count:=jsonb_array_length(s.chapters);
 else
  if (new.id,new.story_id,new.author_id,new.base_edition,new.base_count,new.created_at) is distinct from
     (old.id,old.story_id,old.author_id,old.base_edition,old.base_count,old.created_at) then raise exception 'Immutable release identity';end if;
  if old.author_id=(select auth.uid()) and public.fayda_signed_in() and old.status in ('draft','rejected') and new.status in ('draft','pending') then
   select * into s from public.fayda_stories where id=new.story_id and status='published' and challenge_id is null;
   if not found or new.base_edition is distinct from s.published_at or new.base_count<>jsonb_array_length(s.chapters) then raise exception 'Edition has changed; create a new release';end if;
  elsif public.fayda_is_moderator() and old.author_id<>(select auth.uid()) and
   ((old.status='pending' and new.status in ('approved','rejected')) or (old.status='approved' and new.status in ('published','rejected'))) then
   if (new.chapter,new.release_at) is distinct from (old.chapter,old.release_at) then raise exception 'Moderation cannot rewrite a chapter';end if;
   if new.status in ('approved','published') then
    -- Serialize publication against withdrawal and competing updates.
    select * into s from public.fayda_stories where id=new.story_id and status='published' and challenge_id is null for update;
    if not found or new.base_edition is distinct from s.published_at or new.base_count<>jsonb_array_length(s.chapters) then raise exception 'Edition has changed';end if;
    if new.status='published' and new.release_at is not null and new.release_at>now() then raise exception 'Publication date not reached';end if;
   end if;
  else raise exception 'Invalid release transition';end if;
 end if;
 new.updated_at:=now();return new;
end $$;
revoke all on function public.fayda_release_guard() from public,anon,authenticated;
create trigger fayda_release_guard before insert or update on public.fayda_releases for each row execute function public.fayda_release_guard();

-- Retain the V2.1 story transition rules; the sole new exception is an exact approved append.
create or replace function public.fayda_story_transition() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.author_id is distinct from old.author_id or new.id is distinct from old.id or new.created_at is distinct from old.created_at then raise exception 'Immutable story identity';end if;
 if (select auth.uid())=old.author_id and old.status in ('draft','rejected') and new.status in ('draft','pending') then
  new.published_at:=null;new.last_chapter_at:=null;
 elsif (select public.fayda_is_moderator()) and (select auth.uid())<>old.author_id and
  ((old.status='pending' and new.status in ('published','rejected')) or (old.status='published' and new.status='rejected')) then
  if (new.title,new.synopsis,new.category,new.language,new.chapters,new.cover_style) is distinct from (old.title,old.synopsis,old.category,old.language,old.chapters,old.cover_style) then raise exception 'Moderation must not rewrite author content';end if;
  new.published_at:=case when new.status='published' then now() else null end;new.last_chapter_at:=null;
 elsif (select public.fayda_is_moderator()) and (select auth.uid())<>old.author_id and old.status='published' and new.status='published' and old.challenge_id is null then
  if (new.title,new.synopsis,new.category,new.language,new.cover_style,new.challenge_id) is distinct from (old.title,old.synopsis,old.category,old.language,old.cover_style,old.challenge_id) or not exists(
   select 1 from public.fayda_releases r where r.story_id=old.id and r.author_id=old.author_id and r.status='published'
   and r.base_edition=old.published_at and r.base_count=jsonb_array_length(old.chapters)
   and new.chapters=old.chapters||jsonb_build_array(r.chapter)
  ) then raise exception 'Only the approved next chapter can be appended';end if;
  new.published_at:=old.published_at;new.last_chapter_at:=now();
 else raise exception 'Invalid editorial transition';end if;
 new.updated_at:=now();return new;
end $$;

create function public.fayda_apply_release() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.status='published' and old.status='approved' then
  update public.fayda_stories set chapters=chapters||jsonb_build_array(new.chapter)
   where id=new.story_id and status='published' and published_at=new.base_edition and jsonb_array_length(chapters)=new.base_count;
  if not found then raise exception 'Unable to publish chapter';end if;
 end if;return new;
end $$;
revoke all on function public.fayda_apply_release() from public,anon,authenticated;
create trigger fayda_apply_release after update on public.fayda_releases for each row execute function public.fayda_apply_release();

-- Latest chapter event is a public timestamp only, never a private release row.
create or replace function public.fayda_inbox() returns table(event_key text,kind text,story_id uuid,title text,occurred_at timestamptz)
language sql stable security invoker set search_path='' as $$
 select * from (
  select 'story:'||s.id||':'||s.status||':'||s.updated_at,'decision',s.id,s.title,s.updated_at from public.fayda_stories s
   where s.author_id=(select auth.uid()) and s.status in ('published','rejected')
  union all
  select 'like:'||l.story_id||':'||l.user_id||':'||l.created_at,'like',s.id,s.title,l.created_at from public.fayda_likes l join public.fayda_stories s on s.id=l.story_id
   where s.author_id=(select auth.uid()) and l.user_id<>(select auth.uid()) and s.status='published'
  union all
  select 'comment:'||c.id,'comment',s.id,s.title,c.created_at from public.fayda_comments c join public.fayda_stories s on s.id=c.story_id
   where s.author_id=(select auth.uid()) and c.author_id<>(select auth.uid()) and s.status='published'
  union all
  select 'followed:'||s.id||':'||s.published_at,'followed',s.id,s.title,s.published_at from public.fayda_stories s join public.fayda_follows f on f.author_id=s.author_id
   where f.follower_id=(select auth.uid()) and s.status='published' and s.published_at>=f.created_at
  union all
  select 'chapter:'||s.id||':'||s.last_chapter_at,'chapter',s.id,s.title,s.last_chapter_at from public.fayda_stories s join public.fayda_follows f on f.author_id=s.author_id
   where f.follower_id=(select auth.uid()) and s.status='published' and s.last_chapter_at>=f.created_at
 ) e(event_key,kind,story_id,title,occurred_at) where (select public.fayda_signed_in()) order by occurred_at desc,event_key limit 100
$$;
-- Actual public interactions, not inferred reading counts. A private author-only projection.
create function public.fayda_chapter_stats() returns table(story_id uuid,story_title text,chapter_number integer,chapter_title text,comments bigint)
language sql stable security invoker set search_path='' as $$
 select s.id,s.title,c.ordinality::integer,c.chapter->>'title',
 (select count(*) from public.fayda_comments x where x.story_id=s.id and x.chapter_index=c.ordinality-1 and x.chapter_edition=s.published_at)
 from public.fayda_stories s cross join lateral jsonb_array_elements(s.chapters) with ordinality c(chapter,ordinality)
 where (select public.fayda_signed_in()) and s.author_id=(select auth.uid()) and s.status='published'
 order by s.updated_at desc,s.id,c.ordinality limit 1000
$$;
revoke all on function public.fayda_chapter_stats() from public,anon,authenticated;
grant execute on function public.fayda_chapter_stats() to authenticated;
commit;
