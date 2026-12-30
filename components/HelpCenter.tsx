"use client";
import {useState} from "react";
import Link from "./SmartLink";
import {ArrowLeft,BookOpen,Feather,ShieldCheck,MessageCircle} from "lucide-react";
import {release,feedbackDraft} from "../lib/launch";
import styles from "./AdminConsole.module.css";
export default function HelpCenter(){
 const [page,setPage]=useState(""),[description,setDescription]=useState(""),[status,setStatus]=useState("");
 const draft=feedbackDraft(page,description);
 async function copy(){try{await navigator.clipboard.writeText(draft);setStatus("Retour copié. Tu peux le transmettre à un responsable.");}catch{setStatus("Copie indisponible. Sélectionne le texte ci-dessous.");}}
 return <main className={styles.root}><Link href="/" className={styles.link}><ArrowLeft size={18}/> Accueil</Link><div className={styles.heading}><h1>Centre d’aide</h1><span className={styles.badge}>V{release}</span></div>
 <section className={styles.panel}><h2><BookOpen size={20}/> Lire le patrimoine</h2><p>Explore les recueils, lis l’arabe original et les traductions disponibles. Le patrimoine validé a suivi le circuit éditorial ; les archives historiques doivent être distinguées des éditions relues.</p><Link href="/patrimoine" className={styles.secondary}>Explorer le patrimoine</Link></section>
 <section className={styles.panel}><h2><Feather size={20}/> Écrire et rejoindre la communauté</h2><p>Connecte-toi depuis ton profil, crée ton profil auteur et ouvre l’atelier communautaire. Prépare tes chapitres en brouillon et soumets ton œuvre à validation.</p><Link href="/communaute" className={styles.secondary}>Espace communautaire</Link></section>
 <section className={styles.panel}><h2><ShieldCheck size={20}/> Contribuer avec respect</h2><ul><li>Respecte les textes originaux, attribue les œuvres et indique tes sources.</li><li>Publie uniquement les contenus que tu es autorisé à partager.</li><li>Respecte les autres membres ; utilise les signalements intégrés lorsqu’ils sont proposés.</li><li>Ne partage jamais ton mot de passe ou ton code de sécurité dans un texte ou un message.</li></ul></section>
 <section className={styles.panel}><h2>Questions fréquentes</h2>{[
 ["Je ne peux pas me connecter","Vérifie ton adresse e-mail et utilise la récupération de mot de passe proposée dans le formulaire de connexion."],
 ["Pourquoi mon œuvre n’est-elle pas publique ?","Une œuvre en brouillon ou en attente de validation n’est pas encore publiée dans le catalogue communautaire."],
 ["Puis-je lire hors connexion ?","Les œuvres téléchargées depuis le lecteur peuvent être consultées dans la bibliothèque hors connexion sur cet appareil. La disponibilité dépend notamment de l’espace de stockage."],
 ["Comment signaler une erreur dans un vers ?","Indique le recueil, le vers concerné et la source de la correction à l’équipe éditoriale. Ne modifie pas le texte original."]
 ].map(([q,a])=><details key={q} className={styles.audit} style={{fontSize:15,padding:"12px 0",borderTop:"1px solid #dbe5dc"}}><summary style={{cursor:"pointer",fontWeight:650}}>{q}</summary><p>{a}</p></details>)}</section>
 <section className={styles.panel}><h2>Participer à la bêta V9.7</h2><p>Effectue les tests sur ton appareil puis exporte ton rapport de recette.</p><Link className={styles.primary} href="/beta">Ouvrir le parcours de test</Link></section><section className={styles.panel}><h2><MessageCircle size={20}/> Préparer un retour</h2><p>Décris le problème ou la suggestion. Ce formulaire prépare un message à transmettre toi-même ; il ne l’envoie pas et ne collecte aucune donnée.</p><label>Page concernée<input value={page} maxLength={150} onChange={e=>{setPage(e.target.value);setStatus("");}} placeholder="Ex. Bibliothèque"/></label><label>Description<textarea value={description} maxLength={2000} rows={4} onChange={e=>{setDescription(e.target.value);setStatus("");}} placeholder="Ce que tu voulais faire et ce qui s’est passé"/></label><button disabled={!description.trim()} className={styles.primary} onClick={()=>void copy()}>Copier le retour</button>{status&&<p role="status">{status}</p>}{description.trim()&&<label>Message préparé<textarea readOnly value={draft} rows={5}/></label>}</section></main>;
}
