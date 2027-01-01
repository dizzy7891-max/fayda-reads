"use client";
import {useState,useId,useRef} from "react";
import {Flag} from "lucide-react";
import Link from "./SmartLink";
import {useInterfaceLanguage} from "./InterfaceLanguage";
import {reasons,reportsTable,reportError,type ReportKind,type ReportReason} from "../lib/heritage-reports";
import {compressEvidence,uploadEvidence} from "../lib/report-evidence";
import css from "./HeritageReports.module.css";
export default function HeritageReportButton({kind,id,passageId="",label}:{kind:ReportKind;id:string;passageId?:string;label:string}){
 const {tr}=useInterfaceLanguage();
 const dialog=useRef<HTMLDialogElement>(null),field=useId();
 const [reason,setReason]=useState<ReportReason>(kind==="section"||kind==="book"?"classification":"arabic"),[detail,setDetail]=useState(""),[source,setSource]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[success,setSuccess]=useState(false),[login,setLogin]=useState(false);
 const [photo,setPhoto]=useState<File|null>(null),[reportId,setReportId]=useState("");
 const buttonLabel=tr(kind==="passage"?"Signaler une erreur sur ce vers":kind==="text"?"Signaler une erreur sur ce texte":kind==="section"?"Signaler une erreur dans cette rubrique":"Signaler une erreur dans l’ouvrage","Report an error","الإبلاغ عن خطأ");
 function open(){setMessage("");setLogin(false);setSuccess(false);setReportId("");setPhoto(null);const input=dialog.current?.querySelector<HTMLInputElement>('input[type="file"]');if(input)input.value="";dialog.current?.showModal();}
 async function submit(e:React.FormEvent){e.preventDefault();if(busy||detail.trim().length<5)return;setBusy(true);setMessage("");setLogin(false);try{
  const {getSupabase}=await import("../lib/supabase");const db=getSupabase();const {data,error}=await db.auth.getUser();
  if(error||!data.user||data.user.is_anonymous){setLogin(true);return;}
  let image:Blob|null=null;if(photo){try{image=await compressEvidence(photo);}catch(e){setMessage(e instanceof Error?e.message:"Photo illisible.");return;}}
  const r=await db.from(reportsTable).insert({target_kind:kind,target_id:id,passage_id:passageId,reason,detail:detail.trim(),source_reference:source.trim()}).select("id").single();
  if(r.error){setMessage(reportError(r.error.code));return;}
  setReportId(r.data.id);
  if(image){try{const attached=await uploadEvidence(db,r.data.id,image);if(attached.error)throw attached.error;setMessage("Justificatif photographique joint.");}catch{setMessage("Signalement enregistré, mais envoi de la photo non confirmé. Réessaie dans Mes signalements avant l’ouverture de la vérification.");}}
  setSuccess(true);setDetail("");setSource("");setPhoto(null);
 }catch{setMessage(reportError());}finally{setBusy(false);}}
 return <div className={css.action}><button className={css.flag} type="button" onClick={open}><Flag size={15} aria-hidden="true"/>{buttonLabel}</button><dialog ref={dialog} className={css.dialog} aria-labelledby={field+"-title"} onCancel={e=>{if(busy)e.preventDefault();}}>
 <div className={css.dialogInner}><div className={css.head}><h2 id={field+"-title"}>Signaler une erreur</h2><button type="button" disabled={busy} onClick={()=>dialog.current?.close()} aria-label="Fermer">✕</button></div><p dir="auto" className={css.context}>{label}</p>
 {success?<><p role="status">Signalement transmis à l’équipe éditoriale. Le texte publié reste inchangé.</p>{message&&<p role="status">{message}</p>}<Link href={"/signalements?rapport="+reportId}>Suivre mon signalement</Link><button className={css.primary} onClick={()=>dialog.current?.close()}>Fermer</button></>:<form className={css.form} onSubmit={submit}>
 <label>Type d’erreur<select value={reason} onChange={e=>setReason(e.target.value as ReportReason)}>{Object.entries(reasons).map(([value,title])=><option value={value} key={value}>{title}</option>)}</select></label>
 <label>Erreur constatée et correction proposée<textarea dir="auto" rows={4} minLength={5} maxLength={3000} required value={detail} onChange={e=>setDetail(e.target.value)} placeholder="Décris l’erreur et, si possible, indique la correction." /></label>
 <label>Source ou référence (facultatif)<input dir="auto" maxLength={1000} value={source} onChange={e=>setSource(e.target.value)} placeholder="Édition, page, lien…" /></label>
 <label>Photo de référence (facultative)<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>setPhoto(e.target.files?.[0]??null)}/></label><p className={css.muted}>Une photo de page, 10 Mo maximum, compressée automatiquement. Évite les renseignements personnels.</p>
 <p className={css.muted}>Signalement privé, consultable par toi et l’équipe éditoriale. Aucune modification automatique du texte.</p>
 {message&&<p role="alert">{message}</p>}{login&&<p role="alert">Connecte-toi avec ton compte pour envoyer ce signalement. <Link href="/#profil">Se connecter</Link></p>}
 <button type="submit" disabled={busy||detail.trim().length<5} className={css.primary}>{busy?"Envoi…":"Envoyer le signalement"}</button></form>}
 </div></dialog></div>;
}
