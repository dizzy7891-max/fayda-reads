"use client";
import {useEffect,useState} from "react";
import styles from "./CommunityHub.module.css";
import {readLocal,writeLocal} from "../lib/reading";
const key=(id:string)=>"fayda_v311_alerts:"+id;
const seenKey=(id:string)=>"fayda_v311_alert_last:"+id;
export async function showDeviceAlert(id:string,latest:string){
 try{
  if(!readLocal(key(id),false)||typeof Notification==="undefined"||Notification.permission!=="granted"||!("serviceWorker" in navigator))return;
  const seen=readLocal(seenKey(id),"");if(seen&&Date.parse(latest)<=Date.parse(seen))return;
  const registration=await navigator.serviceWorker.getRegistration();if(!registration?.active||!readLocal(key(id),false))return;
  if(!writeLocal(seenKey(id),latest))return;
  await registration.showNotification("FaydaReads",{body:"Tu as une nouvelle activité à consulter.",icon:"/icons/icon-192.png",tag:"fayda-activity",data:{target:"/communaute?onglet=inbox"}});
 }catch{/* permission or platform unavailable: in-app inbox still functions */}
}
export default function DeviceAlerts({userId}:{userId:string}){
 const [enabled,setEnabled]=useState(false),[notice,setNotice]=useState("");
 useEffect(()=>{const t=setTimeout(()=>setEnabled(readLocal(key(userId),false)),0);return()=>clearTimeout(t);},[userId]);
 async function toggle(){
  if(enabled){writeLocal(key(userId),false);setEnabled(false);setNotice("Alertes désactivées pour ce compte sur cet appareil.");return;}
  if(typeof Notification==="undefined"||!("serviceWorker" in navigator)){setNotice("Ce navigateur ne permet pas les alertes système.");return;}
  try{if(await Notification.requestPermission()!=="granted"){setNotice("Autorisation non accordée.");return;}const r=await navigator.serviceWorker.getRegistration();if(!r?.active){setNotice("Le service de notification n’est pas encore prêt. Réessaie.");return;}if(!writeLocal(seenKey(userId),new Date().toISOString())||!writeLocal(key(userId),true)){setNotice("Enregistrement local indisponible.");return;}setEnabled(true);setNotice("Alertes activées.");}catch{setNotice("Alertes indisponibles.");}
 }
 return <section className={styles.panel}><h2>Alertes sur cet appareil</h2><p>Alertes système pendant que l’espace communautaire est ouvert et visible. Aucun envoi push quand l’application est fermée.</p><button className={styles.secondary} onClick={()=>void toggle()}>{enabled?"Désactiver les alertes":"Activer les alertes"}</button>{notice&&<p role="status">{notice}</p>}</section>;
}
