import type {ReadingBook} from "./reading";
export const offlinePath="/hors-connexion/index.html";
type Copy={id:string;title:string;author:string;passages:ReadingBook["passages"];savedAt:number;bytes?:number};
function openDb():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open("fayda-offline-v28",1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("books"))r.result.createObjectStore("books",{keyPath:"id"});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("Stockage bloqué"));});}
async function prepareShell(){
 if(!("serviceWorker" in navigator))throw Error("Ce navigateur ne permet pas le lecteur hors connexion. Utilise le téléchargement HTML.");
 const reg=await navigator.serviceWorker.register("/hors-connexion/sw.js",{scope:"/hors-connexion/"});
 for(let n=0;n<60;n++){if(reg.active?.state==="activated")return;await new Promise(r=>setTimeout(r,200));}
 throw Error("Le lecteur hors connexion n’a pas pu être préparé. Utilise le téléchargement HTML.");
}
// Caller must obtain the book through the anonymous public reader before calling this function.
export async function saveOfflineCopy(book:ReadingBook){
 if(!book.passages.length||book.passages.length>20000)throw Error("Œuvre vide ou trop volumineuse.");
 const copy:Copy={id:book.id,title:book.title+(book.excerpt?` — Extrait · Vers ${book.excerpt.start}–${book.excerpt.end}`:""),author:book.author||"",passages:book.passages.map(p=>({id:p.id,label:p.label,arabic:p.arabic,phonetic:p.phonetic,fr:p.fr,en:p.en,text:p.text,language:p.language,verified:p.verified})),savedAt:Date.now()};
 copy.bytes=new Blob([JSON.stringify(copy)]).size;if(copy.bytes>5*1024*1024)throw Error("Œuvre trop volumineuse pour la bibliothèque locale. Utilise le fichier HTML.");
 await prepareShell();const db=await openDb();
 try{await new Promise<void>((resolve,reject)=>{const t=db.transaction("books","readwrite");const s=t.objectStore("books");const get=s.count();get.onsuccess=()=>{if(get.result>=100){const found=s.getKey(copy.id);found.onsuccess=()=>{if(found.result!==undefined)s.put(copy);else t.abort();};}else s.put(copy);};t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);t.onabort=()=>reject(Error("Bibliothèque locale pleine ou stockage indisponible."));});}finally{db.close();}
}
