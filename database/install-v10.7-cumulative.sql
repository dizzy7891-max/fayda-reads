-- V10.3 : après V10.1. N'ajoute aucune donnée et ne modifie aucune publication.
begin;
create or replace function public.fayda_search_key_v103(t text)
returns text language sql immutable security invoker set search_path='' as $$
 select btrim(regexp_replace(translate(lower(regexp_replace(normalize(coalesce(t,''),NFKD),U&'[\0300-\036F\0610-\061A\0640\064B-\065F\0670\06D6-\06ED\200B-\200F\202A-\202E\2060-\2069]','','g')),'ى','ي'),'[^[:alnum:]]+',' ','g'))
$$;
create or replace function public.fayda_search_score_v103(t text,q text)
returns integer language sql immutable security invoker set search_path='' as $$
 select case when length(q)<2 then 0 when k=q then 120 when strpos(k,q)>0 then 90
 when not exists(select 1 from unnest(string_to_array(q,' ')) w where strpos(k,w)=0) then 40 else 0 end
 from (select public.fayda_search_key_v103(t) k) x
$$;
create or replace function public.fayda_search_library_v103(p_query text,p_field text default 'all',p_collection text default '',p_offset int default 0)
returns table(id uuid,title text,author text,collection text,book_title text,passage_id text,language text,snippet text,"position" integer,score integer)
language sql stable security invoker set search_path='' as $$
 with needle as (select public.fayda_search_key_v103(p_query) q
 where char_length(btrim(p_query)) between 2 and 120 and char_length(p_collection)<=120
 and p_field in ('all','title','ar','phonetic','fr','en') and p_offset between 0 and 5000),
 visible as materialized (
 select h.* from public.fayda_heritage h
 where fayda_removal_private.visible('corpus',h.id::text,h.edition->>'book_id')
 and (p_collection='' or h.collection=p_collection)
 ), hits as (
 select h.id,h.title,h.author,h.collection,h.edition->>'book_title' book_title,null::text passage_id,'title'::text language,
 h.title snippet,null::integer "position",
 m.score+20 score
 from visible h cross join needle n
 cross join lateral (select max(public.fayda_search_score_v103(f.content,n.q)) score from (values
 (h.title),(h.author),(h.collection),(h.edition->>'book_title'),(h.edition->>'book_title_ar'),(h.poem->>'title_ar'),(h.poem->>'incipit_transliteration'),(split_part(h.poem->'verses'->0->>'transliteration',E'\n',1))) f(content)) m
 where p_field in ('all','title') and m.score>0
 union all
 select h.id,h.title,h.author,h.collection,h.edition->>'book_title',v->>'id',m.lang,left(m.content,500),ord::int,m.score
 from visible h cross join needle n
 cross join lateral jsonb_array_elements(case when jsonb_typeof(h.poem->'verses')='array' then h.poem->'verses' else '[]'::jsonb end) with ordinality a(v,ord)
 cross join lateral (
 select f.lang,f.content,public.fayda_search_score_v103(f.content,n.q) score
 from (values ('ar',v->>'arabic'),('phonetic',v->>'transliteration'),('fr',v->'translations'->>'fr'),('en',v->'translations'->>'en')) f(lang,content)
 where p_field='all' or p_field=f.lang
 order by score desc,f.lang limit 1
 ) m
 where m.score>0 and nullif(v->>'id','') is not null
 )
 select * from hits order by score desc,collection,title,id,"position" nulls first limit 21 offset greatest(0,least(5000,p_offset))
$$;
revoke all on function public.fayda_search_key_v103(text),public.fayda_search_score_v103(text,text),public.fayda_search_library_v103(text,text,text,int) from public,anon,authenticated;
grant execute on function public.fayda_search_key_v103(text),public.fayda_search_score_v103(text,text),public.fayda_search_library_v103(text,text,text,int) to anon,authenticated;
commit;
-- Après V10.0. Classements publics agrégés. Aucun texte ni événement modifié.
begin;
-- La fonction privilégiée reste dans le schéma privé pour agréger les lectures consenties.
-- Aucun ID de lecteur ni événement individuel n'est retourné. Seulement 2 fenêtres fixes.
create or replace function fayda_discovery_private.popular_period_v107(days_count integer)
returns table(id uuid,title text,author text,collection text,edition jsonb,incipit text,incipit_ar text,reads bigint)
language sql stable security definer set search_path='' as $$
 select h.id,h.title,h.author,h.collection,h.edition,h.poem->'verses'->0->>'transliteration',h.poem->'verses'->0->>'arabic',count(*)
 from fayda_discovery_private.reads r
 join fayda_discovery_private.consent c on c.user_id=r.user_id
 join public.fayda_heritage h on h.id=r.text_id
 where days_count in (7,30)
 and r.day between (now() at time zone 'UTC')::date-(days_count-1) and (now() at time zone 'UTC')::date
 and fayda_removal_private.visible('corpus',h.id::text,h.edition->>'book_id')
 group by h.id having count(distinct r.user_id)>=3
 order by count(*) desc,h.id limit 100
$$;
create or replace function public.fayda_popular_period_v107(days_count integer default 30)
returns table(id uuid,title text,author text,collection text,edition jsonb,incipit text,incipit_ar text,reads bigint)
language sql stable security invoker set search_path='' as $$ select * from fayda_discovery_private.popular_period_v107(days_count) $$;
revoke all on function fayda_discovery_private.popular_period_v107(integer),public.fayda_popular_period_v107(integer) from public,anon,authenticated;
grant execute on function fayda_discovery_private.popular_period_v107(integer),public.fayda_popular_period_v107(integer) to anon,authenticated;
commit;
