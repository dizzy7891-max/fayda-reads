export type StudyPlan={goal:number;focus:"ar"|"fr"|"en";topic:string};
export const defaultPlan:StudyPlan={goal:5,focus:"ar",topic:""};
export const planKey="fayda_v97_plan";
export function validPlan(v:unknown):v is StudyPlan{
 if(!v||typeof v!=="object"||Array.isArray(v)||Object.keys(v).length!==3)return false;const x=v as StudyPlan;return Number.isInteger(x.goal)&&x.goal>=1&&x.goal<=30&&["ar","fr","en"].includes(x.focus)&&typeof x.topic==="string"&&x.topic.length<=100;
}
export function planFor<T extends {due:number;isDue:boolean;stage:number;title:string}>(items:T[],goal:number){return items.filter(x=>x.isDue).sort((a,b)=>a.due-b.due||a.stage-b.stage).slice(0,goal);}
export function todayCount(map:Record<string,{reviewedAt:number}>,now=Date.now()){
 const fmt=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Dakar",year:"numeric",month:"2-digit",day:"2-digit"});const day=fmt.format(now);
 return Object.values(map||{}).filter(x=>x&&Number.isFinite(x.reviewedAt)&&Math.abs(x.reviewedAt)<8640000000000000&&fmt.format(x.reviewedAt)===day).length;
}
