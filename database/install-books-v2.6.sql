-- Additive V2.6 SQL Editor script, after V2.4. Test/backup before production.
begin;
create table public.fayda_books(
 id uuid primary key default gen_random_uuid(),
 title text not null check(char_length(btrim(title)) between 1 and 150),
 title_ar text not null default '' check(char_length(title_ar)<=150),
 collection text not null check(char_length(btrim(collection)) between 1 and 120 and collection<>'Non classé'),
 author text not null check(char_length(btrim(author)) between 1 and 150),
 cover_url text not null default '' check(char_length(cover_url)<=2000 and (cover_url='' or cover_url ~ '^https://[^[:space:]]+$')),
 source_reference text not null check(char_length(btrim(source_reference)) between 1 and 1000),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 unique(collection,title,author)
);
alter table public.fayda_books enable row level security;
revoke all on public.fayda_books from public,anon,authenticated;
grant select on public.fayda_books to authenticated;
grant insert(title,title_ar,collection,author,cover_url,source_reference,created_by) on public.fayda_books to authenticated;
create policy books_staff_read on public.fayda_books for select to authenticated using ((select public.fayda_editorial_role()) in ('admin','editor','reviewer'));
create policy books_staff_create on public.fayda_books for insert to authenticated with check ((select public.fayda_editorial_role()) in ('admin','editor') and created_by=(select auth.uid()));
-- Book metadata is immutable in V2.6; a referenced book cannot be silently changed after review.
alter table public.fayda_corpus
 add column book_id uuid references public.fayda_books(id),
 add column chapter text not null default '' check(char_length(chapter)<=150),
 add column section text not null default '' check(char_length(section)<=150),
 add column book_position int not null default 1 check(book_position between 1 and 1000000),
 add column source_reference text not null default '' check(char_length(source_reference)<=1000),
 add column audio_url text not null default '' check(char_length(audio_url)<=2000 and (audio_url='' or audio_url ~ '^https://[^[:space:]]+$'));
create unique index fayda_book_position_idx on public.fayda_corpus(book_id,book_position) where book_id is not null;
alter table public.fayda_heritage add column edition jsonb not null default '{}'::jsonb;
grant insert(book_id,chapter,section,book_position,source_reference,audio_url),update(book_id,chapter,section,book_position,source_reference,audio_url) on public.fayda_corpus to authenticated;
grant insert(edition) on public.fayda_heritage to authenticated;
create function public.fayda_corpus_book_guard() returns trigger language plpgsql security invoker set search_path='' as $$
declare b public.fayda_books%rowtype;
begin
 if tg_op='UPDATE' and old.status not in ('draft','rejected') and
 (new.book_id,new.chapter,new.section,new.book_position,new.source_reference,new.audio_url)
 is distinct from (old.book_id,old.chapter,old.section,old.book_position,old.source_reference,old.audio_url)
 then raise exception 'Reviewed edition metadata immutable';end if;
 if new.book_id is not null then
  select * into b from public.fayda_books where id=new.book_id;
  if not found or new.author<>b.author or new.collection<>b.collection then raise exception 'Book attribution or collection mismatch';end if;
 elsif new.chapter<>'' or new.section<>'' or new.book_position<>1 or new.source_reference<>'' or new.audio_url<>'' then
  raise exception 'Edition metadata requires a book';
 end if;
 return new;
end $$;
revoke all on function public.fayda_corpus_book_guard() from public,anon,authenticated;
create trigger fayda_corpus_book_guard before insert or update on public.fayda_corpus for each row execute function public.fayda_corpus_book_guard();
-- Metadata snapshot is built from an immutable private book + the reviewed poem fields.
create function public.fayda_public_edition(c public.fayda_corpus) returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce((select jsonb_build_object('book_id',b.id,'book_title',b.title,'book_title_ar',b.title_ar,'cover_url',b.cover_url,'book_reference',b.source_reference,'chapter',c.chapter,'section',c.section,'position',c.book_position,'source_reference',c.source_reference,'audio_url',c.audio_url) from public.fayda_books b where b.id=c.book_id),'{}'::jsonb)
$$;
revoke all on function public.fayda_public_edition(public.fayda_corpus) from public,anon,authenticated;
grant execute on function public.fayda_public_edition(public.fayda_corpus) to authenticated;
drop policy heritage_publish on public.fayda_heritage;
create policy heritage_publish on public.fayda_heritage for insert to authenticated with check ((select public.fayda_is_admin()) and exists(select 1 from public.fayda_corpus c where c.id=fayda_heritage.id and c.status='published' and public.fayda_public_poem(c.reviewed)=fayda_heritage.poem and c.collection=fayda_heritage.collection and fayda_heritage.title=c.title and fayda_heritage.author=c.author and fayda_heritage.edition=public.fayda_public_edition(c)));
create or replace function public.fayda_corpus_projection() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.status='published' and old.status='approved' then
 insert into public.fayda_heritage(id,collection,title,author,poem,edition) values(new.id,new.collection,new.title,new.author,public.fayda_public_poem(new.reviewed),public.fayda_public_edition(new));
 elsif old.status='published' and new.status='approved' then delete from public.fayda_heritage where id=new.id;end if;
 return new;
end $$;
commit;
