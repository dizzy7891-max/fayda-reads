-- One-time additive installation after V2.1 and V2.2, on staging.
begin;
create table public.fayda_admins(user_id uuid primary key references auth.users(id) on delete cascade);
create table public.fayda_staff(user_id uuid primary key references auth.users(id) on delete cascade, role text not null check(role in ('editor','reviewer')));
alter table public.fayda_admins enable row level security;
alter table public.fayda_staff enable row level security;
revoke all on public.fayda_admins,public.fayda_staff from public,anon,authenticated;
grant select on public.fayda_admins to authenticated;
grant select,delete on public.fayda_staff to authenticated;
grant insert(user_id,role),update(role) on public.fayda_staff to authenticated;
create policy admin_self on public.fayda_admins for select to authenticated using ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create function public.fayda_is_admin() returns boolean language sql stable security invoker set search_path='' as $$select public.fayda_signed_in() and exists(select 1 from public.fayda_admins where user_id=(select auth.uid()))$$;
revoke all on function public.fayda_is_admin() from public,anon,authenticated;
grant execute on function public.fayda_is_admin() to authenticated;
create policy staff_read on public.fayda_staff for select to authenticated using ((select public.fayda_signed_in()) and (user_id=(select auth.uid()) or (select public.fayda_is_admin())));
create policy staff_add on public.fayda_staff for insert to authenticated with check ((select public.fayda_is_admin()) and user_id<>(select auth.uid()));
create policy staff_edit on public.fayda_staff for update to authenticated using ((select public.fayda_is_admin()) and user_id<>(select auth.uid())) with check ((select public.fayda_is_admin()) and user_id<>(select auth.uid()));
create policy staff_remove on public.fayda_staff for delete to authenticated using ((select public.fayda_is_admin()) and user_id<>(select auth.uid()));
create function public.fayda_editorial_role() returns text language sql stable security invoker set search_path='' as $$
 select case when public.fayda_is_admin() then 'admin' when public.fayda_signed_in() then (select role from public.fayda_staff where user_id=(select auth.uid())) else null end
$$;
revoke all on function public.fayda_editorial_role() from public,anon,authenticated;
grant execute on function public.fayda_editorial_role() to authenticated;
-- Administrators can assign community moderators, but not create other administrators.
grant insert(user_id),delete on public.fayda_moderators to authenticated;
create policy moderator_admin_read on public.fayda_moderators for select to authenticated using ((select public.fayda_is_admin()));
create policy moderator_admin_add on public.fayda_moderators for insert to authenticated with check ((select public.fayda_is_admin()));
create policy moderator_admin_remove on public.fayda_moderators for delete to authenticated using ((select public.fayda_is_admin()));

-- Private immutable source and separate reviewed copy. No automatic source publication.
create function public.fayda_valid_poem(p jsonb) returns boolean language plpgsql immutable security invoker set search_path='' as $$
declare v jsonb; n integer:=0; ids text[]:='{}';
begin
 if jsonb_typeof(p) is distinct from 'object' or jsonb_typeof(p->'id') is distinct from 'string' or char_length(p->>'id') not between 1 and 150 or jsonb_typeof(p->'title_ar') is distinct from 'string' or char_length(btrim(p->>'title_ar')) not between 1 and 300 or jsonb_typeof(p->'verses') is distinct from 'array' then return false;end if;
 if jsonb_array_length(p->'verses') not between 1 and 1000 then return false; end if;
 for v in select * from jsonb_array_elements(p->'verses') loop
  n:=n+1;
  if jsonb_typeof(v) is distinct from 'object' or jsonb_typeof(v->'id') is distinct from 'string' or char_length(v->>'id') not between 1 and 150 or v->>'id'=any(ids) or jsonb_typeof(v->'position') is distinct from 'number' or v->>'position'<>n::text or jsonb_typeof(v->'arabic') is distinct from 'string' or char_length(btrim(v->>'arabic')) not between 1 and 20000 or jsonb_typeof(v->'translations') is distinct from 'object' then return false;end if;
  if coalesce(jsonb_typeof(v->'transliteration'),'null') not in ('string','null') or coalesce(jsonb_typeof(v->'translations'->'fr'),'null') not in ('string','null') or coalesce(jsonb_typeof(v->'translations'->'en'),'null') not in ('string','null') then return false;end if;
  if char_length(coalesce(v->>'transliteration',''))>20000 or char_length(coalesce(v->'translations'->>'fr',''))>20000 or char_length(coalesce(v->'translations'->>'en',''))>20000 then return false;end if;
  ids:=array_append(ids,v->>'id');
 end loop;
 return true;
