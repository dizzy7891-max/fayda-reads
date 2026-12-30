export const interestOptions=["Poésie spirituelle","Méditation","Témoignage","Enseignement","Récit"] as const;
export type Interests={topics:string[];done:boolean};
export const interestKey=(id:string|null)=>"fayda_v37_interests:"+(id||"guest");
export function cleanInterests(v:unknown):Interests{const x=v as Partial<Interests>|null;return {topics:Array.isArray(x?.topics)?[...new Set(x.topics.filter(t=>interestOptions.some(k=>k===t)))]:[],done:x?.done===true};}
export function moveItem<T>(items:T[],from:number,to:number){if(from<0||to<0||from>=items.length||to>=items.length||from===to)return items;const next=items.slice();const [item]=next.splice(from,1);next.splice(to,0,item);return next;}
export function surroundText(text:string,start:number,end:number,before:string,after:string){const a=Math.max(0,Math.min(start,text.length)),b=Math.max(a,Math.min(end,text.length));return {text:text.slice(0,a)+before+text.slice(a,b)+after+text.slice(b),start:a+before.length,end:b+before.length};}
export type RichPart={kind:"text"|"bold"|"italic";text:string};
export function richParts(line:string):RichPart[]{return line.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).filter(Boolean).map(s=>s.startsWith("**")&&s.endsWith("**")&&s.length>4?{kind:"bold",text:s.slice(2,-2)}:s.startsWith("*")&&s.endsWith("*")&&s.length>2?{kind:"italic",text:s.slice(1,-1)}:{kind:"text",text:s});}
export function csvField(s:unknown){const raw=String(s??"");return '"'+(/^[\s]*[=+\-@]/.test(raw)?"'"+raw:raw).replace(/"/g,'""')+'"';}
export function dailyStreak(days:Record<string,unknown>,goal:number,now=new Date()){let count=0;const d=new Date(now);const date=()=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");const reached=()=>Array.isArray(days[date()])&&(days[date()] as unknown[]).length>=goal;if(!reached())d.setDate(d.getDate()-1);while(reached()&&count<366){count++;d.setDate(d.getDate()-1);}return count;}
