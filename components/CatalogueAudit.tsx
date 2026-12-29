"use client";
import {useEffect,useState} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import Link from "./SmartLink";
import {auditCatalogue,author,loadCatalogue,sourceLabels,title,type CatalogueItem} from "../lib/catalogue";
import styles from "./AdminConsole.module.css";
export default function CatalogueAudit({db}:{db:SupabaseClient}){
 const [items,setItems]=useState<CatalogueItem[]>([]),[errors,setErrors]=useState<string[]>([]),[loading,setLoading]=useState(true),[run,setRun]=useState(0);
 useEffect(()=>{let active=true;const timer=setTimeout(()=>{setLoading(true);void loadCatalogue(db).then(r=>{if(active){setItems(r.items);setErrors(r.errors);}}).catch(()=>{if(active)setErrors(["catalogue"]);}).finally(()=>{if(active)setLoading(false);});},0);return()=>{active=false;clearTimeout(timer);};},[db,run]);
 const {duplicates,headings,missingAuthors,unclassified}=auditCatalogue(items);
 const row=(w:CatalogueItem)=><div key={w.source+":"+w.id} className={styles.row}><div><strong dir="auto">{title(w)}</strong><p>{sourceLabels[w.source]} · {author(w)} · {w.sub_collection||w.collection}</p><small>{w.id}</small></div><Link href={w.href} className={styles.link}>Consulter</Link></div>;
 return <><div className={styles.heading}><h1>Contrôle du catalogue</h1><button className={styles.secondary} disabled={loading} onClick={()=>setRun(n=>n+1)}>Actualiser</button></div>
 <p>Contrôle en lecture seule des textes accessibles. Un titre similaire ne prouve pas qu’il s’agit du même poème. Vérifier le texte, le recueil et l’auteur avant toute décision.</p>
 {loading?<p>Analyse en cours…</p>:<>{errors.length>0&&<p className={styles.error}>Contrôle partiel : {errors.join(", ")} indisponible(s).</p>}
 <div className={styles.stats}>{[["Groupes de titres similaires",duplicates.length],["Rubriques possibles",headings.length],["Auteur non renseigné",missingAuthors.length],["Sans classement",unclassified.length]].map(([label,count])=><div key={label}><span>{label}</span><strong>{count}</strong></div>)}</div>
 <div className={styles.panel}><h2>Doublons possibles</h2>{duplicates.length?duplicates.map((group,i)=><details key={i}><summary>{group.length} fiches · <span dir="auto">{title(group[0])}</span></summary>{group.map(row)}</details>):<p>Aucun titre similaire détecté dans les textes chargés.</p>}</div>
 {[[ "Rubriques à vérifier",headings],["Attributions manquantes",missingAuthors],["Textes à classer",unclassified]].map(([label,list])=><div className={styles.panel} key={label as string}><h2>{label as string}</h2>{(list as CatalogueItem[]).length?(list as CatalogueItem[]).map(row):<p>Aucun signalement.</p>}</div>)}
 </>}</>;
}
