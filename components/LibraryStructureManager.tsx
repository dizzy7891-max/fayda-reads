"use client";
import {useEffect,useState,useCallback} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import {sectionKinds,sectionColumns,orderedSections,sectionLabel,type LibrarySection,type Placement,type SectionKind} from "../lib/library-structure";
import css from "./AdminConsole.module.css";

type TextRow={id:string;title:string;book_position:number;status:string};
const initial={kind:"chapter" as SectionKind,title:"",title_ar:"",position:1,parent_id:"",source_reference:""};
export default function LibraryStructureManager({db,bookId,rows,role}:{db:SupabaseClient;bookId:string;rows:TextRow[];role:string}){
 const [sections,setSections]=useState<LibrarySection[]>([]),[placements,setPlacements]=useState<Placement[]>([]),[form,setForm]=useState(initial),[target,setTarget]=useState(""),[textId,setTextId]=useState(""),[busy,setBusy]=useState(false),[available,setAvailable]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const canEdit=role==="admin"||role==="editor",isAdmin=role==="admin";
 const ordered=orderedSections(sections),published=ordered.filter(x=>x.section.status==="published");
 const reload=useCallback(async()=>{
  const read=async(table:string,columns:string,order:string)=>{
   const out:unknown[]=[];
   for(let offset=0;offset<10000;offset+=200){const r=await db.from(table).select(columns).eq("book_id",bookId).order(order).range(offset,offset+199);if(r.error)throw Error("Structure indisponible. Vérifie l’installation du SQL V5.1 et les permissions.");out.push(...r.data);if(r.data.length<200)return out;}
   throw Error("Structure trop volumineuse pour cet écran.");
  };
  const [s,p]=await Promise.all([read("fayda_library_sections",sectionColumns,"id"),read("fayda_library_placements","corpus_id,book_id,section_id","corpus_id")]);
  return [s as LibrarySection[],p as Placement[]] as const;
 },[db,bookId]);
 useEffect(()=>{let active=true;void reload().then(([s,p])=>{if(active){setSections(s);setPlacements(p);setAvailable(true);}}).catch(e=>{if(active){setError(e.message);setAvailable(false);}});return()=>{active=false};},[reload]);
 async function act(fn:()=>Promise<string>){setBusy(true);setError("");setNotice("");try{const message=await fn();setNotice(message);const [s,p]=await reload();setSections(s);setPlacements(p);}catch(e){setError(e instanceof Error?e.message:"Opération refusée.");}finally{setBusy(false);}}
 async function create(e:React.FormEvent){e.preventDefault();await act(async()=>{
  const r=await db.from("fayda_library_sections").insert({...form,book_id:bookId,parent_id:form.parent_id||null,title:form.title.trim(),title_ar:form.title_ar.trim(),source_reference:form.source_reference.trim()}).select("id").single();
  if(r.error||!r.data)throw Error("Création refusée : vérifie le parent, la position et la référence.");
  setForm({...initial,parent_id:form.parent_id,position:Math.min(1000000,form.position+1)});return "Rubrique créée en brouillon.";
 });}
 async function publish(s:LibrarySection){if(!confirm("Publier cette rubrique vérifiée ? Son titre, sa source et sa position seront figés."))return;await act(async()=>{const r=await db.from("fayda_library_sections").update({status:"published"}).eq("id",s.id).eq("book_id",bookId).eq("status","draft").select("id");if(r.error||r.data?.length!==1)throw Error("Publication refusée. Vérifie le parent et ton rôle.");return "Rubrique publiée.";});}
 async function remove(s:LibrarySection){if(!confirm("Supprimer cette rubrique en brouillon ?"))return;await act(async()=>{const r=await db.from("fayda_library_sections").delete().eq("id",s.id).eq("book_id",bookId).eq("status","draft").select("id");if(r.error||r.data?.length!==1)throw Error("Suppression refusée. Supprime d’abord les sous-rubriques en brouillon.");return "Rubrique supprimée.";});}
 async function place(e:React.FormEvent){e.preventDefault();if(!rows.some(r=>r.id===textId)||!published.some(x=>x.section.id===target))return;await act(async()=>{
  const existing=placements.find(p=>p.corpus_id===textId);
  const r=existing?await db.from("fayda_library_placements").update({section_id:target,book_id:bookId}).eq("corpus_id",textId).select("corpus_id"):await db.from("fayda_library_placements").insert({corpus_id:textId,book_id:bookId,section_id:target}).select("corpus_id");
  if(r.error||r.data?.length!==1)throw Error("Classement refusé : vérifie le texte et la rubrique.");return "Classement enregistré. Le texte et son identifiant restent inchangés.";
 });}
 async function detach(){if(!rows.some(r=>r.id===textId)||!confirm("Retirer uniquement le classement V5.1 ?"))return;await act(async()=>{const r=await db.from("fayda_library_placements").delete().eq("corpus_id",textId).eq("book_id",bookId).select("corpus_id");if(r.error||r.data?.length!==1)throw Error("Retrait refusé.");return "Classement retiré ; le texte reste intact.";});}
 return <section className={css.panel}>
 <h2>Architecture de l’ouvrage</h2>
 <p>Organise les tomes, chapitres, lettres, sourates ou sections selon une édition vérifiée. Aucun découpage automatique n’est imposé.</p>
 {error&&<p role="alert" className={css.error}>{error}</p>}{notice&&<p role="status" className={css.notice}>{notice}</p>}
 {!available?<button type="button" className={css.secondary} disabled={busy} onClick={()=>void act(async()=>{const [s,p]=await reload();setSections(s);setPlacements(p);setAvailable(true);return "Structure disponible.";})}>Réessayer</button>:<>
 {canEdit&&<details><summary>Ajouter une rubrique</summary><form onSubmit={create}>
 <label>Rubrique parente<select value={form.parent_id} onChange={e=>setForm({...form,parent_id:e.target.value,position:1})}><option value="">Racine de l’ouvrage</option>{ordered.filter(x=>x.section.depth<8).map(({section,path})=><option key={section.id} value={section.id}>{path.map(sectionLabel).join(" / ")}</option>)}</select></label>
 <div className={css.filters}><label>Type<select value={form.kind} onChange={e=>setForm({...form,kind:e.target.value as SectionKind})}>{sectionKinds.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></label><label>Position parmi les rubriques sœurs<input type="number" min={1} max={1000000} required value={form.position} onChange={e=>setForm({...form,position:Number(e.target.value)})}/></label></div>
 <label>Titre<input required maxLength={150} dir="auto" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Titre arabe (facultatif)<input lang="ar" dir="rtl" maxLength={150} value={form.title_ar} onChange={e=>setForm({...form,title_ar:e.target.value})}/></label>
 <label>Référence de l’édition / page de sommaire<input required maxLength={1000} value={form.source_reference} onChange={e=>setForm({...form,source_reference:e.target.value})}/></label>
 <button disabled={busy} className={css.primary}>Créer en brouillon</button></form></details>}
 <h3>Rubriques ({sections.length})</h3>
 {ordered.length?ordered.map(({section:s,path})=><div key={s.id} style={{borderInlineStart:"2px solid var(--fayda-line)",paddingInlineStart:12,marginInlineStart:Math.min(5,path.length-1)*8,marginBlock:12,overflowWrap:"anywhere"}}><strong dir="auto">{s.position}. {sectionLabel(s)}</strong><p>{sectionKinds.find(([k])=>k===s.kind)?.[1]} · {s.status==="published"?"Publié":"Brouillon"} · {s.source_reference}</p>{s.status==="draft"&&<div className={css.actions}>{isAdmin&&<button type="button" disabled={busy||!!s.parent_id&&sections.find(p=>p.id===s.parent_id)?.status!=="published"} className={css.primary} onClick={()=>void publish(s)}>Publier</button>}{canEdit&&<button type="button" disabled={busy||sections.some(n=>n.parent_id===s.id)} className={css.secondary} onClick={()=>void remove(s)}>Supprimer le brouillon</button>}</div>}</div>):<p>Aucune rubrique structurée. Les anciens chapitres restent accessibles.</p>}
 {isAdmin&&published.length>0&&<form onSubmit={place}><h3>Classer un texte de la page actuelle</h3><label>Texte<select required value={rows.some(r=>r.id===textId)?textId:""} onChange={e=>{setTextId(e.target.value);setTarget(placements.find(p=>p.corpus_id===e.target.value)?.section_id||"");}}><option value="">Choisir un texte</option>{rows.map(r=><option key={r.id} value={r.id}>{r.book_position}. {r.title} {placements.some(p=>p.corpus_id===r.id)?"· classé":""}</option>)}</select></label><label>Rubrique publiée<select required value={target} onChange={e=>setTarget(e.target.value)}><option value="">Choisir une rubrique</option>{published.map(({section,path})=><option key={section.id} value={section.id}>{path.map(sectionLabel).join(" / ")}</option>)}</select></label><div className={css.actions}><button disabled={busy||!textId||!target||!rows.some(r=>r.id===textId)} className={css.primary}>Enregistrer le classement</button>{placements.some(p=>p.corpus_id===textId)&&<button type="button" disabled={busy||!rows.some(r=>r.id===textId)} className={css.secondary} onClick={()=>void detach()}>Retirer le classement</button>}</div></form>}
 </>}
 </section>;
}
