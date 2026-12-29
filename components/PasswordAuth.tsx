"use client";
import {useState,type FormEvent} from "react";
import {Eye,EyeOff} from "lucide-react";
import {configured} from "../lib/supabase-config";
import styles from "./PasswordAuth.module.css";

type Mode="login"|"signup"|"reset"|"link";
export default function PasswordAuth({admin=false}:{admin?:boolean}){
 const [mode,setMode]=useState<Mode>("login"),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[confirmation,setConfirmation]=useState(""),[visible,setVisible]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 function change(next:Mode){setMode(next);setError("");setNotice("");setPassword("");setConfirmation("");setVisible(false);}
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setError("");setNotice("");
  if(mode==="signup"&&(password.length<8||password!==confirmation)){setError("Choisis au moins 8 caractères et confirme le même mot de passe.");return;}
  setBusy(true);
  try{
   const {getSupabase}=await import("../lib/supabase");const auth=getSupabase().auth;
   if(mode==="login"){
    const result=await auth.signInWithPassword({email:email.trim(),password});
    if(result.error){setError(result.error.code==="email_not_confirmed"?"Confirme ton adresse e-mail avant de te connecter.":result.error.status===429?"Trop de tentatives. Attends quelques instants.":"Adresse e-mail ou mot de passe incorrect, ou connexion indisponible.");}
    else {setPassword("");setVisible(false);setNotice("Connexion réussie.");}
   }else if(mode==="signup"&&!admin){
    const result=await auth.signUp({email:email.trim(),password,options:{emailRedirectTo:window.location.origin+"/#profil"}});
    if(result.error){setError(result.error.status===429?"Trop de tentatives. Réessaie plus tard.":result.error.code==="weak_password"?"Choisis un mot de passe plus robuste.":"Inscription indisponible. Essaie de te connecter ou de réinitialiser ton mot de passe.");}
    else {setPassword("");setConfirmation("");setVisible(false);setNotice(result.data.session?"Compte créé.":"Si cette inscription peut être traitée, consulte ta boîte e-mail pour confirmer ton compte. Si tu possèdes déjà un compte, connecte-toi.");}
   }else if(mode==="reset"){
    const result=await auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+"/auth/reset"});
    if(result.error)setError("Impossible d’envoyer le lien. Réessaie plus tard.");
    else setNotice("Si un compte existe pour cette adresse, un lien de réinitialisation sera envoyé.");
   }else{
    const result=await auth.signInWithOtp({email:email.trim(),options:{shouldCreateUser:!admin,emailRedirectTo:window.location.origin+(admin?"/admin":"/#profil")}});
    if(result.error)setError("Impossible d’envoyer le lien de connexion. Réessaie plus tard.");
    else setNotice("Consulte ta boîte e-mail pour confirmer la connexion.");
   }
  }catch{setError("Connexion indisponible. Vérifie ta connexion Internet et réessaie.");}finally{setBusy(false);}
 }
 return <div className={styles.auth}>
  {!configured?<p role="alert" className={styles.error}>La connexion nécessite la configuration Supabase.</p>:<>
  <form onSubmit={submit}>
   <label>Adresse e-mail<input type="email" name="email" autoComplete="email" required value={email} disabled={busy} onChange={e=>setEmail(e.target.value)} placeholder="nom@exemple.com"/></label>
   {(mode==="login"||mode==="signup")&&<label>Mot de passe<div className={styles.password}><input type={visible?"text":"password"} name="password" autoComplete={mode==="signup"?"new-password":"current-password"} minLength={mode==="signup"?8:undefined} required disabled={busy} value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className={styles.toggle} aria-label={visible?"Masquer le mot de passe":"Afficher le mot de passe"} onClick={()=>setVisible(v=>!v)}>{visible?<EyeOff size={20}/>:<Eye size={20}/>}</button></div></label>}
   {mode==="signup"&&<><label>Confirmer le mot de passe<input type="password" name="confirmation" autoComplete="new-password" minLength={8} required value={confirmation} disabled={busy} onChange={e=>setConfirmation(e.target.value)}/></label><p>Après confirmation de ton e-mail, complète ton profil public pour publier tes écrits.</p></>}
   {mode==="reset"&&<p>Reçois un lien pour choisir un nouveau mot de passe.</p>}
   {error&&<p role="alert" className={styles.error}>{error}</p>}
   {notice&&<p role="status" className={styles.notice}>{notice}</p>}
   <button className={styles.submit} type="submit" disabled={busy}>{busy?"Veuillez patienter…":mode==="login"?"Se connecter":mode==="signup"?"Créer mon compte":mode==="reset"?"Envoyer le lien de réinitialisation":"Recevoir le lien de connexion"}</button>
  </form>
  <div className={styles.links}>
   {mode==="login"?<><button type="button" disabled={busy} onClick={()=>change("reset")}>Mot de passe oublié ?</button>{!admin&&<><button type="button" disabled={busy} onClick={()=>change("signup")}>Créer un compte</button><button type="button" disabled={busy} onClick={()=>change("link")}>Connexion ou inscription par lien e-mail</button></>}</>:<button type="button" disabled={busy} onClick={()=>change("login")}>Retour à la connexion</button>}
  </div></>}
 </div>;
}
