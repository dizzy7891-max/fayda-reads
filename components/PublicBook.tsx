"use client";
import {editorialTitle,editorialDisplay} from "../lib/editorial-display";
import {useEffect,useMemo,useState} from "react";
import Link from "./SmartLink";
import {useMobile} from "./MobileProvider";
import {ArrowLeft,ChevronRight,Search,ListTree,X} from "lucide-react";
import {safeHttps} from "../lib/books";
import styles from "./PublicBook.module.css";
import {orderedSections,sectionLabel,lastBookPosition,type LibrarySection,type Placement} from "../lib/library-structure";
import {bookContents} from "../lib/book-contents";
import {fetchPublicBookIndex,type PublicBookRow as Row} from "../lib/public-reading";
import {readLocal,storageKeys,type Position} from "../lib/reading";

function BookCover({title,arabic,author,url}:{title:string;arabic?:string;author:string;url?:string}){
 const mobile=useMobile();
 const [failed,setFailed]=useState(false);
 const safe=safeHttps(url);
 return <div className={styles.cover} aria-hidden="true">
  {arabic&&<span lang="ar" dir="rtl" className={styles.coverArabic}>{arabic}</span>}
  {title!==arabic&&<span dir="auto" className={styles.coverTitle}>{title}</span>}
  <span className={styles.coverAuthor}>{author}</span>
  {mobile.ready&&!mobile.dataSaver&&safe&&!failed&&<>{/* eslint-disable-next-line @next/next/no-img-element */}
   <img src={safe} alt="" decoding="async" onError={()=>setFailed(true)}/></>}
 </div>;
}
const readHref=(id:string)=>"/patrimoine?oeuvre="+encodeURIComponent(id);
const quantity=(n:number)=>n+" texte"+(n===1?"":"s");
export default function PublicBook({id,initialSection=""}:{id:string;initialSection?:string}){
 const [sections,setSections]=useState<LibrarySection[]>([]),[placements,setPlacements]=useState<Placement[]>([]);
 const [rows,setRows]=useState<Row[]>([]),[error,setError]=useState(""),[loading,setLoading]=useState(true);
 const [resume,setResume]=useState<{id:string;passageId:string;title:string}|null>(null);
 const [selected,setSelected]=useState(initialSection?"section:"+initialSection:""),[query,setQuery]=useState("");
 useEffect(()=>{let active=true;void(async()=>{
  try{
   const data=await fetchPublicBookIndex(id);
   if(!active)return;
   setRows(data.rows);setSections(data.sections);setPlacements(data.placements);
   if(initialSection&&!bookContents(data.rows,data.sections,data.placements,"","").counts.has(initialSection))setSelected("");
   const positions=readLocal<Record<string,Position>>(storageKeys.progress,{});
   const last=lastBookPosition(data.rows,positions);
   setResume(last?{id:last.id,passageId:positions["editorial:"+last.id].passageId,title:editorialTitle(last.title)}:null);
  }catch(e){if(active)setError(e instanceof Error?e.message:"Ouvrage indisponible.");}
  finally{if(active)setLoading(false);}
 })();return()=>{active=false;};},[id,initialSection]);
 useEffect(()=>{if(!loading&&initialSection&&!error&&rows.length){const frame=requestAnimationFrame(()=>document.getElementById("sommaire")?.scrollIntoView({block:"start"}));return()=>cancelAnimationFrame(frame);}},[loading,initialSection,error,rows.length]);
 const book=rows[0];
 const {shown,groups,allGroups,counts,titles}=useMemo(()=>bookContents(rows,sections,placements,query,selected),[rows,sections,placements,query,selected]);
 const ordered=useMemo(()=>orderedSections(sections).filter(({section})=>counts.has(section.id)),[sections,counts]);
 const legacy=allGroups.filter(g=>g.key.startsWith("legacy:"));
 const hasRubrics=ordered.length>0||legacy.length>1;
 const title=book?editorialTitle(book.edition.book_title||"")||book.collection||"Ouvrage":"";
 const arabic=book?.edition.book_title_ar?editorialTitle(book.edition.book_title_ar):undefined;
 const author=book?editorialDisplay(book.title,book.author).author||book.author:"";
 return <main className={styles.root}>
  <header className={styles.header}><Link href="/" className={styles.brand}><span className="fayda-mark" aria-hidden="true"/>FaydaReads</Link><Link href="/bibliotheque-patrimoine" className={styles.back}><ArrowLeft size={17}/> Patrimoine</Link></header>
  {loading?<p role="status">Chargement…</p>:error?<p role="alert" className={styles.error}>{error}</p>:!book?<p>Aucun texte publié dans cet ouvrage.</p>:<>
   <section className={styles.hero} aria-labelledby="book-title">
    <BookCover key={book.edition.cover_url||id} title={title} arabic={arabic} author={author} url={book.edition.cover_url}/>
    <div className={styles.info}>
     <p className={styles.collection}>{book.collection}</p>
     <h1 id="book-title" dir="auto">{title}</h1>
     {arabic&&arabic!==title&&<p lang="ar" dir="rtl" className={styles.arabicTitle}>{arabic}</p>}
     <p className={styles.author}>{author}</p>
     <p className={styles.count}>{quantity(rows.length)} publié{rows.length===1?"":"s"}</p>
    </div>
    <div className={styles.readActions}>
     {resume?<><Link className={styles.primary} href={"/patrimoine?"+new URLSearchParams({oeuvre:resume.id,passage:resume.passageId}).toString()}>Reprendre la lecture <ChevronRight size={17}/></Link><Link className={styles.secondary} href={readHref(book.id)+"&debut=1"}>Lire depuis le début</Link></>:<Link className={styles.primary} href={readHref(book.id)}>Commencer la lecture <ChevronRight size={17}/></Link>}
     {resume&&<p className={styles.resume}>Dernière lecture : <bdi>{resume.title}</bdi></p>}
    </div>
    {book.edition.book_reference&&<details className={styles.source}><summary>Source et édition</summary><p>{book.edition.book_reference}</p></details>}
   </section>
   <section id="sommaire" className={styles.contents} aria-labelledby="contents-title">
    <div className={styles.heading}><h2 id="contents-title">Sommaire</h2><span role="status">{quantity(shown.length)}{shown.length!==rows.length?" sur "+rows.length:""}</span></div>
    <div className={styles.filters}>
     <label className={styles.search}><Search size={18} aria-hidden="true"/><input aria-label="Rechercher un titre" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Titre arabe ou phonétique…"/>{query&&<button type="button" aria-label="Effacer la recherche" onClick={()=>setQuery("")}><X size={18}/></button>}</label>
     {hasRubrics&&<label className={styles.select}><span className={styles.srOnly}>Explorer les rubriques</span><select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Toutes les rubriques</option>{ordered.map(({section,path})=><option key={section.id} value={"section:"+section.id}>{"— ".repeat(path.length-1)}{sectionLabel(section)} ({counts.get(section.id)})</option>)}{legacy.map(g=><option key={g.key} value={g.key}>{g.label} ({g.rows.length})</option>)}</select></label>}
    </div>
    {ordered.length>0&&<details className={styles.tree}><summary><ListTree size={17}/> Arborescence de l’ouvrage</summary><div>{ordered.map(({section,path})=><button type="button" key={section.id} aria-pressed={selected==="section:"+section.id} style={{paddingInlineStart:Math.min(path.length-1,4)*12+10}} onClick={()=>setSelected(selected==="section:"+section.id?"":"section:"+section.id)}><span dir="auto">{sectionLabel(section)}</span><span>{counts.get(section.id)||0}</span></button>)}</div></details>}
    {(query||selected)&&<div className={styles.filterActions}><button type="button" onClick={()=>{setQuery("");setSelected("");}}>Réinitialiser les filtres</button>{shown.length>0&&<Link href={readHref(shown[0].id)}>Lire le premier résultat <ChevronRight size={15}/></Link>}</div>}
    {!shown.length?<p className={styles.empty}>Aucun texte publié correspondant.</p>:<div className={styles.groups}>{groups.map(({key,label,rows:items})=><section className={styles.group} key={key}><h3 dir="auto">{label}<span>{items.length}</span></h3><ol>{items.map(r=>{const t=titles.get(r.id)!;return <li key={r.id}><Link className={styles.poem} href={readHref(r.id)}>{Number.isSafeInteger(r.edition.position)&&r.edition.position!>0&&<span className={styles.number}>{r.edition.position}</span>}<span className={styles.poemText}><strong lang={t.arabic?"ar":undefined} dir={t.arabic?"rtl":"auto"} className={t.arabic?styles.poemArabic:styles.poemLatin}>{t.title}</strong>{t.transcription&&t.transcription!==t.title&&<span lang="ar-Latn" className={styles.transcription}>{t.transcription}</span>}</span><ChevronRight size={17} aria-hidden="true"/></Link></li>})}</ol></section>)}</div>}
   </section>
  </>}
 </main>;
}
