import type {Source} from "./catalogue";
const explicitStyles=["forest","sand","ink","olive"] as const;
export const palette={forest:"#272D50",deep:"#20243F",gold:"#DDA781",ivory:"#F1ECE4",sage:"#E5E2EE",ink:"#272D50"} as const;
export function brandCover(source:Source,style:unknown,stableId:string){
 const explicit=explicitStyles.findIndex(v=>v===style);if(explicit>=0&&source!=="legacy")return explicit;
 let hash=2166136261;
 for(const c of (source+":"+stableId).normalize("NFC"))hash=Math.imul(hash^c.codePointAt(0)!,16777619);
 return ((hash^(hash>>>16))>>>0)%8;
}
