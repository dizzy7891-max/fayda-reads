import type {AudioCue} from "./learning";
export type Passage={id:string;label:string;arabic?:string;phonetic?:string;fr?:string;en?:string;text?:string;language?:string;verified?:boolean};
export type ReadingBook={id:string;title:string;titleArabic?:string;excerpt?:{start:number;end:number};author?:string;passages:Passage[];audio?:{url:string;cues:AudioCue[]}};
export type ReadingPrefs={theme:"paper"|"sepia"|"night";size:number;arabicSize:number;spacing:"compact"|"normal"|"relaxed";typeface:"sans"|"serif";arabicAlign:"right"|"center";arabic:boolean;phonetic:boolean;translation:"fr"|"en"|"both"|"none";goal:number};
export const defaults:ReadingPrefs={theme:"sepia",size:2,arabicSize:2,spacing:"normal",typeface:"sans",arabicAlign:"right",arabic:true,phonetic:true,translation:"fr",goal:5};
export const storageKeys={prefs:"fayda_v23_prefs",progress:"fayda_v23_progress",notes:"fayda_v23_notes",daily:"fayda_v23_daily",completed:"fayda_v35_completed",passageFavorites:"fayda_v35_passage_favorites"};
export type ReadingNote={highlight:boolean;note:string;label?:string};
export type PassageFavorite={label:string;title:string;added:number};
export type PassageFavorites=Record<string,Record<string,PassageFavorite>>;
export type CompletedMap=Record<string,string[]>;
export type Position={passageId:string;updated:number;title:string;index:number;total:number};
export function readLocal<T>(key:string,fallback:T):T{try{return JSON.parse(localStorage.getItem(key)||"null")??fallback;}catch{return fallback;}}
export function writeLocal(key:string,value:unknown){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
export function localDay(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
export function cleanPrefs(value:Partial<ReadingPrefs>|null):ReadingPrefs{
 return {theme:["paper","sepia","night"].includes(value?.theme||"")?value!.theme!:defaults.theme,size:Number.isInteger(value?.size)&&value!.size!>=0&&value!.size!<=4?value!.size!:defaults.size,arabicSize:Number.isInteger(value?.arabicSize)&&value!.arabicSize!>=0&&value!.arabicSize!<=4?value!.arabicSize!:Number.isInteger(value?.size)&&value!.size!>=0&&value!.size!<=4?value!.size!:defaults.arabicSize,spacing:["compact","normal","relaxed"].includes(value?.spacing||"")?value!.spacing!:defaults.spacing,typeface:value?.typeface==="serif"?"serif":"sans",arabicAlign:value?.arabicAlign==="center"?"center":"right",arabic:typeof value?.arabic==="boolean"?value.arabic:true,phonetic:typeof value?.phonetic==="boolean"?value.phonetic:true,translation:["fr","en","both","none"].includes(value?.translation||"")?value!.translation!:"fr",goal:Number.isInteger(value?.goal)&&value!.goal!>=1&&value!.goal!<=100?value!.goal!:5};
}
export function resolvePosition(passages:Passage[],saved?:Position){const i=passages.findIndex(p=>p.id===saved?.passageId);return i>=0?i:0;}
export function htmlEscape(s:string){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));}
export function offlineHtml(book:ReadingBook){
 const x=htmlEscape;
 const section=(text:string|undefined,lang:string,label:string)=>text?'<div class="line" lang="'+lang+'" dir="'+(lang==="ar"?"rtl":"auto")+'"><small>'+label+'</small><p>'+x(text)+'</p></div>':"";
 return '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+x(book.title)+'</title><style>body{font:18px/1.7 system-ui,sans-serif;color:#243c30;background:#faf5e9;max-width:790px;margin:auto;padding:24px;overflow-wrap:anywhere}h1{font-size:32px;line-height:1.2}article{border-top:1px solid #aaa;padding:18px 0}p{white-space:pre-wrap;margin:8px 0}small{font:12px system-ui;color:#65736a}[lang=ar] p{font:30px/2.1 serif} @media(prefers-color-scheme:dark){body{background:#18221e;color:#f0e8d6}small{color:#c4c9bb}}</style><header><small>FayḍaReads · Copie hors connexion · '+x(localDay())+'</small><h1 dir="auto">'+x(book.title)+'</h1>'+(book.titleArabic?'<p lang="ar" dir="rtl">'+x(book.titleArabic)+'</p>':"")+(book.excerpt?'<p>Extrait · Vers '+book.excerpt.start+'–'+book.excerpt.end+'</p>':"")+'<p dir="auto">'+x(book.author||"Auteur non renseigné")+'</p><p><small>Ce fichier est une copie locale à la date indiquée ; les corrections ultérieures ne sont pas synchronisées.</small></p></header>'+book.passages.map(p=>'<article><h2 dir="auto">'+x(p.label)+'</h2>'+section(p.arabic,"ar","Arabe")+section(p.phonetic,"fr","Phonétique")+section(p.fr,"fr","Traduction française")+section(p.en,"en","Traduction anglaise")+section(p.text,p.language==="ar"?"ar":p.language==="en"?"en":p.language==="wo"?"wo":"fr","Texte")+(p.verified===false?'<small>Texte ou traduction à relire.</small>':'')+'</article>').join("")+'</html>';
}
export function downloadBlob(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
export function filename(s:string){return s.replace(/[\\/:*?"<>|\u0000-\u001f]/g,"-").trim().slice(0,90)||"fayda-lecture";}
export function translationLanguages(mode:ReadingPrefs["translation"]):("fr"|"en")[]{return mode==="both"?["fr","en"]:mode==="none"?[]:[mode];}
export function quoteText(p:Passage,language:ReadingPrefs["translation"]){const primary=p.arabic||p.text||p.phonetic||p.fr||p.en||"";return [...new Set([primary,...translationLanguages(language).map(lang=>p[lang])].filter(Boolean))].join("\n\n");}

// Keep completed passage IDs separate from last position. Existing daily marks are recovered, not guessed.
export function completedPassages(book:ReadingBook,completed:CompletedMap,history:Record<string,string[]>):string[]{
 const previous=new Set(Array.isArray(completed?.[book.id])?completed[book.id]:[]);
 const marks=new Set(Object.values(history||{}).filter(Array.isArray).flat());
 return book.passages.filter(p=>previous.has(p.id)||marks.has(book.id+":"+p.id)).map(p=>p.id);
}
export function paragraphSearch(text:string){return text.normalize("NFD").replace(/\p{M}/gu,"").replace(/ـ/g,"").toLowerCase().trim();}
export function passageMatches(p:Passage,q:string){return paragraphSearch([p.label,p.arabic,p.phonetic,p.fr,p.en,p.text].filter(Boolean).join(" ")).includes(paragraphSearch(q));}
export function readerPath(bookId:string,passageId?:string){
 const split=bookId.indexOf(":");if(split<1)return null;const type=bookId.slice(0,split),id=bookId.slice(split+1);if(!id)return null;
 const params=new URLSearchParams();let path:string;
 if(type==="heritage")path="/read/"+encodeURIComponent(id);
 else if(type==="editorial"||type==="community"){path=type==="editorial"?"/patrimoine":"/communaute";params.set("oeuvre",id);}
 else return null;
 if(passageId!==undefined)params.set("passage",passageId);
 return path+(params.size?"?"+params.toString():"");
}
