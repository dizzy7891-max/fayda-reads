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
