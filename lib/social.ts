export type Challenge={id:string;title:string;prompt:string;starts_at:string;ends_at:string;closed:boolean};
export const challengeColumns="id,title,prompt,starts_at,ends_at,closed";
export function challengeState(c:Challenge,now=Date.now()){return c.closed||now>=Date.parse(c.ends_at)?"Terminé":now<Date.parse(c.starts_at)?"À venir":"Ouvert";}
export type FeedStory={id:string;author_id:string;title:string;synopsis:string;category:string;language:string;status:"draft"|"pending"|"published"|"rejected";published_at:string|null;updated_at:string;author:{display_name:string;bio:string}|null;likes?:number;comments?:number};
export type AuthorSummary={id:string;display_name:string;bio:string;work_count:number|null;last_publication:string};
export function suggest<T extends FeedStory>(recent:T[],ranked:T[],followed:string[],saved:{story_id:string;category?:string|null}[],userId:string|null,interests:string[]=[]){
 const categories=new Set(saved.map(s=>s.category).filter(Boolean)),excluded=new Set(saved.map(s=>s.story_id));
 const combined=new Map<string,T>();for(const s of [...recent,...ranked])if(s.status==="published"&&s.author_id!==userId&&!excluded.has(s.id))combined.set(s.id,s);
 return [...combined.values()].map(s=>({story:s,reason:followed.includes(s.author_id)?"Auteur suivi":(categories.has(s.category)||interests.includes(s.category))?"Dans tes thèmes de lecture":Number(s.likes)>0?"Apprécié des lecteurs":"Nouvelle publication",score:(followed.includes(s.author_id)?4:0)+((categories.has(s.category)||interests.includes(s.category))?2:0)+(Number(s.likes)>0?1:0)})).sort((a,b)=>b.score-a.score||Date.parse(b.story.published_at||"1970-01-01")-Date.parse(a.story.published_at||"1970-01-01")||a.story.id.localeCompare(b.story.id)).slice(0,8);
}

export type ActivityEvent={event_key:string;kind:string;story_id:string;title:string;occurred_at:string};
export type FeedActivity={story:FeedStory;kind:"publication"|"chapter";occurredAt:string};
export const socialText=(s:string)=>s.normalize("NFD").replace(/\p{M}/gu,"").replace(/ـ/g,"").toLowerCase().trim();
export function followingActivity(stories:FeedStory[],events:ActivityEvent[],followed:string[]):FeedActivity[]{
 const authors=new Set(followed),published=new Map<string,FeedStory>();
 for(const s of stories)if(s.status==="published"&&authors.has(s.author_id))published.set(s.id,s);
 const chapters=new Map<string,string>();
 for(const e of events)if(e.kind==="chapter"&&published.has(e.story_id)&&Number.isFinite(Date.parse(e.occurred_at))&&Date.parse(e.occurred_at)>Date.parse(chapters.get(e.story_id)||"1970-01-01"))chapters.set(e.story_id,e.occurred_at);
 return [...published.values()].flatMap((story):FeedActivity[]=>{
 const items:FeedActivity[]=[];if(story.published_at&&Number.isFinite(Date.parse(story.published_at)))items.push({story,kind:"publication",occurredAt:story.published_at});
 const chapter=chapters.get(story.id);if(chapter&&Date.parse(chapter)>=Date.parse(story.published_at||"1970-01-01"))items.push({story,kind:"chapter",occurredAt:chapter});
 return items;
 }).sort((a,b)=>Date.parse(b.occurredAt)-Date.parse(a.occurredAt)||a.story.id.localeCompare(b.story.id)||a.kind.localeCompare(b.kind));
}
export function notificationMatches(event:ActivityEvent,group:"all"|"publications"|"interactions"|"editorial"){
 return group==="all"||(group==="publications"&&(event.kind==="followed"||event.kind==="chapter"))||(group==="interactions"&&(event.kind==="like"||event.kind==="comment"))||(group==="editorial"&&event.kind==="decision");
}
export function latestEventTime(events:ActivityEvent[]){return events.reduce((latest,e)=>Number.isFinite(Date.parse(e.occurred_at))&&Date.parse(e.occurred_at)>Date.parse(latest)?e.occurred_at:latest,"1970-01-01T00:00:00Z");}
