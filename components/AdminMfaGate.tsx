"use client";
import {useEffect,useState,useCallback} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import {ShieldCheck} from "lucide-react";
import Link from "./SmartLink";
import styles from "./AdminConsole.module.css";
export default function AdminMfaGate({db,children}:{db:SupabaseClient;children:React.ReactNode}){
 const [state,setState]=useState<"checking"|"allowed"|"challenge"|"error">("checking");
 const check=useCallback(async()=>{setState("checking");try{const r=await db.auth.mfa.getAuthenticatorAssuranceLevel();if(r.error||!r.data.currentLevel){setState("error");return;}setState(r.data.nextLevel==="aal2"&&r.data.currentLevel!=="aal2"?"challenge":"allowed");}catch{setState("error");}},[db]);
 useEffect(()=>{const t=setTimeout(()=>void check(),0);return()=>clearTimeout(t);},[check]);
 if(state==="allowed")return children;
 return <main className={styles.root}><div className={styles.gate}><ShieldCheck size={35}/><h1>{state==="challenge"?"Vérification supplémentaire":"Sécurité de l’administration"}</h1><p>{state==="checking"?"Vérification de la session…":state==="challenge"?"Ton compte est protégé par la double authentification. Saisis ton code pour continuer.":"Impossible de confirmer le niveau de sécurité de la session."}</p>{state==="challenge"&&<Link href="/securite" className={styles.primary}>Saisir mon code</Link>}{state==="error"&&<button className={styles.primary} onClick={()=>void check()}>Réessayer</button>}<button className={styles.secondary} onClick={()=>void db.auth.signOut()}>Déconnexion</button></div></main>;
}
