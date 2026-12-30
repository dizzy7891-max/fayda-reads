import {editorialDisplay} from "./editorial-display";
import {validCues,type AudioCue} from "./learning";
import type {Edition} from "./books";
import type {ReadingBook} from "./reading";
export type CorpusVerse={id:string;position:number;arabic:string;transliteration?:string|null;translations:{fr?:string|null;en?:string|null};[key:string]:unknown};
export type CorpusPoem={id:string;title_ar:string;verses:CorpusVerse[];[key:string]:unknown};
export type CorpusRow={id:string;source_id:string;book_id?:string|null;chapter?:string;section?:string;book_position?:number;source_reference?:string;audio_url?:string;audio_cues?:AudioCue[];original:CorpusPoem;reviewed:CorpusPoem;collection:string;author:string;status:"draft"|"pending"|"approved"|"rejected"|"published";imported_by:string;submitted_by:string|null;reviewed_by:string|null;decision_note:string;updated_at:string};
export function parseCorpus(input:string):CorpusPoem[]{
 const raw=JSON.parse(input);const list=Array.isArray(raw)?raw:raw?.poems;
 if(!Array.isArray(list)||!list.length||list.length>1000)throw Error("Le JSON doit contenir entre 1 et 1 000 poèmes.");
 const ids=new Set<string>();
 for(const p of list){
  if(!p||typeof p.id!=="string"||!p.id.trim()||p.id.length>150||ids.has(p.id)||typeof p.title_ar!=="string"||!p.title_ar.trim()||p.title_ar.length>300||!Array.isArray(p.verses)||!p.verses.length||p.verses.length>1000)throw Error("Poème invalide ou identifiant en double : "+(p?.id||"inconnu"));
  ids.add(p.id);const verseIds=new Set<string>();
  for(const [i,v] of p.verses.entries()){
   if(!v||typeof v.id!=="string"||!v.id.trim()||v.id.length>150||verseIds.has(v.id)||v.position!==i+1||typeof v.arabic!=="string"||!v.arabic.trim()||v.arabic.length>20000||!v.translations||typeof v.translations!=="object"||Array.isArray(v.translations)||[v.transliteration,v.translations.fr,v.translations.en].some(x=>x!=null&&(typeof x!=="string"||x.length>20000)))throw Error("Vers invalide dans "+p.id+", position "+(i+1));
   verseIds.add(v.id);
  }
 }
 return list as CorpusPoem[];
}
export function editorialBook(row:{id:string;title:string;author:string;poem:CorpusPoem;edition?:Edition}):ReadingBook{
 const d=editorialDisplay(row.title,row.author);
 return {id:"editorial:"+row.id,title:d.title,titleArabic:d.latin?d.arabic:undefined,excerpt:d.excerpt,author:d.author,audio:row.edition?.audio_url?{url:row.edition.audio_url,cues:validCues(row.edition.audio_cues||[],row.poem.verses.map(v=>v.id))||[]}:undefined,passages:row.poem.verses.map(v=>({id:v.id,label:"Vers "+v.position,arabic:v.arabic,phonetic:v.transliteration||undefined,fr:v.translations.fr||undefined,en:v.translations.en||undefined}))};
}
