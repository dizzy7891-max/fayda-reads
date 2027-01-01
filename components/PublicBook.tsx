"use client";
import {useInterfaceLanguage} from "./InterfaceLanguage";
import {brandCover} from "../lib/brand";
import {editorialTitle,editorialDisplay} from "../lib/editorial-display";
import {useEffect,useMemo,useState} from "react";
import Link from "./SmartLink";
import {useMobile} from "./MobileProvider";
import {ArrowLeft,ChevronRight,Search,X} from "lucide-react";
import {safeHttps} from "../lib/books";
import styles from "./PublicBook.module.css";
import {lastBookPosition,type LibrarySection,type Placement} from "../lib/library-structure";
import HeritageReportButton from "./HeritageReportButton";
import BookContentsTree,{TextList,readHref} from "./BookContentsTree";
import {contentsTree,branchPath,toggleBranch} from "../lib/book-tree";
import {bookContents} from "../lib/book-contents";
import {fetchPublicBookIndex,type PublicBookRow as Row} from "../lib/public-reading";
import {readLocal,storageKeys,type Position} from "../lib/reading";

function BookCover({title,arabic,author,url,tone}:{title:string;arabic?:string;author:string;url?:string;tone:number}){
 const mobile=useMobile();
 const [failed,setFailed]=useState(false);
 const safe=safeHttps(url);
 return <div className={styles.cover} data-tone={tone} aria-hidden="true">
  {arabic&&<span lang="ar" dir="rtl" className={styles.coverArabic}>{arabic}</span>}
  {title!==arabic&&<span dir="auto" className={styles.coverTitle}>{title}</span>}
  <span className={styles.coverAuthor}>{author}</span>
  {mobile.ready&&!mobile.dataSaver&&safe&&!failed&&<>{/* eslint-disable-next-line @next/next/no-img-element */}
   <img src={safe} alt="" decoding="async" onError={()=>setFailed(true)}/></>}
 </div>;
}
const quantity=(n:number)=>n+" texte"+(n===1?"":"s");
export default function PublicBook({id,initialSection="",initialData}:{id:string;initialSection?:string;initialData?:Awaited<ReturnType<typeof fetchPublicBookIndex>>}){
 const {tr}=useInterfaceLanguage();
 const [sections,setSections]=useState<LibrarySection[]>(initialData?.sections??[]),[placements,setPlacements]=useState<Placement[]>(initialData?.placements??[]);
 const [rows,setRows]=useState<Row[]>(initialData?.rows??[]),[error,setError]=useState(""),[loading,setLoading]=useState(!initialData);
 const [attempt,setAttempt]=useState(0);
 const [resume,setResume]=useState<{id:string;passageId:string;title:string}|null>(null);
 const [query,setQuery]=useState(""),[path,setPath]=useState<string[]>([]),[all,setAll]=useState(false);
 useEffect(()=>{let active=true;void(async()=>{
  try{
   const data=initialData&&attempt===0?initialData:await fetchPublicBookIndex(id);
   if(!active)return;
   setRows(data.rows);setSections(data.sections);setPlacements(data.placements);
   const positions=readLocal<Record<string,Position>>(storageKeys.progress,{});
   const last=lastBookPosition(data.rows,positions);
   const contents=bookContents(data.rows,data.sections,data.placements,"","");
   const tree=contentsTree(data.sections,contents.allGroups,contents.counts);
   const target=initialSection?branchPath(tree,n=>n.key==="section:"+initialSection):[];
   setPath(target.length?target:last?branchPath(tree,n=>n.rows.some(r=>r.id===last.id)):[]);
   setResume(last?{id:last.id,passageId:positions["editorial:"+last.id].passageId,title:editorialTitle(last.title)}:null);
  }catch(e){if(active)setError(e instanceof Error?e.message:"Ouvrage indisponible.");}
  finally{if(active)setLoading(false);}
 })();return()=>{active=false;};},[id,initialSection,attempt,initialData]);
 useEffect(()=>{if(!loading&&initialSection&&!error&&rows.length){const frame=requestAnimationFrame(()=>document.getElementById("sommaire")?.scrollIntoView({block:"start"}));return()=>cancelAnimationFrame(frame);}},[loading,initialSection,error,rows.length]);
 const book=rows[0];
 const {shown,groups,allGroups,counts,titles}=useMemo(()=>bookContents(rows,sections,placements,query,""),[rows,sections,placements,query]);
 const tree=useMemo(()=>contentsTree(sections,allGroups,counts),[sections,allGroups,counts]);
 const searching=!!query.trim();
 const title=book?editorialTitle(book.edition.book_title||"")||book.collection||"Ouvrage":"";
 const arabic=book?.edition.book_title_ar?editorialTitle(book.edition.book_title_ar):undefined;
 const author=book?editorialDisplay(book.title,book.author).author||book.author:"";
 return <main className={styles.root}>
  <header className={styles.header}><Link href="/" className={styles.brand}><span className="fayda-mark" aria-hidden="true"/>FaydaReads</Link><Link href="/bibliotheque-patrimoine" className={styles.back}><ArrowLeft size={17}/> {tr("Patrimoine","Heritage","التراث")}</Link></header>
  {loading?<p role="status">Chargement…</p>:error?<div><p role="alert" className={styles.error}>{error}</p><button type="button" className={styles.secondary} onClick={()=>{setError("");setLoading(true);setAttempt(n=>n+1);}}>Réessayer</button></div>:!book?<p>Aucun texte publié dans cet ouvrage.</p>:<>
   <section className={styles.hero} aria-labelledby="book-title">
    <BookCover key={book.edition.cover_url||id} title={title} arabic={arabic} author={author} url={book.edition.cover_url} tone={brandCover("editorial",undefined,id)}/>
    <div className={styles.info}>
     <p className={styles.collection}>{book.collection}</p>
     <h1 id="book-title" dir="auto">{title}</h1>
     {arabic&&arabic!==title&&<p lang="ar" dir="rtl" className={styles.arabicTitle}>{arabic}</p>}
     <p className={styles.author}>{author}</p>
     <p className={styles.count}>{quantity(rows.length)} publié{rows.length===1?"":"s"}</p>
    </div>
    <div className={styles.readActions}>
     {resume?<><Link className={styles.primary} href={"/patrimoine?"+new URLSearchParams({oeuvre:resume.id,passage:resume.passageId}).toString()}>{tr("Reprendre la lecture","Continue reading","متابعة القراءة")} <ChevronRight size={17}/></Link><Link className={styles.secondary} href={readHref(book.id)+"&debut=1"}>{tr("Lire depuis le début","Read from the beginning","القراءة من البداية")}</Link></>:<Link className={styles.primary} href={readHref(book.id)}>{tr("Commencer la lecture","Start reading","بدء القراءة")} <ChevronRight size={17}/></Link>}
     {resume&&<p className={styles.resume}>Dernière lecture : <bdi>{resume.title}</bdi></p>}
    </div>
    <HeritageReportButton kind="book" id={id} label={title}/>
    {book.edition.book_reference&&<details className={styles.source}><summary>{tr("Source et édition","Source and edition","المصدر والطبعة")}</summary><p>{book.edition.book_reference}</p></details>}
   </section>
   <section id="sommaire" className={styles.contents} aria-labelledby="contents-title">
    <div className={styles.heading}><h2 id="contents-title">{tr("Sommaire","Contents","الفهرس")}</h2><span role="status">{quantity(shown.length)}{shown.length!==rows.length?" sur "+rows.length:""}</span></div>
    <div className={styles.filters}>
     <label className={styles.search}><Search size={18} aria-hidden="true"/><input aria-label="Rechercher dans tout l’ouvrage" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={tr("Titre arabe ou phonétique…","Arabic or transliterated title…","عنوان عربي أو بالنقل الصوتي…")}/>{query&&<button type="button" aria-label="Effacer la recherche" onClick={()=>setQuery("")}><X size={18}/></button>}</label>
    </div>
    {searching?<div className={styles.groups} key={query}>
      {!shown.length?<p className={styles.empty}>Aucun texte publié correspondant.</p>:<>
       <div className={styles.filterActions}><Link href={readHref(shown[0].id)}>Lire le premier résultat <ChevronRight size={15}/></Link></div>
       {groups.map(g=><section className={styles.group} key={g.key}><h3 dir="auto">{g.label}<span>{g.rows.length}</span></h3><TextList rows={g.rows} titles={titles} last={resume?.id}/></section>)}
      </>}
    </div>:<>
     <div className={styles.treeActions}>
      <button type="button" onClick={()=>{setAll(true);setPath([]);}} disabled={all}>{tr("Tout déplier","Expand all","توسيع الكل")}</button>
      <button type="button" onClick={()=>{setAll(false);setPath([]);}} disabled={!all&&!path.length}>{tr("Tout replier","Collapse all","طي الكل")}</button>
     </div>
     <BookContentsTree nodes={tree} titles={titles} path={path} all={all} collection={book.collection} bookTitle={title} last={resume?.id} onToggle={next=>{setPath(all?next.slice(0,-1):toggleBranch(path,next));setAll(false);}}/>
    </>}
   </section>
  </>}
 </main>;
}
