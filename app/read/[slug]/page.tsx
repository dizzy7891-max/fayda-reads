"use client";
import {use,useEffect,useState,useMemo,Suspense} from "react";
import Link from "../../../components/SmartLink";
import ReadingStudio from "../../../components/ReadingStudio";
import {heritageBook,fetchPublicHeritage,type HeritageWork,type HeritageVerse} from "../../../lib/public-reading";
import {writeLocal} from "../../../lib/reading";
import {ArrowLeft,BookOpen,Loader2} from "lucide-react";
function Reader({params}:{params:Promise<{slug:string}>}){
 const {slug}=use(params);
 const [work,setWork]=useState<HeritageWork|null>(null),[verses,setVerses]=useState<HeritageVerse[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[classic,setClassic]=useState(false);
 const book=useMemo(()=>work?heritageBook(work,verses):null,[work,verses]);
 useEffect(()=>{let active=true;void (async()=>{try{
 const {getSupabase}=await import("../../../lib/supabase");const supabase=getSupabase();
 const w=await supabase.from("works").select("id,slug,title_ar,title_phonetic,title_fr,title_en,author_name").eq("slug",slug).single();
 if(w.error||!w.data)throw Error("Œuvre indisponible.");
 const v=await supabase.from("verses").select("id,verse_number,arabic_sadr,arabic_ajuz,phonetic_sadr,phonetic_ajuz,translation_fr,translation_en,is_verified").eq("work_id",w.data.id).order("verse_number");
 if(v.error)throw Error("Vers indisponibles.");if(!active)return;setWork(w.data);setVerses(v.data||[]);writeLocal("fayda_last_read",{...w.data,total_verses:v.data?.length||0,updated_at:new Date().toISOString()});
 }catch(e){if(active)setError(e instanceof Error?e.message:"Catalogue indisponible.");}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[slug]);
 return <main className="min-h-screen bg-[#edece4] text-[#243c30] px-2 py-3"><div className="max-w-3xl mx-auto"><Link href="/" className="inline-flex items-center gap-2 font-semibold text-sm"><ArrowLeft size={18}/> Bibliothèque</Link></div>{loading?<p className="text-center py-12">Chargement…</p>:error?<p role="alert" className="text-center py-12">{error}</p>:book&&work?(classic?<div className="max-w-3xl mx-auto space-y-4 py-5"><button className="rounded-lg bg-emerald-800 text-white px-4 py-2" onClick={()=>setClassic(false)}><BookOpen size={16} className="inline"/> Lecture confort</button><h1 className="text-3xl font-bold">{book.title}</h1><p>Lecture classique — archives historiques en lecture seule.</p>{book.passages.map(p=><article key={p.id} className="bg-white rounded-xl border border-[#dbe5dc] p-5"><h2>{p.label}</h2><p lang="ar" dir="rtl" className="font-arabic text-3xl leading-loose whitespace-pre-wrap">{p.arabic}</p><p className="italic whitespace-pre-wrap">{p.phonetic}</p><p className="mt-3 whitespace-pre-wrap">{p.fr||"Traduction française non disponible."}</p>{p.verified===false&&<small>Texte ou traduction à relire.</small>}</article>)}</div>:<ReadingStudio key={book.id} book={book} publicBook={()=>fetchPublicHeritage(work.slug)} exit={()=>setClassic(true)}/>):null}</main>;
}
export default function ReaderPage({params}:{params:Promise<{slug:string}>}){return <Suspense fallback={<Loader2 className="animate-spin"/>}><Reader params={params}/></Suspense>;}
