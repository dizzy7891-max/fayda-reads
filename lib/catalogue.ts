import {searchKey,searchWords} from "./search-text";
import type { SupabaseClient } from "@supabase/supabase-js";
import {type Edition,safeHttps} from "./books";
import {editorialDisplay} from "./editorial-display";
import { BAYE_NIASS_COLLECTIONS } from "../data/collections";

export type Source = "legacy" | "editorial" | "community";
export type CatalogueItem = {
  id:string; slug:string; source:Source; community:boolean; href:string;
  title_ar?:string|null; title_phonetic?:string|null; title_fr?:string|null; title_en?:string|null; incipit_phonetic?:string;
  author_name?:string|null; collection:string; sub_collection?:string|null; sub_section?:string|null;
  excerpt?:{start:number;end:number}; edition?:Edition; cover_url?:string; cover_style?:string; verses?:{count:number}[]; language?:string; synopsis?:string;
};
type Legacy = Omit<CatalogueItem,"source"|"community"|"href"|"collection"> & {collection_id?:string|null};
type Editorial = {id:string;title:string;author:string;collection:string;edition?:Edition;incipit?:string|null;incipit_ar?:string|null};
type Story = {id:string;cover_style?:string;title:string;category:string;language:string;synopsis:string;author:{display_name:string}|null};
export const sourceLabels:Record<Source,string>={legacy:"Archive",editorial:"Patrimoine",community:"Communauté"};
export const normalize=(s:string)=>s.normalize("NFD").replace(/\p{M}/gu,"").replace(/ـ/g,"").toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
export const title=(w:CatalogueItem)=>w.title_phonetic||w.title_fr||w.title_ar||w.title_en||"Sans titre";
export const author=(w:CatalogueItem)=>w.author_name?.trim()||"Auteur non renseigné";
export const favoriteKey=(w:CatalogueItem)=>w.source==="legacy"?w.slug:w.source+":"+w.id;
export const isHeading=(w:CatalogueItem)=>w.source==="legacy"&&!w.community&&/^حرف\s+\S+$/.test(normalize(w.title_ar||""))&&w.verses?.[0]?.count===1;
export const matches=(w:CatalogueItem,q:string)=>{const hay=searchKey([title(w),w.title_ar,w.title_fr,w.title_en,w.incipit_phonetic,author(w),w.collection,w.sub_collection,w.sub_section,w.synopsis].join(" "));return searchWords(q).every(word=>hay.includes(word));};
export function legacyItem(w:Legacy):CatalogueItem{
 const c=BAYE_NIASS_COLLECTIONS.find(c=>c.id===w.collection_id);
 return {...w,source:"legacy",community:w.collection_id==="condisciples",href:"/read/"+encodeURIComponent(w.slug),collection:c?.title_phonetic||w.collection_id||"Non classé"};
}
export function editorialItem(w:Editorial):CatalogueItem{const d=editorialDisplay(w.title,w.author);const incipit=w.incipit?.split(/\r?\n/)[0]?.trim()||undefined;const matched=!!d.arabic&&normalize(d.arabic)===normalize(w.incipit_ar?.split(/\r?\n/)[0]||"");return {id:w.id,slug:w.id,source:"editorial",community:false,href:(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(w.id)?"/texte/":"/patrimoine?oeuvre=")+encodeURIComponent(w.id),title_ar:d.arabic||undefined,title_phonetic:d.latin||(matched?incipit:undefined),incipit_phonetic:!d.latin&&w.edition?.book_id?incipit:undefined,title_fr:d.latin?undefined:d.title,author_name:d.author,excerpt:d.excerpt,collection:w.collection||"Non classé",edition:w.edition,cover_url:safeHttps(w.edition?.cover_url),sub_collection:w.edition?.book_title,sub_section:[w.edition?.chapter,w.edition?.section].filter(Boolean).join(" · ")||null};}
export function communityItem(w:Story):CatalogueItem{return {id:w.id,slug:w.id,source:"community",community:true,href:"/communaute?oeuvre="+encodeURIComponent(w.id),title_fr:w.title,author_name:w.author?.display_name,collection:w.category||"Non classé",language:w.language,synopsis:w.synopsis,cover_style:w.cover_style};}
export async function loadCatalogue(db:SupabaseClient,sampleLimit?:number,homePreview=false){
 const requests=await Promise.allSettled([
  readPages<Legacy>(async(a,b)=>await db.from("works").select("*,verses(count)").order("created_at",{ascending:false}).order("id").range(a,b),sampleLimit),
  readPages<Editorial>(async(a,b)=>{if(homePreview){const h=await db.rpc("fayda_home_heritage_v994");if(!h.error)return {data:a===0?h.data:[],error:null};}const r=await db.from("fayda_heritage").select("id,title,author,collection,edition,incipit:poem->verses->0->>transliteration,incipit_ar:poem->verses->0->>arabic").order("collection").order("title").order("id").range(a,b);if(r.error?.code==="42703")return await db.from("fayda_heritage").select("id,title,author,collection").order("collection").order("title").order("id").range(a,b);return r;},sampleLimit),
  readPages<Story>(async(a,b)=>await db.from("fayda_stories").select("id,title,category,language,synopsis,cover_style,author:fayda_profiles!fayda_stories_author_id_fkey(display_name)").eq("status","published").order("published_at",{ascending:false}).order("id").range(a,b),sampleLimit),
 ]);
 const items:CatalogueItem[]=[],errors:string[]=[];
 const labels=["archives du patrimoine","patrimoine de la Fayḍa","publications communautaires"];
 requests.forEach((r,i)=>{
  if(r.status==="rejected"){errors.push(labels[i]);return;}
  if(i===0)items.push(...(r.value as Legacy[]).map(legacyItem));
  if(i===1)items.push(...(r.value as Editorial[]).map(editorialItem));
  if(i===2)items.push(...(r.value as Story[]).map(communityItem));
 });
 return {items,errors};
}
async function readPages<T>(query:(a:number,b:number)=>Promise<{data:unknown;error:unknown}>,sampleLimit?:number):Promise<T[]>{
 const out:T[]=[];
 for(let offset=0;offset<10000;offset+=200){
  const end=sampleLimit?Math.min(offset+199,sampleLimit-1):offset+199;
  if(end<offset)return out;
  const {data,error}=await query(offset,end);
  if(error||!Array.isArray(data))throw Error("Source indisponible");
  out.push(...data as T[]);
  if(sampleLimit&&out.length>=sampleLimit||data.length<end-offset+1)return out;
 }
 throw Error("Source trop volumineuse pour ce catalogue");
}
// Signals, not proof of duplicates. No changes are made to any record.
export function auditCatalogue(items:CatalogueItem[]){
 const groups=new Map<string,Map<string,CatalogueItem>>();
 for(const w of items.filter(w=>!w.community&&!isHeading(w))){
  for(const raw of [w.title_ar,w.title_phonetic,w.title_fr]){
   const key=normalize(raw||"");if(key.length<3)continue;
   const group=groups.get(key)||new Map<string,CatalogueItem>();
   group.set(w.source+":"+w.id,w);groups.set(key,group);
  }
 }
 const seen=new Set<string>();
 const duplicates=[...groups.values()].filter(g=>g.size>1).map(g=>[...g.values()]).filter(g=>{const key=g.map(w=>w.source+":"+w.id).sort().join("|");if(seen.has(key))return false;seen.add(key);return true;});
 return {duplicates,headings:items.filter(isHeading),missingAuthors:items.filter(w=>!w.author_name?.trim()),unclassified:items.filter(w=>!w.community&&w.collection==="Non classé")};
}

