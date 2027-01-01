import "server-only";
import {cache} from "react";
import {connection} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {supabaseConfig} from "./supabase-config";
import {loadCatalogue} from "./catalogue";
import {fetchPublicBookIndex,type PublicEditorialEntry} from "./public-reading";
import type {BookCard} from "./discovery-v10";
import type {Metadata} from "next";
import {editorialDisplay} from "./editorial-display";
import {siteUrl} from "./site-url";

function anonymous(){
 if(!supabaseConfig)return null;
 return createClient(supabaseConfig.url,supabaseConfig.key,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:(input,init)=>fetch(input,{...init,cache:"no-store",signal:AbortSignal.timeout(3500)})}
 });
}
export const publicCatalogueSeed=cache(async(scope:number)=>{
 await connection();
 const db=anonymous();if(!db)return undefined;
 try{const [result,books]=await Promise.all([loadCatalogue(db,scope,scope===18),scope===18?db.rpc("fayda_home_books_v10").range(0,999):Promise.resolve(null)]);
 return result.errors.length?undefined:{items:result.items,scope,books:books&&!books.error?books.data as BookCard[]:undefined};
 }catch{return undefined;}
});
export const publicBookSeed=cache(async(id:string)=>{
 await connection();const db=anonymous();if(!db)return undefined;
 try{return await fetchPublicBookIndex(id,db);}catch{return undefined;}
});
export const publicTextSeed=cache(async(id:string)=>{
 await connection();const db=anonymous();if(!db)return {status:"unavailable"} as const;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return {status:"missing"} as const;
 try{
 let r=await db.from("fayda_heritage").select("id,title,author,collection,poem,edition").eq("id",id).maybeSingle();
 if(r.error?.code==="42703")r=await db.from("fayda_heritage").select("id,title,author,collection,poem").eq("id",id).maybeSingle() as typeof r;
 if(r.error)return {status:"unavailable"} as const;
 if(!r.data)return {status:"missing"} as const;
 return {status:"ok",entry:r.data as PublicEditorialEntry} as const;
 }catch{return {status:"unavailable"} as const;}
});
export function publicMetadata(title:string,description:string,path:string):Metadata{
 const url=siteUrl()+path;
 return {title,description,alternates:{canonical:url},openGraph:{type:"website",siteName:"FaydaReads",title,description,url,images:[{url:siteUrl()+"/icons/apple-touch-icon.png",alt:"FaydaReads"}]},twitter:{card:"summary",title,description,images:[siteUrl()+"/icons/apple-touch-icon.png"]}};
}
export const unavailableMetadata:Metadata={title:"Contenu indisponible",robots:{index:false,follow:false}};
export async function textMetadata(id:string):Promise<Metadata>{
 const r=await publicTextSeed(id);if(r.status!=="ok")return unavailableMetadata;
 const e=r.entry,d=editorialDisplay(e.title,e.author);
 return publicMetadata(d.title,[d.author,e.edition?.book_title||e.collection,"Patrimoine de la Fayḍa"].filter(Boolean).join(" · "),"/texte/"+encodeURIComponent(e.id));
}
export async function publicIndexPaths(){
 await connection();const db=anonymous();if(!db)return [];
 const paths=new Set<string>();
 try{
 for(let offset=0;offset<10000;offset+=200){
  const r=await db.from("fayda_heritage").select("id,edition").order("id").range(offset,offset+199);
  if(r.error||!r.data)return [];
  for(const row of r.data){paths.add("/texte/"+encodeURIComponent(row.id));if(row.edition?.book_id)paths.add("/ouvrage/"+encodeURIComponent(row.edition.book_id));}
  if(r.data.length<200)return [...paths];
 }
 }catch{/* Omit individual links if the source is unavailable. */}
 return [];
}

export const publicHeritageSeed=cache(async()=>{
 await connection();const db=anonymous();if(!db)return undefined;
 try{
  const rows:Pick<PublicEditorialEntry,"id"|"title"|"author"|"collection"|"edition">[]=[];
  for(let offset=0;offset<10000;offset+=200){
   const r=await db.from("fayda_heritage").select("id,title,author,collection,edition").order("id").range(offset,offset+199);
   if(r.error||!r.data)return undefined;
   rows.push(...r.data);
   if(r.data.length<200)return rows;
  }
 }catch{/* Browser fallback preserves the existing access path. */}
 return undefined;
});
