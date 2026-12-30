export type AudioCue={verse_id:string;start:number;end:number};
export type MemoryRecord={stage:number;due:number;reviewedAt:number};
export type MemoryMap=Record<string,MemoryRecord>;
export const memoryTitlesKey="fayda_v92_memory_titles";
export const memoryKey="fayda_v28_memory";
export const validCues=(cues:unknown,ids:string[]):AudioCue[]|null=>{
 if(!Array.isArray(cues)||cues.length>ids.length)return null;
 let previousIndex=-1,previousEnd=0;
 for(const c of cues){
  if(!c||typeof c!=="object"||Object.keys(c).some(k=>!["verse_id","start","end"].includes(k)))return null;
  const i=ids.indexOf(c.verse_id);
  if(i<=previousIndex||typeof c.start!=="number"||typeof c.end!=="number"||!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<previousEnd||c.end-c.start<0.1-1e-9||c.end>86400)return null;
  previousIndex=i;previousEnd=c.end;
 }
 return cues as AudioCue[];
};
export function cueAt(cues:AudioCue[],time:number){return cues.find(c=>time>=c.start&&time<c.end);}
export const memoryId=(book:string,passage:string)=>JSON.stringify([book,passage]);
export function rateMemory(previous:MemoryRecord|undefined,remembered:boolean,now=Date.now()):MemoryRecord{
 if(remembered&&previous&&previous.stage>0&&previous.due>now)return {...previous,reviewedAt:now};
 const stage=remembered?Math.min(4,Math.max(0,Number.isInteger(previous?.stage)?previous!.stage:0)+1):0;
 const delay=remembered?([0,1,3,7,14][stage])*86400000:10*60000;
 return {stage,due:now+delay,reviewedAt:now};
}
export function weekDays(now=new Date()){return Array.from({length:7},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()-6+i);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");});}
