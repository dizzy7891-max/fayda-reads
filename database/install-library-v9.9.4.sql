-- V9.9.4 : après V9.9.2. Installation additive, sans publication automatique.
begin;
create or replace function public.fayda_publish_book_v994(p_book_id uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare ids uuid[]; section_ids uuid[]; n int; n_sections int:=0; changed int; level_n int;
begin
 if not coalesce(public.fayda_is_admin(),false) then raise exception 'Administrateur principal requis.'; end if;
 if not exists(select 1 from public.fayda_books where id=p_book_id) then raise exception 'Ouvrage introuvable.'; end if;
 if not fayda_removal_private.visible('book',p_book_id::text) then raise exception 'Restaure d’abord cet ouvrage retiré.'; end if;
 perform 1 from public.fayda_corpus where book_id=p_book_id order by id for update;
 select array_agg(id) into ids from public.fayda_corpus where book_id=p_book_id;
 if coalesce(cardinality(ids),0)=0 then raise exception 'Aucun texte à publier.'; end if;
 if exists(select 1 from public.fayda_corpus where id=any(ids) and status='rejected') then
  raise exception 'Un ou plusieurs textes sont à corriger. Corrige-les avant la publication groupée.';
 end if;
 if exists(select 1 from public.fayda_corpus where id=any(ids) and not fayda_removal_private.visible('corpus',id::text,p_book_id::text)) then
  raise exception 'Un ou plusieurs textes sont retirés. Vérifie leur statut avant de publier.';
 end if;
 perform 1 from public.fayda_library_sections where book_id=p_book_id and status='draft' order by id for update;
 select array_agg(id) into section_ids from public.fayda_library_sections where book_id=p_book_id and status='draft';
 update public.fayda_corpus set status='approved' where id=any(ids) and status in ('draft','pending');
 update public.fayda_corpus set status='published' where id=any(ids) and status='approved';
 get diagnostics n=row_count;
 if exists(select 1 from public.fayda_corpus where id=any(ids) and status<>'published') then raise exception 'Publication incomplète.'; end if;
 for level_n in 1..8 loop
  update public.fayda_library_sections set status='published' where id=any(section_ids) and depth=level_n and status='draft';
  get diagnostics changed=row_count;
  n_sections:=n_sections+changed;
 end loop;
 return jsonb_build_object('texts_published',n,'sections_published',n_sections,'total_texts',cardinality(ids));
end $$;
revoke all on function public.fayda_publish_book_v994(uuid) from public,anon,authenticated;
grant execute on function public.fayda_publish_book_v994(uuid) to authenticated;

-- Accueil : deux textes publiés par ouvrage, dans l'ordre du sommaire.
-- La fonction conserve les politiques RLS de visibilité (aucune donnée privée).
create or replace function public.fayda_home_heritage_v994()
returns table(id uuid,title text,author text,collection text,edition jsonb,incipit text,incipit_ar text)
language sql stable security invoker set search_path='' as $$
 with ranked as (
  select h.id,h.title,h.author,h.collection,h.edition,
    h.poem->'verses'->0->>'transliteration' as incipit,
    h.poem->'verses'->0->>'arabic' as incipit_ar,
    coalesce(nullif(h.edition->>'book_id',''),h.id::text) as group_id,
    coalesce(nullif(h.edition->>'book_title',''),h.title) as group_title,
    row_number() over(partition by coalesce(nullif(h.edition->>'book_id',''),h.id::text)
      order by case when h.edition->>'position' ~ '^[0-9]{1,7}$' then (h.edition->>'position')::int else 1000001 end,h.id) as rn
  from public.fayda_heritage h
 ), previews as (
  select *,dense_rank() over(order by collection,group_title,group_id) as gn from ranked where rn<=2
 )
 select p.id,p.title,p.author,p.collection,p.edition,p.incipit,p.incipit_ar
 from previews p where gn<=6 order by gn,rn
$$;
revoke all on function public.fayda_home_heritage_v994() from public,anon,authenticated;
grant execute on function public.fayda_home_heritage_v994() to anon,authenticated;
commit;
