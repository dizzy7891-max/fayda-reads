"use client";
import {useEffect,useState,useRef} from "react";
import {useSearchParams} from "next/navigation";
import type {SupabaseClient} from "@supabase/supabase-js";
import {ReportHistory,EvidencePanel} from "./HeritageReportFollowup";
import Link from "./SmartLink";
import {ReportCard} from "./HeritageReportQueue";
import {reportFields,reportsTable,type HeritageReport} from "../lib/heritage-reports";
import {useReportLanguage} from "./useReportLanguage";
import css from "./HeritageReports.module.css";
function ReportList({db,userId,target}:{db:SupabaseClient;userId:string;target:string|null}){
 const {tr}=useReportLanguage();
 const [rows,setRows]=useState<HeritageReport[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(false),[page,setPage]=useState(0),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let active=true;const controller=new AbortController();void(async()=>{setLoading(true);setError(false);setRows([]);try{
 let q=db.from(reportsTable).select(reportFields).eq("reporter_id",userId);if(target)q=q.eq("id",target);
 const r=await q.order("created_at",{ascending:false}).order("id",{ascending:false}).range(page*25,page*25+25).abortSignal(controller.signal);
 if(!active)return;if(r.error)setError(true);else setRows(r.data as HeritageReport[]);
 }catch{if(active)setError(true);}finally{if(active)setLoading(false);}})();return()=>{active=false;controller.abort();};},[db,userId,target,page,attempt]);
 return <>{loading?<p role="status">{tr("Chargement…","Loading…","جارٍ التحميل…")}</p>:error?<p role="alert">{tr("Impossible de charger les signalements. Vérifie la connexion et les autorisations.","Unable to load reports. Check your connection and permissions.","تعذّر تحميل البلاغات. تحقّق من الاتصال والصلاحيات.")}</p>:!rows.length?<p>{target?tr("Ce signalement est introuvable ou inaccessible.","This report is unavailable.","هذا البلاغ غير موجود أو لا يمكنك الوصول إليه."):tr("Aucun signalement pour le moment.","No reports yet.","لا توجد بلاغات حتى الآن.")}</p>:rows.slice(0,25).map(r=><ReportCard key={r.id} report={r}><ReportHistory db={db} r={r}/><EvidencePanel db={db} r={r} canAttach/></ReportCard>)}
 <div className={css.row}>{target&&<Link href="/signalements" className={css.secondary}>{tr("Tous mes signalements","All my reports","جميع بلاغاتي")}</Link>}<button className={css.secondary} disabled={loading} onClick={()=>setAttempt(n=>n+1)}>{tr("Actualiser","Refresh","تحديث")}</button>{!target&&<><button className={css.secondary} disabled={loading||!page} onClick={()=>setPage(p=>p-1)}>{tr("Précédent","Previous","السابق")}</button><button className={css.secondary} disabled={loading||rows.length<=25} onClick={()=>setPage(p=>p+1)}>{tr("Suivant","Next","التالي")}</button></>}</div></>;
}
export default function MyHeritageReports(){
 const {tr}=useReportLanguage(),params=useSearchParams();const value=params.get("rapport");
 const target=value&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)?value:null;
 const [db,setDb]=useState<SupabaseClient|null>(null),[identity,setIdentity]=useState<string|null|undefined>(undefined),[verified,setVerified]=useState<string|null>(null),[error,setError]=useState(false);
 const identityRef=useRef<string|null|undefined>(undefined);
 useEffect(()=>{let alive=true;let off:(()=>void)|undefined;void import("../lib/supabase").then(({getSupabase})=>{
 if(!alive)return;const client=getSupabase();setDb(client);
 const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{if(!alive)return;const id=session?.user&&!session.user.is_anonymous?session.user.id:null;if(identityRef.current===id)return;identityRef.current=id;setVerified(null);setError(false);setIdentity(id);});off=()=>subscription.unsubscribe();
 }).catch(()=>{if(alive)setError(true);});return()=>{alive=false;off?.();};},[]);
 useEffect(()=>{if(!db||!identity)return;let active=true;void db.auth.getUser().then(({data,error})=>{if(!active||identityRef.current!==identity)return;if(error||data.user?.id!==identity||data.user.is_anonymous){setError(true);return;}setVerified(identity);}).catch(()=>{if(active&&identityRef.current===identity)setError(true);});return()=>{active=false;};},[db,identity]);
 return <main className={css.root}><Link href="/#profil">{tr("← Mon profil","← My profile","العودة إلى ملفي الشخصي")}</Link><h1>{tr("Mes signalements","My reports","بلاغاتي")}</h1><p>{tr("Retrouve les décisions de l’équipe éditoriale concernant les erreurs que tu as signalées.","Follow editorial decisions on errors you reported.","تابع قرارات فريق التحرير بشأن الأخطاء التي أبلغت عنها.")}</p>
 {error?<p role="alert">{tr("Compte ou connexion non vérifié. Recharge cette page.","Account or connection not verified. Reload this page.","تعذّر التحقق من الحساب أو الاتصال. أعد تحميل الصفحة.")}</p>:identity===null?<p><Link href="/#profil">{tr("Connecte-toi","Sign in","سجّل الدخول")}</Link> {tr("pour suivre tes signalements.","to follow your reports.","لمتابعة بلاغاتك.")}</p>:!db||!verified||verified!==identity?<p role="status">{tr("Chargement…","Loading…","جارٍ التحميل…")}</p>:<ReportList key={verified+":"+target} db={db} userId={verified} target={target}/>}</main>;
}