end $$;
revoke all on function public.fayda_valid_poem(jsonb) from public,anon,authenticated;
grant execute on function public.fayda_valid_poem(jsonb) to authenticated;
create table public.fayda_corpus(
 id uuid primary key default gen_random_uuid(), source_id text not null unique check(char_length(source_id) between 1 and 150),
 original jsonb not null check(public.fayda_valid_poem(original)),
 reviewed jsonb not null check(public.fayda_valid_poem(reviewed)),
 title text generated always as (left(coalesce(nullif(btrim(reviewed->>'incipit_ar'),''),reviewed->>'title_ar'),300)) stored,
 collection text not null default 'Non classé' check(char_length(btrim(collection)) between 1 and 120),
 author text not null check(char_length(btrim(author)) between 1 and 150),
 status text not null default 'draft' check(status in('draft','pending','approved','rejected','published')),
 imported_by uuid not null references auth.users(id), submitted_by uuid references auth.users(id), reviewed_by uuid references auth.users(id),
 decision_note text not null default '' check(char_length(decision_note)<=1000),
 updated_at timestamptz not null default now(), created_at timestamptz not null default now(),
 check(source_id=original->>'id' and source_id=reviewed->>'id')
);
create index fayda_corpus_queue on public.fayda_corpus(status,updated_at);
create table public.fayda_heritage(
 id uuid primary key references public.fayda_corpus(id) on delete cascade,
 collection text not null, title text not null, author text not null, poem jsonb not null, published_at timestamptz not null default now()
);
create index fayda_heritage_collection_idx on public.fayda_heritage(collection,title);
create table public.fayda_editorial_log(
 id uuid primary key default gen_random_uuid(), corpus_id uuid not null references public.fayda_corpus(id), actor_id uuid not null references auth.users(id), from_status text not null,to_status text not null, created_at timestamptz not null default now()
);
create index fayda_editorial_log_item_idx on public.fayda_editorial_log(corpus_id,created_at desc);
alter table public.fayda_corpus enable row level security;
alter table public.fayda_heritage enable row level security;
alter table public.fayda_editorial_log enable row level security;
revoke all on public.fayda_corpus,public.fayda_heritage,public.fayda_editorial_log from public,anon,authenticated;
grant select on public.fayda_corpus,public.fayda_editorial_log to authenticated;
grant insert(source_id,original,reviewed,collection,author,imported_by),update(reviewed,collection,author,status,decision_note) on public.fayda_corpus to authenticated;
grant select on public.fayda_heritage to anon,authenticated;
grant insert(id,collection,title,author,poem),delete on public.fayda_heritage to authenticated;
grant insert(corpus_id,actor_id,from_status,to_status) on public.fayda_editorial_log to authenticated;
create policy corpus_staff_read on public.fayda_corpus for select to authenticated using ((select public.fayda_editorial_role()) in ('admin','editor','reviewer'));
create policy corpus_staff_insert on public.fayda_corpus for insert to authenticated with check ((select public.fayda_editorial_role()) in ('admin','editor') and imported_by=(select auth.uid()) and status='draft' and original=reviewed);
create policy corpus_staff_update on public.fayda_corpus for update to authenticated using ((select public.fayda_editorial_role()) in ('admin','editor','reviewer')) with check ((select public.fayda_editorial_role()) in ('admin','editor','reviewer'));
create function public.fayda_public_poem(p jsonb) returns jsonb language sql immutable security invoker set search_path='' as $$
 select jsonb_build_object('id',p->'id','title_ar',p->'title_ar','verses',(select jsonb_agg(jsonb_build_object('id',v->'id','position',v->'position','arabic',v->'arabic','transliteration',v->'transliteration','translations',jsonb_build_object('fr',v->'translations'->'fr','en',v->'translations'->'en')) order by ord) from jsonb_array_elements(p->'verses') with ordinality a(v,ord)))
$$;
revoke all on function public.fayda_public_poem(jsonb) from public,anon,authenticated;
grant execute on function public.fayda_public_poem(jsonb) to authenticated;
create policy heritage_read on public.fayda_heritage for select to anon,authenticated using (true);
create policy heritage_publish on public.fayda_heritage for insert to authenticated with check ((select public.fayda_is_admin()) and exists(select 1 from public.fayda_corpus c where c.id=fayda_heritage.id and c.status='published' and public.fayda_public_poem(c.reviewed)=fayda_heritage.poem and c.collection=fayda_heritage.collection and fayda_heritage.title=c.title and fayda_heritage.author=c.author));
create policy heritage_withdraw on public.fayda_heritage for delete to authenticated using ((select public.fayda_is_admin()) and exists(select 1 from public.fayda_corpus c where c.id=fayda_heritage.id and c.status='approved'));
create policy editorial_log_read on public.fayda_editorial_log for select to authenticated using ((select public.fayda_editorial_role()) in ('admin','editor','reviewer'));
-- Audit writes only from the transition trigger, not from REST. The trigger is
-- narrowly privileged for this purpose; its function is in an unexposed schema.
revoke insert on public.fayda_editorial_log from authenticated;
create schema if not exists fayda_internal;
revoke all on schema fayda_internal from public,anon,authenticated;

