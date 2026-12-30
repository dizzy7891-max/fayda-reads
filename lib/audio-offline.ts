import type {Track} from "./audio";
export type AudioCopy={id:string;title:string;reciter:string;blob:Blob;savedAt:number};
export async function saveAudioOffline(track:Track,blob:Blob){
 if(!track.download_allowed||!blob.size||blob.size>25*1024*1024)throw Error("Téléchargement non autorisé ou trop volumineux.");
 if(!("serviceWorker" in navigator))throw Error("Bibliothèque hors connexion indisponible.");
 const reg=await navigator.serviceWorker.register("/hors-connexion/sw.js",{scope:"/hors-connexion/"});
 for(let i=0;i<60&&reg.active?.state!=="activated";i++)await new Promise(r=>setTimeout(r,200));
 if(reg.active?.state!=="activated")throw Error("Lecteur hors connexion non préparé.");
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open("fayda-audio-offline-v47",1);r.onupgradeneeded=()=>r.result.createObjectStore("tracks",{keyPath:"id"});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 try{await new Promise<void>((resolve,reject)=>{const t=db.transaction("tracks","readwrite");const s=t.objectStore("tracks");const r=s.getAll();r.onsuccess=()=>{const other=(r.result as AudioCopy[]).filter(x=>x.id!==track.id);if(other.length>=20||other.reduce((n,x)=>n+x.blob.size,0)+blob.size>150*1024*1024)t.abort();else s.put({id:track.id,title:track.title,reciter:track.reciter,blob,savedAt:Date.now()});};t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);t.onabort=()=>reject(Error("Bibliothèque audio pleine ou stockage indisponible."));});}finally{db.close();}
}