// Suggestions from the current device only; no user analytics or external profile.
export function recommendCatalogue(items:CatalogueItem[],favoriteIds:string[],readingIds:string[],preferredCollections:string[]=[],limit=6){
 const readKeys=new Set(readingIds.map(x=>x.startsWith("heritage:")?x.slice(9):x));
 const favoriteSet=new Set(favoriteIds);
 const seen=(w:CatalogueItem)=>favoriteSet.has(favoriteKey(w))||readKeys.has(favoriteKey(w));
 const seed=items.filter(w=>seen(w)&&!isHeading(w));
 const collections=new Set([...preferredCollections,...seed.map(w=>w.collection)].filter(x=>x&&x!=="Non classé"));
 const authors=new Set(seed.map(author).filter(x=>x!=="Auteur non renseigné"));
 return items.filter(w=>!seen(w)&&!isHeading(w)).map(w=>{
  const sameCollection=collections.has(w.collection),sameAuthor=authors.has(author(w)),approved=w.source==="editorial";
  return {work:w,score:(sameCollection?5:0)+(sameAuthor?3:0)+(approved?1:0),reason:sameCollection?"Dans tes recueils ou thèmes":sameAuthor?"Auteur déjà lu":approved?"Patrimoine de la Fayḍa":"À découvrir"};
 }).sort((a,b)=>b.score-a.score||title(a.work).localeCompare(title(b.work),"fr")||favoriteKey(a.work).localeCompare(favoriteKey(b.work))).slice(0,limit);
}
