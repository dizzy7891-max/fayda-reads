"use client";
import {useEffect,useCallback,useState,useRef} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import Link from "./SmartLink";
import {eventsTable,eventLabels,type EventRow} from "./HeritageReportFollowup";
import {useReportCopy} from "./ReportCopy";
import css from "./HeritageReports.module.css";
type Notice=Pick<EventRow,"id"|"report_id"|"kind"|"occurred_at"|"read_at">&{fayda_heritage_reports_v132:{target_title:string;reporter_id:string}};
export default function HeritageNotifications({db,userId}:{db:SupabaseClient;userId:string}){
 const {t,locale,tr}=useReportCopy();
 const [rows,setRows]=useState<Notice[]>([]),[busy,setBusy]=useState(true),[error,setError]=useState(""),[page,setPage]=useState(0);
 const request=useRef(0),marking=useRef(false);
 const load=useCallback(async()=>{const id=++request.current;setBusy(true);setError("");try{const r=await db.from(eventsTable).select("id,report_id,kind,occurred_at,read_at,fayda_heritage_reports_v132!inner(target_title,reporter_id)").eq("fayda_heritage_reports_v132.reporter_id",userId).neq("kind","submitted").order("occurred_at",{ascending:false}).order("id",{ascending:false}).range(page*25,page*25+25);if(id!==request.current)return;if(r.error)throw r.error;setRows(r.data as unknown as Notice[]);}catch{if(id===request.current){setError("Suivi des signalements indisponible.");setRows([]);}}finally{if(id===request.current)setBusy(false);}},[db,userId,page]);
 useEffect(()=>{void load();return()=>{request.current++;};},[load]);
 const unread=rows.slice(0,25).filter(r=>!r.read_at);
 async function mark(){if(marking.current||!unread.length)return;marking.current=true;setBusy(true);setError("");try{const res=await db.from(eventsTable).update({read_at:new Date().toISOString()}).in("id",unread.map(r=>r.id)).is("read_at",null);if(res.error)throw res.error;await load();}catch{setError("Impossible de marquer les notifications comme lues.");}finally{marking.current=false;setBusy(false);}}
 return <section className={css.card}><div className={css.row}><h2>{t("Suivi des signalements")}</h2>{unread.length>0&&<span className={css.badge}>{tr(`${unread.length} non lue(s) sur cette page`,`${unread.length} unread on this page`,`${unread.length} غير مقروءة في هذه الصفحة`)}</span>}</div>{busy&&<p role="status">{t("Chargement…")}</p>}{error&&<p role="alert">{t(error)}</p>}{!busy&&!error&&!rows.length&&<p>{t("Aucune nouvelle décision ou note éditoriale.")}</p>}{rows.slice(0,25).map(n=><div className={css.event} key={n.id}><strong>{t(eventLabels[n.kind])}{!n.read_at?" · "+t("Nouveau"):""}</strong><p dir="auto">{n.fayda_heritage_reports_v132.target_title}</p><small>{new Date(n.occurred_at).toLocaleString(locale)}</small><Link href={"/signalements?rapport="+n.report_id}>{t("Consulter le signalement")}</Link></div>)}<div className={css.row}><button className={css.secondary} disabled={busy} onClick={()=>void load()}>{t("Actualiser")}</button>{unread.length>0&&<button className={css.secondary} disabled={busy} onClick={()=>void mark()}>{t("Marquer cette page comme lue")}</button>}{page>0&&<button className={css.secondary} disabled={busy} onClick={()=>setPage(p=>p-1)}>{t("Précédent")}</button>}{rows.length>25&&<button className={css.secondary} disabled={busy} onClick={()=>setPage(p=>p+1)}>{t("Suivant")}</button>}</div></section>;
}
