-- Run once AFTER install-community-v2.1.sql, on staging first.
begin;
create table public.fayda_saved (
  user_id uuid not null references public.fayda_profiles(id) on delete cascade,
  story_id uuid not null references public.fayda_stories(id) on delete cascade,
  collection text not null check(char_length(btrim(collection)) between 1 and 80),
  created_at timestamptz not null default now(),
  primary key(user_id,collection,story_id)
);
create index fayda_saved_story_idx on public.fayda_saved(story_id);
create table public.fayda_inbox_seen (
  user_id uuid primary key references public.fayda_profiles(id) on delete cascade,
  seen_at timestamptz not null default now()
);
create table public.fayda_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.fayda_profiles(id) on delete cascade,
  story_id uuid not null references public.fayda_stories(id) on delete cascade,
  comment_id uuid references public.fayda_comments(id) on delete cascade,
  reason text not null check(reason in ('Contenu inapproprié','Erreur ou attribution','Harcèlement','Spam','Autre')),
  detail text not null default '' check(char_length(detail)<=1000),
  status text not null default 'open' check(status in ('open','resolved')),
  created_at timestamptz not null default now()
);
create unique index fayda_report_story_unique on public.fayda_reports(reporter_id,story_id) where comment_id is null;
create unique index fayda_report_comment_unique on public.fayda_reports(reporter_id,comment_id) where comment_id is not null;
create index fayda_report_queue_idx on public.fayda_reports(status,created_at);
create index fayda_report_story_idx on public.fayda_reports(story_id);
create index fayda_report_comment_idx on public.fayda_reports(comment_id);
alter table public.fayda_saved enable row level security;
alter table public.fayda_inbox_seen enable row level security;
alter table public.fayda_reports enable row level security;
revoke all on public.fayda_saved,public.fayda_inbox_seen,public.fayda_reports from public,anon,authenticated;
grant select,delete on public.fayda_saved to authenticated;
grant insert(user_id,story_id,collection) on public.fayda_saved to authenticated;
grant select on public.fayda_inbox_seen to authenticated;
grant insert(user_id,seen_at),update(seen_at) on public.fayda_inbox_seen to authenticated;
grant select on public.fayda_reports to authenticated;
grant insert(reporter_id,story_id,comment_id,reason,detail),update(status) on public.fayda_reports to authenticated;
create policy saved_read on public.fayda_saved for select to authenticated using ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create policy saved_add on public.fayda_saved for insert to authenticated with check ((select public.fayda_signed_in()) and user_id=(select auth.uid()) and exists(select 1 from public.fayda_stories s where s.id=story_id and s.status='published'));
create policy saved_remove on public.fayda_saved for delete to authenticated using ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create policy inbox_read on public.fayda_inbox_seen for select to authenticated using ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create policy inbox_insert on public.fayda_inbox_seen for insert to authenticated with check ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create policy inbox_update on public.fayda_inbox_seen for update to authenticated using ((select public.fayda_signed_in()) and user_id=(select auth.uid())) with check ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create policy reports_read on public.fayda_reports for select to authenticated using ((select public.fayda_signed_in()) and (reporter_id=(select auth.uid()) or (select public.fayda_is_moderator())));
create policy reports_insert on public.fayda_reports for insert to authenticated with check (
 (select public.fayda_signed_in()) and reporter_id=(select auth.uid()) and status='open'
 and exists(select 1 from public.fayda_stories s where s.id=story_id and s.status='published')
 and (comment_id is null or exists(select 1 from public.fayda_comments c where c.id=comment_id and c.story_id=fayda_reports.story_id)));
create policy reports_resolve on public.fayda_reports for update to authenticated using ((select public.fayda_is_moderator()) and status='open') with check ((select public.fayda_is_moderator()) and status='resolved');

-- Scores are deliberately transparent, not views or fabricated engagement.
create function public.fayda_ranked() returns table(id uuid,author_id uuid,title text,synopsis text,category text,language text,status text,published_at timestamptz,updated_at timestamptz,author jsonb,likes bigint,comments bigint)
language sql stable security invoker set search_path=''
as $$
 select s.id,s.author_id,s.title,s.synopsis,s.category,s.language,s.status,s.published_at,s.updated_at,
 jsonb_build_object('display_name',p.display_name,'bio',p.bio),
 (select count(*) from public.fayda_likes l where l.story_id=s.id) as likes,
 (select count(*) from public.fayda_comments c where c.story_id=s.id) as comments
 from public.fayda_stories s join public.fayda_profiles p on p.id=s.author_id
 where s.status='published' order by likes desc,comments desc,s.published_at desc,s.id limit 100
$$;
-- Inbox is derived from actual visible activity. No private follow graph is exposed.
create function public.fayda_inbox() returns table(event_key text,kind text,story_id uuid,title text,occurred_at timestamptz)
language sql stable security invoker set search_path=''
as $$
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
 ) e(event_key,kind,story_id,title,occurred_at) where (select public.fayda_signed_in()) order by occurred_at desc,event_key limit 100
$$;
create function public.fayda_author_stats() returns table(story_id uuid,title text,likes bigint,comments bigint)
language sql stable security invoker set search_path=''
as $$
 select s.id,s.title,(select count(*) from public.fayda_likes l where l.story_id=s.id),(select count(*) from public.fayda_comments c where c.story_id=s.id)
 from public.fayda_stories s where (select public.fayda_signed_in()) and s.author_id=(select auth.uid()) and s.status='published'
 order by s.published_at desc limit 100
$$;
revoke all on function public.fayda_ranked(),public.fayda_inbox(),public.fayda_author_stats() from public,anon,authenticated;
grant execute on function public.fayda_ranked() to anon,authenticated;
grant execute on function public.fayda_inbox(),public.fayda_author_stats() to authenticated;
commit;
