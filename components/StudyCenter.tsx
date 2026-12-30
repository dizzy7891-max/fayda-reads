"use client";
import {useEffect,useState} from "react";
import {BookOpen,GraduationCap,CalendarDays} from "lucide-react";
import Link from "./SmartLink";
import {memoryKey,memoryTitlesKey,type MemoryMap} from "../lib/learning";
import {readLocal,storageKeys,type Position} from "../lib/reading";
import {reviewItems,reviewDate} from "../lib/review-center";
import css from "./NextStage.module.css";
export default function StudyCenter(){
 const [items,setItems]=useState<ReturnType<typeof reviewItems>>([]),[ready,setReady]=useState(false),[filter,setFilter]=useState("due");
 useEffect(()=>{const refresh=()=>{setItems(reviewItems(readLocal<MemoryMap>(memoryKey,{}),readLocal<Record<string,Position>>(storageKeys.progress,{}),Date.now(),readLocal<Record<string,string>>(memoryTitlesKey,{})));setReady(true);};const t=setTimeout(refresh,0),repeat=setInterval(refresh,30000);window.addEventListener("focus",refresh);return()=>{clearTimeout(t);clearInterval(repeat);window.removeEventListener("focus",refresh);};},[]);
 const due=items.filter(x=>x.isDue),visible=filter==="due"?due:items;
 return <main className={css.root}><Link href="/" className={css.link}>← Accueil</Link><header className={css.hero}><GraduationCap size={38}/><h1>Mon apprentissage</h1><p>Retrouve les passages à mémoriser et organise tes révisions.</p></header><Link className={css.primary} href="/intelligence"><GraduationCap size={18}/> Trouver un passage à mémoriser</Link><div className={css.metrics}><div><strong>{due.length}</strong> À revoir</div><div><strong>{items.length-due.length}</strong> Planifiés</div><div><strong>{items.filter(x=>x.stage===4).length}</strong> Niveau 4</div></div><section className={css.panel}><h2><CalendarDays size={19}/> Calendrier de révision</h2><div className={css.actions}><button aria-pressed={filter==="due"} onClick={()=>setFilter("due")}>À revoir maintenant</button><button aria-pressed={filter==="all"} onClick={()=>setFilter("all")}>Toutes les révisions</button></div>{!ready?<p>Chargement…</p>:!visible.length?<p>{items.length?"Aucune révision dans cette sélection.":"Ouvre une œuvre, sélectionne Plus → Mode mémorisation, puis évalue un passage pour créer ta première révision."}</p>:visible.map(x=><Link key={x.key} href={x.href} className={css.row}><span><strong dir="auto">{x.title}</strong><small>{reviewDate(x.due)} · Niveau {x.stage}/4</small></span><span>{x.isDue?"Réviser":"Relire"} →</span></Link>)}<Link className={css.primary} href="/catalogue"><BookOpen size={18}/> Découvrir les œuvres</Link></section><p className={css.muted}>Les rappels sont des dates de révision locales. Ils ne déclenchent pas de notifications automatiques.</p></main>;
}
