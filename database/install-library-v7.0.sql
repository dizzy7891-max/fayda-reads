-- FaydaReads V6.3–V7.0. Run manually once after V6.2. No data imported or published.
begin;
create table public.fayda_bibliographic_sources (
 id uuid primary key default gen_random_uuid(),
 book_id uuid not null references public.fayda_books(id),
 kind text not null check(kind in ('edition','manuscript','digital')),
 title text not null check(char_length(btrim(title)) between 1 and 300),
 publisher text not null default '' check(char_length(publisher)<=300),
 year_label text not null default '' check(char_length(year_label)<=100),
 reference text not null check(char_length(btrim(reference)) between 1 and 1000),
 source_url text not null default '' check(source_url='' or (source_url ~ '^https://[^[:space:]]+$' and char_length(source_url)<=2000)),
 rights text not null default 'unknown' check(rights in ('unknown','authorized','restricted')),
 notes text not null default '' check(char_length(notes)<=3000),
 status text not null default 'draft' check(status in ('draft','verified')),
 created_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(),
 verified_by uuid references auth.users(id), verified_at timestamptz
);
create table public.fayda_source_links (
 corpus_id uuid not null references public.fayda_corpus(id),
 source_id uuid not null references public.fayda_bibliographic_sources(id),
 locator text not null check(char_length(btrim(locator)) between 1 and 500),
 linked_by uuid not null default auth.uid() references auth.users(id),
 linked_at timestamptz not null default now(),
 primary key(corpus_id,source_id)
);
create table public.fayda_translation_proposals (
 id uuid primary key default gen_random_uuid(),
 corpus_id uuid not null references public.fayda_corpus(id),
 passage_id text not null check(char_length(passage_id) between 1 and 150),
 field text not null check(field in ('fr','en','phonetic')),
 base_value text, suggestion text not null check(char_length(btrim(suggestion)) between 1 and 20000),
 reference text not null check(char_length(btrim(reference)) between 1 and 1000),
 proposed_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(),
 status text not null default 'pending' check(status in ('pending','accepted','rejected')),
 reviewed_by uuid references auth.users(id), reviewed_at timestamptz,
 review_note text not null default '' check(char_length(review_note)<=2000)
);
create index fayda_sources_book_idx on public.fayda_bibliographic_sources(book_id);
create index fayda_proposals_corpus_idx on public.fayda_translation_proposals(corpus_id,status);
create index fayda_source_links_source_idx on public.fayda_source_links(source_id);
alter table public.fayda_bibliographic_sources enable row level security;
alter table public.fayda_source_links enable row level security;
alter table public.fayda_translation_proposals enable row level security;
revoke all on public.fayda_bibliographic_sources,public.fayda_source_links,public.fayda_translation_proposals from public,anon,authenticated;
grant select on public.fayda_bibliographic_sources,public.fayda_source_links,public.fayda_translation_proposals to authenticated;
grant insert(book_id,kind,title,publisher,year_label,reference,source_url,rights,notes),update(status) on public.fayda_bibliographic_sources to authenticated;
grant insert(corpus_id,source_id,locator) on public.fayda_source_links to authenticated;
grant insert(corpus_id,passage_id,field,suggestion,reference),update(status,review_note) on public.fayda_translation_proposals to authenticated;
create policy sources_read on public.fayda_bibliographic_sources for select to authenticated using ((select public.fayda_editorial_role()) in ('admin','editor','reviewer'));
create policy sources_create on public.fayda_bibliographic_sources for insert to authenticated with check ((select public.fayda_editorial_role()) in ('admin','editor') and created_by=(select auth.uid()) and status='draft');
create policy sources_verify on public.fayda_bibliographic_sources for update to authenticated using ((select public.fayda_is_admin()) and status='draft') with check ((select public.fayda_is_admin()) and status='verified');
create policy sources_links_read on public.fayda_source_links for select to authenticated using ((select public.fayda_editorial_role()) in ('admin','editor','reviewer'));
create policy sources_links_create on public.fayda_source_links for insert to authenticated with check ((select public.fayda_is_admin()) and linked_by=(select auth.uid()));
create policy proposals_read on public.fayda_translation_proposals for select to authenticated using ((select public.fayda_editorial_role()) in ('admin','editor','reviewer'));
create policy proposals_create on public.fayda_translation_proposals for insert to authenticated with check ((select public.fayda_editorial_role()) in ('admin','editor','reviewer') and proposed_by=(select auth.uid()) and status='pending');
create policy proposals_decide on public.fayda_translation_proposals for update to authenticated using ((select public.fayda_is_admin()) and status='pending' and proposed_by<>(select auth.uid())) with check ((select public.fayda_is_admin()) and status in ('accepted','rejected') and reviewed_by=(select auth.uid()) and proposed_by<>(select auth.uid()));
create function public.fayda_verify_source_v7() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if not coalesce(public.fayda_is_admin(),false) or old.status<>'draft' or new.status<>'verified' then raise exception 'Invalid source verification'; end if;
 new.verified_by:=auth.uid(); new.verified_at:=now(); return new;
