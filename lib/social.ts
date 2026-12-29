export type Challenge={id:string;title:string;prompt:string;starts_at:string;ends_at:string;closed:boolean};
export const challengeColumns="id,title,prompt,starts_at,ends_at,closed";
export function challengeState(c:Challenge,now=Date.now()){return c.closed||now>=Date.parse(c.ends_at)?"Terminé":now<Date.parse(c.starts_at)?"À venir":"Ouvert";}
export type FeedStory={id:string;author_id:string;title:string;synopsis:string;category:string;language:string;status:"draft"|"pending"|"published"|"rejected";published_at:string|null;updated_at:string;author:{display_name:string;bio:string}|null;likes?:number;comments?:number};
export type AuthorSummary={id:string;display_name:string;bio:string;work_count:number;last_publication:string};
export function suggest<T extends FeedStory>(recent:T[],ranked:T[],followed:string[],saved:{story_id:string;category?:string|null}[],userId:string|null){
 const categories=new Set(saved.map(s=>s.category).filter(Boolean)),excluded=new Set(saved.map(s=>s.story_id));
 const combined=new Map<string,T>();for(const s of [...recent,...ranked])if(s.status==="published"&&s.author_id!==userId&&!excluded.has(s.id))combined.set(s.id,s);
 return [...combined.values()].map(s=>({story:s,reason:followed.includes(s.author_id)?"Auteur suivi":categories.has(s.category)?"Dans tes thèmes de lecture":Number(s.likes)>0?"Apprécié des lecteurs":"Nouvelle publication",score:(followed.includes(s.author_id)?4:0)+(categories.has(s.category)?2:0)+(Number(s.likes)>0?1:0)})).sort((a,b)=>b.score-a.score||Date.parse(b.story.published_at||"1970-01-01")-Date.parse(a.story.published_at||"1970-01-01")||a.story.id.localeCompare(b.story.id)).slice(0,8);
}
