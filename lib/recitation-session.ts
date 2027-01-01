import type {AudioCue} from "./learning";
import {recitationRange} from "./recitation-range";
export const speeds=[.5,.65,.75,.85,1,1.15,1.25,1.5] as const;
export const counts=[1,2,3,5,10] as const;
export const audioPrefsKey="fayda_v135_recitation";
export type AudioPrefs={speed:number;repeat:number;sync:boolean};
export const defaultAudioPrefs:AudioPrefs={speed:1,repeat:3,sync:true};
export function cleanAudioPrefs(x:unknown):AudioPrefs{
 const v=(x&&typeof x==="object"?x:{}) as Partial<AudioPrefs>;
 return {speed:speeds.some(s=>s===v.speed)?v.speed!:1,repeat:counts.some(c=>c===v.repeat)?v.repeat!:3,sync:typeof v.sync==="boolean"?v.sync:true};
}
export type AudioSegment={start:number;end:number};
export type AudioSession={segments:AudioSegment[];index:number;round:number;repeat:number};
export function createAudioSession(cues:AudioCue[],ids:string[],first:number,last:number,repeat:number,each:boolean):AudioSession|null{
 const r=recitationRange(cues,ids,first,last);if(!r||!counts.some(n=>n===repeat))return null;
 const byId=new Map(cues.map(c=>[c.verse_id,c]));
 const segments=each?ids.slice(first,last+1).map(id=>{const c=byId.get(id)!;return {start:c.start,end:c.end};}):[{start:r.start,end:r.end}];
 return {segments,index:0,round:1,repeat};
}
export function nextAudioSegment(s:AudioSession):AudioSession|null{
 if(s.round<s.repeat)return {...s,round:s.round+1};
 if(s.index+1<s.segments.length)return {...s,index:s.index+1,round:1};
 return null;
}
export function seekAudioTime(time:number,delta:number,duration:number){
 if(!Number.isFinite(time)||!Number.isFinite(delta))return 0;
 return Math.max(0,Math.min(Number.isFinite(duration)&&duration>=0?duration:Infinity,time+delta));
}
