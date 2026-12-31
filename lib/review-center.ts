import type {MemoryMap} from "./learning";
import {readerPath,type Position} from "./reading";
export function reviewItems(map:MemoryMap,positions:Record<string,Position>,now=Date.now(),titles:Record<string,string>={}){
 return Object.entries(map||{}).flatMap(([key,r])=>{
  try{const pair=JSON.parse(key);if(!Array.isArray(pair)||pair.length!==2||pair.some(x=>typeof x!=="string")||!r||!Number.isFinite(r.due)||Math.abs(r.due)>8640000000000000||!Number.isInteger(r.stage)||r.stage<0||r.stage>4)return [];
   const [book,passage]=pair as [string,string];const path=readerPath(book,passage);if(!path)return [];
   return [{key,book,passage,title:[titles?.[key],positions?.[book]?.title].find(t=>typeof t==="string"&&t.trim())||book.split(":").slice(1).join(":"),href:path+(path.includes("?")?"&":"?")+"revision=1",stage:r.stage,due:r.due,isDue:r.due<=now}];
  }catch{return [];}
 }).sort((a,b)=>a.due-b.due);
}
export function reviewDate(ms:number){if(!Number.isFinite(ms)||Math.abs(ms)>8640000000000000)return "Date indisponible";return new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Dakar"}).format(ms);}
