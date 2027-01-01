"use client";
import {useEffect,useState} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import {ReportHistory,EvidencePanel} from "./HeritageReportFollowup";
import Link from "./SmartLink";
import {ReportCard} from "./HeritageReportQueue";
import {reportFields,reportsTable,reportError,type HeritageReport} from "../lib/heritage-reports";
import css from "./HeritageReports.module.css";
export default function MyHeritageReports(){
 const [rows,setRows]=useState<HeritageReport[]>([]),[login,setLogin]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(""),[page,setPage]=useState(0),[attempt,setAttempt]=useState(0);
 const [dbClient,setDbClient]=useState<SupabaseClient|null>(null),[target,setTarget]=useState<string|null>(null);
 useEffect(()=>{let active=true;void(async()=>{setLoading(true);setError("");setLogin(false);setRows([]);try{const {getSupabase}=await import("../lib/supabase");const db=getSupabase();const {data}=await db.auth.getUser();if(!active)return;if(!data.user||data.user.is_anonymous){setLogin(true);return;}setDbClient(db);const value=new URLSearchParams(window.location.search).get("rapport");const id=value&&/^[0-9a-f-]{36}$/i.test(value)?value:null;setTarget(id);let q=db.from(reportsTable).select(reportFields).eq("reporter_id",data.user.id);if(id)q=q.eq("id",id);const r=await q.order("created_at",{ascending:false}).order("id",{ascending:false}).range(page*25,page*25+25);if(!active)return;if(r.error)setError(reportError(r.error.code));else setRows(r.data as HeritageReport[]);}catch{if(active)setError(reportError());}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[page,attempt]);
 return <main className={css.root}><Link href="/#profil">← Mon profil</Link><h1>Mes signalements</h1><p>Retrouve les décisions de l’équipe éditoriale concernant les erreurs que tu as signalées.</p>{loading?<p role="status">Chargement…</p>:login?<p><Link href="/#profil">Connecte-toi</Link> pour suivre tes signalements.</p>:<>{error?<p role="alert">{error}</p>:!rows.length?<p>Aucun signalement pour le moment.</p>:rows.slice(0,25).map(r=><ReportCard key={r.id} report={r}>{dbClient&&<><ReportHistory db={dbClient} r={r}/><EvidencePanel db={dbClient} r={r} canAttach/></>}</ReportCard>)}<div className={css.row}>{target&&<button className={css.secondary} onClick={()=>{history.replaceState(null,"","/signalements");setPage(0);setAttempt(n=>n+1);}}>Tous mes signalements</button>}<button className={css.secondary} onClick={()=>setAttempt(n=>n+1)}>Actualiser</button><button className={css.secondary} disabled={!page} onClick={()=>setPage(p=>p-1)}>Précédent</button><button className={css.secondary} disabled={rows.length<=25} onClick={()=>setPage(p=>p+1)}>Suivant</button></div></>}</main>;
}
