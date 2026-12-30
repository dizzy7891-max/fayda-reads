-- V9.9.2, after V9.9. Test on a copy first. No content deleted by installation.
begin;
create schema if not exists fayda_removal_private;
revoke all on schema fayda_removal_private from public,anon,authenticated;
grant usage on schema fayda_removal_private to anon,authenticated;
create table if not exists fayda_removal_private.hidden (
 kind text not null, entity_id text not null, primary key(kind,entity_id)
);
create table if not exists fayda_removal_private.journal (
 id uuid primary key default gen_random_uuid(), kind text not null, entity_id text not null,
 title text not null, action text not null, reason text not null, actor_id uuid not null, created_at timestamptz not null default now()
);
create table if not exists fayda_removal_private.requests (
 id uuid primary key default gen_random_uuid(), kind text not null, entity_id text not null,
 title text not null, reason text not null, actor_id uuid not null, status text not null default 'pending',
 created_at timestamptz not null default now(), resolved_at timestamptz, resolved_by uuid
);
alter table fayda_removal_private.hidden enable row level security;
alter table fayda_removal_private.journal enable row level security;
alter table fayda_removal_private.requests enable row level security;
revoke all on all tables in schema fayda_removal_private from public,anon,authenticated;
create or replace function fayda_removal_private.visible(k text,i text,b text default null)
returns boolean language sql stable security definer set search_path='' as $$
 select not exists(select 1 from fayda_removal_private.hidden h where (h.kind=k and h.entity_id=i) or (b is not null and h.kind='book' and h.entity_id=b))
$$;
revoke all on function fayda_removal_private.visible(text,text,text) from public,anon,authenticated;
grant execute on function fayda_removal_private.visible(text,text,text) to anon,authenticated;
-- Restrictive policies combine with, rather than replace, existing read restrictions.
drop policy if exists removal_visibility_v992 on public.fayda_heritage;
create policy removal_visibility_v992 on public.fayda_heritage as restrictive for select to anon,authenticated
 using (fayda_removal_private.visible('corpus',id::text,edition->>'book_id'));
drop policy if exists removal_visibility_v992 on public.fayda_stories;
create policy removal_visibility_v992 on public.fayda_stories as restrictive for select to anon,authenticated
 using (fayda_removal_private.visible('story',id::text));
-- Published stories and their public dependent data must be hidden together.
do $$
declare t text;
begin
 foreach t in array array['fayda_comments','fayda_likes','fayda_featured','fayda_clubs','fayda_releases'] loop
  if to_regclass('public.'||t) is not null then
   execute format('drop policy if exists removal_visibility_v992 on public.%I',t);
   execute format('create policy removal_visibility_v992 on public.%I as restrictive for select to anon,authenticated using (fayda_removal_private.visible(''story'',story_id::text))',t);
  end if;
 end loop;
end $$;
-- Historical source tables: preserve existing SELECT policies; if RLS was off,
-- enable it with the former public read semantics (table grants still apply).
do $$
declare t text; r boolean;
begin
 foreach t in array array['works','verses'] loop
  select c.relrowsecurity into r from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname=t and c.relkind in ('r','p');
  if not found then raise exception 'Missing historical archive table: %',t; end if;
  if not r then
   execute format('alter table public.%I enable row level security',t);
   execute format('create policy archive_existing_read_v992 on public.%I for select to anon,authenticated using (true)',t);
  end if;
  execute format('revoke delete on public.%I from public,anon,authenticated',t);
  execute format('drop policy if exists removal_visibility_v992 on public.%I',t);
  execute format('create policy removal_visibility_v992 on public.%I as restrictive for select to anon,authenticated using (fayda_removal_private.visible(''archive'',%I::text))',t,case when t='works' then 'id' else 'work_id' end);
 end loop;
end $$;
-- Prevent an old editorial action changing the publication state behind a withdrawal.
create or replace function fayda_removal_private.guard_hidden_corpus() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if new.status is distinct from old.status and not fayda_removal_private.visible('corpus',old.id::text,old.book_id::text) then
  raise exception 'Restaurer le texte ou son recueil avant de changer son état éditorial';
 end if;
 return new;
