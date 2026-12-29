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
