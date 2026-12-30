-- FaydaReads V8.0. Additive; execute once after V7.0 and V3.4 member management.
begin;
create table public.fayda_reader_sync (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 payload jsonb not null,
 generation uuid not null default gen_random_uuid(),
 revision bigint not null default 1 check(revision>0),
 updated_at timestamptz not null default now(),
 check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=500000
  and payload ?& array['favorites','progress','notes','passageFavorites','completed','prefs']
  and payload - array['favorites','progress','notes','passageFavorites','completed','prefs'] = '{}'::jsonb
  and jsonb_typeof(payload->'favorites')='array'
  and jsonb_typeof(payload->'progress')='object' and jsonb_typeof(payload->'notes')='object'
  and jsonb_typeof(payload->'passageFavorites')='object' and jsonb_typeof(payload->'completed')='object'
  and jsonb_typeof(payload->'prefs')='object')
);
alter table public.fayda_reader_sync enable row level security;
revoke all on public.fayda_reader_sync from public,anon,authenticated;
grant select,delete on public.fayda_reader_sync to authenticated;
grant insert(payload),update(payload) on public.fayda_reader_sync to authenticated;
create policy reader_sync_read on public.fayda_reader_sync for select to authenticated using ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create policy reader_sync_insert on public.fayda_reader_sync for insert to authenticated with check ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create policy reader_sync_update on public.fayda_reader_sync for update to authenticated using ((select public.fayda_signed_in()) and user_id=(select auth.uid())) with check ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create policy reader_sync_delete on public.fayda_reader_sync for delete to authenticated using ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create function public.fayda_sync_revision_v8() returns trigger language plpgsql security invoker set search_path='' as $$
begin new.revision:=old.revision+1;new.updated_at:=now();return new;end $$;
create trigger fayda_sync_revision_v8 before update on public.fayda_reader_sync for each row execute function public.fayda_sync_revision_v8();
revoke all on function public.fayda_sync_revision_v8() from public,anon,authenticated;
create function public.fayda_save_reader_v8(expected_user uuid, expected_generation uuid, expected_revision bigint, snapshot jsonb) returns bigint
language plpgsql security invoker set search_path='' as $$
declare v bigint;
begin
 if not public.fayda_signed_in() or expected_user is distinct from auth.uid() or expected_revision is null or expected_revision<0 then raise exception 'Invalid account or revision';end if;
 if expected_revision=0 and expected_generation is null then
  insert into public.fayda_reader_sync(payload) values(snapshot) on conflict(user_id) do nothing returning revision into v;
 else
  update public.fayda_reader_sync set payload=snapshot where user_id=auth.uid() and generation=expected_generation and revision=expected_revision returning revision into v;
 end if;
 if v is null then raise exception 'Snapshot conflict; reload first' using errcode='40001';end if;
 return v;
end $$;
revoke all on function public.fayda_save_reader_v8(uuid,uuid,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.fayda_save_reader_v8(uuid,uuid,bigint,jsonb) to authenticated;

-- Confidential reports concerning already published community works.
create table public.fayda_story_reports (
 id uuid primary key default gen_random_uuid(),
 story_id uuid not null references public.fayda_stories(id) on delete cascade,
 reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 category text not null check(category in ('attribution','respect','spam','other')),
 details text not null default '' check(char_length(details)<=1500),
 status text not null default 'open' check(status in ('open','reviewed','dismissed')),
 created_at timestamptz not null default now(),
 reviewed_by uuid references auth.users(id) on delete set null,
 reviewed_at timestamptz,
 review_note text not null default '' check(char_length(review_note)<=1000),
 unique(story_id,reporter_id)
);
create index fayda_story_reports_queue_v8 on public.fayda_story_reports(status,created_at);
alter table public.fayda_story_reports enable row level security;
revoke all on public.fayda_story_reports from public,anon,authenticated;
grant select on public.fayda_story_reports to authenticated;
grant insert(story_id,category,details),update(status,review_note) on public.fayda_story_reports to authenticated;
create policy report_read_v8 on public.fayda_story_reports for select to authenticated using ((select public.fayda_signed_in()) and (reporter_id=(select auth.uid()) or (select public.fayda_is_admin()) or (select public.fayda_is_moderator())));
create policy report_add_v8 on public.fayda_story_reports for insert to authenticated with check ((select public.fayda_can_participate()) and reporter_id=(select auth.uid()) and status='open' and exists(select 1 from public.fayda_stories s where s.id=story_id and s.status='published' and s.author_id<>(select auth.uid())));
create policy report_decide_v8 on public.fayda_story_reports for update to authenticated using ((select public.fayda_signed_in()) and ((select public.fayda_is_admin()) or (select public.fayda_is_moderator())) and status='open' and reporter_id<>(select auth.uid())) with check ((select public.fayda_signed_in()) and ((select public.fayda_is_admin()) or (select public.fayda_is_moderator())) and status in ('reviewed','dismissed') and reviewed_by=(select auth.uid()) and reporter_id<>(select auth.uid()));
create function public.fayda_report_decide_v8() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if not (public.fayda_is_admin() or public.fayda_is_moderator()) or old.reporter_id=auth.uid() or old.status<>'open' or new.status not in ('reviewed','dismissed') or char_length(btrim(new.review_note))<3 then raise exception 'Independent review and note required';end if;
 -- An author may not adjudicate a report concerning their own work.
 if exists(select 1 from public.fayda_stories s where s.id=old.story_id and s.author_id=auth.uid()) then raise exception 'Independent review required';end if;
 new.reviewed_by:=auth.uid();new.reviewed_at:=now();return new;
end $$;
create trigger fayda_report_decide_v8 before update on public.fayda_story_reports for each row execute function public.fayda_report_decide_v8();
revoke all on function public.fayda_report_decide_v8() from public,anon,authenticated;
-- Separate, explicit removal by an actual moderator, with report decision in same transaction.
create function public.fayda_remove_reported_story_v8(report_id uuid, reason text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare r public.fayda_story_reports%rowtype; removed uuid;
begin
 if not public.fayda_is_moderator() or not public.fayda_can_participate() or char_length(btrim(coalesce(reason,''))) not between 3 and 1000 then raise exception 'Moderator and reason required';end if;
 select * into r from public.fayda_story_reports where id=report_id for update;
 if not found or r.status<>'open' or r.reporter_id=auth.uid() then raise exception 'Independent open report required';end if;
 update public.fayda_stories set status='rejected' where id=r.story_id and status='published' and author_id<>auth.uid() returning id into removed;
 if removed is null then raise exception 'Published work withdrawal refused';end if;
 update public.fayda_story_reports set status='reviewed',review_note=reason where id=r.id;
 if not found then raise exception 'Report decision refused';end if;
 return removed;
end $$;
revoke all on function public.fayda_remove_reported_story_v8(uuid,text) from public,anon,authenticated;
grant execute on function public.fayda_remove_reported_story_v8(uuid,text) to authenticated;
commit;
