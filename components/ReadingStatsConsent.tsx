"use client";
import {useState} from "react";
import {consentLocal,saveConsentLocal} from "../lib/discovery-v10";
import css from "./FaydaHome.module.css";
export default function ReadingStatsConsent({userId}:{userId:string}){
 const [enabled,setEnabled]=useState(()=>consentLocal(userId)),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 async function change(v:boolean){setBusy(true);setMessage("");try{const {getSupabase}=await import("../lib/supabase");const db=getSupabase();const {data:{user}}=await db.auth.getUser();if(user?.id!==userId)throw Error();const r=await db.rpc("fayda_consent_v10",{enabled:v});if(r.error||r.data!==v)throw Error();saveConsentLocal(userId,v);setEnabled(v);setMessage(v?"Participation activée sur cet appareil.":"Participation désactivée et contributions supprimées.");}catch{if(!v){saveConsentLocal(userId,false);setEnabled(false);}setMessage("Impossible de confirmer la modification sur le serveur. Réessaie.");}finally{setBusy(false);}}
 return <section className={css.panel}><h2>Lectures populaires</h2><label className={css.check}><input type="checkbox" checked={enabled} disabled={busy} onChange={e=>void change(e.target.checked)}/> Participer au classement</label><p className={css.muted}>Facultatif. Un texte du patrimoine marqué lu compte au maximum une fois par compte et par jour. L’identifiant du compte, du texte et la date sont conservés côté serveur pour le dédoublonnage ; aucun vers, note ou favori n’est envoyé. Les résultats sont agrégés sur 30 jours. Tu peux retirer ta participation.</p>{message&&<p role="status">{message}</p>}</section>;
}
