"use client";
import {useState,useEffect,useCallback,useRef} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import Link from "./SmartLink";
import {reportsTable,reportFields,reportStatuses,reasons,targetLabels,reportError,reportHref,type HeritageReport,type ReportStatus} from "../lib/heritage-reports";
import {ReportHistory,EvidencePanel} from "./HeritageReportFollowup";
import {useReportCopy} from "./ReportCopy";
import css from "./HeritageReports.module.css";
export function ReportCard({report:r,children}:{report:HeritageReport;children?:React.ReactNode}){
 const {t,locale}=useReportCopy();
 const href=reportHref(r);
 return <article className={css.card}><div className={css.row}><span className={css.badge}>{t(reportStatuses[r.status])}</span><small>{new Date(r.created_at).toLocaleDateString(locale)}</small></div><strong dir="auto">{r.target_title}</strong><p>{t(targetLabels[r.target_kind])}{r.passage_snapshot?.position?" · "+t("Vers")+" "+r.passage_snapshot.position:""} · {t(reasons[r.reason])}</p>{href&&<Link href={href}>{t("Consulter le texte ou l’ouvrage")}</Link>}
 {r.passage_snapshot&&<details className={css.snapshot}><summary>{t("Passage au moment du signalement")}</summary><p lang="ar" dir="rtl">{r.passage_snapshot.arabic}</p>{r.passage_snapshot.transliteration&&<p dir="auto">{r.passage_snapshot.transliteration}</p>}{r.passage_snapshot.translations?.fr&&<p>{r.passage_snapshot.translations.fr}</p>}{r.passage_snapshot.translations?.en&&<p>{r.passage_snapshot.translations.en}</p>}</details>}
 <p dir="auto">{r.detail}</p>{r.source_reference&&<p dir="auto"><strong>{t("Source :")} </strong>{r.source_reference}</p>}
 {r.review_started_at&&<small>{t("Vérification ouverte le")} {new Date(r.review_started_at).toLocaleDateString(locale)}</small>}{r.review_note&&<p dir="auto"><strong>{t("Note de vérification :")} </strong>{r.review_note}</p>}
 {r.decided_at&&<small>{t("Décision le")} {new Date(r.decided_at).toLocaleDateString(locale)}</small>}{r.decision_note&&<p dir="auto"><strong>{t("Décision :")} </strong>{r.decision_note}</p>}
 {r.status==="accepted"&&<small>{t("Cette décision ne signifie pas que la correction a déjà été publiée.")}</small>}{children}</article>;
}
function ReviewActions({r,role,db,refresh}:{r:HeritageReport;role:string;db:SupabaseClient;refresh:()=>Promise<void>}){
 const {t}=useReportCopy();
 const [note,setNote]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const deciding=useRef(false);
 async function decide(status:ReportStatus){if(deciding.current)return;deciding.current=true;setBusy(true);setError("");try{const res=await db.from(reportsTable).update(status==="reviewing"?{status,review_note:note.trim()}:{status,decision_note:note.trim()}).eq("id",r.id).eq("status",r.status).select("id").maybeSingle();if(res.error||!res.data){setError(res.error?reportError(res.error.code):"Ce signalement a déjà changé de statut. Actualise la liste.");return;}setNote("");await refresh();}catch{setError(reportError());}finally{deciding.current=false;setBusy(false);}}
 if(r.status!=="pending"&&(r.status!=="reviewing"||role!=="admin"))return null;
 return <div className={css.form}><label>{r.status==="pending"?"Note de vérification (facultative)":"Motif de la décision (obligatoire)"}<textarea disabled={busy} rows={3} value={note} onChange={e=>setNote(e.target.value)} maxLength={2000} dir="auto"/></label>{error&&<p role="alert">{t(error)}</p>}<div className={css.row}>{r.status==="pending"?<button disabled={busy} className={css.primary} onClick={()=>void decide("reviewing")}>Ouvrir la vérification</button>:<><button disabled={busy||note.trim().length<5} className={css.primary} onClick={()=>void decide("accepted")}>Retenir la proposition</button><button disabled={busy||note.trim().length<5} className={css.secondary} onClick={()=>void decide("rejected")}>Ne pas retenir</button></>}</div></div>;
}
const pageSize=25;
export default function HeritageReportQueue({db,role}:{db:SupabaseClient;role:string}){
 const {t}=useReportCopy();
 const [filter,setFilter]=useState<ReportStatus|"all">("pending"),[rows,setRows]=useState<HeritageReport[]>([]),[page,setPage]=useState(0),[error,setError]=useState(""),[loading,setLoading]=useState(true);
 const request=useRef(0);
 const refresh=useCallback(async()=>{const id=++request.current;setLoading(true);setError("");try{let q=db.from(reportsTable).select(reportFields).order("created_at",{ascending:false}).order("id",{ascending:false}).range(page*pageSize,page*pageSize+pageSize);if(filter!=="all")q=q.eq("status",filter);const r=await q;if(id!==request.current)return;if(r.error){setRows([]);setError(reportError(r.error.code));}else setRows(r.data as HeritageReport[]);}catch{if(id===request.current){setRows([]);setError(reportError());}}finally{if(id===request.current)setLoading(false);}},[db,filter,page]);
 const latest=useRef(refresh);
 useEffect(()=>{latest.current=refresh;void refresh();return()=>{request.current++;};},[refresh]);
 return <section className={css.queue}><h1>Signalements du patrimoine</h1><p>Vérifie les propositions à partir d’une édition de référence. Les décisions sont visibles par le lecteur et ne changent pas les textes publiés.</p><div className={css.row}><label>Statut<select disabled={loading} value={filter} onChange={e=>{setFilter(e.target.value as typeof filter);setPage(0);}}><option value="all">Tous</option>{Object.entries(reportStatuses).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label><button disabled={loading} onClick={()=>void refresh()} className={css.secondary}>{t("Actualiser")}</button></div>
 {error&&<p role="alert">{t(error)}</p>}{loading?<p role="status">{t("Chargement…")}</p>:!error&&!rows.length?<p>Aucun signalement dans cette liste.</p>:rows.slice(0,pageSize).map(r=><ReportCard key={r.id} report={r}><ReportHistory db={db} r={r} admin={role==="admin"}/><EvidencePanel db={db} r={r}/><ReviewActions key={r.id+r.status} r={r} db={db} role={role} refresh={()=>latest.current()}/></ReportCard>)}
 <div className={css.row}><button className={css.secondary} disabled={!page||loading} onClick={()=>setPage(p=>p-1)}>{t("Précédent")}</button><span>Page {page+1}</span><button className={css.secondary} disabled={rows.length<=pageSize||loading} onClick={()=>setPage(p=>p+1)}>{t("Suivant")}</button></div></section>;
}
