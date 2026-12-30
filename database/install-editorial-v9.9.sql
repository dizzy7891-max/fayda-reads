-- V9.9: validation finale par l'unique administrateur existant.
-- Installation manuelle après V9.8. Ne modifie aucun contenu, rôle ou compte.
begin;
lock table public.fayda_admins in share row exclusive mode;
do $$ begin
 if (select count(*) from public.fayda_admins) <> 1 then
  raise exception 'V9.9 requires exactly one existing administrator; inspect fayda_admins before retrying';
 end if;
end $$;
create unique index if not exists fayda_single_principal_admin_v99 on public.fayda_admins ((true));
alter table public.fayda_editorial_log add column if not exists note text not null default '';
create or replace function public.fayda_corpus_transition() returns trigger language plpgsql security invoker set search_path='' as $$
declare r text:=public.fayda_editorial_role(); i int;
begin
 if r is null then raise exception 'Staff role required';end if;
 if (new.original,new.source_id,new.id,new.imported_by,new.created_at) is distinct from (old.original,old.source_id,old.id,old.imported_by,old.created_at) then raise exception 'Source immutable';end if;
 if new.reviewed-'verses' is distinct from old.original-'verses' or jsonb_array_length(new.reviewed->'verses')<>jsonb_array_length(old.original->'verses') then raise exception 'Source metadata immutable';end if;
 for i in 0..jsonb_array_length(old.original->'verses')-1 loop
  if (new.reviewed->'verses'->i)-'transliteration'-'translations' is distinct from (old.original->'verses'->i)-'transliteration'-'translations' then raise exception 'Source verse immutable';end if;
 end loop;
 if r in ('admin','editor') and old.status in ('draft','rejected') and new.status in ('draft','pending') then
  new.reviewed_by:=null;new.decision_note:='';new.submitted_by:=case when new.status='pending' then auth.uid() else null end;
 elsif r in ('editor','reviewer') and old.status='pending' and new.status='pending' then
  if (new.reviewed,new.collection,new.author) is distinct from (old.reviewed,old.collection,old.author) or char_length(btrim(new.decision_note))=0 then raise exception 'Recommendation requires a note without rewrite';end if;
  new.reviewed_by:=null;
 elsif r='admin' and old.status in ('draft','rejected','pending') and new.status='approved' then
  if old.status='pending' and (new.reviewed,new.collection,new.author) is distinct from (old.reviewed,old.collection,old.author) then raise exception 'Decision cannot rewrite pending text';end if;
  new.reviewed_by:=auth.uid();
 elsif r='admin' and old.status='pending' and new.status='rejected' then
  if (new.reviewed,new.collection,new.author) is distinct from (old.reviewed,old.collection,old.author) then raise exception 'Decision cannot rewrite text';end if;
  if new.status='rejected' and char_length(btrim(new.decision_note))=0 then raise exception 'Reason required';end if;
  new.reviewed_by:=(select auth.uid());
 elsif r='admin' and ((old.status='approved' and new.status='published') or (old.status='published' and new.status='approved')) then
  if (new.reviewed,new.collection,new.author,new.decision_note) is distinct from (old.reviewed,old.collection,old.author,old.decision_note) then raise exception 'Approved data immutable';end if;
  if new.status='published' and (old.reviewed_by is null or old.collection='Non classé') then raise exception 'Review and collection required';end if;
 else raise exception 'Invalid editorial transition';end if;
 new.updated_at:=now();return new;
end $$;
create or replace function fayda_internal.record_editorial() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Authenticated actor required';end if;
 if tg_op='INSERT' then insert into public.fayda_editorial_log(corpus_id,actor_id,from_status,to_status,note) values(new.id,auth.uid(),'new',new.status,new.decision_note);
 elsif old.status is distinct from new.status or old.decision_note is distinct from new.decision_note then insert into public.fayda_editorial_log(corpus_id,actor_id,from_status,to_status,note) values(new.id,auth.uid(),old.status,new.status,new.decision_note);end if;
 return new;
end $$;

