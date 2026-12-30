-- V5.1 additive SQL Editor script. Apply once after V4.7 (and earlier migrations).
-- No existing text, edition, passage, identifier, or permission is replaced.
begin;
create table public.fayda_library_sections (
 id uuid primary key default gen_random_uuid(),
 book_id uuid not null references public.fayda_books(id),
 parent_id uuid,
 kind text not null check(kind in ('volume','chapter','letter','section','surah','stage','appendix','part')),
 title text not null check(char_length(btrim(title)) between 1 and 150),
 title_ar text not null default '' check(char_length(title_ar)<=150),
 position int not null check(position between 1 and 1000000),
 source_reference text not null check(char_length(btrim(source_reference)) between 1 and 1000),
 status text not null default 'draft' check(status in ('draft','published')),
 depth int not null default 1 check(depth between 1 and 8),
 unique(book_id,id),
 foreign key(book_id,parent_id) references public.fayda_library_sections(book_id,id),
 check(parent_id is distinct from id)
);
create unique index fayda_library_root_order on public.fayda_library_sections(book_id,position) where parent_id is null;
create unique index fayda_library_child_order on public.fayda_library_sections(book_id,parent_id,position) where parent_id is not null;
create table public.fayda_library_placements (
 corpus_id uuid primary key references public.fayda_corpus(id) on delete cascade,
 book_id uuid not null,
 section_id uuid not null,
 foreign key(book_id,section_id) references public.fayda_library_sections(book_id,id)
);
create index fayda_library_placements_book on public.fayda_library_placements(book_id,section_id);
-- Public lookups use the existing published projection; never read private corpus data as anon.
create index if not exists fayda_library_public_book on public.fayda_heritage((edition->>'book_id'));
alter table public.fayda_library_sections enable row level security;
alter table public.fayda_library_placements enable row level security;
revoke all on public.fayda_library_sections,public.fayda_library_placements from public,anon,authenticated;
grant select on public.fayda_library_sections,public.fayda_library_placements to anon,authenticated;
grant insert(book_id,parent_id,kind,title,title_ar,position,source_reference) on public.fayda_library_sections to authenticated;
grant update(status) on public.fayda_library_sections to authenticated;
grant delete on public.fayda_library_sections to authenticated;
grant insert(corpus_id,book_id,section_id),update(book_id,section_id),delete on public.fayda_library_placements to authenticated;
create policy library_sections_public on public.fayda_library_sections for select to anon,authenticated
 using(status='published' and exists(select 1 from public.fayda_heritage h where h.edition->>'book_id'=fayda_library_sections.book_id::text));
create policy library_sections_staff on public.fayda_library_sections for select to authenticated
 using((select public.fayda_editorial_role()) in ('admin','editor','reviewer'));
create policy library_sections_create on public.fayda_library_sections for insert to authenticated
 with check(status='draft' and (select public.fayda_editorial_role()) in ('admin','editor'));
create policy library_sections_publish on public.fayda_library_sections for update to authenticated
 using(status='draft' and (select public.fayda_is_admin()))
 with check(status='published' and (select public.fayda_is_admin()));
create policy library_sections_delete on public.fayda_library_sections for delete to authenticated
 using(status='draft' and (select public.fayda_editorial_role()) in ('admin','editor'));
create policy library_placements_public on public.fayda_library_placements for select to anon,authenticated
 using(exists(select 1 from public.fayda_heritage h where h.id=fayda_library_placements.corpus_id and h.edition->>'book_id'=fayda_library_placements.book_id::text)
 and exists(select 1 from public.fayda_library_sections s where s.id=fayda_library_placements.section_id and s.book_id=fayda_library_placements.book_id and s.status='published'));
create policy library_placements_staff on public.fayda_library_placements for select to authenticated
 using((select public.fayda_editorial_role()) in ('admin','editor','reviewer'));
create policy library_placements_insert on public.fayda_library_placements for insert to authenticated with check((select public.fayda_is_admin()));
create policy library_placements_update on public.fayda_library_placements for update to authenticated using((select public.fayda_is_admin())) with check((select public.fayda_is_admin()));
create policy library_placements_remove on public.fayda_library_placements for delete to authenticated using((select public.fayda_is_admin()));
-- Parent must exist before its child is created; fields cannot be moved after creation.
-- This prevents cycles and ensures publication cannot expose a private ancestor.
create function public.fayda_library_section_guard() returns trigger language plpgsql security invoker set search_path='' as $$
declare p public.fayda_library_sections%rowtype;
begin
 if tg_op='UPDATE' then
  if (new.id,new.book_id,new.parent_id,new.kind,new.title,new.title_ar,new.position,new.source_reference,new.depth)
     is distinct from (old.id,old.book_id,old.parent_id,old.kind,old.title,old.title_ar,old.position,old.source_reference,old.depth)
     or old.status<>'draft' or new.status<>'published' then raise exception 'Section immutable'; end if;
 end if;
 if new.parent_id is not null then
  select * into p from public.fayda_library_sections where book_id=new.book_id and id=new.parent_id;
  if not found then raise exception 'Parent missing or belongs to a different book'; end if;
  if new.status='published' and p.status<>'published' then raise exception 'Publish the parent first'; end if;
  new.depth:=p.depth+1;
 else new.depth:=1; end if;
 return new;
end $$;
revoke all on function public.fayda_library_section_guard() from public,anon,authenticated;
create trigger fayda_library_section_guard before insert or update on public.fayda_library_sections for each row execute function public.fayda_library_section_guard();
create function public.fayda_library_placement_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.fayda_corpus c where c.id=new.corpus_id and c.book_id=new.book_id) then
  raise exception 'Text does not belong to the book';
 end if;
 if not exists(select 1 from public.fayda_library_sections s where s.id=new.section_id and s.book_id=new.book_id and s.status='published') then
  raise exception 'Section must be published';
 end if;
 return new;
end $$;
revoke all on function public.fayda_library_placement_guard() from public,anon,authenticated;
create trigger fayda_library_placement_guard before insert or update on public.fayda_library_placements for each row execute function public.fayda_library_placement_guard();
commit;
