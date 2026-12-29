-- FaydaReads V2.1: additive, one-time installation on a staging Supabase project.
-- No changes to legacy works, verses, authentication users, or corpus tables.
begin;

create table public.fayda_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 70),
  bio text not null default '' check (char_length(bio) <= 500),
  created_at timestamptz not null default now()
);

-- Provision moderators only from a trusted database administrator, never from user metadata.
create table public.fayda_moderators (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create function public.fayda_signed_in() returns boolean
language sql stable security invoker set search_path = ''
as $$ select auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous', 'false') = 'false' $$;

create function public.fayda_is_moderator() returns boolean
language sql stable security invoker set search_path = ''
as $$ select public.fayda_signed_in() and exists (
  select 1 from public.fayda_moderators where user_id = (select auth.uid())
) $$;

-- Store chapters atomically in their original order. The public story cannot be changed
-- while under review or after publication; a rejected story can be resubmitted.
create function public.fayda_valid_chapters(value jsonb) returns boolean
language plpgsql immutable security invoker set search_path = ''
as $$
declare chapter jsonb;
begin
  if jsonb_typeof(value) is distinct from 'array' then return false; end if;
  if jsonb_array_length(value) not between 1 and 30 then return false; end if;
  for chapter in select * from jsonb_array_elements(value) loop
    if jsonb_typeof(chapter) is distinct from 'object' or
       jsonb_typeof(chapter->'title') is distinct from 'string' or
       jsonb_typeof(chapter->'text') is distinct from 'string' or
       char_length(btrim(chapter->>'title')) not between 1 and 160 or
       char_length(chapter->>'text') > 30000 or
       chapter - 'title' - 'text' <> '{}'::jsonb then return false; end if;
  end loop;
  return true;
end $$;

create function public.fayda_nonempty_chapters(value jsonb) returns boolean
language sql immutable security invoker set search_path = ''
as $$ select public.fayda_valid_chapters(value) and not exists
  (select 1 from jsonb_array_elements(value) c where char_length(btrim(c->>'text')) = 0) $$;

create table public.fayda_stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.fayda_profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  synopsis text not null default '' check (char_length(synopsis) <= 1200),
  category text not null check (category in ('Poésie spirituelle','Méditation','Témoignage','Enseignement','Récit')),
  language text not null default 'fr' check (language in ('ar','fr','en','wo')),
  chapters jsonb not null check (public.fayda_valid_chapters(chapters)),
  status text not null default 'draft' check (status in ('draft','pending','published','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  check (status not in ('pending','published') or public.fayda_nonempty_chapters(chapters)),
  check ((status = 'published') = (published_at is not null))
);

-- Before UPDATE: authors can revise their own draft/rejected story or submit it.
-- Moderators can only change the editorial status, not replace authors' content.
create function public.fayda_story_transition() returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  if new.author_id is distinct from old.author_id or new.id is distinct from old.id or new.created_at is distinct from old.created_at then
    raise exception 'Immutable story identity';
  end if;
  if (select auth.uid()) = old.author_id and old.status in ('draft','rejected') and new.status in ('draft','pending') then
    new.published_at := null;
  elsif (select public.fayda_is_moderator()) and (select auth.uid()) <> old.author_id
    and ((old.status = 'pending' and new.status in ('published','rejected')) or (old.status = 'published' and new.status = 'rejected')) then
    if (new.title,new.synopsis,new.category,new.language,new.chapters) is distinct from (old.title,old.synopsis,old.category,old.language,old.chapters) then
      raise exception 'Moderation must not rewrite author content';
    end if;
    new.published_at := case when new.status = 'published' then now() else null end;
  else raise exception 'Invalid editorial transition';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger fayda_story_transition before update on public.fayda_stories
for each row execute function public.fayda_story_transition();

create table public.fayda_likes (
  story_id uuid not null references public.fayda_stories(id) on delete cascade,
  user_id uuid not null references public.fayda_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(story_id,user_id)
);
create table public.fayda_follows (
  follower_id uuid not null references public.fayda_profiles(id) on delete cascade,
  author_id uuid not null references public.fayda_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(follower_id,author_id), check(follower_id <> author_id)
);
create table public.fayda_comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.fayda_stories(id) on delete cascade,
  author_id uuid not null references public.fayda_profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index fayda_stories_author_idx on public.fayda_stories(author_id, updated_at desc);
create index fayda_stories_published_idx on public.fayda_stories(published_at desc) where status='published';
create index fayda_stories_pending_idx on public.fayda_stories(created_at desc) where status='pending';
create index fayda_likes_user_idx on public.fayda_likes(user_id);
create index fayda_follows_author_idx on public.fayda_follows(author_id);
create index fayda_comments_story_idx on public.fayda_comments(story_id,created_at);
create index fayda_comments_author_idx on public.fayda_comments(author_id);

alter table public.fayda_profiles enable row level security;
alter table public.fayda_moderators enable row level security;
alter table public.fayda_stories enable row level security;
alter table public.fayda_likes enable row level security;
alter table public.fayda_follows enable row level security;
alter table public.fayda_comments enable row level security;

-- Remove default permissions before granting the minimum required operations.
revoke all on public.fayda_profiles, public.fayda_moderators, public.fayda_stories,
 public.fayda_likes, public.fayda_follows, public.fayda_comments from public, anon, authenticated;
revoke all on function public.fayda_signed_in(), public.fayda_is_moderator(),
 public.fayda_valid_chapters(jsonb), public.fayda_nonempty_chapters(jsonb), public.fayda_story_transition() from public, anon, authenticated;
grant execute on function public.fayda_signed_in(), public.fayda_is_moderator(),
 public.fayda_valid_chapters(jsonb), public.fayda_nonempty_chapters(jsonb) to authenticated;

grant select on public.fayda_profiles, public.fayda_stories, public.fayda_likes,
 public.fayda_comments to anon,authenticated;
grant select on public.fayda_follows to authenticated;
grant select on public.fayda_moderators to authenticated;
grant insert(id,display_name,bio), update(display_name,bio) on public.fayda_profiles to authenticated;
grant insert(author_id,title,synopsis,category,language,chapters,status),
 update(title,synopsis,category,language,chapters,status) on public.fayda_stories to authenticated;
grant delete on public.fayda_stories to authenticated;
grant insert(story_id,user_id), delete on public.fayda_likes to authenticated;
grant insert(follower_id,author_id), delete on public.fayda_follows to authenticated;
grant insert(story_id,author_id,body), delete on public.fayda_comments to authenticated;

create policy fayda_profiles_public on public.fayda_profiles for select to anon,authenticated using (true);
create policy fayda_profiles_create on public.fayda_profiles for insert to authenticated
 with check ((select public.fayda_signed_in()) and id=(select auth.uid()));
create policy fayda_profiles_edit on public.fayda_profiles for update to authenticated
 using ((select public.fayda_signed_in()) and id=(select auth.uid()))
 with check ((select public.fayda_signed_in()) and id=(select auth.uid()));
create policy fayda_mod_self on public.fayda_moderators for select to authenticated
 using (user_id=(select auth.uid()));

create policy fayda_stories_public on public.fayda_stories for select to anon,authenticated using (status='published');
create policy fayda_stories_private on public.fayda_stories for select to authenticated
 using ((select public.fayda_signed_in()) and (author_id=(select auth.uid()) or (status in ('pending','rejected') and (select public.fayda_is_moderator()))));
create policy fayda_stories_insert on public.fayda_stories for insert to authenticated
 with check ((select public.fayda_signed_in()) and author_id=(select auth.uid()) and status in ('draft','pending'));
create policy fayda_stories_edit on public.fayda_stories for update to authenticated
 using ((select public.fayda_signed_in()) and author_id=(select auth.uid()) and status in ('draft','rejected'))
 with check ((select public.fayda_signed_in()) and author_id=(select auth.uid()) and status in ('draft','pending'));
create policy fayda_stories_moderate on public.fayda_stories for update to authenticated
 using ((select public.fayda_is_moderator()) and author_id<>(select auth.uid()) and status in ('pending','published'))
 with check ((select public.fayda_is_moderator()) and author_id<>(select auth.uid()) and status in ('published','rejected'));
create policy fayda_stories_delete on public.fayda_stories for delete to authenticated
 using ((select public.fayda_signed_in()) and author_id=(select auth.uid()) and status in ('draft','rejected'));

create policy fayda_likes_public on public.fayda_likes for select to anon,authenticated
 using (exists (select 1 from public.fayda_stories s where s.id=story_id and s.status='published'));
create policy fayda_likes_insert on public.fayda_likes for insert to authenticated
 with check ((select public.fayda_signed_in()) and user_id=(select auth.uid()) and
 exists (select 1 from public.fayda_stories s where s.id=story_id and s.status='published'));
create policy fayda_likes_remove on public.fayda_likes for delete to authenticated
 using ((select public.fayda_signed_in()) and user_id=(select auth.uid()));

create policy fayda_follows_private on public.fayda_follows for select to authenticated
 using ((select public.fayda_signed_in()) and follower_id=(select auth.uid()));
create policy fayda_follows_insert on public.fayda_follows for insert to authenticated
 with check ((select public.fayda_signed_in()) and follower_id=(select auth.uid()) and author_id<>follower_id);
create policy fayda_follows_remove on public.fayda_follows for delete to authenticated
 using ((select public.fayda_signed_in()) and follower_id=(select auth.uid()));

create policy fayda_comments_public on public.fayda_comments for select to anon,authenticated
 using (exists (select 1 from public.fayda_stories s where s.id=story_id and s.status='published'));
create policy fayda_comments_insert on public.fayda_comments for insert to authenticated
 with check ((select public.fayda_signed_in()) and author_id=(select auth.uid()) and
 exists (select 1 from public.fayda_stories s where s.id=story_id and s.status='published'));
create policy fayda_comments_remove on public.fayda_comments for delete to authenticated
 using ((select public.fayda_signed_in()) and (author_id=(select auth.uid()) or (select public.fayda_is_moderator())));

commit;
