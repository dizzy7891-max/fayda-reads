"use client";
import {useState} from "react";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {release,checklist,assess,type Finding} from "../lib/launch";
import {supabaseConfig} from "../lib/supabase-config";
import styles from "./AdminConsole.module.css";
export default function LaunchReadiness({db,userId}:{db:SupabaseClient;userId:string}){
 const key="fayda-launch-"+release+"-"+userId;
 const [checked,setChecked]=useState<string[]>(()=>{try{const value=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(value)?value.filter(v=>checklist.some(([id])=>id===v)):[];}catch{return [];}});
 const [saved,setSaved]=useState(true),[findings,setFindings]=useState<Finding[]>([]),[running,setRunning]=useState(false),[date,setDate]=useState("");
 function toggle(id:string){const next=checked.includes(id)?checked.filter(v=>v!==id):[...checked,id];setChecked(next);try{localStorage.setItem(key,JSON.stringify(next));setSaved(true);}catch{setSaved(false);}}
 async function run(){
  if(!supabaseConfig)return;
  setRunning(true);setFindings([]);setDate("");
  try{
   // Explicit read-only checks; this guest client never inherits staff credentials.
   const guest=createClient(supabaseConfig.url,supabaseConfig.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"fayda-launch-probe"}});
   const [role,aal,archive,heritage,stories,profiles,corpus,drafts,staff,sync,reports,sources,proposals,syncOwn,reportsOwn]=await Promise.all([
    db.rpc("fayda_editorial_role"),db.auth.mfa.getAuthenticatorAssuranceLevel(),
    guest.from("works").select("id").limit(1),
    guest.from("fayda_heritage").select("id").limit(1),
    guest.from("fayda_stories").select("id").eq("status","published").limit(1),
    guest.from("fayda_profiles").select("id").limit(1),
    guest.from("fayda_corpus").select("id").limit(1),
    guest.from("fayda_stories").select("id").neq("status","published").limit(1),
    db.from("fayda_staff").select("user_id").limit(1),guest.from("fayda_reader_sync").select("user_id").limit(1),guest.from("fayda_story_reports").select("id").limit(1),guest.from("fayda_bibliographic_sources").select("id").limit(1),guest.from("fayda_translation_proposals").select("id").limit(1),db.from("fayda_reader_sync").select("revision").eq("user_id",userId).limit(1),db.from("fayda_story_reports").select("id").limit(1)
   ]);
   setFindings([
    {label:"Rôle de la session",level:!role.error&&role.data==="admin"?"ok":"block",detail:!role.error&&role.data==="admin"?"Rôle administrateur confirmé.":"Rôle administrateur non confirmé."},
    {label:"Double authentification",level:!aal.error&&aal.data?.currentLevel==="aal2"?"ok":"block",detail:!aal.error&&aal.data?.currentLevel==="aal2"?"Session au niveau aal2. Vérifier également les règles en base.":"Session aal2 non confirmée."},
    assess("Archives publiques",archive),assess("Patrimoine publié",heritage),assess("Publications communautaires",stories),assess("Profils publics",profiles),assess("Corpus privé : invité",corpus,true),assess("Brouillons : invité",drafts,true),assess("Équipe : session administrateur",staff),assess("Sauvegardes privées : invité",sync,true),assess("Signalements privés : invité",reports,true),assess("Sources privées : invité",sources,true),assess("Propositions privées : invité",proposals,true),assess("Sauvegarde du compte : schéma",syncOwn),assess("Signalements : schéma",reportsOwn)
   ]);
  }catch{setFindings([{label:"Contrôle technique",level:"block",detail:"Contrôle interrompu. Réessayer sur une connexion stable."}]);}
  finally{setDate(new Date().toISOString());setRunning(false);}
 }
 function download(){
  const blob=new Blob([JSON.stringify({version:release,checkedAt:date||null,findings,manual:checklist.map(([id,label])=>({label,confirmed:checked.includes(id)}))},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="fayda-rapport-lancement.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const blocking=findings.filter(f=>f.level==="block").length;
 return <><div className={styles.heading}><h1>Préparation au lancement</h1><span className={styles.badge}>V{release}</span></div>
 <div className={styles.stats}><div><span>Vérifications manuelles</span><strong>{checked.length}/{checklist.length}</strong></div><div><span>Contrôles bloquants</span><strong>{findings.length?blocking:"—"}</strong></div><div><span>À vérifier</span><strong>{findings.length?findings.filter(f=>f.level==="review").length:"—"}</strong></div></div>
 <section className={styles.panel}><h2>Contrôles techniques en lecture seule</h2><p>Ces sondes ne modifient aucune donnée. Elles ne constituent pas un audit de sécurité complet, ni une autorisation de mise en production.</p><button className={styles.primary} disabled={running||!supabaseConfig} onClick={()=>void run()}>{running?"Contrôles en cours…":"Lancer les contrôles"}</button>{date&&<p role="status">Dernier contrôle : {new Date(date).toLocaleString("fr-FR")}</p>}{findings.map(f=><div key={f.label} className={styles.row}><strong>{f.label}</strong><span>{f.detail}</span><span className={f.level==="block"?styles.error:styles.badge}>{f.level==="ok"?"OK":f.level==="review"?"À vérifier":"Bloquant"}</span></div>)}</section>
 <section className={styles.panel}><h2>Checklist de lancement</h2><p>Confirme uniquement les tests réellement effectués. Les cases sont conservées sur cet appareil, pour ce compte et cette version.</p><progress value={checked.length} max={checklist.length}/>{checklist.map(([id,label])=><label key={id} style={{flexDirection:"row",alignItems:"center",gap:12}}><input style={{width:20,height:20,flexShrink:0}} type="checkbox" checked={checked.includes(id)} onChange={()=>toggle(id)}/>{label}</label>)}{!saved&&<p role="alert">Impossible de sauvegarder sur cet appareil.</p>}<button className={styles.secondary} onClick={download} disabled={running}>Exporter le rapport JSON</button></section></>;
}
