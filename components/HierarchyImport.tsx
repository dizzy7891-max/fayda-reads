"use client";
import {useRef,useState} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import {parseManifest,type Manifest,importConflicts,importErrorMessage} from "../lib/hierarchy-import";
import css from "./AdminConsole.module.css";
export default function HierarchyImport({db,bookId,bookTitle,onDone}:{db:SupabaseClient;bookId:string;bookTitle:string;onDone:()=>Promise<void>}){
 const [manifest,setManifest]=useState<Manifest|null>(null),[error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[checked,setChecked]=useState(false);
 const input=useRef<HTMLInputElement>(null);
 async function read(file?:File){setManifest(null);setError("");setNotice("");setChecked(false);if(!file)return;try{if(file.size>1900000)throw Error("Fichier trop volumineux.");setManifest(parseManifest(await file.text()));}catch(e){setError(e instanceof Error?e.message:"JSON invalide.");}}
 async function verify(m:Manifest){
  const known:{source_id:string;book_position?:number}[]=[],occupied:{source_id:string;book_position?:number}[]=[];
  for(let i=0;i<m.texts.length;i+=50){
   const chunk=m.texts.slice(i,i+50);
   const [ids,positions]=await Promise.all([db.from("fayda_corpus").select("source_id").in("source_id",chunk.map(t=>t.poem.id)),db.from("fayda_corpus").select("source_id,book_position").eq("book_id",bookId).in("book_position",chunk.map(t=>t.position))]);
   if(ids.error||positions.error)throw Error("Vérification indisponible. Réessaie avant d’importer ; aucun texte n’a été ajouté.");
   known.push(...ids.data);occupied.push(...positions.data);
  }
  const conflicts=importConflicts(m,known,occupied);if(conflicts.length)throw Error(conflicts.join(" · "));
 }
 async function check(){if(!manifest||busy)return;setBusy(true);setError("");setChecked(false);try{await verify(manifest);setChecked(true);}catch(e){setError(e instanceof Error?e.message:"Vérification refusée.");}finally{setBusy(false);}}
 async function run(){if(!manifest||busy||!confirm("Importer ces textes en brouillons privés dans « "+bookTitle+" » ?"))return;setBusy(true);setError("");setChecked(false);try{await verify(manifest);const r=await db.rpc("fayda_import_library_v6",{p_book_id:bookId,p_manifest:manifest});if(r.error)throw Error(importErrorMessage(r.error.message));setManifest(null);if(input.current)input.current.value="";setNotice("Import réussi. Rien n’est publié. Actualise les rubriques et soumets les textes à relecture.");try{await onDone();}catch{setNotice("Import réussi. Actualise la page pour voir les brouillons.");}}catch(e){setError(e instanceof Error?e.message:"Import refusé.");}finally{setBusy(false);}}
 return <section className={css.panel}><h2>Import hiérarchique JSON</h2><p>Destination : <strong dir="auto">{bookTitle}</strong></p><details><summary>Identifiant de l’ouvrage</summary><p dir="ltr">{bookId}</p></details><p>Ajout atomique : sources obligatoires, aucune publication automatique.</p><label>Fichier au format fayda-library-v6<input ref={input} disabled={busy} type="file" accept=".json,application/json" onChange={e=>void read(e.target.files?.[0])}/></label>{error&&<p role="alert" className={css.error}>{error}</p>}{notice&&<p role="status">{notice}</p>}{manifest&&<><p>{manifest.sections.length} rubriques · {manifest.texts.length} textes à importer · positions {Math.min(...manifest.texts.map(t=>t.position))}–{Math.max(...manifest.texts.map(t=>t.position))}</p><details><summary>Vérifier les rubriques et les sources</summary>{manifest.sections.map(n=><p key={n.key} dir="auto">{n.parent_key? n.parent_key+" / ":""}{n.title} — {n.source_reference}</p>)}{manifest.texts.map(t=><p key={t.poem.id} dir="auto">{t.position}. {t.poem.title_ar} — {t.source_reference}</p>)}</details>{checked&&<p role="status">Aucun conflit de texte ou de position détecté. Le serveur vérifiera aussi la structure lors de l’import.</p>}<div className={css.actions}><button disabled={busy} className={css.secondary} onClick={()=>void check()}>Vérifier les doublons et positions</button><button disabled={busy} className={css.primary} onClick={()=>void run()}>{busy?"Vérification ou import en cours…":"Importer en brouillon"}</button></div></>}</section>;
}
