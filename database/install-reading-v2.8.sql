-- V2.8 additive SQL Editor script, AFTER V2.7. Run manually on staging after backup.
begin;
alter table public.fayda_corpus add column audio_cues jsonb not null default '[]'::jsonb;
grant update(audio_cues) on public.fayda_corpus to authenticated;
-- Cues are chronological, non-overlapping and follow original verse order.
-- They may be partial; no timings are inferred or generated.
create function public.fayda_valid_audio_cues(cues jsonb,poem jsonb) returns boolean
language plpgsql immutable security invoker set search_path='' as $$
declare c jsonb; idx int; previous_idx int:=0; previous_end numeric:=0; st numeric; en numeric;
begin
 if jsonb_typeof(cues) is distinct from 'array' or jsonb_typeof(poem->'verses') is distinct from 'array' then return false;end if;
 if jsonb_array_length(cues)>jsonb_array_length(poem->'verses') then return false;end if;
 for c in select * from jsonb_array_elements(cues) loop
  if jsonb_typeof(c) is distinct from 'object' or c-'verse_id'-'start'-'end'<>'{}'::jsonb or jsonb_typeof(c->'verse_id') is distinct from 'string' or jsonb_typeof(c->'start') is distinct from 'number' or jsonb_typeof(c->'end') is distinct from 'number' then return false;end if;
  select (v->>'position')::int into idx from jsonb_array_elements(poem->'verses') v where v->>'id'=c->>'verse_id';
  st:=(c->>'start')::numeric;en:=(c->>'end')::numeric;
  if idx is null or idx<=previous_idx or st<previous_end or en-st<0.1 or en>86400 then return false;end if;
  previous_idx:=idx;previous_end:=en;
 end loop;
 return true;
end $$;
revoke all on function public.fayda_valid_audio_cues(jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.fayda_valid_audio_cues(jsonb,jsonb) to authenticated;
create function public.fayda_audio_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' and old.status not in ('draft','rejected') and new.audio_cues is distinct from old.audio_cues then raise exception 'Reviewed audio timings immutable';end if;
 if not public.fayda_valid_audio_cues(new.audio_cues,new.original) then raise exception 'Invalid audio timings';end if;
 if new.audio_cues<>'[]'::jsonb and (new.book_id is null or new.audio_url='') then raise exception 'Audio timing requires authorized recording URL and book';end if;
 return new;
end $$;
revoke all on function public.fayda_audio_guard() from public,anon,authenticated;
create trigger fayda_audio_guard before insert or update on public.fayda_corpus for each row execute function public.fayda_audio_guard();
create or replace function public.fayda_public_edition(c public.fayda_corpus) returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce((select jsonb_build_object('book_id',b.id,'book_title',b.title,'book_title_ar',b.title_ar,'cover_url',b.cover_url,'book_reference',b.source_reference,'chapter',c.chapter,'section',c.section,'position',c.book_position,'source_reference',c.source_reference,'audio_url',c.audio_url,'audio_cues',c.audio_cues) from public.fayda_books b where b.id=c.book_id),'{}'::jsonb)
$$;
commit;
