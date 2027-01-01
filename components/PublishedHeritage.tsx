"use client";
import {useInterfaceLanguage} from "./InterfaceLanguage";
import {useEffect,useState,useMemo,useRef} from "react";
import Link from "./SmartLink";
import {BookOpen,ArrowLeft,Search} from "lucide-react";
import {editorialDisplay,editorialTitleTranscription} from "../lib/editorial-display";
import ReadingStudio,{type ReaderContext} from "./ReadingStudio";
import {editorialBook,type CorpusPoem} from "../lib/editorial";
import {fetchPublicEditorial,fetchPublicBookIndex,type PublicBookRow} from "../lib/public-reading";
import {type Edition} from "../lib/books";
import {adjacentBookTexts,type LibrarySection} from "../lib/library-structure";
import styles from "./AdminConsole.module.css";
type Entry={id:string;title:string;author:string;collection:string;poem:CorpusPoem;edition?:Edition};
type Summary=Omit<Entry,"poem">;
export default function PublishedHeritage({initialEntry,routeId}:{initialEntry?:Entry;routeId?:string}={}){
 const {tr}=useInterfaceLanguage();
 const [rows,setRows]=useState<Summary[]>([]),[item,setItem]=useState<Entry|null>(initialEntry??null),[error,setError]=useState(""),[loading,setLoading]=useState(!initialEntry),[query,setQuery]=useState(""),[filter,setFilter]=useState("Tous");
 const [format,setFormat]=useState<"verse"|"prose"|"tafsir"|"travel">("verse");
 const [section,setSection]=useState<Pick<LibrarySection,"title"|"title_ar"|"kind"|"source_reference">|null>(null);
 const request=useRef(0);
 const [bookIndex,setBookIndex]=useState<{id:string;rows:PublicBookRow[]}|null>(null);
 const book=useMemo(()=>item?editorialBook(item):null,[item]);
 useEffect(()=>{if(routeId||new URLSearchParams(location.search).has("oeuvre"))return;let active=true;void (async()=>{try{const {getSupabase}=await import("../lib/supabase");const supabase=getSupabase();const r=await supabase.from("fayda_heritage").select("id,title,author,collection").order("collection").order("title").limit(1000);if(r.error)throw Error("Le nouveau catalogue n’est pas installé ou est indisponible.");if(active)setRows(r.data);}catch(e){if(active)setError(e instanceof Error?e.message:"Catalogue indisponible.");}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[]);
 async function select(id:string,passage?:string|null,revision=false,fromStart=false){
  const current=++request.current;
  setLoading(true);setError("");
  try{
   const {getSupabase}=await import("../lib/supabase");const supabase=getSupabase();
   let entry=initialEntry?.id===id?initialEntry:undefined;
   if(!entry){let r=await supabase.from("fayda_heritage").select("id,title,author,collection,poem,edition").eq("id",id).single();
   if(r.error?.code==="42703")r=await supabase.from("fayda_heritage").select("id,title,author,collection,poem").eq("id",id).single() as typeof r;
   if(r.error||!r.data)throw Error("Cette œuvre n’est pas disponible.");
   if(current!==request.current)return;
   entry=r.data as Entry;}
   const params=new URLSearchParams({oeuvre:id});
   if(passage&&entry.poem.verses.some(v=>v.id===passage))params.set("passage",passage);
   if(revision)params.set("revision","1");
   if(fromStart&&entry.poem.verses[0])params.set("passage",entry.poem.verses[0].id);
   if(routeId){params.delete("oeuvre");history.replaceState(history.state,"","/texte/"+encodeURIComponent(id)+(params.size?"?"+params.toString():""));}else history.replaceState(history.state,"","/patrimoine?"+params.toString());
   let node:typeof section=null;
   if(entry.edition?.book_id){
    try{
     const placement=await supabase.from("fayda_library_placements").select("section_id").eq("corpus_id",id).eq("book_id",entry.edition.book_id).maybeSingle();
     if(placement.data){
      const result=await supabase.from("fayda_library_sections").select("title,title_ar,kind,source_reference").eq("id",placement.data.section_id).eq("book_id",entry.edition.book_id).eq("status","published").maybeSingle();
      if(!result.error&&result.data)node=result.data as typeof section;
     }
    }catch{/* Legacy editions remain readable without a structured placement. */}
   }
   if(current!==request.current)return;
   setSection(node);setItem(entry);setFormat(node?.kind==="surah"?"tafsir":node?.kind==="stage"?"travel":"verse");
  }catch(e){if(current===request.current)setError(e instanceof Error?e.message:"Œuvre indisponible.");}
  finally{if(current===request.current)setLoading(false);}
 }
 const bookId=item?.edition?.book_id;
 useEffect(()=>{if(!bookId)return;let active=true;void fetchPublicBookIndex(bookId).then(data=>{if(active)setBookIndex({id:bookId,rows:data.rows});}).catch(()=>{/* Keep the current text readable; do not guess the next title. */});return()=>{active=false;};},[bookId]);
 const sequence=item&&bookId&&bookIndex?.id===bookId?adjacentBookTexts(bookIndex.rows,item.id):null;
 const textNeighbor=(r:PublicBookRow|undefined)=>r?{title:editorialDisplay(r.title).title,href:"/patrimoine?oeuvre="+encodeURIComponent(r.id)}:undefined;
 const readerContext:ReaderContext|undefined=item?{
  titleArabic:editorialDisplay(item.title).arabic,
  titleTranscription:editorialTitleTranscription(item.title,item.poem),
  bookTitle:item.edition?.book_title,
  chapter:section?.title||[item.edition?.chapter,item.edition?.section].filter(Boolean).join(" · "),
  chapterArabic:section?.title_ar,
  collection:item.collection,
  sourceReference:item.edition?.source_reference,
  bookReference:item.edition?.book_reference,
  sectionReference:section?.source_reference,
  sequence:sequence?{previous:textNeighbor(sequence.previous),next:textNeighbor(sequence.next),position:sequence.index+1,total:sequence.total,contentsHref:"/ouvrage/"+encodeURIComponent(bookId!)}:undefined
 }:undefined;
 useEffect(()=>{const t=setTimeout(()=>{const params=new URLSearchParams(location.search);const id=routeId||params.get("oeuvre");if(id)void select(id,params.get("passage"),params.get("revision")==="1",params.get("debut")==="1");},0);return()=>clearTimeout(t);},[]);
 const collections=["Tous",...new Set(rows.map(r=>r.collection))];
 return <main className={styles.root+(item&&book?" "+styles.heritageReaderRoot:"")}><header className={styles.header}><Link href="/" className={styles.brand}><span className="fayda-mark" aria-hidden="true"/>FaydaReads</Link><Link href={item?item.edition?.book_id?"/ouvrage/"+encodeURIComponent(item.edition.book_id):"/bibliotheque-patrimoine":"/"} className={styles.link}><ArrowLeft size={16}/> {item?item.edition?.book_id?tr("Retour au sommaire","Back to contents","العودة إلى الفهرس"):tr("Retour au patrimoine","Back to heritage","العودة إلى التراث"):tr("Bibliothèque","Library","المكتبة")}</Link></header>{item&&book?<ReadingStudio key={book.id} book={book} context={readerContext} displayFormat={format} onDisplayFormatChange={setFormat} publicBook={()=>fetchPublicEditorial(item.id)}/>:<><h1>Le patrimoine de la Fayḍa</h1><p>Les textes publiés sous la responsabilité de l’administrateur principal.</p><div className={styles.filters}><label><Search size={16}/> Recherche<input value={query} onChange={e=>setQuery(e.target.value)}/></label><label>Recueil<select value={filter} onChange={e=>setFilter(e.target.value)}>{collections.map(c=><option key={c}>{c}</option>)}</select></label></div>{error?<p role="alert" className={styles.error}>{error}</p>:loading?<p>Chargement…</p>:<section className={styles.panel}>{rows.filter(r=>(filter==="Tous"||r.collection===filter)&&[r.title,editorialDisplay(r.title).title,r.author,r.collection].join(" ").toLowerCase().includes(query.toLowerCase())).map(r=><button className={styles.row} key={r.id} onClick={()=>void select(r.id)}><BookOpen size={19}/><strong dir="auto">{editorialDisplay(r.title).title}</strong><span>{editorialDisplay(r.title,r.author).author} · {r.collection}{editorialDisplay(r.title).excerpt&&" · Extrait"}</span></button>)}{!rows.length&&<p>Aucune œuvre publiée dans ce nouveau catalogue pour le moment.</p>}</section>}<Link className={styles.link} href="/catalogue">Catalogue complet</Link></>}</main>;
}
