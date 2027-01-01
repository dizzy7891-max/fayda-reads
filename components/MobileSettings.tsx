"use client";
import {useEffect,useState} from "react";
import {Download,WifiOff,Smartphone,Database,Check,X} from "lucide-react";
import PerformanceDiagnostics from "./PerformanceDiagnostics";
import {useMobile} from "./MobileProvider";
import styles from "./FaydaHome.module.css";
export default function MobileSettings({compact=false}:{compact?:boolean}){
 const m=useMobile(),[help,setHelp]=useState(false),[notice,setNotice]=useState("");
 const [dismissed,setDismissed]=useState(false);
 useEffect(()=>{if(!compact)return;const t=setTimeout(()=>{try{setDismissed(localStorage.getItem("fayda_v311_install_dismissed")==="yes")}catch{}},0);return()=>clearTimeout(t)},[compact]);
 function dismiss(){setDismissed(true);try{localStorage.setItem("fayda_v311_install_dismissed","yes")}catch{}}
 async function install(){if(m.canInstall){const ok=await m.install();setNotice(ok?"La demande d’installation a été acceptée.":"Installation annulée ou indisponible.");}else setHelp(!help);}
 if(!m.ready||compact&&(m.installed||dismissed))return null;
 return <section className={compact?styles.mobileSettingsCompact:styles.panel} aria-label="Application et connexion">
 <div className={styles.mobileSettingHead}><Smartphone size={21}/><div><h2>FaydaReads sur ton appareil</h2><p>{m.installed?"Application ouverte en mode autonome.":m.online?"Installe l’application ou ajoute-la à ton écran d’accueil.":"Tu es hors connexion."}</p></div>{!m.installed&&<button className={styles.secondary} onClick={()=>void install()}><Download size={16}/> Installer</button>}{compact&&<button className={styles.dismissInstall} onClick={dismiss} aria-label="Masquer l’invitation à installer"><X size={18}/></button>}{m.installed&&<Check size={19}/>}</div>
 {help&&<div className={styles.mobileHelp}><p><strong>iPhone / iPad :</strong> dans Safari, ouvre Partager, puis « Sur l’écran d’accueil ».</p><p><strong>Android / ordinateur :</strong> ouvre le menu du navigateur, puis « Installer l’application » ou « Ajouter à l’écran d’accueil », si proposé.</p><p>Une connexion HTTPS et un navigateur compatible sont nécessaires.</p></div>}
 {notice&&<p role="status" className={styles.muted}>{notice}</p>}
 {!compact&&<><div className={styles.mobileSettingHead}><Database size={21}/><div><strong>Économie de données</strong><p>Évite le préchargement des liens et des médias facultatifs, limite le catalogue chargé automatiquement.</p></div><button className={styles.secondary} role="switch" aria-checked={m.dataSaver} onClick={()=>m.setDataSaver(!m.dataSaver)}>{m.dataSaver?"Activée":"Désactivée"}</button></div><a href="/hors-connexion/index.html" className={styles.textLink}><WifiOff size={17}/> Bibliothèque hors connexion</a><PerformanceDiagnostics/>{!m.workerReady&&<p className={styles.muted}>Le lecteur hors connexion est en préparation ou n’est pas disponible sur ce navigateur.</p>}</>}
 </section>;
}
