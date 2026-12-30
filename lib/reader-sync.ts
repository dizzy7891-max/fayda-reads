import {storageKeys,cleanPrefs,defaults,downloadBlob} from "./reading";
const localKeys={favorites:"fayda_v2_favorites",progress:storageKeys.progress,notes:storageKeys.notes,passageFavorites:storageKeys.passageFavorites,completed:storageKeys.completed,prefs:storageKeys.prefs} as const;
const fallback={favorites:[],progress:{},notes:{},passageFavorites:{},completed:{},prefs:defaults};
type Name=keyof typeof localKeys;
export type Snapshot=Record<Name,unknown>;
const keys=Object.keys(localKeys) as Name[];
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const text=(v:unknown,max=1000):v is string=>typeof v==="string"&&v.length<=max;
const integer=(v:unknown,min=0)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=min;
const safeKey=(s:string)=>s.length>0&&s.length<=500&&!["__proto__","prototype","constructor"].includes(s);
function map(v:unknown,check:(x:unknown)=>boolean){return obj(v)&&Object.keys(v).length<=5000&&Object.entries(v).every(([k,x])=>safeKey(k)&&check(x));}
function list(v:unknown){return Array.isArray(v)&&v.length<=5000&&v.every(x=>text(x,500)&&safeKey(x));}
export function validateSnapshot(v:unknown):v is Snapshot{
 if(!obj(v)||Object.keys(v).length!==keys.length||!keys.every(k=>Object.hasOwn(v,k))||new TextEncoder().encode(JSON.stringify(v)).length>450000)return false;
 return list(v.favorites)&&map(v.progress,x=>obj(x)&&text(x.passageId,500)&&text(x.title,1000)&&integer(x.updated)&&integer(x.index)&&integer(x.total))&&
 map(v.notes,x=>map(x,n=>obj(n)&&typeof n.highlight==="boolean"&&text(n.note,20000)&&(n.label===undefined||text(n.label,1000))))&&
 map(v.passageFavorites,x=>map(x,n=>obj(n)&&text(n.label,1000)&&text(n.title,1000)&&integer(n.added)))&&map(v.completed,list)&&obj(v.prefs);
}
export function readSnapshot():Snapshot{
 const data=Object.fromEntries(keys.map(k=>{const raw=localStorage.getItem(localKeys[k]);return [k,raw===null?fallback[k]:JSON.parse(raw)];})) as Snapshot;
 if(!validateSnapshot(data))throw Error("Données locales invalides ou trop volumineuses (450 Ko maximum). Rien n’a été envoyé.");
 return {...data,prefs:cleanPrefs(data.prefs as typeof defaults)};
}
export function counts(s:Snapshot){const size=(v:unknown)=>obj(v)?Object.keys(v).length:0;const nested=(v:unknown)=>obj(v)?Object.values(v).reduce<number>((n,x)=>n+size(x),0):0;return {favorites:(s.favorites as string[]).length,progress:size(s.progress),notes:nested(s.notes),passages:nested(s.passageFavorites)};}
export function applySnapshot(s:unknown){if(!validateSnapshot(s))throw Error("Sauvegarde invalide. Aucune donnée modifiée.");
 const original=keys.map(k=>[localKeys[k],localStorage.getItem(localKeys[k])] as const);
 try{for(const k of keys)localStorage.setItem(localKeys[k],JSON.stringify(k==="prefs"?cleanPrefs(s[k] as typeof defaults):s[k]));}
 catch{for(const [k,v] of original)try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch{}throw Error("Stockage local indisponible. Restauration interrompue ; utilise ton export de sécurité si nécessaire.");}
}
export function exportSnapshot(s:Snapshot){downloadBlob(new Blob([JSON.stringify({format:"fayda-reader-v8",data:s},null,2)],{type:"application/json"}),"fayda-lecture-sauvegarde.json");}
