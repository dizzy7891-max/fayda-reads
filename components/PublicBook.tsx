"use client";
import {editorialTitle} from "../lib/editorial-display";
import {useEffect,useState} from "react";
import Link from "./SmartLink";
import {useMobile} from "./MobileProvider";
import {BookOpen,ArrowLeft,ChevronRight} from "lucide-react";
import {safeHttps} from "../lib/books";
import styles from "./AdminConsole.module.css";
import {publicStructure,orderedSections,sectionLabel,sectionPath,lastBookPosition,type LibrarySection,type Placement} from "../lib/library-structure";
import {fetchPublicBookIndex,type PublicBookRow as Row} from "../lib/public-reading";
import {readLocal,storageKeys,type Position} from "../lib/reading";
export default function PublicBook({id}:{id:string}){
 const mobile=useMobile();
 const [sections,setSections]=useState<LibrarySection[]>([]),[placements,setPlacements]=useState<Placement[]>([]);
 const [rows,setRows]=useState<Row[]>([]),[error,setError]=useState(""),[loading,setLoading]=useState(true);
 const [resume,setResume]=useState<{id:string;passageId:string;title:string}|null>(null);
 useEffect(()=>{let active=true;void(async()=>{
  try{
   const data=await fetchPublicBookIndex(id);
   if(!active)return;
   setRows(data.rows);setSections(data.sections);setPlacements(data.placements);
   const positions=readLocal<Record<string,Position>>(storageKeys.progress,{});
   const last=lastBookPosition(data.rows,positions);
   setResume(last?{id:last.id,passageId:positions["editorial:"+last.id].passageId,title:editorialTitle(last.title)}:null);
  }catch(e){if(active)setError(e instanceof Error?e.message:"Ouvrage indisponible.");}
  finally{if(active)setLoading(false);}
 })();return()=>{active=false;};},[id]);
 const [selected,setSelected]=useState(""),[query,setQuery]=useState("");
 const ordered=orderedSections(sections);const byText=new Map(placements.map(p=>[p.corpus_id,p.section_id]));const norm=(v:string)=>v.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();const counts=new Map<string,number>();for(const r of rows)for(const n of sectionPath(byText.get(r.id)||"",sections))counts.set(n.id,(counts.get(n.id)||0)+1);const shown=rows.filter(r=>(!selected||sectionPath(byText.get(r.id)||"",sections).some(n=>n.id===selected))&&norm(r.title+" "+[r.edition.chapter,r.edition.section].filter(Boolean).join(" ")).includes(norm(query)));
 const book=rows[0];const groups=publicStructure(shown,sections.filter(s=>s.book_id===id),placements.filter(p=>p.book_id===id));
 return <main className={styles.root}><header className={styles.header}><Link href="/" className={styles.brand}><span className="fayda-mark" aria-hidden="true"/>FaydaReads</Link><Link href="/bibliotheque-patrimoine" className={styles.link}><ArrowLeft size={16}/> Patrimoine</Link></header>{loading?<p>Chargement…</p>:error?<p role="alert" className={styles.error}>{error}</p>:!book?<p>Aucun texte publié dans cet ouvrage.</p>:<><section className={styles.panel}><div style={{display:"flex",gap:18,alignItems:"center",flexWrap:"wrap"}}><div aria-hidden="true" style={{width:100,aspectRatio:"3/4",borderRadius:8,background:mobile.ready&&!mobile.dataSaver&&safeHttps(book.edition.cover_url)?`center / cover url(${JSON.stringify(safeHttps(book.edition.cover_url))})`:"#23563f",color:"#f0e3be",display:"grid",placeItems:"center"}}>{(!mobile.ready||mobile.dataSaver||!safeHttps(book.edition.cover_url))&&<BookOpen size={40}/>}</div><div style={{flex:"1 1 180px"}}><h1 dir="auto">{editorialTitle(book.edition.book_title||"")}</h1>{book.edition.book_title_ar&&<p lang="ar" dir="rtl">{editorialTitle(book.edition.book_title_ar)}</p>}<p>{book.author} · {book.collection}</p><p>Source : {book.edition.book_reference}</p><p>{rows.length} texte(s) publié(s)</p><div className={styles.actions}>{resume?<><Link className={styles.primary} href={"/patrimoine?"+new URLSearchParams({oeuvre:resume.id,passage:resume.passageId}).toString()}>Reprendre la lecture <ChevronRight size={16}/></Link><Link className={styles.secondary} href={"/patrimoine?oeuvre="+encodeURIComponent(book.id)+"&debut=1"}>Lire depuis le début</Link></>:<Link className={styles.primary} href={"/patrimoine?oeuvre="+encodeURIComponent(book.id)}>Commencer la lecture <ChevronRight size={16}/></Link>}</div>{resume&&<p className={styles.resumeHint}>Dernière lecture : <bdi>{resume.title}</bdi></p>}</div></div></section><div className={styles.panel}><h2>Sommaire</h2><label>Rechercher un titre<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Titre ou chapitre"/></label>{ordered.length>0&&<><label>Explorer les rubriques<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Toutes les rubriques</option>{ordered.map(({section,path})=><option key={section.id} value={section.id}>{"— ".repeat(path.length-1)}{sectionLabel(section)}</option>)}</select></label><details><summary>Arborescence de l’ouvrage</summary>{ordered.map(({section,path})=><button key={section.id} className={styles.row} aria-pressed={selected===section.id} style={{paddingInlineStart:Math.min(path.length-1,4)*14+10}} onClick={()=>setSelected(section.id)}><span dir="auto">{sectionLabel(section)}</span><span>{counts.get(section.id)||0}</span></button>)}</details></>}<p>{shown.length} texte(s)</p>{shown.length>0&&<Link className={styles.secondary} href={"/patrimoine?oeuvre="+encodeURIComponent(shown[0].id)}>Lire le premier résultat</Link>}</div>{!shown.length&&<p>Aucun texte publié correspondant.</p>}{groups.map(({key,label,rows:items})=><section className={styles.panel} key={key}><h3 dir="auto">{label}</h3>{items.map(r=><Link key={r.id} className={styles.row} href={"/patrimoine?oeuvre="+encodeURIComponent(r.id)}><strong dir="auto">{r.edition.position}. {editorialTitle(r.title)}</strong><ChevronRight size={16}/></Link>)}</section>)}</>}</main>;
}
