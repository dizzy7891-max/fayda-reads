"use client";
import {useEffect,useState,type FormEvent} from "react";
import Link from "../../../components/SmartLink";
import {getSupabase} from "../../../lib/supabase";
import styles from "../../../components/AdminConsole.module.css";
import authStyles from "../../../components/PasswordAuth.module.css";
export default function ResetPassword(){
 const [email,setEmail]=useState(""),[ready,setReady]=useState(false),[password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[done,setDone]=useState(false);
 useEffect(()=>{
  let active=true;let off:(()=>void)|undefined;
  try{
   const auth=getSupabase().auth;
   const {data:{subscription}}=auth.onAuthStateChange((_event,session)=>{if(active){setEmail(session?.user.email||"");setReady(true);}});
   off=()=>subscription.unsubscribe();
  }catch{const t=setTimeout(()=>{if(active)setReady(true);},0);off=()=>clearTimeout(t);}
  return()=>{active=false;off?.();};
 },[]);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();setError("");
  if(password!==confirm){setError("Les mots de passe ne correspondent pas.");return;}
  setBusy(true);
  try{
   const auth=getSupabase().auth;
   const result=await auth.updateUser({password});
   if(result.error){setError("Le mot de passe n’a pas été modifié. Vérifie le lien et les exigences du mot de passe.");return;}
   setPassword("");setConfirm("");setDone(true);
   await auth.signOut({scope:"local"});
  }catch{setError("Impossible de modifier le mot de passe. Réessaie.");}finally{setBusy(false);}
 }
 return <main className={styles.root}><div className={styles.gate}><h1>Nouveau mot de passe</h1>{done?<><p role="status">Mot de passe enregistré. Connecte-toi avec ton nouveau mot de passe.</p><Link className={styles.primary} href="/admin">Administration</Link> <Link className={styles.secondary} href="/#profil">Mon profil</Link></>:!ready?<p>Vérification du lien…</p>:!email?<><p>Ce lien est invalide ou expiré. Demande un nouveau lien de réinitialisation.</p><Link className={styles.primary} href="/#profil">Retour à la connexion</Link></>:<div className={authStyles.auth}><p>Compte : <strong>{email}</strong></p><form onSubmit={submit}><label>Nouveau mot de passe<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} disabled={busy}/></label><label>Confirmer le mot de passe<input required type="password" minLength={8} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} disabled={busy}/></label>{error&&<p role="alert" className={authStyles.error}>{error}</p>}<button className={authStyles.submit} type="submit" disabled={busy}>{busy?"Enregistrement…":"Enregistrer le mot de passe"}</button></form></div>}</div></main>;
}
