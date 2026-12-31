// Display-only metadata. Never writes to the corpus or modifies the Arabic verses.
// A numeric range in a title is treated as a partial selection, not proof of completeness.
function rangeMetadata(rawTitle:string){
 const original=rawTitle.trim();
 const visible=original.replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu,"");
 const range=visible.match(/\s*\(\s*([0-9٠-٩۰-۹]+)\s*[-–—−]\s*([0-9٠-٩۰-۹]+)\s*\)\s*$/u);
 const number=(s:string)=>Number(s.replace(/[٠-٩۰-۹]/gu,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=0x06f0?0x06f0:0x0660))));
 const start=range?number(range[1]):0,end=range?number(range[2]):0;
 const base=range?visible.slice(0,range.index).trim():original;
 const excerpt=range&&base&&Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>0&&end>=start?{start,end}:undefined;
 return {base:excerpt?base:original,excerpt};
}
// Preserve the title's original language in editorial lists and detail views.
export function editorialTitle(rawTitle:string){return rangeMetadata(rawTitle).base;}
export function editorialDisplay(rawTitle:string,author?:string|null){
 const {base,excerpt}=rangeMetadata(rawTitle);
 const normalized=base.normalize("NFD").replace(/\p{M}/gu,"").replace(/ـ/g,"").trim();
 const ruh=normalized==="روح الادب";
 return {
  title:ruh?"Rûḥ al-Adab":base,
  arabic:ruh||/\p{Script=Arabic}/u.test(base)?base:undefined,
  latin:ruh?"Rûḥ al-Adab":undefined,
  excerpt,
  author:author?.trim().replace(/^Cheikh Ibrahima Niass \(RTA$/u,"Cheikh Ibrahima Niass (RTA)")||undefined
 };
}

// A title transliteration must come from the matching source, never be generated.
const arabicKey=(s:string)=>s.normalize("NFKD").replace(/[\p{M}ـ\p{P}\p{Z}\p{Cf}]/gu,"");
export function editorialTitleTranscription(rawTitle:string,poem:{incipit_ar?:unknown;incipit_transliteration?:unknown;verses:{arabic:string;transliteration?:string|null}[]}){
 const display=editorialDisplay(rawTitle);
 if(display.latin)return display.latin;
 if(!display.arabic)return undefined;
 const title=arabicKey(display.arabic);
 const firstLine=(value:string)=>value.split(/\r?\n/u).find(x=>x.trim())?.trim();
 const matches=(value:unknown)=>typeof value==="string"&&!!title&&arabicKey(value)===title;
 if(matches(poem.incipit_ar)&&typeof poem.incipit_transliteration==="string"){
  const latin=firstLine(poem.incipit_transliteration);
  if(latin)return latin;
 }
 const first=poem.verses[0];
 if(first?.transliteration&&matches(firstLine(first.arabic)))return firstLine(first.transliteration);
 return undefined;
}
