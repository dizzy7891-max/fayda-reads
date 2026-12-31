import {normalize,editorialItem,type CatalogueItem} from "./catalogue";
import {editorialDisplay} from "./editorial-display";
export type BookCard={id:string;kind:"book"|"text";title:string;title_ar?:string|null;author:string;collection:string;cover_url?:string|null;text_count:number;published_at?:string};
export type PopularRow=Parameters<typeof editorialItem>[0]&{reads:number};
export const bookHref=(b:BookCard)=>b.kind==="book"?"/ouvrage/"+encodeURIComponent(b.id):"/patrimoine?oeuvre="+encodeURIComponent(b.id);
export const collectionName=(s:string)=>/daw[a-z]*win\s+as\s+sitt/.test(normalize(s))?"Dawâwîn as-Sitta":s||"Œuvres indépendantes";
const order=["taysir","iksir","salwat","awthaq","shifa","manasik"];
export function groupBooks(items:BookCard[]){
 const m=new Map<string,BookCard[]>();
 for(const b of items){const k=collectionName(b.collection);m.set(k,[...(m.get(k)||[]),b]);}
 const rank=(b:BookCard)=>{const i=order.findIndex(x=>normalize(b.title).startsWith(x));return i<0?99:i;};
 return [...m.entries()].sort(([a],[b])=>a==="Dawâwîn as-Sitta"?-1:b==="Dawâwîn as-Sitta"?1:a.localeCompare(b,"fr")).map(([name,books])=>({name,books:books.sort((a,b)=>rank(a)-rank(b)||a.title.localeCompare(b.title,"fr"))}));
}
export function fallbackBooks(items:CatalogueItem[]):BookCard[]{
 const m=new Map<string,BookCard>();
 for(const w of items.filter(w=>w.source==="editorial")){const b=w.edition?.book_id,id=b||w.id;if(m.has(id))continue;m.set(id,{id,kind:b?"book":"text",title:w.edition?.book_title||w.title_phonetic||w.title_ar||w.title_fr||"Sans titre",title_ar:w.edition?.book_title_ar||(!b?w.title_ar:undefined),author:w.author_name||"",collection:w.collection,cover_url:w.cover_url,text_count:0});}return [...m.values()];
}
export function cardTitle(b:BookCard){return editorialDisplay(b.title,b.author).title;}
const key=(id:string)=>"fayda_v10_read_stats:"+id;
export function consentLocal(id:string){try{return localStorage.getItem(key(id))==="true";}catch{return false;}}
export function saveConsentLocal(id:string,value:boolean){try{localStorage.setItem(key(id),String(value));}catch{}}
export async function recordPopularRead(id:string){
 if(!id.startsWith("editorial:"))return;
 try{const {getSupabase}=await import("./supabase");const db=getSupabase();const {data:{session}}=await db.auth.getSession();if(!session||!consentLocal(session.user.id))return;const {data:{user}}=await db.auth.getUser();if(!user||user.id!==session.user.id||!consentLocal(user.id))return;await db.rpc("fayda_record_read_v10",{target:id.slice(10)});}catch{/* reading remains local even if stats are unavailable */}
}

export type PopularPeriod=7|30;
export async function loadPopularPeriod(period:PopularPeriod,limit=100){
 const {getSupabase}=await import("./supabase");const db=getSupabase();
 const result=await db.rpc("fayda_popular_period_v107",{days_count:period}).limit(Math.min(100,Math.max(1,limit)));
 if(!result.error)return {rows:(result.data||[]) as PopularRow[],period,legacy:false};
 // Missing migration: old ranking only supports a 30-day window.
 if(!["PGRST202","42883"].includes(result.error.code))throw result.error;
 const old=await db.rpc("fayda_popular_v10",{admin_only:false}).limit(Math.min(100,Math.max(1,limit)));
 if(old.error)throw old.error;
 return {rows:(old.data||[]) as PopularRow[],period:30 as const,legacy:true};
}