create function public.fayda_corpus_transition() returns trigger language plpgsql security invoker set search_path='' as $$
declare r text:=public.fayda_editorial_role(); i int;
begin
 if r is null then raise exception 'Staff role required';end if;
 if (new.original,new.source_id,new.id,new.imported_by,new.created_at) is distinct from (old.original,old.source_id,old.id,old.imported_by,old.created_at) then raise exception 'Source immutable';end if;
 if new.reviewed-'verses' is distinct from old.original-'verses' or jsonb_array_length(new.reviewed->'verses')<>jsonb_array_length(old.original->'verses') then raise exception 'Source metadata immutable';end if;
 for i in 0..jsonb_array_length(old.original->'verses')-1 loop
  if (new.reviewed->'verses'->i)-'transliteration'-'translations' is distinct from (old.original->'verses'->i)-'transliteration'-'translations' then raise exception 'Source verse immutable';end if;
 end loop;
 if r in ('admin','editor') and old.status in ('draft','rejected') and new.status in ('draft','pending') then
  new.reviewed_by:=null;new.decision_note:='';new.submitted_by:=case when new.status='pending' then auth.uid() else null end;
 elsif r in ('admin','reviewer') and old.status='pending' and new.status in ('approved','rejected') and old.imported_by<>(select auth.uid()) and old.submitted_by<>(select auth.uid()) then
  if (new.reviewed,new.collection,new.author) is distinct from (old.reviewed,old.collection,old.author) then raise exception 'Decision cannot rewrite text';end if;
  if new.status='rejected' and char_length(btrim(new.decision_note))=0 then raise exception 'Reason required';end if;
  new.reviewed_by:=(select auth.uid());
 elsif r='admin' and ((old.status='approved' and new.status='published') or (old.status='published' and new.status='approved')) then
  if (new.reviewed,new.collection,new.author,new.decision_note) is distinct from (old.reviewed,old.collection,old.author,old.decision_note) then raise exception 'Approved data immutable';end if;
  if new.status='published' and (old.reviewed_by is null or old.collection='Non classé') then raise exception 'Review and collection required';end if;
 else raise exception 'Invalid editorial transition';end if;
 new.updated_at:=now();return new;
end $$;
revoke all on function public.fayda_corpus_transition() from public,anon,authenticated;
create trigger fayda_corpus_transition before update on public.fayda_corpus for each row execute function public.fayda_corpus_transition();

create function public.fayda_corpus_projection() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.status='published' and old.status='approved' then
 insert into public.fayda_heritage(id,collection,title,author,poem) values(new.id,new.collection,new.title,new.author,public.fayda_public_poem(new.reviewed));
 elsif old.status='published' and new.status='approved' then delete from public.fayda_heritage where id=new.id;end if;
 return new;
end $$;
revoke all on function public.fayda_corpus_projection() from public,anon,authenticated;
create trigger fayda_corpus_projection after update on public.fayda_corpus for each row execute function public.fayda_corpus_projection();
create function fayda_internal.record_editorial() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Authenticated actor required';end if;
 if tg_op='INSERT' then insert into public.fayda_editorial_log(corpus_id,actor_id,from_status,to_status) values(new.id,auth.uid(),'new',new.status);
 elsif old.status is distinct from new.status then insert into public.fayda_editorial_log(corpus_id,actor_id,from_status,to_status) values(new.id,auth.uid(),old.status,new.status);end if;
 return new;
end $$;
revoke all on function fayda_internal.record_editorial() from public,anon,authenticated;
create trigger fayda_corpus_audit after insert or update on public.fayda_corpus for each row execute function fayda_internal.record_editorial();

-- Disable all legacy browser writes; legacy schema may not exist on an empty staging project.
-- No rows are deleted. Read permissions/policies are unchanged and must still be audited.
do $$declare t text; begin
 foreach t in array array['works','verses','verse_revisions','verse_comments'] loop
  if to_regclass('public.'||t) is not null then
   execute format('revoke insert, update, delete, truncate on public.%I from public,anon,authenticated',t);
   -- Also remove potentially inherited column-level write grants.
   execute (select format('revoke insert (%s), update (%s) on public.%I from public,anon,authenticated',cols,cols,t) from (select string_agg(quote_ident(attname),',' order by attnum) cols from pg_attribute where attrelid=to_regclass('public.'||t) and attnum>0 and not attisdropped) a);
  end if;
 end loop;
end $$;
commit;
