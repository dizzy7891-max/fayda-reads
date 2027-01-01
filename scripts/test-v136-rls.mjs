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
await run('install-enrichment-v13.6.sql');
await run('install-enrichment-v13.6.sql');
await role(A);
async function book(name){return (await q("insert into fayda_books(title,collection,author,source_reference,created_by) values($1,'Test','Auteur','Source',$2) returning id",[name,A])).rows[0].id;}
const b=await book('Livre B'), other=await book('Livre C');
const p=JSON.stringify({id:'sample',title_ar:'اختبار',verses:[{id:'v1',position:1,arabic:'اختبار',transliteration:'Ikhtibar',translations:{fr:'Test'}}]});
async function add(bookId,i){let poem=JSON.parse(p);poem.id=bookId+'-'+i;return (await q("insert into fayda_corpus(source_id,original,reviewed,collection,author,imported_by,book_id,book_position) values($1,$2,$2,'Test','Auteur',$3,$4,$5) returning id",[poem.id,JSON.stringify(poem),A,bookId,i])).rows[0].id;}
const first=await add(b,1),second=await add(b,2);
await q("update fayda_corpus set status='approved' where id=$1",[first]);await q("update fayda_corpus set status='published' where id=$1",[first]);
await q("update fayda_corpus set status='pending' where id=$1",[second]);await q("update fayda_corpus set status='rejected',decision_note='test' where id=$1",[second]);
const manifest={format:'fayda-library-v6',sections:[],texts:[1,2].map(position=>{const poem=JSON.parse(p);poem.id=b+'-'+position;poem.verses[0].transliteration='Nouveau';poem.verses[0].translations={fr:'   ',en:'English'};return {position,poem};})};
const preview=(m=manifest,arabic=false,book=b)=>q('select public.fayda_preview_enrichment_v136($1,$2,$3) v',[book,JSON.stringify(m),arabic]).then(r=>r.rows[0].v);
const apply=(token,m=manifest,arabic=false)=>q('select public.fayda_apply_enrichment_v136($1,$2,$3,$4,$5) v',[b,JSON.stringify(m),arabic,token,'Édition vérifiée']).then(r=>r.rows[0].v);
await role(null);await assert.rejects(preview());checks++;
await role(B);await assert.rejects(preview());await assert.rejects(apply('fake'));checks+=2;
await role(A);await assert.rejects(preview(manifest,false,other));checks++;
const invalid=structuredClone(manifest);invalid.texts[1].poem.verses[0].id='wrong';await assert.rejects(preview(invalid));checks++;
const prev=await preview();assert.equal(prev.changed_texts,2);assert.equal(prev.changed_fields,4);checks+=2;
await is("select poem->'verses'->0->>'transliteration' v from fayda_heritage where id=$1",'Ikhtibar',[first]);
const changed=await apply(prev.token);assert.equal(changed.updated,2);assert.equal(changed.published_updated,1);checks+=2;
await is("select poem->'verses'->0->>'transliteration' v from fayda_heritage where id=$1",'Nouveau',[first]);
await is("select poem->'verses'->0->'translations'->>'fr' v from fayda_heritage where id=$1",'Test',[first]);
await is("select original->'verses'->0->>'transliteration' v from fayda_corpus where id=$1",'Ikhtibar',[first]);
await is("select status v from fayda_corpus where id=$1",'rejected',[second]);
await is("select count(*)::int v from fayda_heritage where id=$1",0,[second]);
await assert.rejects(apply(prev.token));checks++;
assert.equal((await preview()).changed_texts,0);checks++;
const arab=structuredClone(manifest);arab.texts[0].poem.verses[0].arabic='تجربة';
await assert.rejects(preview(arab));checks++;
const ap=await preview(arab,true);
await assert.rejects(apply(ap.token,arab,false));checks++;
await apply(ap.token,arab,true);
await is("select poem->'verses'->0->>'arabic' v from fayda_heritage where id=$1",'تجربة',[first]);
await is("select original->'verses'->0->>'arabic' v from fayda_corpus where id=$1",'اختبار',[first]);
await denied("update fayda_corpus set reviewed=jsonb_set(reviewed,'{verses,0,arabic}','\"tampered\"') where id=$1",[first]);
await q("update fayda_corpus set status='approved' where id=$1",[first]);
await q("update fayda_corpus set status='published' where id=$1",[first]);
await is("select poem->'verses'->0->>'arabic' v from fayda_heritage where id=$1",'تجربة',[first]);
await denied("select * from fayda_internal.enrichment_log_v136");await denied("select * from fayda_internal.enrichment_guard_v136");
await db.exec('reset role');await is("select count(*)::int v from fayda_internal.enrichment_log_v136",3);
await is("select count(*)::int v from fayda_internal.enrichment_guard_v136",0);
// Optional real Kâshif manifest regression; supplied local file, no production connection.
if(process.env.KASHIF_DIR){
 const {readdir}=await import('node:fs/promises');
 const dir=process.env.KASHIF_DIR;
 const files=(await readdir(dir)).filter(f=>/^Kashif-al-Ilbas-\d\d-.*-import-v6.json$/.test(f)).sort();
 await role(A);const kb=await book('Kashif test');
 for(const file of files){
  const source=JSON.parse(await readFile(dir+'/'+file,'utf8'));
  for(const t of source.texts)await q("insert into fayda_corpus(source_id,original,reviewed,collection,author,imported_by,book_id,book_position) values($1,$2,$2,'Test','Auteur',$3,$4,$5)",[t.poem.id,JSON.stringify(t.poem),A,kb,t.position]);
 }
 const m=JSON.parse(await readFile(dir+'/Kashif-al-Ilbas-multilingue-travail.json','utf8'));
 const pre=await preview(m,false,kb);
 assert.equal(pre.matched,12);checks++;
 const result=await q('select public.fayda_apply_enrichment_v136($1,$2,false,$3,$4) v',[kb,JSON.stringify(m),pre.token,'Test local uniquement']);
 assert.equal(result.rows[0].v.updated,1);assert.equal((await preview(m,false,kb)).changed_texts,0);checks+=2;
 console.log('Kâshif:',pre.matched,'reconnus,',pre.changed_texts,'à modifier,',pre.changed_passages,'passages,',pre.changed_fields,'champs');
}
console.log('V13.6:',checks,'contrôles réussis');await db.close();
