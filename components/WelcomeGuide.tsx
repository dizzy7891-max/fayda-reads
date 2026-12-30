"use client";
import {useEffect,useState} from "react";
import {BookOpen,Share2,Feather} from "lucide-react";
import {cleanInterests,interestKey,interestOptions,type Interests} from "../lib/upgrade";
import {readLocal,writeLocal,cleanPrefs,storageKeys} from "../lib/reading";
import styles from "./CommunityHub.module.css";
export default function WelcomeGuide({userId,onChange,authors,write}:{userId:string|null;onChange:(topics:string[])=>void;authors:()=>void;write:()=>void}){
 const [prefs,setPrefs]=useState<Interests|null>(null),[expanded,setExpanded]=useState(false),[goal,setGoal]=useState(5),[notice,setNotice]=useState("");
 useEffect(()=>{const t=setTimeout(()=>{const p=cleanInterests(readLocal(interestKey(userId),null));setPrefs(p);setExpanded(!p.done);setGoal(cleanPrefs(readLocal(storageKeys.prefs,null)).goal);onChange(p.topics);},0);return()=>clearTimeout(t);},[userId,onChange]);
 if(!prefs)return null;
 function save(){if(!prefs)return;const p={...prefs,done:true};const ok=writeLocal(interestKey(userId),p);const g=writeLocal(storageKeys.prefs,{...cleanPrefs(readLocal(storageKeys.prefs,null)),goal});if(!ok||!g){setNotice("Les préférences ne peuvent pas être enregistrées sur cet appareil.");return;}setPrefs(p);onChange(p.topics);setExpanded(false);setNotice("Préférences enregistrées sur cet appareil.");}
 async function invite(){try{const url=location.origin+"/communaute";if(navigator.share)await navigator.share({title:"FayḍaReads",text:"Découvre les écrits des condisciples.",url});else{await navigator.clipboard.writeText(url);setNotice("Lien d’invitation copié.");}}catch{setNotice("Tu peux partager directement l’adresse de FayḍaReads.");}}
 return <section className={styles.panel}><div className={styles.heading}><h2><BookOpen size={19}/> {prefs.done?"Mes préférences de lecture":"Bienvenue dans la communauté"}</h2><button className={styles.secondary} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?"Réduire":"Configurer"}</button></div>
 {expanded&&<><p>Choisis tes thèmes pour personnaliser les suggestions. Tu peux continuer sans sélection.</p><div className={styles.filters}>{interestOptions.map(t=><button key={t} aria-pressed={prefs.topics.includes(t)} className={prefs.topics.includes(t)?styles.selected:""} onClick={()=>setPrefs({...prefs,topics:prefs.topics.includes(t)?prefs.topics.filter(x=>x!==t):[...prefs.topics,t]})}>{t}</button>)}</div><label>Objectif quotidien de lecture<select value={goal} onChange={e=>setGoal(+e.target.value)}>{[...new Set([3,5,10,15,20,goal])].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n} passages</option>)}</select></label><button className={styles.primary} onClick={save}>Enregistrer mes préférences</button><p className={styles.muted}>Préférences locales, modifiables à tout moment.</p></>}
 <div className={styles.actions}><button className={styles.secondary} onClick={authors}>Découvrir les auteurs</button><button className={styles.secondary} onClick={write}><Feather size={16}/> Première œuvre</button><button className={styles.secondary} onClick={()=>void invite()}><Share2 size={16}/> Inviter</button></div>{notice&&<p role="status">{notice}</p>}</section>;
}
