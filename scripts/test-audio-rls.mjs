import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const {PGlite}=await import(process.env.PGLITE_MODULE||"@electric-sql/pglite");
const db=new PGlite();
const A="00000000-0000-4000-8000-000000000001", B="00000000-0000-4000-8000-000000000002", T="00000000-0000-4000-8000-000000000003", U="00000000-0000-4000-8000-000000000004";
let checks=0;
const q=(s,p=[])=>db.query(s,p);
const run=async f=>db.exec(await readFile(new URL("../database/"+f,import.meta.url),"utf8"));
async function role(id){await db.exec("reset role; set role "+(id?"authenticated":"anon"));await q("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[id||"",JSON.stringify({role:id?"authenticated":"anon",aal:"aal2"})]);}
async function denied(sql,p=[]){await assert.rejects(q(sql,p));checks++;}
async function count(sql,value,p=[]){assert.equal((await q(sql,p)).rows[0].v,value,sql);checks++;}
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
grant usage on schema auth to anon,authenticated;grant execute on function auth.uid(),auth.jwt() to anon,authenticated;
create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text references storage.buckets(id),name text,unique(bucket_id,name));
alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated;
grant select,insert,update,delete on storage.objects to anon,authenticated;
-- Deliberately simulate another broad policy: our specific bucket must remain protected.
create policy broad on storage.objects for all to anon,authenticated using(true) with check(true);
insert into storage.buckets values('other','other',false,100,null);`);
for(const f of ["install-community-v2.1.sql","install-discovery-v2.2.sql","install-admin-v2.4.sql","install-audio-v4.1.sql"])await run(f);
await run("install-audio-v4.1.sql"); // repeatable
await q("insert into auth.users values($1),($2)",[A,B]);await q("insert into public.fayda_admins values($1)",[A]);
const draft="insert into public.fayda_audio(id,title,reciter,category,rights_confirmed) values($1,'Test audio','Récitant','Zikr',true)";
const upload="insert into storage.objects(bucket_id,name) values('fayda-audio-v41',$1)";
const pub="update public.fayda_audio set status='published' where id=$1";
const objectCount="select count(*)::int v from storage.objects where bucket_id='fayda-audio-v41'";
const metaCount="select count(*)::int v from public.fayda_audio";
await role(B);await denied(draft,[T]);await denied(upload,[T+".mp3"]);
await role(A);await q(draft,[T]);await denied(pub,[T]);await denied(upload,[U+".mp3"]);await q(upload,[T+".mp3"]);
await count(metaCount,1);await count(objectCount,1);
await role(null);await count(metaCount,0);await count(objectCount,0);await denied(upload,[T+".mp3"]);
await role(B);await count(metaCount,0);await count(objectCount,0);
await role(A);await q(pub,[T]);
await role(null);await count(metaCount,1);await count(objectCount,1);await denied(upload,[U+".mp3"]);
await role(B);await count(metaCount,1);await count(objectCount,1);
assert.equal((await q("update public.fayda_audio set title='Intrusion' where id=$1 returning id",[T])).rows.length,0);checks++;
assert.equal((await q("delete from storage.objects where bucket_id='fayda-audio-v41' returning id")).rows.length,0);checks++;
await role(A);await denied("update public.fayda_audio set rights_confirmed=false where id=$1",[T]);
assert.equal((await q("delete from storage.objects where bucket_id='fayda-audio-v41' returning id")).rows.length,0);checks++;
assert.equal((await q("update storage.objects set name='hijack.mp3' where bucket_id='fayda-audio-v41' returning id")).rows.length,0);checks++;
await q("update public.fayda_audio set status='draft' where id=$1",[T]);
await role(null);await count(objectCount,0);await count(metaCount,0);
await role(A);await denied("delete from public.fayda_audio where id=$1 returning id",[T]);
await q("delete from storage.objects where bucket_id='fayda-audio-v41'");await q("delete from public.fayda_audio where id=$1",[T]);await count(metaCount,0);
await role(B);await q("insert into storage.objects(bucket_id,name) values('other','untouched')");
await count("select count(*)::int v from storage.objects where bucket_id='other'",1);
console.log("OK : "+checks+" contrôles RLS audio (stockage simulé, invités, membres, admin, publication, retrait, autre bucket).");
await db.close();