end $$;
revoke all on function fayda_removal_private.guard_hidden_corpus() from public,anon,authenticated;
drop trigger if exists removal_hidden_guard_v992 on public.fayda_corpus;
create trigger removal_hidden_guard_v992 before update on public.fayda_corpus for each row execute function fayda_removal_private.guard_hidden_corpus();
-- If historical verse revisions/comments exist, prevent direct reading of a hidden verse.
do $$
declare t text; r boolean;
begin
 foreach t in array array['verse_comments','verse_revisions'] loop
  if exists(select 1 from information_schema.columns where table_schema='public' and table_name=t and column_name='verse_id') then
   select c.relrowsecurity into r from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname=t and c.relkind in ('r','p');
   if not found then continue;end if;
   if not r then
    execute format('alter table public.%I enable row level security',t);
    execute format('create policy archive_existing_read_v992 on public.%I for select to anon,authenticated using (true)',t);
   end if;
   execute format('drop policy if exists removal_visibility_v992 on public.%I',t);
   execute format('create policy removal_visibility_v992 on public.%I as restrictive for select to anon,authenticated using (exists(select 1 from public.verses v where v.id=verse_id))',t);
  end if;
 end loop;
end $$;
-- Preserve the existing decision history after deletion of the content row.
alter table public.fayda_editorial_log drop constraint if exists fayda_editorial_log_corpus_id_fkey;
-- Helpers never exposed directly as RPCs.
create or replace function fayda_removal_private.snapshot(k text,i text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare w jsonb; parts jsonb:='[]'; sections jsonb:='[]'; sources jsonb:='[]'; placements jsonb:='[]'; links jsonb:='[]'; proposals jsonb:='[]'; ids uuid[]:='{}'; col text;
begin
 if k='corpus' then
  select to_jsonb(c),array[c.id] into w,ids from public.fayda_corpus c where c.id::text=i;
 elsif k='book' then
  select to_jsonb(b) into w from public.fayda_books b where b.id::text=i;
  select coalesce(jsonb_agg(to_jsonb(c) order by c.book_position,c.id),'[]'),coalesce(array_agg(c.id),'{}') into parts,ids from public.fayda_corpus c where c.book_id::text=i;
  select coalesce(jsonb_agg(to_jsonb(s) order by s.id),'[]') into sections from public.fayda_library_sections s where s.book_id::text=i;
  select coalesce(jsonb_agg(to_jsonb(s) order by s.id),'[]') into sources from public.fayda_bibliographic_sources s where s.book_id::text=i;
 elsif k='archive' then
  select to_jsonb(a) into w from public.works a where a.id::text=i;
  select coalesce(jsonb_agg(to_jsonb(v) order by v.id),'[]') into parts from public.verses v where v.work_id::text=i;
 elsif k='story' then
  select to_jsonb(s) into w from public.fayda_stories s where s.id::text=i and s.status='published';
  select coalesce(jsonb_agg(to_jsonb(r) order by r.id),'[]') into parts from public.fayda_releases r where r.story_id::text=i;
 else raise exception 'Catégorie invalide'; end if;
 if w is null then raise exception 'Œuvre indisponible'; end if;
 if k in ('corpus','book') then
  select coalesce(jsonb_agg(to_jsonb(p) order by p.corpus_id),'[]') into placements from public.fayda_library_placements p where p.corpus_id=any(ids);
  select coalesce(jsonb_agg(to_jsonb(l) order by l.corpus_id,l.source_id),'[]') into links from public.fayda_source_links l where l.corpus_id=any(ids);
  select column_name into col from information_schema.columns where table_schema='public' and table_name='fayda_translation_proposals' and column_name in ('corpus_id','heritage_id') order by column_name limit 1;
  if col is not null then execute format('select coalesce(jsonb_agg(to_jsonb(p) order by p.id),''[]'') from public.fayda_translation_proposals p where p.%I=any($1)',col) into proposals using ids; end if;
 end if;
 return jsonb_build_object('format','faydareads-removal-v992','kind',k,'id',i,'work',w,'parts',parts,'sections',sections,'sources',sources,'placements',placements,'source_links',links,'translation_proposals',proposals);
end $$;
revoke all on function fayda_removal_private.snapshot(text,text) from public,anon,authenticated;

create or replace function fayda_removal_private.dispatch(op text,k text,i text,reason text,confirmation text,checksum text,query text,offset_n integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r text:=public.fayda_editorial_role(); snap jsonb; w jsonb; title text; result jsonb; ids uuid[]:='{}'; col text; t text; req uuid; n integer;
begin
 if auth.uid() is null or coalesce(r,'') not in ('admin','editor','reviewer') then raise exception 'Accès réservé'; end if;
 if op='list' then
  if k not in ('book','corpus','archive','story') then raise exception 'Catégorie invalide';end if;
  select coalesce(jsonb_agg(to_jsonb(x)),'[]') into result from (
   select a.*,not fayda_removal_private.visible(k,a.id,a.book_id) as hidden from (
    select c.id::text id,c.title,c.author,c.status,c.book_id::text book_id,jsonb_array_length(c.reviewed->'verses') as count from public.fayda_corpus c where k='corpus'
    union all select b.id::text,b.title,b.author,'ouvrage',null,(select count(*)::int from public.fayda_corpus c where c.book_id=b.id) from public.fayda_books b where k='book'
    union all select a.id::text,coalesce(nullif(to_jsonb(a)->>'title_phonetic',''),nullif(to_jsonb(a)->>'title_fr',''),nullif(to_jsonb(a)->>'title_ar',''),to_jsonb(a)->>'title',a.id::text),coalesce(to_jsonb(a)->>'author_name',''),'archive',null,(select count(*)::int from public.verses v where v.work_id=a.id) from public.works a where k='archive'
    union all select s.id::text,s.title,coalesce(p.display_name,''),s.status,null,jsonb_array_length(s.chapters) from public.fayda_stories s left join public.fayda_profiles p on p.id=s.author_id where k='story' and s.status='published'
   ) a where concat_ws(' ',a.title,a.author,a.id) ilike '%'||left(coalesce(query,''),150)||'%' order by a.title,a.id limit 30 offset greatest(0,coalesce(offset_n,0))
  ) x;
  return result;
 end if;
 if op='requests' then
  select coalesce(jsonb_agg(to_jsonb(x)),'[]') into result from (select * from fayda_removal_private.requests where r='admin' or actor_id=auth.uid() order by created_at desc limit 100) x;
  return result;
 end if;
 if op='journal' then
  if r<>'admin' then raise exception 'Administrateur principal requis';end if;
  select coalesce(jsonb_agg(to_jsonb(x)),'[]') into result from (select * from fayda_removal_private.journal order by created_at desc limit 100) x;
  return result;
 end if;
 if op='dismiss' then
  if r<>'admin' then raise exception 'Administrateur principal requis';end if;
  if char_length(btrim(coalesce(reason,''))) not between 3 and 1000 then raise exception 'Motif requis';end if;
  update fayda_removal_private.requests set status='dismissed',resolved_at=now(),resolved_by=auth.uid() where id::text=i and status='pending' returning id into req;
  if req is null then raise exception 'Demande indisponible';end if;
  insert into fayda_removal_private.journal(kind,entity_id,title,action,reason,actor_id) select q.kind,q.entity_id,q.title,'dismiss',btrim(reason),auth.uid() from fayda_removal_private.requests q where q.id=req;
  return '{}'::jsonb;
 end if;
 if op not in ('request','backup','withdraw','restore','delete') then raise exception 'Action invalide'; end if;
 if op<>'request' and r<>'admin' then raise exception 'Administrateur principal requis';end if;
 if k not in ('book','corpus','archive','story') or coalesce(i,'')='' then raise exception 'Cible invalide';end if;
 if op<>'backup' and char_length(btrim(coalesce(reason,''))) not between 3 and 1000 then raise exception 'Motif requis (3 à 1000 caractères)';end if;
 -- Serialize removals and lock the target before verifying the backup.
 if op in ('withdraw','restore','delete') then
  perform pg_advisory_xact_lock(992,1);
  if k='corpus' then perform 1 from public.fayda_corpus where id::text=i for update;
  elsif k='book' then
   perform 1 from public.fayda_books where id::text=i for update;
   perform 1 from public.fayda_corpus where book_id::text=i for update;
  elsif k='archive' then
   perform 1 from public.works where id::text=i for update;
   perform 1 from public.verses where work_id::text=i for update;
  else perform 1 from public.fayda_stories where id::text=i and status='published' for update; perform 1 from public.fayda_releases where story_id::text=i for update; end if;
  if k in ('corpus','book') then
   select coalesce(array_agg(c.id),'{}') into ids from public.fayda_corpus c where (k='corpus' and c.id::text=i) or (k='book' and c.book_id::text=i);
   perform 1 from public.fayda_source_links where corpus_id=any(ids) for update;
   perform 1 from public.fayda_library_placements where corpus_id=any(ids) for update;
   if k='book' then perform 1 from public.fayda_library_sections where book_id::text=i for update; perform 1 from public.fayda_bibliographic_sources where book_id::text=i for update;end if;
   select column_name into col from information_schema.columns where table_schema='public' and table_name='fayda_translation_proposals' and column_name in ('corpus_id','heritage_id') order by column_name limit 1;
   if col is not null then execute format('select 1 from public.fayda_translation_proposals where %I=any($1) for update',col) using ids;end if;
  end if;
 end if;
 snap:=fayda_removal_private.snapshot(k,i); w:=snap->'work';
 title:=coalesce(nullif(w->>'title',''),nullif(w->>'title_phonetic',''),nullif(w->>'title_fr',''),nullif(w->>'title_ar',''),i);
 if op='backup' then return jsonb_build_object('snapshot',snap,'checksum',md5(snap::text)); end if;
 if op='request' then
  insert into fayda_removal_private.requests(kind,entity_id,title,reason,actor_id) values(k,i,title,btrim(reason),auth.uid());
  return '{}'::jsonb;
 end if;
 if op='withdraw' then
  if confirmation is distinct from 'RETIRER' then raise exception 'Confirmation requise';end if;
  insert into fayda_removal_private.hidden values(k,i) on conflict do nothing;
 elsif op='restore' then
  if confirmation is distinct from 'RESTAURER' then raise exception 'Confirmation requise';end if;
  delete from fayda_removal_private.hidden where kind=k and entity_id=i;
  if not found then raise exception 'Retrait individuel introuvable (vérifier le recueil)';end if;
 elsif op='delete' then
  if confirmation is distinct from 'SUPPRIMER' or checksum is distinct from md5(snap::text) then raise exception 'Confirmation ou sauvegarde périmée : télécharger une nouvelle sauvegarde';end if;
  if k in ('corpus','book') then
   select coalesce(array_agg(c.id),'{}') into ids from public.fayda_corpus c where (k='corpus' and c.id::text=i) or (k='book' and c.book_id::text=i);
   if to_regclass('public.fayda_audio') is not null then execute 'update public.fayda_audio set heritage_id=null where heritage_id=any($1)' using ids;end if;
   select column_name into col from information_schema.columns where table_schema='public' and table_name='fayda_translation_proposals' and column_name in ('corpus_id','heritage_id') order by column_name limit 1;
   if col is not null then execute format('delete from public.fayda_translation_proposals where %I=any($1)',col) using ids;end if;
   delete from public.fayda_source_links where corpus_id=any(ids);
   delete from public.fayda_corpus where id=any(ids);
   delete from fayda_removal_private.hidden where kind='corpus' and entity_id=any(ids::text[]);
   if k='book' then
    delete from public.fayda_bibliographic_sources where book_id::text=i;
    delete from public.fayda_library_sections where book_id::text=i;
    delete from public.fayda_books where id::text=i;
   end if;
  elsif k='archive' then
   -- Known legacy dependents only; unexpected restrictive FKs abort the whole operation.
   foreach t in array array['verse_comments','verse_revisions'] loop
    if exists(select 1 from information_schema.columns where table_schema='public' and table_name=t and column_name='verse_id') then
     execute format('delete from public.%I d using public.verses v where d.verse_id=v.id and v.work_id::text=$1',t) using i;
    end if;
   end loop;
   delete from public.verses where work_id::text=i;
   delete from public.works where id::text=i;
  else delete from public.fayda_stories where id::text=i and status='published'; end if;
  delete from fayda_removal_private.hidden where kind=k and entity_id=i;
 end if;
 insert into fayda_removal_private.journal(kind,entity_id,title,action,reason,actor_id) values(k,i,title,op,btrim(reason),auth.uid());
 if op in ('withdraw','delete') then
  update fayda_removal_private.requests set status='resolved',resolved_at=now(),resolved_by=auth.uid() where status='pending' and (kind=k and entity_id=i or k='book' and kind='corpus' and entity_id=any(ids::text[]));
 end if;
 return '{}'::jsonb;
end $$;
revoke all on function fayda_removal_private.dispatch(text,text,text,text,text,text,text,integer) from public,anon,authenticated;
grant execute on function fayda_removal_private.dispatch(text,text,text,text,text,text,text,integer) to authenticated;
create or replace function public.fayda_removal_v992(p_op text,p_kind text default '',p_id text default '',p_reason text default '',p_confirmation text default '',p_checksum text default '',p_query text default '',p_offset integer default 0)
returns jsonb language sql security invoker set search_path='' as $$
 select fayda_removal_private.dispatch(p_op,p_kind,p_id,p_reason,p_confirmation,p_checksum,p_query,p_offset)
$$;
revoke all on function public.fayda_removal_v992(text,text,text,text,text,text,text,integer) from public,anon,authenticated;
grant execute on function public.fayda_removal_v992(text,text,text,text,text,text,text,integer) to authenticated;
commit;
