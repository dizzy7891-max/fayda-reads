import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import type {ReadingBook,Passage} from "./reading";
import {supabaseConfig,configurationMessage} from "./supabase-config";
let client:SupabaseClient|null=null;
function publicDb(){
 if(!client){if(!supabaseConfig)throw Error(configurationMessage);client=createClient(supabaseConfig.url,supabaseConfig.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"fayda-public-reader"}});}
 return client;
}
export type HeritageVerse={id:string;verse_number:number;arabic_sadr:string;arabic_ajuz:string|null;phonetic_sadr:string|null;phonetic_ajuz:string|null;translation_fr:string|null;translation_en:string|null;is_verified:boolean};
export type HeritageWork={id:string;slug:string;title_ar:string;title_phonetic:string;title_fr:string;title_en:string;author_name?:string};
export function heritageBook(work:HeritageWork,verses:HeritageVerse[]):ReadingBook{
 return {id:"heritage:"+work.slug,title:work.title_phonetic||work.title_fr||work.title_ar||"Sans titre",author:work.author_name||"Auteur non renseigné",passages:verses.map(v=>({id:v.id,label:"Vers "+v.verse_number,arabic:[v.arabic_sadr,v.arabic_ajuz].filter(Boolean).join("\n"),phonetic:[v.phonetic_sadr,v.phonetic_ajuz].filter(Boolean).join("\n"),fr:v.translation_fr||undefined,en:v.translation_en||undefined,verified:v.is_verified}))};
}
export type PublicStory={id:string;author_id:string;title:string;language:string;chapters?:{title:string;text:string}[];author:{display_name:string}|null};
export function communityBook(story:PublicStory):ReadingBook{return {id:"community:"+story.id,title:story.title,author:story.author?.display_name||"Auteur non renseigné",passages:(story.chapters||[]).map((c,i):Passage=>({id:String(i),label:c.title,text:c.text,language:story.language}))};}
export async function fetchPublicHeritage(slug:string):Promise<ReadingBook>{
 const db=publicDb();const w=await db.from("works").select("id,slug,title_ar,title_phonetic,title_fr,title_en,author_name").eq("slug",slug).single();if(w.error||!w.data)throw Error("Œuvre non publique.");
 const verses:HeritageVerse[]=[];let offset=0;
 while(true){const r=await db.from("verses").select("id,verse_number,arabic_sadr,arabic_ajuz,phonetic_sadr,phonetic_ajuz,translation_fr,translation_en,is_verified").eq("work_id",w.data.id).order("verse_number").order("id").range(offset,offset+199);if(r.error||!r.data)throw Error("Vers indisponibles.");verses.push(...r.data as HeritageVerse[]);if(r.data.length<200)break;offset+=200;if(offset>20000)throw Error("Œuvre trop longue.");}
 return heritageBook(w.data as HeritageWork,verses);
}
export async function fetchPublicCommunity(id:string):Promise<ReadingBook>{
 const r=await publicDb().from("fayda_stories").select("id,author_id,title,language,chapters,author:fayda_profiles!fayda_stories_author_id_fkey(display_name)").eq("id",id).eq("status","published").single();if(r.error||!r.data)throw Error("Œuvre non publique.");return communityBook(r.data as unknown as PublicStory);
}
export async function fetchPublicEditorial(id:string):Promise<ReadingBook>{
 let r=await publicDb().from("fayda_heritage").select("id,title,author,poem,edition").eq("id",id).single();if(r.error?.code==="42703")r=await publicDb().from("fayda_heritage").select("id,title,author,poem").eq("id",id).single() as typeof r;if(r.error||!r.data)throw Error("Œuvre non publiée.");const {editorialBook}=await import("./editorial");return editorialBook(r.data);
}

// The documentary feature never reads the private corpus or historical archives.
export async function searchDocuments(q:string,field:import("./documentary").Field, thematic=false){
 const {terms,rankedCandidates,thematicEvidence,thematicWords}=await import("./documentary");
 const words=terms(q);if(!words.length)throw Error("Saisis au moins un mot significatif.");
 const expanded=thematic?thematicWords(q,field):[];
 const searches=[...new Set([q.trim(),...words,...expanded])].slice(0,11);
 const db=publicDb();
 const groups=await Promise.all(searches.map(async query=>{
  const r=await db.rpc("fayda_search_library_v6",{p_query:query,p_field:field,p_collection:"",p_offset:0});
  if(r.error)throw Error("Recherche documentaire indisponible. Vérifie la migration V6.0 et la connexion.");
  return (r.data||[]) as {id:string}[];
 }));
 const ids=rankedCandidates(groups);if(!ids.length)return {hits:[],limited:false,works:0};
 const r=await db.from("fayda_heritage").select("id,title,author,collection,poem,edition").in("id",ids);
 if(r.error)throw Error("Passages publiés indisponibles.");
 const rows=(r.data||[]) as import("./documentary").Source[];
 return {hits:thematicEvidence(rows,q,field,expanded),limited:groups.some(g=>g.length>=25)||new Set(groups.flat().map(g=>g.id)).size>ids.length,works:rows.length};
}

