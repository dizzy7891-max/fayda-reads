-- Additive, manual SQL migration after V13.1.1 (V10.7 schema or later).
-- No alteration of the corpus, public editions, or existing editorial policies.
begin;
create table if not exists public.fayda_heritage_reports_v132 (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 target_kind text not null check(target_kind in ('passage','text','section','book')),
 target_id uuid not null,
 passage_id text not null default '' check(char_length(passage_id)<=150),
 target_title text not null default '',
 target_book_id uuid,
 passage_snapshot jsonb,
 reason text not null check(reason in ('arabic','vocalisation','translation','transliteration','missing','classification','other')),
 detail text not null check(char_length(btrim(detail)) between 5 and 3000),
 source_reference text not null default '' check(char_length(source_reference)<=1000),
 status text not null default 'pending' check(status in ('pending','reviewing','accepted','rejected')),
 review_note text not null default '' check(char_length(review_note)<=2000),
 decision_note text not null default '' check(char_length(decision_note)<=2000),
 created_at timestamptz not null default now(),
 review_started_at timestamptz,
 review_started_by uuid,
 decided_at timestamptz,
 decided_by uuid,
 check ((target_kind='passage')=(passage_id<>''))
);
create unique index if not exists fayda_reports_open_v132 on public.fayda_heritage_reports_v132(reporter_id,target_kind,target_id,passage_id,reason) where status in ('pending','reviewing');
create index if not exists fayda_reports_owner_v132 on public.fayda_heritage_reports_v132(reporter_id,created_at desc);
create index if not exists fayda_reports_queue_v132 on public.fayda_heritage_reports_v132(status,created_at desc);
alter table public.fayda_heritage_reports_v132 enable row level security;
revoke all on public.fayda_heritage_reports_v132 from public,anon,authenticated;
grant select on public.fayda_heritage_reports_v132 to authenticated;
grant insert(target_kind,target_id,passage_id,reason,detail,source_reference) on public.fayda_heritage_reports_v132 to authenticated;
grant update(status,review_note,decision_note) on public.fayda_heritage_reports_v132 to authenticated;
drop policy if exists reports_read_v132 on public.fayda_heritage_reports_v132;
create policy reports_read_v132 on public.fayda_heritage_reports_v132 for select to authenticated using (
 (select public.fayda_signed_in()) and (reporter_id=(select auth.uid()) or (select public.fayda_editorial_role()) in ('admin','editor','reviewer')));
drop policy if exists reports_submit_v132 on public.fayda_heritage_reports_v132;
create policy reports_submit_v132 on public.fayda_heritage_reports_v132 for insert to authenticated with check (
 (select public.fayda_can_participate()) and reporter_id=(select auth.uid()) and status='pending');
drop policy if exists reports_review_v132 on public.fayda_heritage_reports_v132;
create policy reports_review_v132 on public.fayda_heritage_reports_v132 for update to authenticated using (
 (select public.fayda_editorial_role()) in ('admin','editor','reviewer') and status in ('pending','reviewing'))
 with check ((select public.fayda_editorial_role()) in ('admin','editor','reviewer'));
create or replace function public.fayda_report_guard_v132() returns trigger
language plpgsql security invoker set search_path='' as $$
declare p jsonb; t text; r text;
begin
 if tg_op='INSERT' then
  if new.target_kind in ('text','passage') then
   select h.title,h.poem,nullif(h.edition->>'book_id','')::uuid into t,p,new.target_book_id from public.fayda_heritage h where h.id=new.target_id;
   if t is null then raise exception 'Target not public'; end if;
   if new.target_kind='passage' then
    select v into new.passage_snapshot from jsonb_array_elements(p->'verses') v where v->>'id'=new.passage_id;
    if new.passage_snapshot is null then raise exception 'Passage not found'; end if;
   end if;
  elsif new.target_kind='section' then
   select s.title,s.book_id into t,new.target_book_id from public.fayda_library_sections s where s.id=new.target_id and s.status='published'
    and exists(select 1 from public.fayda_heritage h where h.edition->>'book_id'=s.book_id::text);
  elsif new.target_kind='book' then
   new.target_book_id:=new.target_id;
   select coalesce(h.edition->>'book_title',h.collection) into t from public.fayda_heritage h where h.edition->>'book_id'=new.target_id::text limit 1;
  end if;
  if t is null then raise exception 'Target not public'; end if;
  new.target_title:=t;
  return new;
 end if;
 r:=public.fayda_editorial_role();
 if r is null or r not in ('admin','editor','reviewer') then raise exception 'Editorial access required'; end if;
 if old.status='pending' and new.status='reviewing' and new.decision_note=old.decision_note then
  new.review_started_at:=now();new.review_started_by:=auth.uid();
 elsif old.status='reviewing' and new.status in ('accepted','rejected') and r='admin' and new.review_note=old.review_note and char_length(btrim(new.decision_note))>=5 then
  new.decided_at:=now();new.decided_by:=auth.uid();
 else raise exception 'Invalid editorial transition'; end if;
 return new;
end $$;
revoke all on function public.fayda_report_guard_v132() from public,anon,authenticated;
drop trigger if exists fayda_report_guard_v132 on public.fayda_heritage_reports_v132;
create trigger fayda_report_guard_v132 before insert or update on public.fayda_heritage_reports_v132 for each row execute function public.fayda_report_guard_v132();
commit;
