-- Manual additive migration after V13.2. No changes to corpus or publications.
begin;
create table if not exists public.fayda_report_events_v133 (
 id uuid primary key default gen_random_uuid(),
 report_id uuid not null references public.fayda_heritage_reports_v132(id) on delete cascade,
 kind text not null check(kind in ('submitted','reviewing','accepted','rejected','followup')),
 note text not null default '' check(char_length(note)<=2000),
 source_reference text not null default '' check(char_length(source_reference)<=1000),
 actor_id uuid default auth.uid(),
 occurred_at timestamptz not null default now(),
 read_at timestamptz,
 check(kind<>'followup' or (char_length(btrim(note))>=5 and char_length(btrim(source_reference))>=3))
);
create unique index if not exists fayda_event_once_v133 on public.fayda_report_events_v133(report_id,kind) where kind<>'followup';
create index if not exists fayda_event_history_v133 on public.fayda_report_events_v133(report_id,occurred_at desc,id desc);
alter table public.fayda_report_events_v133 enable row level security;
revoke all on public.fayda_report_events_v133 from public,anon,authenticated;
grant select on public.fayda_report_events_v133 to authenticated;
grant insert(report_id,kind,note,source_reference) on public.fayda_report_events_v133 to authenticated;
grant update(read_at) on public.fayda_report_events_v133 to authenticated;
drop policy if exists event_read_v133 on public.fayda_report_events_v133;
create policy event_read_v133 on public.fayda_report_events_v133 for select to authenticated using (
 exists(select 1 from public.fayda_heritage_reports_v132 r where r.id=report_id));
drop policy if exists event_followup_v133 on public.fayda_report_events_v133;
create policy event_followup_v133 on public.fayda_report_events_v133 for insert to authenticated with check (
 kind='followup' and actor_id=(select auth.uid()) and (select public.fayda_editorial_role())='admin'
 and (select public.fayda_can_participate()) and exists(select 1 from public.fayda_heritage_reports_v132 r where r.id=report_id and r.status='accepted'));
drop policy if exists event_seen_v133 on public.fayda_report_events_v133;
create policy event_seen_v133 on public.fayda_report_events_v133 for update to authenticated using (
 read_at is null and kind<>'submitted' and exists(select 1 from public.fayda_heritage_reports_v132 r where r.id=report_id and r.reporter_id=(select auth.uid())))
 with check (read_at is not null and exists(select 1 from public.fayda_heritage_reports_v132 r where r.id=report_id and r.reporter_id=(select auth.uid())));
create or replace function public.fayda_event_seen_guard_v133() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if old.read_at is not null or new.read_at is null then raise exception 'Invalid receipt'; end if;
 new.read_at:=now();return new;
end $$;
revoke all on function public.fayda_event_seen_guard_v133() from public,anon,authenticated;
drop trigger if exists event_seen_guard_v133 on public.fayda_report_events_v133;
create trigger event_seen_guard_v133 before update on public.fayda_report_events_v133 for each row execute function public.fayda_event_seen_guard_v133();
-- A restricted trigger writes the events atomically with existing guarded report transitions.
create or replace function public.fayda_report_event_v133() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
  insert into public.fayda_report_events_v133(report_id,kind,actor_id,occurred_at,read_at) values(new.id,'submitted',new.reporter_id,new.created_at,now());
 elsif new.status is distinct from old.status then
  insert into public.fayda_report_events_v133(report_id,kind,note,actor_id,occurred_at)
  values(new.id,new.status,case when new.status='reviewing' then new.review_note else new.decision_note end,
  case when new.status='reviewing' then new.review_started_by else new.decided_by end,
  case when new.status='reviewing' then new.review_started_at else new.decided_at end);
 end if;
 return new;
end $$;
revoke all on function public.fayda_report_event_v133() from public,anon,authenticated;
drop trigger if exists report_event_v133 on public.fayda_heritage_reports_v132;
create trigger report_event_v133 after insert or update of status on public.fayda_heritage_reports_v132 for each row execute function public.fayda_report_event_v133();
-- Existing events remain visible in history, without flooding notifications.
insert into public.fayda_report_events_v133(report_id,kind,actor_id,occurred_at,read_at)
 select id,'submitted',reporter_id,created_at,now() from public.fayda_heritage_reports_v132 on conflict do nothing;
insert into public.fayda_report_events_v133(report_id,kind,note,actor_id,occurred_at,read_at)
 select id,'reviewing',review_note,review_started_by,review_started_at,now() from public.fayda_heritage_reports_v132 where review_started_at is not null on conflict do nothing;
insert into public.fayda_report_events_v133(report_id,kind,note,actor_id,occurred_at,read_at)
 select id,status,decision_note,decided_by,decided_at,now() from public.fayda_heritage_reports_v132 where status in ('accepted','rejected') and decided_at is not null on conflict do nothing;

-- Private photographic evidence. Never expose via public URL. One JPEG per report.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('fayda-report-evidence-v133','fayda-report-evidence-v133',false,800000,array['image/jpeg'])
on conflict(id) do nothing;
do $$ begin
 if not exists(select 1 from storage.buckets where id='fayda-report-evidence-v133' and public is false and file_size_limit=800000 and allowed_mime_types=array['image/jpeg']) then
  raise exception 'Existing evidence bucket has a different configuration; verify manually';
 end if;
end $$;
drop policy if exists evidence_select_v133 on storage.objects;
drop policy if exists evidence_insert_v133 on storage.objects;
drop policy if exists evidence_select_guard_v133 on storage.objects;
drop policy if exists evidence_insert_guard_v133 on storage.objects;
drop policy if exists evidence_anon_guard_v133 on storage.objects;
drop policy if exists evidence_update_guard_v133 on storage.objects;
drop policy if exists evidence_delete_guard_v133 on storage.objects;
create policy evidence_select_v133 on storage.objects for select to authenticated using (
 bucket_id='fayda-report-evidence-v133' and exists(select 1 from public.fayda_heritage_reports_v132 r where storage.objects.name=r.id::text||'.jpg'));
create policy evidence_insert_v133 on storage.objects for insert to authenticated with check (
 bucket_id='fayda-report-evidence-v133' and (select public.fayda_can_participate()) and exists(select 1 from public.fayda_heritage_reports_v132 r where storage.objects.name=r.id::text||'.jpg' and r.reporter_id=(select auth.uid()) and r.status='pending'));
-- Restrictive guards also protect against unrelated permissive storage policies.
create policy evidence_select_guard_v133 on storage.objects as restrictive for select to authenticated using (
 bucket_id<>'fayda-report-evidence-v133' or exists(select 1 from public.fayda_heritage_reports_v132 r where storage.objects.name=r.id::text||'.jpg'));
create policy evidence_insert_guard_v133 on storage.objects as restrictive for insert to authenticated with check (
 bucket_id<>'fayda-report-evidence-v133' or ((select public.fayda_can_participate()) and exists(select 1 from public.fayda_heritage_reports_v132 r where storage.objects.name=r.id::text||'.jpg' and r.reporter_id=(select auth.uid()) and r.status='pending')));
create policy evidence_anon_guard_v133 on storage.objects as restrictive for all to anon using(bucket_id<>'fayda-report-evidence-v133') with check(bucket_id<>'fayda-report-evidence-v133');
create policy evidence_update_guard_v133 on storage.objects as restrictive for update to public using(bucket_id<>'fayda-report-evidence-v133') with check(bucket_id<>'fayda-report-evidence-v133');
create policy evidence_delete_guard_v133 on storage.objects as restrictive for delete to public using(bucket_id<>'fayda-report-evidence-v133');
commit;