end $$;
create trigger fayda_verify_source_v7 before update on public.fayda_bibliographic_sources for each row execute function public.fayda_verify_source_v7();
create function public.fayda_check_source_link_v7() returns trigger language plpgsql security invoker set search_path='' as $$
declare c public.fayda_corpus%rowtype; s public.fayda_bibliographic_sources%rowtype;
begin
 if not coalesce(public.fayda_is_admin(),false) then raise exception 'Administrator required';end if;
 select * into c from public.fayda_corpus where id=new.corpus_id for update;
 if not found or c.status<>'draft' or c.book_id is null then raise exception 'Classified draft required';end if;
 select * into s from public.fayda_bibliographic_sources where id=new.source_id;
 if not found or s.status<>'verified' or s.book_id<>c.book_id then raise exception 'Verified source of same book required';end if;
 return new;
end $$;
create trigger fayda_check_source_link_v7 before insert on public.fayda_source_links for each row execute function public.fayda_check_source_link_v7();
create function public.fayda_keep_linked_book_v7() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if old.book_id is distinct from new.book_id and exists(select 1 from public.fayda_source_links where corpus_id=old.id) then raise exception 'Bibliographic link prevents book reassignment';end if;
 return new;
end $$;
create trigger fayda_keep_linked_book_v7 before update on public.fayda_corpus for each row execute function public.fayda_keep_linked_book_v7();
create function public.fayda_translation_proposal_v7() returns trigger language plpgsql security invoker set search_path='' as $$
declare c public.fayda_corpus%rowtype; v jsonb; idx int; path text[]; current_value text;
begin
 if tg_op='UPDATE' then
  if not coalesce(public.fayda_is_admin(),false) or old.proposed_by=auth.uid() or old.status<>'pending' or new.status not in ('accepted','rejected') or char_length(btrim(new.review_note))=0 then raise exception 'Independent administrator decision and reason required';end if;
  new.reviewed_by:=auth.uid();new.reviewed_at:=now();
  if new.status='rejected' then return new;end if;
 end if;
 if tg_op='INSERT' then
  select * into c from public.fayda_corpus where id=new.corpus_id;
 else
  select * into c from public.fayda_corpus where id=new.corpus_id for update;
 end if;
 if not found or c.status<>'draft' then raise exception 'Draft required';end if;
 select value,(ordinality-1)::int into v,idx from jsonb_array_elements(c.reviewed->'verses') with ordinality where value->>'id'=new.passage_id;
 if not found then raise exception 'Unknown passage';end if;
 if new.field='phonetic' then path:=array['verses',idx::text,'transliteration'];else path:=array['verses',idx::text,'translations',new.field];end if;
 current_value:=c.reviewed#>>path;
 if tg_op='INSERT' then
  new.base_value:=current_value;return new;
 end if;
 if current_value is distinct from old.base_value then raise exception 'Translation changed; create a new proposal';end if;
 update public.fayda_corpus set reviewed=jsonb_set(c.reviewed,path,to_jsonb(new.suggestion),true) where id=c.id;
 if not found then raise exception 'Corpus update refused';end if;
 return new;
end $$;
create trigger fayda_translation_proposal_v7 before insert or update on public.fayda_translation_proposals for each row execute function public.fayda_translation_proposal_v7();
revoke all on function public.fayda_verify_source_v7(),public.fayda_check_source_link_v7(),public.fayda_keep_linked_book_v7(),public.fayda_translation_proposal_v7() from public,anon,authenticated;
commit;
