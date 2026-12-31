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
await db.exec('create table public.works(id uuid primary key,title text);create table public.verses(id uuid primary key,work_id uuid references public.works(id),arabic_sadr text);grant select,insert,update,delete on public.works,public.verses to anon,authenticated;');
for(const f of ['install-library-v5.1.sql','install-library-v6.0.sql','install-library-v6.2.sql','install-library-v7.0.sql','install-library-v8.0.sql'])await run(f);
await run('install-editorial-v9.9.sql');
await run('install-removal-v9.9.2.sql');
await run('install-library-v9.9.4.sql');
await run('install-discovery-v10.sql');
await run('install-discovery-v10.sql');
await role(A);
async function book(name){return (await q("insert into fayda_books(title,collection,author,source_reference,created_by) values($1,'Test','Auteur','Source',$2) returning id",[name,A])).rows[0].id;}
const b=await book('Livre B'), other=await book('Livre C');
const p=JSON.stringify({id:'sample',title_ar:'اختبار',verses:[{id:'v1',position:1,arabic:'اختبار',transliteration:'Ikhtibar',translations:{fr:'Test'}}]});
async function add(bookId,i){let poem=JSON.parse(p);poem.id=bookId+'-'+i;return (await q("insert into fayda_corpus(source_id,original,reviewed,collection,author,imported_by,book_id,book_position) values($1,$2,$2,'Test','Auteur',$3,$4,$5) returning id",[poem.id,JSON.stringify(poem),A,bookId,i])).rows[0].id;}
const first=await add(b,1),second=await add(b,2);
await q("update fayda_corpus set status='approved' where id=$1",[first]);await q("update fayda_corpus set status='published' where id=$1",[first]);
await q("update fayda_corpus set status='pending' where id=$1",[second]);await q("update fayda_corpus set status='rejected',decision_note='test' where id=$1",[second]);
await denied("select fayda_publish_book_v994($1)",[b]);
await is("select status v from fayda_corpus where id=$1",'rejected',[second]);
await q("update fayda_corpus set status='draft' where id=$1",[second]);
const third=await add(b,3);
await q("update fayda_corpus set status='pending' where id=$1",[third]);
for(let i=4;i<=102;i++)await add(b,i);
const outside=await add(other,1);
const root=(await q("insert into fayda_library_sections(book_id,kind,title,position,source_reference) values($1,'chapter','Section',1,'Source') returning id",[b])).rows[0].id;
await q("insert into fayda_library_sections(book_id,parent_id,kind,title,position,source_reference) values($1,$2,'section','Enfant',1,'Source')",[b,root]);
for(const actor of [B,C,M,null]){await role(actor);await denied("select fayda_publish_book_v994($1)",[b]);}
await role(A);
let result=(await q("select fayda_publish_book_v994($1) v",[b])).rows[0].v;
assert.deepEqual(result,{texts_published:101,sections_published:2,total_texts:102});checks++;
await is("select status v from fayda_corpus where id=$1",'draft',[outside]);
await is("select count(*)::int v from fayda_corpus where book_id=$1 and status='published'",102,[b]);
await is("select count(*)::int v from fayda_library_sections where book_id=$1 and status='published'",2,[b]);
await is("select original->'verses'->0->>'arabic' v from fayda_corpus where id=$1",'اختبار',[second]);
assert.deepEqual((await q("select fayda_publish_book_v994($1) v",[b])).rows[0].v,{texts_published:0,sections_published:0,total_texts:102});checks++;
await role(null);
await is("select count(*)::int v from fayda_home_heritage_v994()",2);
await is("select count(*)::int v from fayda_home_heritage_v994() where incipit='Ikhtibar'",2);
await is("select count(*)::int v from fayda_home_heritage_v994() where id=$1",1,[first]);
await is("select count(*)::int v from fayda_home_heritage_v994() where id=$1",1,[second]);
await db.exec('reset role');await q("insert into fayda_removal_private.hidden(kind,entity_id) values('corpus',$1)",[first]);
await role(null);await is("select count(*)::int v from fayda_home_heritage_v994() where id=$1",0,[first]);
await role(A);await denied("select fayda_publish_book_v994($1)",[b]);

await role(null);
await is("select count(*)::int v from fayda_home_books_v10()",1);
await is("select text_count::int v from fayda_home_books_v10()",101);
await denied("select fayda_record_read_v10($1)",[second]);
await role(B);
await is("select fayda_record_read_v10($1) v",false,[second]);
await denied("select * from fayda_discovery_private.reads");
await denied("insert into fayda_featured_v10(kind,target_id) values('book',$1)",[b]);
for(const actor of [B,C,M]){
 await role(actor);await is("select fayda_consent_v10(true) v",true);
 await is("select fayda_record_read_v10($1) v",true,[second]);
 await is("select fayda_record_read_v10($1) v",true,[second]);
 await is("select fayda_record_read_v10($1) v",false,[first]);
}
await role(null);
await is("select reads::int v from fayda_popular_v10(false) where id=$1",3,[second]);
await is("select count(*)::int v from fayda_popular_v10(true)",0);
await role(B);await is("select fayda_consent_v10(false) v",false);
await role(null);await is("select count(*)::int v from fayda_popular_v10(false)",0);
await role(A);await is("select reads::int v from fayda_popular_v10(true) where id=$1",2,[second]);
await q("insert into fayda_featured_v10(kind,target_id) values('book',$1)",[b]);
await role(null);await is("select count(*)::int v from fayda_curated_v10()",1);
await role(A);await q("update fayda_featured_v10 set starts_at=now()+interval '1 day'");
await role(null);await is("select count(*)::int v from fayda_curated_v10()",0);
await role(A);await q("update fayda_featured_v10 set starts_at=now()-interval '1 day'");
await db.exec('reset role');await q("insert into fayda_removal_private.hidden(kind,entity_id) values('book',$1)",[b]);
await role(null);await is("select count(*)::int v from fayda_home_books_v10()",0);
await is("select count(*)::int v from fayda_curated_v10()",0);
await role(A);await is("select count(*)::int v from fayda_popular_v10(true)",0);
console.log("V10 : "+checks+" contrôles réussis");await db.close();
