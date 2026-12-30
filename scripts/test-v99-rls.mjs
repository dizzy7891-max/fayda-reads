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
await q("insert into fayda_staff values($1,'editor'),($2,'reviewer')",[B,C]);
await db.exec('create table public.works(id uuid primary key,title text);grant select,insert,update,delete on public.works to anon,authenticated;');
for(const f of ['install-library-v5.1.sql','install-library-v6.0.sql','install-library-v6.2.sql','install-library-v7.0.sql','install-library-v8.0.sql'])await run(f);
await run('install-editorial-v9.9.sql');
const poem=id=>JSON.stringify({id,title_ar:'اختبار',verses:[{id:'v1',position:1,arabic:'اختبار',translations:{fr:'Test'}}]});
async function draft(id,owner,collection='Test'){return (await q("insert into fayda_corpus(source_id,original,reviewed,collection,author,imported_by) values($1,$2,$2,$3,'Test',$4) returning id,updated_at",[id,poem(id),collection,owner])).rows[0]}
await role(A);const a=await draft('test-admin',A);
await denied("update fayda_corpus set reviewed=jsonb_set(reviewed,'{verses,0,arabic}','\"changed\"') where id=$1",[a.id]);
await q("update fayda_corpus set status='approved' where id=$1",[a.id]);await is("select reviewed_by v from fayda_corpus where id=$1",A,[a.id]);
await q("update fayda_corpus set status='published' where id=$1",[a.id]);
await role(null);await is("select count(*)::int v from fayda_heritage where id=$1",1,[a.id]);
await role(B);const b=await draft('test-editor',B);await denied("update fayda_corpus set status='approved' where id=$1",[b.id]);
await q("update fayda_corpus set status='pending' where id=$1",[b.id]);
await denied("update fayda_corpus set status='published' where id=$1",[b.id]);
await role(C);await denied("update fayda_corpus set status='approved' where id=$1",[b.id]);await denied("update fayda_corpus set status='rejected',decision_note='test' where id=$1",[b.id]);
await q("update fayda_corpus set decision_note='Recommandé' where id=$1",[b.id]);
await is("select status v from fayda_corpus where id=$1",'pending',[b.id]);
await is("select count(*)::int v from fayda_editorial_log where corpus_id=$1 and note='Recommandé'",1,[b.id]);
await denied("select fayda_validate_publish_v99(id,updated_at,reviewed,collection,author,'',audio_url,audio_cues) from fayda_corpus where id=$1",[b.id]);
await role(A);await q("select fayda_validate_publish_v99(id,updated_at,reviewed,collection,author,'',audio_url,audio_cues) from fayda_corpus where id=$1",[b.id]);
await is("select status v from fayda_corpus where id=$1",'published',[b.id]);
const c=await draft('unclassified',A,'Non classé');
await denied("select fayda_validate_publish_v99(id,updated_at,reviewed,collection,author,'',audio_url,audio_cues) from fayda_corpus where id=$1",[c.id]);
await is("select status v from fayda_corpus where id=$1",'draft',[c.id]);
const chapters=JSON.stringify([{title:'Chapitre 1',text:'Texte test'}]);
async function story(owner){return (await q("insert into fayda_stories(author_id,title,category,chapters) values($1,'Test','Récit',$2) returning id",[owner,chapters])).rows[0].id}
await role(B);const s=await story(B);await q("update fayda_stories set status='pending' where id=$1",[s]);
await role(M);assert.equal((await q("update fayda_stories set status='published' where id=$1 returning id",[s])).rows.length,0);checks++;
await role(A);await q("update fayda_stories set status='published' where id=$1",[s]);await is("select status v from fayda_stories where id=$1",'published',[s]);const own=await story(A);
await q("update fayda_stories set status='published' where id=$1",[own]);await is("select status v from fayda_stories where id=$1",'published',[own]);
await role(B);const release=(await q("insert into fayda_releases(story_id,author_id,chapter,status) values($1,$2,$3,'pending') returning id",[s,B,JSON.stringify({title:'Suite',text:'Test'})])).rows[0].id;
await role(M);assert.equal((await q("update fayda_releases set status='approved' where id=$1 returning id",[release])).rows.length,0);checks++;
await role(A);await q("update fayda_releases set status='approved' where id=$1",[release]);await q("update fayda_releases set status='published' where id=$1",[release]);await is("select status v from fayda_releases where id=$1",'published',[release]);await is("select jsonb_array_length(chapters) v from fayda_stories where id=$1",2,[s]);
await is("select count(*)::int v from fayda_community_decisions_v99 where entity_id=$1 and actor_id=$2 and to_status='published'",1,[s,A]);
await role(B);await is("select count(*)::int v from fayda_community_decisions_v99",0);
await role(A);const tr=await draft('translation',A);
const proposal=(await q("insert into fayda_translation_proposals(corpus_id,passage_id,field,suggestion,reference) values($1,'v1','fr','Correction','Source test') returning id",[tr.id])).rows[0].id;
await role(C);assert.equal((await q("update fayda_translation_proposals set status='accepted',review_note='Test' where id=$1 returning id",[proposal])).rows.length,0);checks++;
await role(A);await q("update fayda_translation_proposals set status='accepted',review_note='Vérifié' where id=$1",[proposal]);await is("select reviewed#>>'{verses,0,translations,fr}' v from fayda_corpus where id=$1",'Correction',[tr.id]);
await db.close();console.log('V9.9: '+checks+' checks passed');
