import type {AudioCue} from "./learning";
import type {CorpusPoem} from "./editorial";
export type Book={id:string;title:string;title_ar:string;collection:string;author:string;cover_url:string;source_reference:string};
export type Edition={book_id?:string;book_title?:string;book_title_ar?:string;cover_url?:string;book_reference?:string;chapter?:string;section?:string;position?:number;source_reference?:string;audio_url?:string;audio_cues?:AudioCue[]};
export const safeHttps=(value?:string)=>{try{if(!value)return "";const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}};
export function manualPoem(title:string,verses:{arabic:string;phonetic:string;fr:string;en:string}[],id:string):CorpusPoem{
 return {id,title_ar:title.trim(),verses:verses.map((v,i)=>({id:"v-"+(i+1),position:i+1,arabic:v.arabic.trim(),transliteration:v.phonetic.trim()||null,translations:{fr:v.fr.trim()||null,en:v.en.trim()||null}}))};
}
