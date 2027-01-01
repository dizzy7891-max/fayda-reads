export const reportsTable="fayda_heritage_reports_v132";
export const reasons={arabic:"Texte arabe",vocalisation:"Vocalisation / diacritiques",translation:"Traduction",transliteration:"Phonétique",missing:"Texte ou vers manquant",classification:"Titre, ordre ou classement",other:"Autre erreur"} as const;
export const reportStatuses={pending:"Reçu",reviewing:"En cours de vérification",accepted:"Retenu pour traitement éditorial",rejected:"Non retenu"} as const;
export type ReportKind="passage"|"text"|"section"|"book";
export type ReportReason=keyof typeof reasons;
export type ReportStatus=keyof typeof reportStatuses;
export type HeritageReport={id:string;reporter_id:string;target_kind:ReportKind;target_id:string;target_title:string;target_book_id:string|null;passage_id:string;passage_snapshot:{position?:number;arabic?:string;transliteration?:string;translations?:{fr?:string;en?:string}}|null;reason:ReportReason;detail:string;source_reference:string;status:ReportStatus;review_note:string;decision_note:string;created_at:string;review_started_at:string|null;decided_at:string|null};
export const reportFields="id,reporter_id,target_kind,target_id,target_title,target_book_id,passage_id,passage_snapshot,reason,detail,source_reference,status,review_note,decision_note,created_at,review_started_at,decided_at";
export const targetLabels={passage:"Vers / passage",text:"Texte",section:"Chapitre / rubrique",book:"Ouvrage"};
export function reportHref(r:HeritageReport){return r.target_kind==="section"&&r.target_book_id?"/ouvrage/"+r.target_book_id+"?rubrique="+encodeURIComponent(r.target_id):r.target_kind==="book"?"/ouvrage/"+r.target_id:r.target_kind==="passage"||r.target_kind==="text"?"/patrimoine?"+new URLSearchParams({oeuvre:r.target_id,...(r.passage_id?{passage:r.passage_id}:{})}):null;}
export function reportError(code?:string){return code==="23505"?"Un signalement de ce type est déjà en cours pour ce passage ou cette rubrique.":code==="42P01"||code==="PGRST205"?"Le module de signalement n’est pas encore activé.":"Impossible d’enregistrer ou de charger les signalements. Vérifie la connexion et les autorisations.";}