-- Optional recommendation remains pending; no other role can approve, reject or publish a corpus.
-- Both steps happen in the same transaction, using existing projection and audit triggers.
create or replace function public.fayda_validate_publish_v99(p_id uuid,p_expected timestamptz,p_reviewed jsonb,p_collection text,p_author text,p_note text,p_audio_url text,p_audio_cues jsonb)
returns public.fayda_corpus language plpgsql security invoker set search_path='' as $$
declare c public.fayda_corpus%rowtype;
begin
 if not coalesce(public.fayda_is_admin(),false) then raise exception 'Principal administrator required'; end if;
 update public.fayda_corpus set status='approved', reviewed=p_reviewed,collection=p_collection,author=p_author,decision_note=coalesce(p_note,''),audio_url=p_audio_url,audio_cues=p_audio_cues
 where id=p_id and updated_at=p_expected and status in ('draft','rejected','pending') returning * into c;
 if not found then raise exception 'Stale or unavailable draft';end if;
 update public.fayda_corpus set status='published' where id=p_id returning * into c;
 if not found then raise exception 'Publication refused';end if;
 return c;
end $$;
revoke all on function public.fayda_validate_publish_v99(uuid,timestamptz,jsonb,text,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.fayda_validate_publish_v99(uuid,timestamptz,jsonb,text,text,text,text,jsonb) to authenticated;
create or replace function public.fayda_story_transition() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.author_id is distinct from old.author_id or new.id is distinct from old.id or new.created_at is distinct from old.created_at then raise exception 'Immutable story identity';end if;
 if (select auth.uid())=old.author_id and old.status in ('draft','rejected') and new.status in ('draft','pending') then
  new.published_at:=null;new.last_chapter_at:=null;
 elsif (select public.fayda_is_admin()) and
  ((old.status='pending' and new.status in ('published','rejected')) or (old.author_id=auth.uid() and old.status in ('draft','rejected') and new.status='published') or (old.status='published' and new.status='rejected')) then
  if (new.title,new.synopsis,new.category,new.language,new.chapters,new.cover_style) is distinct from (old.title,old.synopsis,old.category,old.language,old.chapters,old.cover_style) then raise exception 'Moderation must not rewrite author content';end if;
  new.published_at:=case when new.status='published' then now() else null end;new.last_chapter_at:=null;
 elsif (select public.fayda_is_admin()) and old.status='published' and new.status='published' and old.challenge_id is null then
  if (new.title,new.synopsis,new.category,new.language,new.cover_style,new.challenge_id) is distinct from (old.title,old.synopsis,old.category,old.language,old.cover_style,old.challenge_id) or not exists(
   select 1 from public.fayda_releases r where r.story_id=old.id and r.author_id=old.author_id and r.status='published'
   and r.base_edition=old.published_at and r.base_count=jsonb_array_length(old.chapters)
   and new.chapters=old.chapters||jsonb_build_array(r.chapter)
  ) then raise exception 'Only the approved next chapter can be appended';end if;
  new.published_at:=old.published_at;new.last_chapter_at:=now();
 else raise exception 'Invalid editorial transition';end if;
 new.updated_at:=now();return new;
end $$;
create or replace function public.fayda_release_guard() returns trigger language plpgsql security invoker set search_path='' as $$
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
  elsif public.fayda_is_admin() and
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

drop policy if exists fayda_stories_moderate on public.fayda_stories;
create policy fayda_stories_moderate on public.fayda_stories for update to authenticated
 using ((select public.fayda_is_admin()) and (status in ('pending','published') or (author_id=(select auth.uid()) and status in ('draft','rejected'))))
 with check ((select public.fayda_is_admin()) and status in ('published','rejected'));
drop policy if exists release_moderate on public.fayda_releases;
create policy release_moderate on public.fayda_releases for update to authenticated using ((select public.fayda_is_admin()) and status in ('pending','approved'))
 with check ((select public.fayda_is_admin()) and status in ('approved','published','rejected'));
drop policy if exists story_principal_read_v99 on public.fayda_stories;
create policy story_principal_read_v99 on public.fayda_stories for select to authenticated using ((select public.fayda_is_admin()) and status in ('pending','rejected'));
drop policy if exists release_principal_read_v99 on public.fayda_releases;
create policy release_principal_read_v99 on public.fayda_releases for select to authenticated using ((select public.fayda_is_admin()) and status in ('pending','approved','published','rejected'));
create or replace function public.fayda_remove_reported_story_v8(report_id uuid, reason text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare r public.fayda_story_reports%rowtype; removed uuid;
begin
 if not public.fayda_is_admin() or not public.fayda_can_participate() or char_length(btrim(coalesce(reason,''))) not between 3 and 1000 then raise exception 'Moderator and reason required';end if;
 select * into r from public.fayda_story_reports where id=report_id for update;
 if not found or r.status<>'open' or r.reporter_id=auth.uid() then raise exception 'Independent open report required';end if;
 update public.fayda_stories set status='rejected' where id=r.story_id and status='published' and author_id<>auth.uid() returning id into removed;
 if removed is null then raise exception 'Published work withdrawal refused';end if;
 update public.fayda_story_reports set status='reviewed',review_note=reason where id=r.id;
 if not found then raise exception 'Report decision refused';end if;
 return removed;
end $$;

create table if not exists public.fayda_community_decisions_v99 (
 id bigint generated always as identity primary key,
 entity text not null check(entity in ('fayda_stories','fayda_releases')),
 entity_id uuid not null,actor_id uuid not null,from_status text not null,to_status text not null,
 created_at timestamptz not null default now()
);
alter table public.fayda_community_decisions_v99 enable row level security;
revoke all on public.fayda_community_decisions_v99 from public,anon,authenticated;
grant select on public.fayda_community_decisions_v99 to authenticated;
drop policy if exists community_decisions_admin_v99 on public.fayda_community_decisions_v99;
create policy community_decisions_admin_v99 on public.fayda_community_decisions_v99 for select to authenticated using ((select public.fayda_is_admin()));
create or replace function fayda_internal.record_community_decision_v99() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status is distinct from old.status then
  if auth.uid() is null then raise exception 'Authenticated actor required';end if;
  insert into public.fayda_community_decisions_v99(entity,entity_id,actor_id,from_status,to_status) values(tg_table_name,new.id,auth.uid(),old.status,new.status);
 end if;
 return new;
end $$;
revoke all on function fayda_internal.record_community_decision_v99() from public,anon,authenticated;
drop trigger if exists story_decision_v99 on public.fayda_stories;
create trigger story_decision_v99 after update on public.fayda_stories for each row execute function fayda_internal.record_community_decision_v99();
drop trigger if exists release_decision_v99 on public.fayda_releases;
create trigger release_decision_v99 after update on public.fayda_releases for each row execute function fayda_internal.record_community_decision_v99();
-- Support either installed generation of the translation module.
do $migration$ begin
 if to_regprocedure('public.fayda_translation_proposal_v7()') is not null then
  execute $ddl$create or replace function public.fayda_translation_proposal_v7() returns trigger language plpgsql security invoker set search_path='' as $$
declare c public.fayda_corpus%rowtype; v jsonb; idx int; path text[]; current_value text;
begin
 if tg_op='UPDATE' then
  if not coalesce(public.fayda_is_admin(),false) or old.status<>'pending' or new.status not in ('accepted','rejected') or char_length(btrim(new.review_note))=0 then raise exception 'Principal administrator decision and reason required';end if;
  new.reviewed_by:=auth.uid();new.reviewed_at:=now();
  if new.status='rejected' then return new;end if;
 end if;
 if tg_op='INSERT' then
  select * into c from public.fayda_corpus where id=new.corpus_id;
 else
  select * into c from public.fayda_corpus where id=new.corpus_id for update;
 end if;
 if not found or c.status<>'draft' then raise exception 'Draft required';end if;
 select value,(ordinality-1)::int into v,idx from jsonb_array_elements(c.reviewed->'verses') with ordinality where value->>'id'=new.passage_id;
 if not found then raise exception 'Unknown passage';end if;
 if new.field='phonetic' then path:=array['verses',idx::text,'transliteration'];else path:=array['verses',idx::text,'translations',new.field];end if;
 current_value:=c.reviewed#>>path;
 if tg_op='INSERT' then
  new.base_value:=current_value;return new;
 end if;
 if current_value is distinct from old.base_value then raise exception 'Translation changed; create a new proposal';end if;
 update public.fayda_corpus set reviewed=jsonb_set(c.reviewed,path,to_jsonb(new.suggestion),true) where id=c.id;
 if not found then raise exception 'Corpus update refused';end if;
 return new;
end $$;$ddl$;
  execute 'drop policy if exists proposals_decide on public.fayda_translation_proposals';
  execute 'create policy proposals_decide on public.fayda_translation_proposals for update to authenticated using ((select public.fayda_is_admin()) and status=''pending'') with check ((select public.fayda_is_admin()) and status in (''accepted'',''rejected'') and reviewed_by=(select auth.uid()))';
 elsif to_regprocedure('public.fayda_translation_review_v47()') is not null then
  execute 'drop policy if exists translation_review on public.fayda_translation_proposals';
  execute 'create policy translation_review on public.fayda_translation_proposals for update to authenticated using ((select public.fayda_is_admin()) and status=''pending'') with check ((select public.fayda_is_admin()) and status in (''accepted'',''rejected''))';
 end if;
end $migration$;
commit;
