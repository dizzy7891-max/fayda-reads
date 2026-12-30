import type {MemoryMap} from "./learning";
import {type StudyPlan,validPlan} from "./study-plan";
export type StudySnapshot={memory:MemoryMap;titles:Record<string,string>;plan:StudyPlan};
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const int=(x:unknown)=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0;
function validKey(key:string){try{const a=JSON.parse(key);return Array.isArray(a)&&a.length===2&&a.every(x=>typeof x==="string"&&x.length>0&&x.length<=300)&&/^(editorial|heritage|community):/.test(a[0]);}catch{return false;}}
export function validStudy(v:unknown):v is StudySnapshot{
 if(!obj(v)||Object.keys(v).length!==3||!obj(v.memory)||!obj(v.titles)||!validPlan(v.plan)||Object.keys(v.memory).length>5000||Object.keys(v.titles).length>5000||new TextEncoder().encode(JSON.stringify(v)).length>350000)return false;
 return Object.entries(v.memory).every(([k,r])=>validKey(k)&&obj(r)&&Object.keys(r).length===3&&int(r.stage)&&Number(r.stage)<=4&&int(r.due)&&int(r.reviewedAt)&&Number(r.due)>=Number(r.reviewedAt)&&Number(r.due)<8640000000000000)&&Object.entries(v.titles).every(([k,t])=>validKey(k)&&typeof t==="string"&&t.length<=1000);
}
// Most recent review wins; ties retain the more conservative stage and earlier due date.
export function mergeStudy(local:StudySnapshot,remote:StudySnapshot):StudySnapshot{
 const memory={...remote.memory};for(const [k,v] of Object.entries(local.memory)){const old=memory[k];if(!old||v.reviewedAt>old.reviewedAt||v.reviewedAt===old.reviewedAt&&(v.stage<old.stage||v.stage===old.stage&&v.due<old.due))memory[k]=v;}
 return {memory,titles:{...remote.titles,...local.titles},plan:local.plan};
}
