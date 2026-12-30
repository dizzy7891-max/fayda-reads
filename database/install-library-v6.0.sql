-- Apply manually after V5.1. No existing data is rewritten.
begin;
create or replace function public.fayda_library_placement_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.fayda_corpus c where c.id=new.corpus_id and c.book_id=new.book_id) then
  raise exception 'Text does not belong to the book';
 end if;
 if not exists(select 1 from public.fayda_library_sections s where s.id=new.section_id and s.book_id=new.book_id and
 (s.status='published' or (tg_op='INSERT' and public.fayda_is_admin() and exists(select 1 from public.fayda_corpus c where c.id=new.corpus_id and c.status='draft' and c.imported_by=auth.uid())))) then
  raise exception 'Section must be published except during private admin import';
 end if;
 return new;
end $$;
create function public.fayda_import_library_v6(p_book_id uuid,p_manifest jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare b public.fayda_books%rowtype; n jsonb; t jsonb; ids jsonb:='{}'; node_id uuid; parent uuid; text_id uuid; k text; p text; nc int:=0; tc int:=0;
begin
 if not coalesce(public.fayda_is_admin(),false) then raise exception 'Administrator required'; end if;
 if p_manifest->>'format' is distinct from 'fayda-library-v6' or octet_length(p_manifest::text)>2000000
 or jsonb_typeof(p_manifest->'sections') is distinct from 'array' or jsonb_typeof(p_manifest->'texts') is distinct from 'array' then raise exception 'Invalid manifest'; end if;
 if jsonb_array_length(p_manifest->'sections') not between 1 and 100 or jsonb_array_length(p_manifest->'texts') not between 1 and 200 then raise exception 'Manifest limits exceeded'; end if;
 select * into b from public.fayda_books where id=p_book_id;
 if not found then raise exception 'Book not found'; end if;
 for n in select * from jsonb_array_elements(p_manifest->'sections') loop
  k:=n->>'key'; p:=n->>'parent_key';
  if k is null or k !~ '^[A-Za-z0-9_-]{1,80}$' or ids ? k or (p is not null and not ids ? p) then raise exception 'Invalid key or parent order'; end if;
  parent:=(ids->>p)::uuid;
  insert into public.fayda_library_sections(book_id,parent_id,kind,title,title_ar,position,source_reference)
  values(b.id,parent,n->>'kind',n->>'title',coalesce(n->>'title_ar',''),(n->>'position')::int,n->>'source_reference') returning id into node_id;
  ids:=ids||jsonb_build_object(k,node_id); nc:=nc+1;
 end loop;
 for t in select * from jsonb_array_elements(p_manifest->'texts') loop
  k:=t->>'section_key';
  if k is null or not ids ? k or char_length(btrim(coalesce(t->>'source_reference',''))) not between 1 and 1000 then raise exception 'Invalid text placement or source'; end if;
  insert into public.fayda_corpus(source_id,original,reviewed,collection,author,imported_by,book_id,book_position,source_reference)
  values(t->'poem'->>'id',t->'poem',t->'poem',b.collection,b.author,auth.uid(),b.id,(t->>'position')::int,t->>'source_reference') returning id into text_id;
  insert into public.fayda_library_placements(corpus_id,book_id,section_id) values(text_id,b.id,(ids->>k)::uuid);
  tc:=tc+1;
 end loop;
 return jsonb_build_object('sections',nc,'texts',tc);
end $$;
revoke all on function public.fayda_import_library_v6(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.fayda_import_library_v6(uuid,jsonb) to authenticated;
-- Search exclusively in the public projection, respecting existing RLS.
create function public.fayda_search_normalize_v6(t text) returns text language sql immutable security invoker set search_path='' as $$
 select translate(regexp_replace(lower(coalesce(t,'')),'[ً-ْٰـ]','','g'),'àâäéèêëîïôöùûüçأإآى','aaaeeeeiioouuucاااي')
$$;
revoke all on function public.fayda_search_normalize_v6(text) from public;
grant execute on function public.fayda_search_normalize_v6(text) to anon,authenticated;
create function public.fayda_search_library_v6(p_query text,p_field text default 'all',p_collection text default '',p_offset int default 0)
returns table(id uuid,title text,author text,collection text,book_title text,passage_id text,language text,snippet text)
language sql stable security invoker set search_path='' as $$
 with needle as (select public.fayda_search_normalize_v6(btrim(p_query)) q
 where char_length(btrim(p_query)) between 2 and 120 and p_field in ('all','title','ar','phonetic','fr','en') and p_offset between 0 and 5000)
 select h.id,h.title,h.author,h.collection,h.edition->>'book_title',m.pid,m.lang,left(coalesce(m.content,h.title),300)
 from public.fayda_heritage h cross join needle n
 left join lateral (
 select v->>'id' pid, f.lang,f.content from jsonb_array_elements(h.poem->'verses') with ordinality as a(v,ord)
 cross join lateral (values ('ar',v->>'arabic'),('phonetic',v->>'transliteration'),('fr',v->'translations'->>'fr'),('en',v->'translations'->>'en')) f(lang,content)
 where (p_field='all' or p_field=f.lang) and length(n.q)>=2 and strpos(public.fayda_search_normalize_v6(f.content),n.q)>0
 order by ord,f.lang limit 1
 ) m on true
 where (p_collection='' or h.collection=p_collection) and length(n.q)>=2 and
 (m.pid is not null or (p_field in ('all','title') and strpos(public.fayda_search_normalize_v6(concat_ws(' ',h.title,h.author,h.collection,h.edition->>'book_title',h.edition->>'book_title_ar',h.poem->>'title_ar')),n.q)>0))
 order by h.collection,h.title,h.id limit 25 offset greatest(0,least(5000,p_offset))
$$;
revoke all on function public.fayda_search_library_v6(text,text,text,int) from public,anon,authenticated;
grant execute on function public.fayda_search_library_v6(text,text,text,int) to anon,authenticated;
commit;
