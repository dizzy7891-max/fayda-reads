-- V6.2. Apply manually after V6.0. No new tables and no existing data changed by installation.
begin;
create function public.fayda_classify_drafts_v62(p_book_id uuid,p_section_id uuid,p_items jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 b public.fayda_books%rowtype; s public.fayda_library_sections%rowtype;
 c public.fayda_corpus%rowtype; item jsonb; cid uuid; pos int; ref text;
 seen uuid[]:='{}'; seen_pos int[]:='{}'; result jsonb:='[]';
begin
 if not coalesce(public.fayda_is_admin(),false) then raise exception 'Administrator required'; end if;
 if jsonb_typeof(p_items) is distinct from 'array' or octet_length(p_items::text)>100000 then raise exception 'Invalid classification batch'; end if;
 if jsonb_array_length(p_items) not between 1 and 20 then raise exception 'Select between 1 and 20 texts'; end if;
 select * into b from public.fayda_books where id=p_book_id;
 if not found then raise exception 'Book not found'; end if;
 select * into s from public.fayda_library_sections where id=p_section_id and book_id=b.id and status='published';
 if not found then raise exception 'Published section required in the selected book'; end if;
 -- Stable order for row locks; no partial writes survive an exception.
 for item in select value from jsonb_array_elements(p_items) order by value->>'corpus_id' loop
  if jsonb_typeof(item) is distinct from 'object' or jsonb_typeof(item->'position') is distinct from 'number' or jsonb_typeof(item->'reference') is distinct from 'string' or jsonb_typeof(item->'expected_updated_at') is distinct from 'string' then raise exception 'Invalid classification row'; end if;
  cid:=(item->>'corpus_id')::uuid; pos:=(item->>'position')::int; ref:=btrim(item->>'reference');
  if cid is null or cid=any(seen) or pos is null or pos not between 1 and 1000000 or pos=any(seen_pos) or char_length(ref) not between 1 and 1000 then raise exception 'Duplicate or incomplete classification row'; end if;
  seen:=array_append(seen,cid);seen_pos:=array_append(seen_pos,pos);
  select * into c from public.fayda_corpus where id=cid for update;
  if not found or c.status<>'draft' or c.book_id is not null then raise exception 'Only unattached drafts can be classified'; end if;
  if c.updated_at is distinct from (item->>'expected_updated_at')::timestamptz then raise exception 'Draft changed; refresh before classification'; end if;
  if c.author<>b.author or c.collection not in ('Non classé',b.collection) then raise exception 'Attribution or collection mismatch; review draft metadata first'; end if;
  if exists(select 1 from public.fayda_library_placements p where p.corpus_id=cid) then raise exception 'Existing placement'; end if;
  -- Unique index book_id/book_position rejects occupied positions, including concurrent requests.
  update public.fayda_corpus set book_id=b.id,collection=b.collection,book_position=pos,source_reference=ref,section=s.title where id=cid returning * into c;
  if not found then raise exception 'Classification refused'; end if;
  insert into public.fayda_library_placements(corpus_id,book_id,section_id) values(cid,b.id,s.id);
  result:=result||jsonb_build_array(jsonb_build_object('corpus_id',cid,'source_id',c.source_id,'position',pos));
 end loop;
 return jsonb_build_object('classified',jsonb_array_length(result),'book_id',b.id,'section_id',s.id,'items',result);
end $$;
revoke all on function public.fayda_classify_drafts_v62(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.fayda_classify_drafts_v62(uuid,uuid,jsonb) to authenticated;
commit;