// Only public records, anonymous even when the reader is an administrator.
export type PublicBookRow={id:string;title:string;author:string;collection:string;edition:import("./books").Edition;incipit_ar?:string|null;incipit_transliteration?:string|null;first_arabic?:string|null;first_phonetic?:string|null};
export type PublicEditorialEntry={id:string;title:string;author:string;collection:string;poem:import("./editorial").CorpusPoem;edition?:import("./books").Edition};
export async function fetchPublicBookIndex(bookId:string,db=publicDb()){
 const {sectionColumns,orderBookTexts}=await import("./library-structure");
 const rows:PublicBookRow[]=[];
 for(let offset=0;;offset+=200){
  const r=await db.from("fayda_heritage").select("id,title,author,collection,edition,incipit_ar:poem->>incipit_ar,incipit_transliteration:poem->>incipit_transliteration,first_arabic:poem->verses->0->>arabic,first_phonetic:poem->verses->0->>transliteration").eq("edition->>book_id",bookId).order("id").range(offset,offset+199);
  if(r.error||!r.data)throw Error("Sommaire indisponible.");
  rows.push(...(r.data as PublicBookRow[]).filter(row=>row.edition?.book_id===bookId));
  if(r.data.length<200)break;
  if(offset>=9800)throw Error("Ouvrage trop volumineux.");
 }
 const read=async(table:string,columns:string,sort:string)=>{
  const out:unknown[]=[];
  for(let offset=0;;offset+=200){
   let request=db.from(table).select(columns).eq("book_id",bookId);
   if(table==="fayda_library_sections")request=request.eq("status","published");
   const r=await request.order(sort).range(offset,offset+199);
   if(r.error){if(["42P01","PGRST205"].includes(r.error.code))return [];throw Error("Structure indisponible.");}
   out.push(...(r.data||[]));
   if((r.data||[]).length<200)return out;
   if(offset>=9800)throw Error("Structure trop volumineuse.");
  }
 };
 const [s,p]=await Promise.all([read("fayda_library_sections",sectionColumns,"id"),read("fayda_library_placements","corpus_id,book_id,section_id","corpus_id")]);
 const sections=(s as import("./library-structure").LibrarySection[]).filter(n=>n.book_id===bookId&&n.status==="published");
 const placements=(p as import("./library-structure").Placement[]).filter(n=>n.book_id===bookId);
 return {rows:orderBookTexts(rows,sections,placements),sections,placements};
}

// Anonymous, paginated public search. Older installations retain the V6 search.
export type SearchHit={id:string;title:string;author:string;collection:string;book_title:string|null;passage_id:string|null;language:string|null;snippet:string;position?:number|null;score?:number};
export async function searchPublicLibrary(q:string,field:import("./search-text").SearchField,collection:string,page:number){
 const db=publicDb();
 const args={p_query:q.trim(),p_field:field,p_collection:collection.trim(),p_offset:page*20};
 const result=await db.rpc("fayda_search_library_v103",args);
 if(!result.error){const rows=(result.data||[]) as SearchHit[];return {hits:rows.slice(0,20),more:rows.length>20&&page<250,legacy:false};}
 if(!["PGRST202","42883"].includes(result.error.code))throw Error("Recherche indisponible. Réessaie dans quelques instants.");
 const older=await db.rpc("fayda_search_library_v6",{...args,p_offset:page*25});
 if(older.error)throw Error("Recherche indisponible. Vérifie la connexion et l’installation SQL.");
 const hits=(older.data||[]) as SearchHit[];
 return {hits,more:hits.length>=25&&page<200,legacy:true};
}

// Cheap existence check; only load the published index for genuinely structured books.
export async function fetchPublicHomeChapterIndex(bookId:string){
 const r=await publicDb().from("fayda_library_sections").select("id").eq("book_id",bookId).eq("status","published").eq("kind","chapter").is("parent_id",null).limit(1);
 if(r.error){if(["42P01","PGRST205"].includes(r.error.code))return null;throw r.error;}
 return r.data?.length?fetchPublicBookIndex(bookId):null;
}
