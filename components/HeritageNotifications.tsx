"use client";
import {useEffect,useCallback,useState} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import Link from "./SmartLink";
import {eventsTable,eventLabels,type EventRow} from "./HeritageReportFollowup";
import css from "./HeritageReports.module.css";
type Notice=EventRow&{fayda_heritage_reports_v132:{target_title:string;reporter_id:string}};
export default function HeritageNotifications({db,userId}:{db:SupabaseClient;userId:string}){
 const [rows,setRows]=useState<Notice[]>([]),[busy,setBusy]=useState(true),[error,setError]=useState(""),[page,setPage]=useState(0);
 const load=useCallback(async()=>{setBusy(true);setError("");try{const r=await db.from(eventsTable).select("id,report_id,kind,note,source_reference,occurred_at,read_at,fayda_heritage_reports_v132!inner(target_title,reporter_id)").eq("fayda_heritage_reports_v132.reporter_id",userId).neq("kind","submitted").order("occurred_at",{ascending:false}).order("id",{ascending:false}).range(page*25,page*25+25);if(r.error)throw r.error;setRows(r.data as unknown as Notice[]);}catch{setError("Suivi des signalements indisponible.");setRows([]);}finally{setBusy(false);}},[db,userId,page]);
 useEffect(()=>{void load();},[load]);
 const unread=rows.slice(0,25).filter(r=>!r.read_at);
 async function mark(){setBusy(true);setError("");try{const res=await db.from(eventsTable).update({read_at:new Date().toISOString()}).in("id",unread.map(r=>r.id)).is("read_at",null);if(res.error)throw res.error;await load();}catch{setError("Impossible de marquer les notifications comme lues.");}finally{setBusy(false);}}
 return <section className={css.card}><div className={css.row}><h2>Suivi des signalements</h2>{unread.length>0&&<span className={css.badge}>{unread.length} non lue(s) sur cette page</span>}</div>{busy&&<p role="status">Chargement…</p>}{error&&<p role="alert">{error}</p>}{!busy&&!error&&!rows.length&&<p>Aucune nouvelle décision ou note éditoriale.</p>}{rows.slice(0,25).map(n=><div className={css.event} key={n.id}><strong>{eventLabels[n.kind]}{!n.read_at?" · Nouveau":""}</strong><p dir="auto">{n.fayda_heritage_reports_v132.target_title}</p><small>{new Date(n.occurred_at).toLocaleString("fr-FR")}</small><Link href={"/signalements?rapport="+n.report_id}>Consulter le signalement</Link></div>)}<div className={css.row}><button className={css.secondary} disabled={busy} onClick={()=>void load()}>Actualiser</button>{unread.length>0&&<button className={css.secondary} disabled={busy} onClick={()=>void mark()}>Marquer cette page comme lue</button>}{page>0&&<button className={css.secondary} disabled={busy} onClick={()=>setPage(p=>p-1)}>Précédent</button>}{rows.length>25&&<button className={css.secondary} disabled={busy} onClick={()=>setPage(p=>p+1)}>Suivant</button>}</div></section>;
}
