import type {Passage} from "./reading";
export type SearchField="all"|"title"|"ar"|"phonetic"|"fr"|"en";
export const searchKey=(s:string)=>s.normalize("NFKD").replace(/[\p{M}\p{Cf}ـ]/gu,"").toLowerCase().replace(/ى/g,"ي").replace(/[^\p{L}\p{N}]+/gu," ").trim();
export function searchWords(q:string){return [...new Set(searchKey(q).split(" ").filter(Boolean))];}
export function searchScore(text:string,q:string){
 const term=searchKey(q),normalized=searchKey(text),words=searchWords(q);
 if(term.length<2||!words.length||!words.every(w=>normalized.includes(w)))return 0;
 return normalized===term?120:normalized.includes(term)?90:40;
}
export function passageSearch(passages:Passage[],q:string,field:SearchField="all"){
 if(searchKey(q).length<2)return [];
 return passages.flatMap((p,index)=>{
  const fields:[SearchField,string|undefined][]=[["ar",p.arabic],["phonetic",p.phonetic],["fr",p.fr],["en",p.en],[p.language==="ar"?"ar":p.language==="en"?"en":"fr",p.text],["title",p.label]];
  const ranked=fields.filter(([lang])=>field==="all"||field===lang).map(([language,raw])=>({language,raw:raw||"",score:searchScore(raw||"",q)})).sort((a,b)=>b.score-a.score);
  const best=ranked[0];return best?.score?[{p,index,...best}]:[];
 }).sort((a,b)=>b.score-a.score||a.index-b.index);
}
export function jumpIndex(raw:string,total:number){
 const s=raw.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776));
 if(!/^\d+$/.test(s))return null;
 const n=Number(s);return Number.isSafeInteger(n)&&n>=1&&n<=total?n-1:null;
}
