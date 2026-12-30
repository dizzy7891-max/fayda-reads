import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const {PGlite}=await import(process.env.PGLITE_MODULE||"@electric-sql/pglite");
const db=new PGlite();
const A="00000000-0000-4000-8000-000000000001",B="00000000-0000-4000-8000-000000000002",M="00000000-0000-4000-8000-000000000003";
const q=(sql,args=[])=>db.query(sql,args);
async function role(id){await db.exec("reset role; set role "+(id?"authenticated":"anon"));await q("select set_config('request.jwt.claim.sub',$1,false)",[id||""]);}
async function count(n){assert.equal(Number((await q("select count(*) n from fayda_featured")).rows[0].n),n);}
try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;grant usage on schema auth to anon,authenticated;grant execute on function auth.uid(),auth.jwt() to anon,authenticated;`);
 await db.exec("create table public.works(id uuid primary key,title text); grant select,insert,update,delete on public.works to anon,authenticated;");
 for(const f of ["install-community-v2.1.sql","install-discovery-v2.2.sql","install-admin-v2.4.sql","install-launch-v3.11.sql"])await db.exec(await readFile(new URL("../database/"+f,import.meta.url),"utf8"));
 for(const id of [A,B,M])await q("insert into auth.users values($1)",[id]);
 await q("insert into fayda_moderators(user_id) values($1)",[M]);await q("insert into fayda_admins(user_id) values($1)",[M]);
 await role(A);await q("insert into fayda_profiles(id,display_name) values($1,'Auteur')",[A]);
 const chapters=JSON.stringify([{title:"Chapitre 1",text:"Test"}]);
 const story=(await q("insert into fayda_stories(author_id,title,category,chapters) values($1,'Publié','Récit',$2) returning id",[A,chapters])).rows[0].id;
 const draft=(await q("insert into fayda_stories(author_id,title,category,chapters) values($1,'Brouillon','Récit',$2) returning id",[A,chapters])).rows[0].id;
 await q("update fayda_stories set status='pending' where id=$1",[story]);
 await role(M);await q("update fayda_stories set status='published' where id=$1",[story]);
 await q("insert into fayda_featured(story_id) values($1)",[story]);
 await assert.rejects(q("insert into fayda_featured(story_id) values($1)",[draft]));
 await count(1);await role(null);await count(1);await assert.rejects(q("delete from fayda_featured"));
 await role(B);await count(1);await assert.rejects(q("insert into fayda_featured(story_id) values($1)",[draft]));assert.equal((await q("update fayda_featured set priority=1 returning story_id")).rows.length,0);
 await role(M);await q("update fayda_featured set starts_at=now()+interval '1 day'");await role(null);await count(0);
 await role(M);await count(1);await q("update fayda_featured set starts_at=now()-interval '1 day', ends_at=now()-interval '1 hour'");await role(B);await count(0);
 await role(M);await q("delete from fayda_featured");await count(0);
 console.log("OK : sélection éditoriale, accès admin, refus de brouillons et lecteurs, période publique, expiration.");
}finally{await db.close();}
