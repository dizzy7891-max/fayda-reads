import type {Passage} from "./reading";
import type {StudyPlan} from "./study-plan";
export type StudyTarget={language:string;text:string;fallback:boolean};
export function targetFor(p:Passage,preferred:StudyPlan["focus"]):StudyTarget|null{
 const options=[{language:"ar",text:p.arabic},{language:"fr",text:p.fr},{language:"en",text:p.en},{language:p.language||"fr",text:p.text},{language:"phonetic",text:p.phonetic}].filter((x):x is {language:string;text:string}=>typeof x.text==="string"&&!!x.text.trim());
 const match=options.find(x=>x.language===preferred)||options[0];return match?{...match,fallback:match.language!==preferred}:null;
}
export function studyHint(text:string){const words=text.trim().split(/\s+/u);if(words.length===1){const letters=Array.from(words[0]);return letters.length>1?letters.slice(0,Math.max(1,Math.floor(letters.length/2))).join("")+"…":"…";}return words.slice(0,Math.min(2,words.length-1)).join(" ")+" …";}
export const studyLanguage=(lang:string)=>({ar:"Arabe",fr:"Français",en:"Anglais",wo:"Wolof",phonetic:"Phonétique"}[lang]||lang);
