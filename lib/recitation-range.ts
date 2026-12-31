import type {AudioCue} from "./learning";
export function recitationRange(cues:AudioCue[],ids:string[],first:number,last:number){
 if(!Number.isInteger(first)||!Number.isInteger(last)||first<0||last<first||last>=ids.length)return null;
 const byId=new Map(cues.map(c=>[c.verse_id,c]));
 const selected=ids.slice(first,last+1).map(id=>byId.get(id));
 if(selected.some((c,i)=>!c||!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.end<=c.start||(i>0&&c.start<selected[i-1]!.end))||!selected.length)return null;
 const start=selected[0]!.start,end=selected.at(-1)!.end;
 return Number.isFinite(start)&&Number.isFinite(end)&&end>start?{start,end,first,last}:null;
}
export function formatAudioTime(seconds:number){
 if(!Number.isFinite(seconds)||seconds<0)return "–:–";
 const n=Math.floor(seconds);return Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
}
