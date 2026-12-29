import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite();
const [A,B,C,M]=[1,2,3,4].map(n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'));
let checks=0;
const q=(sql,p=[])=>db.query(sql,p);
const run=async file=>db.exec(await readFile(new URL('../database/'+file,import.meta.url),'utf8'));
async function role(id,aal='aal1'){await db.exec('reset role; set role '+(id?'authenticated':'anon'));await q("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[id||'',JSON.stringify({aal})]);}
async function denied(sql,p=[]){await assert.rejects(q(sql,p));checks++;}
async function is(sql,value,p=[]){assert.equal((await q(sql,p)).rows[0].v,value,sql);checks++;}
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
create table auth.mfa_factors(user_id uuid, status text, factor_type text);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
grant usage on schema auth to anon,authenticated;grant execute on function auth.uid(),auth.jwt() to anon,authenticated;`);
for(const f of ['install-community-v2.1.sql','install-discovery-v2.2.sql','install-admin-v2.4.sql','install-books-v2.6.sql','install-social-v2.7.sql','install-reading-v2.8.sql','install-clubs-v2.9.sql','install-author-v3.0.sql','install-members-v3.4.sql'])await run(f);
for(const id of [A,B,C,M]){await q('insert into auth.users values($1)',[id]);await q("insert into fayda_profiles(id,display_name) values($1,'Profil test')",[id]);}
await q('insert into fayda_admins values($1)',[A]);await q('insert into fayda_moderators values($1)',[M]);
const chapters=JSON.stringify([{title:'Chapitre 1',text:'Texte test'}]);
await role(B);const story=(await q("insert into fayda_stories(author_id,title,category,chapters) values($1,'Test','Récit',$2) returning id",[B,chapters])).rows[0].id;
await q("update fayda_stories set status='pending' where id=$1",[story]);
await role(M);await q("update fayda_stories set status='published' where id=$1",[story]);
const suspend=(id,by=A)=>q("insert into fayda_suspensions(user_id,reason,suspended_by) values($1,'Motif test',$2)",[id,by]);
await role(B,'aal2');await assert.rejects(suspend(C,B));checks++;
await role(A);await assert.rejects(suspend(B));checks++;
await role(A,'aal2');await assert.rejects(suspend(A));await assert.rejects(suspend(M));checks+=2;await suspend(B);
await denied("insert into fayda_staff(user_id,role) values($1,'editor')",[B]);
await denied("insert into fayda_moderators(user_id) values($1)",[B]);
await role(C);await is('select count(*)::int v from fayda_suspensions',0);await is('select fayda_can_participate() v',true);
await role(B);await is('select count(*)::int v from fayda_suspensions',1);await is('select fayda_can_participate() v',false);
await denied("insert into fayda_stories(author_id,title,category,chapters) values($1,'Test','Récit',$2)",[B,chapters]);
await denied("insert into fayda_comments(story_id,author_id,body) values($1,$2,'Test commentaire')",[story,B]);
await denied("insert into fayda_follows(follower_id,author_id) values($1,$2)",[B,C]);
assert.equal((await q("update fayda_profiles set display_name='Changé' where id=$1 returning id",[B])).rows.length,0);checks++;
assert.equal((await q("delete from fayda_suspensions where user_id=$1 returning user_id",[B])).rows.length,0);checks++;
await role(null);await is("select count(*)::int v from fayda_stories where id=$1 and status='published'",1,[story]);await denied("select * from fayda_suspensions");
await role(A);assert.equal((await q("delete from fayda_suspensions where user_id=$1 returning user_id",[B])).rows.length,0);checks++;
await role(A,'aal2');await q("delete from fayda_suspensions where user_id=$1",[B]);
await role(B);await is('select fayda_can_participate() v',true);
await q("insert into fayda_comments(story_id,author_id,body) values($1,$2,'Test réactivation')",[story,B]);
await db.exec('reset role');await assert.rejects(run('OPTIONAL-enforce-admin-mfa-v3.4.sql'));checks++;await db.exec('rollback');
await q("insert into auth.mfa_factors values($1,'verified','totp')",[A]);await run('OPTIONAL-enforce-admin-mfa-v3.4.sql');
await role(A);await is('select fayda_is_admin() v',false);await is('select fayda_editorial_role() v',null);
await role(A,'aal2');await is('select fayda_is_admin() v',true);await is('select fayda_editorial_role() v','admin');
await db.exec('reset role');await run('ROLLBACK-admin-mfa-v3.4.sql');await role(A);await is('select fayda_editorial_role() v','admin');
console.log('OK : '+checks+' vérifications des suspensions et du contrôle MFA SQL.');await db.close();
