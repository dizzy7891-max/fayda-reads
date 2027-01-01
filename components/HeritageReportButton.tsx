"use client";
import {useState,useId,useRef} from "react";
import {Flag} from "lucide-react";
import Link from "./SmartLink";

import {reasons,reportsTable,reportError,type ReportKind,type ReportReason} from "../lib/heritage-reports";
import {compressEvidence,uploadEvidence} from "../lib/report-evidence";
import {useReportCopy} from "./ReportCopy";
import css from "./HeritageReports.module.css";
export default function HeritageReportButton({kind,id,passageId="",label}:{kind:ReportKind;id:string;passageId?:string;label:string}){
 const {t,tr}=useReportCopy();
 const submitting=useRef(false),trigger=useRef<HTMLButtonElement>(null);
 const dialog=useRef<HTMLDialogElement>(null),field=useId();
 const [reason,setReason]=useState<ReportReason>(kind==="section"||kind==="book"?"classification":"arabic"),[detail,setDetail]=useState(""),[source,setSource]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[success,setSuccess]=useState(false),[login,setLogin]=useState(false);
 const [photo,setPhoto]=useState<File|null>(null),[reportId,setReportId]=useState("");
 const buttonLabel=tr(kind==="passage"?"Signaler une erreur sur ce vers":kind==="text"?"Signaler une erreur sur ce texte":kind==="section"?"Signaler une erreur dans cette rubrique":"Signaler une erreur dans l’ouvrage",kind==="passage"?"Report an error in this verse":kind==="text"?"Report an error in this text":kind==="section"?"Report an error in this section":"Report an error in this book",kind==="passage"?"الإبلاغ عن خطأ في هذا البيت":kind==="text"?"الإبلاغ عن خطأ في هذا النص":kind==="section"?"الإبلاغ عن خطأ في هذا القسم":"الإبلاغ عن خطأ في هذا الكتاب");
 function open(){setMessage("");setLogin(false);setSuccess(false);setReportId("");setPhoto(null);const input=dialog.current?.querySelector<HTMLInputElement>('input[type="file"]');if(input)input.value="";dialog.current?.showModal();}
 async function submit(e:React.FormEvent){e.preventDefault();if(submitting.current||detail.trim().length<5)return;submitting.current=true;setBusy(true);setMessage("");setLogin(false);try{
  const {getSupabase}=await import("../lib/supabase");const db=getSupabase();const {data,error}=await db.auth.getUser();
  if(error||!data.user||data.user.is_anonymous){setLogin(true);return;}
  let image:Blob|null=null;if(photo){try{image=await compressEvidence(photo);}catch(e){setMessage(e instanceof Error?e.message:"Photo illisible.");return;}}
  const r=await db.from(reportsTable).insert({target_kind:kind,target_id:id,passage_id:passageId,reason,detail:detail.trim(),source_reference:source.trim()}).select("id").single();
  if(r.error){setMessage(reportError(r.error.code));return;}
  setReportId(r.data.id);
  if(image){try{const attached=await uploadEvidence(db,r.data.id,image);if(attached.error)throw attached.error;setMessage("Justificatif photographique joint.");}catch{setMessage("Signalement enregistré, mais envoi de la photo non confirmé. Réessaie dans Mes signalements avant l’ouverture de la vérification.");}}
  setSuccess(true);setDetail("");setSource("");setPhoto(null);
 }catch{setMessage(reportError());}finally{submitting.current=false;setBusy(false);}}
 return <div className={css.action}><button className={css.flag} type="button" ref={trigger} aria-haspopup="dialog" aria-controls={field+"-dialog"} onClick={open}><Flag size={15} aria-hidden="true"/>{buttonLabel}</button><dialog id={field+"-dialog"} onClose={()=>trigger.current?.focus()} ref={dialog} className={css.dialog} aria-labelledby={field+"-title"} onCancel={e=>{if(submitting.current)e.preventDefault();}}>
 <div className={css.dialogInner}><div className={css.head}><h2 id={field+"-title"}>{t("Signaler une erreur")}</h2><button type="button" disabled={busy} onClick={()=>dialog.current?.close()} aria-label={t("Fermer")}>✕</button></div><p dir="auto" className={css.context}>{label}</p>
 {success?<><p role="status">{t("Signalement transmis à l’équipe éditoriale. Le texte publié reste inchangé.")}</p>{message&&<p role="status">{t(message)}</p>}<Link href={"/signalements?rapport="+reportId}>{t("Suivre mon signalement")}</Link><button className={css.primary} onClick={()=>dialog.current?.close()}>{t("Fermer")}</button></>:<form className={css.form} onSubmit={submit}>
 <label>{t("Type d’erreur")}<select disabled={busy} value={reason} onChange={e=>setReason(e.target.value as ReportReason)}>{Object.entries(reasons).map(([value,title])=><option value={value} key={value}>{t(title)}</option>)}</select></label>
 <label>{t("Erreur constatée et correction proposée")}<textarea disabled={busy} dir="auto" rows={4} minLength={5} maxLength={3000} required value={detail} onChange={e=>setDetail(e.target.value)} placeholder={t("Décris l’erreur et, si possible, indique la correction.")} /></label>
 <label>{t("Source ou référence (facultatif)")}<input disabled={busy} dir="auto" maxLength={1000} value={source} onChange={e=>setSource(e.target.value)} placeholder={t("Édition, page, lien…")} /></label>
 <label>{t("Photo de référence (facultative)")}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>setPhoto(e.target.files?.[0]??null)}/></label><p className={css.muted}>{t("Une photo de page, 10 Mo maximum, compressée automatiquement. Évite les renseignements personnels.")}</p>
 <p className={css.muted}>{t("Signalement privé, consultable par toi et l’équipe éditoriale. Aucune modification automatique du texte.")}</p>
 {message&&<p role="alert">{t(message)}</p>}{login&&<p role="alert">{t("Connecte-toi avec ton compte pour envoyer ce signalement.")} <Link href="/#profil">{t("Se connecter")}</Link></p>}
 <button type="submit" disabled={busy||detail.trim().length<5} className={css.primary}>{busy?t("Envoi…"):t("Envoyer le signalement")}</button></form>}
 </div></dialog></div>;
}
