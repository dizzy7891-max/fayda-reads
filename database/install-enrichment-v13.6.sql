-- V13.6 : révision ciblée, aucune nouvelle publication, identité et source conservées.
-- Exécuter manuellement après V9.9.4 et les migrations déjà installées.
begin;
create table if not exists fayda_internal.enrichment_guard_v136(
 corpus_id uuid primary key, actor_id uuid not null, previous_at timestamptz not null, candidate jsonb not null
);
create table if not exists fayda_internal.enrichment_log_v136(
 id uuid primary key default gen_random_uuid(), book_id uuid not null, corpus_id uuid not null,
 actor_id uuid not null, note text not null, previous_reviewed jsonb not null, next_reviewed jsonb not null,
 created_at timestamptz not null default clock_timestamp()
);
alter table fayda_internal.enrichment_guard_v136 enable row level security;
alter table fayda_internal.enrichment_log_v136 enable row level security;
revoke all on fayda_internal.enrichment_guard_v136,fayda_internal.enrichment_log_v136 from public,anon,authenticated;
-- Only the server-side apply transaction can write this transient authorization.
create or replace function public.fayda_enrichment_guard_v136(p_id uuid,p_at timestamptz,p_candidate jsonb)
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and public.fayda_is_admin() and exists(
 select 1 from fayda_internal.enrichment_guard_v136 where corpus_id=p_id and actor_id=auth.uid()
 and previous_at=p_at and candidate=p_candidate)
