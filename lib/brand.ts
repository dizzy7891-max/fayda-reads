import type {Source} from "./catalogue";
const explicitStyles=["forest","sand","ink","olive"] as const;
export const palette={forest:"#23563F",deep:"#173F32",gold:"#DCC38B",ivory:"#F7F5EE",sage:"#E6EDE4",ink:"#23342B"} as const;
export function brandCover(source:Source,style:unknown,collection:string){
 const explicit=explicitStyles.findIndex(v=>v===style);if(explicit>=0)return explicit;
 if(source==="editorial")return 0;
 if(source==="legacy")return 1;
 // Stable default independent of ordering, preserving explicit author choices.
 let hash=0;for(const c of collection.normalize("NFC"))hash=(hash*31+c.codePointAt(0)!)>>>0;
 return hash%2===0?2:3;
}
