-- Manual additive installation after V2.8. Test on a backup/staging database first.
begin;
-- Existing comments remain general. A chapter anchor belongs to a single published edition.
alter table public.fayda_comments add column chapter_index integer, add column chapter_edition timestamptz;
alter table public.fayda_comments add constraint fayda_comment_chapter_shape check (
 (chapter_index is null and chapter_edition is null) or
 (chapter_index is not null and chapter_index between 0 and 29 and chapter_edition is not null)
);
grant insert(chapter_index,chapter_edition) on public.fayda_comments to authenticated;
drop policy fayda_comments_insert on public.fayda_comments;
create policy fayda_comments_insert on public.fayda_comments for insert to authenticated
 with check ((select public.fayda_signed_in()) and author_id=(select auth.uid()) and exists (
 select 1 from public.fayda_stories s where s.id=story_id and s.status='published'
 and (chapter_index is null or (chapter_index < jsonb_array_length(s.chapters) and chapter_edition=s.published_at))
 ));
create index fayda_comments_chapter_idx on public.fayda_comments(story_id,chapter_index,chapter_edition,created_at desc);

create table public.fayda_clubs(
 id uuid primary key default gen_random_uuid(),
 story_id uuid not null references public.fayda_stories(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 3 and 120),
 goal text not null check(char_length(btrim(goal)) between 10 and 1500),
 closed boolean not null default false,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create table public.fayda_club_members(
 club_id uuid not null references public.fayda_clubs(id) on delete cascade,
 user_id uuid not null references public.fayda_profiles(id) on delete cascade,
 joined_at timestamptz not null default now(),
 primary key(club_id,user_id)
);
create index fayda_clubs_story_idx on public.fayda_clubs(story_id);
create index fayda_club_members_user_idx on public.fayda_club_members(user_id);
alter table public.fayda_clubs enable row level security;
alter table public.fayda_club_members enable row level security;
revoke all on public.fayda_clubs,public.fayda_club_members from public,anon,authenticated;
grant select(id,story_id,title,goal,closed,created_at) on public.fayda_clubs to anon,authenticated;
grant insert(story_id,title,goal,created_by),update(closed) on public.fayda_clubs to authenticated;
grant select,delete on public.fayda_club_members to authenticated;
grant insert(club_id,user_id) on public.fayda_club_members to authenticated;
create policy club_read on public.fayda_clubs for select to anon,authenticated using (
 exists(select 1 from public.fayda_stories s where s.id=story_id and s.status='published')
);
create policy club_moderator_read on public.fayda_clubs for select to authenticated using ((select public.fayda_is_moderator()));
create policy club_create on public.fayda_clubs for insert to authenticated with check (
 (select public.fayda_is_moderator()) and created_by=(select auth.uid()) and not closed
 and exists(select 1 from public.fayda_stories s where s.id=story_id and s.status='published')
);
create policy club_close on public.fayda_clubs for update to authenticated using (
 (select public.fayda_is_moderator()) and not closed
) with check ((select public.fayda_is_moderator()) and closed);
create policy club_members_own on public.fayda_club_members for select to authenticated using (
 (select public.fayda_signed_in()) and user_id=(select auth.uid())
);
create policy club_members_join on public.fayda_club_members for insert to authenticated with check (
 (select public.fayda_signed_in()) and user_id=(select auth.uid())
 and exists(select 1 from public.fayda_clubs c join public.fayda_stories s on s.id=c.story_id
 where c.id=club_id and not c.closed and s.status='published')
);
create policy club_members_leave on public.fayda_club_members for delete to authenticated using (
 (select public.fayda_signed_in()) and user_id=(select auth.uid())
);
commit;
