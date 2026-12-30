-- Additive migration after V4.1 and previous editorial/community migrations.
begin;
create table if not exists public.fayda_audio_lists (
 user_id uuid primary key references auth.users(id) on delete cascade,
 favorites uuid[] not null default '{}', playlist uuid[] not null default '{}',
 updated_at timestamptz not null default now(),
 constraint fayda_audio_lists_limit check(cardinality(favorites)<=500 and cardinality(playlist)<=500 and array_position(favorites,null) is null and array_position(playlist,null) is null)
);
alter table public.fayda_audio_lists enable row level security;
revoke all on public.fayda_audio_lists from public,anon,authenticated;
grant select,insert,update,delete on public.fayda_audio_lists to authenticated;
drop policy if exists audio_lists_owner on public.fayda_audio_lists;
create policy audio_lists_owner on public.fayda_audio_lists for all to authenticated using ((select public.fayda_signed_in()) and user_id=(select auth.uid())) with check ((select public.fayda_signed_in()) and user_id=(select auth.uid()));

-- Proposals are separate from source material and never publish a translation.
create table if not exists public.fayda_translation_proposals (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 heritage_id uuid not null references public.fayda_corpus(id) on delete cascade,
 passage_ref text not null check(length(trim(passage_ref)) between 1 and 160),
 language text not null check(language in ('fr','en','wo')),
 translation text not null check(length(trim(translation)) between 1 and 8000),
 source text not null check(length(trim(source)) between 1 and 1000),
 status text not null default 'pending' check(status in ('pending','accepted','rejected')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz, reviewed_by uuid references auth.users(id) on delete set null
);
create index if not exists fayda_translation_proposals_owner on public.fayda_translation_proposals(user_id,created_at desc);
create index if not exists fayda_translation_proposals_queue on public.fayda_translation_proposals(status,created_at);
alter table public.fayda_translation_proposals enable row level security;
revoke all on public.fayda_translation_proposals from public,anon,authenticated;
grant select on public.fayda_translation_proposals to authenticated;
grant insert(heritage_id,passage_ref,language,translation,source) on public.fayda_translation_proposals to authenticated;
grant update(status) on public.fayda_translation_proposals to authenticated;
drop policy if exists translation_read on public.fayda_translation_proposals;
create policy translation_read on public.fayda_translation_proposals for select to authenticated using ((select public.fayda_signed_in()) and (user_id=(select auth.uid()) or (select public.fayda_is_admin())));
drop policy if exists translation_submit on public.fayda_translation_proposals;
create policy translation_submit on public.fayda_translation_proposals for insert to authenticated with check ((select public.fayda_signed_in()) and user_id=(select auth.uid()) and status='pending' and exists(select 1 from public.fayda_heritage h where h.id=heritage_id));
-- Reuse existing member suspension rules when the V3.4 module is installed.
do $$ begin
 if to_regprocedure('public.fayda_can_participate()') is not null then
  execute 'drop policy if exists translation_active_member on public.fayda_translation_proposals';
  execute 'create policy translation_active_member on public.fayda_translation_proposals as restrictive for insert to authenticated with check ((select public.fayda_can_participate()))';
 end if;
end $$;
drop policy if exists translation_review on public.fayda_translation_proposals;
create policy translation_review on public.fayda_translation_proposals for update to authenticated using ((select public.fayda_is_admin()) and user_id<>(select auth.uid()) and status='pending') with check ((select public.fayda_is_admin()) and user_id<>(select auth.uid()) and status in ('accepted','rejected'));
create or replace function public.fayda_translation_review_v47() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if old.status<>'pending' or new.status not in ('accepted','rejected') then raise exception 'Invalid review transition'; end if;
 new.reviewed_by:=auth.uid(); new.reviewed_at:=now(); return new;
end;
$$;
revoke all on function public.fayda_translation_review_v47() from public,anon,authenticated;
drop trigger if exists translation_review_v47 on public.fayda_translation_proposals;
create trigger translation_review_v47 before update on public.fayda_translation_proposals for each row execute function public.fayda_translation_review_v47();

-- Log audio writes in a private, non-exposed implementation schema; entries are immutable to clients.
create schema if not exists fayda_internal_v47;
revoke all on schema fayda_internal_v47 from public,anon,authenticated;
create table if not exists public.fayda_audio_audit (
 id bigint generated always as identity primary key,
 audio_id uuid not null, actor_id uuid, action text not null,
 before_status text, after_status text, created_at timestamptz not null default now()
);
alter table public.fayda_audio_audit enable row level security;
revoke all on public.fayda_audio_audit from public,anon,authenticated;
grant select on public.fayda_audio_audit to authenticated;
drop policy if exists audio_audit_admin on public.fayda_audio_audit;
create policy audio_audit_admin on public.fayda_audio_audit for select to authenticated using ((select public.fayda_is_admin()));
create or replace function fayda_internal_v47.log_audio() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then insert into public.fayda_audio_audit(audio_id,actor_id,action,after_status) values(new.id,auth.uid(),tg_op,new.status); return new;
 elsif tg_op='DELETE' then insert into public.fayda_audio_audit(audio_id,actor_id,action,before_status) values(old.id,auth.uid(),tg_op,old.status); return old;
 else insert into public.fayda_audio_audit(audio_id,actor_id,action,before_status,after_status) values(new.id,auth.uid(),tg_op,old.status,new.status); return new;
 end if;
end;
$$;
revoke all on function fayda_internal_v47.log_audio() from public,anon,authenticated;
drop trigger if exists audio_audit_v47 on public.fayda_audio;
create trigger audio_audit_v47 after insert or update or delete on public.fayda_audio for each row execute function fayda_internal_v47.log_audio();
commit;
