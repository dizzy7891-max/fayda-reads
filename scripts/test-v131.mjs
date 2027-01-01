import assert from "node:assert/strict";
import {registerHooks} from "node:module";
registerHooks({resolve(specifier,context,next){try{return next(specifier,context)}catch(e){if(e.code==="ERR_MODULE_NOT_FOUND"&&specifier.startsWith(".")&&!specifier.endsWith(".ts"))return next(specifier+".ts",context);throw e;}}});
const {fetchPublicHomeChapterIndexes}=await import("../lib/public-reading.ts");
const {chapterCards}=await import("../lib/home-chapters.ts");
const roots=[{id:"r",book_id:"structured",kind:"chapter",parent_id:null,status:"published",title:"Chapitre",title_ar:"",position:1}];
const sections=[...roots,{id:"s",book_id:"structured",kind:"section",parent_id:"r",status:"published",title:"Section",title_ar:"",position:1},{id:"d",book_id:"structured",kind:"chapter",parent_id:null,status:"draft",title:"Private",position:2}];
const tables={fayda_library_sections:sections,fayda_heritage:[{id:"a",edition:{book_id:"structured"}},{id:"b",edition:{book_id:"structured"}},{id:"other",edition:{book_id:"other"}}],fayda_library_placements:[{corpus_id:"a",book_id:"structured",section_id:"s"},{corpus_id:"b",book_id:"structured",section_id:"d"}]};
function fake(tables,missing=false){
 const calls=[];
 return {calls,db:{from(table){
  let filters=[],columns="";
  const q={select(c){columns=c;return q},in(k,values){filters.push(x=>values.includes(x[k]));return q},eq(k,v){filters.push(x=>(k==="edition->>book_id"?x.edition?.book_id:x[k])===v);return q},is(k,v){return q.eq(k,v)},order(){return q},range(a,b){calls.push({table,columns,a,b});return Promise.resolve(missing?{data:null,error:{code:"42P01"}}:{data:(tables[table]||[]).filter(x=>filters.every(f=>f(x))).slice(a,b+1),error:null})}};return q;
 }}};
}
const candidateIds=["structured",...Array.from({length:7},(_,i)=>"single"+i),"structured"];
let f=fake(tables);
let result=await fetchPublicHomeChapterIndexes(candidateIds,f.db);
assert.deepEqual(Object.keys(result),["structured"]);
assert.equal(f.calls.length,4); // 8 individual checks + 3 index reads in V13.0
assert.equal(f.calls[0].columns,"book_id,id");
assert.equal(f.calls.find(c=>c.table==="fayda_heritage").columns,"id,edition");
const cards=chapterCards({id:"structured",kind:"book",title:"Book",collection:"Al-Jamiu",author:"Author",text_count:2},result.structured);
assert.equal(cards.length,1);assert.equal(cards[0].text_count,1);assert.equal(cards[0].sectionId,"r");
f=fake(tables);await fetchPublicHomeChapterIndexes([],f.db);assert.equal(f.calls.length,0);
f=fake(tables,true);result=await fetchPublicHomeChapterIndexes(candidateIds,f.db);assert.equal(Object.keys(result).length,0);assert.equal(f.calls.length,1);
const longRoots=Array.from({length:201},(_,i)=>({...roots[0],id:"r"+i,book_id:i===200?"last":"many"}));
f=fake({...tables,fayda_library_sections:longRoots});result=await fetchPublicHomeChapterIndexes(["many","last"],f.db);assert.equal(Object.keys(result).length,2);assert.equal(f.calls[1].a,200);
console.log("V13.1 : lot 8 ouvrages, 4 requêtes au lieu de 11 (fixture); pagination, doublons, brouillons, fallback et projection minimale OK.");
