function safeHttps(value:string){try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}}
export const audioBucket="fayda-audio-v41";
export const maxAudioBytes=25*1024*1024;
export const audioCategories=["Zikr","Qasida","Invocation","Conférence","Autre"] as const;
export const audioColors={forest:"#23563F",sand:"#795737",ink:"#254658",olive:"#50583D"} as const;
export type AudioCategory=typeof audioCategories[number];
export type Track={id:string;title:string;title_ar:string;reciter:string;category:AudioCategory;description:string;cover_style:keyof typeof audioColors;cover_url:string;heritage_id:string|null;status:"draft"|"published";rights_confirmed:boolean;download_allowed:boolean;created_at:string;updated_at:string};
export type TrackFields=Pick<Track,"title"|"title_ar"|"reciter"|"category"|"description"|"cover_style"|"cover_url"|"heritage_id"|"rights_confirmed"|"download_allowed">;
export const emptyTrack:TrackFields={title:"",title_ar:"",reciter:"",category:"Zikr",description:"",cover_style:"forest",cover_url:"",heritage_id:null,rights_confirmed:false,download_allowed:false};
export const audioPath=(id:string)=>id+".mp3";
export const audioSelect="id,title,title_ar,reciter,category,description,cover_style,cover_url,heritage_id,status,rights_confirmed,download_allowed,created_at,updated_at";
export function validateTrack(fields:TrackFields):TrackFields{
 const f={...fields,title:fields.title.trim(),title_ar:fields.title_ar.trim(),reciter:fields.reciter.trim(),description:fields.description.trim(),cover_url:fields.cover_url.trim()};
 if(!f.title||f.title.length>180||!f.reciter||f.reciter.length>150||f.title_ar.length>180||f.description.length>1500)throw Error("Renseigne le titre et le récitant dans les limites indiquées.");
 if(!audioCategories.includes(f.category)||!(f.cover_style in audioColors))throw Error("Catégorie ou couverture invalide.");
 if(f.cover_url&&(!safeHttps(f.cover_url)||f.cover_url.length>2000))throw Error("La couverture doit être un lien HTTPS valide.");
 if(!f.rights_confirmed)throw Error("Confirme l’autorisation de diffusion.");
 return f;
}
export async function checkMp3(file:Blob&{name:string}){
 if(!/\.mp3$/i.test(file.name)||!file.size||file.size>maxAudioBytes)throw Error("Choisis un fichier MP3 de 25 Mo maximum.");
 const header=new Uint8Array(await file.slice(0,10).arrayBuffer());
 if(!((header[0]===0x49&&header[1]===0x44&&header[2]===0x33)||(header[0]===0xff&&(header[1]&0xe0)===0xe0)))throw Error("En-tête MP3 non reconnu. Vérifie le format du fichier.");
}
export function audioTime(seconds:number){if(!Number.isFinite(seconds)||seconds<0)return "0:00";const n=Math.floor(seconds);return Math.floor(n/60)+":"+String(n%60).padStart(2,"0");}
export function audioSearch(t:Track,q:string){const norm=(s:string)=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();return norm([t.title,t.title_ar,t.reciter,t.category,t.description].join(" ")).includes(norm(q.trim()));}
