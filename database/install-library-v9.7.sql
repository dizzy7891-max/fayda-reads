-- V9.7, à exécuter manuellement une seule fois après V8.0. Tables de lecture V8 inchangées.
begin;
create table public.fayda_study_sync (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 generation uuid not null default gen_random_uuid(),
 revision bigint not null default 1 check(revision>0),
 updated_at timestamptz not null default now(),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=400000
 and payload ?& array['memory','titles','plan'] and payload - array['memory','titles','plan']='{}'::jsonb
 and jsonb_typeof(payload->'memory')='object' and jsonb_typeof(payload->'titles')='object' and jsonb_typeof(payload->'plan')='object')
);
alter table public.fayda_study_sync enable row level security;
revoke all on public.fayda_study_sync from public,anon,authenticated;
grant select,delete on public.fayda_study_sync to authenticated;
grant insert(payload),update(payload) on public.fayda_study_sync to authenticated;
create policy study_read_v97 on public.fayda_study_sync for select to authenticated using ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create policy study_insert_v97 on public.fayda_study_sync for insert to authenticated with check ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create policy study_update_v97 on public.fayda_study_sync for update to authenticated using ((select public.fayda_signed_in()) and user_id=(select auth.uid())) with check ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create policy study_delete_v97 on public.fayda_study_sync for delete to authenticated using ((select public.fayda_signed_in()) and user_id=(select auth.uid()));
create trigger fayda_study_revision_v97 before update on public.fayda_study_sync for each row execute function public.fayda_sync_revision_v8();
create function public.fayda_save_study_v97(expected_user uuid,expected_generation uuid,expected_revision bigint,snapshot jsonb) returns bigint
language plpgsql security invoker set search_path='' as $$
declare v bigint;
begin
 if not public.fayda_signed_in() or expected_user is distinct from auth.uid() or expected_revision is null or expected_revision<0 then raise exception 'Invalid account or revision';end if;
 if expected_revision=0 and expected_generation is null then
  insert into public.fayda_study_sync(payload) values(snapshot) on conflict(user_id) do nothing returning revision into v;
 else
  update public.fayda_study_sync set payload=snapshot where user_id=auth.uid() and generation=expected_generation and revision=expected_revision returning revision into v;
 end if;
 if v is null then raise exception 'Snapshot conflict; reload first' using errcode='40001';end if;
 return v;
end $$;
revoke all on function public.fayda_save_study_v97(uuid,uuid,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.fayda_save_study_v97(uuid,uuid,bigint,jsonb) to authenticated;
commit;
