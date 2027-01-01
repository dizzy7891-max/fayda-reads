import type {Passage} from "./reading";
import type {MemoryMap} from "./learning";
import {memoryId,rateMemory} from "./learning";
import type {StudyPlan} from "./study-plan";
import {targetFor} from "./study-session";
export type PracticeFilter="range"|"due"|"new";
export const MAX_SESSION=30;
export function practiceQueue(passages:Passage[],book:string,memory:MemoryMap,first:number,last:number,filter:PracticeFilter,focus:StudyPlan["focus"],now=Date.now()){
 const start=Math.max(0,Math.min(passages.length-1,Math.floor(first)-1)),end=Math.max(start,Math.min(passages.length-1,Math.floor(last)-1));
 return passages.slice(start,end+1).flatMap((p,i)=>{
  const record=memory[memoryId(book,p.id)],target=targetFor(p,focus);
  if(!target||(filter==="due"&&(!record||record.due>now))||(filter==="new"&&record))return [];
  return [{passage:p,position:start+i+1,target}];
 }).slice(0,MAX_SESSION);
}
// Preserve visible words and all their original diacritics. Hidden words never enter the rendered DOM.
export function maskedText(text:string){
 if(text.trim().split(/\s+/u).length===1)return "────";
 let n=0;
 return text.split(/(\s+)/u).map(word=>!word||/^\s+$/u.test(word)?word:++n%2===1?word:"────").join("");
}
export function poemProgress(passages:Passage[],book:string,memory:MemoryMap,now=Date.now()){
 let tracked=0,due=0,consolidated=0;
 for(const p of passages){const r=memory[memoryId(book,p.id)];if(!r)continue;tracked++;if(r.due<=now)due++;if(r.stage===4)consolidated++;}
 return {tracked,due,consolidated,total:passages.length};
}
export function recordPractice(map:MemoryMap,book:string,passage:string,ok:boolean,now=Date.now()){
 const key=memoryId(book,passage);
 return {...map,[key]:rateMemory(map[key],ok,now)};
}
