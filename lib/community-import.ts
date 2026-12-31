import type {CoverStyle} from "./author-studio";
export type ImportedDraft={title:string;synopsis:string;language:string;category:string;chapters:{title:string;text:string}[];coverStyle:CoverStyle};
const categories=["Poésie spirituelle","Méditation","Témoignage","Enseignement","Récit"];
const languages=["fr","ar","wo","en"];
const covers=["auto","forest","sand","ink","olive"];
const stringWithin=(v:unknown,n:number):v is string=>typeof v==="string"&&v.length<=n;
export function parseDraft(raw:string):ImportedDraft{
 if(raw.length>2_000_000)throw Error("Fichier trop volumineux.");
 let v;try{v=JSON.parse(raw);}catch{throw Error("Le fichier n’est pas un JSON valide.");}
 if(!v||typeof v!=="object"||Array.isArray(v)||!stringWithin(v.title,160)||!stringWithin(v.synopsis??"",1200)||!categories.includes(v.category)||!languages.includes(v.language)||!Array.isArray(v.chapters)||v.chapters.length<1||v.chapters.length>30||v.chapters.some((c:unknown)=>!c||typeof c!=="object"||!("title" in c)||!("text" in c)||!stringWithin(c.title,160)||!stringWithin(c.text,30000)))throw Error("Format de brouillon incorrect : titre, catégorie, langue et 1 à 30 chapitres requis.");
 if(v.coverStyle!==undefined&&!covers.includes(v.coverStyle))throw Error("Couverture non reconnue.");
 // Never import identity, status, moderation, author, challenge, or server metadata.
 return {title:v.title,synopsis:v.synopsis??"",language:v.language,category:v.category,coverStyle:v.coverStyle||"auto",chapters:v.chapters.map((c:{title:string;text:string})=>({title:c.title,text:c.text}))};
}
export function publicationChecklist(v:ImportedDraft){
 return [{label:"Titre renseigné (160 caractères maximum)",ok:!!v.title.trim()&&v.title.length<=160},{label:"Résumé et informations conformes",ok:v.synopsis.length<=1200&&categories.includes(v.category)&&languages.includes(v.language)},{label:"1 à 30 chapitres avec un titre",ok:v.chapters.length>=1&&v.chapters.length<=30&&v.chapters.every(c=>!!c.title.trim()&&c.title.length<=160)},{label:"Tous les chapitres rédigés (30 000 caractères maximum chacun)",ok:v.chapters.every(c=>!!c.text.trim()&&c.text.length<=30000)}];
}