$$;
revoke all on function public.fayda_enrichment_guard_v136(uuid,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function public.fayda_enrichment_guard_v136(uuid,timestamptz,jsonb) to authenticated;
create or replace function public.fayda_corpus_transition() returns trigger language plpgsql security invoker set search_path='' as $$
declare r text:=public.fayda_editorial_role(); i int;
begin
 if r is null then raise exception 'Staff role required';end if;
 if (new.original,new.source_id,new.id,new.imported_by,new.created_at) is distinct from (old.original,old.source_id,old.id,old.imported_by,old.created_at) then raise exception 'Source immutable';end if;
 if r='admin' and public.fayda_enrichment_guard_v136(old.id,old.updated_at,new.reviewed) then
  if (to_jsonb(new)-'reviewed'-'updated_at'-'title') is distinct from (to_jsonb(old)-'reviewed'-'updated_at'-'title') then raise exception 'Révision : métadonnées immuables';end if;
  new.updated_at:=clock_timestamp();return new;
 end if;
 if new.reviewed-'verses' is distinct from old.reviewed-'verses' or jsonb_array_length(new.reviewed->'verses')<>jsonb_array_length(old.reviewed->'verses') then raise exception 'Source metadata immutable';end if;
 for i in 0..jsonb_array_length(old.reviewed->'verses')-1 loop
  if (new.reviewed->'verses'->i)-'transliteration'-'translations' is distinct from (old.reviewed->'verses'->i)-'transliteration'-'translations' then raise exception 'Source verse immutable';end if;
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
-- Private planner. Exact IDs, positions, titles and verse structure; no structural changes.
create or replace function fayda_internal.enrichment_plan_v136(p_book_id uuid,p_manifest jsonb,p_arabic boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare t jsonb; c public.fayda_corpus%rowtype; incoming jsonb; previous jsonb; candidate jsonb; verse jsonb;
 i int; k text; path text[]; value text; old_value text; changes jsonb; items jsonb:='[]'; fingerprints jsonb:='[]';
 seen text[]:='{}'; positions int[]:='{}'; pos int; changed_passages int:=0; changed_texts int:=0; changed_fields int:=0;
begin
 if auth.uid() is null or not coalesce(public.fayda_is_admin(),false) then raise exception 'Administrateur principal requis.';end if;
 if not exists(select 1 from public.fayda_books where id=p_book_id) or not fayda_removal_private.visible('book',p_book_id::text) then raise exception 'Ouvrage absent ou retiré.';end if;
 if p_manifest->>'format' is distinct from 'fayda-library-v6' or octet_length(p_manifest::text)>3800000
 or jsonb_typeof(p_manifest->'texts') is distinct from 'array' then raise exception 'Format v6 invalide.';end if;
 if jsonb_array_length(p_manifest->'texts') not between 1 and 200 then raise exception '1–200 textes requis.';end if;
 for t in select x from jsonb_array_elements(p_manifest->'texts') x order by x->'poem'->>'id' loop
  incoming:=t->'poem';
  if not coalesce(public.fayda_valid_poem(incoming),false) or jsonb_typeof(t->'position') is distinct from 'number'
   or (t->>'position') !~ '^[1-9][0-9]{0,5}$|^1000000$' then raise exception 'Texte ou position invalide.';end if;
  pos:=(t->>'position')::int;
  if incoming->>'id'=any(seen) or pos=any(positions) then raise exception 'Identifiant ou position en double dans le fichier.';end if;
  seen:=array_append(seen,incoming->>'id');positions:=array_append(positions,pos);
  select * into c from public.fayda_corpus where book_id=p_book_id and source_id=incoming->>'id' and book_position=pos;
  if not found then raise exception 'Identifiant ou position introuvable dans cet ouvrage : %',incoming->>'id';end if;
  if not fayda_removal_private.visible('corpus',c.id::text,p_book_id::text) then raise exception 'Texte retiré : %',c.source_id;end if;
  if incoming->>'title_ar' is distinct from c.reviewed->>'title_ar' or jsonb_array_length(incoming->'verses')<>jsonb_array_length(c.reviewed->'verses') then raise exception 'Titre ou nombre de passages différent : %',c.source_id;end if;
  candidate:=c.reviewed; changes:='[]';
  for i in 0..jsonb_array_length(incoming->'verses')-1 loop
   verse:=incoming->'verses'->i; previous:=c.reviewed->'verses'->i;
   if verse->'id' is distinct from previous->'id' or verse->'position' is distinct from previous->'position' then raise exception 'Passage ou ordre différent : % / %',c.source_id,i+1;end if;
   if verse->>'arabic' is distinct from previous->>'arabic' and not coalesce(p_arabic,false) then raise exception 'Arabe différent : % / passage %. Active la correction arabe uniquement après vérification de la source.',c.source_id,i+1;end if;
   foreach k in array array['arabic','transliteration','fr','en'] loop
    path:=case when k in ('fr','en') then array['translations',k] else array[k] end;
    value:=verse#>>path;old_value:=previous#>>path;
    if value is not null and value ~ '[^[:space:]]' and value is distinct from old_value then
     candidate:=jsonb_set(candidate,array['verses',i::text]||path,to_jsonb(value),true);
     changes:=changes||jsonb_build_array(jsonb_build_object('position',i+1,'field',k,'before',old_value,'after',value));
     changed_fields:=changed_fields+1;
    end if;
   end loop;
   if candidate->'verses'->i is distinct from previous then changed_passages:=changed_passages+1;end if;
  end loop;
  fingerprints:=fingerprints||jsonb_build_array(jsonb_build_object('id',c.id,'row',md5(to_jsonb(c)::text)));
  if candidate is distinct from c.reviewed then
   if c.status='pending' then raise exception 'Texte en relecture : % ; termine la décision avant la révision.',c.source_id;end if;
   changed_texts:=changed_texts+1;
   items:=items||jsonb_build_array(jsonb_build_object('id',c.id,'source_id',c.source_id,'title',c.title,'status',c.status,'expected',c.updated_at,'candidate',candidate,'changes',changes));
  end if;
 end loop;
 return jsonb_build_object('token',md5(jsonb_build_array(p_book_id,p_manifest,coalesce(p_arabic,false),fingerprints)::text),'items',items,'matched',cardinality(seen),'changed_texts',changed_texts,'changed_passages',changed_passages,'changed_fields',changed_fields);
end $$;
revoke all on function fayda_internal.enrichment_plan_v136(uuid,jsonb,boolean) from public,anon,authenticated;
create or replace function public.fayda_preview_enrichment_v136(p_book_id uuid,p_manifest jsonb,p_arabic boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p jsonb;
begin
 p:=fayda_internal.enrichment_plan_v136(p_book_id,p_manifest,p_arabic);
 return (p-'items')||jsonb_build_object('items',coalesce((select jsonb_agg(x-'candidate'-'expected') from jsonb_array_elements(p->'items') x),'[]'::jsonb));
end $$;
create or replace function public.fayda_apply_enrichment_v136(p_book_id uuid,p_manifest jsonb,p_arabic boolean,p_token text,p_note text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p jsonb; item jsonb; c public.fayda_corpus%rowtype; n int:=0; published int:=0;
begin
 if auth.uid() is null or not coalesce(public.fayda_is_admin(),false) then raise exception 'Administrateur principal requis.';end if;
 if char_length(btrim(coalesce(p_note,''))) not between 3 and 1000 then raise exception 'Motif et référence de validation requis.';end if;
 -- Serialize competing updates and preserve all identities.
 perform 1 from public.fayda_corpus where book_id=p_book_id order by id for update;
 p:=fayda_internal.enrichment_plan_v136(p_book_id,p_manifest,p_arabic);
 if p->>'token' is distinct from p_token then raise exception 'Prévisualisation périmée : vérifie de nouveau.';end if;
 for item in select * from jsonb_array_elements(p->'items') loop
  select * into strict c from public.fayda_corpus where id=(item->>'id')::uuid and book_id=p_book_id;
  insert into fayda_internal.enrichment_guard_v136 values(c.id,auth.uid(),c.updated_at,item->'candidate');
  update public.fayda_corpus set reviewed=item->'candidate' where id=c.id;
  delete from fayda_internal.enrichment_guard_v136 where corpus_id=c.id;
  if c.status='published' then
   update public.fayda_heritage set poem=public.fayda_public_poem(item->'candidate') where id=c.id;
   if not found then raise exception 'Projection publiée absente : %',c.source_id;end if;
   published:=published+1;
  end if;
  insert into fayda_internal.enrichment_log_v136(book_id,corpus_id,actor_id,note,previous_reviewed,next_reviewed)
  values(p_book_id,c.id,auth.uid(),btrim(p_note),c.reviewed,item->'candidate');
  insert into public.fayda_editorial_log(corpus_id,actor_id,from_status,to_status,note)
  values(c.id,auth.uid(),c.status,c.status,'Révision V13.6 : '||btrim(p_note));
  n:=n+1;
 end loop;
 return jsonb_build_object('updated',n,'published_updated',published,'matched',p->'matched','changed_passages',p->'changed_passages');
end $$;
revoke all on function public.fayda_preview_enrichment_v136(uuid,jsonb,boolean),public.fayda_apply_enrichment_v136(uuid,jsonb,boolean,text,text) from public,anon,authenticated;
grant execute on function public.fayda_preview_enrichment_v136(uuid,jsonb,boolean),public.fayda_apply_enrichment_v136(uuid,jsonb,boolean,text,text) to authenticated;
commit;
