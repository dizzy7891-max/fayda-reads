"use client";
import {useRef,useState} from "react";
import {ChevronDown,ChevronRight,ChevronLeft} from "lucide-react";
import Link from "./SmartLink";
import {chapterDisplay} from "../lib/home-chapters";
import {contentsPage,contentsPageSize,type ContentsNode} from "../lib/book-tree";
import {bookTextTitle} from "../lib/book-contents";
import type {PublicBookRow as Row} from "../lib/public-reading";
import styles from "./PublicBook.module.css";
import HeritageReportButton from "./HeritageReportButton";

export const readHref=(id:string)=>"/patrimoine?oeuvre="+encodeURIComponent(id);
type Titles=Map<string,ReturnType<typeof bookTextTitle>>;
export function TextList({rows,titles,last,all=false}:{rows:Row[];titles:Titles;last?:string;all?:boolean}){
 const [page,setPage]=useState(()=>Math.max(0,Math.floor(rows.findIndex(r=>r.id===last)/contentsPageSize)));
 const {pages,current,items}=contentsPage(rows,page,all);
 const list=useRef<HTMLOListElement>(null);
 const go=(next:number)=>{setPage(next);requestAnimationFrame(()=>list.current?.scrollIntoView({block:"start"}));};
 return <>
  <ol ref={list} className={styles.poems}>{items.map(r=>{
   const t=titles.get(r.id)!;
   return <li key={r.id}><Link className={styles.poem} href={readHref(r.id)} data-last={r.id===last||undefined}>
    {Number.isSafeInteger(r.edition.position)&&r.edition.position!>0&&<span className={styles.number}>{r.edition.position}</span>}
    <span className={styles.poemText}><strong lang={t.arabic?"ar":undefined} dir={t.arabic?"rtl":"auto"} className={t.arabic?styles.poemArabic:styles.poemLatin}>{t.title}</strong>
     {t.transcription&&t.transcription!==t.title&&<span lang="ar-Latn" className={styles.transcription}>{t.transcription}</span>}
     {r.id===last&&<small className={styles.lastLabel}>Dernière lecture</small>}
    </span><ChevronRight size={17} aria-hidden="true"/>
   </Link></li>;
  })}</ol>
  {!all&&pages>1&&<nav className={styles.pagination} aria-label="Pages de la rubrique">
   <button type="button" disabled={current===0} onClick={()=>go(current-1)} aria-label="Page précédente"><ChevronLeft size={17}/></button>
   <span aria-live="polite">{current*contentsPageSize+1}–{Math.min(rows.length,(current+1)*contentsPageSize)} sur {rows.length}</span>
   <button type="button" disabled={current===pages-1} onClick={()=>go(current+1)} aria-label="Page suivante"><ChevronRight size={17}/></button>
  </nav>}
 </>;
}
type TreeProps={nodes:ContentsNode[];titles:Titles;path:string[];all:boolean;onToggle:(path:string[])=>void;last?:string;collection:string;bookTitle:string};
export default function BookContentsTree({nodes,titles,path,all,onToggle,last,collection,bookTitle}:TreeProps){
 function render(nodes:ContentsNode[],ancestors:string[]){
  return nodes.map(n=>{
   const next=[...ancestors,n.key],open=all||next.every((key,i)=>path[i]===key);
   const label=chapterDisplay(n.title,collection,bookTitle,n.arabic);
   return <section className={styles.branch} key={n.key}>
    <button className={styles.branchButton} type="button" aria-expanded={open} onClick={()=>onToggle(next)} title={n.title}>
     {!ancestors.length&&Number.isSafeInteger(n.position)&&!/classement à confirmer|texte supplémentaire/i.test(n.title)&&<span className={styles.branchNumber}>{n.position}</span>}
     <span className={styles.branchTitle}>
      {label.shortArabic&&label.shortArabic!==label.shortTitle&&<span lang="ar" dir="rtl" className={styles.branchArabic}>{label.shortArabic}</span>}
      <strong dir="auto">{label.shortTitle}</strong>
     </span>
     <span className={styles.branchCount}>{n.count} <small>{n.count===1?"texte":"textes"}</small></span>
     {open?<ChevronDown size={18} aria-hidden="true"/>:<ChevronRight size={18} aria-hidden="true"/>}
    </button>
    {open&&<div className={styles.branchBody}>
     {label.shortTitle!==n.title&&<p className={styles.fullTitle} dir="auto">{n.title}</p>}
     {n.rows.length>0&&<TextList rows={n.rows} titles={titles} last={last} all={all}/>}
     {n.key.startsWith("section:")&&<HeritageReportButton kind="section" id={n.key.slice(8)} label={n.title}/>}
     {n.children.length>0&&<div className={styles.nested}>{render(n.children,next)}</div>}
    </div>}
   </section>;
  });
 }
 return <div className={styles.branches}>{render(nodes,[])}</div>;
}
