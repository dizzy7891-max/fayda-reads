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
await run('install-reports-v13.2.sql');
await run('install-reports-v13.2.sql');
await role(A);
async function book(name){return (await q("insert into fayda_books(title,collection,author,source_reference,created_by) values($1,'Test','Auteur','Source',$2) returning id",[name,A])).rows[0].id;}
const b=await book('Livre B'), other=await book('Livre C');
const p=JSON.stringify({id:'sample',title_ar:'اختبار',verses:[{id:'v1',position:1,arabic:'اختبار',transliteration:'Ikhtibar',translations:{fr:'Test'}}]});
async function add(bookId,i){let poem=JSON.parse(p);poem.id=bookId+'-'+i;return (await q("insert into fayda_corpus(source_id,original,reviewed,collection,author,imported_by,book_id,book_position) values($1,$2,$2,'Test','Auteur',$3,$4,$5) returning id",[poem.id,JSON.stringify(poem),A,bookId,i])).rows[0].id;}
const first=await add(b,1),second=await add(b,2);
await q("update fayda_corpus set status='approved' where id=$1",[first]);await q("update fayda_corpus set status='published' where id=$1",[first]);
await q("update fayda_corpus set status='pending' where id=$1",[second]);await q("update fayda_corpus set status='rejected',decision_note='test' where id=$1",[second]);
const root=(await q("insert into fayda_library_sections(book_id,kind,title,position,source_reference) values($1,'chapter','Rubrique',1,'Source') returning id",[b])).rows[0].id;
await q("update fayda_library_sections set status='published' where id=$1",[root]);
const draft=(await q("insert into fayda_library_sections(book_id,kind,title,position,source_reference) values($1,'chapter','Brouillon',2,'Source') returning id",[b])).rows[0].id;
const table='public.fayda_heritage_reports_v132';
const submit=(kind,id,passage='',reason='arabic')=>q("insert into "+table+"(target_kind,target_id,passage_id,reason,detail) values($1,$2,$3,$4,'Correction proposée') returning id",[kind,id,passage,reason]);
await role(null);await denied("select * from "+table);await assert.rejects(submit('passage',first,'v1'));checks++;
await role(M);
const report=(await submit('passage',first,'v1')).rows[0].id;
await is("select passage_snapshot->>'arabic' v from "+table+" where id=$1",'اختبار',[report]);
await is("select target_book_id::text v from "+table+" where id=$1",b,[report]);
await assert.rejects(submit('passage',first,'v1'));checks++;
await assert.rejects(submit('passage',first,'fake'));checks++;
await assert.rejects(submit('passage',second,'v1'));checks++;
await assert.rejects(submit('section',draft));checks++;
await assert.rejects(submit('book',other));checks++;
await submit('book',b);await submit('section',root);await submit('text',first);
await denied("update "+table+" set detail='tampered' where id=$1",[report]);
await denied("delete from "+table+" where id=$1",[report]);
await q("update "+table+" set status='accepted' where id=$1",[report]);
await is("select status v from "+table+" where id=$1",'pending',[report]);
await db.exec('reset role');let reader='00000000-0000-4000-8000-000000000005';await q('insert into auth.users values($1)',[reader]);
await role(reader);await is("select count(*)::int v from "+table,0);
await db.exec('reset role');await q("insert into fayda_profiles(id,display_name) values($1,'Lecteur test')",[reader]);await q("insert into fayda_suspensions(user_id,reason,suspended_by) values($1,'Test suspension',$2)",[reader,A]);await role(reader);await assert.rejects(submit('passage',first,'v1'));checks++;
await role(B);await is("select count(*)::int v from "+table,4);
await denied("update "+table+" set status='accepted',decision_note='Proposition correcte' where id=$1",[report]);
await q("update "+table+" set status='reviewing',review_note='Vérifier édition' where id=$1",[report]);
await denied("update "+table+" set status='accepted',decision_note='Proposition correcte' where id=$1",[report]);
await role(C);await denied("update "+table+" set status='rejected',decision_note='Non conforme' where id=$1",[report]);
await role(A);await denied("update "+table+" set status='accepted',decision_note='' where id=$1",[report]);
await q("update "+table+" set status='accepted',decision_note='À traiter dans une édition vérifiée' where id=$1",[report]);
await is("select decided_by::text v from "+table+" where id=$1",A,[report]);
await is("select poem->'verses'->0->>'arabic' v from fayda_heritage where id=$1",'اختبار',[first]);
await role(M);await is("select status v from "+table+" where id=$1",'accepted',[report]);
await submit('passage',first,'v1'); // closed reports do not prevent subsequent submissions
await db.exec('reset role');await q("insert into fayda_removal_private.hidden(kind,entity_id) values('corpus',$1)",[first]);await role(M);await assert.rejects(submit('passage',first,'v1','translation'));checks++;
console.log('V13.2 : '+checks+' contrôles de sécurité et intégrité réussis.');await db.close();
