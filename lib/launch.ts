export const release = "9.7";
export type Level = "ok"|"review"|"block";
export type Finding = {label:string;level:Level;detail:string};
type Probe = {data:unknown[]|null;error:{code?:string}|null;status:number};
export function assess(label:string,r:Probe,restricted=false):Finding{
 if(r.error){
  if(restricted&&(r.error.code==="42501"||[401,403].includes(r.status)))return {label,level:"review",detail:"Accès invité refusé. Confirmer que la ressource existe et que les comptes autorisés y accèdent."};
  return {label,level:"block",detail:"Requête non aboutie. Vérifier la configuration, les migrations et le réseau."};
 }
 if(restricted)return r.data?.length?{label,level:"block",detail:"Une ligne privée est visible sans connexion. Interrompre le lancement."}:{label,level:"review",detail:"Aucune ligne visible. Tester aussi avec un brouillon existant et un autre compte."};
 return {label,level:r.data?.length?"ok":"review",detail:r.data?.length?"Lecture accessible.":"Requête réussie, aucune ligne visible."};
}
export const checklist = [
 ["accounts","Inscription, confirmation e-mail, connexion, récupération du mot de passe"],
 ["roles","Deux comptes membres distincts : isolation des brouillons, rôles, modération et MFA administrateur"],
 ["heritage","Attribution, sources, autorisations de publication et relecture des textes"],
 ["community","Publication, lecture publique, commentaires et signalements avec des comptes de test"],
 ["mobile","iPhone et Android : navigation, lecture arabe, récitations et mode hors connexion"],
 ["languages","FR / EN / AR : sélecteur mobile, persistance, sens de lecture et vérification des écrans traduits"],
 ["deployment","Variables Vercel, domaine de production, migrations et redéploiement vérifiés"],
 ["audio","Import MP3, droits de publication, journal, lecteur persistant et écoute hors connexion"],
 ["translations","Permissions des propositions et validation indépendante"],
 ["backup","Sauvegarde de la base vérifiée et restauration testée dans un environnement séparé"],
 ["sync","Synchronisation : deux comptes distincts et deux appareils, conflit et restauration testés"],
 ["moderation","Signalements : confidentialité, conflits d’intérêts et décisions testés"],
 ["seo","Sitemap, robots.txt, domaine et aperçu de partage contrôlés"],
 ["documents","Recherche documentaire : sources publiées uniquement, FR/EN/AR, absence de résultat et exercice de mémorisation"],
 ["study-sync","Révisions : fusion entre deux appareils, conflits et isolation de deux comptes"],
 ["ai-pilot","Assistant IA (si activé) : autorisation admin, citations, absence de sources, limite et coût"],
 ["keyboard","Navigation clavier, focus visible, zoom à 200 %, direction arabe et lecteur d’écran"],
 ["beta","Retours de condisciples recueillis et anomalies bloquantes corrigées"]
] as const;
export function feedbackDraft(page:string,description:string){
 return ["Retour FayḍaReads "+release,"Page : "+(page.trim().slice(0,150)||"Non précisée"),"Description :",description.trim().slice(0,2000)].join("\n");
}
