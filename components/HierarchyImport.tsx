"use client";
import {useRef,useState} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import {parseManifest,type Manifest,importConflicts,importErrorMessage} from "../lib/hierarchy-import";
import css from "./AdminConsole.module.css";
type RevisionChange={position:number;field:"arabic"|"transliteration"|"fr"|"en";before:string|null;after:string};
type RevisionPreview={token:string;matched:number;changed_texts:number;changed_passages:number;changed_fields:number;items:{id:string;title:string;source_id:string;status:string;changes:RevisionChange[]}[]};
const fields={arabic:"Arabe",transliteration:"Phonétique",fr:"Français",en:"Anglais"};
export default function HierarchyImport({db,bookId,bookTitle,onDone}:{db:SupabaseClient;bookId:string;bookTitle:string;onDone:()=>Promise<void>}){
 const [manifest,setManifest]=useState<Manifest|null>(null),[error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[checked,setChecked]=useState(false);
 const [mode,setMode]=useState<"add"|"update">("add"),[arabic,setArabic]=useState(false),[preview,setPreview]=useState<RevisionPreview|null>(null),[note,setNote]=useState(""),[approved,setApproved]=useState(false);
 const input=useRef<HTMLInputElement>(null);
 async function read(file?:File){setManifest(null);setError("");setNotice("");setChecked(false);setPreview(null);setApproved(false);setNote("");if(!file)return;try{if(file.size>1900000)throw Error("Fichier trop volumineux.");setManifest(parseManifest(await file.text()));}catch(e){setError(e instanceof Error?e.message:"JSON invalide.");}}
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
 async function previewUpdate(){if(!manifest||busy)return;setBusy(true);setError("");setPreview(null);setApproved(false);setNotice("");try{
  const r=await db.rpc("fayda_preview_enrichment_v136",{p_book_id:bookId,p_manifest:manifest,p_arabic:arabic});
  if(r.error)throw Error(r.error.message);setPreview(r.data as RevisionPreview);
 }catch(e){setError(e instanceof Error?e.message:"Prévisualisation refusée.");}finally{setBusy(false);}}
 async function applyUpdate(){if(!manifest||!preview||busy||!approved||note.trim().length<3||!preview.changed_texts)return;
  if(!confirm("Appliquer les corrections vérifiées ? Les textes déjà publiés seront mis à jour immédiatement, sans nouvelle publication."))return;
  setBusy(true);setError("");try{
   const r=await db.rpc("fayda_apply_enrichment_v136",{p_book_id:bookId,p_manifest:manifest,p_arabic:arabic,p_token:preview.token,p_note:note.trim()});
   if(r.error)throw Error(r.error.message);setNotice(r.data.updated+" textes mis à jour, dont "+r.data.published_updated+" déjà publiés. Identifiants et statuts conservés.");
   setPreview(null);setManifest(null);setApproved(false);setNote("");if(input.current)input.current.value="";
   try{await onDone();}catch{setNotice("Mise à jour réussie. Actualise la page pour voir les corrections.");}
  }catch(e){setError(e instanceof Error?e.message:"Mise à jour refusée.");setPreview(null);setApproved(false);}finally{setBusy(false);}}
 return <section className={css.panel}>
 <h2>Import hiérarchique JSON</h2><p>Destination : <strong dir="auto">{bookTitle}</strong></p>
 <details><summary>Identifiant de l’ouvrage</summary><p dir="ltr">{bookId}</p></details>
 <label>Mode d’import<select disabled={busy} value={mode} onChange={e=>{setMode(e.target.value as "add"|"update");setPreview(null);setApproved(false);setChecked(false);setError("");setNotice("");setNote("");setArabic(false);}}>
 <option value="add">Ajouter de nouveaux textes</option><option value="update">Mettre à jour les textes existants</option></select></label>
 <p>{mode==="add"?"Ajout atomique : sources obligatoires, aucune publication automatique.":"Enrichissement des passages existants : phonétique et traductions non vides. Aucun texte ni rubrique créé. Les identifiants, sources originales, positions et statuts sont conservés."}</p>
 <label>Fichier au format fayda-library-v6<input ref={input} disabled={busy} type="file" accept=".json,application/json" onChange={e=>void read(e.target.files?.[0])}/></label>
 {error&&<p role="alert" className={css.error}>{error}</p>}{notice&&<p role="status">{notice}</p>}
 {manifest&&<><p>{manifest.sections.length} rubriques · {manifest.texts.length} textes · positions {Math.min(...manifest.texts.map(t=>t.position))}–{Math.max(...manifest.texts.map(t=>t.position))}</p>
 {mode==="add"?<>
 <details><summary>Vérifier les rubriques et les sources</summary>{manifest.sections.map(n=><p key={n.key} dir="auto">{n.parent_key? n.parent_key+" / ":""}{n.title} — {n.source_reference}</p>)}{manifest.texts.map(t=><p key={t.poem.id} dir="auto">{t.position}. {t.poem.title_ar} — {t.source_reference}</p>)}</details>
 {checked&&<p role="status">Aucun conflit de texte ou de position détecté. Le serveur vérifiera aussi la structure lors de l’import.</p>}
 <div className={css.actions}><button disabled={busy} className={css.secondary} onClick={()=>void check()}>Vérifier les doublons et positions</button><button disabled={busy} className={css.primary} onClick={()=>void run()}>{busy?"Vérification ou import en cours…":"Importer en brouillon"}</button></div>
 </>:<>
 <label><input type="checkbox" checked={arabic} disabled={busy} onChange={e=>{setArabic(e.target.checked);setPreview(null);setApproved(false);}}/> Autoriser aussi les corrections arabes (édition vérifiée uniquement)</label>
 {arabic&&<p>Les traductions existantes sont conservées si le fichier ne les renseigne pas. Vérifie leur cohérence avec chaque correction arabe.</p>}
 <button className={css.secondary} disabled={busy} onClick={()=>void previewUpdate()}>{busy?"Opération en cours…":"Prévisualiser les modifications"}</button>
 {preview&&<div aria-live="polite"><p><strong>{preview.matched} textes reconnus · {preview.changed_texts} à modifier · {preview.changed_passages} passages · {preview.changed_fields} champs</strong></p>
 {!preview.changed_texts?<p>Aucune modification : le fichier correspond déjà aux données enregistrées.</p>:<>
 <p>Contrôle les différences ci-dessous. La prévisualisation n’a modifié aucun texte.</p>
 {preview.items.map(t=><details key={t.id}><summary dir="auto">{t.title} · {t.changes.length} modifications · {t.status==="published"?"Publié":t.status==="draft"?"Brouillon":t.status==="rejected"?"À corriger":"Approuvé"}</summary>
 {t.changes.map((c,i)=><div key={i} className={css.revisionDiff}><strong>Passage {c.position} · {fields[c.field]}</strong><p>Avant : <span dir="auto">{c.before||"Non renseigné"}</span></p><p>Après : <span dir="auto">{c.after}</span></p></div>)}</details>)}
 <label>Motif et référence de validation<textarea value={note} maxLength={1000} disabled={busy} onChange={e=>setNote(e.target.value)} placeholder="Édition utilisée et corrections vérifiées"/></label>
 <label><input type="checkbox" checked={approved} disabled={busy} onChange={e=>setApproved(e.target.checked)}/> J’ai vérifié les changements et j’autorise leur application aux textes existants, y compris ceux déjà publiés.</label>
 <button className={css.primary} disabled={busy||!approved||note.trim().length<3} onClick={()=>void applyUpdate()}>Valider et appliquer les corrections</button>
 </>}</div>}</>}</>}
 </section>;
}
