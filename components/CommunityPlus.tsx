"use client";
import {useEffect,useState,useCallback} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import {Bookmark, Bell, Flag, TrendingUp, RefreshCw, ChevronRight, Heart, MessageCircle} from "lucide-react";
import Link from "./SmartLink";
import styles from "./CommunityHub.module.css";
import css from "./CommunityPlus.module.css";
import {csvField} from "../lib/upgrade";
import {downloadBlob} from "../lib/reading";
import {notificationMatches,latestEventTime,socialText} from "../lib/social";

type Ranked = {id:string;author_id:string;title:string;category:string;author:{display_name:string}|null;likes:number;comments:number;status:string};
type Saved = {story_id:string;collection:string;story:{id:string;title:string;category:string;status:string}|null};
type Event = {event_key:string;kind:string;story_id:string;title:string;occurred_at:string};
type Report = {id:string;story_id:string;comment_id:string|null;reason:string;detail:string;status:string;created_at:string;story:{title:string}|null;comment:{body:string}|null};
type Stat = {story_id:string;title:string;likes:number;comments:number};
type Props={db:SupabaseClient|null;userId:string|null;hasProfile:boolean;open:(id:string)=>void};
const reasons=["Contenu inapproprié","Erreur ou attribution","Harcèlement","Spam","Autre"];
const date=(s:string)=>new Date(s).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"});
function Access({userId,hasProfile}:{userId:string|null;hasProfile:boolean}){
 return <div className={styles.panel}>{!userId?<Link className={styles.primary} href="/#profil">Se connecter</Link>:!hasProfile?<p>Complète ton profil dans l’onglet Profil pour utiliser cet espace.</p>:<p>Connexion au catalogue indisponible.</p>}</div>;
}
function useData<T>(fetcher:()=>Promise<T>,initial:T){
 const [data,setData]=useState<T>(initial),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const [revision,setRevision]=useState(0);
 const refresh=useCallback(()=>setRevision(n=>n+1),[]);
 useEffect(()=>{let active=true;const timer=setTimeout(()=>{setLoading(true);setError("");void fetcher().then(d=>{if(active)setData(d);}).catch(()=>{if(active)setError("Impossible de charger ces données. Vérifie l’installation V2.2 et réessaie.");}).finally(()=>{if(active)setLoading(false);});},0);return()=>{active=false;clearTimeout(timer);};},[fetcher,revision]);
 return {data,loading,error,refresh};
}
function State({loading,error,empty}:{loading:boolean;error:string;empty:string}){
 return <div className={error?styles.error:styles.empty}>{loading?"Chargement…":error||empty}</div>;
}
function Refresh({onClick}:{onClick:()=>void}){return <button className={styles.secondary} onClick={onClick}><RefreshCw size={15}/> Actualiser</button>;}
export function Rankings({db,userId,hasProfile,open,followed}:{followed:string[]}&Props){
 const fetcher=useCallback(async()=>{if(!db)return {ranked:[] as Ranked[],saved:[] as Saved[]};const r=await db.rpc("fayda_ranked");if(r.error)throw r.error;let saved:Saved[]=[];if(userId&&hasProfile){const s=await db.from("fayda_saved").select("story_id,collection,story:fayda_stories(id,title,category,status)").eq("user_id",userId);if(s.error)throw s.error;saved=s.data as unknown as Saved[];}return {ranked:(r.data||[]) as Ranked[],saved};},[db,userId,hasProfile]);
 const {data,loading,error,refresh}=useData(fetcher,{ranked:[],saved:[]});
 const categories=new Set(data.saved.filter(s=>s.story?.status==="published").map(s=>s.story?.category));
 const recommendations=data.ranked.filter(s=>s.author_id!==userId&&!data.saved.some(x=>x.story_id===s.id)&&(followed.includes(s.author_id)||categories.has(s.category))).slice(0,8);
 const row=(s:Ranked,i:number)=><button className={css.rankRow} key={s.id} onClick={()=>open(s.id)}><span className={css.rank}>{i+1}</span><span className={css.rankBody}><strong dir="auto">{s.title}</strong><small>{s.author?.display_name||"Auteur"} · {s.category}</small></span><span className={css.metrics}><span><Heart size={14}/>{s.likes}</span><span><MessageCircle size={14}/>{s.comments}</span></span><ChevronRight size={16}/></button>;
 return <><div className={styles.heading}><h1><TrendingUp size={26}/> Classements</h1><Refresh onClick={refresh}/></div><p className={styles.muted}>Les œuvres les plus appréciées, départagées par le nombre de commentaires puis la date de publication.</p>{!db?<State loading={false} error="" empty="Catalogue non connecté."/>:loading||error||!data.ranked.length?<State loading={loading} error={error} empty="Aucune œuvre publiée."/>:<><section className={styles.panel}><h2>Pour toi</h2>{recommendations.length?recommendations.map(row):<p className={styles.muted}>Suis des auteurs ou enregistre des œuvres pour recevoir des suggestions liées à tes préférences.</p>}</section><section className={styles.panel}><h2>Les plus appréciées</h2>{data.ranked.map(row)}</section></>}</>;
}
export function Collections({db,userId,hasProfile,open}:Props){
 const fetcher=useCallback(async()=>{if(!db||!userId||!hasProfile)return [];const r=await db.from("fayda_saved").select("story_id,collection,story:fayda_stories(id,title,category,status)").eq("user_id",userId).order("created_at",{ascending:false});if(r.error)throw r.error;return (r.data||[]) as unknown as Saved[];},[db,userId,hasProfile]);
 const {data,loading,error,refresh}=useData(fetcher,[]);
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 async function remove(s:Saved){if(!db||!userId)return;setBusy(true);setNotice("");try{const r=await db.from("fayda_saved").delete().eq("user_id",userId).eq("story_id",s.story_id).eq("collection",s.collection).select("story_id");if(r.error||!r.data?.length)throw r.error;refresh();}catch{setNotice("Retrait impossible.");}finally{setBusy(false);}}
 const groups=[...new Set(data.map(x=>x.collection))];
 return <><div className={styles.heading}><h1><Bookmark size={25}/> Mes collections</h1><Refresh onClick={refresh}/></div><p className={styles.muted}>Tes listes de lecture privées, synchronisées avec ton compte.</p>{!db||!userId||!hasProfile?<Access userId={userId} hasProfile={hasProfile}/>:loading||error||!groups.length?<State loading={loading} error={error} empty="Ouvre une œuvre et enregistre-la dans une collection de ton choix."/>:groups.map(g=><section key={g} className={styles.panel}><h2>{g}</h2>{data.filter(s=>s.collection===g).map(s=><div key={s.story_id} className={css.savedRow}><button className={css.open} disabled={s.story?.status!=="published"} onClick={()=>open(s.story_id)}>{s.story?.status==="published"?s.story.title:"Œuvre indisponible"}</button><button disabled={busy} className={styles.secondary} onClick={()=>void remove(s)}>Retirer</button></div>)}</section>)}{notice&&<p role="alert">{notice}</p>}</>;
}
export function Inbox({db,userId,hasProfile,open,onUnread}:Props&{onUnread?:(n:number)=>void}){
 const fetcher=useCallback(async()=>{if(!db||!userId||!hasProfile)return {events:[] as Event[],seen:""};const [r,s]=await Promise.all([db.rpc("fayda_inbox"),db.from("fayda_inbox_seen").select("seen_at").eq("user_id",userId).maybeSingle()]);if(r.error||s.error)throw r.error||s.error;return {events:((r.data||[]) as Event[]).sort((a,b)=>Date.parse(b.occurred_at)-Date.parse(a.occurred_at)),seen:s.data?.seen_at||""};},[db,userId,hasProfile]);
 const {data,loading,error,refresh}=useData(fetcher,{events:[],seen:""});
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[onlyUnread,setOnlyUnread]=useState(false),[group,setGroup]=useState<"all"|"publications"|"interactions"|"editorial">("all"),[query,setQuery]=useState("");
 const unread=(e:Event)=>!data.seen||Date.parse(e.occurred_at)>Date.parse(data.seen);
 const unreadCount=data.events.filter(unread).length;
 useEffect(()=>{if(!loading&&!error&&onUnread)onUnread(unreadCount);},[unreadCount,loading,error,onUnread]);
 useEffect(()=>{if(!userId)return;const update=()=>{if(document.visibilityState==="visible")refresh();};window.addEventListener("focus",update);const t=setInterval(update,60000);return()=>{window.removeEventListener("focus",update);clearInterval(t);};},[userId,refresh]);
 async function mark(){if(!db||!userId||!unreadCount||busy)return;setBusy(true);setNotice("");try{const seen_at=latestEventTime(data.events);const r=data.seen?await db.from("fayda_inbox_seen").update({seen_at}).eq("user_id",userId).lt("seen_at",seen_at).select("user_id"):await db.from("fayda_inbox_seen").insert({user_id:userId,seen_at}).select("user_id");if(r.error)throw r.error;setNotice("Notifications récentes marquées comme lues.");refresh();}catch{setNotice("Impossible de marquer les notifications comme lues. Actualise et réessaie.");refresh();}finally{setBusy(false);}}
 const labels:Record<string,string>={decision:"Décision éditoriale",like:"Nouvelle appréciation",comment:"Nouveau commentaire",followed:"Nouvelle œuvre d’un auteur suivi",chapter:"Nouveau chapitre d’un auteur suivi"};
 const visible=data.events.filter(e=>(!onlyUnread||unread(e))&&notificationMatches(e,group)&&socialText(e.title+" "+(labels[e.kind]||"")).includes(socialText(query)));
 const eventDay=(e:Event)=>new Date(e.occurred_at).toLocaleDateString("fr-FR",{timeZone:"Africa/Dakar",dateStyle:"full"});
 const groups=[...new Set(visible.map(eventDay))];
 return <><div className={styles.heading}><h1><Bell size={25}/> Notifications</h1><Refresh onClick={refresh}/></div>{!db||!userId||!hasProfile?<Access userId={userId} hasProfile={hasProfile}/>:loading||error?<State loading={loading} error={error} empty="Aucune notification pour le moment."/>:<section className={styles.panel}><div className={styles.heading}><strong>{unreadCount} non lue(s)</strong><button className={styles.secondary} disabled={busy||!unreadCount} onClick={()=>void mark()}>Tout marquer comme lu</button></div><div className={styles.filters}><button aria-pressed={!onlyUnread} onClick={()=>setOnlyUnread(false)}>Toutes</button><button aria-pressed={onlyUnread} onClick={()=>setOnlyUnread(true)}>Non lues</button></div><div className={styles.filters}>{([["all","Tout type"],["publications","Publications"],["interactions","Interactions"],["editorial","Éditorial"]] as const).map(([id,label])=><button key={id} aria-pressed={group===id} className={group===id?styles.selected:""} onClick={()=>setGroup(id)}>{label}</button>)}</div><label>Rechercher une notification<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Titre ou type de notification"/></label>{!visible.length?<p className={styles.muted}>Aucune notification correspondant à ce filtre.</p>:groups.map(day=><section key={day}><h3 className={css.eventDay}>{day}</h3>{visible.filter(e=>eventDay(e)===day).map(e=><button key={e.event_key} className={css.event} onClick={()=>open(e.story_id)}><span className={unread(e)?css.dot:css.dotRead}/><span><strong>{labels[e.kind]||"Activité"}</strong><span dir="auto">{e.title}</span><small>{new Date(e.occurred_at).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit",timeZone:"Africa/Dakar"})}{unread(e)?" · Non lue":""}</small></span><ChevronRight size={16}/></button>)}</section>)}<p className={styles.muted}>100 événements récents maximum. Actualisation lorsque l’application est ouverte ; pas de notifications push.</p></section>}{notice&&<p role="status">{notice}</p>}</>;
}
export function AuthorStats({db,userId,hasProfile,open}:Props){
 const fetcher=useCallback(async()=>{if(!db||!userId||!hasProfile)return [];const r=await db.rpc("fayda_author_stats");if(r.error)throw r.error;return (r.data||[]) as Stat[];},[db,userId,hasProfile]);
 const {data,loading,error,refresh}=useData(fetcher,[]);
 const [sort,setSort]=useState("recent");const ordered=[...data].sort((a,b)=>sort==="likes"?Number(b.likes)-Number(a.likes):sort==="comments"?Number(b.comments)-Number(a.comments):0);
 return <><div className={styles.heading}><h1>Mes statistiques</h1><Refresh onClick={refresh}/></div>{!db||!userId||!hasProfile?<Access userId={userId} hasProfile={hasProfile}/>:loading||error||!data.length?<State loading={loading} error={error} empty="Publie une œuvre pour consulter ses statistiques."/>:<><div className={css.stats}>{[["Œuvres affichées",data.length],["Appréciations",data.reduce((n,s)=>n+Number(s.likes),0)],["Commentaires",data.reduce((n,s)=>n+Number(s.comments),0)]].map(([label,value])=><div key={label}><strong>{value}</strong><small>{label}</small></div>)}</div><section className={styles.panel}><div className={styles.actions}><label>Trier<select value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">Récentes</option><option value="likes">Appréciations</option><option value="comments">Commentaires</option></select></label><button className={styles.secondary} onClick={()=>downloadBlob(new Blob(["\ufeff"+[["Titre","Appréciations","Commentaires"],...ordered.map(x=>[x.title,x.likes,x.comments])].map(row=>row.map(csvField).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"}),"fayda-statistiques.csv")}>Exporter CSV</button></div>{ordered.map(s=><div key={s.story_id} className={css.savedRow}><button className={css.open} onClick={()=>open(s.story_id)}>{s.title}</button><span>{s.likes} appréciation(s) · {s.comments} commentaire(s)</span></div>)}</section><p className={styles.muted}>Comptages des 100 dernières œuvres publiées, sans estimation de vues.</p></>}</>;
}
export function ChapterStats({db,userId,hasProfile}:Props){
 type Row={story_id:string;story_title:string;chapter_number:number;chapter_title:string;comments:number};
 const fetcher=useCallback(async()=>{if(!db||!userId||!hasProfile)return [];const r=await db.rpc("fayda_chapter_stats");if(r.error)throw r.error;return (r.data||[]) as Row[];},[db,userId,hasProfile]);
 const {data,loading,error,refresh}=useData(fetcher,[]);
 if(!userId||!hasProfile)return null;
 const grouped=[...new Map(data.map(r=>[r.story_id,r.story_title]))];
 return <section className={styles.panel}><div className={styles.heading}><h2>Interactions par chapitre</h2><Refresh onClick={refresh}/></div><p className={styles.muted}>Nombre de commentaires de l’édition publiée actuelle. Aucun nombre de lectures n’est estimé.</p>{loading||error||!data.length?<State loading={loading} error={error} empty="Aucun chapitre publié."/>:grouped.map(([id,title])=><details key={id} className={styles.releaseItem}><summary dir="auto">{title} · {data.filter(r=>r.story_id===id).length} chapitre(s)</summary>{data.filter(r=>r.story_id===id).map(r=><div key={r.chapter_number} className={css.savedRow}><span dir="auto">{r.chapter_number}. {r.chapter_title}</span><small>{r.comments} commentaire(s)</small></div>)}</details>)}</section>;
}
export function ReaderTools({db,userId,hasProfile,storyId}:{db:SupabaseClient|null;userId:string|null;hasProfile:boolean;storyId:string}){
 const [collection,setCollection]=useState("À lire"),[report,setReport]=useState(false),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 const fetcher=useCallback(async()=>{if(!db||!userId||!hasProfile)return [];const r=await db.from("fayda_saved").select("collection").eq("user_id",userId).eq("story_id",storyId);if(r.error)throw r.error;return (r.data||[]).map(x=>String(x.collection));},[db,userId,hasProfile,storyId]);
 const {data,loading,error,refresh}=useData(fetcher,[]);
 async function save(e:React.FormEvent){e.preventDefault();if(!db||!userId||!hasProfile||!collection.trim())return;setBusy(true);setNotice("");try{const r=await db.from("fayda_saved").insert({user_id:userId,story_id:storyId,collection:collection.trim()});if(r.error)throw r.error;setNotice("Œuvre enregistrée dans ta collection.");refresh();}catch{setNotice("Enregistrement refusé : vérifie que l’œuvre n’est pas déjà dans cette collection.");}finally{setBusy(false);}}
 if(!db||!userId||!hasProfile)return <p className={styles.muted}>Connecte-toi et complète ton profil pour enregistrer ou signaler cette œuvre.</p>;
 return <div className={css.readerTools}><form className={css.saveForm} onSubmit={save}><label>Collection<input value={collection} onChange={e=>setCollection(e.target.value)} maxLength={80} required list="fayda-collection" /></label><datalist id="fayda-collection"><option value="À lire"/><option value="Favoris"/><option value="À méditer"/></datalist><button disabled={busy||loading||data.includes(collection.trim())} className={styles.secondary}><Bookmark size={17}/> {data.includes(collection.trim())?"Enregistré":"Enregistrer"}</button></form>{error&&<p role="alert">{error}</p>}{data.length>0&&<p className={styles.muted}>Dans : {data.join(", ")}</p>}{notice&&<p role="status">{notice}</p>}<button className={styles.back} onClick={()=>setReport(!report)}><Flag size={15}/> Signaler cette œuvre</button>{report&&<ReportForm db={db} userId={userId} storyId={storyId}/>}</div>;
}
export function ReportForm({db,userId,storyId,commentId}:{db:SupabaseClient;userId:string;storyId:string;commentId?:string}){
 const [reason,setReason]=useState(reasons[0]),[detail,setDetail]=useState(""),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[sent,setSent]=useState(false);
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setStatus("");try{const r=await db.from("fayda_reports").insert({reporter_id:userId,story_id:storyId,comment_id:commentId||null,reason,detail:detail.trim()});if(r.error)throw r.error;setSent(true);setStatus("Signalement transmis à la modération.");}catch{setStatus("Signalement non transmis. Il est possible qu’il existe déjà.");}finally{setBusy(false);}}
 return <form className={css.reportForm} onSubmit={submit}><label>Motif<select value={reason} onChange={e=>setReason(e.target.value)}>{reasons.map(r=><option key={r}>{r}</option>)}</select></label><label>Précisions (facultatif)<textarea rows={3} maxLength={1000} value={detail} onChange={e=>setDetail(e.target.value)}/></label><button className={styles.secondary} disabled={busy||sent}>Transmettre le signalement</button>{status&&<p role="status">{status}</p>}</form>;
}
export function CommentReport({db,userId,storyId,commentId}:{db:SupabaseClient;userId:string;storyId:string;commentId:string}){
 const [open,setOpen]=useState(false);
 return <><button className={styles.back} onClick={()=>setOpen(!open)}><Flag size={14}/> Signaler</button>{open&&<ReportForm db={db} userId={userId} storyId={storyId} commentId={commentId}/>}</>;
}
export function ReportQueue({db,userId,hasProfile,open}:Props){
 const fetcher=useCallback(async()=>{if(!db||!userId)return [];const r=await db.from("fayda_reports").select("id,story_id,comment_id,reason,detail,status,created_at,story:fayda_stories(title),comment:fayda_comments(body)").eq("status","open").order("created_at",{ascending:true}).limit(100);if(r.error)throw r.error;return (r.data||[]) as unknown as Report[];},[db,userId]);
 const {data,loading,error,refresh}=useData(fetcher,[]);
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 async function resolve(id:string){if(!db||!confirm("Marquer ce signalement comme traité ? Cela ne retire pas automatiquement le contenu."))return;setBusy(true);try{const r=await db.from("fayda_reports").update({status:"resolved"}).eq("id",id).select("id");if(r.error||!r.data?.length)throw r.error;setNotice("Signalement traité.");refresh();}catch{setNotice("Impossible de traiter le signalement.");}finally{setBusy(false);}}
 return <section className={styles.panel}><div className={styles.heading}><h2>Signalements à examiner</h2><Refresh onClick={refresh}/></div>{!db||!userId?<Access userId={userId} hasProfile={hasProfile}/>:loading||error||!data.length?<State loading={loading} error={error} empty="Aucun signalement en attente."/>:data.map(r=><article key={r.id} className={css.reportItem}><strong>{r.reason} · {r.comment_id?"Commentaire":"Œuvre"}</strong><p>{r.story?.title||"Œuvre indisponible"}</p>{r.comment_id&&<blockquote className={css.reportQuote}>{r.comment?.body||"Commentaire indisponible"}</blockquote>}<p dir="auto">{r.detail}</p><small>{date(r.created_at)}</small><div className={styles.actions}><button className={styles.secondary} onClick={()=>open(r.story_id)}>Examiner l’œuvre</button><button disabled={busy} className={styles.primary} onClick={()=>void resolve(r.id)}>Marquer traité</button></div></article>)}{notice&&<p role="status">{notice}</p>}</section>;
}
